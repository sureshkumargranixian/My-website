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

const { TAB_IDS, normalize, h, slug, seoInfo } = window.SiteDefaults;

const RATIOS = [
  ['21:9', '21:9 – extra wide'], ['3:1', '3:1 – banner'], ['2:1', '2:1 – wide'],
  ['16:9', '16:9 – widescreen'], ['3:2', '3:2 – photo'], ['4:3', '4:3 – classic'],
  ['1:1', '1:1 – square'], ['4:5', '4:5 – portrait'], ['custom', 'Custom…'],
];
const LINK_HINT = 'Full web address (https://…), or a page of this site: #/about, #/products, #/products?cat=hand-tools, #/companies, #/gallery, #/contact, #/enquire';

const ICON_OPTIONS = [
  ['verified', 'Verified seal'], ['calendar', 'Calendar (since)'], ['receipt', 'Bill / GST'], ['rupee', 'Rupee (payment)'],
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
  const pub = await loadPublished();
  if (hash === (pub.adminHash || CREDENTIAL_HASH)) {
    store.set('adminAuth', '1', sessionStorage);
    $('pass').value = '';
    showDashboard();
  } else {
    $('loginMsg').textContent = 'Wrong username or password.';
  }
});

$('navBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
$('navScrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
$('publishTop').addEventListener('click', () => { renderPage('publish'); window.scrollTo({ top: 0 }); });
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
  published = await loadPublished();
  content = draft ? normalize(JSON.parse(draft)) : structuredClone(published);
  $('saveState').hidden = !draft;
  currentPage = 'dashboard';
  renderTabsBar();
  renderPage(currentPage);
  ghInfo(true).then(() => { if (currentPage === 'dashboard') renderPage('dashboard', true); else updateHeaderTime(); });
}

// ---------- Change tracking (auto-saved draft) ----------
let draftTimer, previewTimer;
// Write the draft now (also when the page is closed or reloaded, so no edit is lost)
function flushDraft() {
  if (!draftTimer) return;
  clearTimeout(draftTimer); draftTimer = null;
  if (!store.set('adminDraft', JSON.stringify(content))) $('saveState').textContent = 'Unpublished changes (too big to keep in browser – publish soon)';
}
window.addEventListener('pagehide', flushDraft);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDraft(); });

