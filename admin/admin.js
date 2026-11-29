// Admin panel for a static site.
// NOTE: this login runs in the browser, so it only keeps casual visitors out.
// Real protection for the site comes from the GitHub token needed to publish.

// SHA-256 of "username:password". To change the login, replace this value with
// the SHA-256 of "NewUser:NewPassword".
const CREDENTIAL_HASH = 'e00b1dac8ebf93fbb0ab2a0ac04b9a49919394ae47322a562130dd1a20196d32';
const BRANCH = 'main';
const CONTENT_PATH = 'content.json';
const SLIDE_DIR = 'assets/slides';
const MAX_IMAGE_WIDTH = 2400; // uploaded images are resized to at most this width

const RATIOS = [
  ['21:9', '21:9 – extra wide'],
  ['3:1', '3:1 – banner'],
  ['2:1', '2:1 – wide'],
  ['16:9', '16:9 – widescreen'],
  ['3:2', '3:2 – photo'],
  ['4:3', '4:3 – classic'],
  ['1:1', '1:1 – square'],
  ['4:5', '4:5 – portrait'],
  ['custom', 'Custom…'],
];

const DEFAULT_SLIDER = {
  enabled: true, interval: 5, aspectDesktop: '16:9', aspectTablet: '16:9',
  aspectMobile: '4:3', maxHeight: 0, maxWidth: 0, fit: 'cover', slides: [],
};

const DEFAULT_TICKER = {
  enabled: true, speed: 60, background: '#1d2433', textColor: '#ffffff', items: [],
};

const $ = id => document.getElementById(id);
const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); return true; } catch { return false; } },
  del(k, s = localStorage) { try { s.removeItem(k); } catch {} },
};

let content = null;
let destroyPreview = () => {};
let destroyTickerPreview = () => {};

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Login ----------
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const hash = await sha256($('user').value.trim() + ':' + $('pass').value);
  if (hash === CREDENTIAL_HASH) {
    store.set('adminAuth', '1', sessionStorage);
    $('pass').value = '';
    showDashboard();
  } else {
    $('loginMsg').textContent = 'Wrong username or password.';
  }
});

$('logoutBtn').addEventListener('click', () => {
  store.del('adminAuth', sessionStorage);
  location.reload();
});

// ---------- Load ----------
function normalize(c) {
  c = c || {};
  c.siteName ??= ''; c.tagline ??= ''; c.about ??= ''; c.contactEmail ??= '';
  c.sections = Array.isArray(c.sections) ? c.sections : [];
  c.slider = { ...DEFAULT_SLIDER, ...(c.slider || {}) };
  c.slider.slides = Array.isArray(c.slider.slides) ? c.slider.slides : [];
  c.ticker = { ...DEFAULT_TICKER, ...(c.ticker || {}) };
  c.ticker.items = Array.isArray(c.ticker.items) ? c.ticker.items : [];
  return c;
}

async function showDashboard() {
  $('loginView').hidden = true;
  $('dashView').hidden = false;
  $('repo').value = store.get('adminRepo') || guessRepo();
  $('token').value = store.get('adminToken') || '';

  const draft = store.get('adminDraft');
  if (draft) {
    content = normalize(JSON.parse(draft));
    msg('Loaded your unpublished draft.');
  } else {
    try {
      content = normalize(await (await fetch('../' + CONTENT_PATH, { cache: 'no-store' })).json());
    } catch {
      content = normalize({});
    }
  }
  fillRatioSelects();
  render();
}

function guessRepo() {
  // On GitHub Pages: <owner>.github.io/<repo>/
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const repo = location.pathname.split('/').filter(Boolean)[0];
  return m && repo && repo !== 'admin' ? `${m[1]}/${repo}` : 'sureshkumargranixian/my-website';
}

// ---------- Render ----------
function fillRatioSelects() {
  document.querySelectorAll('select[data-ratio]').forEach(sel => {
    if (sel.options.length) return;
    RATIOS.forEach(([v, t]) => sel.add(new Option(t, v)));
  });
}

