/* display.js - fake TV slideshow + visitor status table (display.html) */

$('nav').innerHTML = navHTML('display.html');

/* ================= TV controls & clock ================= */
$('fs').onclick = () => $('tv').requestFullscreen && $('tv').requestFullscreen();
function updateClock() { $('clock').textContent = new Date().toLocaleTimeString('en-IN'); }
setInterval(updateClock, 1000);
updateClock();

/* ================= QR link setting ================= */
function renderQRSettings() {
  $('qrHint').textContent = qrHint();
  $('qrHint').style.color = qrWorks() ? '' : '#c0392b';
  $('linkInput').value = localStorage.getItem(LINK_KEY) || '';
}
$('linkSave').onclick = () => { saveCheckinURL($('linkInput').value); renderQRSettings(); playNext(); };
renderQRSettings();

/* ================= Slideshow ================= */
/* Bottom-right corner of the TV: QR code + "Scan to check-in" */
function badge() {
  const svg = qrSVG();
  return svg ? `<div class="badge qr"><div class="qrbox">${svg}</div>Scan to check-in</div>`
             : '<div class="badge">Scan to check-in</div>';
}
const idleScreen = () => `<h2>Welcome</h2><p class="idle-sub">Please have a seat, we'll be right with you.</p>${badge()}`;

let priorityQueue = [];   // photos that must play next: new photos first, then the visitor's older ones
let loopIndex = 0;        // position in the normal loop
let timer = null;

/* Find a photo (and its owner) by photo id */
function findPhoto(photoId) {
  for (const visitor of load().visitors) {
    const photo = visitor.photos.find(p => p.id === photoId);
    if (photo) return { photo, visitor };
  }
  return null;
}

/* Decide which photo to show next */
function nextSlide() {
  while (priorityQueue.length) {
    const item = priorityQueue.shift();
    const found = findPhoto(item.id);
    if (found) return { ...found, tag: item.tag };   // skip photos that were deleted meanwhile
  }
  const all = load().visitors.flatMap(visitor => visitor.photos.map(photo => ({ photo, visitor })));
  if (!all.length) return null;
  return { ...all[loopIndex++ % all.length], tag: '' };
}

/* Show one slide, then schedule the next */
function playNext() {
  clearTimeout(timer);
  const slide = nextSlide();
  if (!slide) {
    $('screen').innerHTML = idleScreen();
    timer = setTimeout(playNext, 2000);
    return;
  }
  $('screen').innerHTML = `
    <img class="bg" src="${slide.photo.src}" alt="">
    <img class="main" src="${slide.photo.src}" alt="">
    <div class="cap">${esc(slide.visitor.name)}${slide.tag ? `<span class="cap-tag">${slide.tag}</span>` : ''}</div>
    ${badge()}`;
  timer = setTimeout(playNext, CFG.slideSec * 1000);
}

/* A new upload just finished: play the new photos right away,
   then (for returning visitors) their previous photos */
function onNewUpload(msg) {
  const tag = msg.returning ? 'Welcome back' : 'New visitor';
  priorityQueue = msg.newIds.map(id => ({ id, tag }));
  priorityQueue.push(...msg.prevIds.map(id => ({ id, tag: 'Earlier photo' })));
  playNext();
}

/* ================= Status table ================= */
function renderStatus() {
  const visitors = load().visitors;
  $('rows').innerHTML = visitors.length
    ? visitors.map(v => `
      <tr>
        <td>${esc(v.name)}</td>
        <td>${maskMobile(v.mobile)}</td>
        <td><span class="tag ${v.visits > 1 ? 'ret' : ''}">${v.visits > 1 ? 'Returning' : 'New'}</span></td>
        <td>${v.photos.length}</td>
        <td>${v.visits}</td>
        <td><span class="tag ${v.consent ? 'yes' : 'no'}">${v.consent ? 'Yes' : 'No'}</span></td>
        <td>${new Date(v.last).toLocaleString()}</td>
        <td><button class="btn-red" data-id="${v.id}">Delete</button></td>
      </tr>`).join('')
    : '<tr><td class="empty" colspan="8">No visitors yet.</td></tr>';
}

$('rows').onclick = e => {
  const id = e.target.dataset.id;
  if (id && confirm('Delete all photos of this visitor?')) { deleteVisitor(id); onDataChanged(); }
};
$('clearAll').onclick = () => {
  if (confirm('Delete all visitors and photos?')) { deleteAll(); onDataChanged(); }
};

/* After any deletion: refresh the table and make sure removed photos stop playing */
function onDataChanged() {
  renderStatus();
  playNext();
}

/* ================= Live updates from the visitor page ================= */
if (channel) {
  channel.onmessage = e => {
    if (e.data.type === 'new') { onNewUpload(e.data); renderStatus(); }
    if (e.data.type === 'change') onDataChanged();
  };
}
window.addEventListener('storage', renderStatus);

renderStatus();
playNext();