// ---------- Activity log (what was edited, when) ----------
let published = null;
let lastField = '';
document.addEventListener('focusin', e => {
  const f = e.target.closest && e.target.closest('.field, label.check, .img-field');
  if (!f) return;
  const l = f.querySelector('label, .lbl');
  lastField = (f.matches('label.check') ? f.textContent : l ? l.textContent : '').trim().slice(0, 60);
});
const ACT_KEY = 'adminActivity';
function activity() { try { return JSON.parse(store.get(ACT_KEY) || '[]'); } catch { return []; } }
function logActivity(what) {
  const list = activity();
  const now = Date.now();
  const page = pageLabel(currentPage).replace(' (off)', '');
  const top = list[0];
  if (top && !top.published && top.page === page && top.what === what && now - top.t < 90000) top.t = now;
  else list.unshift({ t: now, page, pageId: currentPage, what });
  store.set(ACT_KEY, JSON.stringify(list.slice(0, 60)));
}
function changed() {
  logActivity(lastField || 'Edited');
  $('saveState').hidden = false;
  $('saveState').textContent = 'Unpublished changes';
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    draftTimer = null;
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
const HIDDEN_TABS = ['distributor']; // removed from the site and the admin panel
const pageIds = () => ['dashboard', ...content.tabOrder.filter(id => !HIDDEN_TABS.includes(id)), 'site', 'seo', 'publish'];

function pageLabel(id) {
  if (id === 'dashboard') return 'Dashboard';
  if (id === 'site') return 'Site & top';
  if (id === 'publish') return 'Publish';
  if (id === 'seo') return 'SEO';
  const t = content.tabs[id];
  return (t.label || id) + (t.enabled ? '' : ' (off)');
}

const NAV_ICONS = {
  site: 'M4 5h16v4H4zM4 11h10v8H4zM16 11h4v8h-4z', home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', about: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5',
  products: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8', companies: 'M20 12l-8 8-8-8V4h8z M8 8h.01', distributor: 'M12 21v-9M12 12c0-4.4 3-7 8-7 0 4.4-3 7-8 7zM12 15c0-3-2-5-7-5 0 3 2 5 7 5',
  catalogue: 'M5 4h11l3 3v13H5zM9 9h6M9 13h6M9 17h4', gallery: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4', contact: 'M4 6h16v12H4zM4 7l8 6 8-6', enquire: 'M7 3h10v18H7zM10 8h4M10 12h4M10 16h2',
  seo: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', publish: 'M12 16V4M7 9l5-5 5 5M5 20h14',
};
NAV_ICONS.dashboard = 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z';
const NAV_SUB = { dashboard: 'Overview & activity', site: 'Logo, slider, ticker, trust tags', seo: 'Google keywords & pages', publish: 'Make changes live' };
const PAGE_INFO = {
  dashboard: 'Your website at a glance: content counts, visitors, enquiries, recent changes and things to finish.',
  site: 'Settings used on every page: site name and logos, top slider, running offer text, trust tags, watermark and footer.',
  seo: 'Help customers find you on Google: keywords, page titles and descriptions, and a to-do list for each product page.',
  publish: 'Send all your changes to the live website. Changes stay in this browser until you publish.',
  home: 'The first page visitors see, top to bottom: introduction, main brands, categories, new arrivals, how ordering works and closing banner. The scrolling banner images are under Site & top.',
  about: 'Your company story: who you are, mission and vision, why choose you, warehouse photos and the proprietor.',
  products: 'Your catalogue: categories, product types and every product with photos, brand, offers, best sellers and share links.',
  companies: 'The brands you deal in, their logos, product categories and downloadable catalogues / price lists.',
  distributor: 'The "Become a distributor" page: benefits, simple steps and the registration form.',
  catalogue: 'A view-only catalogue page: every brand one after another with all its products, photos and descriptions. It updates automatically from the Products tab.',
  gallery: 'Photos of your warehouse, stock, packing and dispatch, grouped by category.',
  contact: 'Phone, WhatsApp, email, address, hours, GST, payment & dispatch terms, map, FAQ and the WhatsApp chat button.',
  enquire: 'The Request Quote page: one enquiry form (products & quantities plus customer details) and where enquiries are delivered (WhatsApp, email or form).',
};
const NAV_GROUPS = [['Overview', ['dashboard']], ['Catalogue', ['products', 'companies', 'catalogue']], ['Website pages', null], ['Settings', ['site', 'seo']], ['', ['publish']]];
function renderTabsBar() {
  const bar = $('adminTabs');
  bar.innerHTML = '';
  const groupOf0 = id => NAV_GROUPS.findIndex(([, list]) => (list ? list.includes(id) : TAB_IDS.includes(id)));
  const ids = pageIds().map((id, i) => [id, i]).sort((a, b) => groupOf0(a[0]) - groupOf0(b[0]) || a[1] - b[1]).map(x => x[0]);
  const groupOf = id => NAV_GROUPS.findIndex(([, list]) => (list ? list.includes(id) : TAB_IDS.includes(id)));
  let lastGroup = -1;
  ids.forEach(id => {
    const g = groupOf(id);
    if (g !== lastGroup) { lastGroup = g; if (NAV_GROUPS[g][0]) bar.append(h('p', { class: 'nav-group' }, NAV_GROUPS[g][0])); }
    const off = TAB_IDS.includes(id) && !content.tabs[id].enabled;
    bar.append(h('button', {
      type: 'button', role: 'tab', class: 'tab-btn' + (off ? ' off' : '') + (id === 'publish' ? ' is-publish' : ''),
      'aria-selected': String(id === currentPage),
      onclick: () => { document.body.classList.remove('nav-open'); renderPage(id); window.scrollTo({ top: 0 }); },
    },
      h('span', { class: 'nav-ico', innerHTML: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${NAV_ICONS[id] || NAV_ICONS.site}"/></svg>` }),
      h('span', { class: 'nav-txt' }, h('span', {}, pageLabel(id).replace(' (off)', '')), off ? h('small', {}, 'Hidden on site') : NAV_SUB[id] ? h('small', {}, NAV_SUB[id]) : null)));
    // sections of the open page, for quick jumps
    if (id === currentPage) {
      const secs = [...document.querySelectorAll('#page > .card > h2')].map(x => x.closest('.card'));
      if (secs.length > 1) bar.append(h('div', { class: 'nav-secs' }, secs.map(sec => h('button', { type: 'button', class: 'nav-sec', onclick: () => { document.body.classList.remove('nav-open'); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, sec.querySelector('h2').textContent))));
    }
  });
  // on phones the tab row scrolls sideways: keep the open tab in view
  requestAnimationFrame(() => { const on = bar.querySelector('[aria-selected="true"]'); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' }); });
}

function renderPage(id, keepScroll) {
  const y = window.scrollY;
  currentPage = id;
  store.set('adminPage', id);
  destroyers.forEach(f => f());
  destroyers = [];
  previews = [];
  const main = $('page');
  main.innerHTML = '';
  const build = { dashboard: dashboardPage, site: sitePage, publish: publishPage, seo: seoPage }[id] || tabPage;
  main.append(pageHeader(id), ...[build(id)].flat().filter(Boolean));
  renderTabsBar();
  if (keepScroll) window.scrollTo({ top: y });
  drawPreviews();
  const sel = $('adminTabs').querySelector('[aria-selected="true"]');
  if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- Time helpers ----------
const fmtTime = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
function ago(t) {
  const s = Math.round((Date.now() - new Date(t).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago';
  if (s < 86400 * 30) return Math.round(s / 86400) + ' days ago';
  return fmtTime(t);
}

// ---------- GitHub: change history and live-site status ----------
let ghData = null; // { commits, run, at, error }
async function ghInfo(force) {
  if (ghData && !force && Date.now() - ghData.at < 120000) return ghData;
  const repo = store.get('adminRepo') || guessRepo();
  const token = store.get('adminToken');
  const headers = { Accept: 'application/vnd.github+json', ...(token ? { Authorization: 'Bearer ' + token } : {}) };
  const get = path => fetch(`https://api.github.com/repos/${repo}${path}`, { headers }).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status === 403 ? 'GitHub limit reached – try again in a few minutes' : 'GitHub returned ' + r.status))));
  try {
    const [commits, runs] = await Promise.all([get('/commits?per_page=15'), get('/actions/runs?per_page=1').catch(() => null)]);
    ghData = { commits, run: runs && runs.workflow_runs && runs.workflow_runs[0], at: Date.now() };
  } catch (e) {
    ghData = { commits: [], run: null, at: Date.now(), error: e.message || 'Could not reach GitHub' };
  }
  return ghData;
}
function updateHeaderTime() {
  const el = document.querySelector('.ph-live');
  if (el && ghData && ghData.commits[0]) el.textContent = 'Live site last updated ' + ago(ghData.commits[0].commit.committer.date);
}

// ---------- Counts used on the dashboard and page headers ----------
function stats(c = content) {
  const T = c.tabs, P = T.products;
  const items = P.items.filter(p => p.name);
  const brands = T.companies.items.filter(b => b.name);
  return {
    products: items.length, categories: P.categories.length, types: P.categories.reduce((n, k) => n + (k.subcategories || []).length, 0),
    offers: items.filter(p => p.isOffer).length, best: items.filter(p => p.isBestSeller).length, newp: items.filter(p => p.isNew).length,
    brands: brands.length, logos: brands.filter(b => b.logo).length, downloads: brands.reduce((n, b) => n + (b.docs || []).filter(d => d.file || d.link).length, 0),
    reviews: (T.home.testimonials.items || []).filter(r => r && (r.text || r.quote)).length, faq: (c.faq || []).length,
    gallery: (T.gallery.photos || []).filter(g => g.image).length, slides: c.slider.slides.filter(x => x.image).length,
    missingPhoto: items.filter(p => !p.image).length, keywords: (c.seo.keywords || []).length,
  };
}

// ---------- Page header (every admin page) ----------
function pageHeader(id) {
  const st = stats();
  const chips = {
    dashboard: [], site: [`${st.slides} slider pictures`, `${(content.trust.items || []).length} trust tags`],
    home: [`${st.offers} offers`, `${st.best} best sellers`, `${st.reviews} reviews`],
    about: [], products: [`${st.products} products`, `${st.categories} categories`, `${st.types} product types`],
    companies: [`${st.brands} brands`, `${st.logos} logos`, `${st.downloads} downloads`], distributor: [], gallery: [`${st.gallery} photos`],
    contact: [`${st.faq} FAQs`], enquire: [`Sent by ${content.tabs.enquire.method || 'whatsapp'}`], seo: [`${st.keywords} keywords`], publish: [],
  }[id] || [];
  const tab = TAB_IDS.includes(id) && content.tabs[id];
  const site = tab ? `../#/${id}` : id === 'site' ? '../' : '';
  return h('header', { class: 'page-head-admin' },
    h('div', {},
      h('h1', {}, pageLabel(id).replace(' (off)', '')),
      h('p', {}, PAGE_INFO[id] || ''),
      h('div', { class: 'ph-meta' },
        tab && h('span', { class: 'ph-chip ' + (tab.enabled ? 'on' : 'off') }, tab.enabled ? '● Shown on site' : '○ Hidden on site'),
        chips.map(x => h('span', { class: 'ph-chip' }, x)),
        h('span', { class: 'ph-live' }, ghData && ghData.commits[0] ? 'Live site last updated ' + ago(ghData.commits[0].commit.committer.date) : ''))),
    site && h('a', { class: 'btn secondary', href: site, target: '_blank', rel: 'noopener' }, 'View on site ↗'));
}

// ---------- Dashboard ----------
function dashboardPage() {
  const st = stats();
  const pending = activity().filter(a => !a.published);
  const stat = (n, label, sub, go) => h('button', { type: 'button', class: 'dash-stat', onclick: () => go && renderPage(go) }, h('strong', {}, String(n)), h('span', {}, label), sub && h('small', {}, sub));
  const checks = [
    [st.products > 0, st.products ? `${st.products} products added` : 'Add your products (none yet)', 'products'],
    [st.missingPhoto === 0, st.missingPhoto ? `${st.missingPhoto} product(s) need a main photo` : 'Every product has a photo', 'products'],
    [st.logos === st.brands, `${st.logos} of ${st.brands} brands have a logo`, 'companies'],
    [st.reviews > 0, st.reviews ? `${st.reviews} customer reviews shown` : 'Add customer reviews (none yet)', 'home'],
    [st.gallery > 0, st.gallery ? `${st.gallery} gallery photos` : 'Add real warehouse / stock photos to the Gallery', 'gallery'],
    [!!(content.tabs.contact.mapUrl || content.tabs.contact.mapLink), (content.tabs.contact.mapUrl || content.tabs.contact.mapLink) ? 'Exact Google Maps location set' : 'Add your exact Google Maps location', 'contact'],
    [content.tabs.products.categories.every(k => (k.subcategories || []).length), (() => { const e = content.tabs.products.categories.filter(k => !(k.subcategories || []).length).map(k => k.name); return e.length ? `Add product types for: ${e.join(', ')}` : 'Every category has product types'; })(), 'products'],
    [!!content.seo.googleVerification, content.seo.googleVerification ? 'Google Search Console connected' : 'Connect Google Search Console', 'seo'],
    [!!(content.analytics.goatcounter), content.analytics.goatcounter ? 'Visitor counting is on' : 'Turn on visitor counting (see below)', 'dashboard'],
    [!!published.adminHash, published.adminHash ? 'Admin password changed' : 'Change the default admin password', 'dashboard'],
  ];
  const done = checks.filter(c => c[0]).length;
  const reviews = (content.tabs.home.testimonials.items || []).filter(r => r && (r.text || r.quote)).slice(0, 3);
  const actList = h('ul', { class: 'act-list' });
  const drawAct = () => {
    actList.innerHTML = '';
    const local = activity().slice(0, 12).map(a => ({ t: a.t, title: `${a.page}: ${a.what}`, tag: a.published ? 'Published' : 'Not published', cls: a.published ? 'pub' : 'draft' }));
    const remote = (ghData && ghData.commits || []).slice(0, 12).map(cm => ({ t: cm.commit.committer.date, title: cm.commit.message.split('\n')[0], tag: 'Live', cls: 'live', by: cm.author ? cm.author.login : cm.commit.author.name }));
    const all = [...local, ...remote].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 14);
    if (!all.length) actList.append(h('li', { class: 'muted' }, ghData && ghData.error ? 'Could not load the change history: ' + ghData.error : 'No changes yet.'));
    all.forEach(a => actList.append(h('li', {},
      h('span', { class: 'act-dot ' + a.cls }),
      h('div', {}, h('strong', {}, a.title), h('small', {}, `${fmtTime(a.t)} · ${ago(a.t)}${a.by ? ' · ' + a.by : ''}`)),
      h('span', { class: 'act-tag ' + a.cls }, a.tag))));
  };
  drawAct();
  const run = ghData && ghData.run;
  const live = run
    ? (run.status !== 'completed' ? ['busy', 'Updating the live site…', 'Started ' + ago(run.created_at)]
      : run.conclusion === 'success' ? ['ok', 'Live site is up to date', 'Last update ' + ago(run.updated_at) + ' · ' + fmtTime(run.updated_at)]
        : ['bad', 'Last live-site update failed', 'Open GitHub → Actions to see why · ' + ago(run.updated_at)])
    : ['idle', ghData && ghData.error ? 'Live-site status unavailable' : 'Checking live site…', ghData && ghData.error ? ghData.error : ''];

  return [
    h('section', { class: 'dash-top' },
      h('div', { class: 'dash-live ' + live[0] }, h('span', { class: 'live-dot' }), h('div', {}, h('strong', {}, live[1]), h('small', {}, live[2]))),
      h('div', { class: 'dash-live ' + (pending.length ? 'busy' : 'ok') }, h('span', { class: 'live-dot' }),
        h('div', {}, h('strong', {}, pending.length ? `${pending.length} unpublished change${pending.length > 1 ? 's' : ''}` : 'No unpublished changes'),
          h('small', {}, pending.length ? 'Last edit ' + ago(pending[0].t) : 'Everything is live'))),
      pending.length ? h('button', { type: 'button', onclick: () => renderPage('publish') }, 'Publish now') : h('a', { class: 'btn secondary', href: '../', target: '_blank', rel: 'noopener' }, 'Open website ↗')),
    card('Your website in numbers',
      h('div', { class: 'dash-stats' },
        stat(st.products, 'Products', `${st.offers} on offer · ${st.best} best sellers`, 'products'),
        stat(st.brands, 'Brands', `${st.logos} with logo`, 'companies'),
        stat(st.categories, 'Categories', `${st.types} product types`, 'products'),
        stat(st.downloads, 'Catalogues & price lists', 'from brands', 'companies'),
        stat(st.reviews, 'Customer reviews', 'shown on home page', 'home'),
        stat(st.gallery, 'Gallery photos', '', 'gallery'),
        stat(st.faq, 'FAQs', '', 'contact'),
        stat(st.keywords, 'SEO keywords', '', 'seo'))),
    analyticsCard(),
    h('div', { class: 'dash-two' },
      card('Recent activity', hint('Changes made in this browser and every update that went live, with date and time.'), actList,
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: async () => { await ghInfo(true); drawAct(); } }, 'Refresh'))),
      card(`Finish your website (${done}/${checks.length})`,
        h('div', { class: 'progress' }, h('span', { style: `width:${Math.round(done / checks.length * 100)}%` })),
        h('ul', { class: 'check-list' }, checks.map(([ok, text, go]) => h('li', { class: ok ? 'ok' : 'todo' },
          h('span', { class: 'ck' }, ok ? '✓' : '!'), h('span', {}, text),
          !ok && go !== 'dashboard' && h('button', { type: 'button', class: 'secondary', onclick: () => renderPage(go) }, 'Fix')))))),
    h('div', { class: 'dash-two' },
      card('Customer reviews',
        reviews.length ? h('ul', { class: 'rev-list' }, reviews.map(r => h('li', {}, h('p', {}, '“' + String(r.text || r.quote).slice(0, 160) + '”'), h('small', {}, [r.name, r.business || r.place].filter(Boolean).join(' · ')))))
          : hint('No reviews yet. Ask 3–5 regular customers for a line about your service (with their permission) and add them under Home → reviews.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('home') }, 'Manage reviews'))),
      card('Quick actions',
        h('div', { class: 'quick' },
          [['Add a product', 'products'], ['Brand catalogues', 'companies'], ['Edit offers ticker', 'site'], ['Contact details', 'contact'], ['SEO check', 'seo'], ['Publish changes', 'publish']]
            .map(([t, go]) => h('button', { type: 'button', class: 'secondary', onclick: () => renderPage(go) }, t))))),
    passwordCard(),
  ];
}

// ---------- Visitors & enquiries (GoatCounter – free, privacy-friendly) ----------
function analyticsCard() {
  const A = content.analytics;
  const code = () => String(A.goatcounter || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.goatcounter\.com.*$/, '').replace(/[^a-z0-9-]/g, '');
  const box = h('div', { class: 'an-box' });
  const tokenIn = h('input', { type: 'password', value: store.get('gcToken') || '', placeholder: 'API token (kept only in this browser)', onchange: e => { store.set('gcToken', e.target.value.trim()); load(); } });
  const day = d => d.toISOString().slice(0, 10);
  async function load() {
    box.innerHTML = '';
    if (!code()) { box.append(hint('Visitor counting is off. Follow the steps below to turn it on – it is free.')); return; }
    const tok = store.get('gcToken');
    const base = `https://${code()}.goatcounter.com`;
    if (!tok) { box.append(hint('Counting is on for the live site. Add an API token below to see the numbers here, or '), h('a', { href: base, target: '_blank', rel: 'noopener' }, 'open your GoatCounter dashboard ↗')); return; }
    box.append(hint('Loading visitor numbers…'));
    const end = new Date(Date.now() + 86400000), start = new Date(Date.now() - 29 * 86400000);
    const q = `start=${day(start)}&end=${day(end)}`;
    const get = path => fetch(base + path, { headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' } }).then(r => (r.ok ? r.json() : Promise.reject(new Error('status ' + r.status))));
    try {
      const [tot, hits] = await Promise.all([get('/api/v0/stats/total?' + q), get('/api/v0/stats/hits?' + q + '&limit=100').catch(() => ({}))]);
      const days = new Map();
      const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o.day && typeof o.daily === 'number') days.set(String(o.day).slice(0, 10), (days.get(String(o.day).slice(0, 10)) || 0) + o.daily); Object.values(o).forEach(v => typeof v === 'object' && walk(v)); } };
      walk(tot);
      const series = [];
      for (let i = 29; i >= 0; i--) { const d = day(new Date(Date.now() - i * 86400000)); series.push([d, days.get(d) || 0]); }
      const sum = n => series.slice(-n).reduce((a, [, v]) => a + v, 0);
      const ev = {};
      (hits.hits || []).forEach(x => { const p = String(x.path || '').replace(/^\//, ''); const n = x.count || x.count_unique || 0; const k = p.startsWith('download') ? 'download' : p; ev[k] = (ev[k] || 0) + n; });
      const max = Math.max(1, ...series.map(([, v]) => v));
      box.innerHTML = '';
      box.append(
        h('div', { class: 'an-kpis' },
          [['Today', series[29][1]], ['Last 7 days', sum(7)], ['Last 30 days', typeof tot.total === 'number' ? tot.total : sum(30)],
            ['Enquiries (30 days)', ev['enquiry-sent'] || 0], ['WhatsApp chats', ev['whatsapp-click'] || 0], ['Calls tapped', ev['call-click'] || 0], ['Downloads', ev.download || 0], ['Shares', ev.share || 0]]
            .map(([l, n]) => h('div', { class: 'an-kpi' }, h('strong', {}, String(n)), h('span', {}, l)))),
        h('div', { class: 'an-chart', role: 'img', 'aria-label': 'Website visits per day, last 30 days' },
          series.map(([d, v]) => h('span', { class: 'bar', style: `--h:${Math.round(v / max * 100)}%`, title: `${new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${v} visit${v === 1 ? '' : 's'}` }, h('i', {})))),
        h('div', { class: 'an-axis' }, h('span', {}, new Date(series[0][0]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })), h('span', {}, 'Visits per day'), h('span', {}, 'Today')),
        h('p', { class: 'hint' }, h('a', { href: base, target: '_blank', rel: 'noopener' }, 'Full analytics on GoatCounter ↗')));
    } catch (e) {
      box.innerHTML = '';
      box.append(h('p', { class: 'status-box warn' }, `Could not load visitor numbers (${e.message}). Check the site code and API token, or `, h('a', { href: base, target: '_blank', rel: 'noopener' }, 'open GoatCounter directly ↗'), '.'));
    }
  }
  load();
  return card('Visitors & enquiries',
    box,
    h('details', { class: 'an-setup', open: !A.goatcounter },
      h('summary', {}, A.goatcounter ? 'Visitor counting settings' : 'Turn on visitor counting (free, 5 minutes)'),
      h('ol', { class: 'seo-steps' },
        h('li', {}, 'Create a free account at goatcounter.com and choose a site code, e.g. ', h('code', {}, 'srivelmurugan'), '.'),
        h('li', {}, 'Type the site code below and press Publish – the website then counts visits, enquiries, WhatsApp chats, calls, downloads and shares (no cookies, no personal data).'),
        h('li', {}, 'To see the numbers here: in GoatCounter go to Settings → API, create a token with "Read statistics" permission and paste it below.')),
      grid('two',
        field(A, 'goatcounter', { label: 'GoatCounter site code', placeholder: 'e.g. srivelmurugan', onChange: () => setTimeout(load, 600) }),
        h('div', { class: 'field' }, h('label', {}, 'API token (this browser only)'), tokenIn))));
}

// ---------- Change the admin login password ----------
function passwordCard() {
  const u = h('input', { value: 'Admin', autocomplete: 'username' });
  const p1 = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'At least 8 characters' });
  const p2 = h('input', { type: 'password', autocomplete: 'new-password' });
  const note = h('p', { class: 'hint' });
  return card('Login & security',
    hint(published.adminHash ? 'You are using your own password.' : 'You are still using the default password (Admin@1234). Change it here.'),
    grid('two', h('div', { class: 'field' }, h('label', {}, 'Username'), u), h('div', { class: 'field' }, h('label', {}, 'New password'), p1)),
    grid('two', h('div', { class: 'field' }, h('label', {}, 'Repeat new password'), p2), h('div', {})),
    h('div', { class: 'row' }, h('button', { type: 'button', onclick: async () => {
      if (p1.value.length < 8) { note.textContent = 'Use at least 8 characters.'; return; }
      if (p1.value !== p2.value) { note.textContent = 'The two passwords are different.'; return; }
      content.adminHash = await sha256(u.value.trim() + ':' + p1.value);
      changed(); logActivity('Login password changed'); flushDraft();
      p1.value = p2.value = '';
      note.textContent = 'Saved. Press Publish – the new password works from then on (the old one stops working).';
    } }, 'Change password')),
    note,
    hint('Publishing still needs your GitHub token, so nobody can change the live site with the password alone.'));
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

// Recommended pixel sizes for each place a photo is shown (width × height)
const IMG_SIZES = {
  slide: () => { const [a, b] = String(content.slider.aspectDesktop || '16:9').split(':').map(Number); return [1920, Math.round(1920 * (b || 9) / (a || 16))]; },
  banner: [1920, 640], hero: [1920, 800], portrait: [1000, 1250], wide: [1200, 800],
  gallery: [1200, 900], promo: [1250, 1000], product: [1200, 1200], category: [1200, 800],
  logo: [600, 200], logoFull: [800, 800], brandLogo: [600, 400],
};
const ratioName = (w, h) => { const g = (a, b) => (b ? g(b, a % b) : a); const d = g(w, h); return `${w / d}:${h / d}`; };

// Photo framing editor: drag to move, zoom with slider / wheel / pinch; saves exactly the bright area
function openCropper(src, o) {
  return new Promise((resolve, reject) => {
    const [RW, RH] = o.rec;
    const allowFit = !!o.contain;
    const img = new Image();
    img.onload = () => {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const stage = h('div', { class: 'crop-stage' });
      const frame = h('div', { class: 'crop-frame' }, h('span', { class: 'crop-grid' }));
      const pic = h('img', { class: 'crop-img', src, alt: '', draggable: false });
      stage.append(pic, frame);
      const zoom = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Zoom' });
      const small = iw < RW || ih < RH;
      const info = h('p', { class: 'crop-info' },
        h('span', {}, `Your photo: ${iw} × ${ih} px`), ' · ', h('span', {}, `Recommended: ${RW} × ${RH} px (${ratioName(RW, RH)})`),
        small ? h('span', { class: 'crop-warn' }, ' – smaller than recommended, it may look a little soft') : h('span', { class: 'crop-ok' }, ' ✓ good size'));
      const out = h('p', { class: 'hint crop-out' });
      const dlg = h('dialog', { class: 'crop-dlg', 'aria-label': 'Adjust photo' },
        h('div', { class: 'crop-head' }, h('h2', {}, 'Adjust the photo'), h('p', { class: 'hint' }, 'Drag the photo to choose what is shown. Zoom with the slider, mouse wheel or two fingers. Only the bright area is saved.')),
        info, stage,
        h('div', { class: 'crop-zoom' }, h('span', { 'aria-hidden': 'true' }, '−'), zoom, h('span', { 'aria-hidden': 'true' }, '+')),
        out,
        h('div', { class: 'row crop-actions' },
          h('button', { type: 'button', class: 'secondary', onclick: () => finish(null) }, 'Cancel'),
          allowFit && h('button', { type: 'button', class: 'secondary', onclick: () => { st.s = minS(); centre(); } }, 'Show whole photo'),
          h('button', { type: 'button', class: 'secondary', onclick: () => { st.s = coverS(); centre(); } }, 'Fill the frame'),
          h('button', { type: 'button', onclick: () => finish(render()) }, 'Use this')));
      document.body.append(dlg);
      dlg.showModal();
      dlg.addEventListener('cancel', e => { e.preventDefault(); finish(null); });

      let FW = 0, FH = 0;
      const st = { s: 1, x: 0, y: 0 };
      const coverS = () => Math.max(FW / iw, FH / ih);
      const minS = () => (allowFit ? Math.min(FW / iw, FH / ih) : coverS());
      const maxS = () => Math.max(coverS() * 4, minS() * 4);
      const layout = () => {
        const sw = stage.clientWidth, sh = stage.clientHeight;
        const k = Math.min((sw - 40) / RW, (sh - 40) / RH);
        FW = RW * k; FH = RH * k;
        frame.style.width = FW + 'px'; frame.style.height = FH + 'px';
      };
      const clamp = () => {
        st.s = Math.min(maxS(), Math.max(minS(), st.s));
        const w = iw * st.s, hh = ih * st.s;
        st.x = w >= FW ? Math.min(0, Math.max(FW - w, st.x)) : (FW - w) / 2;
        st.y = hh >= FH ? Math.min(0, Math.max(FH - hh, st.y)) : (FH - hh) / 2;
      };
      const draw = () => {
        clamp();
        const ox = (stage.clientWidth - FW) / 2, oy = (stage.clientHeight - FH) / 2;
        pic.style.width = iw * st.s + 'px'; pic.style.height = ih * st.s + 'px';
        pic.style.transform = `translate(${ox + st.x}px, ${oy + st.y}px)`;
        const t = (Math.log(st.s) - Math.log(minS())) / (Math.log(maxS()) - Math.log(minS()) || 1);
        zoom.value = Math.round(t * 1000);
        const srcW = Math.round(FW / st.s);
        const ow = Math.min(RW, srcW);
        out.textContent = `Will be saved at ${ow} × ${Math.round(ow * RH / RW)} px` + (ow < RW * 0.6 ? ' – zoomed in a lot, the photo may look blurry' : '');
      };
      const centre = () => { clamp(); st.x = (FW - iw * st.s) / 2; st.y = (FH - ih * st.s) / 2; draw(); };
      const zoomTo = (ns, cx, cy) => {
        const r = stage.getBoundingClientRect();
        const fx = cx - r.left - (stage.clientWidth - FW) / 2, fy = cy - r.top - (stage.clientHeight - FH) / 2;
        const k = Math.min(maxS(), Math.max(minS(), ns)) / st.s;
        st.x = fx - (fx - st.x) * k; st.y = fy - (fy - st.y) * k; st.s *= k; draw();
      };
      const mid = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      zoom.addEventListener('input', () => { const t = zoom.value / 1000; zoomTo(Math.exp(Math.log(minS()) + t * (Math.log(maxS()) - Math.log(minS()))), ...mid()); });
      stage.addEventListener('wheel', e => { e.preventDefault(); zoomTo(st.s * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }, { passive: false });
      const pts = new Map(); let last = null, pinch = null;
      stage.addEventListener('pointerdown', e => {
        stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: st.s }; last = null; } else last = [e.clientX, e.clientY];
        stage.classList.add('dragging');
      });
      stage.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; zoomTo(pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
        else if (last) { st.x += e.clientX - last[0]; st.y += e.clientY - last[1]; last = [e.clientX, e.clientY]; draw(); }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { last = null; stage.classList.remove('dragging'); } };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      // arrow keys nudge, + / - zoom
      dlg.addEventListener('keydown', e => {
        const m = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
        if (m && e.target === stage) { e.preventDefault(); st.x += m[0]; st.y += m[1]; draw(); }
        if (e.key === '+' || e.key === '=') zoomTo(st.s * 1.15, ...mid());
        if (e.key === '-') zoomTo(st.s / 1.15, ...mid());
      });
      stage.tabIndex = 0;
      const onResize = () => { const cx = (st.x - FW / 2) / FW, cy = (st.y - FH / 2) / FH, rel = st.s / coverS(); layout(); st.s = rel * coverS(); st.x = cx * FW + FW / 2; st.y = cy * FH + FH / 2; draw(); };
      window.addEventListener('resize', onResize);
      requestAnimationFrame(() => { layout(); st.s = coverS(); centre(); });

      function render() {
        const srcW = FW / st.s;
        const ow = Math.max(1, Math.round(Math.min(RW, srcW))), oh = Math.max(1, Math.round(ow * RH / RW));
        const k = ow / FW;
        const cv = h('canvas', { width: ow, height: oh });
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, ow, oh);
        ctx.drawImage(img, st.x * k, st.y * k, iw * st.s * k, ih * st.s * k);
        const webp = cv.toDataURL('image/webp', 0.82);
        return webp.startsWith('data:image/webp') ? webp : cv.toDataURL('image/jpeg', 0.86);
      }
      function finish(v) {
        window.removeEventListener('resize', onResize);
        dlg.close(); dlg.remove();
        resolve(v);
      }
    };
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = src;
  });
}

// A ready-to-use prompt for AI image tools, based on where the photo is used
function suggestPrompt(obj, o, rec) {
  const shape = rec ? `${rec[0] >= rec[1] * 1.2 ? 'Landscape' : rec[1] >= rec[0] * 1.2 ? 'Portrait' : 'Square'} ${ratioName(rec[0], rec[1])} image, ${rec[0]} × ${rec[1]} px.` : '';
  const biz = 'Sri Velmurugan Traders, a wholesale tools and hardware distributor in Avinashi, Tamil Nadu, India';
  if (o.keepTransparency) return `Clean, professional logo for ${obj.name ? obj.name : biz}. Flat vector style, transparent background, crisp edges, no mock-up. ${shape}`.trim();
  if (o.size === 'product') {
    const what = [obj.brand, obj.name, obj.model && 'model ' + obj.model].filter(Boolean).join(' ') || 'the product';
    return `Studio product photo of ${what}. Single product, centred, on a plain white background, soft even lighting, sharp focus, true colours, realistic, no text, no watermark. ${shape}`;
  }
  const subject = {
    slide: 'a wide banner scene for the home page: a well-organised tools and hardware warehouse with stocked shelves',
    banner: 'a wide page header background of neatly arranged hardware tools, with calm space on the left for text',
    hero: 'a wide background photo of a busy, organised hardware warehouse and dispatch area, slightly darker so white text stays readable',
    portrait: 'a tall photo of hand tools, power tools and paint supplies arranged attractively',
    wide: 'a photo of warehouse stock, packing and dispatch for a tools distributor',
    gallery: 'a real-looking photo of a tools and hardware wholesale warehouse, stock, packing or delivery',
    promo: 'a friendly photo of a small hardware shop owner receiving a delivery of tools',
    category: `a photo representing the product category ${obj.name || ''} for a tools and hardware wholesaler`.trim(),
  }[o.size] || `a photo for "${o.label || 'this section'}"`;
  return `Realistic, professional photograph: ${subject}, for ${biz}. Natural light, clean composition, warm tones, Indian setting, no text, no logos, no watermark. ${shape}`;
}

// Save an image or file from the admin panel to this computer / phone
async function downloadAsset(src, baseName) {
  if (!src) return;
  const name = (slug(baseName || 'image') || 'image').slice(0, 60);
  const extOf = u => (u.startsWith('data:') ? fileExt(u) : ((u.split('?')[0].match(/\.([a-z0-9]{2,4})$/i) || [])[1] || 'jpg').toLowerCase());
  const save = (href, ext) => { const a = h('a', { href, download: `${name}.${ext}` }); document.body.append(a); a.click(); a.remove(); };
  if (src.startsWith('data:')) return save(src, extOf(src));
  const url = adminSrc(src);
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error();
    const blobUrl = URL.createObjectURL(await res.blob());
    save(blobUrl, extOf(src));
    setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
  } catch {
    window.open(url, '_blank', 'noopener'); // other websites may not allow direct download – open it instead
  }
}

function imageField(obj, key, o) {
  const id = nextId();
  const rec = typeof o.rec === 'function' ? o.rec() : o.rec || (typeof IMG_SIZES[o.size] === 'function' ? IMG_SIZES[o.size]() : IMG_SIZES[o.size]);
  const canCrop = !!rec && !o.keepTransparency;
  const thumb = h('img', { class: 'thumb' + (o.contain ? ' contain' : ''), alt: '' });
  if (rec && canCrop) thumb.style.aspectRatio = `${rec[0]} / ${rec[1]}`;
  const status = h('p', { class: 'hint' });
  const dims = h('p', { class: 'hint img-dims' });
  const url = h('input', {
    id, placeholder: 'https://… (or choose an image above)',
    oninput: e => { obj[key] = e.target.value.trim(); show(false); changed(); },
  });
  // Prompt box: write a prompt for AI image tools, save it with the content for next time
  const pKey = key + 'Prompt';
  const suggestion = () => suggestPrompt(obj, o, rec);
  const pText = h('textarea', { rows: 4, class: 'prompt-text', placeholder: suggestion(), value: obj[pKey] || '', 'aria-label': (o.label || 'Image') + ' – image prompt' });
  const pState = h('span', { class: 'prompt-state' }, obj[pKey] ? 'Saved' : '');
  const setState = (t, cls) => { pState.textContent = t; pState.className = 'prompt-state ' + (cls || ''); };
  pText.addEventListener('input', () => setState(pText.value.trim() === (obj[pKey] || '').trim() ? 'Saved' : 'Not saved yet', pText.value.trim() === (obj[pKey] || '').trim() ? '' : 'dirty'));
  const savePrompt = () => { obj[pKey] = pText.value.trim(); changed(); flushDraft(); setState(obj[pKey] ? 'Saved ✓' : 'Cleared', 'ok'); promptBox.querySelector('summary .prompt-has').hidden = !obj[pKey]; };
  const copyText = async t => { try { await navigator.clipboard.writeText(t); setState('Copied ✓', 'ok'); } catch { pText.select(); document.execCommand('copy'); setState('Copied ✓', 'ok'); } };
  const promptBox = h('details', { class: 'prompt-box', open: !!obj[pKey] },
    h('summary', {}, h('span', {}, '✨ Image prompt'), h('span', { class: 'prompt-has', hidden: !obj[pKey] }, 'saved'), h('span', { class: 'prompt-sub' }, 'for AI image tools – write, save and reuse')),
    pText,
    h('div', { class: 'row prompt-actions' },
      h('button', { type: 'button', onclick: savePrompt }, 'Save prompt'),
      h('button', { type: 'button', class: 'secondary', onclick: () => { pText.value = suggestion(); pText.dispatchEvent(new Event('input')); pText.focus(); } }, 'Use suggestion'),
      h('button', { type: 'button', class: 'secondary', onclick: () => copyText(pText.value.trim() || suggestion()) }, 'Copy'),
      h('a', { class: 'btn secondary', target: '_blank', rel: 'noopener', href: '#', onclick: e => { e.currentTarget.href = 'https://chatgpt.com/?q=' + encodeURIComponent('Create an image: ' + (pText.value.trim() || suggestion())); } }, 'Open in ChatGPT'),
      pState),
    h('p', { class: 'hint' }, 'Saved with your changes – press Publish to keep it permanently. Prompts are never shown on the website.'));
  const crop = async src => {
    try {
      const v = await openCropper(src, { rec, contain: o.contain });
      if (v) { obj[key] = v; show(true); changed(); }
    } catch (err) { status.textContent = err.message; }
  };
  const file = h('input', {
    type: 'file', accept: 'image/*', hidden: true,
    onchange: async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (!f.type.startsWith('image/')) { status.textContent = 'Please choose an image file.'; return; }
      status.textContent = 'Preparing image…';
      try {
        if (canCrop) {
          // read the file, then let the admin frame it at the right shape
          const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Could not read that image.')); r.readAsDataURL(f); });
          status.textContent = '';
          await crop(data);
        } else {
          obj[key] = await processImage(f, o.maxWidth || MAX_IMAGE_WIDTH, o.keepTransparency);
          show(true);
          changed();
        }
      } catch (err) {
        status.textContent = err.message;
      }
    },
  });
  const adjust = h('button', { type: 'button', class: 'secondary', onclick: () => obj[key] && crop(adminSrc(obj[key])) }, 'Adjust framing');
  const dl = h('button', { type: 'button', class: 'secondary', title: 'Save this image to your device',
    onclick: () => downloadAsset(obj[key], [obj.name || obj.title || obj.caption, o.label].filter(Boolean).join(' ')) }, '⬇ Download');
  const remove = h('button', { type: 'button', class: 'secondary', onclick: () => { obj[key] = ''; show(true); changed(); } }, 'Remove');
  function show(updateUrl) {
    const v = obj[key] || '';
    thumb.hidden = !v;
    dims.textContent = '';
    if (v) {
      thumb.src = adminSrc(v);
      thumb.onload = () => {
        const w = thumb.naturalWidth, hh = thumb.naturalHeight;
        if (!rec) { dims.textContent = `Size: ${w} × ${hh} px`; return; }
        const off = Math.abs(w / hh - rec[0] / rec[1]) > 0.03;
        dims.textContent = `Current: ${w} × ${hh} px` + (w < rec[0] * 0.6 ? ' · small' : '') + (canCrop && off ? ' · different shape – use Adjust framing' : '');
        dims.classList.toggle('warn', w < rec[0] * 0.6 || (canCrop && off));
      };
    }
    if (updateUrl) url.value = v.startsWith('data:') ? '' : v;
    status.textContent = v.startsWith('data:') ? 'New image – uploads when you publish.' : '';
    remove.hidden = !v;
    dl.hidden = !v;
    adjust.hidden = !v || !canCrop;
  }
  show(true);
  const recText = rec
    ? (canCrop
      ? `Best size ${rec[0]} × ${rec[1]} px (${ratioName(rec[0], rec[1])}${rec[0] === rec[1] ? ', square' : rec[0] > rec[1] ? ', landscape' : ', portrait'}). Any photo works – you can drag to frame it.`
      : `Best size about ${rec[0]} × ${rec[1]} px, transparent PNG. Shown at its own shape.`)
    : (o.contain ? 'Any size or shape works – it is fitted without cropping.' : 'Any size or shape works – it is resized and cropped to fit automatically.');
  const empty = h('label', { class: 'img-empty', title: 'Choose image' }, h('span', { 'aria-hidden': 'true' }, '+'), h('small', {}, 'Add image'));
  empty.addEventListener('click', e => { e.preventDefault(); file.click(); });
  const syncEmpty = () => { empty.hidden = !!obj[key]; };
  syncEmpty();
  new MutationObserver(syncEmpty).observe(thumb, { attributes: true, attributeFilter: ['hidden', 'src'] });
  return h('div', { class: 'field img-field' },
    h('label', { htmlFor: id, class: 'img-label' }, o.label || 'Image'),
    h('div', { class: 'img-body' },
      h('div', { class: 'img-preview' + (o.contain ? ' contain' : '') }, thumb, empty),
      h('div', { class: 'img-side' },
        h('p', { class: 'hint img-rec' }, recText),
        dims,
        h('div', { class: 'row img-actions' }, h('label', { class: 'btn' }, obj[key] ? 'Replace' : 'Choose image', file), adjust, dl, remove),
        h('details', { class: 'img-link' }, h('summary', {}, 'Use an image link instead'), url),
        status, o.hint && hint(o.hint))),
    promptBox);
}

