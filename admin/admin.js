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

const { TAB_IDS, normalize, h } = window.SiteDefaults;

const RATIOS = [
  ['21:9', '21:9 – extra wide'], ['3:1', '3:1 – banner'], ['2:1', '2:1 – wide'],
  ['16:9', '16:9 – widescreen'], ['3:2', '3:2 – photo'], ['4:3', '4:3 – classic'],
  ['1:1', '1:1 – square'], ['4:5', '4:5 – portrait'], ['custom', 'Custom…'],
];
const LINK_HINT = 'Full web address (https://…), or a tab of this site: #/about, #/products, #/companies, #/enquire, #/contact';

const ICON_OPTIONS = [
  ['box', 'Box (small orders)'], ['sprout', 'Sprout (new / growing)'], ['truck', 'Truck (transport)'],
  ['pin', 'Map pin (location)'], ['warehouse', 'Warehouse'], ['shield', 'Shield (trust)'],
  ['handshake', 'Handshake (relationships)'], ['users', 'People'], ['star', 'Star'], ['check', 'Tick'], ['phone', 'Phone'], ['mail', 'Email'], ['chat', 'Chat'], ['clock', 'Clock'],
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
function listEditor(arr, { name, fields, blank }) {
  const wrap = h('div');
  function render() {
    wrap.innerHTML = '';
    arr.forEach((item, i) => {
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
      field(content, 'footerText', { label: 'Footer tagline', placeholder: 'Your Business. Your Growth. Our Commitment.' })),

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

function sectionCard(title, sec, ...kids) {
  return card(title, field(sec, 'show', { type: 'checkbox', label: 'Show this section' }), kids);
}

const tabContent = {
  about: t => [
    card('Search engines',
      field(t, 'seoTitle', { label: 'Page title (browser tab & Google)', hint: 'About 50–65 characters works best.' }),
      field(t, 'metaDescription', { type: 'textarea', rows: 3, label: 'Short description (Google & link previews)', hint: 'About 140–160 characters.' })),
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
    sectionCard('3. Why choose us', t.why,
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
    sectionCard('4. Our infrastructure', t.infra,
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
    sectionCard('5. Business philosophy (purple band)', t.philosophy,
      field(t.philosophy, 'heading', { label: 'Heading' }),
      field(t.philosophy, 'body', { type: 'textarea', rows: 6, label: 'Text', hint: 'Leave an empty line between paragraphs.' }),
      field(t.philosophy, 'highlight', { label: 'Highlighted line (gold)' })),
    sectionCard('6. Closing call to action', t.cta,
      field(t.cta, 'heading', { label: 'Heading' }),
      field(t.cta, 'body', { type: 'textarea', rows: 4, label: 'Text', hint: 'Leave an empty line between paragraphs.' }),
      field(t.cta, 'tagline', { label: 'Bold line' }),
      grid('two',
        field(t.cta, 'buttonText', { label: 'Button text' }),
        field(t.cta, 'buttonLink', { label: 'Button link', placeholder: '#/enquire', hint: LINK_HINT }))),
  ],

  home: t => [
    card('Top introduction',
      field(t, 'eyebrow', { label: 'Small line above the heading' }),
      hint('The big heading is the "Page heading" in Tab settings above.'),
      field(t, 'subtitle', { type: 'textarea', rows: 2, label: 'Text under the heading' }),
      grid('two',
        field(t, 'buttonText', { label: 'Main button text' }),
        field(t, 'buttonLink', { label: 'Main button link', hint: LINK_HINT })),
      grid('two',
        field(t, 'button2Text', { label: 'Second button text' }),
        field(t, 'button2Link', { label: 'Second button link' })),
      sub('Highlight boxes'),
      listEditor(t.highlights, {
        name: 'Highlight',
        blank: () => ({ icon: 'check', text: '' }),
        fields: b => grid('two',
          field(b, 'text', { label: 'Text' }),
          field(b, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    card('Featured on the home page',
      field(t, 'showProducts', { type: 'checkbox', label: 'Show products' }),
      grid('two',
        field(t, 'productsHeading', { label: 'Products heading' }),
        field(t, 'productCount', { type: 'number', min: 1, max: 12, label: 'How many products' })),
      field(t, 'showCompanies', { type: 'checkbox', label: 'Show company logos' }),
      field(t, 'companiesHeading', { label: 'Companies heading' })),
    card('Closing banner (purple)',
      field(t.cta, 'show', { type: 'checkbox', label: 'Show this banner' }),
      field(t.cta, 'heading', { label: 'Heading' }),
      field(t.cta, 'text', { type: 'textarea', rows: 3, label: 'Text' }),
      grid('two',
        field(t.cta, 'buttonText', { label: 'Button text' }),
        field(t.cta, 'buttonLink', { label: 'Button link' }))),
    card('Welcome text',
      grid('two', field(t, 'aboutTitle', { label: 'Heading' }), field(t, 'aboutLinkText', { label: '"Read more" link text' })),
      field(t, 'about', { type: 'textarea', label: 'Text', rows: 5, hint: 'Leave an empty line between paragraphs.' }),
      sub('More sections'),
      listEditor(t.sections, {
        name: 'Section',
        blank: () => ({ title: 'New section', body: '' }),
        fields: s => [field(s, 'title', { label: 'Title' }), field(s, 'body', { type: 'textarea', label: 'Text' })],
      })),
  ],

  products: t => [
    card('Tab content',
      field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 }),
      field(t, 'enquireButton', { type: 'checkbox', label: 'Show an "Enquire" button on each product (opens the Enquire tab)' }),
      sub('Products'),
      listEditor(t.items, {
        name: 'Product',
        blank: () => ({ name: '', price: '', description: '', image: '', link: '', newTab: false }),
        fields: p => h('div', { class: 'slide-item' },
          field(p, 'image', { type: 'image', label: 'Photo', maxWidth: 1200 }),
          h('div', {},
            grid('two',
              field(p, 'name', { label: 'Name' }),
              field(p, 'price', { label: 'Price (optional)', placeholder: 'e.g. ₹499' })),
            field(p, 'description', { type: 'textarea', label: 'Description', rows: 3 }),
            field(p, 'link', { label: '"View details" link (optional)', placeholder: 'https://…', hint: LINK_HINT }),
            field(p, 'newTab', { type: 'checkbox', label: 'Open link in a new tab' }))),
      })),
  ],

  companies: t => [
    card('Tab content',
      field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 }),
      sub('Companies'),
      listEditor(t.items, {
        name: 'Company',
        blank: () => ({ name: '', description: '', logo: '', link: '', newTab: true }),
        fields: x => h('div', { class: 'slide-item' },
          field(x, 'logo', { type: 'image', label: 'Logo', maxWidth: 800, keepTransparency: true, contain: true }),
          h('div', {},
            field(x, 'name', { label: 'Company name' }),
            field(x, 'description', { type: 'textarea', label: 'Description (optional)', rows: 3 }),
            field(x, 'link', { label: 'Website (optional)', placeholder: 'https://…' }),
            field(x, 'newTab', { type: 'checkbox', label: 'Open website in a new tab' }))),
      })),
  ],

  enquire: t => [
    card('Tab content',
      field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 }),
      grid('two',
        field(t, 'buttonText', { label: 'Button text' }),
        field(t, 'successMessage', { label: 'Thank-you message (form service only)' }))),
    card('Where enquiries go',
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
    card('Side panel',
      hint('Shown next to the form on larger screens and below it on phones. Phone and WhatsApp from the Contact tab are added automatically.'),
      field(t, 'sideHeading', { label: 'Heading' }),
      listEditor(t.sidePoints, {
        name: 'Point',
        blank: () => ({ icon: 'check', text: '' }),
        fields: x => grid('two',
          field(x, 'text', { label: 'Text' }),
          field(x, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    card('Form fields',
      hint('Choose which boxes visitors see, rename them, and mark which must be filled in.'),
      t.fields.map(f => h('div', { class: 'section-item' },
        field(f, 'label', { label: `Box name (${f.key})` }),
        h('div', { class: 'row', style: 'margin-top:0' },
          field(f, 'show', { type: 'checkbox', label: 'Show' }),
          field(f, 'required', { type: 'checkbox', label: 'Required' }))))),
  ],

  contact: t => {
    const e = content.tabs.enquire;
    const ready = (e.method === 'form' && /^https:\/\//i.test(e.formUrl)) || (e.method === 'whatsapp' && /\d{10,}/.test(String(e.whatsapp).replace(/\D/g, ''))) || (e.method === 'email' && e.email);
    const typeOptions = () => content.tabs.contact.form.types.map((x, i) => [i, x || `Option ${i + 1}`]);
    const missing = [['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['hours', 'Working hours']].filter(([k]) => !t[k]).map(([, l]) => l);
    return [
      card('Enquiry form status',
        h('p', { class: 'status-box ' + (ready ? 'ok' : 'warn') },
          ready ? `Working – enquiries are sent by ${{ form: 'the form service', whatsapp: 'WhatsApp', email: 'email' }[e.method]}.`
                : 'Not set up yet – visitors cannot send the form until you choose where enquiries go.'),
        hint('The contact form uses the "Where enquiries go" settings in the Enquire now tab. Best option: a free form service (formspree.io) – enquiries arrive in your email and visitors see a thank-you message.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('enquire') }, 'Open enquiry settings'))),
      card('Search engines',
        field(t, 'seoTitle', { label: 'Page title (browser tab & Google)' }),
        field(t, 'metaDescription', { type: 'textarea', rows: 3, label: 'Short description (Google & link previews)' })),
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
        field(t.hero, 'button2Type', { type: 'select', number: true, label: 'Second button pre-selects enquiry type', options: typeOptions() }),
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
        t.form.fields.map(f => h('div', { class: 'section-item' },
          field(f, 'label', { label: `Box name (${f.key})` }),
          h('div', { class: 'row', style: 'margin-top:0' },
            field(f, 'show', { type: 'checkbox', label: 'Show' }),
            field(f, 'required', { type: 'checkbox', label: 'Required' })))),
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
          field(t.promo, 'buttonType', { type: 'select', number: true, label: 'Button pre-selects enquiry type', options: typeOptions() })),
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
      card('6. Closing banner',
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
    if (typeof v === 'string' && v.startsWith('data:image/')) found.push([obj, k]);
    else if (v && typeof v === 'object') collectNewImages(v, found);
  }
  return found;
}

function problems() {
  const out = [];
  if (!content.tabOrder.some(id => content.tabs[id].enabled)) out.push('Turn on at least one tab.');
  content.slider.slides.forEach((s, i) => { if (!s.image) out.push(`Slider image ${i + 1} has no picture.`); });
  return out;
}

// ---------- Publish via GitHub API (one commit with images + content) ----------
async function publish() {
  const repo = $('repo').value.trim();
  const token = $('token').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return msg('Enter the repository as owner/name.', true);
  if (!token) return msg('Enter a GitHub token to publish.', true);
  const issues = problems();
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
      msg(`Uploading image ${n + 1} of ${images.length}…`);
      const ext = obj[key].startsWith('data:image/png') ? 'png' : 'jpg';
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
