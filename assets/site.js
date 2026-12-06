// Renders the public site from content.json.
(function () {
  const { normalize, safeLink, h, slug, seoInfo, routeToPath } = window.SiteDefaults;
  const $ = id => document.getElementById(id);
  let c;
  let destroySlider = () => {};
  let pageMeta = null; // { title, description } set by a page for product/category views

  // ---------- Small helpers ----------
  const pre = (text, cls = '') => (text ? h('p', { class: 'pre ' + cls }, text) : null);
  const digits = s => String(s || '').replace(/[^\d]/g, '');
  const telHref = s => 'tel:' + String(s || '').replace(/[^\d+]/g, '');
  const linkAttrs = (url, newTab) => {
    const href = safeLink(url);
    return href ? { href, target: newTab ? '_blank' : null, rel: newTab ? 'noopener noreferrer' : null } : null;
  };
  const enabledTabs = () => c.tabOrder.filter(id => c.tabs[id].enabled);
  const navTabs = () => enabledTabs().filter(id => id !== 'enquire');
  const tabOn = id => c.tabs[id] && c.tabs[id].enabled;
  const paragraphs = text => String(text || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const btn = (text, href, cls) => text && h('a', { class: 'btn ' + cls, href: safeLink(href) || '#/contact' }, text);
  const waNumber = () => digits(c.tabs.contact.whatsapp) || (c.tabs.enquire.method === 'whatsapp' ? digits(c.tabs.enquire.whatsapp) : '');
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cats = () => c.tabs.products.categories;
  const catById = id => cats().find(x => x.id === id);
  const products = () => c.tabs.products.items;
  const bgStyle = img => (img ? `background-image:url("${encodeURI(img).replace(/"/g, '%22')}")` : null);

  // On a pre-built page (e.g. /products/hand-tools/) the build sets window.SITE_ROUTE.
  function route() {
    const raw = location.hash || (window.SITE_ROUTE ? '#/' + window.SITE_ROUTE : '');
    const [path, query] = raw.replace(/^#\/?/, '').split('?');
    const [id, ...rest] = path.split('/').filter(Boolean).map(decodeURIComponent);
    const tabs = enabledTabs();
    return { id: tabs.includes(id) ? id : tabs[0], rest, params: new URLSearchParams(query || '') };
  }

  // ---------- Icons (line icons, 24×24) ----------
  const ICONS = {
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4.4 3.1-7 8-7 0 4.4-3.1 7-8 7z"/><path d="M12 10C12 6.7 9.6 4.5 5 4.5c0 3.3 2.4 5.5 7 5.5z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
    truck: '<path d="M2.5 6h11v10h-11z"/><path d="M13.5 9.5h4.2l3.3 3.3V16h-7.5"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>',
    shield: '<path d="M12 3l7.5 3v5.2c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V6L12 3z"/><path d="M8.8 12l2.2 2.2 4.4-4.4"/>',
    handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
    warehouse: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-7h10v7"/><path d="M7 17.5h10"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
    phone: '<path d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5 12 13l8.5-6.5"/>',
    chat: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5a8.4 8.4 0 1 1 15.4-4.4z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    fb: '<path d="M14 8h2.5V4.5H14a4 4 0 0 0-4 4V11H7.5v3.5H10V21h3.5v-6.5H16l.5-3.5h-3V9a1 1 0 0 1 1-1z"/>',
    ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8"/>',
    yt: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z"/>',
    in: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 8v.01M11.5 16v-3.2a2.3 2.3 0 0 1 4.6 0V16M11.5 10.5V16"/>',
    xx: '<path d="M4 4l16 16M20 4 4 20"/>',
    store: '<path d="M4 9h16l-1.5-4.5h-13z"/><path d="M5 9v11h14V9"/><path d="M10 20v-5h4v5"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    verified: '<path d="M12 2.5l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21.5l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="m8.6 12 2.3 2.3 4.5-4.6"/>',
    padlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    rupee: '<path d="M7 4h10M7 8.5h10M7 4h3.5a4.5 4.5 0 0 1 0 9H7l7.5 7"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.2" cy="9" r="2.5"/><path d="M16.5 14.1c2.6.3 4.5 2.4 4.5 5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a3 3 0 0 1 3-3h7"/>',
    list: '<rect x="5" y="3.5" width="14" height="18" rx="2.2"/><path d="M9 3.5h6v3H9z"/><path d="M8.5 11h7M8.5 15h5"/>',
    cart: '<path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.6 8H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8-9-9z"/><circle cx="8" cy="8.5" r="1.4"/>',
    quote: '<path d="M7 7h4v6c0 2.5-1.5 4-4 4"/><path d="M14 7h4v6c0 2.5-1.5 4-4 4"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    google: '<path d="M20 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.5a3.9 3.9 0 0 1-1.7 2.5v2.1h2.7c1.6-1.5 2.5-3.6 2.5-6.2z"/><path d="M12 20.5c2.3 0 4.2-.8 5.5-2.1l-2.7-2.1c-.7.5-1.7.8-2.8.8-2.2 0-4-1.5-4.7-3.4H4.5v2.2A8.5 8.5 0 0 0 12 20.5z"/><path d="M7.3 13.7a5 5 0 0 1 0-3.4V8.1H4.5a8.5 8.5 0 0 0 0 7.8z"/><path d="M12 6.9c1.2 0 2.3.4 3.2 1.2l2.4-2.4A8.5 8.5 0 0 0 4.5 8.1l2.8 2.2C8 8.4 9.8 6.9 12 6.9z"/>',
  };
  function icon(name, cls = 'icon') {
    const span = h('span', { class: cls, 'aria-hidden': 'true' });
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.check}</svg>`;
    return span;
  }

  // ---------- Enquiry cart (kept in this visitor's browser) ----------
  const CART_KEY = 'svt-enquiry-cart';
  let cart = [];
  const loadCart = () => { try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]').filter(x => x && x.name); } catch { cart = []; } };
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {} updateCartBadges(); };
  const cartCount = () => cart.length;
  function cartAdd(item, qty = 1) {
    const key = item.key || slug(item.name + ' ' + (item.detail || ''));
    const found = cart.find(x => x.key === key);
    if (found) found.qty = Math.max(1, (+found.qty || 1) + (+qty || 1));
    else cart.push({ key, name: item.name, detail: item.detail || '', url: item.url || '', qty: Math.max(1, +qty || 1) });
    saveCart();
  }
  function updateCartBadges() {
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = cartCount();
      el.hidden = !cartCount();
    });
  }
  function productCartItem(p, variant) {
    return {
      key: 'p-' + p.id + (variant ? '-' + slug(variant) : ''),
      name: p.name,
      detail: [p.brand, p.model && 'Model ' + p.model, variant].filter(Boolean).join(', '),
      url: '#/products/' + encodeURIComponent(p.id),
    };
  }
  function addAndToast(item, qty, goToCart) {
    cartAdd(item, qty);
    if (goToCart) { location.hash = '#/enquire'; return; }
    toast(`Added “${item.name}” to your enquiry cart`, { text: 'View cart', href: '#/enquire' });
  }

  let toastTimer;
  function toast(message, action) {
    let t = $('toast');
    if (!t) { t = h('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
    t.innerHTML = '';
    t.append(icon('check'), h('span', {}, message), action ? h('a', { href: action.href, class: 'toast-action' }, action.text) : '');
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }

  // ---------- Header, footer, sticky contact ----------
  function renderHeader() {
    const brand = $('brand');
    brand.innerHTML = '';
    if (c.logo) brand.append(h('img', { src: c.logo, alt: '', width: 52, height: 52 }));
    brand.append(h('span', {}, c.siteName));

    const nav = $('navLinks');
    nav.innerHTML = '';
    navTabs().forEach(id => {
      const m = c.navDropdowns === true ? navMenu(id) : null; // drop-downs off: each tab opens its page
      if (!m) { nav.append(h('li', {}, h('a', { href: '#/' + id, 'data-tab': id }, c.tabs[id].label))); return; }
      const li = h('li', { class: 'has-dd' });
      const panelId = 'dd-' + id;
      const toggle = h('button', { type: 'button', class: 'dd-toggle', 'aria-expanded': 'false', 'aria-controls': panelId, 'aria-label': 'Show ' + c.tabs[id].label + ' sections',
        onclick: e => { e.stopPropagation(); const open = !li.classList.contains('dd-open'); closeDropdowns(); li.classList.toggle('dd-open', open); toggle.setAttribute('aria-expanded', String(open)); } },
        h('span', { class: 'dd-chev', 'aria-hidden': 'true', innerHTML: '<svg viewBox="0 0 24 24" width="14" height="14"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
      li.append(h('div', { class: 'dd-head' }, h('a', { href: '#/' + id, 'data-tab': id }, c.tabs[id].label), toggle), dropdownPanel(id, m, panelId));
      // desktop: open on hover with a short delay so it does not flicker
      let t;
      li.addEventListener('mouseenter', () => { if (!hoverNav()) return; clearTimeout(t); t = setTimeout(() => { closeDropdowns(li); li.classList.add('dd-open'); toggle.setAttribute('aria-expanded', 'true'); }, 60); });
      li.addEventListener('mouseleave', () => { if (!hoverNav()) return; clearTimeout(t); t = setTimeout(() => { li.classList.remove('dd-open'); toggle.setAttribute('aria-expanded', 'false'); }, 160); });
      li.addEventListener('keydown', e => { if (e.key === 'Escape') { li.classList.remove('dd-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); } });
      nav.append(li);
    });
    // arrow / page keys keep scrolling the website while someone is typing in the chat or order box
    if (!window.__arrowBound) {
      window.__arrowBound = true;
      document.addEventListener('keydown', e => {
        const el = e.target;
        if (!el.closest || !el.closest('#waChat, .co-panel') || e.altKey || e.ctrlKey || e.metaKey) return;
        const step = { ArrowDown: 80, ArrowUp: -80, PageDown: innerHeight * .85, PageUp: -innerHeight * .85 }[e.key];
        if (!step) return;
        if (el.tagName === 'TEXTAREA' && /Arrow/.test(e.key) && el.value && !el.closest('.co-panel')) {
          const atTop = el.selectionStart === 0 || !el.value.slice(0, el.selectionStart).includes('\n');
          const atEnd = el.selectionEnd === el.value.length || !el.value.slice(el.selectionEnd).includes('\n');
          if ((e.key === 'ArrowUp' && !atTop) || (e.key === 'ArrowDown' && !atEnd)) return; // let the caret move between lines
        }
        e.preventDefault();
        window.scrollBy({ top: step, behavior: /Page/.test(e.key) ? 'smooth' : 'auto' });
      });
    }
    if (!window.__ddBound) {
      window.__ddBound = true;
      document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.has-dd')) closeDropdowns(); });
      window.addEventListener('scroll', () => { if (hoverNav()) closeDropdowns(); }, { passive: true });
    }
    $('navToggle').hidden = navTabs().length < 2;

    const actions = $('headerActions');
    actions.innerHTML = '';
    const ct = c.tabs.contact;
    actions.append(
      h('button', { type: 'button', class: 'hdr-icon', 'aria-label': 'Search products', onclick: openSearch }, icon('search')),
      tabOn('enquire') && h('a', { class: 'hdr-icon', href: '#/enquire', 'aria-label': 'Enquiry cart' }, icon('cart'), h('span', { class: 'badge', 'data-cart-count': '' })),
      ct.phone && h('a', { class: 'hdr-call', href: telHref(ct.phone), 'aria-label': 'Call ' + ct.phone, title: 'Call ' + ct.phone }, icon('phone'), h('span', {}, ct.phone)),
      tabOn('enquire') && h('a', { class: 'btn hdr-quote', href: '#/enquire', 'data-tab': 'enquire' }, c.tabs.enquire.label));
    renderFooter();
    renderMobileBar();
    renderFloat();
    updateCartBadges();
  }

  function renderFooter() {
    const ct = c.tabs.contact;
    const wa = digits(ct.whatsapp);
    const contactLines = [
      ct.address && h('li', {}, icon('pin'), ct.mapLink ? h('a', { class: 'pre', href: safeLink(ct.mapLink), target: '_blank', rel: 'noopener' }, ct.address) : h('span', { class: 'pre' }, ct.address)),
      ct.phone && h('li', {}, icon('phone'), h('a', { href: telHref(ct.phone) }, ct.phone)),
      wa && h('li', {}, icon('chat'), h('a', { href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener' }, 'WhatsApp ' + ct.whatsapp)),
      ct.email && h('li', {}, icon('mail'), h('a', { href: 'mailto:' + ct.email }, ct.email)),
      ct.hours && h('li', {}, icon('clock'), h('span', { class: 'pre' }, ct.hours)),
    ].filter(Boolean);
    const f = $('footer');
    f.innerHTML = '';
    f.append(
      h('div', { class: 'ft-inner ft-neat' },
        h('div', { class: 'ft-brand' },
          h('a', { class: 'ft-id', href: '#/', 'aria-label': c.siteName + ' – home' },
            (c.logo || c.logoFull) && h('img', { src: c.logo || c.logoFull, alt: '', loading: 'lazy' }),
            h('span', {}, h('strong', {}, c.siteName), c.footerSubtitle && h('small', {}, c.footerSubtitle + (ct.established ? ' · Since ' + ct.established : '')))),
          c.footerText && h('p', { class: 'ft-tag' }, c.footerText),
          contactLines.length ? h('ul', { class: 'ft-contact' }, contactLines) : null),
        h('nav', { class: 'ft-col', 'aria-label': 'Quick links' },
          h('h2', {}, 'Quick links'),
          h('ul', {}, navTabs().map(id => h('li', {}, h('a', { href: '#/' + id }, c.tabs[id].label))),
            tabOn('enquire') && h('li', {}, h('a', { href: '#/enquire' }, c.tabs.enquire.label)))),
        tabOn('products') && focusList().length && h('nav', { class: 'ft-col', 'aria-label': 'Main brands' },
          h('h2', {}, 'Main brands'),
          h('ul', {}, focusList().map(n => h('li', {}, h('a', { href: '#/products?brand=' + encodeURIComponent(n) }, n))))),
        tabOn('products') && cats().length && h('nav', { class: 'ft-col ft-cats', 'aria-label': 'Product categories' },
          h('h2', {}, 'Products'),
          h('ul', {}, cats().map(x => h('li', {}, h('a', { href: '#/products?cat=' + x.id }, x.name)))))),
      (c.trust.onFooter && trustTags('footer')) || '',
      socialRow() || '',
      h('div', { class: 'ft-bottom' },
        h('span', {}, `© ${new Date().getFullYear()} ${c.siteName}. All rights reserved.`),
        ct.gst && h('span', {}, 'GSTIN ' + ct.gst),
        h('a', { class: 'ft-admin', href: 'admin/' }, icon('padlock'), 'Admin login')));
  }

  // Sticky quick-contact bar on phones (Call · WhatsApp · Cart · Quote)
  function renderMobileBar() {
    let bar = $('mobileBar');
    if (!bar) { bar = h('nav', { id: 'mobileBar', class: 'mobile-bar', 'aria-label': 'Quick contact' }); document.body.append(bar); }
    const ct = c.tabs.contact;
    const wa = waNumber();
    bar.innerHTML = '';
    bar.append(
      ct.phone && h('a', { href: telHref(ct.phone) }, icon('phone'), 'Call'),
      tabOn('products') && h('button', { type: 'button', onclick: () => openSearch() }, icon('search'), 'Search'),
      tabOn('enquire') && h('a', { href: '#/enquire', class: 'mb-cart' }, h('span', { class: 'mb-ico' }, icon('cart'), h('span', { class: 'badge', 'data-cart-count': '' })), 'Cart'),
      tabOn('enquire')
        ? h('a', { href: '#/enquire', class: 'mb-quote' }, icon('quote'), 'Get Quote')
        : h('a', { href: '#/contact' }, icon('mail'), 'Contact'));
  }

  // ---------- WhatsApp chat widget ----------
  const WA_LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C9 3 3.3 8.7 3.3 15.73c0 2.25.6 4.45 1.72 6.39L3.2 28.8l6.87-1.8a12.7 12.7 0 0 0 5.97 1.52h.01c7.03 0 12.74-5.7 12.74-12.74 0-3.4-1.33-6.6-3.73-9A12.66 12.66 0 0 0 16.04 3zm0 23.37h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.08 1.07 1.09-3.98-.25-.41a10.56 10.56 0 0 1-1.62-5.6c0-5.84 4.75-10.6 10.6-10.6 2.83 0 5.49 1.1 7.49 3.11a10.53 10.53 0 0 1 3.1 7.5c0 5.84-4.76 10.6-10.53 10.6zm5.81-7.94c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.34-.5-2.55-1.58-.94-.84-1.58-1.88-1.77-2.2-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.71-.98-2.34-.26-.62-.52-.53-.71-.54h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.65 0 1.56 1.14 3.07 1.3 3.28.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/></svg>';

  function renderFloat() {
    const chat = c.tabs.contact.chat || {};
    let root = $('waChat');
    if (chat.enabled === false) { if (root) root.remove(); return; }
    if (root) root.remove();
    const office = digits(c.tabs.contact.whatsapp);
    const fab = h('button', { type: 'button', class: 'wa-fab', 'aria-label': chat.title || 'Chat on WhatsApp', 'aria-expanded': 'false', 'aria-controls': 'waPanel' });
    fab.innerHTML = WA_LOGO;
    const nudge = h('div', { class: 'wa-nudge', role: 'status' }, chat.nudge || 'Need help? Chat with us');
    const log = h('div', { class: 'wa-log', 'aria-live': 'polite' });
    const input = h('textarea', { rows: 1, class: 'wa-input', placeholder: 'Type your order…', 'aria-label': 'Your order' });
    const send = h('button', { type: 'button', class: 'wa-send-btn', 'aria-label': 'Send' });
    send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.6 2-12.6 2z"/></svg>';
    const err = h('p', { class: 'wa-err', role: 'alert' });
    const panel = h('div', { id: 'waPanel', class: 'wa-panel', role: 'dialog', 'aria-label': chat.title || 'WhatsApp chat', hidden: true },
      h('div', { class: 'wa-head' },
        h('span', { class: 'wa-avatar' }, c.logo ? h('img', { src: c.logo, alt: '' }) : c.siteName.slice(0, 1)),
        h('div', { class: 'wa-title' }, h('strong', {}, c.siteName), h('small', {}, chat.subtitle || 'Send us your query on WhatsApp')),
        h('button', { type: 'button', class: 'wa-close', 'aria-label': 'Close chat' }, '×')),
      log,
      h('div', { class: 'wa-compose' }, input, send),
      err);
    root = h('div', { id: 'waChat', class: 'wa-chat' }, panel, nudge, fab);
    document.body.append(root);

    // conversation: query → mobile number → name (optional) → confirm
    let step = 'query';
    const data = { query: '', mobile: '', name: '' };
    const time = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const bubble = (who, text, extra) => {
      const b = h('div', { class: 'wa-msg ' + who }, h('span', { class: 'pre' }, text), h('small', {}, time()), extra);
      log.append(b);
      log.scrollTop = log.scrollHeight;
      return b;
    };
    const typing = then => {
      const t = h('div', { class: 'wa-msg bot typing' }, h('i'), h('i'), h('i'));
      log.append(t); log.scrollTop = log.scrollHeight;
      setTimeout(() => { t.remove(); then(); }, reduceMotion() ? 0 : 650);
    };
    const setMode = (placeholder, type) => {
      input.placeholder = placeholder;
      input.setAttribute('inputmode', type === 'tel' ? 'tel' : 'text');
      input.rows = 1;
      input.value = '';
      input.focus();
    };
    const finish = () => {
      const text = `Hello ${c.siteName},\n\n${data.query}\n\nName: ${data.name || '-'}\nMobile: ${data.mobile}`;
      const actions = h('div', { class: 'wa-actions' });
      if (office) {
        actions.append(h('button', { type: 'button', class: 'wa-go', onclick: () => {
          openExternal(`https://wa.me/${office}?text=${encodeURIComponent(text)}`);
          bubble('bot', chat.doneText || 'WhatsApp has opened with your message. Please press Send there – our team will reply soon.');
        } }, h('span', { class: 'wa-go-ico', html: '' }), 'Send on WhatsApp'));
        actions.querySelector('.wa-go-ico').innerHTML = WA_LOGO;
      } else {
        actions.append(h('button', { type: 'button', class: 'wa-go', onclick: async () => {
          const r = await deliverEnquiry({ Query: data.query, Name: data.name, 'Mobile Number': data.mobile }, text, 'New chat enquiry');
          bubble('bot', r === 'sent' ? 'Thank you! Your query has been sent. Our team will contact you soon.'
            : r === 'handoff' ? 'Your message app has opened – please press Send there.'
            : 'Sorry, online messages are being set up. Please call us or use the Contact page.');
        } }, 'Send my query'));
      }
      actions.append(h('button', { type: 'button', class: 'wa-restart', onclick: restart }, 'Edit'));
      bubble('bot', `Here is your message:\n\n“${data.query}”\n${data.name ? data.name + ', ' : ''}${data.mobile}`, actions);
      input.value = ''; input.placeholder = 'Message ready – tap Send on WhatsApp';
      input.disabled = true; send.disabled = true;
      step = 'done';
    };
    const submit = () => {
      const v = input.value.trim();
      err.textContent = '';
      if (step === 'query') {
        if (v.length < 3) { err.textContent = 'Please type your query.'; return; }
        data.query = v; bubble('me', v);
        setMode('10-digit mobile number', 'tel'); step = 'mobile';
        typing(() => bubble('bot', chat.askNumber || 'Thank you! Please share your mobile number so our team can contact you.'));
      } else if (step === 'mobile') {
        const m = v.replace(/[\s-]/g, '');
        if (!MOBILE_RE.test(m)) { err.textContent = 'Please enter a valid 10-digit mobile number.'; return; }
        data.mobile = m; bubble('me', v);
        setMode('Your name (optional) – press send to skip', 'text'); step = 'name';
        typing(() => bubble('bot', 'And your name? (optional – press send to skip)'));
      } else if (step === 'name') {
        data.name = v; if (v) bubble('me', v);
        typing(finish);
      }
    };
    function restart() {
      log.innerHTML = ''; data.query = data.mobile = data.name = ''; step = 'query';
      input.disabled = false; send.disabled = false;
      bubble('bot', chat.greeting || `Hello! Welcome to ${c.siteName}. How can we help you today? Please type your query.`);
      setMode('Type your order…', 'text');
    }
    const open = yes => {
      panel.hidden = !yes;
      root.classList.toggle('open', yes);
      fab.setAttribute('aria-expanded', String(yes));
      nudge.hidden = true;
      if (yes) { if (!log.children.length) restart(); else input.focus(); }
      else fab.focus();
    };
    fab.addEventListener('click', () => open(panel.hidden));
    panel.querySelector('.wa-close').addEventListener('click', () => open(false));
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
    send.addEventListener('click', submit);
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; });
    // a gentle hint bubble after a few seconds, once per visit
    let hinted = false;
    try { hinted = sessionStorage.getItem('svt-wa-hint') === '1'; } catch {}
    nudge.hidden = true;
    const hideNudge = () => { nudge.hidden = true; window.removeEventListener('scroll', hideNudge); document.removeEventListener('pointerdown', hideNudge); };
    if (!hinted) setTimeout(() => {
      if (!panel.hidden || window.scrollY > 200) return;
      nudge.hidden = false;
      try { sessionStorage.setItem('svt-wa-hint', '1'); } catch {}
      window.addEventListener('scroll', hideNudge, { passive: true });
      document.addEventListener('pointerdown', hideNudge);
      setTimeout(hideNudge, 5000);
    }, 3500);
  }

  // ---------- Drop-down menus (sections of every tab) ----------
  const hoverNav = () => window.matchMedia('(min-width: 1200px) and (hover: hover)').matches;
  function closeDropdowns(except) {
    document.querySelectorAll('#navLinks .has-dd.dd-open').forEach(li => { if (li !== except) { li.classList.remove('dd-open'); const b = li.querySelector('.dd-toggle'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  }
  const secHref = (tab, heading) => heading ? `#/${tab}?sec=${slug(heading)}` : '';
  function navMenu(id) {
    const t = c.tabs[id];
    const it = (label, href, o = {}) => href && label ? { label, href, ...o } : null;
    const clean = a => a.filter(Boolean);
    if (id === 'home') {
      const H = t;
      return { kind: 'list', items: clean([
        products().some(p => p.isOffer) && it('Special offers', '#/products?show=offers', { icon: 'tag', sub: 'Limited-period prices' }),
        products().some(p => p.isBestSeller) && it('Best sellers', '#/products?show=bestsellers', { icon: 'star', sub: 'Customer favourites' }),
        products().some(p => p.isNew) && it('New arrivals', '#/products?show=new', { icon: 'sprout', sub: 'Just added' }),
        H.howto.show && it(H.howto.heading, secHref('home', H.howto.heading), { icon: 'list', sub: 'Three simple steps' }),
        it(H.categories.heading || 'Product categories', secHref('home', H.categories.heading), { icon: 'grid', sub: 'Browse by category' }),
        H.coverage.show && it(H.coverage.heading, secHref('home', H.coverage.heading), { icon: 'pin', sub: 'Where we supply' }),
      ]) };
    }
    if (id === 'about') {
      return { kind: 'list', items: clean([
        t.who.show && it('Who we are', secHref('about', t.who.heading), { icon: 'users', sub: 'Our story' }),
        t.mission.show && t.mission.text && it('Mission & vision', secHref('about', t.mission.heading), { icon: 'handshake', sub: 'What drives us' }),
        t.why.show && it('Why choose us', secHref('about', t.why.heading), { icon: 'shield', sub: 'What makes us different' }),
        t.infra.show && it('Our warehouse', secHref('about', t.infra.heading), { icon: 'warehouse', sub: 'Stock & dispatch in Avinashi' }),
        t.network.show && it('Distribution network', secHref('about', t.network.heading), { icon: 'truck', sub: 'Supply across Tamil Nadu' }),
      ]) };
    }
    if (id === 'products') {
      return { kind: 'mega', items: cats().map(x => it(x.name, '#/products?cat=' + x.id, { img: x.image, sub: x.subcategories.length ? `${x.subcategories.length} product types` : '' })),
        side: clean([
          products().some(p => p.isOffer) && it('Special offers', '#/products?show=offers', { icon: 'tag' }),
          products().some(p => p.isBestSeller) && it('Best sellers', '#/products?show=bestsellers', { icon: 'star' }),
          products().some(p => p.isNew) && it('New arrivals', '#/products?show=new', { icon: 'sprout' }),
          it('Download catalogue', c.catalogPdf || '#/products?print=1', { icon: 'download' }),
        ]), foot: it('View all products', '#/products') };
    }
    if (id === 'companies') {
      const brands = c.tabs.companies.items.filter(b => b.name).slice().sort((a, b) => byBrandRank(a.name, b.name));
      const docs = brands.some(b => (b.docs || []).some(d => d.file || d.link));
      return { kind: 'brands', items: brands.map(b => it(b.name, '#/products?brand=' + encodeURIComponent(b.name), { img: b.logo })),
        foot: docs ? it('Catalogues & price lists', '#/companies?sec=all-downloads') : it('All brands', '#/companies') };
    }
    if (id === 'distributor') {
      return { kind: 'list', items: clean([
        t.benefits.length && it('What we offer', '#/distributor', { icon: 'sprout', sub: 'Support for new distributors' }),
        t.steps.show && it(t.steps.heading, secHref('distributor', t.steps.heading), { icon: 'list', sub: 'Simple steps' }),
        it('Register now', '#/distributor?form=1', { icon: 'handshake', sub: 'Fill the registration form' }),
      ]) };
    }
    if (id === 'gallery') {
      const cs = (t.categories || []).filter(Boolean);
      return cs.length ? { kind: 'list', items: [it('All photos', '#/gallery', { icon: 'image' }), ...cs.map(x => it(x, '#/gallery?cat=' + encodeURIComponent(x), { icon: 'image' }))] } : null;
    }
    if (id === 'contact') {
      const ct = t, wa = waNumber();
      return { kind: 'list', items: clean([
        it('Send an enquiry', '#/contact?form=1', { icon: 'mail', sub: 'We reply quickly' }),
        ct.info.show && it(ct.info.heading || 'Contact information', secHref('contact', ct.info.heading), { icon: 'phone', sub: ct.phone || '' }),
        wa && it('WhatsApp us', 'https://wa.me/' + wa, { icon: 'chat', sub: 'Chat with our team', ext: true }),
        ct.address && it('Get directions', safeLink(ct.mapLink) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(ct.address).replace(/\s*\n\s*/g, ' ')), { icon: 'pin', sub: 'Avinashi warehouse', ext: true }),
        ct.faq.show && it('FAQ', '#/contact?sec=faq', { icon: 'quote', sub: 'Common questions' }),
      ]) };
    }
    return null;
  }
  function dropdownPanel(id, m, panelId) {
    const go = (x, i, inner) => h('a', { class: 'dd-item', href: x.href, style: `--i:${i}`, ...(x.ext ? { target: '_blank', rel: 'noopener' } : {}), onclick: () => onDdClick(x.href) }, inner);
    let body;
    if (m.kind === 'mega') {
      body = h('div', { class: 'dd-mega' },
        h('div', { class: 'dd-cats' }, m.items.filter(Boolean).map((x, i) => go(x, i, [
          x.img ? h('img', { src: x.img, alt: '', loading: 'lazy' }) : h('span', { class: 'dd-ico' }, icon('box')),
          h('span', { class: 'dd-txt' }, h('strong', {}, x.label), x.sub && h('small', {}, x.sub))]))),
        m.side.length > 0 && h('div', { class: 'dd-side' }, h('p', { class: 'dd-label' }, 'Quick links'), m.side.map((x, i) => go(x, i + 4, [h('span', { class: 'dd-ico' }, icon(x.icon)), h('strong', {}, x.label)]))));
    } else if (m.kind === 'brands') {
      body = h('div', { class: 'dd-brands' }, m.items.filter(Boolean).map((x, i) => go(x, i, x.img ? h('img', { src: x.img, alt: x.label, loading: 'lazy', title: x.label }) : h('strong', {}, x.label))));
    } else {
      body = h('div', { class: 'dd-list' }, m.items.map((x, i) => go(x, i, [h('span', { class: 'dd-ico' }, icon(x.icon || 'arrow')), h('span', { class: 'dd-txt' }, h('strong', {}, x.label), x.sub && h('small', {}, x.sub))])));
    }
    return h('div', { class: 'dd dd-k-' + m.kind, id: panelId },
      h('div', { class: 'dd-inner' }, body, m.foot && h('a', { class: 'dd-foot', href: m.foot.href, onclick: () => onDdClick(m.foot.href) }, m.foot.label, icon('arrow'))));
  }
  function onDdClick(href) {
    closeDropdowns(); setMenu(false);
    if (href === location.hash) jumpToSection(); // same address: hashchange will not fire
  }
  // Scroll to ?sec=… (a section heading turned into an id) after the page renders
  function jumpToSection() {
    const sec = new URLSearchParams((location.hash.split('?')[1]) || '').get('sec');
    if (!sec) return;
    const el = document.getElementById('sec-' + sec) || document.getElementById(sec);
    if (!el) return;
    setTimeout(() => { const y = el.getBoundingClientRect().top + window.scrollY - 96; window.scrollTo({ top: y, behavior: reduceMotion() ? 'auto' : 'smooth' }); }, 120);
  }

  function setMenu(open) {
    $('siteHeader').classList.toggle('open', open);
    $('navToggle').setAttribute('aria-expanded', String(open));
  }

  // ---------- Search ----------
  function searchIndex(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/);
    const hit = text => terms.every(t => text.toLowerCase().includes(t));
    const out = [];
    cats().forEach(x => {
      if (hit(x.name + ' ' + x.description)) out.push({ type: 'Category', title: x.name, sub: x.description, href: '#/products?cat=' + x.id });
      x.subcategories.forEach(s => { if (hit(s + ' ' + x.name)) out.push({ type: 'Category', title: s, sub: x.name, href: `#/products?cat=${x.id}&sub=${encodeURIComponent(s)}` }); });
    });
    products().forEach(p => {
      if (hit([p.name, p.brand, p.model, p.description, p.subcategory, catById(p.category)?.name].join(' ')))
        out.push({ type: 'Product', title: p.name, sub: [p.brand, p.model].filter(Boolean).join(', '), href: '#/products/' + encodeURIComponent(p.id), image: p.image });
    });
    if (tabOn('companies')) c.tabs.companies.items.forEach(b => {
      if (b.name && hit(b.name + ' ' + b.description)) out.push({ type: 'Brand', title: b.name, sub: 'View products', href: '#/products?brand=' + encodeURIComponent(b.name), image: b.logo });
    });
    return out.slice(0, 30);
  }

  function openSearch() {
    let dlg = $('searchDlg');
    if (!dlg) {
      const input = h('input', { type: 'search', id: 'searchInput', placeholder: 'Search products, categories or brands…', autocomplete: 'off', 'aria-label': 'Search' });
      const results = h('div', { class: 'search-results', id: 'searchResults', role: 'list' });
      const form = h('form', { class: 'search-bar', role: 'search' }, icon('search'), input,
        h('button', { type: 'button', class: 'search-close', 'aria-label': 'Close search', onclick: () => dlg.close() }, icon('x')));
      dlg = h('dialog', { id: 'searchDlg', class: 'search-dlg', 'aria-label': 'Search' }, form, results);
      const draw = () => {
        const list = searchIndex(input.value);
        results.innerHTML = '';
        if (!input.value.trim()) {
          results.append(h('p', { class: 'search-hint' }, 'Popular categories'),
            h('div', { class: 'chip-row' }, cats().map(x => h('a', { class: 'chip', href: '#/products?cat=' + x.id, onclick: () => dlg.close() }, x.name))));
          return;
        }
        if (!list.length) {
          results.append(h('div', { class: 'search-empty' },
            h('p', {}, `No results for “${input.value.trim()}”.`),
            h('p', { class: 'muted' }, 'We may still be able to supply it – just ask.'),
            tabOn('enquire') && h('button', {
              type: 'button', class: 'btn gold',
              onclick: () => { cartAdd({ name: input.value.trim(), detail: 'Searched item' }); dlg.close(); location.hash = '#/enquire'; },
            }, icon('plus'), `Enquire about “${input.value.trim()}”`)));
          return;
        }
        list.forEach(r => results.append(h('a', { class: 'search-item', href: r.href, role: 'listitem', onclick: () => dlg.close() },
          r.image ? h('img', { src: r.image, alt: '', loading: 'lazy' }) : h('span', { class: 'search-ico' }, icon(r.type === 'Brand' ? 'tag' : r.type === 'Category' ? 'grid' : 'box')),
          h('span', { class: 'search-text' }, h('strong', {}, r.title), r.sub && h('small', {}, r.sub)),
          h('span', { class: 'search-type' }, r.type))));
      };
      input.addEventListener('input', draw);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const q = input.value.trim();
        if (q) { dlg.close(); location.hash = '#/products?q=' + encodeURIComponent(q); }
      });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
      draw();
    }
    dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
    $('searchInput').focus();
    $('searchInput').select();
  }

  // ---------- Reusable blocks ----------
  function sectionHead(eyebrow, heading, intro, link) {
    return h('div', { class: 'sec-head reveal' + (link ? '' : ' center') },
      h('div', {}, h('h2', {}, heading), intro && h('p', { class: 'sec-intro' }, intro)),
      link);
  }
  const viewAll = (href, text = 'View all') => h('a', { class: 'text-link', href }, text);

  function promise(items) {
    const list = items.filter(x => x.text);
    return list.length ? h('div', { class: 'ab-wrap' }, h('ul', { class: 'ab-promise reveal' },
      list.map(b => h('li', {}, icon(b.icon, 'icon round'), h('span', {}, b.text))))) : null;
  }

  // Signature element: a gold measuring tape carrying the three promises as its marks.
  function tape(items) {
    const list = items.filter(x => x.text);
    if (!list.length) return null;
    return h('div', { class: 'tape', role: 'list', 'aria-label': 'Our promises' },
      h('span', { class: 'tape-hook', 'aria-hidden': 'true' }),
      list.map(x => h('div', { class: 'tape-mark', role: 'listitem' }, icon(x.icon), h('span', {}, x.text))));
  }

  function cardsGrid(cards, cls = '') {
    return h('div', { class: 'ab-cards ' + cls }, cards.filter(x => x.title).map(x =>
      h('article', { class: 'ab-card reveal' + (x.featured ? ' featured' : '') },
        x.featured && h('span', { class: 'ab-tag' }, 'Highlight'),
        icon(x.icon, 'icon round'),
        h('h3', {}, x.title),
        x.text && h('p', {}, x.text))));
  }

  function categoryCard(x) {
    const count = products().filter(p => p.category === x.id).length;
    return h('article', { class: 'cat-card reveal' },
      h('a', { class: 'cat-media', href: '#/products?cat=' + x.id, tabIndex: -1, 'aria-hidden': 'true' },
        x.image ? h('img', { src: x.image, alt: '', loading: 'lazy' }) : icon('box', 'icon')),
      h('div', { class: 'cat-body' },
        h('h3', {}, h('a', { href: '#/products?cat=' + x.id }, x.name)),
        x.description && h('p', {}, x.description),
        x.subcategories.length && h('ul', { class: 'cat-subs' }, x.subcategories.slice(0, 5).map(s => h('li', {}, s)),
          x.subcategories.length > 5 && h('li', {}, `+${x.subcategories.length - 5} more`)),
        h('div', { class: 'cat-foot' },
          h('a', { class: 'btn', href: '#/products?cat=' + x.id }, 'Explore Products'),
          count > 0 && h('span', { class: 'cat-count' }, `${count} product${count > 1 ? 's' : ''}`))));
  }

  function productCard(p) {
    const cat = catById(p.category);
    const img = p.image || cat?.image;
    return h('article', { class: 'prod-card reveal' },
      shareBtn(p, 'on-photo'),
      h('a', { class: 'prod-media', href: '#/products/' + encodeURIComponent(p.id), tabIndex: -1, 'aria-hidden': 'true' },
        img ? h('img', { src: img, alt: '', loading: 'lazy', class: p.image ? '' : 'fallback' }) : icon('box', 'icon'),
        p.image && p.images.find(g => g.image) && h('img', { src: p.images.find(g => g.image).image, alt: '', loading: 'lazy', class: 'alt-img' }),
        h('span', { class: 'prod-badges' },
          isMain(p.brand) && bestTag('on-card'),
          p.isNew && h('span', { class: 'pbadge new' }, 'New'),
          p.isOffer && h('span', { class: 'pbadge offer' }, p.offer && p.offer.length <= 16 ? p.offer : 'Offer'),
          p.isBestSeller && h('span', { class: 'pbadge best' }, '★ Best Seller'))),
      h('div', { class: 'prod-body' },
        (p.brand || p.subcategory) && h('p', { class: 'prod-brand' }, [p.brand, p.subcategory].filter(Boolean).join(' · ')),
        h('h3', {}, h('a', { href: '#/products/' + encodeURIComponent(p.id) }, p.name)),
        p.model && h('p', { class: 'prod-model' }, 'Model: ' + p.model),
        (() => { const v = String(p.variants || '').split(/\n|,/).map(x => x.trim()).filter(Boolean); const grit = v.every(x => /^grit\s/i.test(x));
          const word = grit ? 'grits' : v.every(x => /^\d+$/.test(x)) ? 'models' : v.every(x => /\d/.test(x)) ? 'sizes' : 'options';
          const shown = (grit ? v.map(x => x.replace(/^grit\s*/i, '')) : v).slice(0, grit ? 4 : 3);
          const specLine = (p.specs || []).filter(x => x && x.value && /size|grit|grade|range|diameter|length|width|pack/i.test(x.label || '')).slice(0, 2).map(x => `${x.label}: ${x.value}`).join(' · ');
          if (v.length > 5 && specLine) return h('p', { class: 'prod-sizes' }, specLine);
          if (v.length > 1) return h('p', { class: 'prod-sizes' }, `${v.length} ${word}: ${shown.join(', ')}${v.length > shown.length ? '…' : ''}`);
          const sp = (p.specs || []).find(x => x && x.value && /size|range|diameter|length|width|pack/i.test(x.label || ''));
          return sp ? h('p', { class: 'prod-sizes' }, `${sp.label}: ${sp.value}`) : null; })(),
        p.offer && h('p', { class: 'prod-offer' }, icon('tag'), p.offer),
        tabOn('enquire') && h('div', { class: 'prod-actions' },
          h('button', { type: 'button', class: 'btn gold sm', onclick: () => addAndToast(productCartItem(p), 1, true) }, 'Enquire for Price'),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Add ' + p.name + ' to enquiry cart', title: 'Add to enquiry cart', onclick: () => addAndToast(productCartItem(p), 1) }, icon('plus')))));
  }

  const postalAddress = a => {
    const flat = String(a || '').replace(/\s*\n\s*/g, ', ');
    const pin = (flat.match(/\b(\d{3}\s?\d{3})\b/) || [])[1];
    const street = flat.split(/,\s*/).filter(x => x && !/avinashi|tamil nadu|\b\d{6}\b|\d{3}\s\d{3}/i.test(x)).join(', ');
    return { '@type': 'PostalAddress', streetAddress: street || undefined, addressLocality: 'Avinashi', addressRegion: 'Tamil Nadu', postalCode: pin ? pin.replace(/\s/g, '') : undefined, addressCountry: 'IN' };
  };

  // ---------- Visitor analytics (GoatCounter, only when a site code is set in the admin panel) ----------
  let gcReady = false; const gcQueue = [];
  function gcCode() { return String(c.analytics.goatcounter || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.goatcounter\.com.*$/, '').replace(/[^a-z0-9-]/g, ''); }
  function analyticsInit() {
    const code = gcCode();
    if (!code || /^(localhost|127\.)/.test(location.hostname) || location.protocol === 'file:') return;
    window.goatcounter = { no_onload: true };
    const s = h('script', { async: true, src: 'https://gc.zgo.at/count.js' });
    s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    s.addEventListener('load', () => { gcReady = true; gcQueue.splice(0).forEach(f => f()); });
    document.head.append(s);
    // count calls, WhatsApp links and downloads anywhere on the site
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.startsWith('tel:')) track('call-click', 'Phone call tapped');
      else if (/wa\.me\//.test(href)) track('whatsapp-click', 'WhatsApp chat opened');
      else if (a.classList.contains('doc-dl')) track('download', 'Download: ' + (a.getAttribute('aria-label') || href));
    }, true);
  }
  function gcSend(o) { const run = () => { try { window.goatcounter.count(o); } catch {} }; if (gcReady) run(); else gcQueue.push(run); }
  function track(event, title) { if (gcCode()) gcSend({ path: event, title, event: true }); }
  function trackPage() {
    if (!gcCode()) return;
    const route = (location.hash || '#/').replace(/^#\/?/, '');
    gcSend({ path: '/' + (route || ''), title: document.title });
  }

  // ---------- Trust tags (filled from real business details; a tag hides when its detail is missing) ----------
  function trustItems() {
    if (!c.trust.show) return [];
    const ct = c.tabs.contact;
    const brands = c.tabs.companies.items.filter(b => b.name).slice().sort((a, b) => byBrandRank(a.name, b.name));
    const cut = (String(ct.dispatchTerms || '').match(/before\s+([\d:]+\s*[AP]M)/i) || [])[1] || '';
    const tokens = {
      gst: ct.gst, since: ct.established, brands: brands.length || '', brandnames: brands.slice(0, 3).map(b => b.name).join(', '),
      cutoff: cut.replace(/:00\s*/, ' '), hours: String(ct.hours || '').replace(/Monday\s*–\s*Saturday/i, 'Mon–Sat').replace(/:00/g, '').split('\n')[0],
      town: 'Avinashi', owner: ct.owner,
    };
    const fill = t => {
      let missing = false;
      const out = String(t || '').replace(/\{(\w+)\}/g, (m, k) => { const v = tokens[k.toLowerCase()]; if (!v) missing = true; return v || ''; });
      return missing ? null : out.trim();
    };
    return c.trust.items.map(x => ({ icon: x.icon || 'verified', title: fill(x.title), detail: x.detail ? fill(x.detail) : '' }))
      .filter(x => x.title && x.detail !== null);
  }
  function trustTags(kind = 'strip') {
    const items = trustItems();
    if (!items.length) return null;
    const list = kind === 'compact' ? items.slice(0, 4) : kind === 'footer' ? items.slice(0, 6) : items;
    const tags = h('ul', { class: 'trust-tags ' + kind, 'aria-label': c.trust.heading || 'Why businesses trust us' },
      list.map((x, i) => h('li', { class: 'trust-tag', style: `--i:${i}` },
        h('span', { class: 'tt-ico' }, icon(x.icon)),
        h('span', { class: 'tt-txt' }, h('strong', {}, x.title), kind !== 'compact' && x.detail && h('small', {}, x.detail)))));
    if (kind !== 'strip') return h('div', { class: 'trust-wrap ' + kind }, tags);
    return h('section', { class: 'trust-section' }, h('div', { class: 'ab-wrap' },
      h('p', { class: 'trust-head' }, icon('verified'), c.trust.heading || 'Why businesses trust us'), tags));
  }

  // Social / listing links: shown only when the admin has filled them in
  const SOCIAL = [['facebook', 'Facebook', 'fb'], ['instagram', 'Instagram', 'ig'], ['youtube', 'YouTube', 'yt'], ['linkedin', 'LinkedIn', 'in'], ['x', 'X', 'xx'], ['indiamart', 'IndiaMART', 'store'], ['justdial', 'JustDial', 'store'], ['google', 'Google reviews', 'star']];
  const socialLinks = () => SOCIAL.map(([k, label, ic]) => [safeLink(c.tabs.contact.social[k]), label, ic]).filter(([u]) => u);
  function socialRow(cls = '') {
    const list = socialLinks();
    if (!list.length) return null;
    return h('nav', { class: 'social-row ' + cls, 'aria-label': 'Follow us' }, h('span', { class: 'social-label' }, 'Follow us'),
      list.map(([href, label, ic]) => h('a', { href, target: '_blank', rel: 'noopener', 'aria-label': label, title: label }, icon(ic))));
  }

  // Proprietor's signature block (About page)
  function ownerSign() {
    const ct = c.tabs.contact;
    if (!ct.owner || !ct.showOwner) return null;
    return h('div', { class: 'owner-sign reveal' },
      h('span', { class: 'owner-mono', 'aria-hidden': 'true' }, String(ct.owner).replace(/^[A-Z]\.\s*/i, '').trim().charAt(0).toUpperCase()),
      h('div', {},
        h('p', { class: 'owner-name' }, ct.owner),
        h('p', { class: 'owner-role' }, [ct.ownerTitle, c.siteName].filter(Boolean).join(', ') + (ct.established ? ' · Since ' + ct.established : ''))));
  }

  // ---------- Share a product (link chosen in the admin panel) ----------
  function shareLink(p) {
    const S = c.share;
    if (p.shareLink) return safeLink(p.shareLink) || p.shareLink;
    if (S.linkType === 'custom' && S.customLink) return safeLink(S.customLink) || S.customLink;
    if (S.linkType === 'products') return pageBase() + 'products/';
    return pageBase() + 'product/' + encodeURIComponent(p.id) + '/';
  }
  // address of the live site: admin setting → SEO site address → this site
  function pageBase() {
    const set = String(c.share.baseUrl || c.seo.siteUrl || '').trim();
    if (set) return set.replace(/\/?$/, '/');
    if (window.SITE_CONTENT) return document.baseURI.replace(/[^/]*$/, '');
    return location.href.split('#')[0] + '#/';
  }
  function shareText(p) {
    return String(c.share.message || '')
      .replace(/\{product\}/g, p.name)
      .replace(/\{brand\}/g, p.brand ? ' (' + p.brand + ')' : '')
      .replace(/\{model\}/g, p.model || '')
      .replace(/\{site\}/g, c.siteName)
      .replace(/\{offer\}/g, p.offer || '')
      .replace(/\s+([.,!?])/g, '$1').trim();
  }
  function shareBtn(p, cls = '') {
    if (!c.share.enabled) return null;
    return h('button', { type: 'button', class: 'share-btn ' + cls, 'aria-label': 'Share ' + p.name, title: 'Share',
      onclick: e => { e.preventDefault(); e.stopPropagation(); openShare(p); } }, icon('share'), cls.includes('labelled') && h('span', {}, 'Share'));
  }
  function openShare(p) {
    track('share', 'Share: ' + p.name);
    const S = c.share, url = shareLink(p), text = shareText(p);
    const both = text ? text + '\n' + url : url;
    const enc = encodeURIComponent;
    let dlg = $('shareDlg');
    if (dlg) dlg.remove();
    const img = p.image || catById(p.category)?.image;
    const copyBtn = h('button', { type: 'button', class: 'sh-opt' }, h('span', { class: 'sh-ico copy' }, icon('copy')), h('span', {}, 'Copy link'));
    const opts = [
      S.whatsapp && ['WhatsApp', 'wa', `https://wa.me/?text=${enc(both)}`],
      S.facebook && ['Facebook', 'fb', `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
      S.telegram && ['Telegram', 'tg', `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`],
      S.email && ['Email', 'em', `mailto:?subject=${enc(p.name + ' – ' + c.siteName)}&body=${enc(both)}`],
    ].filter(Boolean);
    const LOGOS = {
      wa: WA_LOGO,
      fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z"/></svg>',
      tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.7 4.3 3.4 11c-1.2.5-1.2 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.1-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.7c.3-1.2-.4-1.7-1.4-1.3zM8.6 13.6l9.6-6.1c.5-.3.9-.1.5.2l-8.2 7.4-.3 3.4z"/></svg>',
      em: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    };
    dlg = h('dialog', { id: 'shareDlg', class: 'share-dlg', 'aria-label': 'Share ' + p.name },
      h('div', { class: 'sh-head' },
        img && h('img', { src: img, alt: '' }),
        h('div', {}, h('p', { class: 'sh-kicker' }, 'Share this product'), h('h2', {}, p.name), p.brand && h('p', { class: 'sh-brand' }, p.brand)),
        h('button', { type: 'button', class: 'sh-close', 'aria-label': 'Close', onclick: () => dlg.close() }, '×')),
      h('div', { class: 'sh-grid' },
        opts.map(([label, k, href]) => h('a', { class: 'sh-opt', href, target: k === 'em' ? null : '_blank', rel: 'noopener', onclick: () => setTimeout(() => dlg.close(), 300) },
          h('span', { class: 'sh-ico ' + k, innerHTML: LOGOS[k] }), h('span', {}, label))),
        S.copy && copyBtn,
        navigator.share && h('button', { type: 'button', class: 'sh-opt', onclick: () => navigator.share({ title: p.name, text, url }).then(() => dlg.close()).catch(() => {}) },
          h('span', { class: 'sh-ico more' }, icon('share')), h('span', {}, 'More apps'))),
      h('div', { class: 'sh-link' }, h('input', { value: url, readOnly: true, 'aria-label': 'Link to share', onfocus: e => e.target.select() }),
        S.copy && h('button', { type: 'button', class: 'btn sm', onclick: () => doCopy() }, 'Copy')));
    copyBtn.onclick = () => doCopy();
    function doCopy() {
      const done = () => { dlg.querySelectorAll('.sh-link .btn, .sh-opt .copy + span').forEach(x => { x.dataset.t = x.dataset.t || x.textContent; x.textContent = 'Copied ✓'; }); setTimeout(() => dlg.querySelectorAll('[data-t]').forEach(x => { x.textContent = x.dataset.t; }), 1800); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
      function fallback() { const i = dlg.querySelector('.sh-link input'); i.select(); try { document.execCommand('copy'); done(); } catch {} }
    }
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  // Owner's main brands come first everywhere, the rest alphabetically
  const focusList = () => String(c.tabs.home.focus?.brands || '').split('\n').map(x => x.trim()).filter(Boolean);
  const brandRank = n => { const i = focusList().findIndex(x => x.toLowerCase() === String(n || '').toLowerCase()); return i < 0 ? 999 : i; };
  const isMain = n => brandRank(n) < 999;
  const bestTag = (cls = '') => { const t = c.tabs.home.focus?.badge; return t ? h('span', { class: 'best-tag ' + cls }, icon('tag'), h('span', {}, t)) : null; };
  const byBrandRank = (a, b) => brandRank(a) - brandRank(b) || String(a || '').localeCompare(String(b || ''));
  // ---------- Finding products: by product name, brand and job (no ranking of brands) ----------
  const JOBS = [
    ['concrete', 'Concrete & masonry', 'disc', ['Rawl Plug Bits & Holders', 'Hammer Machines', 'Breaker Machines', 'Drilling Machines', 'Masonry Bits', 'Hammering Bits', 'Concrete Hole Saws', 'Granite Core Bits', 'Concrete Vibrators', 'Diamond Saw Blades', 'Wall Cutters', 'Cut-off Machines', 'Steel Nails', 'Polishing Pads', 'Marble Cutters', 'Wall Plugs']],
    ['wood', 'Woodwork & carpentry', 'hammer', ['Wood Cutters', 'Wood Cutting Blades', 'Wood Hole Saws', 'Chop Saws', 'Mitre Saws', 'Hand Saws', 'Chainsaws', 'Wood Adhesives', 'Drill Bits', 'C Clamps', 'Try Squares', 'Hammers', 'Pincers', 'Emery Sheets', 'Dry Rolls', 'Flat Wood Bits', 'Bi-Metal Hole Saws', 'Files']],
    ['metal', 'Metal cutting & grinding', 'spanner', ['Angle Grinders', 'Bolt Cutters', 'Cut-off Machines', 'Cutting Wheels', 'Grinding Wheels', 'Flap Discs', 'Sanding Discs', 'Abrasive Pads', 'Polishing Wheels', 'Cup Wheels', 'Wire Brushes', 'Hacksaw Frames', 'Impact Wrenches', 'Drill Bits', 'Self Drilling Screws', 'Bi-Metal Hole Saws', 'Files', 'Polishing Pads', 'Hacksaw Blades', 'Tin Snips', 'Rivet Guns', 'Backing Pads']],
    ['painting', 'Painting & finishing', 'roller', ['Emulsion Paints', 'Enamel Paints', 'Distemper', 'Primers', 'Spray Paints', 'Paint Rollers', 'Roller Covers', 'Roller Maskers', 'Paint Trays', 'Extension Sticks', 'Paint Brushes', 'Letter & Artist Brushes', 'Sadha Brushes (UP Make)', 'Putty & Putty Mixtures', 'Putty Blades', 'Scoring Blades & Cutters', 'Putty Mixer Machines', 'Drywall Sanders', 'Masking Tapes', 'Emery Sheets', 'Gold Paints', 'Water Gold Paints', 'Silver Paints', 'Copper Paints', 'Heat Guns', 'Fibre Mesh', 'Floor Protection Films']],
    ['plumbing', 'Plumbing & sealing', 'pipe', ['Pipe Wrenches', 'Pipe Cutters', 'Water Pump Pliers', 'PVC Paste', 'CPVC Paste', 'Teflon Tape', 'Silicone Paste', 'Paintable Sealants', 'PU Foam', 'Silicone Guns', 'Flashing Tapes', 'Drain Cleaners', 'Sink Cleaners', 'Hacksaw Blades', 'Instant Adhesives']],
    ['electrical', 'Electrical work', 'screwdriver', ['Insulation Tapes', 'Testers', 'Screwdrivers', 'Cutting Pliers', 'Circlip Pliers', 'Nose Pliers', 'Wire Cutters', 'Drilling Machines', 'Battery Machines', 'Masonry Bits', 'Electrical Springs', 'Hacksaw Blades']],
    ['fixing', 'Fixing & fastening', 'bolt', ['Screw & Nut Bits', 'Drywall Screws', 'Self Drilling Screws', 'Steel Nails', 'Spanners', 'Adjustable Wrenches', 'T Spanners', 'Sockets & Ratchets', 'Allen Key Sets', 'Screwdrivers', 'Hammers', 'Battery Machines', 'Aligarh Locks', 'Padlocks', 'Rim Locks', 'Grease Guns', 'Rivet Guns', 'Barrel Pumps', 'Instant Adhesives', 'Wall Plugs', 'Double Side Tapes']],
    ['measuring', 'Measuring & marking', 'nut', ['Measuring Tapes', 'Measuring Instruments', 'Spirit Levels', 'Try Squares', 'Plumb Bobs']],
    ['outdoor', 'Garden & outdoor', 'sprout', ['Brush Cutters', 'Chainsaws', 'Blowers', 'PVC Coated Mesh', 'Flower Cutters & Pruners', 'Garden Tools']],
    ['safety', 'Safety & welding', 'helmet', ['Safety Helmets', 'Safety Shoes', 'Gum Boots', 'Welding Goggles', 'Welding Shields', 'Shield Glass', 'Gloves']],
    ['cleaning', 'Cleaning & packing', 'box', ['Tiles Cleaners', 'Sink Cleaners', 'Drain Cleaners', 'Packing Tapes', 'Blowers', 'Air Blow Guns', 'Gloves', 'Toilet Cleaners', 'Glass Cleaners', 'Septic Tank Cleaners', 'Car Washers', 'Double Side Tapes']],
  ];
  // every product type with its category, e.g. [{ cat, sub }]
  function allTypes() { return cats().flatMap(k => k.subcategories.map(sub => ({ cat: k, sub }))); }
  const typeHref = ({ cat, sub }) => `#/products?cat=${cat.id}&sub=${encodeURIComponent(sub)}`;
  function jobTypes(job) { const names = new Set(job[3].map(x => x.toLowerCase())); return allTypes().filter(t => names.has(t.sub.toLowerCase())); }
  const liveJobs = () => JOBS.filter(j => jobTypes(j).length);
  function jobGrid() {
    const jobs = liveJobs();
    if (!jobs.length) return null;
    return h('div', { class: 'job-grid' }, jobs.map((j, i) => h('a', { class: 'job-card reveal', style: `--i:${i}`, href: '#/products?job=' + j[0] },
      h('span', { class: 'job-ico', innerHTML: (ART[j[2]] || ART.box)() }),
      h('span', { class: 'job-txt' }, h('strong', {}, j[1]), h('small', {}, jobTypes(j).slice(0, 3).map(t => t.sub).join(' · ') + (jobTypes(j).length > 3 ? ' …' : ''))),
      icon('arrow'))));
  }
  // A–Z index of every product type (customers usually ask by product name)
  function typeIndex() {
    const types = allTypes().slice().sort((a, b) => a.sub.localeCompare(b.sub));
    const groups = {};
    types.forEach(t => { const L = t.sub[0].toUpperCase(); (groups[L] = groups[L] || []).push(t); });
    const letters = Object.keys(groups);
    return h('div', { class: 'az' },
      h('div', { class: 'az-letters', role: 'navigation', 'aria-label': 'Jump to letter' }, letters.map(L => h('a', { href: '#az-' + L, onclick: e => { e.preventDefault(); const el = $('az-' + L); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 110, behavior: reduceMotion() ? 'auto' : 'smooth' }); } }, L))),
      h('div', { class: 'az-groups' }, letters.map(L => h('div', { class: 'az-group', id: 'az-' + L },
        h('span', { class: 'az-L' }, L),
        h('ul', {}, groups[L].map(t => {
          const n = products().filter(p => p.category === t.cat.id && p.subcategory === t.sub).length;
          return h('li', {}, h('a', { href: typeHref(t) }, t.sub, h('small', {}, t.cat.name + (n ? ` · ${n}` : ''))));
        }))))));
  }
  // brands available for a category / product type, as filter buttons (alphabetical, never ranked)
  function brandChips(cat, sub, active, params) {
    const fromProducts = products().filter(p => p.category === cat.id && (!sub || p.subcategory === sub)).map(p => p.brand).filter(Boolean);
    const seoBrands = sub ? ((c.seo.pages[`sub:${cat.id}/${slug(sub)}`] || {}).brands || []) : [];
    const fromBrands = c.tabs.companies.items.filter(b => b.name && (b.categories || []).includes(cat.id)).map(b => b.name);
    const names = [...new Set([...fromProducts, ...seoBrands, ...(sub ? [] : fromBrands)].map(x => x.trim()).filter(Boolean))].sort(byBrandRank);
    if (!names.length) return null;
    const link = b => { const q = new URLSearchParams(params); if (b) q.set('brand', b); else q.delete('brand'); return '#/products?' + q.toString(); };
    const logo = n => (c.tabs.companies.items.find(b => b.name.toLowerCase() === n.toLowerCase()) || {}).logo;
    return h('div', { class: 'brand-chips', role: 'group', 'aria-label': 'Filter by brand' },
      h('span', { class: 'bc-label' }, 'Brands available'),
      h('a', { class: 'bc' + (active ? '' : ' active'), href: link('') }, 'All brands'),
      names.map(n => h('a', { class: 'bc' + (active && active.toLowerCase() === n.toLowerCase() ? ' active' : ''), href: link(n), title: n },
        logo(n) ? h('img', { src: logo(n), alt: n, loading: 'lazy' }) : n)));
  }

  // Premium tags: a hanging velvet price tag (offers) and a gold award seal (best sellers)
  let tagN = 0;
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function offerTag(text) {
    const n = ++tagN;
    const big = text ? esc(text.toUpperCase()) : 'OFFER';
    const el = h('span', { class: 'mc-tag offer-tag', role: 'img', 'aria-label': text ? 'Offer: ' + text : 'Special offer' });
    el.innerHTML = `<svg viewBox="0 0 96 150" aria-hidden="true"><defs>
      <linearGradient id="tv${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C8243A"/><stop offset=".55" stop-color="#8E1230"/><stop offset="1" stop-color="#5A0C24"/></linearGradient>
      <linearGradient id="tg${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".3" stop-color="#F2C75C"/><stop offset=".6" stop-color="#B8862B"/><stop offset="1" stop-color="#F9E29A"/></linearGradient>
      <linearGradient id="ts${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="tc${n}"><path d="M48 22 L86 44 V138 a8 8 0 0 1-8 8 H18 a8 8 0 0 1-8-8 V44 Z"/></clipPath></defs>
      <path d="M48 2 C40 10 42 22 48 30" fill="none" stroke="url(#tg${n})" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M48 22 L86 44 V138 a8 8 0 0 1-8 8 H18 a8 8 0 0 1-8-8 V44 Z" fill="url(#tv${n})"/>
      <g clip-path="url(#tc${n})"><rect class="tag-shine" x="-60" y="0" width="40" height="150" fill="url(#ts${n})" transform="skewX(-20)"/></g>
      <path d="M48 28 L81 47 V136 a5 5 0 0 1-5 5 H20 a5 5 0 0 1-5-5 V47 Z" fill="none" stroke="url(#tg${n})" stroke-width="1.4" stroke-dasharray="3 2.5"/>
      <circle cx="48" cy="44" r="6" fill="#FBF8F3" stroke="url(#tg${n})" stroke-width="2"/>
      <text x="48" y="74" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="10" font-weight="800" letter-spacing="2.5" fill="url(#tg${n})">SPECIAL</text>
      <text x="48" y="${big.length > 6 ? 104 : 106}" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${big.length >= 7 ? 13.5 : big.length === 6 ? 15.5 : big.length === 5 ? 18 : 22}" font-weight="800" fill="url(#tg${n})">${big}</text>
      <path d="M26 118 h44" stroke="url(#tg${n})" stroke-width="1.2"/>
      <text x="48" y="132" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="7.5" font-weight="800" letter-spacing="1.8" fill="#F9E29A">LIMITED</text></svg>`;
    return el;
  }
  function bestSeal() {
    const n = ++tagN;
    const pts = [];
    for (let i = 0; i < 48; i++) { const r = i % 2 ? 44 : 49, a = (i / 48) * Math.PI * 2; pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); }
    const star = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + (i / 10) * Math.PI * 2; star.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); }
    const el = h('span', { class: 'mc-tag best-seal', role: 'img', 'aria-label': 'Best seller' });
    el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
      <linearGradient id="sg${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".28" stop-color="#F2C75C"/><stop offset=".55" stop-color="#B8862B"/><stop offset=".8" stop-color="#F6D77E"/><stop offset="1" stop-color="#C9962F"/></linearGradient>
      <radialGradient id="sp${n}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#6B2D5F"/><stop offset="1" stop-color="#2A1430"/></radialGradient>
      <path id="sc${n}" d="M50 50 m-27 0 a27 27 0 1 1 54 0 a27 27 0 1 1 -54 0"/>
      <linearGradient id="ss${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="sk${n}"><polygon points="${pts.join(' ')}"/></clipPath></defs>
      <polygon points="${pts.join(' ')}" fill="url(#sg${n})"/>
      <circle cx="50" cy="50" r="38" fill="url(#sp${n})" stroke="url(#sg${n})" stroke-width="2"/>
      <circle cx="50" cy="50" r="34" fill="none" stroke="url(#sg${n})" stroke-width=".8" stroke-dasharray="1.5 2"/>
      <text font-family="Manrope, system-ui, sans-serif" font-size="7.6" font-weight="800" fill="url(#sg${n})"><textPath href="#sc${n}" startOffset="0" textLength="166" lengthAdjust="spacing">BEST SELLER ★ BEST SELLER ★ </textPath></text>
      <polygon points="${star.join(' ')}" fill="url(#sg${n})"/>
      <g clip-path="url(#sk${n})"><rect class="seal-shine" x="-70" y="0" width="34" height="100" fill="url(#ss${n})" transform="skewX(-20)"/></g></svg>`;
    return el;
  }

  // Swipeable side-by-side "match card" carousel for Offers and Best Sellers
  function carousel(kind, heading, intro, list, href) {
    if (!list.length) return null;
    const track = h('div', { class: 'mc-track', tabIndex: 0, role: 'list', 'aria-label': heading });
    list.forEach(p => {
      const cat = catById(p.category);
      const img = p.image || cat?.image;
      const link = '#/products/' + encodeURIComponent(p.id);
      track.append(h('article', { class: 'mc-card', role: 'listitem' },
        kind === 'offer' ? offerTag(p.offer && p.offer.length <= 10 ? p.offer : '') : bestSeal(),
        shareBtn(p, 'on-photo left'),
        h('a', { class: 'mc-photo', href: link, 'aria-label': p.name },
          img ? h('img', { src: img, alt: p.name + (p.brand ? ' – ' + p.brand : ''), loading: 'lazy' }) : icon('box', 'icon'),
          h('span', { class: 'mc-shade' }),
          h('span', { class: 'mc-info' },
            p.brand && h('span', { class: 'mc-brand' }, p.brand),
            h('strong', {}, p.name),
            (p.model || p.subcategory) && h('span', { class: 'mc-meta' }, [p.model && 'Model ' + p.model, p.subcategory].filter(Boolean).join(' · ')))),
        kind === 'offer' && p.offer && p.offer.length > 18 && h('p', { class: 'mc-offer' }, icon('tag'), p.offer),
        tabOn('enquire') && h('div', { class: 'mc-actions' },
          h('button', { type: 'button', class: 'btn gold sm', onclick: () => addAndToast(productCartItem(p), 1, true) }, 'Enquire for Price'),
          h('button', { type: 'button', class: 'mc-add', 'aria-label': 'Add ' + p.name + ' to enquiry cart', onclick: () => addAndToast(productCartItem(p), 1) }, icon('plus')))));
    });
    const step = dir => track.scrollBy({ left: dir * (track.querySelector('.mc-card')?.offsetWidth + 18 || 300), behavior: reduceMotion() ? 'auto' : 'smooth' });
    const prev = h('button', { type: 'button', class: 'mc-nav prev', 'aria-label': 'Previous', onclick: () => step(-1) }, '‹');
    const next = h('button', { type: 'button', class: 'mc-nav next', 'aria-label': 'Next', onclick: () => step(1) }, '›');
    const sync = () => {
      const scrollable = track.scrollWidth > track.clientWidth + 8;
      prev.hidden = next.hidden = !scrollable;
      track.classList.toggle('fits', !scrollable);
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
    };
    window.addEventListener('resize', sync, { passive: true });
    track.addEventListener('scroll', sync, { passive: true });
    setTimeout(sync, 50);
    // drag to scroll with the mouse
    let dragX = null, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; dragX = e.clientX; startLeft = track.scrollLeft; moved = false; track.classList.add('dragging'); });
    window.addEventListener('pointermove', e => { if (dragX === null) return; const dx = e.clientX - dragX; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = startLeft - dx; });
    window.addEventListener('pointerup', () => { if (dragX === null) return; dragX = null; track.classList.remove('dragging'); });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    // glide along by itself, pausing on hover, touch or focus
    let hold = false, timer;
    const auto = () => {
      clearInterval(timer);
      if (reduceMotion()) return;
      timer = setInterval(() => {
        if (hold || !document.body.contains(track) || document.hidden || track.scrollWidth <= track.clientWidth + 8) return;
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) track.scrollTo({ left: 0, behavior: 'smooth' }); else step(1);
      }, 3800);
    };
    ['pointerenter', 'focusin', 'touchstart'].forEach(ev => track.addEventListener(ev, () => { hold = true; }, { passive: true }));
    ['pointerleave', 'focusout'].forEach(ev => track.addEventListener(ev, () => { hold = false; }));
    track.addEventListener('touchend', () => setTimeout(() => { hold = false; }, 4000), { passive: true });
    auto();
    return h('section', { class: 'ab-section mc-section ' + kind }, h('div', { class: 'ab-wrap' },
      h('div', { class: 'sec-head' },
        h('div', {}, h('p', { class: 'mc-kicker' }, icon(kind === 'offer' ? 'tag' : 'star'), kind === 'offer' ? 'Limited period' : 'Customer favourites'), h('h2', {}, heading), intro && h('p', { class: 'sec-intro' }, intro)),
        h('div', { class: 'mc-head-actions' }, prev, next, viewAll(href))),
      h('div', { class: 'mc-viewport' }, track)));
  }

  function productRail(eyebrow, heading, list, href) {
    return list.length ? h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
      sectionHead(eyebrow, heading, '', href && viewAll(href)),
      h('div', { class: 'prod-grid' }, list.map(productCard)))) : null;
  }

  // ---------- Brand downloads (catalogues / price lists / brochures) ----------
  const DOC_LABEL = { catalogue: 'Catalogue', pricelist: 'Price list', brochure: 'Brochure', other: 'Document' };
  const docHref = d => d.file || safeLink(d.link) || '';
  function docRow(d, brand) {
    const href = docHref(d);
    if (!href) return null;
    const ext = ((href.split('?')[0].match(/\.([a-z0-9]{2,4})$/i) || [])[1] || (d.file ? '' : 'link')).toLowerCase();
    const size = d.size > 1048576 ? (d.size / 1048576).toFixed(1) + ' MB' : d.size ? Math.max(1, Math.round(d.size / 1024)) + ' KB' : '';
    const local = !!d.file;
    // plain ASCII file name (Chrome ignores names with some characters such as an en dash)
    const title = d.title || DOC_LABEL[d.kind] || 'Document';
    const base = (title.toLowerCase().includes(brand.toLowerCase()) ? title : `${brand} - ${title}`)
      .normalize('NFKD').replace(/[–—]/g, '-').replace(/[^\w .()&+-]+/g, '').replace(/\s+/g, ' ').trim();
    const name = base + (ext && ext !== 'link' ? '.' + ext : '');
    return h('li', { class: 'doc-row kind-' + (d.kind || 'other') },
      h('span', { class: 'doc-ico', 'aria-hidden': 'true' }, h('span', {}, ext === 'link' ? 'LINK' : (ext || 'FILE').toUpperCase())),
      h('span', { class: 'doc-txt' },
        h('strong', {}, d.title || DOC_LABEL[d.kind] || 'Document'),
        h('small', {}, [DOC_LABEL[d.kind] || 'Document', d.date, size].filter(Boolean).join(' · '))),
      h('a', { class: 'doc-dl', href, ...(local ? { download: name } : { target: '_blank', rel: 'noopener' }), 'aria-label': `Download ${d.title || DOC_LABEL[d.kind]} (${brand})` },
        icon(local ? 'download' : 'arrow'), h('span', {}, local ? 'Download' : 'Open')));
  }
  function brandDocs(b, opts = {}) {
    const docs = (b.docs || []).filter(docHref);
    if (!docs.length) return null;
    return h('div', { class: 'brand-docs' + (opts.panel ? ' panel' : '') },
      h(opts.panel ? 'h2' : 'p', { class: 'docs-head' }, icon('download'), opts.panel ? `${b.name} catalogues & price lists` : 'Catalogues & price lists'),
      h('ul', { class: 'doc-list' }, docs.map(d => docRow(d, b.name))));
  }

  function brandCard(b, compact) {
    const bCats = b.categories.map(catById).filter(Boolean);
    const count = products().filter(p => p.brand && p.brand.toLowerCase() === b.name.toLowerCase()).length;
    const link = linkAttrs(b.link, b.newTab);
    return h('article', { class: 'brand-card reveal' + (isMain(b.name) ? ' is-main' : '') },
      isMain(b.name) && bestTag('corner'),
      b.logo ? h('div', { class: 'brand-logo' }, h('img', { src: b.logo, alt: b.name + ' logo', loading: 'lazy' }))
        : h('div', { class: 'brand-logo no-logo', 'aria-hidden': 'true' }, h('span', { class: 'mono' }, b.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || b.name.slice(0, 2).toUpperCase())),
      h('div', { class: 'brand-body' },
        h('h3', {}, b.name),
        !compact && b.description && h('p', {}, b.description),
        bCats.length && h('ul', { class: 'chip-row' }, bCats.map(x => h('li', {}, h('a', { class: 'chip', href: '#/products?cat=' + x.id }, x.name)))),
        !compact && count > 0 && h('p', { class: 'muted' }, `${count} product${count > 1 ? 's' : ''} listed`),
        !compact && brandDocs(b),
        h('div', { class: 'brand-actions' },
          h('a', { class: 'btn sm', href: '#/products?brand=' + encodeURIComponent(b.name) }, 'Explore Products'),
          !compact && h('a', { class: 'btn outline sm', href: '#/contact?form=1&type=3&products=' + encodeURIComponent(b.name + ' products') }, 'Enquire'),
          !compact && link && h('a', { class: 'text-link', ...link }, 'Brand website'))));
  }

  function mapSection(eyebrow, heading, body, cream = true) {
    return h('section', { class: 'ab-section' + (cream ? ' ab-cream' : '') }, h('div', { class: 'ab-wrap ab-two ct-coverage' },
      h('div', { class: 'ab-text reveal' },
        h('p', { class: 'ab-eyebrow' }, eyebrow),
        h('h2', {}, heading),
        paragraphs(body).map(p => h('p', {}, p)),
        h('ul', { class: 'ct-legend' },
          h('li', {}, h('span', { class: 'dot gold' }), 'Our warehouse – Avinashi'),
          h('li', {}, h('span', { class: 'dot plum' }), 'Goods transport arranged across Tamil Nadu'))),
      h('figure', { class: 'ct-map reveal' }, tnMap(), h('figcaption', { class: 'sr-only' }, 'Map of Tamil Nadu with our warehouse in Avinashi highlighted'))));
  }

  function promoBlock(p, tag = 'New distributors') {
    const chips = String(p.highlight || '').split('|').map(x => x.trim()).filter(Boolean);
    const chipIcons = ['box', 'sprout', 'handshake', 'star'];
    return h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' }, h('div', { class: 'ct-promo reveal' },
      h('div', { class: 'ct-promo-text' },
        h('span', { class: 'ab-tag static' }, tag),
        h('h2', {}, p.heading),
        paragraphs(p.body).map(x => h('p', {}, x)),
        chips.length && h('ul', { class: 'ct-chips' }, chips.map((x, i) => h('li', {}, icon(chipIcons[i % 4]), x))),
        btn(p.buttonText, p.buttonLink, 'gold lg')),
      p.image && h('div', { class: 'ct-promo-art' }, h('img', { src: p.image, alt: '', loading: 'lazy' })))));
  }

  function ctaBand(heading, body, buttons) {
    return h('section', { class: 'ab-philosophy home-cta' }, h('div', { class: 'ab-wrap ab-narrow center' },
      h('h2', { class: 'reveal' }, heading),
      paragraphs(body).map(p => h('p', { class: 'reveal' }, p)),
      h('div', { class: 'btn-row reveal' }, buttons)));
  }

  function quickContact(cls) {
    const ct = c.tabs.contact;
    const wa = waNumber();
    return [
      ct.phone && h('a', { class: 'btn ' + (cls || 'gold') + ' lg', href: telHref(ct.phone) }, icon('phone'), 'Call Now'),
      wa && h('a', { class: 'btn wa lg', href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(`Hello ${c.siteName}, I would like to enquire about your products.`), target: '_blank', rel: 'noopener' }, icon('chat'), 'WhatsApp Us'),
    ];
  }

  function faqBlock(heading, items) {
    const list = items.filter(x => x.q && x.a);
    if (!list.length) return null;
    setSchema('faq', {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: list.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    });
    return h('section', { class: 'ab-section', id: 'faq' }, h('div', { class: 'ab-wrap faq-wrap' },
      sectionHead('Questions & answers', heading),
      h('div', { class: 'faq-list' }, list.map((x, i) => h('details', { class: 'faq reveal', open: i === 0 },
        h('summary', {}, h('span', {}, x.q), icon('plus', 'icon faq-ico')),
        h('div', { class: 'faq-a' }, paragraphs(x.a).map(p => h('p', {}, p))))))));
  }

  function hero(t, { kicker, sub, desc, image, buttons, extra }) {
    const parts = String(sub || '').split('|').map(x => x.trim()).filter(Boolean);
    return h('section', { class: 'ab-hero', style: bgStyle(image) },
      h('div', { class: 'ab-wrap ab-hero-inner' },
        kicker && h('p', { class: 'ct-kicker reveal' }, icon('pin'), kicker),
        h('h1', { class: 'reveal' }, t),
        parts.length > 1
          ? h('ul', { class: 'hero-points reveal' }, parts.map(x => h('li', {}, x)))
          : sub && h('p', { class: 'ct-sub reveal' }, sub),
        desc && h('p', { class: 'ab-lead reveal' }, desc),
        buttons && h('div', { class: 'btn-row reveal' }, buttons),
        extra));
  }

  function page(t, crumbs, ...body) {
    const img = pageMeta?.image || t.headerImage;
    return h('div', { class: 'brand-page' },
      h('header', { class: 'page-head' + (img ? ' has-img' : ''), style: bgStyle(img) }, h('div', { class: 'page-head-inner' },
        h('nav', { class: 'crumb', 'aria-label': 'Breadcrumb' },
          [[c.tabs[enabledTabs()[0]]?.label || 'Home', '#/'], ...(crumbs || [[t.label]])].map(([label, href], i, a) => [
            href && i < a.length - 1 ? h('a', { href }, label) : h('span', {}, label),
            i < a.length - 1 && h('span', { 'aria-hidden': 'true', class: 'sep' }, ' / ')])),
        h('h1', {}, pageMeta?.h1 || t.title || t.label),
        pre(pageMeta?.intro || t.intro, 'lead'))),
      h('div', { class: 'page' }, body));
  }

  // ---------- Pages ----------
  const pages = {
    // CATALOGUE – view-only, brand by brand
    catalogue(t) {
      const all = products();
      const names = [...new Set(all.map(p => p.brand || ''))].sort((a, b) => (!a) - (!b) || byBrandRank(a, b));
      const groups = names.map(n => ({ name: n || 'Other products', b: c.tabs.companies.items.find(x => x.name === n), list: all.filter(p => (p.brand || '') === n) })).filter(g => g.list.length);
      const id = g => 'cg-' + slug(g.name);
      const sizes = p => { const v = String(p.variants || '').split(/\n|,/).map(x => x.trim()).filter(Boolean);
        if (v.length) return v.length > 8 ? v.slice(0, 8).join(', ') + ` +${v.length - 8} more` : v.join(', ');
        const sp = (p.specs || []).find(x => x && x.value && /size|range|diameter|length|width|pack|weight/i.test(x.label || '')); return sp ? sp.value : ''; };
      // brand already shown in the section heading – drop it from each item name
      const short = (name, brand) => { if (!brand) return name; const words = [brand, brand.split(/\s+/)[0]].filter((x, i, l) => x && l.indexOf(x) === i);
        let out = String(name); for (const w of words) { const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const next = out.replace(new RegExp('^\\s*' + esc + '(?=[\\s\\-–:·(]|$)\\s*[-–:·]?\\s*', 'i'), ''); if (next !== out) { out = next; break; } }
        out = out.trim(); return out ? out.charAt(0).toUpperCase() + out.slice(1) : name; };
      const lazy = src => h('img', { 'data-src': src, alt: '', width: 300, height: 300, draggable: 'false', decoding: 'async' });
      const nav = h('nav', { class: 'cg-jump', 'aria-label': 'Jump to brand', style: `--cols:${Math.ceil(groups.length / 3)}` }, groups.map(g => h('a', { href: '#' + id(g), onclick: e => { e.preventDefault(); scrollToId(id(g)); } }, g.name)));
      const body = h('div', { class: 'cg-book', oncontextmenu: e => e.preventDefault(), ondragstart: e => e.preventDefault() },
        groups.map(g => h('section', { class: 'cg-brand', id: id(g) },
          h('header', { class: 'cg-head' },
            g.b?.logo ? h('span', { class: 'cg-logo' }, h('img', { src: g.b.logo, alt: g.name + ' logo', draggable: 'false', loading: 'lazy' })) : null,
            h('h2', {}, g.name), isMain(g.name) && bestTag('inline'), h('span', { class: 'cg-count' }, g.list.length + ' product' + (g.list.length > 1 ? 's' : ''))),
          h('div', { class: 'cg-grid' }, g.list.map(p => h('a', { class: 'cg-item', href: '#/products/' + encodeURIComponent(p.id) },
            h('span', { class: 'cg-img' }, p.image ? lazy(p.image) : icon('box')),
            h('span', { class: 'cg-txt' },
              h('strong', {}, short(p.name, g.name)),
              p.subcategory && h('small', { class: 'cg-type' }, p.subcategory),
              t.showDescription && p.description && h('span', { class: 'cg-desc' }, short(p.description, g.name)),
              t.showSizes && sizes(p) && h('span', { class: 'cg-sizes' }, sizes(p)))))))));
      // highlight the brand(s) currently on screen in the jump bar
      requestAnimationFrame(() => {
        if (!('IntersectionObserver' in window)) return;
        const chip = Object.fromEntries([...nav.children].map(a => [a.getAttribute('href').slice(1), a]));
        const seen = new Set();
        const spy = new IntersectionObserver(es => {
          es.forEach(e => { if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id); });
          Object.entries(chip).forEach(([k, a]) => a.classList.toggle('on', seen.has(k)));
        }, { rootMargin: '-180px 0px -35% 0px' });
        body.querySelectorAll('.cg-brand').forEach(sec => spy.observe(sec));
      });
      // load images well ahead of the viewport so fast scrolling never shows blanks
      requestAnimationFrame(() => {
        const imgs = body.querySelectorAll('img[data-src]');
        const load = img => { img.src = img.dataset.src; img.removeAttribute('data-src'); };
        if (!('IntersectionObserver' in window)) return imgs.forEach(load);
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } }), { rootMargin: '2000px 0px' });
        imgs.forEach(i => io.observe(i));
      });
      // WhatsApp order box – opens beside the list (bottom sheet on phones) so products stay visible
      const wa = waNumber();
      let orderUi = null;
      if (wa) {
        const KEY = 'svtCatalogueOrder';
        let saved = ''; try { saved = localStorage.getItem(KEY) || ''; } catch (e) {}
        const ta = h('textarea', { class: 'co-text', rows: 8, placeholder: 'Type your order here…\nExample:\nFreemans Pipe Wrench 12" – 10 nos\nBosch Angle Grinder 4" – 2 nos', 'aria-label': 'Your order' });
        ta.value = saved;
        const store = () => { try { localStorage.setItem(KEY, ta.value); } catch (e) {} };
        ta.addEventListener('input', store);
        let who = {}; try { who = JSON.parse(localStorage.getItem(KEY + 'Who') || '{}'); } catch (e) {}
        const name = h('input', { class: 'co-name', placeholder: 'Your shop name *', 'aria-label': 'Your shop name', autocomplete: 'organization', value: who.shop || '' });
        const place = h('input', { class: 'co-name', placeholder: 'Town / area / address *', 'aria-label': 'Your location', autocomplete: 'address-level2', value: who.place || '' });
        const keepWho = () => { try { localStorage.setItem(KEY + 'Who', JSON.stringify({ shop: name.value, place: place.value })); } catch (e) {} };
        [name, place].forEach(i => i.addEventListener('input', () => { keepWho(); i.classList.remove('co-bad'); }));
        ta.addEventListener('input', () => ta.classList.remove('co-bad'));
        name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); place.focus(); } });
        place.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ta.focus(); } });
        const lbl = (txt, el) => h('label', { class: 'co-lbl' }, h('span', {}, txt), el);
        const panel = h('aside', { class: 'co-panel', 'aria-label': 'Order on WhatsApp', hidden: true },
          h('div', { class: 'co-head' }, icon('chat'), h('strong', {}, 'Order on WhatsApp'),
            h('button', { type: 'button', class: 'co-close', 'aria-label': 'Close order box', onclick: () => toggle(false) }, icon('x'))),
          h('p', { class: 'co-hint' }, 'Type your shop name, location and order. Tap any product on the left to add it. Enter starts a new line, ↑ ↓ scroll the catalogue – nothing is sent until you press Send.'),
          h('div', { class: 'co-row' }, lbl('Shop name', name), lbl('Location', place)), h('label', { class: 'co-lbl co-grow' }, h('span', {}, 'Your order'), ta),
          h('div', { class: 'co-actions' },
            h('button', { type: 'button', class: 'btn outline sm', onclick: () => { ta.value = ''; store(); ta.focus(); } }, 'Clear'),
            h('button', { type: 'button', class: 'btn wa co-send', onclick: () => {
              const miss = [[name, name.value.trim()], [place, place.value.trim()], [ta, ta.value.trim()]].filter(([, v]) => !v).map(([el]) => el);
              miss.forEach(el => el.classList.add('co-bad'));
              if (miss.length) { miss[0].focus(); toast('Please fill shop name, location and your order'); return; }
              const msg = `*New order – ${c.siteName}*\n\n*Shop:* ${name.value.trim()}\n*Location:* ${place.value.trim()}\n\n*Order:*\n${ta.value.trim()}`;
              window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
              track('whatsapp', 'catalogue-order');
            } }, icon('chat'), 'Send on WhatsApp')));
        const fab = h('button', { type: 'button', class: 'co-fab', 'aria-expanded': 'false', onclick: () => toggle(true) }, icon('chat'), h('span', {}, 'Type your order'));
        const toggle = open => {
          panel.hidden = !open; fab.hidden = open; fab.setAttribute('aria-expanded', String(open));
          document.body.classList.toggle('co-open', open);
          if (open) setTimeout(() => (name.value ? (place.value ? ta : place) : name).focus({ preventScroll: true }), 50);
        };
        // while the box is open, tapping a product adds it to the order instead of opening it
        body.addEventListener('click', e => {
          const a = e.target.closest('.cg-item'); if (!a || panel.hidden) return;
          e.preventDefault();
          const p = all.find(x => '#/products/' + encodeURIComponent(x.id) === a.getAttribute('href'));
          if (!p) return;
          const line = `${p.name} – qty: `;
          ta.value = (ta.value && !ta.value.endsWith('\n') ? ta.value + '\n' : ta.value) + line;
          store(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollTop = ta.scrollHeight;
          a.classList.add('co-added'); setTimeout(() => a.classList.remove('co-added'), 700);
        });
        // typing anywhere on the catalogue goes straight into the order box
        const typeAnywhere = e => {
          if (panel.hidden || !panel.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
          const t = e.target; if (t.closest && t.closest('input, textarea, select, [contenteditable], #waChat, dialog')) return;
          if (e.key.length !== 1 && e.key !== 'Enter' && e.key !== 'Backspace') return;
          const box = !name.value.trim() ? name : !place.value.trim() ? place : ta;
          box.focus({ preventScroll: true });
          if (box === ta) { const end = ta.value.length; ta.setSelectionRange(end, end); }
        };
        document.addEventListener('keydown', typeAnywhere, true);
        // tidy up when leaving the page
        const off = () => { if (!location.hash.startsWith('#/catalogue')) { document.body.classList.remove('co-open'); panel.remove(); fab.remove(); window.removeEventListener('hashchange', off); document.removeEventListener('keydown', typeAnywhere, true); } };
        window.addEventListener('hashchange', off);
        orderUi = [fab, panel];
        requestAnimationFrame(() => { document.querySelectorAll('.co-fab, .co-panel').forEach(x => x.remove()); document.body.classList.remove('co-open'); document.body.append(fab, panel);
          // desktop: open the order box straight away, beside the catalogue
          if (window.matchMedia('(min-width: 1100px)').matches) { panel.hidden = false; fab.hidden = true; document.body.classList.add('co-open'); } });
      }
      return page(t, null, t.intro && null, h('p', { class: 'cg-meta' }, `${all.length} products · ${groups.length} brands`), nav, body);
    },
    // HOME
    home(t) {
      const out = [];
      const pics = (t.heroImages || []).filter(x => x.image).slice(0, 3);
      out.push(h('section', { class: 'home-intro' }, h('div', { class: 'ab-wrap hero-grid' + (pics.length ? '' : ' no-media') },
        h('div', { class: 'hero-copy' },
          t.eyebrow && h('p', { class: 'hero-pill reveal' }, h('span', { class: 'dot', 'aria-hidden': 'true' }), t.eyebrow, c.tabs.contact.established && h('span', { class: 'since' }, 'Since ' + c.tabs.contact.established)),
          h('h1', { class: 'split-words', 'aria-label': t.title || c.siteName },
            String(t.title || c.siteName).split(/\s+/).map((w, i) => [h('span', { class: 'w', 'aria-hidden': 'true', style: `--wi:${i}` }, h('span', {}, w)), ' '])),
          t.subtitle && h('p', { class: 'home-lead reveal' }, t.subtitle),
          t.description && h('p', { class: 'home-sub reveal' }, t.description),
          h('div', { class: 'btn-row reveal' }, btn(t.buttonText, t.buttonLink, 'gold lg'), btn(t.button2Text, t.button2Link, 'outline lg'))),
        pics.length > 0 && h('div', { class: 'hero-media', 'aria-hidden': 'true' },
          pics.map((x, i) => h('figure', { class: 'hm hm' + (i + 1) }, h('img', { src: x.image, alt: '', loading: i ? 'lazy' : 'eager', decoding: 'async' }))))),
        h('div', { class: 'ab-wrap' }, tape(t.highlights))));
      // Main brands, in the owner's chosen order – the fastest way into the products
      if (t.focus.show && tabOn('products')) {
        const fb = focusList().map(n => c.tabs.companies.items.find(b => b.name.toLowerCase() === n.toLowerCase()) || { name: n, logo: '' })
          .map(b => ({ b, list: products().filter(p => (p.brand || '').toLowerCase() === b.name.toLowerCase()) })).filter(x => x.list.length);
        if (fb.length) out.push(h('section', { class: 'ab-section focus-brands' }, h('div', { class: 'ab-wrap' },
          sectionHead('Main brands', t.focus.heading, t.focus.intro, viewAll('#/companies', 'All brands')),
          h('div', { class: 'fb-grid' }, fb.map(({ b, list }) => {
            const href = '#/products?brand=' + encodeURIComponent(b.name);
            const thumbs = list.filter(p => p.image).slice(0, 3);
            return h('a', { class: 'fb-card reveal', href },
              bestTag('corner'),
              h('span', { class: 'fb-logo' }, b.logo ? h('img', { src: b.logo, alt: b.name + ' logo', loading: 'lazy' }) : h('strong', {}, b.name)),
              h('span', { class: 'fb-thumbs', 'aria-hidden': 'true' }, thumbs.map(p => h('img', { src: p.image, alt: '', loading: 'lazy' }))),
              h('span', { class: 'fb-foot' }, h('strong', {}, b.name), h('small', {}, list.length + ' product' + (list.length > 1 ? 's' : '')), icon('arrow')));
          })))));
      }

      // Facts band – real numbers taken from the catalogue (never invented statistics)
      if (t.stats.show) {
        const nTypes = cats().reduce((n, x) => n + x.subcategories.length, 0);
        const nBrands = c.tabs.companies.items.filter(b => b.name).length;
        const hide = t.stats.hideCounts || [];
        const facts = [
          ...t.stats.custom.map(x => [parseInt(x.value, 10) || 0, x.label, x.suffix || '']),
          !hide.includes('categories') && [cats().length, t.stats.categoriesLabel],
          !hide.includes('types') && [nTypes, t.stats.typesLabel],
          !hide.includes('brands') && nBrands && [nBrands, t.stats.brandsLabel],
          !hide.includes('products') && products().length && [products().length, t.stats.productsLabel],
        ].filter(Boolean).filter(([n, l]) => n && l);
        if (facts.length) out.push(h('section', { class: 'facts' }, h('div', { class: 'ab-wrap' }, h('ul', { class: 'facts-row', style: `--n:${facts.length + (t.stats.extra ? 1 : 0)}` },
          facts.map(([n, l, suf]) => h('li', { class: 'reveal' }, h('strong', { class: 'count', 'data-to': n, 'data-suffix': suf || '' }, String(n) + (suf || '')), h('span', {}, l))),
          t.stats.extra && h('li', { class: 'reveal fact-text' }, h('strong', {}, icon('truck')), h('span', {}, t.stats.extra))))));
      }

      // Special offers right after the hero – the first thing to tempt a buyer
      if (tabOn('products') && t.offers.show) out.push(carousel('offer', t.offers.heading, t.offers.intro, products().filter(p => p.isOffer).slice(0, 16), '#/products?show=offers'));

      if (t.categories.show && tabOn('products') && cats().length) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          sectionHead('What we supply', t.categories.heading, t.categories.intro, viewAll('#/products', 'All products')),
          h('div', { class: 'cat-grid' }, cats().map(categoryCard)))));
        if (liveJobs().length) out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          sectionHead('Shop by job', 'What work are you doing?', 'Pick the job – we show the products and brands for it.', viewAll('#/products?sec=find', 'Find by product name')),
          jobGrid())));
      }

      if (tabOn('products') && t.bestSellers.show) out.push(carousel('best', t.bestSellers.heading, t.bestSellers.intro, products().filter(p => p.isBestSeller).slice(0, 16), '#/products?show=bestsellers'));

      if (t.why.show && t.why.cards.length) {
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          sectionHead('Why choose us', t.why.heading),
          cardsGrid(t.why.cards, 'six'))));
      }

      if (t.promo.show && t.promo.heading) out.push(promoBlock(t.promo));
      if (t.coverage.show && t.coverage.heading) out.push(mapSection('Our reach', t.coverage.heading, t.coverage.body));

      if (t.range.show && tabOn('products') && cats().some(x => x.subcategories.length)) {
        out.push(h('section', { class: 'ab-section range' }, h('div', { class: 'ab-wrap' },
          sectionHead('Our full range', 'Products We Supply Wholesale', 'Tap a product type to see what we have and send an enquiry.'),
          h('div', { class: 'range-grid' }, cats().filter(x => x.subcategories.length).map(x => h('details', { class: 'range-col', open: window.matchMedia('(min-width: 700px)').matches },
            h('summary', {}, h('span', { class: 'range-name' }, x.name), h('span', { class: 'range-count' }, String(x.subcategories.length))),
            h('ul', {},
              h('li', {}, h('a', { class: 'range-all', href: '#/products?cat=' + x.id }, 'All ' + x.name)),
              x.subcategories.slice(0, 6).map(sname => h('li', {}, h('a', { href: `#/products?cat=${x.id}&sub=${encodeURIComponent(sname)}` }, sname))),
              x.subcategories.length > 6 && h('li', {}, h('a', { class: 'range-more', href: '#/products?cat=' + x.id }, `+ ${x.subcategories.length - 6} more`)))))))));
      }

      const brands = c.tabs.companies.items.filter(b => b.name).slice().sort((a, b) => byBrandRank(a.name, b.name));
      if (t.brands.show && tabOn('companies') && brands.length) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          sectionHead('Our brands', t.brands.heading, t.brands.intro, viewAll('#/companies', 'All brands'))),
          h('div', { class: 'marquee', 'aria-label': 'Brands we supply' },
            h('div', { class: 'marquee-track' }, [0, 1].map(k => h('ul', { class: 'marquee-group', 'aria-hidden': k ? 'true' : null },
              brands.map(b => h('li', {}, h('a', { href: '#/products?brand=' + encodeURIComponent(b.name), tabIndex: k ? -1 : 0 },
                b.logo ? h('img', { src: b.logo, alt: b.name }) : b.name)))))))));
      }

      if (tabOn('products')) {
        const featured = products().filter(p => p.isFeatured).slice(0, Math.max(1, +t.featured.count || 8));
        if (t.featured.show) out.push(productRail('From our catalogue', t.featured.heading, featured, '#/products'));
        if (t.newArrivals.show) out.push(productRail('Just added', t.newArrivals.heading, products().filter(p => p.isNew).slice(0, 6), '#/products?show=new'));
      }

      if (t.howto.show && t.howto.steps.length) {
        out.push(h('section', { class: 'ab-section howto' }, h('div', { class: 'ab-wrap' },
          sectionHead('', t.howto.heading, t.howto.intro),
          h('ol', { class: 'howto-steps' }, t.howto.steps.filter(x => x.title).map((x, i) => h('li', {},
            h('span', { class: 'howto-no', 'aria-hidden': 'true' }, String(i + 1)),
            h('div', {}, h('h3', {}, x.title), x.text && h('p', {}, x.text),
              x.linkText && h('a', { class: 'text-link', href: safeLink(x.link) || '#/products' }, x.linkText))))))));
      }

      if (c.trust.onHome) out.push(trustTags('strip'));

      const tm = t.testimonials;
      const reviews = tm.items.filter(x => x.text && x.name && x.permitted);
      if (tm.show && (reviews.length || tm.googleUrl)) {
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          sectionHead('Customer feedback', tm.heading, tm.intro),
          reviews.length && h('div', { class: 'review-grid' }, reviews.map(r => h('figure', { class: 'review reveal' },
            icon('quote', 'icon review-q'),
            h('blockquote', {}, r.text),
            h('figcaption', {}, h('strong', {}, r.name), [r.business, r.location].filter(Boolean).join(', ') && h('span', {}, [r.business, r.location].filter(Boolean).join(', ')))))),
          tm.googleUrl && h('div', { class: 'center', style: 'margin-top:28px' },
            h('a', { class: 'btn outline lg', href: safeLink(tm.googleUrl), target: '_blank', rel: 'noopener' }, icon('google'), 'Read our Google reviews')))));
      }

      if (t.cta.show && t.cta.heading) out.push(ctaBand(t.cta.heading, t.cta.text, [btn(t.cta.buttonText, t.cta.buttonLink, 'gold lg'), quickContact('outline-light')]));
      return h('div', { class: 'about home' }, out);
    },

    // ABOUT US
    about(t) {
      const { hero: hr, who, mission, vision, why, infra, network, philosophy: ph, cta } = t;
      const out = [];
      if (hr.show) {
        out.push(hero(t.title, { sub: hr.subheading, desc: hr.description, image: hr.image, buttons: btn(hr.buttonText, hr.buttonLink, 'gold lg') }));
        out.push(promise(hr.badges));
      }
      if (who.show) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap ab-two' },
          h('div', { class: 'ab-text reveal' },
            h('p', { class: 'ab-eyebrow' }, 'Who we are'),
            h('h2', {}, who.heading),
            paragraphs(who.body).map(p => p.startsWith('!')
              ? h('p', { class: 'ab-callout' }, icon('star', 'icon'), h('span', {}, p.slice(1).trim()))
              : h('p', {}, p)),
            ownerSign()),
          who.image && h('figure', { class: 'ab-photo reveal' },
            h('img', { src: who.image, alt: who.imageAlt || '', loading: 'lazy' }),
            who.caption && h('figcaption', {}, icon('pin', 'icon'), who.caption)))));
      }
      if ((mission.show && mission.text) || (vision.show && vision.text)) {
        out.push(h('section', { class: 'ab-section ab-cream mv' }, h('div', { class: 'ab-wrap mv-grid' },
          mission.show && mission.text && h('article', { class: 'mv-card reveal' }, icon('handshake', 'icon round'), h('h2', {}, mission.heading), paragraphs(mission.text).map(p => h('p', {}, p))),
          vision.show && vision.text && h('article', { class: 'mv-card dark reveal' }, icon('star', 'icon round'), h('h2', {}, vision.heading), paragraphs(vision.text).map(p => h('p', {}, p))))));
      }
      if (why.show && why.cards.length) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          sectionHead('Why choose us', why.heading), cardsGrid(why.cards))));
      }
      if (infra.show) {
        const pics = infra.gallery.filter(g => g.image);
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          sectionHead('Our warehouse', infra.heading),
          h('div', { class: 'ab-narrow reveal center-text' }, paragraphs(infra.body).map(p => h('p', {}, p))),
          pics.length && h('div', { class: 'ab-gallery' }, pics.map((g, i) =>
            h('button', { type: 'button', class: 'ab-tile reveal', 'aria-label': 'View larger: ' + (g.caption || 'photo'), onclick: () => openLightbox(pics, i) },
              h('img', { src: g.image, alt: g.caption || '', loading: 'lazy' }),
              g.caption && h('span', { class: 'ab-cap' }, g.caption)))))));
      }
      if (network.show && network.heading) out.push(mapSection('Our distribution network', network.heading, network.body, false));
      if (ph.show) {
        out.push(h('section', { class: 'ab-philosophy' }, h('div', { class: 'ab-wrap ab-narrow center' },
          h('h2', { class: 'reveal' }, ph.heading),
          paragraphs(ph.body).map(p => h('p', { class: 'reveal' }, p)),
          ph.highlight && h('p', { class: 'ab-highlight reveal' }, ph.highlight))));
      }
      if (cta.show) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          h('div', { class: 'ab-cta reveal' },
            h('h2', {}, cta.heading),
            paragraphs(cta.body).map(p => h('p', {}, p)),
            cta.tagline && h('p', { class: 'ab-tagline' }, cta.tagline),
            h('div', { class: 'btn-row' }, btn(cta.buttonText, cta.buttonLink, 'gold lg'), tabOn('distributor') && btn('Become a Distributor', '#/distributor', 'outline lg'))))));
      }
      return h('div', { class: 'about' }, out);
    },

    // PRODUCTS (catalogue, category, search, product detail, printable catalogue)
    products(t, params, rest) {
      if (rest[0]) return productDetail(t, rest[0]);
      if (params.get('print')) return printCatalogue(t);

      const cat = catById(params.get('cat'));
      const sub = params.get('sub') || '';
      const brand = params.get('brand') || '';
      const q = (params.get('q') || '').trim();
      const show = params.get('show') || '';
      const job = JOBS.find(j => j[0] === params.get('job'));
      const filtering = cat || brand || q || show || job;

      const brands = [...new Set([...products().map(p => p.brand), ...c.tabs.companies.items.map(b => b.name)].filter(Boolean))].sort(byBrandRank);
      let list = products();
      if (cat) list = list.filter(p => p.category === cat.id);
      if (sub) list = list.filter(p => p.subcategory === sub);
      if (brand) list = list.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
      if (job) { const jt = new Set(jobTypes(job).map(t => t.cat.id + '|' + t.sub)); list = list.filter(p => jt.has(p.category + '|' + p.subcategory)); }
      if (show === 'new') list = list.filter(p => p.isNew);
      if (show === 'offers') list = list.filter(p => p.isOffer);
      if (show === 'bestsellers') list = list.filter(p => p.isBestSeller);
      if (q) { const terms = q.toLowerCase().split(/\s+/); list = list.filter(p => terms.every(x => [p.name, p.brand, p.model, p.description, p.subcategory, catById(p.category)?.name].join(' ').toLowerCase().includes(x))); }
      list = list.slice().sort((a, b) => brandRank(a.brand) - brandRank(b.brand));

      const setParam = (k, v) => {
        const p = new URLSearchParams(params);
        if (v) p.set(k, v); else p.delete(k);
        if (k === 'cat') p.delete('sub');
        const s = p.toString();
        location.hash = '#/products' + (s ? '?' + s : '');
      };
      const searchInput = h('input', { type: 'search', value: q, placeholder: 'Search by product, brand or model', 'aria-label': 'Search products' });
      const toolbar = h('form', { class: 'catalog-bar', role: 'search', onsubmit: e => { e.preventDefault(); setParam('q', searchInput.value.trim()); } },
        h('div', { class: 'cb-search' }, icon('search'), searchInput),
        h('select', { 'aria-label': 'Category', onchange: e => setParam('cat', e.target.value) },
          h('option', { value: '' }, 'All categories'), cats().map(x => h('option', { value: x.id, selected: cat?.id === x.id }, x.name))),
        h('select', { 'aria-label': 'Brand', onchange: e => setParam('brand', e.target.value) },
          h('option', { value: '' }, 'All brands'), brands.map(b => h('option', { value: b, selected: b.toLowerCase() === brand.toLowerCase() }, b))),
        h('button', { type: 'submit', class: 'btn' }, 'Search'));

      const catalogBtn = c.catalogPdf
        ? h('a', { class: 'btn outline', href: c.catalogPdf, download: 'Sri-Velmurugan-Traders-Catalogue.pdf' }, icon('download'), 'Download Catalogue (PDF)')
        : h('a', { class: 'btn outline', href: '#/products?print=1' }, icon('download'), 'Download Catalogue');

      const body = [toolbar];
      const crumbs = [[t.label, '#/products']];

      if (cat) {
        crumbs.push([cat.name, '#/products?cat=' + cat.id]);
        if (sub) crumbs.push([sub]);
        pageMeta = { ...(sub ? seoInfo(c, 'sub', { cat, sub }) : seoInfo(c, 'cat', cat)), image: cat.image };
        body.push(h('div', { class: 'cat-head' },
          cat.image && h('img', { src: cat.image, alt: cat.name + ' – wholesale', class: 'cat-head-img' }),
          h('div', {}, h('h2', {}, sub || cat.name), h('p', {}, sub ? `${cat.name} · ${list.length ? list.length + ' product' + (list.length > 1 ? 's' : '') : 'Enquire for availability'}` : `${list.length} product${list.length === 1 ? '' : 's'} · ${cat.subcategories.length} types`))),
          cat.subcategories.length && h('div', { class: 'chip-row filters', role: 'group', 'aria-label': 'Subcategories' },
            h('a', { class: 'chip' + (sub ? '' : ' active'), href: '#/products?cat=' + cat.id }, 'All'),
            cat.subcategories.map(s => h('a', { class: 'chip' + (s === sub ? ' active' : ''), href: `#/products?cat=${cat.id}&sub=${encodeURIComponent(s)}` }, s))));
        body.push(brandChips(cat, sub, brand, params));
        if (sub) body.push(subPanel(c.seo.pages[pageMeta.key] || {}, cat, sub));
      } else if (job) {
        crumbs.push([job[1]]);
        pageMeta = { title: `${job[1]} – tools & supplies wholesale | ${c.siteName}`, description: `${job[1]}: ${jobTypes(job).map(t => t.sub).join(', ')} – wholesale from ${c.siteName}, Avinashi.` };
        body.push(h('div', { class: 'cat-head job-head' },
          h('span', { class: 'job-ico big', innerHTML: (ART[job[2]] || ART.box)() }),
          h('div', {}, h('h2', {}, job[1]), h('p', {}, 'Everything we supply for this job. Choose a product to see the brands and sizes available.'))),
          h('div', { class: 'chip-row filters', role: 'group', 'aria-label': 'Products for this job' }, jobTypes(job).map(t => h('a', { class: 'chip', href: typeHref(t) }, t.sub))));
      } else if (filtering) {
        crumbs.push([q ? `Search: “${q}”` : brand ? brand : show === 'new' ? 'New arrivals' : show === 'bestsellers' ? 'Best sellers' : 'Special offers']);
        // searching a product name: show the matching product types first
        if (q) {
          const terms = q.toLowerCase().split(/\s+/).map(x => x.replace(/s$/, ''));
          const hits = allTypes().filter(t => terms.every(x => (t.sub + ' ' + t.cat.name).toLowerCase().includes(x)));
          if (hits.length) body.push(h('div', { class: 'type-hits' }, h('p', { class: 'bc-label' }, 'Product types matching “' + q + '”'),
            h('div', { class: 'chip-row' }, hits.map(t => h('a', { class: 'chip type-hit', href: typeHref(t) }, t.sub, h('small', {}, t.cat.name))))));
        }
        if (brand) pageMeta = seoInfo(c, 'brand', c.tabs.companies.items.find(b => b.name.toLowerCase() === brand.toLowerCase()) || { name: brand, categories: [] });
      }
      // a brand's catalogues & price lists sit above its products
      const brandObj = brand && c.tabs.companies.items.find(b => b.name.toLowerCase() === brand.toLowerCase());
      if (brandObj) body.push(brandDocs(brandObj, { panel: true }));

      if (!filtering) {
        body.push(h('section', { class: 'cat-section' },
          h('div', { class: 'sec-head' }, h('div', {}, h('h2', {}, 'Browse by category')), catalogBtn),
          h('div', { class: 'cat-grid' }, cats().map(categoryCard))));
        if (liveJobs().length) body.push(h('section', { class: 'cat-section' }, h('div', { class: 'sec-head' }, h('div', {}, h('h2', {}, 'Shop by job'), h('p', { class: 'sec-intro' }, 'Tell us the work – we show everything you need for it.'))), jobGrid()));
        body.push(h('section', { class: 'cat-section', id: 'find' }, h('div', { class: 'sec-head' }, h('div', {}, h('h2', {}, 'Find by product name'), h('p', { class: 'sec-intro' }, 'Every product type we supply, A to Z.'))), typeIndex()));
        if (list.length) body.push(h('section', { class: 'cat-section' }, h('div', { class: 'sec-head' }, h('h2', {}, 'All products')), h('div', { class: 'prod-grid' }, list.map(productCard))));
      } else if (list.length) {
        body.push(h('p', { class: 'result-count' }, `${list.length} product${list.length > 1 ? 's' : ''}`), h('div', { class: 'prod-grid' }, list.map(productCard)));
      } else {
        // Nothing listed yet: let visitors enquire about the category / item directly.
        const what = sub || cat?.name || brand || q || 'this item';
        body.push(h('div', { class: 'empty-state' },
          icon('box', 'icon round big'),
          h('h2', {}, sub && (c.seo.pages[pageMeta?.key] || {}).supply ? `Get prices for ${what}` : cat ? `${what}: product list coming soon` : `No products found for “${what}”`),
          h('p', {}, sub && (c.seo.pages[pageMeta?.key] || {}).supply
            ? 'Tell us the type, brand and quantity you need – we will get back to you with prices. Small quantity orders are welcome.'
            : 'We are adding our products to the website. You can still ask us about them – tell us what you need and the quantity. Small quantity orders are welcome.'),
          tabOn('enquire') && h('div', { class: 'btn-row' },
            h('button', { type: 'button', class: 'btn gold lg', onclick: () => addAndToast({ name: what, detail: cat && sub ? cat.name : cat ? 'Category enquiry' : '' }, 1, true) }, icon('plus'), `Enquire about ${what}`)),
          cat && !sub && cat.subcategories.length && tabOn('enquire') && h('div', { class: 'sub-enquire' },
            h('h3', {}, 'Or add specific items to your enquiry'),
            h('div', { class: 'sub-grid' }, cat.subcategories.map(s => h('div', { class: 'sub-item' },
              h('span', {}, s),
              h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Add ${s} to enquiry cart`, onclick: () => addAndToast({ name: s, detail: cat.name }, 1) }, icon('plus'))))))));
      }
      return page(t, crumbs, body);
    },

    // BRANDS
    companies(t) {
      const items = t.items.filter(b => b.name).slice().sort((a, b) => byBrandRank(a.name, b.name));
      const withDocs = items.filter(b => (b.docs || []).some(docHref));
      const nDocs = withDocs.reduce((n, b) => n + b.docs.filter(docHref).length, 0);
      return page(t, null,
        items.length
          ? h('div', {},
              nDocs > 0 && h('div', { class: 'docs-jump' }, icon('download'),
                h('span', {}, `${nDocs} catalogue${nDocs > 1 ? 's' : ''} & price list${nDocs > 1 ? 's' : ''} from ${withDocs.length} brand${withDocs.length > 1 ? 's' : ''}`),
                h('a', { class: 'btn gold sm', href: '#all-downloads', onclick: e => { e.preventDefault(); scrollToId('all-downloads'); } }, 'View downloads')),
              h('div', { class: 'brand-grid' }, items.map(b => brandCard(b, false))),
              nDocs > 0 && h('section', { class: 'all-downloads', id: 'all-downloads' },
                h('h2', {}, 'All catalogues & price lists'),
                h('div', { class: 'all-docs-grid' }, withDocs.map(b => h('div', { class: 'all-docs-brand' },
                  h('h3', {}, b.logo ? h('img', { src: b.logo, alt: '', loading: 'lazy' }) : null, b.name),
                  h('ul', { class: 'doc-list' }, b.docs.map(d => docRow(d, b.name))))))))
          : h('div', { class: 'empty-state' },
              icon('tag', 'icon round big'),
              h('h2', {}, 'Our brand list is being updated'),
              h('p', {}, 'Looking for a particular brand? Ask us – we will let you know if we can supply it.'),
              h('div', { class: 'btn-row' }, h('a', { class: 'btn gold lg', href: '#/contact?form=1&type=3' }, 'Ask about a brand'), quickContact('outline'))));
    },

    // NEW DISTRIBUTOR
    distributor(t) {
      const out = [];
      const toForm = text => h('a', { class: 'btn gold lg', href: '#/distributor?form=1', onclick: e => { e.preventDefault(); scrollToId('dist-form'); } }, text);
      out.push(hero(t.title, { sub: t.subheading, image: t.image, buttons: [toForm(t.ctaText), quickContact('outline-light')] }));
      out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap ab-two dist-intro' },
        h('div', { class: 'ab-text reveal' },
          h('p', { class: 'ab-eyebrow' }, 'Start your distribution business'),
          paragraphs(t.body).map((p, i) => i === 0 ? h('h2', {}, p) : h('p', {}, p))),
        t.benefits.length && h('div', { class: 'benefit-card reveal' },
          h('h3', {}, 'What we offer new distributors'),
          h('ul', { class: 'tick-list dark' }, t.benefits.filter(x => x.text).map(x => h('li', {}, icon(x.icon || 'check'), h('span', {}, x.text)))),
          toForm(t.ctaText)))));
      if (t.steps.show && t.steps.items.length) {
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          sectionHead('Simple steps', t.steps.heading),
          h('ol', { class: 'steps' }, t.steps.items.filter(x => x.title).map((x, i) => h('li', { class: 'step reveal' },
            h('span', { class: 'step-no' }, String(i + 1)), h('h3', {}, x.title), x.text && h('p', {}, x.text)))))));
      }
      const f = t.form;
      out.push(h('section', { class: 'ab-section', id: 'dist-form' }, h('div', { class: 'ab-wrap ct-form-wrap' },
        h('div', { class: 'ct-form-intro reveal' },
          h('p', { class: 'ab-eyebrow' }, 'Distributor registration'),
          h('h2', {}, f.heading),
          f.intro && h('p', {}, f.intro),
          h('div', { class: 'ct-alt' }, h('div', { class: 'btn-row left' }, quickContact()))),
        enquiryForm({
          id: 'df', fields: f.fields, buttonText: f.buttonText, successTitle: f.successTitle, successMessage: f.successMessage,
          subject: 'New distributor enquiry',
          inputs: {
            name: { autocomplete: 'name' }, mobile: { type: 'mobile' }, business: { autocomplete: 'organization' },
            district: { autocomplete: 'address-level2' }, address: { type: 'textarea', rows: 2, full: true, autocomplete: 'street-address' },
            stage: { type: 'radio', options: ['Existing Business', 'New Business'], full: true },
            categories: { type: 'checks', options: cats().map(x => x.name), full: true },
            requirements: { type: 'textarea', rows: 3, full: true, placeholder: 'Products, quantities or any support you need' },
          },
        }))));
      return h('div', { class: 'about distributor' }, out);
    },

    // GALLERY
    gallery(t, params) {
      const photos = t.photos.filter(p => p.image);
      const catsList = t.categories;
      const active = params.get('cat') || '';
      const shown = active ? photos.filter(p => p.category === active) : photos;
      const filters = catsList.length > 0 && h('div', { class: 'chip-row filters', role: 'group', 'aria-label': 'Gallery categories' },
        h('a', { class: 'chip' + (active ? '' : ' active'), href: '#/gallery' }, 'All'),
        catsList.map(x => h('a', { class: 'chip' + (x === active ? ' active' : ''), href: '#/gallery?cat=' + encodeURIComponent(x) }, x)));
      const emptyCats = (active ? [active] : catsList).filter(x => !photos.some(p => p.category === x));
      return page(t, null,
        filters,
        shown.length > 0 && h('div', { class: 'gal-grid' }, shown.map((p, i) => h('button', { type: 'button', class: 'gal-tile reveal', 'aria-label': 'View larger: ' + (p.caption || p.category || 'photo'), onclick: () => openLightbox(shown, i) },
          h('img', { src: p.image, alt: p.caption || p.category || '', loading: 'lazy' }),
          (p.caption || p.category) && h('span', { class: 'ab-cap' }, p.caption || p.category)))),
        emptyCats.length > 0 && h('div', { class: 'gal-empty-grid' }, emptyCats.map(x => h('div', { class: 'gal-empty reveal' },
          icon('image', 'icon round'), h('h3', {}, x), h('p', {}, 'Photos coming soon.')))));
    },

    // ENQUIRY CART / REQUEST A QUOTE
    enquire(t) {
      const list = h('div', { class: 'cart-list' });
      const drawList = () => {
        list.innerHTML = '';
        if (!cart.length) {
          list.append(h('div', { class: 'cart-empty' },
            icon('cart', 'icon round big'),
            h('h3', {}, 'Your enquiry cart is empty'),
            h('p', {}, 'Add products from our catalogue, or type the items you need below.'),
            tabOn('products') && h('a', { class: 'btn', href: '#/products' }, 'Browse products')));
        } else {
          list.append(h('ul', { class: 'cart-items' }, cart.map((it, i) => {
            const qty = h('input', { type: 'number', min: 1, value: it.qty, 'aria-label': 'Quantity for ' + it.name, inputMode: 'numeric',
              onchange: e => { it.qty = Math.max(1, Math.round(+e.target.value) || 1); e.target.value = it.qty; saveCart(); } });
            return h('li', { class: 'cart-item' },
              h('div', { class: 'ci-text' },
                it.url ? h('a', { href: it.url }, h('strong', {}, it.name)) : h('strong', {}, it.name),
                it.detail && h('small', {}, it.detail)),
              h('div', { class: 'qty' },
                h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Decrease', onclick: () => { it.qty = Math.max(1, it.qty - 1); qty.value = it.qty; saveCart(); } }, icon('minus')),
                qty,
                h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Increase', onclick: () => { it.qty = +it.qty + 1; qty.value = it.qty; saveCart(); } }, icon('plus'))),
              h('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Remove ' + it.name, onclick: () => { cart.splice(i, 1); saveCart(); drawList(); } }, icon('trash')));
          })),
          h('button', { type: 'button', class: 'text-btn', onclick: () => { if (confirm('Remove all items from your enquiry cart?')) { cart = []; saveCart(); drawList(); } } }, 'Clear cart'));
        }
        const name = h('input', { placeholder: 'Product name / item you need', 'aria-label': 'Product name' });
        const qty = h('input', { type: 'number', min: 1, value: 1, 'aria-label': 'Quantity', inputMode: 'numeric' });
        list.append(h('form', { class: 'cart-add', onsubmit: e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          cartAdd({ name: name.value.trim(), detail: 'Added by customer' }, +qty.value || 1);
          drawList();
          list.querySelector('.cart-add input').focus();
        } },
          h('label', { class: 'cart-add-label' }, 'Add an item'),
          h('div', { class: 'cart-add-row' }, name, qty, h('button', { type: 'submit', class: 'btn sm' }, icon('plus'), 'Add'))));
      };
      drawList();

      const itemsText = () => cart.map((it, i) => `${i + 1}. ${it.name}${it.detail ? ' (' + it.detail + ')' : ''} – Qty ${it.qty}`).join('\n');
      const form = enquiryForm({
        id: 'qf', fields: t.fields, buttonText: t.buttonText, successTitle: t.successTitle, successMessage: t.successMessage,
        subject: 'New wholesale enquiry (cart)',
        inputs: {
          name: { autocomplete: 'name' }, mobile: { type: 'mobile' }, business: { autocomplete: 'organization' },
          district: { autocomplete: 'address-level2' }, location: { autocomplete: 'address-level2', placeholder: 'Town / area for delivery' },
          message: { type: 'textarea', rows: 3, full: true },
        },
        before: () => cart.length ? '' : 'Please add at least one product to your enquiry cart.',
        extra: () => ({ 'Product List': itemsText() }),
        whatsapp: true,
        onSent: () => { cart = []; saveCart(); drawList(); },
      });

      const points = t.sidePoints.filter(x => x.text);
      return page(t, null, h('div', {}, c.trust.onEnquire && trustTags('compact'), h('div', { class: 'cart-layout' },
        h('section', { class: 'cart-panel', 'aria-label': 'Products in your enquiry' }, h('h2', {}, 'Products & quantities'), list),
        h('section', { class: 'cart-form' },
          h('h2', {}, 'Your details'),
          form,
          points.length > 0 && h('ul', { class: 'tick-list cart-points' }, points.map(x => h('li', {}, icon(x.icon || 'check'), h('span', {}, x.text))))))));
    },

    // CONTACT US
    contact(t, params) {
      const { hero: hr, form: cf, promo, coverage, info, faq, cta } = t;
      const ct = t;
      const toForm = (text, cls) => text && h('a', {
        class: 'btn ' + cls, href: '#/contact?form=1',
        onclick: e => { e.preventDefault(); scrollToId('enquiry'); },
      }, text);
      const out = [];

      if (hr.show) out.push(hero(t.title, {
        kicker: 'Avinashi, Tamil Nadu', sub: hr.subheading, desc: hr.description, image: hr.image,
        buttons: [toForm(hr.button1Text, 'gold lg'), btn(hr.button2Text, hr.button2Link, 'outline-light lg')],
        extra: (ct.phone || waNumber()) && h('div', { class: 'btn-row ct-quick reveal' }, quickContact('outline-light')),
      }));

      if (cf.show) {
        const types = cf.types.map(x => (typeof x === 'string' ? x : x.label)).filter(Boolean);
        out.push(h('section', { class: 'ab-section ab-cream', id: 'enquiry' }, h('div', { class: 'ab-wrap ct-form-wrap' },
          h('div', { class: 'ct-form-intro reveal' },
            h('p', { class: 'ab-eyebrow' }, 'Business enquiry'),
            h('h2', {}, cf.heading),
            cf.intro && h('p', {}, cf.intro),
            h('ul', { class: 'ct-points' },
              [['box', 'Small quantity orders welcome'], ['sprout', 'New distributors welcome'], ['truck', 'Supply across Tamil Nadu']]
                .map(([ic, tx]) => h('li', {}, icon(ic, 'icon round'), h('span', {}, tx)))),
            (ct.phone || waNumber()) && h('div', { class: 'ct-alt' }, h('p', {}, 'Prefer to talk? Reach us directly:'), h('div', { class: 'btn-row left' }, quickContact()))),
          enquiryForm({
            id: 'cf', fields: cf.fields, buttonText: cf.buttonText, successTitle: cf.successTitle, successMessage: cf.successMessage,
            subject: 'New business enquiry',
            inputs: {
              name: { autocomplete: 'name' }, mobile: { type: 'mobile' }, business: { autocomplete: 'organization' },
              city: { autocomplete: 'address-level2' },
              type: { type: 'select', options: types, full: true, value: params.get('type') != null ? types[+params.get('type')] : '' },
              products: { type: 'textarea', rows: 3, full: true, value: params.get('products') || '', placeholder: 'Product names and approximate quantity (small quantities are welcome)' },
              message: { type: 'textarea', rows: 4, full: true, placeholder: 'Anything else you would like us to know' },
            },
          }))));
      }

      if (promo.show && promo.heading) out.push(promoBlock(promo));
      if (coverage.show && coverage.heading) out.push(mapSection('Our reach', coverage.heading, coverage.body));

      if (info.show) {
        const mapQ = String(ct.address || 'Avinashi, Tamil Nadu').replace(/\s*\n\s*/g, ' ').replace(/,\s*,/g, ',').trim();
        const mapsLink = safeLink(ct.mapLink) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQ);
        const wa = digits(ct.whatsapp);
        const cards = [
          ['phone', 'Phone', ct.phone, ct.phone && telHref(ct.phone), 'Call now'],
          ['chat', 'WhatsApp', ct.whatsapp, wa && 'https://wa.me/' + wa, 'Chat on WhatsApp'],
          ['mail', 'Email', ct.email, ct.email && 'mailto:' + ct.email, 'Send an email'],
          ['warehouse', 'Warehouse address', ct.address, mapsLink, 'Get directions'],
          ['clock', 'Working hours', ct.hours, '', ''],
          (ct.paymentTerms || ct.dispatchTerms) && ['truck', 'Payment & dispatch', [ct.paymentTerms, ct.dispatchTerms, ct.billTerms].filter(Boolean).join('\n'), '', ''],
          ct.gst && ['receipt', 'GST number (GSTIN)', ct.gst, '', ''],
        ].filter(Boolean);
        let mapSrc = '';
        if (ct.showMap) {
          mapSrc = /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(ct.mapUrl) ? ct.mapUrl
            : `https://www.google.com/maps?q=${encodeURIComponent(mapQ)}&output=embed`;
        }
        out.push(h('section', { class: 'ab-section', id: 'contact-info' }, h('div', { class: 'ab-wrap' },
          sectionHead('Get in touch', info.heading, info.intro),
          h('div', { class: 'ct-cards' }, cards.map(([ic, label, value, href, action]) =>
            h('div', { class: 'ct-card reveal' + (value ? '' : ' pending') },
              icon(ic, 'icon round'),
              h('h3', {}, label),
              value ? h('p', { class: 'pre ct-value' }, value) : h('p', { class: 'ct-value placeholder' }, 'Coming soon'),
              value && href && h('a', { class: 'text-link', href, target: /^https/.test(href) ? '_blank' : null, rel: 'noopener' }, action)))),
          socialRow('on-contact'),
          mapSrc && h('div', { class: 'ct-mapframe reveal' },
            h('iframe', { src: mapSrc, title: 'Google Map – ' + mapQ, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true }),
            h('a', { class: 'btn gold', href: mapsLink, target: '_blank', rel: 'noopener' }, icon('pin'), 'Open in Google Maps')))));
      }

      if (faq.show) out.push(faqBlock(faq.heading, c.faq));
      if (cta.show && cta.heading) out.push(ctaBand(cta.heading, cta.body, [toForm(cta.buttonText, 'gold lg'), quickContact('outline-light')]));
      if (params.get('form')) setTimeout(() => scrollToId('enquiry'), 80);
      return h('div', { class: 'about contact' }, out);
    },
  };

  // ---------- Product type details: what we supply, brands, who it is for, related types ----------
  function subPanel(d, cat, sub) {
    const lines = v => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => String(x).trim()).filter(Boolean);
    const supply = lines(d.supply), brands = lines(d.brands), usedBy = lines(d.usedBy), related = lines(d.related);
    if (!supply.length && !brands.length && !usedBy.length && !related.length) return null;
    const findSub = name => {
      for (const k of cats()) { const m = k.subcategories.find(x => x.toLowerCase() === name.toLowerCase()); if (m) return [k, m]; }
      return null;
    };
    const known = name => c.tabs.companies.items.some(b => b.name.toLowerCase() === name.toLowerCase());
    return h('section', { class: 'sub-panel' },
      supply.length > 0 && h('div', { class: 'sp-block sp-supply' },
        h('h2', {}, `${sub} we supply`),
        h('ul', { class: 'sp-list' }, supply.map(x => h('li', {}, icon('check'), h('span', {}, x),
          tabOn('enquire') && h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Add ${x} to enquiry cart`, title: 'Add to enquiry cart',
            onclick: () => addAndToast({ name: x, detail: sub }, 1) }, icon('plus')))))),
      h('div', { class: 'sp-side' },
        brands.length > 0 && h('div', { class: 'sp-block' }, h('h3', {}, 'Brands available'),
          h('ul', { class: 'chip-row' }, brands.map(b => h('li', {}, known(b) ? h('a', { class: 'chip', href: '#/products?brand=' + encodeURIComponent(b) }, b) : h('span', { class: 'chip static' }, b))))),
        usedBy.length > 0 && h('div', { class: 'sp-block' }, h('h3', {}, 'Ideal for'),
          h('ul', { class: 'chip-row' }, usedBy.map(u => h('li', { class: 'chip static' }, u)))),
        related.length > 0 && h('div', { class: 'sp-block' }, h('h3', {}, 'Goes well with'),
          h('ul', { class: 'chip-row' }, related.map(r => { const f = findSub(r); return h('li', {}, f ? h('a', { class: 'chip', href: `#/products?cat=${f[0].id}&sub=${encodeURIComponent(f[1])}` }, f[1]) : h('span', { class: 'chip static' }, r)); })))));
  }

  // ---------- Product detail ----------
  function productDetail(t, pid) {
    const p = products().find(x => x.id === pid);
    if (!p) {
      return page(t, [[t.label, '#/products'], ['Not found']], h('div', { class: 'empty-state' },
        icon('box', 'icon round big'), h('h2', {}, 'This product is not available'),
        h('p', {}, 'It may have been renamed or removed.'), h('a', { class: 'btn', href: '#/products' }, 'Browse all products')));
    }
    const cat = catById(p.category);
    const img = p.image || cat?.image;
    const variants = String(p.variants || '').split(/\n|,/).map(x => x.trim()).filter(Boolean);
    const variantSel = variants.length > 0 && h('select', { id: 'pd-variant', 'aria-label': 'Variant' }, variants.map(v => h('option', { value: v }, v)));
    const qty = h('input', { type: 'number', id: 'pd-qty', min: 1, value: 1, inputMode: 'numeric', 'aria-label': 'Quantity' });
    const rangeSpec = !variantSel && (p.specs || []).find(x => x && x.value && /range|diameter|length/i.test(x.label || ''));
    const sizeIn = rangeSpec && h('input', { id: 'pd-size', placeholder: 'e.g. ' + String(rangeSpec.value).split(/\s+to\s+/)[0], 'aria-label': 'Size needed' });
    const chosen = () => (variantSel ? variantSel.value : sizeIn ? sizeIn.value.trim() : '');
    const item = () => productCartItem(p, chosen());
    const wa = waNumber();
    const waText = () => `Hello ${c.siteName}, I would like the price for:\n${p.name}${p.brand ? ' – ' + p.brand : ''}${p.model ? ' (Model ' + p.model + ')' : ''}${chosen() ? '\nSize / variant: ' + chosen() : ''}\nQuantity: ${qty.value}`;
    const specs = p.specs.filter(s => s && s.label && s.value);
    const sameType = p.subcategory ? products().filter(x => x.id !== p.id && x.category === p.category && x.subcategory === p.subcategory).sort((a, b) => byBrandRank(a.brand, b.brand)) : [];
    const related = products().filter(x => x.category === p.category && x.id !== p.id && !sameType.includes(x)).slice(0, 4);

    pageMeta = seoInfo(c, 'product', p);
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || undefined, category: cat?.name };
    if (p.brand) ld.brand = { '@type': 'Brand', name: p.brand };
    if (p.model) ld.model = p.model, ld.mpn = p.model;
    const allPics = [p.image, ...p.images.map(g => g.image)].filter(Boolean);
    if (allPics.length) ld.image = allPics.map(x => new URL(x, location.href).href);
    setSchema('page', ld);

    const crumbs = [[t.label, '#/products']];
    if (cat) crumbs.push([cat.name, '#/products?cat=' + cat.id]);
    if (p.subcategory && cat) crumbs.push([p.subcategory, `#/products?cat=${cat.id}&sub=${encodeURIComponent(p.subcategory)}`]);
    crumbs.push([p.name]);
    const placeholder = text => h('span', { class: 'placeholder-text' }, text);

    return h('div', { class: 'brand-page' },
      h('div', { class: 'page pd-page' },
        h('nav', { class: 'crumb dark', 'aria-label': 'Breadcrumb' }, [['Home', '#/'], ...crumbs].map(([l, href], i, a) => [href && i < a.length - 1 ? h('a', { href }, l) : h('span', {}, l), i < a.length - 1 && h('span', { class: 'sep', 'aria-hidden': 'true' }, ' / ')])),
        h('div', { class: 'pd-grid' },
          productGallery(p, img),
          h('div', { class: 'pd-info' },
            h('p', { class: 'prod-brand' }, p.brand || placeholder('Brand to be updated'), isMain(p.brand) && bestTag('inline')),
            h('h1', {}, p.name),
            p.model && h('p', { class: 'pd-model' }, 'Model: ', h('strong', {}, p.model)),
            h('div', { class: 'prod-badges inline' }, p.isNew && h('span', { class: 'pbadge new' }, 'New arrival'), p.isOffer && h('span', { class: 'pbadge offer' }, 'Offer'), p.isBestSeller && h('span', { class: 'pbadge best' }, '★ Best Seller')),
            p.offer && h('p', { class: 'prod-offer big' }, icon('tag'), p.offer),
            p.description ? paragraphs(p.description).map(x => h('p', { class: 'pd-desc' }, x)) : h('p', { class: 'pd-desc' }, placeholder('Product description will be added soon.')),
            h('div', { class: 'pd-buy' },
              variantSel && h('div', { class: 'field' }, h('label', { htmlFor: 'pd-variant' }, 'Variant / size'), variantSel),
              sizeIn && h('div', { class: 'field' }, h('label', { htmlFor: 'pd-size' }, 'Size needed ', h('span', { class: 'opt' }, `(${rangeSpec.value})`)), sizeIn),
              h('div', { class: 'field pd-qty' }, h('label', { htmlFor: 'pd-qty' }, 'Quantity'), qty),
              h('p', { class: 'pd-small' }, icon('box'), 'Small quantity orders are welcome.'),
              c.tabs.contact.dispatchTerms && h('p', { class: 'pd-small' }, icon('truck'), c.tabs.contact.dispatchTerms + '.'),
              c.tabs.contact.paymentTerms && h('p', { class: 'pd-small' }, icon('rupee'), c.tabs.contact.paymentTerms + '.'),
              c.tabs.contact.billTerms && h('p', { class: 'pd-small' }, icon('receipt'), c.tabs.contact.billTerms + '.')),
            tabOn('enquire') && h('div', { class: 'btn-row left pd-actions' },
              h('button', { type: 'button', class: 'btn gold lg', onclick: () => addAndToast(item(), +qty.value || 1, true) }, 'Enquire for Price'),
              h('button', { type: 'button', class: 'btn outline lg', onclick: () => addAndToast(item(), +qty.value || 1) }, icon('plus'), 'Add to Enquiry Cart'),
              wa && h('button', { type: 'button', class: 'btn wa lg', onclick: () => openExternal(`https://wa.me/${wa}?text=${encodeURIComponent(waText())}`) }, icon('chat'), 'WhatsApp Enquiry')),
            c.trust.onProduct && trustTags('compact'),
            shareBtn(p, 'labelled pd-share'))),
        h('section', { class: 'pd-specs' },
          h('h2', {}, 'Technical specifications'),
          specs.length
            ? h('table', {}, h('tbody', {}, specs.map(s => h('tr', {}, h('th', { scope: 'row' }, s.label), h('td', {}, s.value)))))
            : h('p', { class: 'muted' }, 'Specifications will be added soon. Ask us for full details.'),
          variants.length > 0 && [h('h3', {}, 'Available variants'), h('ul', { class: 'chip-row' }, variants.map(v => h('li', { class: 'chip static' }, v)))]),
        sameType.length > 0 && h('section', { class: 'cat-section' }, h('div', { class: 'sec-head' }, h('div', {}, h('h2', {}, 'Other options for ' + p.subcategory), h('p', { class: 'sec-intro' }, 'Same product from other brands and sizes – ask us which suits your work.')), viewAll(`#/products?cat=${p.category}&sub=${encodeURIComponent(p.subcategory)}`, 'See all')), h('div', { class: 'prod-grid' }, sameType.slice(0, 8).map(productCard))),
        related.length > 0 && h('section', { class: 'cat-section' }, h('div', { class: 'sec-head' }, h('h2', {}, 'More in ' + (cat?.name || 'this category'))), h('div', { class: 'prod-grid' }, related.map(productCard)))));
  }

  // Product photo gallery: main photo + up to 3 more, thumbnails, full-screen viewer
  function productGallery(p, fallback) {
    const pics = [p.image, ...p.images.map(g => g.image)].filter(Boolean);
    const alt = p.name + (p.brand ? ' – ' + p.brand : '');
    if (!pics.length) {
      return h('div', { class: 'pd-gallery' }, h('div', { class: 'pd-media' },
        fallback ? h('img', { src: fallback, alt, class: 'fallback' }) : icon('box', 'icon'),
        h('span', { class: 'pd-photo-note' }, 'Product photo coming soon')));
    }
    let cur = 0;
    const main = h('img', { src: pics[0], alt: alt + ' – photo 1' });
    const thumbs = pics.length > 1 && h('div', { class: 'pd-thumbs', role: 'tablist', 'aria-label': 'Product photos' }, pics.map((src, i) =>
      h('button', { type: 'button', role: 'tab', class: 'pd-thumb', 'aria-selected': String(i === 0), 'aria-label': `Photo ${i + 1} of ${pics.length}`, onclick: () => show(i) },
        h('img', { src, alt: '', loading: 'lazy' }))));
    function show(i) {
      cur = (i + pics.length) % pics.length;
      main.classList.remove('swap'); void main.offsetWidth; main.classList.add('swap');
      main.src = pics[cur]; main.alt = `${alt} – photo ${cur + 1}`;
      if (thumbs) [...thumbs.children].forEach((t, k) => t.setAttribute('aria-selected', String(k === cur)));
    }
    const frame = h('button', { type: 'button', class: 'pd-media zoomable', 'aria-label': 'View photo full screen',
      onclick: () => openLightbox(pics.map((image, k) => ({ image, caption: `${p.name} – photo ${k + 1} of ${pics.length}` })), cur) }, main,
      pics.length > 1 && h('span', { class: 'pd-count' }, icon('image'), String(pics.length)), watermark());
    // magnifier: on a mouse, the photo zooms in under the pointer
    frame.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = frame.getBoundingClientRect();
      main.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
      frame.classList.add('magnify');
    });
    frame.addEventListener('pointerleave', () => frame.classList.remove('magnify'));
    // swipe between photos on touch screens
    let x0 = null;
    frame.addEventListener('pointerdown', e => { x0 = e.clientX; });
    frame.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { e.preventDefault(); show(cur + (e.clientX < x0 ? 1 : -1)); frame.dataset.swiped = '1'; } x0 = null; });
    frame.addEventListener('click', e => { if (frame.dataset.swiped) { e.stopImmediatePropagation(); delete frame.dataset.swiped; } }, true);
    return h('div', { class: 'pd-gallery' }, frame, thumbs);
  }

  // ---------- Printable catalogue (Save as PDF) ----------
  function printCatalogue(t) {
    pageMeta = { title: `Product Catalogue | ${c.siteName}`, description: `Product catalogue of ${c.siteName}, Avinashi, Tamil Nadu.` };
    const ct = c.tabs.contact;
    return h('div', { class: 'print-cat' },
      h('div', { class: 'print-actions no-print' },
        h('a', { class: 'btn outline', href: '#/products' }, '← Back to products'),
        h('button', { type: 'button', class: 'btn gold', onclick: () => window.print() }, icon('download'), 'Save as PDF / Print')),
      h('header', { class: 'pc-head' },
        c.logoFull && h('img', { src: c.logoFull, alt: c.siteName + ' logo' }),
        h('div', {},
          h('h1', {}, c.siteName + ' – Product Catalogue'),
          h('p', {}, [c.footerSubtitle, c.footerLocation].filter(Boolean).join(', ')),
          h('p', {}, [ct.phone && 'Phone: ' + ct.phone, ct.whatsapp && 'WhatsApp: ' + ct.whatsapp, ct.email].filter(Boolean).join(', ')),
          ct.gst && h('p', {}, 'GSTIN: ' + ct.gst + (ct.established ? ' · Since ' + ct.established : '')))),
      cats().map(x => {
        const list = products().filter(p => p.category === x.id);
        return h('section', { class: 'pc-cat' },
          h('h2', {}, x.name),
          x.description && h('p', {}, x.description),
          list.length
            ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Product'), h('th', {}, 'Brand'), h('th', {}, 'Model'), h('th', {}, 'Details'))),
                h('tbody', {}, list.map(p => h('tr', {}, h('td', {}, p.name), h('td', {}, p.brand || '—'), h('td', {}, p.model || '—'),
                  h('td', {}, [p.specs.filter(s => s.label && s.value).map(s => `${s.label}: ${s.value}`).join('; '), p.variants && 'Variants: ' + String(p.variants).replace(/\n/g, ', ')].filter(Boolean).join(', ') || '—')))))
            : h('p', { class: 'pc-subs' }, x.subcategories.length ? 'Range: ' + x.subcategories.join(', ') : 'Ask us for the full range.'));
      }),
      h('p', { class: 'pc-foot' }, 'Small quantity orders welcome · New distributors supported · Supply across Tamil Nadu. Prices on enquiry.'));
  }

  // ---------- Forms ----------
  const MOBILE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;

  // Builds a validated enquiry form. spec: { id, fields, inputs, buttonText, subject, successTitle, successMessage, before, extra, whatsapp, onSent }
  function enquiryForm(spec) {
    const fields = spec.fields.filter(f => f.show);
    const status = h('div', { class: 'form-status', role: 'status', 'aria-live': 'polite' });
    const conf = k => spec.inputs[k] || {};
    const form = h('form', { class: 'ct-form reveal', novalidate: true },
      h('div', { class: 'form-grid' }, fields.map(f => {
        const o = conf(f.key);
        const id = spec.id + '-' + f.key;
        const req = f.required ? { required: true, 'aria-required': 'true' } : {};
        let input;
        if (o.type === 'select') {
          input = h('select', { id, name: f.key, ...req }, h('option', { value: '' }, 'Please choose…'), o.options.map(x => h('option', { value: x, selected: x === o.value }, x)));
        } else if (o.type === 'textarea') {
          input = h('textarea', { id, name: f.key, rows: o.rows || 3, placeholder: o.placeholder || '', autocomplete: o.autocomplete || 'off', ...req });
          if (o.value) input.value = o.value;
        } else if (o.type === 'radio' || o.type === 'checks') {
          input = h('div', { class: 'choice-row', role: o.type === 'radio' ? 'radiogroup' : 'group', id, 'aria-labelledby': id + '-lbl' }, o.options.map(x =>
            h('label', { class: 'choice' }, h('input', { type: o.type === 'radio' ? 'radio' : 'checkbox', name: f.key, value: x }), h('span', {}, x))));
        } else if (o.type === 'mobile') {
          input = h('input', { id, name: f.key, type: 'tel', inputMode: 'tel', autocomplete: 'tel', placeholder: '10-digit mobile number', ...req });
        } else {
          input = h('input', { id, name: f.key, type: 'text', autocomplete: o.autocomplete || 'off', placeholder: o.placeholder || '', ...req });
        }
        const group = o.type === 'radio' || o.type === 'checks';
        return h('div', { class: 'field' + (o.full ? ' full' : ''), 'data-key': f.key },
          h(group ? 'p' : 'label', group ? { class: 'lbl', id: id + '-lbl' } : { htmlFor: id }, f.label,
            f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : h('span', { class: 'opt' }, ' (optional)')),
          input,
          h('p', { class: 'field-error', id: id + '-err' }));
      })),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'submit-btn' }, spec.buttonText || 'Send Enquiry'),
        spec.whatsapp && waNumber() && h('button', { type: 'button', class: 'btn wa wa-send' }, icon('chat'), 'Send on WhatsApp')),
      h('p', { class: 'form-note' }, 'No payment on the website. We use your details only to reply to your enquiry.'),
      status);

    const value = key => {
      const o = conf(key);
      if (o.type === 'checks') return [...form.querySelectorAll(`[name="${key}"]:checked`)].map(x => x.value).join(', ');
      if (o.type === 'radio') return form.querySelector(`[name="${key}"]:checked`)?.value || '';
      return (form.elements[key]?.value || '').trim();
    };
    const setErr = (key, m) => {
      const wrap = form.querySelector(`.field[data-key="${key}"]`);
      if (!wrap) return;
      wrap.querySelector('.field-error').textContent = m || '';
      wrap.classList.toggle('invalid', !!m);
      wrap.querySelectorAll('input, select, textarea').forEach(el => {
        el.toggleAttribute('aria-invalid', !!m);
        if (m) el.setAttribute('aria-describedby', spec.id + '-' + key + '-err'); else el.removeAttribute('aria-describedby');
      });
    };
    const check = key => {
      const f = fields.find(x => x.key === key);
      if (!f) return true;
      const v = value(key);
      const o = conf(key);
      if (f.required && !v) {
        setErr(key, o.type === 'select' || o.type === 'radio' || o.type === 'checks' ? 'Please choose an option.' : `Please enter your ${f.label.toLowerCase()}.`);
        return false;
      }
      if (o.type === 'mobile' && v && !MOBILE_RE.test(v.replace(/[\s-]/g, ''))) { setErr(key, 'Please enter a valid 10-digit mobile number.'); return false; }
      setErr(key, '');
      return true;
    };
    form.addEventListener('focusout', e => { const k = e.target.name; if (k && !['radio', 'checks'].includes(conf(k).type)) check(k); });
    form.addEventListener('change', e => { const k = e.target.name; if (k && form.querySelector(`.field[data-key="${k}"].invalid`)) check(k); });
    form.addEventListener('input', e => { const k = e.target.name; if (k && form.querySelector(`.field[data-key="${k}"].invalid`)) check(k); });

    const collect = () => {
      const bad = fields.filter(f => !check(f.key));
      const pre = spec.before ? spec.before() : '';
      if (bad.length || pre) {
        status.className = 'form-status error';
        status.textContent = pre || 'Please check the highlighted fields.';
        const first = bad[0] && form.querySelector(`.field[data-key="${bad[0].key}"] input, .field[data-key="${bad[0].key}"] select, .field[data-key="${bad[0].key}"] textarea`);
        if (first) first.focus();
        return null;
      }
      const data = {};
      fields.forEach(f => { const v = value(f.key); if (v) data[f.label] = v; });
      Object.assign(data, spec.extra ? spec.extra() : {});
      return data;
    };
    const asText = (title, data) => `${title} – ${c.siteName} website\n\n` + Object.entries(data).map(([k, v]) => v.includes('\n') ? `${k}:\n${v}` : `${k}: ${v}`).join('\n');

    const success = data => {
      const nameKey = fields.find(f => f.key === 'name')?.label;
      const first = (data[nameKey] || '').split(' ')[0];
      if (spec.onSent) spec.onSent();
      const box = h('div', { class: 'ct-success', tabIndex: -1 },
        icon('check', 'icon round big'),
        h('h3', {}, spec.successTitle),
        h('p', {}, (first ? first + ', ' : '') + spec.successMessage),
        h('button', { type: 'button', class: 'btn outline', onclick: () => render(false) }, 'Send another enquiry'));
      form.replaceWith(box);
      box.focus();
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const data = collect();
      if (!data) return;
      const button = form.querySelector('.submit-btn');
      button.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      const result = await deliverEnquiry(data, asText(spec.subject, data), spec.subject);
      button.disabled = false;
      if (result === 'sent') success(data);
      else if (result === 'handoff') {
        status.className = 'form-status ok';
        status.textContent = c.tabs.enquire.method === 'whatsapp'
          ? 'WhatsApp has opened with your enquiry. Please press Send in WhatsApp to complete it.'
          : 'Your email app has opened with your enquiry. Please press Send to complete it.';
      } else if (result === 'error') {
        status.className = 'form-status error';
        status.textContent = 'Sorry, your enquiry could not be sent right now. Please try again in a moment' + (waNumber() ? ' or send it on WhatsApp.' : '.');
      } else {
        status.className = 'form-status error';
        status.textContent = 'Online enquiries are being set up. Please ' + (waNumber() ? 'use “Send on WhatsApp” or ' : '') + 'contact us directly for now.';
      }
    });

    const waBtn = form.querySelector('.wa-send');
    if (waBtn) waBtn.addEventListener('click', () => {
      const data = collect();
      if (!data) return;
      openExternal(`https://wa.me/${waNumber()}?text=${encodeURIComponent(asText(spec.subject, data))}`);
      status.className = 'form-status ok';
      status.textContent = 'WhatsApp has opened with your enquiry. Please press Send in WhatsApp to complete it.';
    });
    return h('div', { class: 'ct-form-card' }, form);
  }

  // Sends an enquiry using the delivery settings in the Request Quote tab.
  // Returns 'sent' (delivered), 'handoff' (WhatsApp/email app opened), 'error' or 'unset'.
  async function deliverEnquiry(data, text, subject) {
    track('enquiry-sent', 'Enquiry: ' + (subject || 'form'));
    const e = c.tabs.enquire;
    if (e.method === 'form' && /^https:\/\//i.test(e.formUrl)) {
      try {
        const res = await fetch(e.formUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...data, _subject: `${subject} – ${c.siteName}` }),
        });
        return res.ok ? 'sent' : 'error';
      } catch { return 'error'; }
    }
    if (e.method === 'whatsapp' && digits(e.whatsapp)) {
      openExternal(`https://wa.me/${digits(e.whatsapp)}?text=${encodeURIComponent(text)}`);
      return 'handoff';
    }
    if (e.method === 'email' && e.email) {
      location.href = `mailto:${e.email}?subject=${encodeURIComponent(subject + ' from website')}&body=${encodeURIComponent(text)}`;
      return 'handoff';
    }
    return 'unset';
  }

  // Opens WhatsApp in a new tab; falls back to the same tab if pop-ups are blocked.
  function openExternal(url) {
    if (/wa\.me\//.test(url)) track('whatsapp-click', 'WhatsApp chat opened');
    const w = window.open(url, '_blank');
    if (w) w.opener = null; else location.href = url;
  }

  function scrollToId(id) {
    const el = $(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    const first = el.querySelector('form input, form select, form textarea');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 500);
  }

  // ---------- Tamil Nadu map ----------
  // Real map of Tamil Nadu (assets/maps/tamil-nadu.svg, built from Natural Earth data by tools/make-tn-map.py).
  // Towns are placed by latitude / longitude with the same projection.
  const TN_PROJ = { lon0: 75.6, lat0: 13.9, k: 100, cos: Math.cos(10.8 * Math.PI / 180), w: 521, h: 620 };
  const tnXY = (lat, lon) => [(lon - TN_PROJ.lon0) * TN_PROJ.k * TN_PROJ.cos, (TN_PROJ.lat0 - lat) * TN_PROJ.k];
  const AVINASHI = [11.1925, 77.2686];
  // name, lat, lon, label side (r = right, l = left, b = below, a = above)
  const TN_TOWNS = [
    ['Chennai', 13.0827, 80.2707, 'l'], ['Vellore', 12.9165, 79.1325, 'r'], ['Hosur', 12.7409, 77.8253, 'r'],
    ['Salem', 11.6643, 78.1460, 'r'], ['Erode', 11.3410, 77.7172, 'r'], ['Tiruppur', 11.1085, 77.3411, 'b'],
    ['Coimbatore', 11.0168, 76.9558, 'l'], ['Karur', 10.9601, 78.0766, 'b'], ['Tiruchirappalli', 10.7905, 78.7047, 'c'],
    ['Thanjavur', 10.7870, 79.1378, 'r'], ['Dindigul', 10.3673, 77.9803, 'r'], ['Madurai', 9.9252, 78.1198, 'r'],
    ['Tirunelveli', 8.7139, 77.7567, 'r'], ['Nagercoil', 8.1833, 77.4119, 'r'],
  ];
  let mapId = 0;
  function tnMap() {
    const { w, h: H } = TN_PROJ;
    const [ax, ay] = tnXY(...AVINASHI);
    const n = ++mapId, still = reduceMotion();
    let s = `<svg viewBox="0 0 ${w} ${H}" aria-hidden="true" class="tn-overlay"><defs>
      <radialGradient id="tnGlow${n}"><stop offset="0" stop-color="#E8B84A" stop-opacity=".55"/><stop offset="1" stop-color="#E8B84A" stop-opacity="0"/></radialGradient></defs>`;
    s += `<circle cx="${ax}" cy="${ay}" r="70" fill="url(#tnGlow${n})"/>`;
    TN_TOWNS.forEach(([, lat, lon], i) => {
      const [x, y] = tnXY(lat, lon);
      if (Math.hypot(x - ax, y - ay) < 30) return;
      // bend each route towards the middle of the state so it stays over land
      const [cx, cy] = tnXY(10.9, 78.5);
      const opts = [1, -1].map(k => [(ax + x) / 2 + (y - ay) * 0.14 * k, (ay + y) / 2 - (x - ax) * 0.14 * k]);
      const [mx, my] = opts.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy))[0];
      const d = `M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      s += `<path class="route" style="animation-delay:${(i * 0.18).toFixed(2)}s" d="${d}" fill="none" stroke="#C9962F" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round" opacity=".85"/>`;
      if (!still) s += `<circle r="3.2" fill="#45283F" stroke="#fff" stroke-width="1.2"><animateMotion dur="${(3.2 + (i % 4) * 0.6).toFixed(1)}s" begin="${(i * 0.45).toFixed(2)}s" repeatCount="indefinite" path="${d}" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1"/></circle>`;
    });
    TN_TOWNS.forEach(([name, lat, lon, side]) => {
      const [x, y] = tnXY(lat, lon);
      const pos = { r: [x + 8, y + 4, 'start'], l: [x - 8, y + 4, 'end'], b: [x + 2, y + 17, 'start'], a: [x, y - 9, 'middle'], c: [x, y + 19, 'middle'] }[side];
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#fff" stroke="#45283F" stroke-width="2"/>`;
      s += `<text x="${pos[0].toFixed(1)}" y="${pos[1].toFixed(1)}" text-anchor="${pos[2]}" class="tn-town">${name}</text>`;
    });
    s += `<circle class="pulse" cx="${ax}" cy="${ay}" r="12" fill="#E8B84A" fill-opacity=".45"/>`;
    s += `<g class="tn-pin" transform="translate(${ax.toFixed(1)} ${ay.toFixed(1)})"><path d="M0 0c-9-11-14-17-14-25a14 14 0 1 1 28 0c0 8-5 14-14 25z" fill="#45283F" stroke="#F3D27C" stroke-width="2"/><circle cy="-25" r="5.5" fill="#F3D27C"/></g>`;
    s += `<g transform="translate(${(ax - 62).toFixed(1)} ${(ay - 78).toFixed(1)})"><rect width="124" height="36" rx="18" fill="#45283F"/><rect x="1" y="1" width="122" height="34" rx="17" fill="none" stroke="#F3D27C" stroke-opacity=".5"/>
      <text x="62" y="16" text-anchor="middle" class="tn-badge-a">AVINASHI</text><text x="62" y="28" text-anchor="middle" class="tn-badge-b">Our warehouse</text></g>`;
    s += '</svg>';
    const wrap = h('div', { class: 'tn-map', role: 'img', 'aria-label': 'Map of Tamil Nadu showing our warehouse in Avinashi and goods transport to towns across the state' },
      h('img', { src: 'assets/maps/tamil-nadu.svg', alt: '', loading: 'lazy', decoding: 'async', width: w, height: H }));
    wrap.insertAdjacentHTML('beforeend', s);
    return wrap;
  }

  // ---------- Watermark (added automatically to zoomed photos) ----------
  function watermark() {
    const W = c.watermark;
    if (!W.enabled) return null;
    const text = String(W.text || c.siteName || '').trim();
    if (!text) return null;
    const t = esc(text);
    const w = Math.max(260, t.length * 11 + 60);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="150"><g transform="rotate(-24 ${w / 2} 75)" font-family="Manrope, Arial, sans-serif" font-weight="800" font-size="18" text-anchor="middle" letter-spacing="1"><text x="${w / 2}" y="80" fill="white" fill-opacity=".32" stroke="black" stroke-opacity=".18" stroke-width=".6">${t}</text></g></svg>`;
    const el = h('div', { class: 'wm', 'aria-hidden': 'true', style: `background-image:url("data:image/svg+xml,${encodeURIComponent(svg)}")` },
      h('span', { class: 'wm-badge' }, c.logo && h('img', { src: c.logo, alt: '' }), h('span', {}, text)));
    return el;
  }

  // ---------- Photo viewer with zoom (wheel, pinch, double-tap, buttons; drag to pan) ----------
  function openLightbox(pics, start) {
    let dlg = $('lightbox');
    if (!dlg) {
      const zoomBtn = (cls, label, svg) => h('button', { type: 'button', class: 'lb-tool ' + cls, 'aria-label': label, innerHTML: svg });
      dlg = h('dialog', { id: 'lightbox', class: 'lightbox', 'aria-label': 'Photo viewer' },
        h('div', { class: 'lb-stage' }, h('div', { class: 'lb-frame' }, h('img', { alt: '' }), watermark())),
        h('div', { class: 'lb-bar' },
          h('p', { class: 'lb-cap' }),
          h('div', { class: 'lb-tools' },
            zoomBtn('out', 'Zoom out', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/></svg>'),
            h('span', { class: 'lb-level', 'aria-live': 'polite' }, '100%'),
            zoomBtn('in', 'Zoom in', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/></svg>'),
            zoomBtn('reset', 'Fit to screen', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'))),
        h('button', { type: 'button', class: 'lb-close', 'aria-label': 'Close' }, '×'),
        h('button', { type: 'button', class: 'lb-nav prev', 'aria-label': 'Previous photo' }, '‹'),
        h('button', { type: 'button', class: 'lb-nav next', 'aria-label': 'Next photo' }, '›'));
      document.body.append(dlg);
      const stage = dlg.querySelector('.lb-stage'), img = stage.querySelector('.lb-frame');
      const z = dlg._zoom = { s: 1, x: 0, y: 0 };
      const apply = (anim) => {
        img.style.transition = anim ? 'transform .28s cubic-bezier(.2,.7,.2,1)' : 'none';
        img.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
        dlg.classList.toggle('zoomed', z.s > 1.01);
        dlg.querySelector('.lb-level').textContent = Math.round(z.s * 100) + '%';
      };
      const clamp = () => {
        z.s = Math.min(5, Math.max(1, z.s));
        const mx = (img.offsetWidth * (z.s - 1)) / 2, my = (img.offsetHeight * (z.s - 1)) / 2;
        z.x = Math.min(mx, Math.max(-mx, z.x)); z.y = Math.min(my, Math.max(-my, z.y));
      };
      // zoom towards a point on screen
      const zoomAt = (ns, cx, cy, anim) => {
        const r = stage.getBoundingClientRect();
        const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
        const k = Math.min(5, Math.max(1, ns)) / z.s;
        z.x = px - (px - z.x) * k; z.y = py - (py - z.y) * k; z.s *= k;
        clamp(); apply(anim);
      };
      const centre = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      dlg._reset = () => { z.s = 1; z.x = 0; z.y = 0; apply(true); };
      dlg.querySelector('.lb-tool.in').onclick = () => zoomAt(z.s * 1.6, ...centre(), true);
      dlg.querySelector('.lb-tool.out').onclick = () => zoomAt(z.s / 1.6, ...centre(), true);
      dlg.querySelector('.lb-tool.reset').onclick = () => dlg._reset();
      stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(z.s * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, false); }, { passive: false });
      stage.addEventListener('dblclick', e => zoomAt(z.s > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true));
      // pointers: one finger/mouse pans (or swipes when not zoomed), two fingers pinch
      const pts = new Map(); let last = null, pinch = null, swipeX = null, tapT = 0;
      stage.addEventListener('pointerdown', e => {
        stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: z.s }; last = null; }
        else { last = [e.clientX, e.clientY]; swipeX = e.clientX; }
        if (e.pointerType === 'touch' && pts.size === 1) { const now = Date.now(); if (now - tapT < 300) zoomAt(z.s > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true); tapT = now; }
      });
      stage.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && pts.size === 2) {
          const [a, b] = [...pts.values()];
          zoomAt(pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, false);
        } else if (last && z.s > 1.01) {
          z.x += e.clientX - last[0]; z.y += e.clientY - last[1]; last = [e.clientX, e.clientY]; clamp(); apply(false);
        }
      });
      const up = e => {
        pts.delete(e.pointerId);
        if (pts.size < 2) pinch = null;
        if (!pts.size && swipeX !== null && z.s <= 1.01 && Math.abs(e.clientX - swipeX) > 50) dlg.querySelector(e.clientX < swipeX ? '.next' : '.prev').click();
        if (!pts.size) { last = null; swipeX = null; }
      };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.classList.contains('lb-close')) dlg.close(); });
      dlg.addEventListener('close', () => { document.documentElement.classList.remove('lb-open'); });
    }
    let i = start;
    const img = dlg.querySelector('.lb-stage img');
    const show = () => {
      const g = pics[i];
      dlg._reset();
      img.src = g.image;
      img.alt = g.caption || g.category || '';
      dlg.querySelector('.lb-cap').textContent = (g.caption || g.category || '') + (pics.length > 1 && !/ of \d+$/.test(g.caption || '') ? `  ·  ${i + 1} / ${pics.length}` : '');
      dlg.querySelectorAll('.lb-nav').forEach(b => { b.hidden = pics.length < 2; });
    };
    dlg.querySelector('.prev').onclick = () => { i = (i - 1 + pics.length) % pics.length; show(); };
    dlg.querySelector('.next').onclick = () => { i = (i + 1) % pics.length; show(); };
    dlg.onkeydown = e => {
      if (e.key === 'ArrowLeft') dlg.querySelector('.prev').click();
      if (e.key === 'ArrowRight') dlg.querySelector('.next').click();
      if (e.key === '+' || e.key === '=') dlg.querySelector('.lb-tool.in').click();
      if (e.key === '-') dlg.querySelector('.lb-tool.out').click();
      if (e.key === '0') dlg._reset();
    };
    show();
    document.documentElement.classList.add('lb-open');
    if (dlg.showModal) dlg.showModal();
  }

  // ---------- Scroll-driven tool watermarks (per page) ----------
  let maskN = 0;
  const ART = {
    tapeCase: () => `<svg viewBox="0 0 120 120"><rect x="8" y="8" width="104" height="104" rx="28" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="60" cy="60" r="27" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="60" cy="60" r="9" fill="currentColor"/><rect x="100" y="82" width="20" height="24" rx="4" fill="currentColor"/></svg>`,
    spanner: () => { const m = 'msk' + ++maskN; return `<svg viewBox="0 0 240 80"><defs><mask id="${m}"><rect width="240" height="80" fill="#fff"/><rect x="0" y="31" width="38" height="18" rx="3" fill="#000"/><rect x="206" y="32" width="40" height="16" rx="3" fill="#000"/></mask></defs><g mask="url(#${m})" fill="currentColor"><circle cx="36" cy="40" r="32"/><circle cx="206" cy="40" r="27"/><rect x="36" y="29" width="170" height="22" rx="11"/></g><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"><path d="M80 40h80"/></g></svg>`; },
    drill: () => `<svg viewBox="0 0 240 170"><g fill="currentColor"><rect x="18" y="18" width="130" height="56" rx="22"/><rect x="146" y="30" width="30" height="32" rx="7"/><path d="M68 74h36l-8 70H58z"/><rect x="40" y="138" width="88" height="26" rx="8"/><rect x="104" y="80" width="12" height="22" rx="5" opacity=".7"/></g><g class="bit"><rect x="176" y="40" width="58" height="12" rx="3" fill="currentColor" opacity=".85"/><g class="bit-lines" stroke="#fff" stroke-opacity=".6" stroke-width="3"><path d="M184 40l-6 12M196 40l-6 12M208 40l-6 12M220 40l-6 12M232 40l-6 12M244 40l-6 12"/></g></g></svg>`,
    disc: () => `<svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="64" fill="none" stroke="currentColor" stroke-width="8"/><circle cx="70" cy="70" r="46" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 8"/><circle cx="70" cy="70" r="16" fill="currentColor"/><g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M70 10v22M70 108v22M10 70h22M108 70h22M28 28l15 15M97 97l15 15M28 112l15-15M97 43l15-15"/></g></svg>`,
    nut: () => `<svg viewBox="0 0 120 120"><path fill="currentColor" fill-rule="evenodd" d="M60 6l47 27v54l-47 27-47-27V33zM60 38a22 22 0 1 0 0 44a22 22 0 1 0 0-44z"/></svg>`,
    bolt: () => `<svg viewBox="0 0 80 220"><path fill="currentColor" d="M10 10h60v40H10z"/><rect x="24" y="50" width="32" height="160" rx="4" fill="currentColor"/><g stroke="#fff" stroke-opacity=".5" stroke-width="3"><path d="M24 80l32-8M24 96l32-8M24 112l32-8M24 128l32-8M24 144l32-8M24 160l32-8M24 176l32-8M24 192l32-8"/></g></svg>`,
    screwdriver: () => `<svg viewBox="0 0 260 60"><rect x="6" y="12" width="96" height="36" rx="16" fill="currentColor"/><rect x="100" y="24" width="130" height="12" rx="4" fill="currentColor" opacity=".85"/><path d="M230 22h22l6 8-6 8h-22z" fill="currentColor"/></svg>`,
    hammer: () => `<svg viewBox="0 0 220 220"><rect x="98" y="60" width="24" height="150" rx="10" fill="currentColor" opacity=".85"/><path d="M40 20h110l30 16v30H150v-8H40z" fill="currentColor"/></svg>`,
    roller: () => `<svg viewBox="0 0 200 220"><rect x="10" y="10" width="160" height="52" rx="24" fill="currentColor"/><path d="M170 36h16v56H96v40" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/><rect x="84" y="128" width="24" height="86" rx="10" fill="currentColor"/></svg>`,
    truck: () => `<svg viewBox="0 0 260 130"><g fill="currentColor"><rect x="6" y="10" width="160" height="86" rx="8"/><path d="M166 36h46l38 36v24H166z"/><circle cx="52" cy="104" r="20"/><circle cx="206" cy="104" r="20"/></g><g fill="#fff" fill-opacity=".55"><circle cx="52" cy="104" r="8"/><circle cx="206" cy="104" r="8"/><rect x="182" y="46" width="30" height="20" rx="4"/></g></svg>`,
    box: () => `<svg viewBox="0 0 140 140"><path fill="currentColor" d="M70 8l60 30v66l-60 30-60-30V38z" opacity=".9"/><path d="M10 38l60 30 60-30M70 68v66" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/></svg>`,
    sprout: () => `<svg viewBox="0 0 160 200"><path d="M80 196V86" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="M80 100c0-46 28-74 72-74 0 44-28 74-72 74z" fill="currentColor"/><path d="M80 120C80 84 58 62 10 62c0 36 24 58 70 58z" fill="currentColor" opacity=".8"/></svg>`,
    chat: () => `<svg viewBox="0 0 160 150"><path fill="currentColor" d="M20 10h120a12 12 0 0 1 12 12v74a12 12 0 0 1-12 12H62l-34 30v-30h-8A12 12 0 0 1 8 96V22a12 12 0 0 1 12-12z"/><g fill="#fff" fill-opacity=".55"><circle cx="50" cy="60" r="9"/><circle cx="80" cy="60" r="9"/><circle cx="110" cy="60" r="9"/></g></svg>`,
    clipboard: () => `<svg viewBox="0 0 140 180"><rect x="10" y="20" width="120" height="152" rx="14" fill="currentColor"/><rect x="40" y="6" width="60" height="30" rx="8" fill="currentColor"/><g stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"><path d="M34 70h72M34 100h72M34 130h46"/></g></svg>`,
    helmet: () => `<svg viewBox="0 0 180 140"><path d="M20 104c0-46 30-80 70-80s70 34 70 80z" fill="currentColor"/><path d="M90 24v80M60 34c-8 20-10 44-10 70M120 34c8 20 10 44 10 70" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="6"/><rect x="6" y="100" width="168" height="18" rx="9" fill="currentColor"/></svg>`,
    lock: () => `<svg viewBox="0 0 140 180"><path d="M36 76V50a34 34 0 0 1 68 0v26" fill="none" stroke="currentColor" stroke-width="14"/><rect x="12" y="74" width="116" height="98" rx="16" fill="currentColor"/><circle cx="70" cy="116" r="12" fill="#fff" fill-opacity=".55"/></svg>`,
    pipe: () => `<svg viewBox="0 0 240 160"><path d="M10 50h120a40 40 0 0 1 40 40v60" fill="none" stroke="currentColor" stroke-width="28"/><rect x="60" y="28" width="22" height="44" rx="4" fill="currentColor"/><rect x="148" y="112" width="44" height="22" rx="4" fill="currentColor"/></svg>`,
  };
  const DECOR = {
    home: ['tape', ['spanner', 'l', 22, 'spin'], ['drill', 'r', 46, 'drill'], ['disc', 'l', 64, 'spinfast'], ['nut', 'r', 78, 'spin'], ['hammer', 'l', 90, 'sway']],
    'power-tools': [['drill', 'r', 30, 'drill'], ['disc', 'l', 55, 'spinfast'], ['bolt', 'r', 80, 'float']],
    'hand-tools': ['tape', ['spanner', 'l', 40, 'spin'], ['screwdriver', 'r', 68, 'turn'], ['hammer', 'l', 88, 'sway']],
    abrasives: [['disc', 'r', 28, 'spinfast'], ['disc', 'l', 60, 'spinrev'], ['nut', 'r', 85, 'spin']],
    rollers: [['roller', 'r', 24, 'roll']],
    paint: [['roller', 'r', 24, 'roll'], ['box', 'l', 70, 'float']],
    'adhesives-plumbing': [['pipe', 'r', 30, 'float'], ['bolt', 'l', 62, 'float'], ['nut', 'r', 85, 'spin']],
    'hardware-cleaning': [['nut', 'r', 26, 'spin'], ['bolt', 'l', 52, 'float'], ['lock', 'r', 78, 'sway']],
    machineries: [['disc', 'r', 30, 'spinfast'], ['drill', 'l', 62, 'drill'], ['nut', 'r', 86, 'spin']],
    products: [['drill', 'r', 30, 'drill'], ['spanner', 'l', 58, 'spin'], ['disc', 'r', 84, 'spinfast']],
    about: [['truck', 'b', 0, 'drive'], ['box', 'r', 30, 'float'], ['box', 'l', 60, 'float']],
    companies: [['spanner', 'r', 30, 'spin'], ['nut', 'l', 62, 'spin']],
    distributor: [['sprout', 'r', 30, 'grow'], ['box', 'l', 58, 'float'], ['truck', 'b', 0, 'drive']],
    gallery: [['box', 'r', 30, 'float'], ['truck', 'b', 0, 'drive']],
    contact: [['chat', 'r', 26, 'float'], ['truck', 'b', 0, 'drive'], ['nut', 'l', 70, 'spin']],
    enquire: [['clipboard', 'r', 28, 'float'], ['box', 'l', 64, 'float']],
  };

  function renderDecor(id, params, rest) {
    let layer = $('decor');
    if (!layer) { layer = h('div', { id: 'decor', class: 'decor', 'aria-hidden': 'true' }); document.body.prepend(layer); }
    const key = id === 'products' && !rest.length && params.get('cat') ? params.get('cat') : id;
    const set = DECOR[key] || DECOR[id] || [];
    document.body.dataset.page = key;
    layer.innerHTML = '';
    set.forEach((item, i) => {
      if (item === 'tape') {
        layer.append(h('div', { class: 'dk dk-tape' }, h('span', { class: 'dk-tape-case', html: '' }), h('span', { class: 'dk-tape-blade' }, h('span', { class: 'dk-tape-hook' }))));
        layer.lastChild.firstChild.innerHTML = ART.tapeCase();
        return;
      }
      const [art, side, top, motion] = item;
      const el = h('div', { class: `dk dk-${art} side-${side} m-${motion}`, style: `--top:${top}vh; --i:${i}` });
      el.innerHTML = ART[art]();
      layer.append(el);
    });
  }

  // root CSS variables for scroll position; 'scrolling' class while the page moves
  let scrollIdle;
  function scrollVars() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const r = document.documentElement.style;
    r.setProperty('--sy', String(Math.round(scrollY)));
    r.setProperty('--sp', (Math.min(1, scrollY / max)).toFixed(4));
    document.documentElement.classList.add('is-scrolling');
    clearTimeout(scrollIdle);
    scrollIdle = setTimeout(() => document.documentElement.classList.remove('is-scrolling'), 160);
  }

  // ---------- Premium motion ----------
  const fancy = () => !reduceMotion();
  const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Numbers count up when they scroll into view
  function countUp(root) {
    const els = root.querySelectorAll('.count[data-to]');
    if (!fancy() || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = +el.dataset.to, t0 = performance.now(), dur = 1400;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = String(Math.round(to * e)) + (k >= 1 ? (el.dataset.suffix || '') : ''); // exact figure; '+' only where the owner gave it
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    }), { threshold: .4 });
    els.forEach(e => io.observe(e));
  }

  // Subtle 3D tilt on cards under the mouse
  function tilt(root) {
    if (!fancy() || !finePointer()) return;
    root.querySelectorAll('.cat-card, .prod-card, .brand-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 6 + 'deg');
        card.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 6 + 'deg');
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }

  // Scroll progress line + gentle depth on the hero photos
  let ticking = false;
  function onScrollFx() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollVars();
      const bar = $('scrollBar');
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      if (fancy() && innerWidth >= 980) {
        document.querySelectorAll('.hero-media .hm').forEach((m, i) => {
          const r = m.getBoundingClientRect();
          const off = (r.top + r.height / 2 - innerHeight / 2) * (i === 0 ? -.05 : .07);
          m.style.translate = `0 ${off.toFixed(1)}px`;
        });
      }
    });
  }

  // ---------- Animations, SEO ----------
  let observer;
  function reveal(root) {
    const els = root.querySelectorAll('.reveal');
    if (reduceMotion() || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); observer.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => observer.observe(e));
    // stagger siblings in grids so they flow in one after another
    root.querySelectorAll('.cat-grid, .ab-cards, .prod-grid, .brand-grid, .ct-cards, .range-grid, .review-grid, .howto-steps, .steps, .gal-grid').forEach(g =>
      [...g.children].forEach((el, i) => el.style.setProperty('--i', i % 8)));
  }

  let defaultDescription = '';
  function setMeta(id, rest, params) {
    const t = id && c.tabs[id];
    const title = pageMeta?.title || (!t ? c.siteName : (t.seoTitle || (id === enabledTabs()[0] ? c.siteName : `${t.label} – ${c.siteName}`)));
    document.title = title;
    const meta = (attr, name, value) => {
      let m = document.head.querySelector(`meta[${attr}="${name}"]`);
      if (!m) { m = h('meta', {}); m.setAttribute(attr, name); document.head.append(m); }
      m.setAttribute('content', value);
    };
    const desc = pageMeta?.description || (t && t.metaDescription) || defaultDescription;
    meta('name', 'description', desc);
    meta('property', 'og:title', title);
    meta('property', 'og:description', desc);
    const base = String(c.seo.siteUrl || '').trim();
    if (/^https?:\/\//.test(base) && id) {
      const url = base.replace(/\/?$/, '/') + routeToPath(c, id, rest, params);
      let link = document.head.querySelector('link[rel="canonical"]');
      if (!link) { link = h('link', { rel: 'canonical' }); document.head.append(link); }
      link.href = url;
      meta('property', 'og:url', url);
    }
  }

  function setSchema(slot, data) {
    const id = 'ld-' + slot;
    let s = $(id);
    if (!data) { if (s) s.remove(); return; }
    if (!s) { s = h('script', { id, type: 'application/ld+json' }); document.head.append(s); }
    s.textContent = JSON.stringify(data);
  }

  function addBusinessSchema() {
    const ct = c.tabs.contact;
    const data = {
      '@context': 'https://schema.org', '@type': 'HardwareStore', name: c.siteName,
      description: 'Wholesale trading and distribution of machineries, hand tools, power tools, abrasives, rollers and paint across Tamil Nadu.',
      address: postalAddress(ct.address),
      areaServed: 'Tamil Nadu',
    };
    if (ct.phone) data.telephone = ct.phone;
    if (ct.email) data.email = ct.email;
    if (ct.openingHours) data.openingHours = ct.openingHours;
    if (ct.gst) data.taxID = ct.gst;
    if (ct.mapLink) data.hasMap = ct.mapLink;
    if (socialLinks().length) data.sameAs = socialLinks().map(([u]) => u);
    if (ct.established) data.foundingDate = String(ct.established);
    if (ct.owner) data.founder = { '@type': 'Person', name: ct.owner };
    if (c.logoFull || c.logo) data.logo = new URL(c.logoFull || c.logo, location.href).href;
    setSchema('business', data);
  }

  // ---------- Router ----------
  function render(scroll) {
    setTimeout(trackPage, 0);
    const { id, rest, params } = route();
    setMenu(false);
    document.querySelectorAll('#navLinks a, .hdr-quote').forEach(a => {
      if (a.dataset.tab === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    ['searchDlg', 'lightbox'].forEach(d => { const el = $(d); if (el && el.open) el.close(); });
    pageMeta = null;
    setSchema('page', null);
    setSchema('faq', null);

    destroySlider();
    const showSlider = (c.slider.showOn === 'all' && !rest.length && !params.get('print')) || (id === enabledTabs()[0] && !rest.length);
    destroySlider = showSlider ? SiteSlider($('slider'), c.slider) : (($('slider').hidden = true), () => {});

    const main = $('page');
    main.innerHTML = '';
    document.body.classList.toggle('printing', !!params.get('print'));
    if (!id) {
      main.append(h('section', { class: 'hero' }, h('h1', {}, c.siteName), h('p', {}, 'Coming soon.')));
      setMeta(null);
      return;
    }
    main.append(...[pages[id](c.tabs[id], params, rest)].flat().filter(Boolean));
    setMeta(id, rest, params);
    main.querySelectorAll('section h2, .faq-wrap h2').forEach(h2 => { const sec = h2.closest('section'); if (sec && !sec.id) sec.id = 'sec-' + slug(h2.textContent); });
    reveal(main);
    renderDecor(id, params, rest);
    countUp(main);
    tilt(main);
    onScrollFx();
    updateCartBadges();
    if (params.get('sec')) jumpToSection();
    else if (scroll) window.scrollTo({ top: 0 });
  }

  async function start() {
    defaultDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    try {
      // Published pages carry the content inline (no extra download); the plain index.html fetches it
      c = normalize(window.SITE_CONTENT || await (await fetch('content.json', { cache: 'no-store' })).json());
    } catch {
      c = normalize({});
    }
    loadCart();
    analyticsInit();
    addBusinessSchema();
    SiteTicker($('ticker'), c.ticker);
    renderHeader();
    render(false);
    window.addEventListener('hashchange', () => {
      if (document.startViewTransition && fancy()) document.startViewTransition(() => render(true));
      else render(true);
    });
    document.body.append(h('div', { id: 'scrollBar', class: 'scroll-bar', 'aria-hidden': 'true' }));
    window.addEventListener('scroll', onScrollFx, { passive: true });
    window.addEventListener('resize', onScrollFx, { passive: true });
    // Photos can't be saved with right-click, drag-and-drop or long-press (they can still be zoomed in the viewer)
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('img, .mc-photo, .pd-media, .ab-tile, .gal-tile, .lb-stage, #slider')) e.preventDefault(); });
    document.addEventListener('dragstart', e => { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
    // Any image that fails to load quietly shows the soft background instead of a broken icon
    document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') e.target.classList.add('img-broken'); }, true);
    const hdr = $('siteHeader');
    const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    window.addEventListener('storage', e => { if (e.key === CART_KEY) { loadCart(); updateCartBadges(); } });
    $('navToggle').addEventListener('click', () => setMenu(!$('siteHeader').classList.contains('open')));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') setMenu(false);
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    });
  }

  start();

  // Offline cache for instant repeat visits (published site only, never on the plain preview)
  if ('serviceWorker' in navigator && window.SITE_CONTENT && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register(document.baseURI.replace(/[^/]*$/, '') + 'sw.js').catch(() => {}));
  }
})();