function setRatio(id, value) {
  const known = RATIOS.some(([v]) => v === value && v !== 'custom');
  $(id).value = known ? value : 'custom';
  $(id + 'Custom').value = known ? '' : value;
  $(id + 'Custom').hidden = known;
}

function getRatio(id) {
  return $(id).value === 'custom' ? $(id + 'Custom').value.trim() : $(id).value;
}

function render() {
  for (const k of ['siteName', 'tagline', 'about', 'contactEmail']) $(k).value = content[k];
  const s = content.slider;
  $('sliderEnabled').checked = s.enabled !== false;
  $('sliderInterval').value = s.interval;
  $('sliderFit').value = s.fit === 'contain' ? 'contain' : 'cover';
  $('maxHeight').value = s.maxHeight;
  $('maxWidth').value = s.maxWidth;
  setRatio('arDesktop', s.aspectDesktop);
  setRatio('arTablet', s.aspectTablet);
  setRatio('arMobile', s.aspectMobile);
  const t = content.ticker;
  $('tickerEnabled').checked = t.enabled !== false;
  const speeds = [...$('tickerSpeed').options].map(o => +o.value);
  const nearest = speeds.reduce((a, b) => Math.abs(b - t.speed) < Math.abs(a - t.speed) ? b : a);
  $('tickerSpeed').value = String(nearest);
  $('tickerBg').value = t.background;
  $('tickerFg').value = t.textColor;
  showColors();
  renderTicker();
  renderSlides();
  renderSections();
  updatePreview();
  updateTickerPreview();
}

function showColors() {
  $('tickerBgVal').textContent = $('tickerBg').value;
  $('tickerFgVal').textContent = $('tickerFg').value;
}

function renderTicker() {
  const list = $('tickerList');
  list.innerHTML = '';
  $('tickerCount').textContent = content.ticker.items.length;
  content.ticker.items.forEach((it, i) => {
    const item = document.createElement('div');
    item.className = 'section-item';
    item.dataset.i = i;
    item.innerHTML = `
      <div class="slide-head">
        <h3>Offer ${i + 1}</h3>
        <div class="row" style="margin:0">
          <button class="secondary" data-act="up" aria-label="Move up">↑</button>
          <button class="secondary" data-act="down" aria-label="Move down">↓</button>
          <button class="danger" data-act="del">Delete</button>
        </div>
      </div>
      <div class="grid two">
        <div>
          <label>Text</label>
          <input data-f="text" placeholder="e.g. 20% off this week!">
        </div>
        <div>
          <label>Link when clicked (optional)</label>
          <input data-f="link" placeholder="https://example.com or about.html">
        </div>
      </div>
      <label class="check"><input type="checkbox" data-f="newTab"> Open link in a new tab</label>`;
    item.querySelector('[data-f="text"]').value = it.text || '';
    item.querySelector('[data-f="link"]').value = it.link || '';
    item.querySelector('[data-f="newTab"]').checked = !!it.newTab;
    list.append(item);
  });
}

let tickerTimer;
function updateTickerPreview() {
  clearTimeout(tickerTimer);
  tickerTimer = setTimeout(() => {
    destroyTickerPreview();
    destroyTickerPreview = SiteTicker($('tickerPreview'), content.ticker, { preview: true });
  }, 250);
}

function imgSrc(src) {
  return /^(data:|https?:|\/)/i.test(src) ? src : '../' + src;
}

