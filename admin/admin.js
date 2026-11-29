// Admin panel for a static site.
// NOTE: this login runs in the browser, so it only keeps casual visitors out.
// Real protection for the site comes from the GitHub token needed to publish.

// SHA-256 of "username:password". To change the login, replace this value with
// the SHA-256 of "NewUser:NewPassword".
const CREDENTIAL_HASH = 'e00b1dac8ebf93fbb0ab2a0ac04b9a49919394ae47322a562130dd1a20196d32';
const BRANCH = 'main';
const CONTENT_PATH = 'content.json';
const UPLOAD_DIR = 'assets/uploads';
const MAX_IMAGE_WIDTH = 2400; // uploaded images are resized to at most this width

const { TAB_IDS, normalize, h, slug } = window.SiteDefaults;

const RATIOS = [
  ['21:9', '21:9 – extra wide'], ['3:1', '3:1 – banner'], ['2:1', '2:1 – wide'],
  ['16:9', '16:9 – widescreen'], ['3:2', '3:2 – photo'], ['4:3', '4:3 – classic'],
  ['1:1', '1:1 – square'], ['4:5', '4:5 – portrait'], ['custom', 'Custom…'],
];
const LINK_HINT = 'Full web address (https://…), or a page of this site: #/about, #/products, #/products?cat=hand-tools, #/companies, #/distributor, #/gallery, #/contact, #/enquire';

const ICON_OPTIONS = [
  ['box', 'Box (small orders)'], ['sprout', 'Sprout (new / growing)'], ['truck', 'Truck (transport)'],
  ['pin', 'Map pin (location)'], ['warehouse', 'Warehouse'], ['shield', 'Shield (trust)'],
  ['handshake', 'Handshake (relationships)'], ['users', 'People'], ['star', 'Star'], ['check', 'Tick'], ['grid', 'Grid (categories)'], ['tag', 'Tag (offers)'], ['list', 'List (enquiry)'], ['phone', 'Phone'], ['mail', 'Email'], ['chat', 'Chat'], ['clock', 'Clock'],
];
const PARA_HINT = 'Leave an empty line between paragraphs. Start a paragraph with ! to highlight it.';

const $ = id => document.getElementById(id);
const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); return true; } catch { return false; } },
  del(k, s = localStorage) { try { s.removeItem(k); } catch {} },
};

let content = null;
let currentPage = 'site';
let previews = [];         // functions that (re)draw live previews on the current page
let destroyers = [];       // cleanup for those previews
let uid = 0;
const nextId = () => 'f' + ++uid;

// ---------- Login ----------
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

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
async function loadPublished() {
  try {
    return normalize(await (await fetch('../' + CONTENT_PATH, { cache: 'no-store' })).json());
  } catch {
    return normalize({});
  }
}

async function showDashboard() {
  $('loginView').hidden = true;
  $('dashView').hidden = false;
  const draft = store.get('adminDraft');
  content = draft ? normalize(JSON.parse(draft)) : await loadPublished();
  $('saveState').hidden = !draft;
  const saved = store.get('adminPage');
  currentPage = pageIds().includes(saved) ? saved : 'site';
  renderTabsBar();
  renderPage(currentPage);
}

// ---------- Change tracking (auto-saved draft) ----------
let draftTimer, previewTimer;
function changed() {
  $('saveState').hidden = false;
  $('saveState').textContent = 'Unpublished changes';
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    if (!store.set('adminDraft', JSON.stringify(content))) {
      $('saveState').textContent = 'Unpublished changes (too big to keep in browser – publish soon)';
    }
  }, 400);
  clearTimeout(previewTimer);
  previewTimer = setTimeout(drawPreviews, 250);
}

function drawPreviews() {
  destroyers.forEach(f => f());
  destroyers = previews.map(p => p());
}

// ---------- Admin tabs ----------
const pageIds = () => ['site', ...content.tabOrder, 'publish'];

function pageLabel(id) {
  if (id === 'site') return 'Site & top';
  if (id === 'publish') return 'Publish';
  const t = content.tabs[id];
  return (t.label || id) + (t.enabled ? '' : ' (off)');
}

function renderTabsBar() {
  const bar = $('adminTabs');
  bar.innerHTML = '';
  pageIds().forEach(id => {
    bar.append(h('button', {
      type: 'button', role: 'tab', class: 'tab-btn' + (TAB_IDS.includes(id) && !content.tabs[id].enabled ? ' off' : ''),
      'aria-selected': String(id === currentPage),
      onclick: () => renderPage(id),
    }, pageLabel(id)));
  });
}