// Settings for the Share button shown on every product
function shareCard() {
  const S = content.share;
  const base = () => String(S.baseUrl || content.seo.siteUrl || '').trim().replace(/\/?$/, '/') || 'https://your-site-address/';
  const sample = content.tabs.products.items.find(p => p.name) || { id: 'cordless-drill-13mm', name: 'Cordless Drill 13mm', brand: 'Bosch' };
  const preview = h('div', { class: 'share-preview' });
  const draw = () => {
    const link = sample.shareLink || (S.linkType === 'custom' ? S.customLink || '(enter the link below)' : S.linkType === 'products' ? base() + 'products/' : base() + 'product/' + sample.id + '/');
    const msg = String(S.message || '').replace(/\{product\}/g, sample.name).replace(/\{brand\}/g, sample.brand ? ' (' + sample.brand + ')' : '').replace(/\{model\}/g, sample.model || '').replace(/\{site\}/g, content.siteName).replace(/\{offer\}/g, sample.offer || '').replace(/\s+([.,!?])/g, '$1').trim();
    preview.replaceChildren(h('strong', {}, 'Preview of what is sent:'), h('p', {}, msg), h('p', { class: 'share-preview-link' }, link));
  };
  const redraw = () => setTimeout(draw);
  const custom = h('div', {}, field(S, 'customLink', { label: 'Link to send', placeholder: 'https://…', hint: 'For example your WhatsApp catalogue, Google Business page, IndiaMART page or a special offers page.', onChange: redraw }));
  const showCustom = () => { custom.hidden = S.linkType !== 'custom'; };
  showCustom(); draw();
  return card('Share button',
    hint('A Share button appears on every product (product cards, Offers / Best Sellers and the product page). Visitors can send the product by WhatsApp, Facebook, Telegram, email or copy the link.'),
    field(S, 'enabled', { type: 'checkbox', label: 'Show the Share button on products', onChange: redraw }),
    field(S, 'linkType', { type: 'select', label: 'Which link is shared', options: [
      ['product', 'The product’s own page on this website (recommended)'],
      ['products', 'The Products page of this website'],
      ['custom', 'One link of my choice for all products'],
    ], onChange: () => { showCustom(); redraw(); } }),
    custom,
    field(S, 'baseUrl', { label: 'Website address used in shared links', placeholder: content.seo.siteUrl || 'https://www.your-domain.com/', hint: 'Leave empty to use the site address from the SEO tab. Change it if you move to your own domain.', onChange: redraw }),
    field(S, 'message', { type: 'textarea', rows: 2, label: 'Message sent with the link', hint: 'You can use {product}, {brand}, {model}, {offer} and {site} – they are filled in for each product.', onChange: redraw }),
    h('p', { class: 'lbl' }, 'Share options shown'),
    h('div', { class: 'check-grid' }, [['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['telegram', 'Telegram'], ['email', 'Email'], ['copy', 'Copy link']].map(([k, l]) => field(S, k, { type: 'checkbox', label: l }))),
    hint('Each product can also have its own share link – open the product below and fill in “Share link for this product”.'),
    preview);
}

// GSTIN with a live format + check-digit test
function gstField(t) {
  const note = h('p', { class: 'hint' });
  const check = v => {
    v = String(v || '').trim().toUpperCase();
    if (!v) { note.textContent = 'Shown in the footer, on the Contact page and in the printable catalogue.'; note.className = 'hint'; return; }
    const cs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let ok = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v);
    if (ok) { let tot = 0; for (let i = 0; i < 14; i++) { const x = cs.indexOf(v[i]) * (i % 2 ? 2 : 1); tot += Math.floor(x / 36) + (x % 36); } ok = cs[(36 - (tot % 36)) % 36] === v[14]; }
    note.textContent = ok ? '✓ Valid GSTIN' + (v.startsWith('33') ? ' (Tamil Nadu)' : '') : 'This does not look like a valid GSTIN – please check it.';
    note.className = 'hint ' + (ok ? 'gst-ok' : 'gst-bad');
  };
  const id = nextId();
  const input = h('input', { id, value: t.gst || '', placeholder: '33XXXXX0000X1Z0', maxLength: 15, autocapitalize: 'characters', style: 'text-transform:uppercase',
    oninput: e => { t.gst = e.target.value.trim().toUpperCase(); check(t.gst); changed(); } });
  check(t.gst);
  return h('div', { class: 'field' }, h('label', { htmlFor: id }, 'GST number (GSTIN)'), input, note);
}

// Up to 5 downloads per brand: catalogues, price lists, brochures (PDF / Excel / Word / image, or a link)
const DOC_KINDS = [['catalogue', 'Catalogue'], ['pricelist', 'Price list'], ['brochure', 'Brochure'], ['other', 'Other document']];
function brandDocsEditor(b) {
  b.docs = Array.isArray(b.docs) ? b.docs : [];
  const fmtSize = n => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n ? Math.max(1, Math.round(n / 1024)) + ' KB' : '');
  return h('div', { class: 'brand-docs-admin' },
    h('p', { class: 'lbl' }, `Catalogues, price lists & brochures (up to 5)`),
    hint('Visitors can download these from the Brands page and from this brand\'s products page. PDF, Excel, Word or image files up to 15 MB – or paste a link (Google Drive, brand website).'),
    listEditor(b.docs, {
      name: 'Download', max: 5,
      blank: () => ({ title: '', kind: 'catalogue', file: '', link: '', date: '', size: 0, fileName: '' }),
      summary: d => [d.title || 'New download', (DOC_KINDS.find(k => k[0] === d.kind) || [])[1], d.date].filter(Boolean).join(' · '),
      fields: d => { const titleF = field(d, 'title', { label: 'Title', placeholder: `e.g. ${b.name || 'Brand'} Price List 2026` }); return h('div', {},
        grid('two',
          titleF,
          field(d, 'kind', { type: 'select', label: 'Type', options: DOC_KINDS })),
        fileField(d, 'file', { label: 'File', button: 'Choose file', accept: '.pdf,.xlsx,.xls,.docx,.doc,.jpg,.jpeg,.png,.webp',
          onFile: f => { d.size = f.size; d.fileName = f.name; d.brandName = b.name; if (!d.title) { d.title = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); titleF.querySelector('input').value = d.title; } },
          hint: d.size ? `${d.fileName || ''} ${fmtSize(d.size)}`.trim() : '' }),
        grid('two',
          field(d, 'link', { label: 'Or a link instead of a file', placeholder: 'https://…', hint: 'Used only when no file is uploaded.' }),
          field(d, 'date', { label: 'Valid from / updated (optional)', placeholder: 'e.g. April 2026' }))); },
    }));
}