function renderSlides() {
  const list = $('slideList');
  list.innerHTML = '';
  $('slideCount').textContent = content.slider.slides.length;
  content.slider.slides.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'section-item';
    item.innerHTML = `
      <div class="slide-head">
        <h3>Image ${i + 1}</h3>
        <div class="row" style="margin:0">
          <button class="secondary" data-act="up" aria-label="Move up">↑</button>
          <button class="secondary" data-act="down" aria-label="Move down">↓</button>
          <button class="danger" data-act="del">Delete</button>
        </div>
      </div>
      <div class="slide-item" style="margin-top:12px">
        <div>
          <img class="slide-thumb" alt="">
          <label class="btn secondary" style="margin-top:8px;text-align:center;width:100%">
            Choose image<input type="file" accept="image/*" data-act="file" hidden>
          </label>
          <p class="hint" data-role="status"></p>
        </div>
        <div>
          <label>Image address (filled in automatically when you choose an image)</label>
          <input data-f="image" placeholder="https://… or assets/slides/…">
          <label>Link when clicked (optional)</label>
          <input data-f="link" placeholder="https://example.com or about.html">
          <label class="check"><input type="checkbox" data-f="newTab"> Open link in a new tab</label>
          <div class="grid two">
            <div>
              <label>Description (for screen readers)</label>
              <input data-f="alt" placeholder="What the image shows">
            </div>
            <div>
              <label>Time for this image (seconds)</label>
              <input data-f="duration" type="number" min="1" max="120" step="0.5" placeholder="Default">
            </div>
          </div>
        </div>
      </div>`;
    item.dataset.i = i;
    const thumb = item.querySelector('.slide-thumb');
    if (s.image) thumb.src = imgSrc(s.image);
    const imageInput = item.querySelector('[data-f="image"]');
    imageInput.value = s.image.startsWith('data:') ? '' : s.image;
    if (s.image.startsWith('data:')) {
      imageInput.placeholder = 'New image – uploads when you publish';
      item.querySelector('[data-role="status"]').textContent = 'New image, not published yet.';
    }
    item.querySelector('[data-f="link"]').value = s.link || '';
    item.querySelector('[data-f="newTab"]').checked = !!s.newTab;
    item.querySelector('[data-f="alt"]').value = s.alt || '';
    item.querySelector('[data-f="duration"]').value = s.duration || '';
    list.append(item);
  });
}

function renderSections() {
  const list = $('sectionList');
  list.innerHTML = '';
  content.sections.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'section-item';
    item.dataset.i = i;
    item.innerHTML = `
      <label>Title</label><input data-f="title">
      <label>Text</label><textarea data-f="body"></textarea>
      <div class="row">
        <button class="secondary" data-act="up" aria-label="Move up">↑</button>
        <button class="secondary" data-act="down" aria-label="Move down">↓</button>
        <button class="danger" data-act="del">Delete</button>
      </div>`;
    item.querySelector('[data-f="title"]').value = s.title;
    item.querySelector('[data-f="body"]').value = s.body;
    list.append(item);
  });
}

let previewTimer;
function updatePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    destroyPreview();
    destroyPreview = SiteSlider($('sliderPreview'), content.slider, { base: '../', preview: true });
  }, 250);
}

// ---------- Collect form values ----------
function collect() {
  for (const k of ['siteName', 'tagline', 'about', 'contactEmail']) content[k] = $(k).value.trim();
  const s = content.slider;
  s.enabled = $('sliderEnabled').checked;
  s.interval = Math.max(1, +$('sliderInterval').value || 5);
  s.fit = $('sliderFit').value;
  s.maxHeight = Math.max(0, +$('maxHeight').value || 0);
  s.maxWidth = Math.max(0, +$('maxWidth').value || 0);
  s.aspectDesktop = getRatio('arDesktop') || '16:9';
  s.aspectTablet = getRatio('arTablet') || s.aspectDesktop;
  s.aspectMobile = getRatio('arMobile') || s.aspectTablet;

  document.querySelectorAll('#slideList > .section-item').forEach(item => {
    const slide = s.slides[+item.dataset.i];
    const typed = item.querySelector('[data-f="image"]').value.trim();
    if (typed || !slide.image.startsWith('data:')) slide.image = typed;
    slide.link = item.querySelector('[data-f="link"]').value.trim();
    slide.newTab = item.querySelector('[data-f="newTab"]').checked;
    slide.alt = item.querySelector('[data-f="alt"]').value.trim();
    const d = +item.querySelector('[data-f="duration"]').value;
    slide.duration = d > 0 ? d : '';
  });

  const t = content.ticker;
  t.enabled = $('tickerEnabled').checked;
  t.speed = +$('tickerSpeed').value || 60;
  t.background = $('tickerBg').value;
  t.textColor = $('tickerFg').value;
  document.querySelectorAll('#tickerList > .section-item').forEach(item => {
    const it = t.items[+item.dataset.i];
    it.text = item.querySelector('[data-f="text"]').value.trim();
    it.link = item.querySelector('[data-f="link"]').value.trim();
    it.newTab = item.querySelector('[data-f="newTab"]').checked;
  });

  document.querySelectorAll('#sectionList > .section-item').forEach(item => {
    const sec = content.sections[+item.dataset.i];
    sec.title = item.querySelector('[data-f="title"]').value;
    sec.body = item.querySelector('[data-f="body"]').value;
  });
  return content;
}