function renderPage(id) {
  currentPage = id;
  store.set('adminPage', id);
  destroyers.forEach(f => f());
  destroyers = [];
  previews = [];
  const main = $('page');
  main.innerHTML = '';
  const build = { site: sitePage, publish: publishPage }[id] || tabPage;
  main.append(...[build(id)].flat().filter(Boolean));
  renderTabsBar();
  drawPreviews();
  const sel = $('adminTabs').querySelector('[aria-selected="true"]');
  if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- Form building blocks ----------
const card = (title, ...kids) => h('section', { class: 'card' }, h('h2', {}, title), kids);
const grid = (cls, ...kids) => h('div', { class: 'grid ' + cls }, kids);
const hint = text => h('p', { class: 'hint' }, text);
const sub = text => h('h3', { class: 'sub' }, text);

function adminSrc(src) {
  return /^(data:|https?:|\/)/i.test(src) ? src : '../' + src;
}

function field(obj, key, o = {}) {
  const id = nextId();
  const type = o.type || 'text';
  const set = v => { obj[key] = v; changed(); if (o.onChange) o.onChange(v); };
  let input;

  if (type === 'checkbox') {
    input = h('input', { type: 'checkbox', id, checked: !!obj[key], onchange: e => set(e.target.checked) });
    return h('label', { class: 'check', htmlFor: id }, input, o.label);
  }
  if (type === 'image') return imageField(obj, key, o);
  if (type === 'file') return fileField(obj, key, o);
  if (type === 'checks') {
    const cur = new Set(obj[key] || []);
    return h('div', { class: 'field' }, h('p', { class: 'lbl' }, o.label),
      h('div', { class: 'check-grid' }, o.options.map(([v, t]) => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: cur.has(v), onchange: e => {
          const set = new Set(obj[key] || []);
          if (e.target.checked) set.add(v); else set.delete(v);
          obj[key] = o.options.map(([x]) => x).filter(x => set.has(x));
          changed();
        } }), t))),
      o.hint && hint(o.hint));
  }
  if (type === 'lines') {
    input = h('textarea', { id, rows: o.rows || 4, placeholder: o.placeholder || '', value: (obj[key] || []).join('\n'),
      oninput: e => set(e.target.value.split('\n').map(x => x.trim()).filter(Boolean)) });
    return h('div', { class: 'field' }, h('label', { htmlFor: id }, o.label), input, o.hint && hint(o.hint));
  }
  if (type === 'ratio') return ratioField(obj, key, o);
  if (type === 'color') {
    const val = h('span', { class: 'hint' }, obj[key]);
    input = h('input', { type: 'color', id, value: obj[key], oninput: e => { val.textContent = e.target.value; set(e.target.value); } });
    return h('div', { class: 'field' }, h('label', { htmlFor: id }, o.label), h('div', { class: 'color-row' }, input, val));
  }
  if (type === 'textarea') {
    input = h('textarea', { id, rows: o.rows || 4, placeholder: o.placeholder || '', value: obj[key] ?? '', oninput: e => set(e.target.value) });
  } else if (type === 'select') {
    input = h('select', { id, onchange: e => set(o.number ? +e.target.value : e.target.value) },
      o.options.map(([v, t]) => h('option', { value: String(v) }, t)));
    input.value = String(obj[key]);
  } else if (type === 'number') {
    input = h('input', {
      type: 'number', id, min: o.min, max: o.max, step: o.step, placeholder: o.placeholder || '',
      value: obj[key] ?? '', oninput: e => set(e.target.value === '' ? '' : +e.target.value),
    });
  } else {
    input = h('input', { type, id, placeholder: o.placeholder || '', value: obj[key] ?? '', oninput: e => set(e.target.value) });
    if (o.suggest) {
      const listId = id + '-list';
      input.setAttribute('list', listId);
      return h('div', { class: 'field' }, h('label', { htmlFor: id }, o.label), input,
        h('datalist', { id: listId }, o.suggest().map(x => h('option', { value: x }))), o.hint && hint(o.hint));
    }
  }
  return h('div', { class: 'field' }, h('label', { htmlFor: id }, o.label), input, o.hint && hint(o.hint));
}

function imageField(obj, key, o) {
  const id = nextId();
  const thumb = h('img', { class: 'thumb' + (o.contain ? ' contain' : ''), alt: '' });
  const status = h('p', { class: 'hint' });
  const url = h('input', {
    id, placeholder: 'https://… (or choose an image above)',
    oninput: e => { obj[key] = e.target.value.trim(); show(false); changed(); },
  });
  const file = h('input', {
    type: 'file', accept: 'image/*', hidden: true,
    onchange: async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      status.textContent = 'Preparing image…';
      try {
        obj[key] = await processImage(f, o.maxWidth || MAX_IMAGE_WIDTH, o.keepTransparency);
        show(true);
        changed();
      } catch (err) {
        status.textContent = err.message;
      }
    },
  });
  const remove = h('button', { type: 'button', class: 'secondary', onclick: () => { obj[key] = ''; show(true); changed(); } }, 'Remove');
  function show(updateUrl) {
    const v = obj[key] || '';
    thumb.hidden = !v;
    if (v) thumb.src = adminSrc(v);
    if (updateUrl) url.value = v.startsWith('data:') ? '' : v;
    status.textContent = v.startsWith('data:') ? 'New image – uploads when you publish.' : '';
    remove.hidden = !v;
  }
  show(true);
  return h('div', { class: 'field' },
    h('label', { htmlFor: id }, o.label || 'Image'),
    thumb,
    h('div', { class: 'row', style: 'margin-top:8px' }, h('label', { class: 'btn secondary' }, 'Choose image', file), remove),
    url, status, o.hint && hint(o.hint));
}

function fileField(obj, key, o) {
  const status = h('p', { class: 'hint' });
  const show = () => {
    const v = obj[key] || '';
    status.textContent = !v ? 'No file yet.' : v.startsWith('data:') ? 'New file – uploads when you publish.' : 'Current file: ' + v.split('/').pop();
    remove.hidden = !v;
  };
  const input = h('input', {
    type: 'file', accept: o.accept || 'application/pdf', hidden: true,
    onchange: e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) { status.textContent = 'This file is larger than 15 MB. Please make it smaller first.'; return; }
      const r = new FileReader();
      r.onload = () => { obj[key] = r.result; show(); changed(); };
      r.readAsDataURL(f);
    },
  });
  const remove = h('button', { type: 'button', class: 'secondary', onclick: () => { obj[key] = ''; show(); changed(); } }, 'Remove');
  show();
  return h('div', { class: 'field' }, h('p', { class: 'lbl' }, o.label),
    h('div', { class: 'row', style: 'margin-top:4px' }, h('label', { class: 'btn secondary' }, o.button || 'Choose file', input), remove),
    status, o.hint && hint(o.hint));
}

function ratioField(obj, key, o) {
  const id = nextId();
  const known = RATIOS.some(([v]) => v === obj[key] && v !== 'custom');
  const custom = h('input', {
    placeholder: 'e.g. 5:2', value: known ? '' : obj[key] || '', hidden: known,
    oninput: e => { obj[key] = e.target.value.trim(); changed(); },
  });
  const sel = h('select', {
    id,
    onchange: e => {
      const custom_ = e.target.value === 'custom';
      custom.hidden = !custom_;
      obj[key] = custom_ ? custom.value.trim() : e.target.value;
      if (custom_) custom.focus();
      changed();
    },
  }, RATIOS.map(([v, t]) => h('option', { value: v }, t)));
  sel.value = known ? obj[key] : 'custom';
  return h('div', { class: 'field' }, h('label', { htmlFor: id }, o.label), sel, custom);
}