function fileField(obj, key, o) {
  const status = h('p', { class: 'hint' });
  const show = () => {
    const v = obj[key] || '';
    status.textContent = !v ? 'No file yet.' : v.startsWith('data:') ? 'New file – uploads when you publish.' : 'Current file: ' + v.split('/').pop();
    remove.hidden = !v;
    dl.hidden = !v;
  };
  const input = h('input', {
    type: 'file', accept: o.accept || 'application/pdf', hidden: true,
    onchange: e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) { status.textContent = 'This file is larger than 15 MB. Please make it smaller first.'; return; }
      const r = new FileReader();
      r.onload = () => { obj[key] = r.result; if (o.onFile) o.onFile(f); show(); changed(); };
      r.readAsDataURL(f);
    },
  });
  const remove = h('button', { type: 'button', class: 'secondary', onclick: () => { obj[key] = ''; show(); changed(); } }, 'Remove');
  const dl = h('button', { type: 'button', class: 'secondary', onclick: () => downloadAsset(obj[key], obj.title || (obj.fileName || '').replace(/\.[^.]+$/, '') || o.label) }, '⬇ Download');
  show();
  return h('div', { class: 'field' }, h('p', { class: 'lbl' }, o.label),
    h('div', { class: 'row', style: 'margin-top:4px' }, h('label', { class: 'btn secondary' }, o.button || 'Choose file', input), dl, remove),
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
const openItems = new WeakSet();
function autoSummary(name) {
  return (item, i) => {
    if (!item || typeof item !== 'object') return h('span', { class: 'li-sum' }, h('span', { class: 'li-no' }, String(i + 1)), h('span', { class: 'li-txt' }, h('strong', {}, String(item || `${name} ${i + 1}`))), h('span', { class: 'li-chev', 'aria-hidden': 'true' }, '▾'));
    const pic = item.image || item.logo || '';
    const title = item.name || item.title || item.text || item.caption || item.label || item.q || '';
    const bits = [];
    if (Array.isArray(item.docs) && item.docs.length) bits.push(`${item.docs.length} download${item.docs.length > 1 ? 's' : ''}`);
    if (Array.isArray(item.subcategories)) bits.push(item.subcategories.length ? `${item.subcategories.length} product types` : 'No product types yet');
    if ('logo' in item) bits.push(item.logo ? 'Logo ✓' : 'No logo yet');
    return h('span', { class: 'li-sum' },
      ('image' in item || 'logo' in item) ? (pic ? h('img', { src: adminSrc(pic), alt: '', class: 'li-thumb' }) : h('span', { class: 'li-thumb empty' }, '—')) : h('span', { class: 'li-no' }, String(i + 1)),
      h('span', { class: 'li-txt' }, h('strong', {}, title || `${name} ${i + 1}`), bits.length ? h('small', {}, bits.join(' · ')) : null),
      h('span', { class: 'li-chev', 'aria-hidden': 'true' }, '▾'));
  };
}
function listEditor(arr, { name, fields, blank, only, summary, isOpen, onToggle, max }) {
  const wrap = h('div', { class: 'list-ed' });
  const simple = !summary && arr.every(x => !x || typeof x !== 'object' || (!('image' in x) && !('logo' in x) && Object.keys(x).length <= 3));
  if (!summary && !simple) {
    summary = autoSummary(name);
    const userIsOpen = isOpen, userToggle = onToggle;
    isOpen = item => openItems.has(item) || (userIsOpen ? userIsOpen(item) : false);
    onToggle = (item, open) => { if (open) openItems.add(item); else openItems.delete(item); if (userToggle) userToggle(item, open); };
  }
  let q = '';
  const search = arr.length > 8 && h('input', { type: 'search', class: 'list-search', placeholder: `Search ${name.toLowerCase()}s…`, 'aria-label': `Search ${name.toLowerCase()}s`,
    oninput: e => { q = e.target.value.trim().toLowerCase(); wrap.querySelectorAll(':scope > .section-item').forEach(el => { el.hidden = q && !el.querySelector('summary, .slide-head')?.textContent.toLowerCase().includes(q); }); } });
  function render() {
    wrap.innerHTML = '';
    if (search) wrap.append(search);
    arr.forEach((item, i) => {
      if (only && !only(item)) return;
      if (summary) {
        const d = h('details', { class: 'section-item collapsible', open: isOpen ? isOpen(item) : false },
          h('summary', {}, summary(item, i)),
          h('div', { class: 'row item-actions-row' },
            h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move up', onclick: () => move(i, -1) }, '↑'),
            h('button', { type: 'button', class: 'secondary', 'aria-label': 'Move down', onclick: () => move(i, 1) }, '↓'),
            h('button', {
              type: 'button', class: 'danger',
              onclick: () => { if (confirm(`Delete ${name.toLowerCase()} ${i + 1}?`)) { arr.splice(i, 1); render(); changed(); } },
            }, 'Delete')),
          fields(item, i, arr));
        if (onToggle) d.addEventListener('toggle', () => onToggle(item, d.open));
        wrap.append(d);
        return;
      }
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
    if (!arr.length || (only && !arr.some(only))) wrap.append(hint(`No ${name.toLowerCase()}s ${arr.length ? 'match the filters' : 'yet'}.`));
    if (max && arr.length >= max) { wrap.append(hint(`Maximum ${max} reached.`)); return; }
    wrap.append(h('div', { class: 'row' }, h('button', {
      type: 'button', class: 'secondary',
      onclick: () => {
        const item = blank();
        arr.push(item);
        if (onToggle) onToggle(item, true);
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
        field(content, 'logo', { type: 'image', size: 'logo', label: 'Small logo (menu bar)', maxWidth: 600, keepTransparency: true, contain: true, hint: 'Shown next to the site name at the top of every page.' })),
      field(content, 'logoFull', { type: 'image', size: 'logoFull', label: 'Full logo (footer)', maxWidth: 1200, keepTransparency: true, contain: true, hint: 'Shown as it is, at its own shape, in the footer.' }),
      sub('Trust tags'),
      hint('Small "verified" style tags that build buyer confidence. Shown on the home page, product pages, Request Quote page and footer. Use only true facts.'),
      hint('You can use {gst}, {since}, {brands}, {brandnames}, {cutoff}, {hours} – they are filled in from your details, and a tag hides itself if its detail is empty.'),
      field(content.trust, 'show', { type: 'checkbox', label: 'Show trust tags' }),
      field(content.trust, 'heading', { label: 'Heading on the home page', placeholder: 'Why businesses trust us' }),
      h('div', { class: 'check-grid' },
        field(content.trust, 'onHome', { type: 'checkbox', label: 'Home page' }),
        field(content.trust, 'onProduct', { type: 'checkbox', label: 'Product pages' }),
        field(content.trust, 'onEnquire', { type: 'checkbox', label: 'Request Quote page' }),
        field(content.trust, 'onFooter', { type: 'checkbox', label: 'Footer' })),
      listEditor(content.trust.items, {
        name: 'Tag',
        blank: () => ({ icon: 'verified', title: '', detail: '' }),
        summary: x => x.title || 'New tag',
        fields: x => grid('two',
          h('div', {}, field(x, 'title', { label: 'Tag text', placeholder: 'e.g. GST Registered' }), field(x, 'detail', { label: 'Small line under it (optional)', placeholder: 'e.g. GSTIN {gst}' })),
          field(x, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      }),
      sub('Watermark on zoomed photos'),
      hint('When a visitor zooms into a photo, your name is added over it automatically, so screenshots still carry it. Your original photos are not changed.'),
      field(content.watermark, 'enabled', { type: 'checkbox', label: 'Add the watermark automatically' }),
      field(content.watermark, 'text', { label: 'Watermark text', placeholder: content.siteName || 'Sri Velmurugan Traders', hint: 'Leave empty to use the company name.' }),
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
          field(s, 'image', { type: 'image', size: 'slide', label: 'Picture' }),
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
      if (HIDDEN_TABS.includes(id)) return;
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
    ['products', 'companies', 'gallery', 'enquire'].includes(id) && field(t, 'headerImage', { type: 'image', size: 'banner', label: 'Header photo (behind the page heading)', hint: 'Shown with a purple tint so the heading stays readable.' }),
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
    hint('All forms (Contact, New Distributor, Request Quote) use the "Where enquiries go" setting in the Request Quote tab. Best option: a free form service (formspree.io) – every enquiry is stored in your Formspree inbox and emailed to you, and visitors see a thank-you message.'),
    currentPage !== 'enquire' && h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('enquire') }, 'Open enquiry settings')));
}

function sectionCard(title, sec, ...kids) {
  const el = card(title, field(sec, 'show', { type: 'checkbox', label: 'Show this section' }), kids);
  if (el && el.classList) {
    el.classList.toggle('sec-off', !sec.show);
    el.addEventListener('change', () => el.classList.toggle('sec-off', !sec.show));
  }
  return el;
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
      field(t.hero, 'image', { type: 'image', size: 'hero', label: 'Background photo (warehouse or partnership)', hint: 'Shown behind a purple tint so the text stays readable.' }),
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
        field(t.who, 'image', { type: 'image', size: 'portrait', label: 'Photo (shown on the right)' }),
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
          field(g, 'image', { type: 'image', size: 'wide', label: 'Photo' }),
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
      sub('Hero photo collage (up to 3)'),
      listEditor(t.heroImages, { name: 'Photo', blank: () => ({ image: '' }), fields: x => field(x, 'image', { type: 'image', size: 'portrait', label: 'Photo' }) }),
      sub('Three highlight boxes'),
      listEditor(t.highlights, {
        name: 'Highlight',
        blank: () => ({ icon: 'check', text: '' }),
        fields: b => grid('two', field(b, 'text', { label: 'Text' }), field(b, 'icon', { type: 'select', label: 'Icon', options: ICON_OPTIONS })),
      })),
    sectionCard('2. Main brands (shown first, in this order)', t.focus,
      field(t.focus, 'heading', { label: 'Heading' }),
      field(t.focus, 'intro', { label: 'Text (optional)' }),
      field(t.focus, 'badge', { label: 'Tag on main-brand products', placeholder: 'Best Price', hint: 'Shown as a gold tag on these brands, their products and in the catalogue. Leave empty to hide the tag.' }),
      field(t.focus, 'brands', { type: 'textarea', rows: 8, label: 'Brand names – one per line, in order', hint: 'These brands are shown first on the home page and come first in brand lists, filters and product lists. Names must match the Brands tab.' })),
    sectionCard('3. Product categories and "Shop by job"', t.categories,
      field(t.categories, 'heading', { label: 'Heading' }),
      field(t.categories, 'intro', { label: 'Text' }),
      hint('The category cards come from the Products tab.')),
    sectionCard('4. New arrivals', t.newArrivals,
      field(t.newArrivals, 'heading', { label: 'Heading' }),
      hint('Shows products marked "New arrival".')),
    sectionCard('5. Featured products', t.featured,
      grid('two', field(t.featured, 'heading', { label: 'Heading' }), field(t.featured, 'count', { type: 'number', min: 1, max: 24, label: 'How many to show' })),
      hint('Tick "Featured on home page" on products in the Products tab.')),
    sectionCard('6. Special offers (swipe cards)', t.offers,
      field(t.offers, 'heading', { label: 'Heading' }),
      field(t.offers, 'intro', { label: 'Text' }),
      hint('Shows products ticked "On offer" in the Products tab, with an OFFER ribbon.')),
    sectionCard('7. Best sellers (swipe cards)', t.bestSellers,
      field(t.bestSellers, 'heading', { label: 'Heading' }),
      field(t.bestSellers, 'intro', { label: 'Text' }),
      hint('Shows products ticked "Best seller" in the Products tab, with a BEST SELLER ribbon.')),
    sectionCard('8. How ordering works', t.howto,
      field(t.howto, 'heading', { label: 'Heading' }),
      field(t.howto, 'intro', { label: 'Text' }),
      listEditor(t.howto.steps, {
        name: 'Step',
        blank: () => ({ title: '', text: '', linkText: '', link: '' }),
        fields: x => [field(x, 'title', { label: 'Title' }), field(x, 'text', { type: 'textarea', rows: 2, label: 'Text' }),
          grid('two', field(x, 'linkText', { label: 'Link text (optional)' }), field(x, 'link', { label: 'Link', hint: LINK_HINT }))],
      })),
    sectionCard('9. Customer reviews', t.testimonials,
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
    sectionCard('10. Closing banner', t.cta,
      field(t.cta, 'heading', { label: 'Heading' }),
      field(t.cta, 'text', { type: 'textarea', rows: 3, label: 'Text' }),
      grid('two', field(t.cta, 'buttonText', { label: 'Button text' }), field(t.cta, 'buttonLink', { label: 'Button link' }))),
    h('div', { class: 'admin-divider' }, h('strong', {}, 'More sections'), h('span', {}, 'Optional extras. Tick "Show this section" to add one back to the home page.')),
    sectionCard('Facts band (numbers count up)', t.stats,
      hint('The numbers are counted automatically from your catalogue – categories, product types, brands and products. Leave a label empty to hide that number.'),
      grid('two', field(t.stats, 'categoriesLabel', { label: 'Label for categories' }), field(t.stats, 'typesLabel', { label: 'Label for product types' })),
      grid('two', field(t.stats, 'brandsLabel', { label: 'Label for brands' }), field(t.stats, 'productsLabel', { label: 'Label for products' })),
      field(t.stats, 'extra', { label: 'Extra line (no number)', placeholder: 'Supply across Tamil Nadu' }),
      sub('Your own figures (shown first)'),
      hint('Only real figures, e.g. 20 + "Years of family experience". Leave the + sign empty if the number is exact.'),
      listEditor(t.stats.custom, { name: 'Figure', blank: () => ({ value: '', suffix: '+', label: '' }),
        fields: x => grid('three', field(x, 'value', { label: 'Number', placeholder: '250' }), field(x, 'suffix', { label: 'After number', placeholder: '+' }), field(x, 'label', { label: 'Label', placeholder: 'Regular customers' })) }),
      field(t.stats, 'hideCounts', { type: 'checks', label: 'Hide these automatic counts', options: [['categories', 'Categories'], ['types', 'Product types'], ['brands', 'Brands'], ['products', 'Products listed']] })),
    sectionCard('Why choose us', t.why,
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
    sectionCard('New distributor promotion', t.promo,
      field(t.promo, 'heading', { label: 'Heading' }),
      field(t.promo, 'body', { type: 'textarea', rows: 4, label: 'Text' }),
      field(t.promo, 'highlight', { label: 'Highlights', hint: 'Separate with | to show them as gold badges.' }),
      grid('two', field(t.promo, 'buttonText', { label: 'Button text' }), field(t.promo, 'buttonLink', { label: 'Button link' })),
      field(t.promo, 'image', { type: 'image', size: 'promo', label: 'Picture' })),
    sectionCard('Tamil Nadu map', t.coverage,
      field(t.coverage, 'heading', { label: 'Heading' }),
      field(t.coverage, 'body', { type: 'textarea', rows: 3, label: 'Text' })),
    sectionCard('Brand logo strip (scrolling)', t.brands,
      field(t.brands, 'heading', { label: 'Heading' }),
      field(t.brands, 'intro', { label: 'Text' }),
      hint('Shown only when brands are added in the Brands tab.')),
    sectionCard('Full product index (long list of all types)', t.range,
      hint('Turn on to show every product type grouped by category on the home page.')),
  ],

  products: t => {
    const catId = x => x.id || slug(x.name);
    const catOptions = () => t.categories.map(x => [catId(x), x.name || '(unnamed)']);
    const catName = id => (t.categories.find(x => catId(x) === id) || {}).name || 'No category';
    const brandList = () => content.tabs.companies.items.map(b => b.name).filter(Boolean);
    const subNames = p => (t.categories.find(x => catId(x) === p.category)?.subcategories) || [];
    const f = JSON.parse(store.get('adminProdFilters', sessionStorage) || '{}');
    const saveF = () => store.set('adminProdFilters', JSON.stringify(f), sessionStorage);
    const opened = new WeakSet();
    const missing = t.items.filter(p => !p.image || !p.brand || !p.model).length;
    const prodList = h('div');
    const countEl = h('p', { class: 'hint' });
    const matches = p => (!f.cat || p.category === f.cat)
      && (!f.brand || (f.brand === '-' ? !p.brand : (p.brand || '').toLowerCase() === f.brand.toLowerCase()))
      && (!f.q || [p.name, p.model, p.brand, p.subcategory].join(' ').toLowerCase().includes(f.q.toLowerCase()));

    const brandSelect = p => {
      const opts = [['', '— Select brand —'], ...brandList().map(b => [b, b])];
      if (p.brand && !brandList().some(b => b.toLowerCase() === p.brand.toLowerCase())) opts.push([p.brand, p.brand + ' (not in Brands tab)']);
      return field(p, 'brand', { type: 'select', label: 'Brand name', options: opts, onChange: drawProducts,
        hint: 'The list comes from the Brands tab – add a new brand there first.' });
    };
    const subSelect = p => {
      const subs = subNames(p);
      const opts = [['', '— Select subcategory —'], ...subs.map(x => [x, x])];
      if (p.subcategory && !subs.includes(p.subcategory)) opts.push([p.subcategory, p.subcategory + ' (not in this category)']);
      return field(p, 'subcategory', { type: 'select', label: 'Subcategory (product type)', options: opts, onChange: drawProducts });
    };

    function drawProducts() {
      prodList.innerHTML = '';
      const shown = t.items.filter(matches).length;
      countEl.textContent = `Showing ${shown} of ${t.items.length} product${t.items.length === 1 ? '' : 's'}.`;
      prodList.append(listEditor(t.items, {
        name: 'Product',
        only: matches,
        isOpen: p => opened.has(p),
        onToggle: (p, open) => { if (open) opened.add(p); else opened.delete(p); },
        summary: p => h('span', { class: 'prod-sum' },
          p.image ? h('img', { src: adminSrc(p.image), alt: '' }) : h('span', { class: 'prod-sum-img' }),
          h('span', { class: 'prod-sum-text' },
            h('strong', {}, p.name || 'New product'),
            h('small', {}, [p.brand || 'No brand', catName(p.category), p.subcategory, p.model && 'Model ' + p.model].filter(Boolean).join(' · '))),
          !p.image ? h('span', { class: 'seo-pill bad' }, 'Main photo needed')
            : (!p.brand || !p.model) && h('span', { class: 'seo-pill warn' }, 'Incomplete'),
          p.isOffer && h('span', { class: 'seo-pill warn' }, '🔥 Offer'),
          p.isBestSeller && h('span', { class: 'seo-pill ok' }, '⭐ Best seller'),
          p.image && h('small', { class: 'photo-count' }, `${1 + (p.images || []).filter(g => g.image).length}/4 photos`)),
        blank: () => ({ id: '', name: '', category: f.cat || (t.categories[0] ? catId(t.categories[0]) : ''), subcategory: '', brand: f.brand && f.brand !== '-' ? f.brand : '', model: '', description: '', specs: [], variants: '', image: '', isNew: false, isFeatured: false, offer: '' }),
        fields: p => [
          h('div', { class: 'slide-item' },
            h('div', {},
              field(p, 'image', { type: 'image', size: 'product', label: 'Main photo * (required)', maxWidth: 1600, contain: true }),
              !p.image && h('p', { class: 'status-box warn', style: 'margin-top:6px' }, 'A main photo is required before this product can be published.')),
            h('div', {},
              field(p, 'name', { label: 'Product name *', placeholder: 'e.g. Cordless Drill Machine 13 mm' }),
              grid('two', brandSelect(p), field(p, 'model', { label: 'Model number' })),
              grid('two',
                field(p, 'category', { type: 'select', label: 'Category *', options: catOptions(), onChange: () => { p.subcategory = ''; drawProducts(); } }),
                subSelect(p)))),
          sub('More photos (optional, up to 3)'),
          hint('Other angles, the packing, or the product in use. Shown as a gallery on the product page.'),
          listEditor(p.images || (p.images = []), {
            name: 'Photo', max: 3,
            blank: () => ({ image: '' }),
            fields: g => field(g, 'image', { type: 'image', size: 'product', label: 'Photo', maxWidth: 1600, contain: true }),
          }),
          field(p, 'description', { type: 'textarea', rows: 3, label: 'Description' }),
          sub('Technical specifications'),
          listEditor(p.specs, {
            name: 'Specification',
            blank: () => ({ label: '', value: '' }),
            fields: x => grid('two', field(x, 'label', { label: 'Name', placeholder: 'e.g. Power' }), field(x, 'value', { label: 'Value', placeholder: 'e.g. 850 W' })),
          }),
          field(p, 'variants', { type: 'textarea', rows: 2, label: 'Available variants / sizes', placeholder: 'One per line, e.g. 10 mm\n12 mm', hint: 'Visitors can pick one when they enquire.' }),
          sub('Show on the home page'),
          grid('three',
            field(p, 'isOffer', { type: 'checkbox', label: '🔥 On offer (Special Offers)' }),
            field(p, 'isBestSeller', { type: 'checkbox', label: '⭐ Best seller' }),
            field(p, 'isNew', { type: 'checkbox', label: 'New arrival' })),
          grid('two',
            field(p, 'shareLink', { label: 'Share link for this product (optional)', placeholder: 'https://…', hint: 'Leave empty to use the link chosen under “Share button” above.' }),
            field(p, 'offer', { label: 'Offer tag text (optional)', placeholder: 'e.g. 10% OFF or Special price', hint: 'Shown on the OFFER ribbon (keep it short).' }),
            field(p, 'isFeatured', { type: 'checkbox', label: 'Featured product' })),
        ],
      }));
    }
    drawProducts();
    return [
      seoCard(t),
      card('Page text',
        field(t, 'intro', { type: 'textarea', rows: 3, label: 'Text under the heading' })),
      shareCard(),
      card('Categories',
        hint('Each category gets its own page and card. Subcategories become filter buttons on the category page.'),
        listEditor(t.categories, {
          name: 'Category',
          blank: () => ({ id: '', name: '', description: '', image: '', subcategories: [] }),
          fields: x => h('div', { class: 'slide-item' },
            field(x, 'image', { type: 'image', size: 'category', label: 'Category photo', maxWidth: 1200 }),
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
        hint('Add only real products you supply. Each product gets its own page with "Enquire for Price" and WhatsApp buttons.'),
        h('div', { class: 'prod-filters' },
          h('div', { class: 'field' }, h('label', { htmlFor: 'pfCat' }, 'Category'),
            h('select', { id: 'pfCat', onchange: e => { f.cat = e.target.value; saveF(); drawProducts(); } },
              h('option', { value: '' }, `All categories (${t.items.length})`),
              catOptions().map(([v, l]) => h('option', { value: v, selected: v === f.cat }, `${l} (${t.items.filter(p => p.category === v).length})`)))),
          h('div', { class: 'field' }, h('label', { htmlFor: 'pfBrand' }, 'Brand'),
            h('select', { id: 'pfBrand', onchange: e => { f.brand = e.target.value; saveF(); drawProducts(); } },
              h('option', { value: '' }, 'All brands'),
              brandList().map(b => h('option', { value: b, selected: b === f.brand }, `${b} (${t.items.filter(p => (p.brand || '').toLowerCase() === b.toLowerCase()).length})`)),
              h('option', { value: '-', selected: f.brand === '-' }, `No brand (${t.items.filter(p => !p.brand).length})`))),
          h('div', { class: 'field' }, h('label', { htmlFor: 'pfQ' }, 'Search'),
            h('input', { id: 'pfQ', type: 'search', value: f.q || '', placeholder: 'Name, model…', oninput: e => { f.q = e.target.value; saveF(); drawProducts(); } }))),
        countEl,
        hint('Tap a product to open and edit it. New products use the category and brand chosen in the filters.'),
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
          field(x, 'logo', { type: 'image', size: 'brandLogo', label: 'Official logo', maxWidth: 800, keepTransparency: true, contain: true, hint: 'Shown at its own shape (square, oval or round).' }),
          h('div', {},
            field(x, 'name', { label: 'Brand name', hint: 'Use exactly the same spelling as in your products.' }),
            field(x, 'description', { type: 'textarea', label: 'Short description', rows: 2 }),
            field(x, 'categories', { type: 'checks', label: 'Product categories', options: content.tabs.products.categories.map(c => [c.id || slug(c.name), c.name]) }),
            field(x, 'link', { label: 'Brand website (optional)', placeholder: 'https://…' }),
            brandDocsEditor(x))),
      })),
  ],

  distributor: t => [
    seoCard(t),
    card('1. Top banner',
      hint('The main heading is the "Page heading" in Tab settings above.'),
      field(t, 'subheading', { label: 'Sub-heading' }),
      field(t, 'ctaText', { label: 'Button text (goes to the form)' }),
      field(t, 'image', { type: 'image', size: 'hero', label: 'Background photo' })),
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

  catalogue: t => [
    seoCard(t),
    card('Page text', field(t, 'intro', { type: 'textarea', label: 'Text under the heading', rows: 3 })),
    card('What to show',
      field(t, 'showDescription', { type: 'checkbox', label: 'Show product descriptions' }),
      field(t, 'showSizes', { type: 'checkbox', label: 'Show sizes / options' }),
      hint('Brands appear in the "Main brands" order (Home tab), then the rest A–Z. Products and photos come from the Products tab. Visitors can view this page but there is no download or print button.')),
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
          field(g, 'image', { type: 'image', size: 'gallery', label: 'Photo' }),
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
        field(t, 'openingHours', { label: 'Working hours for Google (code)', placeholder: 'Mo-Sa 09:30-18:00', hint: 'Same hours in Google\'s short format: days Mo Tu We Th Fr Sa Su, 24-hour times. Example: Mo-Sa 09:30-18:00' }),
        field(t, 'address', { type: 'textarea', rows: 3, label: 'Warehouse address', hint: 'Used for the map and "Get directions" too.' }),
        grid('two',
          gstField(t),
          field(t, 'established', { label: 'Business started in (year)', placeholder: 'e.g. 2019', hint: 'Shown as "Since 2019" on the home page and footer.' })),
        grid('two',
          field(t, 'owner', { label: 'Proprietor / owner name', placeholder: 'e.g. S. Kumar' }),
          field(t, 'ownerTitle', { label: 'Title', placeholder: 'Proprietor' })),
        field(t, 'showOwner', { type: 'checkbox', label: 'Show the proprietor\'s name on the About page' }),
        grid('two',
          field(t, 'paymentTerms', { label: 'Payment terms', placeholder: 'e.g. Advance payment only – no credit period', hint: 'Shown on every product page and the Contact page.' }),
          field(t, 'dispatchTerms', { label: 'Dispatch time', placeholder: 'e.g. Same-day dispatch after payment', hint: 'Shown on every product page and the Contact page.' })),
        field(t, 'billTerms', { label: 'Billing', placeholder: 'e.g. GST bill with every order', hint: 'Shown on every product page and the Contact page.' }),
        field(t, 'mapLink', { label: 'Google Maps location link', placeholder: 'https://maps.app.goo.gl/…', hint: 'Google Maps → your shop → Share → Copy link. Used by every "Get directions" button and the footer address.' }),
        field(t, 'showMap', { type: 'checkbox', label: 'Show a Google map' }),
        sub('Social media & listings'),
        hint('Paste the full link of each page you have. Only filled-in links are shown (footer and Contact page); empty ones stay hidden.'),
        grid('two', field(t.social, 'facebook', { label: 'Facebook', placeholder: 'https://facebook.com/…' }), field(t.social, 'instagram', { label: 'Instagram', placeholder: 'https://instagram.com/…' })),
        grid('two', field(t.social, 'youtube', { label: 'YouTube', placeholder: 'https://youtube.com/…' }), field(t.social, 'linkedin', { label: 'LinkedIn', placeholder: 'https://linkedin.com/…' })),
        grid('two', field(t.social, 'indiamart', { label: 'IndiaMART', placeholder: 'https://www.indiamart.com/…' }), field(t.social, 'justdial', { label: 'JustDial', placeholder: 'https://www.justdial.com/…' })),
        grid('two', field(t.social, 'google', { label: 'Google reviews / Business profile', placeholder: 'https://g.page/…' }), field(t.social, 'x', { label: 'X (Twitter)', placeholder: 'https://x.com/…' })),
        field(t, 'mapUrl', { label: 'Google Maps embed link (optional)', placeholder: 'https://www.google.com/maps/embed?pb=…', hint: 'For an exact pin: Google Maps → Share → Embed a map → copy only the link inside src="…". Empty = map of the address.' })),
      card('1. Top banner',
        field(t.hero, 'show', { type: 'checkbox', label: 'Show this section' }),
        hint('The main heading is the "Page heading" in Tab settings above.'),
        field(t.hero, 'subheading', { label: 'Sub-heading' }),
        field(t.hero, 'description', { type: 'textarea', rows: 3, label: 'Description' }),
        grid('two',
          field(t.hero, 'button1Text', { label: 'First button (goes to the form)' }),
          field(t.hero, 'button2Text', { label: 'Second button text' })),
        field(t.hero, 'button2Link', { label: 'Second button link', placeholder: '#/contact?form=1' }),
        field(t.hero, 'image', { type: 'image', size: 'hero', label: 'Background photo (warehouse / dispatch)' }),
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
          field(t.promo, 'buttonLink', { label: 'Button link', placeholder: '#/contact?form=1' })),
        field(t.promo, 'image', { type: 'image', size: 'promo', label: 'Picture' })),
      card('4. Tamil Nadu map',
        field(t.coverage, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.coverage, 'heading', { label: 'Heading' }),
        field(t.coverage, 'body', { type: 'textarea', rows: 3, label: 'Text' })),
      card('5. Contact information',
        field(t.info, 'show', { type: 'checkbox', label: 'Show this section' }),
        field(t.info, 'heading', { label: 'Heading' }),
        field(t.info, 'intro', { label: 'Text' }),
        hint('The details themselves are edited in "Contact details" above.')),
      card('WhatsApp chat button (bottom-right corner)',
        h('p', { class: 'status-box ' + (/\d{10,}/.test(String(t.whatsapp).replace(/\D/g, '')) ? 'ok' : 'warn') },
          /\d{10,}/.test(String(t.whatsapp).replace(/\D/g, '')) ? `Messages go to WhatsApp ${t.whatsapp}.` : 'Add your office WhatsApp number in "Contact details" above – until then, chat messages are sent using the enquiry settings (if set up).'),
        field(t.chat, 'enabled', { type: 'checkbox', label: 'Show the WhatsApp chat button on every page' }),
        grid('two', field(t.chat, 'subtitle', { label: 'Line under the company name' }), field(t.chat, 'nudge', { label: 'Small hint bubble (shown once per visit)' })),
        field(t.chat, 'greeting', { type: 'textarea', rows: 3, label: 'Welcome message' }),
        field(t.chat, 'askNumber', { type: 'textarea', rows: 2, label: 'Message asking for the mobile number' }),
        field(t.chat, 'doneText', { type: 'textarea', rows: 2, label: 'Message after WhatsApp opens' }),
        hint('Visitors type their query, then must give a valid 10-digit mobile number (name optional) before the message is sent to your WhatsApp.')),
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

// ---------- Page: SEO ----------
const norm = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = w => (w.length > 3 ? w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : w);
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Does text contain every word of the keyword (allowing plurals and small spelling slips)?
function kwMatch(keyword, text) {
  const words = norm(text).split(' ').map(stem);
  const join = words.join('');
  return norm(keyword).split(' ').map(stem).every(k => words.some(w => w === k || (k.length > 4 && lev(w, k) <= 1)) || (k.length > 3 && join.includes(k)));
}

function seoEntities() {
  const P = content.tabs.products;
  const out = [];
  P.categories.forEach(cat => {
    const ci = { ...cat, id: cat.id || slug(cat.name), subcategories: cat.subcategories || [] };
    out.push({ kind: 'Category', name: cat.name, make: () => seoInfo(content, 'cat', ci) });
    ci.subcategories.forEach(sub => out.push({ kind: 'Product type', name: sub, parent: cat.name, make: () => seoInfo(content, 'sub', { cat: ci, sub }) }));
  });
  content.tabs.companies.items.filter(b => b.name).forEach(b => {
    const subs = (b.categories || []).flatMap(id => (P.categories.find(x => (x.id || slug(x.name)) === id) || {}).subcategories || []);
    out.push({ kind: 'Brand', name: b.name, alsoMatch: subs.map(sub => b.name + ' ' + sub), make: () => seoInfo(content, 'brand', { ...b, categories: b.categories || [] }) });
  });
  ['home', 'products', 'about', 'contact'].filter(id => content.tabs[id].enabled).forEach(id =>
    out.push({ kind: 'Page', name: content.tabs[id].label, tabOnly: true, make: () => seoInfo(content, 'tab', id) }));
  P.items.filter(p => p.name).forEach(p => {
    const pi = { ...p, id: p.id || slug([p.name, p.model].filter(Boolean).join(' ')) };
    out.push({ kind: 'Product', name: [p.name, p.brand, p.model, p.subcategory].filter(Boolean).join(' '), label: p.name, make: () => seoInfo(content, 'product', pi), product: p });
  });
  out.forEach(e => { e.info = e.make(); });
  return out;
}

function siteText() {
  const T = content.tabs;
  return [T.home.title, T.home.subtitle, T.home.description, T.about.who.body, T.products.intro, ...T.products.categories.map(x => x.description),
    ...content.faq.map(f => f.q + ' ' + f.a), content.ticker.items.map(x => x.text).join(' ')].join(' ');
}

function seoPage() {
  const seo = content.seo;
  const ents = seoEntities();
  const liveUrl = path => (/^https?:\/\//.test(seo.siteUrl) ? seo.siteUrl.replace(/\/?$/, '/') : '../') + path;
  const text = siteText();
  const rows = seo.keywords.map(k => {
    // 1) a page named after the keyword  2) a page whose title/description covers it  3) only in page text
    let pagesFor = ents.filter(e => !e.tabOnly && (kwMatch(k, e.name) || (e.alsoMatch || []).some(x => kwMatch(k, x))));
    let status = pagesFor.length ? 'page' : '';
    if (!status) {
      pagesFor = ents.filter(e => kwMatch(k, e.info.title + ' ' + e.info.description + ' ' + e.info.h1));
      status = pagesFor.length ? 'covered' : kwMatch(k, text) ? 'text' : 'missing';
    }
    return { k, status, pagesFor };
  });
  const covered = rows.filter(r => r.status === 'page' || r.status === 'covered').length;
  const P = content.tabs.products;
  const prodChecks = P.items.filter(p => p.name).map(p => {
    const miss = [];
    if (!p.image) miss.push('photo');
    if (!p.brand) miss.push('brand');
    if (!p.model) miss.push('model number');
    if ((p.description || '').length < 80) miss.push('description (80+ characters)');
    if ((p.specs || []).filter(x => x.label && x.value).length < 2) miss.push('2+ specifications');
    if (!p.subcategory) miss.push('product type');
    return { p, miss };
  });
  const complete = prodChecks.filter(x => !x.miss.length).length;
  const pill = (cls, t) => h('span', { class: 'seo-pill ' + cls }, t);

  // Keyword table
  const kwTable = h('div', { class: 'seo-table-wrap' }, h('table', { class: 'seo-table' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Keyword'), h('th', {}, 'Status'), h('th', {}, 'Pages for this keyword / next step'))),
    h('tbody', {}, rows.map(r => h('tr', {},
      h('td', {}, h('strong', {}, r.k)),
      h('td', {}, r.status === 'page' ? pill('ok', 'Has its own page') : r.status === 'covered' ? pill('ok', 'In page titles') : r.status === 'text' ? pill('warn', 'Only mentioned') : pill('bad', 'Missing')),
      h('td', {}, r.pagesFor.length
        ? r.pagesFor.slice(0, 4).map(e => h('div', { class: 'seo-link' }, h('small', {}, e.kind + ': '), h('a', { href: liveUrl(e.info.path), target: '_blank', rel: 'noopener' }, e.label || e.name)))
        : h('span', { class: 'hint' }, r.status === 'text'
          ? 'Add it as a product type (Products → Categories) or add products with this name.'
          : 'Not on the site yet. Add it as a product type or product, or as a brand if it is a brand you supply.')))))));

  // Item list for SEO preparation (product types and products)
  const prep = h('div', { class: 'seo-prep' }, P.categories.map(cat => {
    const ci = { ...cat, id: cat.id || slug(cat.name), subcategories: cat.subcategories || [] };
    const items = P.items.filter(p => p.category === ci.id);
    return h('details', { class: 'seo-cat', open: false },
      h('summary', {}, h('strong', {}, cat.name || '(unnamed)'), ' ', h('small', {}, `${ci.subcategories.length} product types · ${items.length} products`)),
      h('table', { class: 'seo-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Product type (own page)'), h('th', {}, 'Products'), h('th', {}, 'To prepare'))),
        h('tbody', {}, ci.subcategories.map(sub => {
          const list = items.filter(p => p.subcategory === sub);
          const noPhoto = list.filter(p => !p.image).length;
          const todo = [];
          if (!list.length) todo.push('Add real products: name, brand, model number, photo, 2–3 specifications, sizes');
          if (noPhoto) todo.push(`${noPhoto} product photo(s) missing`);
          return h('tr', {},
            h('td', {}, h('a', { href: liveUrl(seoInfo(content, 'sub', { cat: ci, sub }).path), target: '_blank', rel: 'noopener' }, sub)),
            h('td', {}, list.length ? list.map(p => h('div', {}, p.name)) : h('span', { class: 'hint' }, 'none yet')),
            h('td', {}, todo.length ? todo.map(t => h('div', { class: 'seo-todo' }, '☐ ' + t)) : pill('ok', 'Ready')));
        }))));
  }));

  const prodTable = prodChecks.length ? h('div', { class: 'seo-table-wrap' }, h('table', { class: 'seo-table' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Product'), h('th', {}, 'Google preview'), h('th', {}, 'Missing'))),
    h('tbody', {}, prodChecks.map(({ p, miss }) => {
      const info = seoInfo(content, 'product', { ...p, id: p.id || slug([p.name, p.model].filter(Boolean).join(' ')) });
      return h('tr', {},
        h('td', {}, h('strong', {}, p.name), h('div', { class: 'hint' }, [p.brand, p.model].filter(Boolean).join(' · '))),
        h('td', {}, snippet(info)),
        h('td', {}, miss.length ? miss.map(m => h('div', { class: 'seo-todo' }, '☐ ' + m)) : pill('ok', 'Complete')));
    })))) : h('p', { class: 'status-box warn' }, 'No products added yet. Products with photos, brand, model and specifications are the biggest boost for search – start with the product types in the list above.');

  // Title & description overrides
  const overrides = h('div', {}, ents.filter(e => e.kind !== 'Product' && !e.tabOnly).map(e => {
    const key = e.info.key;
    const o = seo.pages[key] || (seo.pages[key] = {});
    const prev = h('div');
    const draw = () => { prev.innerHTML = ''; prev.append(snippet(e.make())); };
    draw();
    return h('details', { class: 'seo-cat' },
      h('summary', {}, h('small', {}, e.kind + ' '), h('strong', {}, e.name), o.title || o.description ? ' ✎' : ''),
      prev,
      field(o, 'title', { label: `Page title (${e.info.autoTitle.length} characters automatically)`, placeholder: e.info.autoTitle, onChange: draw }),
      field(o, 'description', { type: 'textarea', rows: 2, label: 'Description', placeholder: e.info.autoDescription, onChange: draw }),
      e.kind !== 'Category' && field(o, 'intro', { type: 'textarea', rows: 3, label: 'Page text (optional – replaces the automatic text)', placeholder: e.info.intro }),
      e.kind === 'Product type' && [
        field(o, 'supply', { type: 'lines', rows: 4, label: 'What we supply (one per line)', placeholder: 'e.g. 10 mm drill machines' }),
        grid('two',
          field(o, 'brands', { type: 'lines', rows: 3, label: 'Brands available (one per line)' }),
          field(o, 'usedBy', { type: 'lines', rows: 3, label: 'Ideal for (one per line)', placeholder: 'e.g. Electricians' })),
        field(o, 'related', { type: 'lines', rows: 3, label: 'Goes well with – other product types (one per line)', placeholder: 'e.g. Drill Bits' }),
      ],
      hint('Leave empty to use the automatic text, which already includes the keyword, "wholesale", Avinashi and Tamil Nadu.'));
  }));

  return [
    card('SEO overview',
      h('div', { class: 'seo-stats' },
        stat(`${covered}/${rows.length}`, 'keywords covered by a page'),
        stat(String(ents.filter(e => !e.tabOnly).length + 8), 'pages for Google'),
        stat(`${complete}/${prodChecks.length}`, 'products complete'),
        stat(String(content.tabs.companies.items.filter(b => b.name && !b.logo).length), 'brands without logo')),
      hint('Every category, product type, product and brand is published as its own page with its own title, description and text, and listed in sitemap.xml. Rankings take time (usually weeks) and depend on Google – no website can be guaranteed first position, but complete, genuine product information and a Google Business Profile help the most.')),
    card('Setup',
      field(seo, 'siteUrl', { type: 'url', label: 'Website address', placeholder: 'https://www.yourdomain.com/', hint: 'Used for Google links and the sitemap. Change this if you connect your own domain (recommended, e.g. srivelmurugantraders.in).' }),
      field(seo, 'areas', { label: 'Towns to mention on product pages', hint: 'Places you supply, written as "across Tamil Nadu – Tiruppur, Coimbatore, Erode and more".' }),
      grid('two',
        field(seo, 'googleVerification', { label: 'Google Search Console verification code', placeholder: 'from the HTML tag method', hint: 'Search Console → Add property → HTML tag → copy only the content="…" value.' }),
        field(seo, 'bingVerification', { label: 'Bing Webmaster verification code (optional)' })),
      h('ol', { class: 'seo-steps' },
        h('li', {}, 'In GitHub: Settings → Pages → Source: "GitHub Actions". The pages are rebuilt automatically every time you publish.'),
        h('li', {}, 'In Google Search Console, add your website, then submit the sitemap: ', h('code', {}, (seo.siteUrl || 'https://…/') + 'sitemap.xml')),
        h('li', {}, 'Create or claim your free Google Business Profile for "Sri Velmurugan Traders, Avinashi" with your website link – this is the strongest signal for local searches like "hardware wholesale near me".'),
        h('li', {}, 'Ask happy customers for Google reviews, and add real product photos.'))),
    card('Keyword plan',
      hint('One keyword per line. The table shows whether each keyword already has its own page on the site.'),
      field(seo, 'keywords', { type: 'lines', rows: 8, label: 'Target keywords', onChange: () => {} }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('seo') }, 'Re-check keywords')),
      kwTable),
    card('Item list for SEO preparation',
      hint('Based on your product types and products. Open a category to see what to prepare for each product type page.'),
      prep,
      sub('Product pages'),
      prodTable,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'secondary', onclick: () => renderPage('products') }, 'Open Products tab'),
        h('button', { type: 'button', class: 'secondary', onclick: () => downloadSeoCsv(rows, prodChecks) }, 'Download SEO item list (CSV)'))),
    card('Page titles & descriptions',
      hint('Each page already has an automatic title and description built from its keyword. You can change any of them here.'),
      overrides),
  ];
}

function stat(n, label) { return h('div', { class: 'seo-stat' }, h('strong', {}, n), h('span', {}, label)); }

function snippet(info) {
  const url = (/^https?:\/\//.test(content.seo.siteUrl) ? content.seo.siteUrl.replace(/\/?$/, '/') : '') + info.path;
  return h('div', { class: 'serp' },
    h('div', { class: 'serp-url' }, url),
    h('div', { class: 'serp-title' + (info.title.length > 65 ? ' long' : '') }, info.title),
    h('div', { class: 'serp-desc' }, info.description.slice(0, 160) + (info.description.length > 160 ? '…' : '')),
    h('div', { class: 'serp-meta' }, `Title ${info.title.length}/65 · Description ${info.description.length}/160`));
}

function downloadSeoCsv(rows, prodChecks) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const base = /^https?:\/\//.test(content.seo.siteUrl) ? content.seo.siteUrl.replace(/\/?$/, '/') : '';
  const lines = [['Type', 'Name', 'Category', 'Product type', 'Brand', 'Model', 'Page address', 'Title', 'Description', 'Missing / to prepare'].map(q).join(',')];
  const P = content.tabs.products;
  P.categories.forEach(cat => {
    const ci = { ...cat, id: cat.id || slug(cat.name), subcategories: cat.subcategories || [] };
    const i = seoInfo(content, 'cat', ci);
    lines.push(['Category', cat.name, cat.name, '', '', '', base + i.path, i.title, i.description, ''].map(q).join(','));
    ci.subcategories.forEach(sub => {
      const si = seoInfo(content, 'sub', { cat: ci, sub });
      const n = P.items.filter(p => p.category === ci.id && p.subcategory === sub).length;
      lines.push(['Product type', sub, cat.name, sub, '', '', base + si.path, si.title, si.description, n ? '' : 'Add products (name, brand, model, photo, specifications)'].map(q).join(','));
    });
  });
  prodChecks.forEach(({ p, miss }) => {
    const i = seoInfo(content, 'product', { ...p, id: p.id || slug([p.name, p.model].filter(Boolean).join(' ')) });
    lines.push(['Product', p.name, P.categories.find(x => (x.id || slug(x.name)) === p.category)?.name, p.subcategory, p.brand, p.model, base + i.path, i.title, i.description, miss.join('; ')].map(q).join(','));
  });
  content.tabs.companies.items.filter(b => b.name).forEach(b => {
    const i = seoInfo(content, 'brand', { ...b, categories: b.categories || [] });
    lines.push(['Brand', b.name, '', '', b.name, '', base + i.path, i.title, i.description, [!b.logo && 'official logo', !(b.categories || []).length && 'product categories'].filter(Boolean).join('; ')].map(q).join(','));
  });
  rows.forEach(r => lines.push(['Keyword', r.k, '', '', '', '', r.pagesFor[0] ? base + r.pagesFor[0].info.path : '', '', '', r.status === 'page' ? '' : 'Needs its own page'].map(q).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'seo-item-list.csv' });
  a.click();
  URL.revokeObjectURL(a.href);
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

// Commit message that says what changed, e.g. "Admin: updated Products, Brands · 2 new files"
function changeSummary(out, files) {
  const was = published || {};
  const names = [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const id of TAB_IDS) if (!same(out.tabs[id], was.tabs && was.tabs[id])) names.push(out.tabs[id].label || id);
  if (['siteName', 'logo', 'logoFull', 'slider', 'ticker', 'trust', 'watermark', 'footerText', 'footerSubtitle', 'footerLocation', 'share', 'analytics'].some(k => !same(out[k], was[k]))) names.push('Site settings');
  if (!same(out.seo, was.seo)) names.push('SEO');
  if (!same(out.faq, was.faq)) names.push('FAQ');
  if (out.adminHash !== was.adminHash) names.push('login password');
  return `Admin: updated ${names.length ? names.join(', ') : 'content'}${files ? ` · ${files} new file${files > 1 ? 's' : ''}` : ''}`;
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
      // WebP is about a third smaller; browsers that cannot make WebP fall back automatically
      const webp = c.toDataURL('image/webp', keepTransparency ? 0.9 : 0.8);
      resolve(webp.startsWith('data:image/webp') ? webp : keepTransparency ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}

// Find every new (not yet uploaded) image anywhere in the content.
function fileExt(dataUrl) {
  const mime = (String(dataUrl).match(/^data:([^;,]+)/) || [])[1] || '';
  return { 'application/pdf': 'pdf', 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx', 'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/msword': 'doc' }[mime] || 'jpg';
}

function collectNewImages(obj, found = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && /^data:(image\/|application\/(pdf|vnd\.|msword))/.test(v)) found.push([obj, k]);
    else if (v && typeof v === 'object') collectNewImages(v, found);
  }
  return found;
}

function problems() {
  const out = [];
  if (!content.tabOrder.some(id => content.tabs[id].enabled)) out.push('Turn on at least one tab.');
  content.slider.slides.forEach((s, i) => { if (!s.image) out.push(`Slider image ${i + 1} has no picture.`); });
  content.tabs.products.items.forEach((p, i) => {
    if (!p.name) out.push(`Product ${i + 1} has no name.`);
    else if (!p.image) out.push(`"${p.name}" needs a main photo.`);
  });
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
      const ext = fileExt(obj[key]);
      // readable file names for downloads, e.g. 1712345678-3-bosch-price-list.pdf
      const nice = obj.title ? '-' + slug([obj.brandName, obj.title].filter(Boolean).join(' ')).slice(0, 60) : '';
      const path = `${UPLOAD_DIR}/${stamp}-${n + 1}${nice}.${ext}`;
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
      body: JSON.stringify({ message: changeSummary(out, images.length), tree: newTree.sha, parents: [ref.object.sha] }),
    });
    await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });

    content = normalize(out);
    published = structuredClone(content);
    store.set(ACT_KEY, JSON.stringify(activity().map(x => ({ ...x, published: true }))));
    logActivity('Published to the live site');
    ghData = null;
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
