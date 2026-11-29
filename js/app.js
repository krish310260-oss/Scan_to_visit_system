/* app.js - shared logic used by every page.
   Sections: 1 Settings | 2 Helpers | 3 Storage | 4 Tab messaging | 5 Validation |
             6 Image resize | 7 Upload | 8 Delete | 9 QR code | 10 Navigation */

/* ---------- 1. Settings ---------- */
const CFG = {
  maxFiles: 3,                                         // photos per upload
  maxMB: 5,                                            // size limit per photo
  types: ['image/jpeg', 'image/png', 'image/webp'],    // allowed file types
  slideSec: 10,                                        // seconds each photo stays on TV
  maxDim: 600,                                         // photos are resized to this many px
};
const STORAGE_KEY = 'vps_data';   // all visitors + photos
const ME_KEY = 'vps_me';          // id of last visitor on this browser (only used to pre-fill the form)

/* ---------- 2. Helpers ---------- */
const $ = id => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const maskMobile = m => (m ? '******' + m.slice(-4) : '-');
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 3. Storage (localStorage works as our simple database) ----------
   Data shape: { visitors: [ { id, name, mobile, consent, visits, first, last,
                               photos: [ { id, src, at } ] } ] } */
function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { visitors: [] }; }
  catch { return { visitors: [] }; }
}
function save(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

/* ---------- 4. Tab messaging (upload page -> TV page, instantly) ---------- */
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('vps') : null;
const notify = msg => channel && channel.postMessage(msg);

/* ---------- 5. Validation ---------- */
function validate(name, mobile, consent, files) {
  const errors = [];
  if (!/^\d{10}$/.test(mobile)) errors.push('Mobile number must be 10 digits.');
  if (!name.trim()) errors.push('Please enter your name.');
  if (name.trim().length > 40) errors.push('Name must be 40 characters or fewer.');
  if (!consent) errors.push('Please tick the consent box.');
  if (!files.length) errors.push('Please choose at least 1 photo.');
  if (files.length > CFG.maxFiles) errors.push(`You can upload up to ${CFG.maxFiles} photos at a time.`);
  for (const f of files) {
    if (!CFG.types.includes(f.type)) errors.push(`${f.name}: only JPG, PNG or WebP files are allowed.`);
    else if (f.size > CFG.maxMB * 1024 * 1024) errors.push(`${f.name}: larger than ${CFG.maxMB} MB.`);
  }
  return errors;
}

/* ---------- 6. Image resize (keeps localStorage small) ---------- */
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, CFG.maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`${file.name}: not a valid image.`)); };
    img.src = url;
  });
}

/* ---------- 7. Upload ----------
   Uploads go through a queue so that if several uploads happen together
   they are processed one by one and never overwrite each other's data. */
let queue = Promise.resolve();
function addPhotos(name, mobile, consent, files) {
  queue = queue
    .then(() => processUpload(name, mobile.trim(), consent, files))
    .catch(err => ({ ok: false, errors: [err.message] }));
  return queue;
}

async function processUpload(name, mobile, consent, files) {
  const errors = validate(name, mobile, consent, files);
  if (errors.length) return { ok: false, errors };

  const photos = [];
  for (const f of files) photos.push({ id: uid(), src: await shrinkImage(f), at: Date.now() });

  const data = load();
  let visitor = data.visitors.find(v => v.mobile === mobile);   // same mobile = returning visitor
  const returning = !!visitor;
  const previousIds = visitor ? visitor.photos.map(p => p.id) : [];

  if (!visitor) {
    visitor = { id: uid(), name: '', mobile, consent: true, visits: 0, first: Date.now(), photos: [] };
    data.visitors.push(visitor);
  }
  visitor.name = name.trim();
  visitor.consent = true;
  visitor.visits++;
  visitor.last = Date.now();
  visitor.photos.push(...photos);

  try { save(data); }
  catch { return { ok: false, errors: ['Storage is full. Please delete some photos first.'] }; }

  localStorage.setItem(ME_KEY, visitor.id);
  notify({ type: 'new', visitorId: visitor.id, newIds: photos.map(p => p.id), prevIds: previousIds, returning });
  return { ok: true, returning, name: visitor.name };
}

/* ---------- 8. Delete (privacy: visitor data can be removed any time) ---------- */
function deleteVisitor(id) {
  const data = load();
  data.visitors = data.visitors.filter(v => v.id !== id);
  save(data);
  if (localStorage.getItem(ME_KEY) === id) localStorage.removeItem(ME_KEY);
  notify({ type: 'change' });
}
function deleteAll() {
  save({ visitors: [] });
  localStorage.removeItem(ME_KEY);
  notify({ type: 'change' });
}

/* ---------- 9. QR code (opens the visitor check-in page on a phone) ----------
   Uses the small library in js/vendor/qrcode.js (MIT license, works offline).
   The link comes from: 1) the link saved by the user, 2) this site's own address. */
const LINK_KEY = 'vps_checkin_url';

function checkinURL() {
  const saved = localStorage.getItem(LINK_KEY);
  if (saved) return saved;
  // This site's own address (works for http://, and shows a file:// link while testing)
  return new URL('index.html', location.href).href;
}
function saveCheckinURL(url) {
  if (url.trim()) localStorage.setItem(LINK_KEY, url.trim());
  else localStorage.removeItem(LINK_KEY);
}

/* Can a phone really open this link? (file:// and localhost links cannot be opened from a phone) */
function qrWorks() { return !/^file:|\/\/(localhost|127\.0\.0\.1)/.test(checkinURL()); }

/* Returns the QR code as an SVG string - always shows a QR so the page never looks empty */
function qrSVG() {
  const qr = qrcode(0, 'M');          // 0 = pick the smallest size that fits
  qr.addData(checkinURL());
  qr.make();
  return qr.createSvgTag({ scalable: true, margin: 2 });
}

/* Text shown under the QR code */
function qrHint() {
  return qrWorks()
    ? checkinURL()
    : 'This link only opens on this computer. Host the site on a server, or enter your own link below so phones can open it.';
}

/* ---------- 10. Header + navigation ---------- */
function navHTML(current) {
  const pages = [['index.html', 'Check-in'], ['display.html', 'Lobby TV']];
  return '<header class="top"><div class="brand"><i></i><span>Lobby Check-in</span></div><nav>' + pages.map(([href, title]) =>
    `<a href="${href}" class="${href === current ? 'on' : ''}">${title}</a>`).join('') + '</nav></header>';
}