// Repeating list (images, offers, products…) with add / move / delete.
function listEditor(arr, { name, fields, blank, only }) {
  const wrap = h('div');
  function render() {
    wrap.innerHTML = '';
    arr.forEach((item, i) => {
      if (only && !only(item)) return;
      wrap.append(h('div', { class: 'section-item' },
        h('div', { class: 'slide-head' },
          h('h3', {}, `${name} ${i + 1}`),
          h('div', { class: 'row', style: 'margin:0' },
            h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move up', onclick: () => move(i, -1) }, '↑'),
            h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move down', onclick: () => move(i, 1) }, '↓'),
            h('button', {
              type: 'button', class: 'danger',
              onclick: () => { if (confirm(`Delete ${name.toLowerCase()} ${i + 1}?`)) { arr.splice(i, 1); render(); changed(); } },
            }, 'Delete'))),
        fields(item, i, arr)));
    });
    if (!arr.length) wrap.append(hint(`No ${name.toLowerCase()}s yet.`));
    wrap.append(h('div', { class: 'row' }, h('button', {
      type: 'button', class: 'secondary',
      onclick: () => {
        arr.push(blank());
        render();
        changed();
        const items = wrap.querySelectorAll('.section-item');
        items[items.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    }, `+ Add ${name.toLowerCase()}`)));
  }
  function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    render();
    changed();
  }
  render();
  return wrap;
}

function previewBox(draw, note) {
  const el = h('div');
  previews.push(() => draw(el));
  return [sub('Preview'), h('div', { class: 'preview-box' }, el), note && hint(note)];
}

// ---------- Page: Site & top ----------
function sitePage() {
  const tk = content.ticker;
  const sl = content.slider;
  return [
    card('Site',
      grid('two',
        field(content, 'siteName', { label: 'Site name (shown in the menu bar)' }),
        field(content, 'logo', { type: 'image', label: 'Small logo (menu bar)', maxWidth: 600, keepTransparency: true, contain: true, hint: 'Shown next to the site name at the top of every page.' })),
      field(content, 'logoFull', { type: 'image', label: 'Full logo (footer)', maxWidth: 1200, keepTransparency: true, contain: true, hint: 'Shown as it is, at its own shape, in the footer.' }),
      grid('three',
        field(content, 'footerSubtitle', { label: 'Footer line 1', placeholder: 'Wholesale Trading & Distribution' }),
        field(content, 'footerLocation', { label: 'Footer line 2 (location)', placeholder: 'Avinashi, Tamil Nadu' }),
        field(content, 'footerText', { label: 'Footer tagline', placeholder: 'Your Growth Is Our Commitment.' }))),

    card('Downloadable catalogue',
      hint('Upload your catalogue as a PDF and visitors can download it from the Products page. Without a PDF, the "Download Catalogue" button opens a printable list of your categories and products that visitors can save as PDF.'),
      field(content, 'catalogPdf', { type: 'file', label: 'Catalogue PDF', button: 'Choose PDF' })),

    card('Menu tabs',
      hint('Order of the tabs in the site menu. Open a tab above to rename it, turn it on or off, or edit its content.'),
      menuOrder()),

    card('Offer running text',
      hint('Scrolling text at the very top of the site, above the images.'),
      field(tk, 'enabled', { type: 'checkbox', label: 'Show the running text on the site' }),
      grid('three',
        field(tk, 'speed', { type: 'select', number: true, label: 'Speed', options: [[30, 'Slow'], [60, 'Normal'], [100, 'Fast'], [160, 'Very fast']] }),
        field(tk, 'background', { type: 'color', label: 'Background colour' }),
        field(tk, 'textColor', { type: 'color', label: 'Text colour' })),
      sub('Offers'),
      listEditor(tk.items, {
        name: 'Offer',
        blank: () => ({ text: '', link: '', newTab: false }),
        fields: it => [
          grid('two',
            field(it, 'text', { label: 'Text', placeholder: 'e.g. 20% off this week!' }),
            field(it, 'link', { label: 'Link when clicked (optional)', placeholder: 'https://… or #/products', hint: LINK_HINT })),
          field(it, 'newTab', { type: 'checkbox', label: 'Open link in a new tab' }),
        ],
      }),
      previewBox(el => SiteTicker(el, tk, { preview: true }), 'Links don\'t open in the preview. On the site the text pauses on hover or tap.')),

    card('Top image slider',
      field(sl, 'enabled', { type: 'checkbox', label: 'Show the slider on the site' }),
      grid('two',
        field(sl, 'showOn', { type: 'select', label: 'Show on', options: [['home', 'First tab only (Home)'], ['all', 'Every tab']] }),
        field(sl, 'interval', { type: 'number', min: 1, max: 120, step: 0.5, label: 'Time each image stays (seconds)', hint: 'You can set a different time for a single image below.' })),
      field(sl, 'fit', { type: 'select', label: 'How images fill the frame', options: [['cover', 'Fill the frame (edges may be cropped)'], ['contain', 'Show the whole image (may leave bars)']] }),
      sub('Image size (shape)'),
      hint('Width : height. The slider keeps this shape on every screen size.'),
      grid('three',
        field(sl, 'aspectDesktop', { type: 'ratio', label: 'Desktop & laptop' }),
        field(sl, 'aspectTablet', { type: 'ratio', label: 'Tablet' }),
        field(sl, 'aspectMobile', { type: 'ratio', label: 'Mobile' })),
      grid('two',
        field(sl, 'maxHeight', { type: 'number', min: 0, step: 10, label: 'Maximum height (pixels, 0 = no limit)' }),
        field(sl, 'maxWidth', { type: 'number', min: 0, step: 10, label: 'Maximum width (pixels, 0 = full width)' })),
      sub('Images'),
      listEditor(sl.slides, {
        name: 'Image',
        blank: () => ({ image: '', link: '', newTab: false, alt: '', duration: '' }),
        fields: s => h('div', { class: 'slide-item' },
          field(s, 'image', { type: 'image', label: 'Picture' }),
          h('div', {},
            field(s, 'link', { label: 'Link when clicked (optional)', placeholder: 'https://… or #/products', hint: LINK_HINT }),
            field(s, 'newTab', { type: 'checkbox', label: 'Open link in a new tab' }),
            grid('two',
              field(s, 'alt', { label: 'Description (for screen readers)', placeholder: 'What the image shows' }),
              field(s, 'duration', { type: 'number', min: 1, max: 120, step: 0.5, label: 'Time for this image (seconds)', placeholder: 'Default' })))),
      }),
      previewBox(el => SiteSlider(el, sl, { base: '../', preview: true }), 'Links don\'t open in the preview. Resize the window to see tablet and mobile shapes.')),
  ];
}

function menuOrder() {
  const wrap = h('div', { class: 'menu-order' });
  function render() {
    wrap.innerHTML = '';
    content.tabOrder.forEach((id, i) => {
      const t = content.tabs[id];
      wrap.append(h('div', { class: 'menu-row' + (t.enabled ? '' : ' off') },
        h('button', { type: 'button', class: 'linklike', onclick: () => renderPage(id) }, t.label || id),
        h('span', { class: 'pill ' + (t.enabled ? 'on' : '') }, t.enabled ? 'On' : 'Off'),
        h('div', { class: 'row', style: 'margin:0' },
          h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move up', onclick: () => move(i, -1) }, '↑'),
          h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move down', onclick: () => move(i, 1) }, '↓'))));
    });
  }
  function move(i, d) {
    const o = content.tabOrder;
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    render();
    renderTabsBar();
    changed();
  }
  render();
  return wrap;
}

// ---------- Pages: one per site tab ----------
function tabSettings(id) {
  const t = content.tabs[id];
  return card('Tab settings',
    field(t, 'enabled', { type: 'checkbox', label: 'Show this tab on the site', onChange: renderTabsBar }),
    grid('two',
      field(t, 'label', { label: 'Tab name (in the menu)', onChange: renderTabsBar }),
      field(t, 'title', { label: 'Page heading' })),
    id === content.tabOrder.find(x => content.tabs[x].enabled) &&
      hint('This is the first tab that is switched on, so it is the page visitors see first.'));
}

function seoCard(t) {
  return card('Search engines',
    field(t, 'seoTitle', { label: 'Page title (browser tab & Google)', hint: 'About 50–65 characters works best.' }),
    field(t, 'metaDescription', { type: 'textarea', rows: 3, label: 'Short description (Google & link previews)', hint: 'About 140–160 characters.' }));
}

function formFields(fields) {
  return [hint('Choose which boxes visitors see, rename them, and mark which must be filled in.'),
    fields.map(f => h('div', { class: 'section-item' },
      field(f, 'label', { label: `Box name (${f.key})` }),
      h('div', { class: 'row', style: 'margin-top:0' },
        field(f, 'show', { type: 'checkbox', label: 'Show' }),
        field(f, 'required', { type: 'checkbox', label: 'Required' }))))];
}

function enquiryReady() {
  const e = content.tabs.enquire;
  return (e.method === 'form' && /^https:\/\//i.test(e.formUrl)) || (e.method === 'whatsapp' && /\d{10,}/.test(String(e.whatsapp).replace(/\D/g, ''))) || (e.method === 'email' && !!e.email);
}

function enquiryStatus() {
  const e = content.tabs.enquire;
  return h('p', { class: 'status-box ' + (enquiryReady() ? 'ok' : 'warn') },
    enquiryReady() ? `Working – enquiries are sent by ${{ form: 'the form service', whatsapp: 'WhatsApp', email: 'email' }[e.method]}.`
      : 'Not set up yet – visitors cannot send forms until you choose where enquiries go (Request Quote tab → "Where enquiries go").');
}

function enquiryStatusCard() {
  return card('Enquiry forms status', enquiryStatus(),
    hint('All forms (Contact, New Distributor, Enquiry Cart) use the "Where enquiries go" setting in the Request Quote tab. Best option: a free form service (formspree.io) – every enquiry is stored in your Formspree inbox and emailed to you, and visitors see a thank-you message.'),
    currentPage !== 'enquire' && h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('enquire') }, 'Open enquiry settings')));
}

function sectionCard(title, sec, ...kids) {
  return card(title, field(sec, 'show', { type: 'checkbox', label: 'Show this section' }), kids);
}

const tabContent = {
  about: t => [
    seoCard(t),
    sectionCard('1. Top banner', t.hero,
      hint('The main heading is the "Page heading" in Tab settings above.'),
      field(t.hero, 'subheading', { label: 'Sub-heading', hint: 'Separate phrases with | to show them as separate gold points.' }),
      field(t.hero, 'description', { type: 'textarea', rows: 3, label: 'Description' }),
      grid('two',
        field(t.hero, 'buttonText', { label: 'Button text' }),
        field(t.hero, 'buttonLink', { label: 'Button link', placeholder: '#/contact', hint: LINK_HINT })),
      field(t.hero, 'image', { type: 'image', label: 'Background photo (warehouse or partnership)', hint: 'Shown behind a purple tint so the text stays readable.' }),
      sub('Highlight boxes under the banner'),
      listEditor(t.hero.badges, {
        name: 'Highlight',
        blank: () => ({ icon: 'check', text: '' }),
        fields: b => grid('two',
          field(b, 'text', { label: 'Text' }),
          field(b, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    sectionCard('2. Who we are', t.who,
      field(t.who, 'heading', { label: 'Heading' }),
      field(t.who, 'body', { type: 'textarea', rows: 12, label: 'Text', hint: PARA_HINT }),
      h('div', { class: 'slide-item' },
        field(t.who, 'image', { type: 'image', label: 'Photo (shown on the right)' }),
        h('div', {},
          field(t.who, 'imageAlt', { label: 'Photo description (for screen readers)' }),
          field(t.who, 'caption', { label: 'Label on the photo', placeholder: 'Our warehouse in Avinashi' })))),
    sectionCard('3. Our mission', t.mission,
      field(t.mission, 'heading', { label: 'Heading' }),
      field(t.mission, 'text', { type: 'textarea', rows: 3, label: 'Text' })),
    sectionCard('4. Our vision', t.vision,
      field(t.vision, 'heading', { label: 'Heading' }),
      field(t.vision, 'text', { type: 'textarea', rows: 3, label: 'Text' })),
    sectionCard('5. Why choose us', t.why,
      field(t.why, 'heading', { label: 'Heading' }),
      sub('Cards'),
      hint('Highlighted cards get the purple and gold style and appear first and larger.'),
      listEditor(t.why.cards, {
        name: 'Card',
        blank: () => ({ icon: 'check', featured: false, title: '', text: '' }),
        fields: x => [
          grid('two',
            field(x, 'title', { label: 'Title' }),
            field(x, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
          field(x, 'text', { type: 'textarea', rows: 3, label: 'Description' }),
          field(x, 'featured', { type: 'checkbox', label: 'Highlight this card' }),
        ],
      })),
    sectionCard('6. Our warehouse', t.infra,
      field(t.infra, 'heading', { label: 'Heading' }),
      field(t.infra, 'body', { type: 'textarea', rows: 5, label: 'Text', hint: PARA_HINT }),
      sub('Photo gallery'),
      hint('Warehouse, stock, packing and transport photos. The first photo is shown largest.'),
      listEditor(t.infra.gallery, {
        name: 'Photo',
        blank: () => ({ image: '', caption: '' }),
        fields: g => h('div', { class: 'slide-item' },
          field(g, 'image', { type: 'image', label: 'Photo' }),
          field(g, 'caption', { label: 'Caption' })),
      })),
    sectionCard('7. Our distribution network (Tamil Nadu map)', t.network,
      field(t.network, 'heading', { label: 'Heading' }),
      field(t.network, 'body', { type: 'textarea', rows: 3, label: 'Text' })),
    sectionCard('8. Business philosophy (purple band)', t.philosophy,
      field(t.philosophy, 'heading', { label: 'Heading' }),
      field(t.philosophy, 'body', { type: 'textarea', rows: 6, label: 'Text', hint: 'Leave an empty line between paragraphs.' }),
      field(t.philosophy, 'highlight', { label: 'Highlighted line (gold)' })),
    sectionCard('9. Let\'s grow together (closing)', t.cta,
      field(t.cta, 'heading', { label: 'Heading' }),
      field(t.cta, 'body', { type: 'textarea', rows: 4, label: 'Text', hint: 'Leave an empty line between paragraphs.' }),
      field(t.cta, 'tagline', { label: 'Bold line' }),
      grid('two',
        field(t.cta, 'buttonText', { label: 'Button text' }),
        field(t.cta, 'buttonLink', { label: 'Button link', placeholder: '#/enquire', hint: LINK_HINT }))),
  ],

  home: t => [
    seoCard(t),
    card('1. Top introduction',
      field(t, 'eyebrow', { label: 'Small line above the heading' }),
      hint('The big heading is the "Page heading" in Tab settings above.'),
      field(t, 'subtitle', { type: 'textarea', rows: 2, label: 'Sub-heading (bold line)' }),
      field(t, 'description', { type: 'textarea', rows: 3, label: 'Supporting text' }),
      grid('two',
        field(t, 'buttonText', { label: 'Main button text' }),
        field(t, 'buttonLink', { label: 'Main button link', hint: LINK_HINT })),
      grid('two',
        field(t, 'button2Text', { label: 'Second button text' }),
        field(t, 'button2Link', { label: 'Second button link' })),
      sub('Three highlight boxes'),
      listEditor(t.highlights, {
        name: 'Highlight',
        blank: () => ({ icon: 'check', text: '' }),
        fields: b => grid('two', field(b, 'text', { label: 'Text' }), field(b, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    sectionCard('2. Product categories', t.categories,
      field(t.categories, 'heading', { label: 'Heading' }),
      field(t.categories, 'intro', { label: 'Text' }),
      hint('The category cards come from the Products tab.')),
    sectionCard('3. Why choose us', t.why,
      field(t.why, 'heading', { label: 'Heading' }),
      listEditor(t.why.cards, {
        name: 'Point',
        blank: () => ({ icon: 'check', featured: false, title: '', text: '' }),
        fields: x => [
          grid('two', field(x, 'title', { label: 'Title' }), field(x, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
          field(x, 'text', { type: 'textarea', rows: 2, label: 'Description' }),
          field(x, 'featured', { type: 'checkbox', label: 'Highlight (purple card)' }),
        ],
      })),
    sectionCard('4. New distributor promotion', t.promo,
      field(t.promo, 'heading', { label: 'Heading' }),
      field(t.promo, 'body', { type: 'textarea', rows: 4, label: 'Text' }),
      field(t.promo, 'highlight', { label: 'Highlights', hint: 'Separate with | to show them as gold badges.' }),
      grid('two', field(t.promo, 'buttonText', { label: 'Button text' }), field(t.promo, 'buttonLink', { label: 'Button link' })),
      field(t.promo, 'image', { type: 'image', label: 'Picture' })),
    sectionCard('5. Tamil Nadu map', t.coverage,
      field(t.coverage, 'heading', { label: 'Heading' }),
      field(t.coverage, 'body', { type: 'textarea', rows: 3, label: 'Text' })),
    sectionCard('6. Brands', t.brands,
      field(t.brands, 'heading', { label: 'Heading' }),
      field(t.brands, 'intro', { label: 'Text' }),
      hint('Shown only when brands are added in the Brands tab.')),
    sectionCard('7. Featured products', t.featured,
      grid('two', field(t.featured, 'heading', { label: 'Heading' }), field(t.featured, 'count', { type: 'number', min: 1, max: 24, label: 'How many to show' })),
      hint('Tick "Featured on home page" on products in the Products tab.')),
    sectionCard('8. New arrivals', t.newArrivals,
      field(t.newArrivals, 'heading', { label: 'Heading' }),
      hint('Shows products marked "New arrival".')),
    sectionCard('9. Special offers', t.offers,
      field(t.offers, 'heading', { label: 'Heading' }),
      hint('Shows products that have an offer text.')),
    sectionCard('10. Customer reviews', t.testimonials,
      h('p', { class: 'status-box warn' }, 'Only add genuine reviews, and only with the customer\'s permission. The section stays hidden until you add a permitted review or your Google reviews link.'),
      field(t.testimonials, 'heading', { label: 'Heading' }),
      field(t.testimonials, 'intro', { label: 'Text (optional)' }),
      field(t.testimonials, 'googleUrl', { type: 'url', label: 'Google reviews link (optional)', placeholder: 'https://g.page/r/…', hint: 'From your Google Business Profile → "Ask for reviews" / share link.' }),
      listEditor(t.testimonials.items, {
        name: 'Review',
        blank: () => ({ text: '', name: '', business: '', location: '', permitted: false }),
        fields: r => [
          field(r, 'text', { type: 'textarea', rows: 3, label: 'What the customer said' }),
          grid('three', field(r, 'name', { label: 'Customer name' }), field(r, 'business', { label: 'Business name (optional)' }), field(r, 'location', { label: 'Location (optional)' })),
          field(r, 'permitted', { type: 'checkbox', label: 'The customer has given permission to publish this' }),
        ],
      })),
    sectionCard('11. Closing banner', t.cta,
      field(t.cta, 'heading', { label: 'Heading' }),
      field(t.cta, 'text', { type: 'textarea', rows: 3, label: 'Text' }),
      grid('two', field(t.cta, 'buttonText', { label: 'Button text' }), field(t.cta, 'buttonLink', { label: 'Button link' }))),
  ],

  products: t => {
    const catOptions = () => t.categories.map(x => [x.id || slug(x.name), x.name || '(unnamed)']);
    const brandNames = () => [...new Set([...content.tabs.companies.items.map(b => b.name), ...t.items.map(p => p.brand)].filter(Boolean))];
    const subNames = p => (t.categories.find(x => (x.id || slug(x.name)) === p.category)?.subcategories) || [];
    let filter = store.get('adminProdFilter', sessionStorage) || '';
    const missing = t.items.filter(p => !p.image || !p.brand || !p.model).length;
    const prodList = h('div');
    const drawProducts = () => {
      prodList.innerHTML = '';
      const shown = filter ? t.items.filter(p => p.category === filter) : t.items;
      prodList.append(listEditor(t.items, {
        name: 'Product',
        only: filter ? p => p.category === filter : null,
        blank: () => ({ id: '', name: '', category: filter || (t.categories[0]?.id || ''), subcategory: '', brand: '', model: '', description: '', specs: [], variants: '', image: '', isNew: false, isFeatured: false, offer: '' }),
        fields: p => [
          h('div', { class: 'slide-item' },
            field(p, 'image', { type: 'image', label: 'Product photo', maxWidth: 1200, contain: true }),
            h('div', {},
              field(p, 'name', { label: 'Product name *' }),
              grid('two',
                field(p, 'category', { type: 'select', label: 'Category *', options: catOptions() }),
                field(p, 'subcategory', { label: 'Subcategory', suggest: () => subNames(p) })),
              grid('two',
                field(p, 'brand', { label: 'Brand', suggest: brandNames, hint: 'Only brands you actually supply.' }),
                field(p, 'model', { label: 'Model number' })))),
          field(p, 'description', { type: 'textarea', rows: 3, label: 'Description' }),
          sub('Technical specifications'),
          listEditor(p.specs, {
            name: 'Specification',
            blank: () => ({ label: '', value: '' }),
            fields: x => grid('two', field(x, 'label', { label: 'Name', placeholder: 'e.g. Power' }), field(x, 'value', { label: 'Value', placeholder: 'e.g. 850 W' })),
          }),
          field(p, 'variants', { type: 'textarea', rows: 2, label: 'Available variants / sizes', placeholder: 'One per line, e.g. 10 mm\n12 mm', hint: 'Visitors can pick one when they enquire.' }),
          grid('three',
            field(p, 'isFeatured', { type: 'checkbox', label: 'Featured on home page' }),
            field(p, 'isNew', { type: 'checkbox', label: 'New arrival' }),
            field(p, 'offer', { label: 'Special offer text (optional)', placeholder: 'e.g. Special price this month' })),
        ],
      }));
      if (filter && !shown.length) prodList.prepend(hint('No products in this category yet.'));
    };
    drawProducts();
    return [
      seoCard(t),
      card('Page text',
        field(t, 'intro', { type: 'textarea', rows: 3, label: 'Text under the heading' })),
      card('Categories',
        hint('Each category gets its own page and card. Subcategories become filter buttons on the category page.'),
        listEditor(t.categories, {
          name: 'Category',
          blank: () => ({ id: '', name: '', description: '', image: '', subcategories: [] }),
          fields: x => h('div', { class: 'slide-item' },
            field(x, 'image', { type: 'image', label: 'Category photo', maxWidth: 1200 }),
            h('div', {},
              field(x, 'name', { label: 'Category name', onChange: v => {
                const used = t.items.some(p => p.category === x.id && x.id);
                if (!used) x.id = slug(v);
              } }),
              field(x, 'description', { type: 'textarea', rows: 2, label: 'Short description' }),
              field(x, 'subcategories', { type: 'lines', rows: 4, label: 'Subcategories (one per line)' }))),
        })),
      card('Products',
        missing ? h('p', { class: 'status-box warn' }, `${missing} product(s) are missing a photo, brand or model number – these show as "to be updated" on the site.`) : null,
        hint('Add only real products you supply. Each product gets its own page with "Enquire for Price", "Add to Enquiry Cart" and WhatsApp buttons.'),
        h('div', { class: 'field' }, h('label', { htmlFor: 'prodFilter' }, 'Show products in'),
          h('select', { id: 'prodFilter', onchange: e => { filter = e.target.value; store.set('adminProdFilter', filter, sessionStorage); drawProducts(); } },
            h('option', { value: '' }, `All categories (${t.items.length})`),
            catOptions().map(([v, l]) => h('option', { value: v, selected: v === filter }, `${l} (${t.items.filter(p => p.category === v).length})`)))),
        prodList),
    ];
  },

  companies: t => [
    seoCard(t),
    card('Page text', field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 })),
    card('Brands',
      h('p', { class: 'status-box warn' }, 'Add only brands you actually supply, and use their official logos. Do not describe yourself as an "authorised" dealer unless the brand has authorised you.'),
      listEditor(t.items, {
        name: 'Brand',
        blank: () => ({ name: '', description: '', logo: '', categories: [], link: '', newTab: true }),
        fields: x => h('div', { class: 'slide-item' },
          field(x, 'logo', { type: 'image', label: 'Official logo', maxWidth: 800, keepTransparency: true, contain: true, hint: 'Shown at its own shape (square, oval or round).' }),
          h('div', {},
            field(x, 'name', { label: 'Brand name', hint: 'Use exactly the same spelling as in your products.' }),
            field(x, 'description', { type: 'textarea', label: 'Short description', rows: 2 }),
            field(x, 'categories', { type: 'checks', label: 'Product categories', options: content.tabs.products.categories.map(c => [c.id || slug(c.name), c.name]) }),
            field(x, 'link', { label: 'Brand website (optional)', placeholder: 'https://…' }))),
      })),
  ],

  distributor: t => [
    seoCard(t),
    card('1. Top banner',
      hint('The main heading is the "Page heading" in Tab settings above.'),
      field(t, 'subheading', { label: 'Sub-heading' }),
      field(t, 'ctaText', { label: 'Button text (goes to the form)' }),
      field(t, 'image', { type: 'image', label: 'Background photo' })),
    card('2. Introduction & benefits',
      field(t, 'body', { type: 'textarea', rows: 8, label: 'Text', hint: 'The first paragraph is shown as a heading. Leave an empty line between paragraphs.' }),
      sub('Benefits'),
      listEditor(t.benefits, {
        name: 'Benefit',
        blank: () => ({ icon: 'check', text: '' }),
        fields: b => grid('two', field(b, 'text', { label: 'Text' }), field(b, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    sectionCard('3. Steps', t.steps,
      field(t.steps, 'heading', { label: 'Heading' }),
      listEditor(t.steps.items, {
        name: 'Step',
        blank: () => ({ title: '', text: '' }),
        fields: x => [field(x, 'title', { label: 'Title' }), field(x, 'text', { type: 'textarea', rows: 2, label: 'Text' })],
      })),
    card('4. Distributor registration form',
      enquiryStatus(),
      field(t.form, 'heading', { label: 'Heading' }),
      field(t.form, 'intro', { type: 'textarea', rows: 2, label: 'Text' }),
      formFields(t.form.fields),
      grid('two', field(t.form, 'buttonText', { label: 'Button text' }), field(t.form, 'successTitle', { label: 'Thank-you heading' })),
      field(t.form, 'successMessage', { label: 'Thank-you message', hint: 'Shown after the visitor\'s first name.' }),
      hint('"Interested Product Categories" lists your categories from the Products tab automatically.')),
  ],

  gallery: t => [
    seoCard(t),
    card('Page text', field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 })),
    card('Photo categories',
      field(t, 'categories', { type: 'lines', rows: 5, label: 'Categories (one per line)', hint: 'Categories without photos show "Photos coming soon".' })),
    card('Photos',
      h('p', { class: 'status-box warn' }, 'Use real photos of your own warehouse, stock, packing and dispatch. Don\'t use stock photos as if they show your business.'),
      listEditor(t.photos, {
        name: 'Photo',
        blank: () => ({ image: '', caption: '', category: t.categories[0] || '' }),
        fields: g => h('div', { class: 'slide-item' },
          field(g, 'image', { type: 'image', label: 'Photo' }),
          h('div', {},
            field(g, 'category', { type: 'select', label: 'Category', options: t.categories.map(x => [x, x]) }),
            field(g, 'caption', { label: 'Caption (optional)' }))),
      })),
  ],

  enquire: t => [
    seoCard(t),
    enquiryStatusCard(),
    card('Enquiry cart page',
      hint('Visitors add products (and their own items) with quantities, then send them all in one enquiry. A "Send on WhatsApp" button appears once a WhatsApp number is set in Contact Us.'),
      field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 }),
      grid('two',
        field(t, 'buttonText', { label: 'Button text' }),
        field(t, 'successTitle', { label: 'Thank-you heading' })),
      field(t, 'successMessage', { label: 'Thank-you message', hint: 'Shown after the visitor\'s first name.' })),
    card('Where enquiries go (all forms on the site)',
      field(t, 'method', {
        type: 'select', label: 'When a visitor presses the button',
        options: [
          ['email', 'Open their email app with a message to you'],
          ['whatsapp', 'Open WhatsApp with a message to your number'],
          ['form', 'Send it to a form service (e.g. Formspree)'],
        ],
        onChange: () => renderPage('enquire'),
      }),
      t.method === 'email' && field(t, 'email', { type: 'email', label: 'Your email address', placeholder: 'you@example.com' }),
      t.method === 'whatsapp' && field(t, 'whatsapp', { type: 'tel', label: 'Your WhatsApp number', placeholder: '919876543210', hint: 'With country code, digits only (91 for India).' }),
      t.method === 'form' && field(t, 'formUrl', {
        type: 'url', label: 'Form service address', placeholder: 'https://formspree.io/f/…',
        hint: 'Create a free form at formspree.io and paste its address here. Enquiries then arrive in your email without the visitor needing an email app.',
      })),
    card('Reassurance points (below the form)',
      listEditor(t.sidePoints, {
        name: 'Point',
        blank: () => ({ icon: 'check', text: '' }),
        fields: x => grid('two',
          field(x, 'text', { label: 'Text' }),
          field(x, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    card('Customer detail boxes', formFields(t.fields)),
  ],

  contact: t => {
    const missing = [['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['hours', 'Working hours']].filter(([k]) => !t[k]).map(([, l]) => l);
    return [
      enquiryStatusCard(),
      seoCard(t),
      card('Contact details',
        missing.length ? h('p', { class: 'status-box warn' }, 'Placeholders showing "Coming soon" on the site: ' + missing.join(', ') + '. Fill them in below.') : null,
        grid('two',
          field(t, 'phone', { type: 'tel', label: 'Business phone number', placeholder: 'e.g. +91 98765 43210' }),
          field(t, 'whatsapp', { type: 'tel', label: 'WhatsApp number', placeholder: '919876543210', hint: 'With country code, digits only (91 for India). Turns on the WhatsApp buttons.' })),
        grid('two',
          field(t, 'email', { type: 'email', label: 'Email address' }),
          field(t, 'hours', { type: 'textarea', rows: 2, label: 'Working hours', placeholder: 'Mon – Sat: 9:00 AM – 7:00 PM' })),
        field(t, 'address', { type: 'textarea', rows: 3, label: 'Warehouse address', hint: 'Used for the map and "Get directions" too.' }),
        field(t, 'showMap', { type: 'checkbox', label: 'Show a Google map' }),
        field(t, 'mapUrl', { label: 'Google Maps embed link (optional)', placeholder: 'https://www.google.com/maps/embed?pb=…', hint: 'For an exact pin: Google Maps → Share → Embed a map → copy only the link inside src="…". Empty = map of the address.' })),
      card('1. Top banner',
        field(t.hero, 'show', { type: 'checkbox', label: 'Show this section' }),
        hint('The main heading is the "Page heading" in Tab settings above.'),
        field(t.hero, 'subheading', { label: 'Sub-heading' }),
        field(t.hero, 'description', { type: 'textarea', rows: 3, label: 'Description' }),
        grid('two',
          field(t.hero, 'button1Text', { label: 'First button (goes to the form)' }),
          field(t.hero, 'button2Text', { label: 'Second button text' })),
        field(t.hero, 'button2Link', { label: 'Second button link', placeholder: '#/distributor' }),
        field(t.hero, 'image', { type: 'image', label: 'Background photo (warehouse / dispatch)' }),
        hint('Call Now and WhatsApp buttons appear automatically once the numbers are filled in.')),
      card('2. Enquiry form',
        field(t.form, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.form, 'heading', { label: 'Heading' }),
        field(t.form, 'intro', { type: 'textarea', rows: 2, label: 'Text' }),
        sub('Enquiry type choices'),
        listEditor(t.form.types, {
          name: 'Choice',
          blank: () => '',
          fields: (_, i, list) => field(list, i, { label: 'Text shown in the list' }),
        }),
        sub('Form boxes'),
        formFields(t.form.fields),
        grid('two',
          field(t.form, 'buttonText', { label: 'Button text' }),
          field(t.form, 'successTitle', { label: 'Thank-you heading' })),
        field(t.form, 'successMessage', { label: 'Thank-you message', hint: 'Shown after the visitor\'s first name, e.g. "Ravi, we will contact you soon…"' })),
      card('3. New distributor promotion',
        field(t.promo, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.promo, 'heading', { label: 'Heading' }),
        field(t.promo, 'body', { type: 'textarea', rows: 4, label: 'Text' }),
        field(t.promo, 'highlight', { label: 'Highlights', hint: 'Separate with | to show them as gold badges.' }),
        grid('two',
          field(t.promo, 'buttonText', { label: 'Button text' }),
          field(t.promo, 'buttonLink', { label: 'Button link', placeholder: '#/distributor' })),
        field(t.promo, 'image', { type: 'image', label: 'Picture' })),
      card('4. Tamil Nadu map',
        field(t.coverage, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.coverage, 'heading', { label: 'Heading' }),
        field(t.coverage, 'body', { type: 'textarea', rows: 3, label: 'Text' })),
      card('5. Contact information',
        field(t.info, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.info, 'heading', { label: 'Heading' }),
        field(t.info, 'intro', { label: 'Text' }),
        hint('The details themselves are edited in "Contact details" above.')),
      card('6. Frequently asked questions',
        field(t.faq, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.faq, 'heading', { label: 'Heading' }),
        hint('Keep answers to facts you can stand by – no delivery times or guarantees you cannot keep.'),
        listEditor(content.faq, {
          name: 'Question',
          blank: () => ({ q: '', a: '' }),
          fields: x => [field(x, 'q', { label: 'Question' }), field(x, 'a', { type: 'textarea', rows: 3, label: 'Answer' })],
        })),
      card('7. Closing banner',
        field(t.cta, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.cta, 'heading', { label: 'Heading' }),
        field(t.cta, 'body', { type: 'textarea', rows: 3, label: 'Text' }),
        field(t.cta, 'buttonText', { label: 'Button text (goes to the form)' })),
    ];
  },
};

function tabPage(id) {
  return [tabSettings(id), ...tabContent[id](content.tabs[id])];
}

// ---------- Page: Publish ----------
function publishPage() {
  const repo = h('input', { id: 'repo', value: store.get('adminRepo') || guessRepo(), placeholder: 'owner/name' });
  const token = h('input', { id: 'token', type: 'password', value: store.get('adminToken') || '', placeholder: 'github_pat_…' });
  const msgEl = h('p', { id: 'publishMsg', class: 'msg' });
  return [
    card('Publish',
      h('p', { class: 'muted' },
        'Publishing saves all your changes, including new images, to the GitHub repository so the live site updates. ',
        'It needs a GitHub fine-grained token with "Contents: read and write" access to this repository only. The token is kept in this browser.'),
      grid('two',
        h('div', { class: 'field' }, h('label', { htmlFor: 'repo' }, 'Repository (owner/name)'), repo),
        h('div', { class: 'field' }, h('label', { htmlFor: 'token' }, 'GitHub token'), token)),
      h('div', { class: 'row' },
        h('button', { id: 'publishBtn', type: 'button', onclick: publish }, 'Publish to site'),
        h('button', { type: 'button', class: 'secondary', onclick: download }, 'Download content.json'),
        h('button', { type: 'button', class: 'danger', onclick: discard }, 'Discard unpublished changes')),
      msgEl,
      hint('Your changes are kept automatically in this browser until you publish.')),
  ];
}

function msg(text, isError = false) {
  const el = $('publishMsg');
  if (!el) return;
  el.textContent = text;
  el.className = 'msg' + (isError ? ' error' : '');
}

function guessRepo() {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const repo = location.pathname.split('/').filter(Boolean)[0];
  return m && repo && repo !== 'admin' ? `${m[1]}/${repo}` : 'sureshkumargranixian/my-website';
}

function download() {
  const blob = new Blob([JSON.stringify(content, null, 2) + '\n'], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'content.json' });
  a.click();
  URL.revokeObjectURL(a.href);
}

async function discard() {
  if (!confirm('Throw away all unpublished changes and reload what is live on the site?')) return;
  store.del('adminDraft');
  content = await loadPublished();
  $('saveState').hidden = true;
  renderPage('publish');
  msg('Unpublished changes discarded.');
}

// Resize big photos so the site stays fast.
function processImage(file, maxWidth, keepTransparency) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.naturalWidth);
      const c = h('canvas', { width: Math.round(img.naturalWidth * scale), height: Math.round(img.naturalHeight * scale) });
      const ctx = c.getContext('2d');
      if (!keepTransparency) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(keepTransparency ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}

// Find every new (not yet uploaded) image anywhere in the content.
function collectNewImages(obj, found = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && /^data:(image\/|application\/pdf)/.test(v)) found.push([obj, k]);
    else if (v && typeof v === 'object') collectNewImages(v, found);
  }
  return found;
}

function problems() {
  const out = [];
  if (!content.tabOrder.some(id => content.tabs[id].enabled)) out.push('Turn on at least one tab.');
  content.slider.slides.forEach((s, i) => { if (!s.image) out.push(`Slider image ${i + 1} has no picture.`); });
  content.tabs.products.items.forEach((p, i) => { if (!p.name) out.push(`Product ${i + 1} has no name.`); });
  content.tabs.products.categories.forEach((x, i) => { if (!x.name) out.push(`Category ${i + 1} has no name.`); });
  return out;
}

// ---------- Publish via GitHub API (one commit with images + content) ----------
async function publish() {
  const repo = $('repo').value.trim();
  const token = $('token').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return msg('Enter the repository as owner/name.', true);
  if (!token) return msg('Enter a GitHub token to publish.', true);
  const issues = problems();
  if (!issues.length) content = normalize(content); // fixes product and category ids before saving
  if (issues.length) return msg('Please fix first: ' + issues.join(' '), true);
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

  const btn = $('publishBtn');
  btn.disabled = true;
  try {
    msg('Publishing…');
    const ref = await gh(`/git/ref/heads/${BRANCH}`);
    const baseCommit = await gh(`/git/commits/${ref.object.sha}`);

    const out = structuredClone(content);
    out.ticker.items = out.ticker.items.filter(i => String(i.text || '').trim());
    const tree = [];
    const stamp = Date.now();
    const images = collectNewImages(out);
    for (const [n, [obj, key]] of images.entries()) {
      msg(`Uploading file ${n + 1} of ${images.length}…`);
      const ext = obj[key].startsWith('data:application/pdf') ? 'pdf' : obj[key].startsWith('data:image/png') ? 'png' : 'jpg';
      const path = `${UPLOAD_DIR}/${stamp}-${n + 1}.${ext}`;
      tree.push({ path, mode: '100644', type: 'blob', sha: await blob(obj[key].split(',')[1]) });
      obj[key] = path;
    }
    const bytes = new TextEncoder().encode(JSON.stringify(out, null, 2) + '\n');
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    tree.push({ path: CONTENT_PATH, mode: '100644', type: 'blob', sha: await blob(btoa(bin)) });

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
    $('saveState').hidden = true;
    msg('Published! The live site updates within a minute or two.');
  } catch (err) {
    msg('Publish failed. ' + err.message, true);
  } finally {
    btn.disabled = false;
  }
}

// Stay logged in for this browser tab.
if (store.get('adminAuth', sessionStorage) === '1') showDashboard();
