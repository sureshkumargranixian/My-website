// Renders the public site from content.json.
(function () {
  const { normalize, safeLink, h } = window.SiteDefaults;
  const $ = id => document.getElementById(id);
  let c;
  let destroySlider = () => {};

  const pre = (text, cls = '') => (text ? h('p', { class: 'pre ' + cls }, text) : null);
  const digits = s => String(s || '').replace(/[^\d]/g, '');
  const linkAttrs = (url, newTab) => {
    const href = safeLink(url);
    return href ? { href, target: newTab ? '_blank' : null, rel: newTab ? 'noopener noreferrer' : null } : null;
  };
  const enabledTabs = () => c.tabOrder.filter(id => c.tabs[id].enabled);

  function route() {
    const [id, query] = location.hash.replace(/^#\/?/, '').split('?');
    const tabs = enabledTabs();
    return { id: tabs.includes(id) ? id : tabs[0], params: new URLSearchParams(query || '') };
  }

  // ---------- Header & footer ----------
  function renderHeader() {
    const brand = $('brand');
    brand.innerHTML = '';
    if (c.logo) brand.append(h('img', { src: c.logo, alt: '' }));
    brand.append(h('span', {}, c.siteName));

    const nav = $('navLinks');
    nav.innerHTML = '';
    enabledTabs().forEach(id => {
      nav.append(h('li', {}, h('a', { href: '#/' + id, 'data-tab': id, class: id === 'enquire' ? 'nav-cta' : null }, c.tabs[id].label)));
    });
    $('navToggle').hidden = enabledTabs().length < 2;
    renderFooter();
    renderFloat();
  }

  function renderFooter() {
    const ct = c.tabs.contact;
    const wa = digits(ct.whatsapp);
    const contactLines = [
      ct.address && h('li', {}, icon('pin'), h('span', { class: 'pre' }, ct.address)),
      ct.phone && h('li', {}, icon('phone'), h('a', { href: 'tel:' + ct.phone.replace(/[^\d+]/g, '') }, ct.phone)),
      ct.email && h('li', {}, icon('mail'), h('a', { href: 'mailto:' + ct.email }, ct.email)),
      wa && h('li', {}, icon('chat'), h('a', { href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener' }, 'WhatsApp ' + ct.whatsapp)),
    ].filter(Boolean);
    const f = $('footer');
    f.innerHTML = '';
    f.append(
      h('div', { class: 'ft-inner' },
        h('div', { class: 'ft-brand' },
          h('a', { class: 'ft-logo', href: '#/' }, c.logo && h('img', { src: c.logo, alt: '' }), h('span', {}, c.siteName)),
          c.footerText && h('p', {}, c.footerText)),
        h('nav', { class: 'ft-col', 'aria-label': 'Footer' },
          h('h2', {}, 'Quick links'),
          h('ul', {}, enabledTabs().map(id => h('li', {}, h('a', { href: '#/' + id }, c.tabs[id].label))))),
        ct.enabled && contactLines.length && h('div', { class: 'ft-col' },
          h('h2', {}, c.tabs.contact.label),
          h('ul', { class: 'ft-contact' }, contactLines))),
      h('div', { class: 'ft-bottom' },
        h('span', {}, `© ${new Date().getFullYear()} ${c.siteName}. All rights reserved.`),
        h('a', { href: 'admin/' }, 'Admin')));
  }

  // Floating WhatsApp button (only when a number is set)
  function renderFloat() {
    const wa = digits(c.tabs.contact.whatsapp);
    let b = $('waFloat');
    if (!wa) { if (b) b.remove(); return; }
    if (!b) { b = h('a', { id: 'waFloat', class: 'wa-float', target: '_blank', rel: 'noopener', 'aria-label': 'Chat on WhatsApp' }); document.body.append(b); }
    b.href = 'https://wa.me/' + wa;
    b.innerHTML = '';
    b.append(icon('chat'));
  }

  function setMenu(open) {
    $('siteHeader').classList.toggle('open', open);
    $('navToggle').setAttribute('aria-expanded', String(open));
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
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.2" cy="9" r="2.5"/><path d="M16.5 14.1c2.6.3 4.5 2.4 4.5 5"/>',
  };
  function icon(name, cls = 'icon') {
    const span = h('span', { class: cls, 'aria-hidden': 'true' });
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.check}</svg>`;
    return span;
  }
  const paragraphs = text => String(text || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const btn = (text, href, cls) => text && h('a', { class: 'btn ' + cls, href: safeLink(href) || '#/contact' }, text);

  // ---------- Pages ----------
  const pages = {
    about(t) {
      const { hero, who, why, infra, philosophy: ph, cta } = t;
      const out = [];

      if (hero.show) {
        const parts = String(hero.subheading || '').split('|').map(x => x.trim()).filter(Boolean);
        out.push(h('section', { class: 'ab-hero', style: hero.image ? `background-image:url("${encodeURI(hero.image).replace(/"/g, '%22')}")` : null },
          h('div', { class: 'ab-wrap ab-hero-inner' },
            h('h1', { class: 'reveal' }, t.title),
            parts.length && h('p', { class: 'ab-sub reveal' }, parts.map((x, i) => [i ? h('span', { class: 'sep', 'aria-hidden': 'true' }, '•') : null, h('span', {}, x)])),
            hero.description && h('p', { class: 'ab-lead reveal' }, hero.description),
            h('div', { class: 'reveal' }, btn(hero.buttonText, hero.buttonLink, 'gold lg')))));
        const badges = hero.badges.filter(b => b.text);
        if (badges.length) {
          out.push(h('div', { class: 'ab-wrap' }, h('ul', { class: 'ab-promise reveal' },
            badges.map(b => h('li', {}, icon(b.icon, 'icon round'), h('span', {}, b.text))))));
        }
      }

      if (who.show) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap ab-two' },
          h('div', { class: 'ab-text reveal' },
            h('p', { class: 'ab-eyebrow' }, 'Who we are'),
            h('h2', {}, who.heading),
            paragraphs(who.body).map(p => p.startsWith('!')
              ? h('p', { class: 'ab-callout' }, icon('star', 'icon'), h('span', {}, p.slice(1).trim()))
              : h('p', {}, p))),
          who.image && h('figure', { class: 'ab-photo reveal' },
            h('img', { src: who.image, alt: who.imageAlt || '', loading: 'lazy' }),
            who.caption && h('figcaption', {}, icon('pin', 'icon'), who.caption)))));
      }

      if (why.show && why.cards.length) {
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          h('p', { class: 'ab-eyebrow center' }, 'Why choose us'),
          h('h2', { class: 'center reveal' }, why.heading),
          h('div', { class: 'ab-cards' }, why.cards.filter(c => c.title).map(c =>
            h('article', { class: 'ab-card reveal' + (c.featured ? ' featured' : '') },
              c.featured && h('span', { class: 'ab-tag' }, 'Highlight'),
              icon(c.icon, 'icon round'),
              h('h3', {}, c.title),
              c.text && h('p', {}, c.text)))))));
      }

      if (infra.show) {
        const pics = infra.gallery.filter(g => g.image);
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          h('p', { class: 'ab-eyebrow center' }, 'Our infrastructure'),
          h('h2', { class: 'center reveal' }, infra.heading),
          h('div', { class: 'ab-narrow reveal' }, paragraphs(infra.body).map(p => h('p', {}, p))),
          pics.length && h('div', { class: 'ab-gallery' }, pics.map((g, i) =>
            h('button', { type: 'button', class: 'ab-tile reveal', 'data-i': i, 'aria-label': 'View larger: ' + (g.caption || 'photo') },
              h('img', { src: g.image, alt: g.caption || '', loading: 'lazy' }),
              g.caption && h('span', { class: 'ab-cap' }, g.caption)))))));
        if (pics.length) queueMicrotask(() => setupLightbox(pics));
      }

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
            btn(cta.buttonText, cta.buttonLink, 'gold lg')))));
      }
      return h('div', { class: 'about' }, out);
    },

    home(t) {
      const tabOn = id => c.tabs[id].enabled;
      const products = c.tabs.products.items.filter(p => p.name || p.image).slice(0, Math.max(1, +t.productCount || 3));
      const companies = c.tabs.companies.items.filter(x => x.name || x.logo);
      const highlights = t.highlights.filter(x => x.text);
      const out = [];

      out.push(h('section', { class: 'home-intro' }, h('div', { class: 'ab-wrap center' },
        t.eyebrow && h('p', { class: 'ab-eyebrow center reveal' }, t.eyebrow),
        h('h1', { class: 'reveal' }, t.title || c.siteName),
        t.subtitle && h('p', { class: 'home-sub reveal' }, t.subtitle),
        (t.buttonText || t.button2Text) && h('div', { class: 'btn-row reveal' },
          btn(t.buttonText, t.buttonLink, 'gold lg'), btn(t.button2Text, t.button2Link, 'outline lg')))));

      if (highlights.length) {
        out.push(h('div', { class: 'ab-wrap' }, h('ul', { class: 'ab-promise home-promise reveal' },
          highlights.map(b => h('li', {}, icon(b.icon, 'icon round'), h('span', {}, b.text))))));
      }

      if (t.about || t.sections.length) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          t.about && h('div', { class: 'home-about reveal' },
            t.aboutTitle && h('h2', {}, t.aboutTitle),
            paragraphs(t.about).map(p => h('p', {}, p)),
            tabOn('about') && t.aboutLinkText && h('a', { class: 'text-link', href: '#/about' }, t.aboutLinkText, icon('arrow'))),
          t.sections.length && h('div', { class: 'home-sections' }, t.sections.map(s =>
            h('section', { class: 'ab-card reveal' }, s.title && h('h3', {}, s.title), pre(s.body)))))));
      }

      if (t.showProducts && tabOn('products') && products.length) {
        out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap' },
          h('div', { class: 'sec-head reveal' },
            h('h2', {}, t.productsHeading || c.tabs.products.label),
            h('a', { class: 'text-link', href: '#/products' }, 'View all', icon('arrow'))),
          h('div', { class: 'cards' }, products.map(productCard)))));
      }

      if (t.showCompanies && tabOn('companies') && companies.length) {
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' },
          h('div', { class: 'sec-head reveal' },
            h('h2', {}, t.companiesHeading || c.tabs.companies.label),
            h('a', { class: 'text-link', href: '#/companies' }, 'View all', icon('arrow'))),
          h('ul', { class: 'logo-strip reveal' }, companies.map(x => h('li', { title: x.name || '' },
            x.logo ? h('img', { src: x.logo, alt: x.name || '', loading: 'lazy' }) : h('span', {}, x.name)))))));
      }

      if (t.cta.show && t.cta.heading) {
        out.push(h('section', { class: 'ab-philosophy home-cta' }, h('div', { class: 'ab-wrap ab-narrow center' },
          h('h2', { class: 'reveal' }, t.cta.heading),
          t.cta.text && h('p', { class: 'reveal' }, t.cta.text),
          h('div', { class: 'reveal' }, btn(t.cta.buttonText, t.cta.buttonLink, 'gold lg')))));
      }
      return h('div', { class: 'about home' }, out);
    },

    products(t) {
      const items = t.items.filter(p => p.name || p.image);
      return page(t,
        items.length
          ? h('div', { class: 'cards' }, items.map(productCard))
          : h('p', { class: 'muted' }, 'Products will be listed here soon.'));
    },

    companies(t) {
      const items = t.items.filter(x => x.name || x.logo);
      return page(t,
        items.length
          ? h('div', { class: 'cards' }, items.map(x => {
              const link = linkAttrs(x.link, x.newTab);
              return h('article', { class: 'item-card' },
                x.logo && h('div', { class: 'logo-box' }, h('img', { src: x.logo, alt: x.name ? x.name + ' logo' : '', loading: 'lazy' })),
                h('div', { class: 'item-body' },
                  x.name && h('h2', {}, x.name),
                  pre(x.description),
                  link && h('div', { class: 'item-actions' }, h('a', { class: 'btn secondary', ...link }, 'Visit website'))));
            }))
          : h('p', { class: 'muted' }, 'Coming soon.'));
    },

    enquire(t, params) {
      const msg = h('p', { class: 'msg', role: 'status' });
      const products = c.tabs.products.items.map(p => p.name).filter(Boolean);
      const fields = t.fields.filter(f => f.show);

      const form = h('form', { class: 'card enquiry-form' },
        h('div', { class: 'form-grid' }, fields.map(f => {
          const id = 'enq-' + f.key;
          let input;
          if (f.key === 'message') {
            input = h('textarea', { id, name: f.key, required: f.required, rows: 5 });
          } else if (f.key === 'product' && products.length) {
            input = h('select', { id, name: f.key, required: f.required },
              h('option', { value: '' }, 'Select…'),
              products.map(n => h('option', { value: n }, n)),
              h('option', { value: 'Other' }, 'Other'));
          } else {
            const type = { email: 'email', phone: 'tel' }[f.key] || 'text';
            const auto = { name: 'name', email: 'email', phone: 'tel' }[f.key];
            input = h('input', { id, name: f.key, type, required: f.required, autocomplete: auto || 'off' });
          }
          if (f.key === 'product' && params.get('product')) input.value = params.get('product');
          return h('div', { class: 'field' + (f.key === 'message' ? ' full' : '') },
            h('label', { htmlFor: id }, f.label + (f.required ? ' *' : '')), input);
        })),
        h('div', { class: 'row' }, h('button', { type: 'submit' }, t.buttonText || 'Send')),
        msg);

      form.addEventListener('submit', async e => {
        e.preventDefault();
        const data = {};
        fields.forEach(f => { data[f.label] = form.elements[f.key].value.trim(); });
        const text = 'New enquiry from website\n\n' +
          Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
        const show = (m, err) => { msg.textContent = m; msg.className = 'msg' + (err ? ' error' : ''); };

        if (t.method === 'whatsapp' && digits(t.whatsapp)) {
          const url = `https://wa.me/${digits(t.whatsapp)}?text=${encodeURIComponent(text)}`;
          if (!window.open(url, '_blank', 'noopener')) location.href = url;
          show('WhatsApp has opened with your enquiry. Please press Send there.');
        } else if (t.method === 'email' && t.email) {
          location.href = `mailto:${t.email}?subject=${encodeURIComponent('Enquiry from website')}&body=${encodeURIComponent(text)}`;
          show('Your email app has opened with your enquiry. Please press Send there.');
        } else if (t.method === 'form' && /^https:\/\//i.test(t.formUrl)) {
          const btn = form.querySelector('button[type=submit]');
          btn.disabled = true;
          show('Sending…');
          try {
            const res = await fetch(t.formUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(data),
            });
            if (!res.ok) throw new Error();
            form.reset();
            show(t.successMessage || 'Thank you!');
          } catch {
            show('Sorry, your enquiry could not be sent. Please try again or contact us directly.', true);
          } finally {
            btn.disabled = false;
          }
        } else {
          show('Enquiries are not set up yet. Please contact us directly.', true);
        }
      });
      const ct = c.tabs.contact;
      const wa = digits(ct.whatsapp);
      const points = t.sidePoints.filter(x => x.text);
      const side = (t.sideHeading || points.length || ct.phone || wa) && h('aside', { class: 'side-panel' },
        t.sideHeading && h('h2', {}, t.sideHeading),
        points.length && h('ul', { class: 'tick-list' }, points.map(x => h('li', {}, icon(x.icon || 'check'), h('span', {}, x.text)))),
        (ct.phone || wa) && h('div', { class: 'side-contact' },
          h('p', {}, 'Prefer to talk?'),
          ct.phone && h('a', { class: 'btn gold', href: 'tel:' + ct.phone.replace(/[^\d+]/g, '') }, icon('phone'), 'Call ' + ct.phone),
          wa && h('a', { class: 'btn outline-light', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener' }, icon('chat'), 'WhatsApp us')));
      return page(t, h('div', { class: 'enquire-layout' + (side ? '' : ' single') }, form, side));
    },

    contact(t) {
      const wa = digits(t.whatsapp);
      const info = [
        ['Address', t.address, null, 'pin'],
        ['Phone', t.phone, t.phone && 'tel:' + t.phone.replace(/[^\d+]/g, ''), 'phone'],
        ['Email', t.email, t.email && 'mailto:' + t.email, 'mail'],
        ['WhatsApp', t.whatsapp, wa && 'https://wa.me/' + wa, 'chat'],
        ['Opening hours', t.hours, null, 'clock'],
      ].filter(([, v]) => v);

      let mapSrc = '';
      if (t.showMap) {
        if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(t.mapUrl)) mapSrc = t.mapUrl;
        else if (t.address) mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(t.address)}&output=embed`;
      }
      return page(t,
        info.length && h('div', { class: 'info-grid' }, info.map(([label, value, href, ic]) =>
          h('div', { class: 'card info' }, icon(ic, 'icon round'), h('h2', {}, label),
            href ? h('a', { href, target: label === 'WhatsApp' ? '_blank' : null, rel: 'noopener' }, value) : pre(value)))),
        mapSrc && h('div', { class: 'map' }, h('iframe', {
          src: mapSrc, title: 'Map', loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true,
        })));
    },
  };

  // Gallery: click a photo to see it larger.
  function setupLightbox(pics) {
    const tiles = document.querySelectorAll('.ab-tile');
    if (!tiles.length) return;
    let dlg = $('lightbox');
    if (!dlg) {
      dlg = h('dialog', { id: 'lightbox', class: 'lightbox' },
        h('img', { alt: '' }), h('p', {}),
        h('button', { type: 'button', class: 'lb-close', 'aria-label': 'Close' }, '×'));
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.classList.contains('lb-close')) dlg.close(); });
      document.body.append(dlg);
    }
    tiles.forEach(tile => tile.addEventListener('click', () => {
      const g = pics[+tile.dataset.i];
      dlg.querySelector('img').src = g.image;
      dlg.querySelector('img').alt = g.caption || '';
      dlg.querySelector('p').textContent = g.caption || '';
      if (dlg.showModal) dlg.showModal(); else window.open(g.image, '_blank');
    }));
  }

  // Fade sections in as they scroll into view.
  let observer;
  function reveal(root) {
    const els = root.querySelectorAll('.reveal');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); observer.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => observer.observe(e));
  }

  // Page title and description for search engines and link previews.
  let defaultDescription = '';
  function setMeta(id) {
    const t = id && c.tabs[id];
    document.title = !t ? c.siteName
      : (t.seoTitle || (id === enabledTabs()[0] ? c.siteName : `${t.label} – ${c.siteName}`));
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = h('meta', { name: 'description' }); document.head.append(m); }
    m.setAttribute('content', (t && t.metaDescription) || defaultDescription);
  }

  function page(t, ...body) {
    return h('div', { class: 'brand-page' },
      h('header', { class: 'page-head' }, h('div', { class: 'page-head-inner' },
        h('p', { class: 'crumb' }, h('a', { href: '#/' }, c.tabs[enabledTabs()[0]]?.label || 'Home'), h('span', { 'aria-hidden': 'true' }, ' / '), t.label),
        h('h1', {}, t.title || t.label),
        pre(t.intro, 'lead'))),
      h('div', { class: 'page' }, body));
  }

  function productCard(p) {
    const canEnquire = c.tabs.products.enquireButton && c.tabs.enquire.enabled;
    const link = linkAttrs(p.link, p.newTab);
    return h('article', { class: 'item-card' },
      p.image && h('div', { class: 'item-media' }, h('img', { class: 'item-img', src: p.image, alt: p.name || '', loading: 'lazy' })),
      h('div', { class: 'item-body' },
        p.name && h('h3', {}, p.name),
        p.price && h('p', { class: 'price' }, p.price),
        pre(p.description),
        (canEnquire || link) && h('div', { class: 'item-actions' },
          canEnquire && h('a', { class: 'btn', href: '#/enquire?product=' + encodeURIComponent(p.name || '') }, 'Enquire'),
          link && h('a', { class: 'btn secondary', ...link }, 'View details'))));
  }

  function render(scroll) {
    const { id, params } = route();
    setMenu(false);
    document.querySelectorAll('#navLinks a').forEach(a => {
      a.toggleAttribute('aria-current', a.dataset.tab === id);
      if (a.dataset.tab === id) a.setAttribute('aria-current', 'page');
    });

    destroySlider();
    const showSlider = c.slider.showOn === 'all' || id === enabledTabs()[0];
    destroySlider = showSlider ? SiteSlider($('slider'), c.slider) : (($('slider').hidden = true), () => {});

    const main = $('page');
    main.innerHTML = '';
    if (!id) {
      main.append(h('section', { class: 'hero' }, h('h1', {}, c.siteName), h('p', {}, 'Coming soon.')));
      setMeta(null);
      return;
    }
    main.append(...[pages[id](c.tabs[id], params)].flat());
    setMeta(id);
    reveal(main);
    if (scroll) window.scrollTo({ top: 0 });
  }

  async function start() {
    defaultDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    try {
      c = normalize(await (await fetch('content.json', { cache: 'no-store' })).json());
    } catch {
      c = normalize({});
    }
    SiteTicker($('ticker'), c.ticker);
    renderHeader();
    render(false);
    window.addEventListener('hashchange', () => render(true));
    $('navToggle').addEventListener('click', () => setMenu(!$('siteHeader').classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  start();
})();