// ---------- Events ----------
document.querySelectorAll('select[data-ratio]').forEach(sel => {
  sel.addEventListener('change', () => {
    $(sel.id + 'Custom').hidden = sel.value !== 'custom';
  });
});

// Any edit in the ticker card refreshes its preview.
$('tickerCard').addEventListener('input', () => { collect(); showColors(); updateTickerPreview(); });
$('tickerCard').addEventListener('change', () => { collect(); showColors(); updateTickerPreview(); });

$('tickerList').addEventListener('click', e => {
  const act = e.target.dataset.act;
  if (!['up', 'down', 'del'].includes(act)) return;
  collect();
  const i = +e.target.closest('.section-item').dataset.i;
  if (moveOrDelete(content.ticker.items, i, act, 'offer')) { renderTicker(); updateTickerPreview(); }
});

$('addTicker').addEventListener('click', () => {
  collect();
  content.ticker.items.push({ text: '', link: '', newTab: false });
  renderTicker();
  const last = $('tickerList').lastElementChild;
  last.scrollIntoView({ behavior: 'smooth', block: 'center' });
  last.querySelector('[data-f="text"]').focus({ preventScroll: true });
});

// Any edit in the slider card refreshes the preview.
$('dashView').addEventListener('input', e => {
  if (e.target.closest('#slideList') || e.target.closest('.card')?.contains($('sliderPreview'))) {
    collect();
    updatePreview();
  }
});
$('dashView').addEventListener('change', e => {
  if (e.target.matches('[data-ratio], #sliderEnabled, #sliderFit, [data-f="newTab"]')) {
    collect();
    updatePreview();
  }
});

