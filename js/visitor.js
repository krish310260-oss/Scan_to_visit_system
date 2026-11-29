/* visitor.js - the phone check-in page (index.html) */

let picked = [];   // photos chosen but not uploaded yet

$('nav').innerHTML = navHTML('index.html');

/* Returning visitor on this browser: pre-fill the form and greet them */
const lastVisitor = load().visitors.find(v => v.id === localStorage.getItem(ME_KEY));
if (lastVisitor) {
  $('mobile').value = lastVisitor.mobile || '';
  $('name').value = lastVisitor.name;
  $('sub').textContent = `Welcome back, ${lastVisitor.name}! Your ${lastVisitor.photos.length} earlier photo(s) will play too.`;
}

/* Show thumbnails of the chosen photos (click one to remove it) */
function renderPreview() {
  const box = $('drop');
  box.innerHTML = '';
  if (!picked.length) { box.textContent = 'No photos selected yet'; return; }

  const grid = document.createElement('div');
  grid.className = 'thumbs';
  picked.forEach((file, i) => {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.title = 'Click to remove';
    img.onclick = () => { picked.splice(i, 1); renderPreview(); };
    grid.appendChild(img);
  });
  box.appendChild(grid);
}

function addFiles(fileList) {
  picked = [...picked, ...fileList].slice(0, CFG.maxFiles);
  renderPreview();
}

/* Camera / Gallery buttons open the hidden file inputs */
$('camBtn').onclick = () => $('cam').click();
$('galBtn').onclick = () => $('gal').click();
$('cam').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
$('gal').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };

/* Login button: validate + upload */
$('go').onclick = async () => {
  const msg = $('msg');
  $('go').disabled = true;
  msg.className = 'msg';
  msg.textContent = 'Uploading…';

  const result = await addPhotos($('name').value, $('mobile').value, $('consent').checked, picked);
  $('go').disabled = false;

  if (result.ok) {
    msg.className = 'msg ok';
    msg.textContent = `${result.returning ? 'Welcome back' : 'Thanks'}, ${result.name}! Your photo is now playing on the lobby TV.`;
    picked = [];
    renderPreview();
  } else {
    msg.className = 'msg err';
    msg.innerHTML = result.errors.map(esc).join('<br>');
  }
};

/* ================= QR card ================= */
function renderQRCard() {
  $('qrImg').innerHTML = qrSVG();
  $('qrHint').textContent = qrHint();
  $('qrHint').style.color = qrWorks() ? '' : '#c0392b';
  $('linkInput').value = localStorage.getItem(LINK_KEY) || '';
}
$('linkSave').onclick = () => { saveCheckinURL($('linkInput').value); renderQRCard(); };
renderQRCard();