function moveOrDelete(arr, i, act, what) {
  if (act === 'del') {
    if (!confirm(`Delete this ${what}?`)) return false;
    arr.splice(i, 1);
  } else {
    const j = i + (act === 'up' ? -1 : 1);
    if (j < 0 || j >= arr.length) return false;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return true;
}

$('slideList').addEventListener('click', e => {
  const act = e.target.dataset.act;
  if (!['up', 'down', 'del'].includes(act)) return;
  collect();
  const i = +e.target.closest('.section-item').dataset.i;
  if (moveOrDelete(content.slider.slides, i, act, 'image')) { renderSlides(); updatePreview(); }
});

$('slideList').addEventListener('change', async e => {
  if (e.target.dataset.act !== 'file' || !e.target.files[0]) return;
  const item = e.target.closest('.section-item');
  const status = item.querySelector('[data-role="status"]');
  status.textContent = 'Preparing image…';
  try {
    collect();
    const slide = content.slider.slides[+item.dataset.i];
    slide.image = await processImage(e.target.files[0]);
    if (!slide.alt) slide.alt = e.target.files[0].name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    renderSlides();
    updatePreview();
  } catch (err) {
    status.textContent = err.message;
  }
});

$('addSlide').addEventListener('click', () => {
  collect();
  content.slider.slides.push({ image: '', link: '', newTab: false, alt: '', duration: '' });
  renderSlides();
  $('slideList').lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

$('sectionList').addEventListener('click', e => {
  const act = e.target.dataset.act;
  if (!['up', 'down', 'del'].includes(act)) return;
  collect();
  const i = +e.target.closest('.section-item').dataset.i;
  if (moveOrDelete(content.sections, i, act, 'section')) renderSections();
});

$('addSection').addEventListener('click', () => {
  collect();
  content.sections.push({ title: 'New section', body: '' });
  renderSections();
});

$('saveDraftBtn').addEventListener('click', () => {
  const ok = store.set('adminDraft', JSON.stringify(collect()));
  msg(ok ? 'Draft saved in this browser (not live yet).'
         : 'Draft too large to save in the browser (new images take space). Publish instead.', !ok);
});

$('downloadBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(collect(), null, 2) + '\n'], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'content.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

// Resize big photos and convert to JPEG so the site stays fast.
function processImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_WIDTH / img.naturalWidth);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}

// ---------- Publish via GitHub API (one commit with images + content) ----------
$('publishBtn').addEventListener('click', async () => {
  const repo = $('repo').value.trim();
  const token = $('token').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return msg('Enter the repository as owner/name.', true);
  if (!token) return msg('Enter a GitHub token to publish.', true);
  collect();
  content.ticker.items = content.ticker.items.filter(i => i.text);
  const missing = content.slider.slides.findIndex(s => !s.image);
  if (missing >= 0) return msg(`Image ${missing + 1} has no picture. Choose one or delete it.`, true);
  store.set('adminRepo', repo);
  store.set('adminToken', token);

  const api = `https://api.github.com/repos/${repo}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const gh = async (path, init = {}) => {
    const res = await fetch(api + path, { ...init, headers, cache: 'no-store' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`GitHub said ${res.status}: ${body.message || ''}`);
    return body;
  };
  const blob = async b64 => (await gh('/git/blobs', {
    method: 'POST', body: JSON.stringify({ content: b64, encoding: 'base64' }),
  })).sha;

  $('publishBtn').disabled = true;
  try {
    msg('Publishing…');
    const ref = await gh(`/git/ref/heads/${BRANCH}`);
    const baseCommit = await gh(`/git/commits/${ref.object.sha}`);

    const out = structuredClone(content);
    const tree = [];
    const stamp = Date.now();
    const pending = out.slider.slides.filter(s => s.image.startsWith('data:'));
    let n = 0;
    for (const s of out.slider.slides) {
      if (!s.image.startsWith('data:')) continue;
      msg(`Uploading image ${++n} of ${pending.length}…`);
      const path = `${SLIDE_DIR}/${stamp}-${n}.jpg`;
      tree.push({ path, mode: '100644', type: 'blob', sha: await blob(s.image.split(',')[1]) });
      s.image = path;
    }
    const json = JSON.stringify(out, null, 2) + '\n';
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
    tree.push({ path: CONTENT_PATH, mode: '100644', type: 'blob', sha: await blob(b64) });

    msg('Saving…');
    const newTree = await gh('/git/trees', {
      method: 'POST', body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree }),
    });
    const commit = await gh('/git/commits', {
      method: 'POST',
      body: JSON.stringify({ message: 'Update site content from admin panel', tree: newTree.sha, parents: [ref.object.sha] }),
    });
    await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });

    content = normalize(out);
    store.del('adminDraft');
    render();
    msg('Published! The live site updates within a minute or two.');
  } catch (err) {
    msg('Publish failed. ' + err.message, true);
  } finally {
    $('publishBtn').disabled = false;
  }
});

function msg(text, isError = false) {
  $('publishMsg').textContent = text;
  $('publishMsg').className = 'msg' + (isError ? ' error' : '');
}

// Stay logged in for this browser tab.
if (store.get('adminAuth', sessionStorage) === '1') showDashboard();
