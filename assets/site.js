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
    if (c.logo) brand.append(h('img', { src: c.logo, alt: '', width: 52, height: 52 }));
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
          c.logoFull
            ? h('a', { class: 'ft-logo-full', href: '#/', 'aria-label': c.siteName + ' – home' }, h('img', { src: c.logoFull, alt: c.siteName + ' logo', loading: 'lazy' }))
            : h('a', { class: 'ft-logo', href: '#/' }, c.logo && h('img', { src: c.logo, alt: '' }), h('span', {}, c.siteName)),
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
          openExternal(url);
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

    contact(t, params) {
      const { hero, form: cf, promo, coverage, info, cta } = t;
      const wa = digits(t.whatsapp);
      const tel = t.phone ? 'tel:' + t.phone.replace(/[^\d+]/g, '') : '';
      const waUrl = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Hello Sri Velmurugan Traders, I would like to enquire about your products.') : '';
      const quick = cls => [
        tel && h('a', { class: 'btn ' + (cls || 'gold') + ' lg', href: tel }, icon('phone'), 'Call Now'),
        waUrl && h('a', { class: 'btn wa lg', href: waUrl, target: '_blank', rel: 'noopener' }, icon('chat'), 'WhatsApp Us'),
      ];
      const toForm = (text, typeIndex, cls) => text && h('a', {
        class: 'btn ' + cls, href: `#/contact?form=1${typeIndex !== '' && typeIndex != null ? '&type=' + typeIndex : ''}`,
        onclick: e => { e.preventDefault(); goToForm(typeIndex); },
      }, text);
      const out = [];

      // 1. Hero
      if (hero.show) {
        out.push(h('section', { class: 'ab-hero ct-hero', style: hero.image ? `background-image:url("${encodeURI(hero.image).replace(/"/g, '%22')}")` : null },
          h('div', { class: 'ab-wrap ab-hero-inner' },
            h('p', { class: 'ct-kicker reveal' }, icon('pin'), 'Avinashi, Tamil Nadu'),
            h('h1', { class: 'reveal' }, t.title),
            hero.subheading && h('p', { class: 'ct-sub reveal' }, hero.subheading),
            hero.description && h('p', { class: 'ab-lead reveal' }, hero.description),
            h('div', { class: 'btn-row reveal' },
              toForm(hero.button1Text, '', 'gold lg'),
              toForm(hero.button2Text, hero.button2Type, 'outline-light lg')),
            (tel || waUrl) && h('div', { class: 'btn-row ct-quick reveal' }, quick('outline-light')))));
      }

      // 2. Enquiry form
      if (cf.show) out.push(h('section', { class: 'ab-section ab-cream', id: 'enquiry' }, h('div', { class: 'ab-wrap ct-form-wrap' },
        h('div', { class: 'ct-form-intro reveal' },
          h('p', { class: 'ab-eyebrow' }, 'Business enquiry'),
          h('h2', {}, cf.heading),
          cf.intro && h('p', {}, cf.intro),
          h('ul', { class: 'ct-points' },
            [['box', 'Small quantity orders welcome'], ['sprout', 'New distributors welcome'], ['truck', 'Supply across Tamil Nadu']]
              .map(([ic, tx]) => h('li', {}, icon(ic, 'icon round'), h('span', {}, tx)))),
          (tel || waUrl) && h('div', { class: 'ct-alt' }, h('p', {}, 'Prefer to talk? Reach us directly:'), h('div', { class: 'btn-row left' }, quick()))),
        contactForm(cf, params))));

      // 3. New distributor promotion
      if (promo.show) {
        const chips = String(promo.highlight || '').split('|').map(x => x.trim()).filter(Boolean);
        const chipIcons = ['box', 'sprout', 'handshake', 'star'];
        out.push(h('section', { class: 'ab-section' }, h('div', { class: 'ab-wrap' }, h('div', { class: 'ct-promo reveal' },
          h('div', { class: 'ct-promo-text' },
            h('span', { class: 'ab-tag static' }, 'New distributors'),
            h('h2', {}, promo.heading),
            paragraphs(promo.body).map(p => h('p', {}, p)),
            chips.length && h('ul', { class: 'ct-chips' }, chips.map((x, i) => h('li', {}, icon(chipIcons[i % 4]), x))),
            toForm(promo.buttonText, promo.buttonType, 'gold lg')),
          promo.image && h('div', { class: 'ct-promo-art' }, h('img', { src: promo.image, alt: '', loading: 'lazy' }))))));
      }

      // 4. Tamil Nadu coverage map
      if (coverage.show) out.push(h('section', { class: 'ab-section ab-cream' }, h('div', { class: 'ab-wrap ab-two ct-coverage' },
        h('div', { class: 'ab-text reveal' },
          h('p', { class: 'ab-eyebrow' }, 'Our reach'),
          h('h2', {}, coverage.heading),
          paragraphs(coverage.body).map(p => h('p', {}, p)),
          h('ul', { class: 'ct-legend' },
            h('li', {}, h('span', { class: 'dot gold' }), 'Our warehouse – Avinashi'),
            h('li', {}, h('span', { class: 'dot plum' }), 'Goods transport arranged across Tamil Nadu'))),
        h('figure', { class: 'ct-map reveal' }, tnMap(), h('figcaption', { class: 'sr-only' }, 'Map of Tamil Nadu with our warehouse in Avinashi highlighted')))));

      // 5. Contact information
      if (info.show) {
        const ph = 'Coming soon';
        const mapQ = t.address || 'Avinashi, Tamil Nadu';
        const mapsLink = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQ);
        const cards = [
          ['phone', 'Phone', t.phone, tel, tel && 'Call now'],
          ['chat', 'WhatsApp', t.whatsapp, wa && 'https://wa.me/' + wa, wa && 'Chat on WhatsApp'],
          ['mail', 'Email', t.email, t.email && 'mailto:' + t.email, t.email && 'Send an email'],
          ['warehouse', 'Warehouse address', t.address, mapsLink, 'Get directions'],
          ['clock', 'Working hours', t.hours, '', ''],
        ];
        let mapSrc = '';
        if (t.showMap) {
          if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(t.mapUrl)) mapSrc = t.mapUrl;
          else mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(mapQ)}&output=embed`;
        }
        out.push(h('section', { class: 'ab-section', id: 'contact-info' }, h('div', { class: 'ab-wrap' },
          h('p', { class: 'ab-eyebrow center' }, 'Get in touch'),
          h('h2', { class: 'center reveal' }, info.heading),
          info.intro && h('p', { class: 'center ab-narrow reveal' }, info.intro),
          h('div', { class: 'ct-cards' }, cards.map(([ic, label, value, href, action]) =>
            h('div', { class: 'ct-card reveal' + (value ? '' : ' pending') },
              icon(ic, 'icon round'),
              h('h3', {}, label),
              value ? h('p', { class: 'pre ct-value' }, value) : h('p', { class: 'ct-value placeholder' }, ph),
              value && href && h('a', { class: 'text-link', href, target: /^https/.test(href) ? '_blank' : null, rel: 'noopener' }, action, icon('arrow'))))),
          mapSrc && h('div', { class: 'ct-mapframe reveal' },
            h('iframe', { src: mapSrc, title: 'Google Map – ' + mapQ, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true }),
            h('a', { class: 'btn gold', href: mapsLink, target: '_blank', rel: 'noopener' }, icon('pin'), 'Open in Google Maps')))));
      }

      // 6. Final call to action
      if (cta.show) out.push(h('section', { class: 'ab-philosophy home-cta' }, h('div', { class: 'ab-wrap ab-narrow center' },
        h('h2', { class: 'reveal' }, cta.heading),
        paragraphs(cta.body).map(p => h('p', { class: 'reveal' }, p)),
        h('div', { class: 'btn-row reveal' }, toForm(cta.buttonText, '', 'gold lg'), quick('outline-light')))));

      // Sticky quick actions on phones
      out.push(h('nav', { class: 'ct-actionbar', 'aria-label': 'Quick contact' },
        tel && h('a', { href: tel }, icon('phone'), 'Call'),
        waUrl && h('a', { href: waUrl, target: '_blank', rel: 'noopener' }, icon('chat'), 'WhatsApp'),
        h('a', { href: '#/contact?form=1', onclick: e => { e.preventDefault(); goToForm(''); } }, icon('mail'), 'Enquire')));

      if (params.get('form')) setTimeout(() => goToForm(params.get('type') ?? ''), 60);
      return h('div', { class: 'about contact' }, out);
    },
  };


  // ---------- Contact page helpers ----------
  const TN_MAP = {
    w: 470, h: 590,
    outline: 'M440.0 25.0 L415.0 25.0 L395.0 35.0 L365.0 47.0 L345.0 60.0 L320.0 70.0 L295.0 80.0 L270.0 85.0 L250.0 98.0 L230.0 108.0 L205.0 98.0 L180.0 108.0 L165.0 125.0 L155.0 155.0 L172.0 175.0 L185.0 185.0 L160.0 200.0 L135.0 205.0 L110.0 215.0 L85.0 205.0 L60.0 210.0 L35.0 230.0 L45.0 255.0 L65.0 275.0 L85.0 290.0 L95.0 315.0 L110.0 340.0 L130.0 360.0 L135.0 385.0 L130.0 415.0 L125.0 445.0 L125.0 475.0 L135.0 505.0 L140.0 535.0 L155.0 560.0 L165.0 572.0 L185.0 565.0 L210.0 545.0 L225.0 505.0 L245.0 475.0 L285.0 460.0 L325.0 455.0 L315.0 435.0 L330.0 400.0 L345.0 355.0 L395.0 350.0 L395.0 305.0 L395.0 265.0 L390.0 225.0 L390.0 195.0 L400.0 170.0 L420.0 135.0 L435.0 100.0 L440.0 70.0 L442.0 45.0 Z',
    avinashi: [137.0, 261.0],
    cities: [['Chennai', 437.0, 72.0], ['Coimbatore', 106.0, 278.0], ['Salem', 225.0, 214.0], ['Tiruchirappalli', 279.0, 300.0], ['Madurai', 222.0, 387.0], ['Tirunelveli', 180.0, 509.0], ['Vellore', 323.0, 88.0]],
  };

  function tnMap() {
    const NS = 'http://www.w3.org/2000/svg';
    const [ax, ay] = TN_MAP.avinashi;
    let s = `<svg viewBox="0 0 ${TN_MAP.w} ${TN_MAP.h}" role="img" aria-label="Map of Tamil Nadu with our Avinashi warehouse highlighted">`;
    s += `<defs><pattern id="tnDots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#45283F" fill-opacity=".12"/></pattern></defs>`;
    s += `<path d="${TN_MAP.outline}" fill="#ffffff" stroke="#45283F" stroke-width="2.5" stroke-linejoin="round"/>`;
    s += `<path d="${TN_MAP.outline}" fill="url(#tnDots)"/>`;
    TN_MAP.cities.forEach(([, x, y], i) => {
      const mx = (ax + x) / 2 + (y - ay) * 0.12, my = (ay + y) / 2 - (x - ax) * 0.12;
      s += `<path class="route" style="animation-delay:${i * 0.25}s" d="M${ax} ${ay} Q${mx} ${my} ${x} ${y}" fill="none" stroke="#E8B84A" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/>`;
    });
    TN_MAP.cities.forEach(([name, x, y]) => {
      const left = x > TN_MAP.w - 90;
      s += `<circle cx="${x}" cy="${y}" r="5" fill="#45283F"/><text x="${left ? x - 9 : x + 9}" y="${y + 4}" text-anchor="${left ? 'end' : 'start'}" font-size="13" font-weight="600" fill="#5E4F5A" font-family="Inter, system-ui, sans-serif">${name}</text>`;
    });
    s += `<circle class="pulse" cx="${ax}" cy="${ay}" r="14" fill="#E8B84A" fill-opacity=".35"/>`;
    s += `<path d="M${ax} ${ay} c-12 -14 -18 -22 -18 -32 a18 18 0 1 1 36 0 c0 10 -6 18 -18 32z" fill="#45283F" stroke="#E8B84A" stroke-width="2.5"/><circle cx="${ax}" cy="${ay - 32}" r="7" fill="#E8B84A"/>`;
    s += `<g transform="translate(${ax - 70} ${ay - 92})"><rect width="140" height="40" rx="20" fill="#45283F"/><text x="70" y="17" text-anchor="middle" font-size="13" font-weight="800" fill="#E8B84A" font-family="Plus Jakarta Sans, system-ui, sans-serif">AVINASHI</text><text x="70" y="31" text-anchor="middle" font-size="10.5" fill="#fff" font-family="Inter, system-ui, sans-serif">Our warehouse</text></g>`;
    s += '</svg>';
    const wrap = h('div', { class: 'tn-map' });
    wrap.innerHTML = s;
    return wrap;
  }

  function goToForm(typeIndex) {
    const sec = $('enquiry');
    if (!sec) return;
    const sel = sec.querySelector('select[name="type"]');
    if (sel && typeIndex !== '' && typeIndex != null && sel.options[+typeIndex + 1]) sel.selectedIndex = +typeIndex + 1;
    sec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    const first = sec.querySelector('input, select, textarea');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 500);
  }

  // Opens WhatsApp in a new tab; falls back to the same tab if pop-ups are blocked.
  function openExternal(url) {
    const w = window.open(url, '_blank');
    if (w) w.opener = null; else location.href = url;
  }

  const MOBILE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;

  function contactForm(cf, params) {
    const fields = cf.fields.filter(f => f.show);
    const types = cf.types.map(x => (typeof x === 'string' ? x : x.label)).filter(Boolean);
    const status = h('div', { class: 'form-status', role: 'status', 'aria-live': 'polite' });
    const form = h('form', { class: 'ct-form reveal', id: 'contact-form', novalidate: true },
      h('div', { class: 'form-grid' }, fields.map(f => {
        const id = 'cf-' + f.key;
        const req = f.required ? { required: true, 'aria-required': 'true' } : {};
        let input;
        if (f.key === 'type') {
          input = h('select', { id, name: 'type', ...req }, h('option', { value: '' }, 'Please choose…'), types.map(x => h('option', { value: x }, x)));
        } else if (f.key === 'products' || f.key === 'message') {
          input = h('textarea', { id, name: f.key, rows: f.key === 'products' ? 3 : 4, ...req,
            placeholder: f.key === 'products' ? 'Product names and approximate quantity (small quantities are welcome)' : 'Anything else you would like us to know' });
        } else if (f.key === 'mobile') {
          input = h('input', { id, name: 'mobile', type: 'tel', inputMode: 'tel', autocomplete: 'tel', placeholder: '10-digit mobile number', ...req });
        } else {
          const ac = { name: 'name', business: 'organization', city: 'address-level2' }[f.key];
          input = h('input', { id, name: f.key, type: 'text', autocomplete: ac || 'off', ...req });
        }
        return h('div', { class: 'field' + (['type', 'products', 'message'].includes(f.key) ? ' full' : '') },
          h('label', { htmlFor: id }, f.label, f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : h('span', { class: 'opt' }, ' (optional)')),
          input,
          h('p', { class: 'field-error', id: id + '-err' }));
      })),
      h('button', { type: 'submit', class: 'submit-btn' }, icon('arrow'), cf.buttonText || 'Send Enquiry'),
      h('p', { class: 'form-note' }, 'We use your details only to reply to your enquiry.'),
      status);
    if (params && params.get('type') && form.elements.type) {
      const i = +params.get('type');
      if (form.elements.type.options[i + 1]) form.elements.type.selectedIndex = i + 1;
    }

    const err = (el, m) => {
      const p = form.querySelector('#' + el.id + '-err');
      if (p) p.textContent = m || '';
      el.toggleAttribute('aria-invalid', !!m);
      if (m) el.setAttribute('aria-describedby', el.id + '-err'); else el.removeAttribute('aria-describedby');
      el.closest('.field').classList.toggle('invalid', !!m);
    };
    const check = el => {
      const v = el.value.trim();
      const f = fields.find(x => x.key === el.name);
      if (f && f.required && !v) return err(el, el.tagName === 'SELECT' ? 'Please choose an option.' : `Please enter your ${f.label.toLowerCase()}.`), false;
      if (el.name === 'mobile' && v && !MOBILE_RE.test(v.replace(/[\s-]/g, ''))) return err(el, 'Please enter a valid 10-digit mobile number.'), false;
      err(el, '');
      return true;
    };
    form.addEventListener('blur', e => { if (e.target.name) check(e.target); }, true);
    form.addEventListener('input', e => { if (e.target.closest('.invalid')) check(e.target); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const els = [...form.querySelectorAll('input, select, textarea')];
      const bad = els.filter(el => !check(el));
      if (bad.length) { bad[0].focus(); status.className = 'form-status error'; status.textContent = 'Please check the highlighted fields.'; return; }
      const data = {};
      fields.forEach(f => { const v = form.elements[f.key].value.trim(); if (v) data[f.label] = v; });
      const text = 'New business enquiry from website\n\n' + Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n');
      const btn = form.querySelector('.submit-btn');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      const result = await deliverEnquiry(data, text);
      btn.disabled = false;
      if (result === 'sent') {
        const name = data[fields.find(f => f.key === 'name')?.label] || '';
        form.replaceWith(h('div', { class: 'ct-success', tabIndex: -1 },
          icon('check', 'icon round big'),
          h('h3', {}, cf.successTitle),
          h('p', {}, (name ? name.split(' ')[0] + ', ' : '') + cf.successMessage),
          h('button', { type: 'button', class: 'btn outline', onclick: () => render(false) }, 'Send another enquiry')));
        document.querySelector('.ct-success').focus();
      } else if (result === 'handoff') {
        status.className = 'form-status ok';
        status.textContent = c.tabs.enquire.method === 'whatsapp'
          ? 'WhatsApp has opened with your enquiry. Please press Send in WhatsApp to complete it.'
          : 'Your email app has opened with your enquiry. Please press Send to complete it.';
      } else if (result === 'error') {
        status.className = 'form-status error';
        status.textContent = 'Sorry, your enquiry could not be sent right now. Please try again in a moment.';
      } else {
        status.className = 'form-status error';
        status.textContent = 'Online enquiries are being set up. Please contact us directly for now.';
      }
    });
    return h('div', { class: 'ct-form-card' }, form);
  }

  // Sends an enquiry using the delivery settings in the Enquire tab.
  // Returns 'sent' (delivered), 'handoff' (WhatsApp/email app opened), 'error' or 'unset'.
  async function deliverEnquiry(data, text) {
    const e = c.tabs.enquire;
    if (e.method === 'form' && /^https:\/\//i.test(e.formUrl)) {
      try {
        const res = await fetch(e.formUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...data, _subject: 'New business enquiry – ' + c.siteName }),
        });
        return res.ok ? 'sent' : 'error';
      } catch { return 'error'; }
    }
    if (e.method === 'whatsapp' && digits(e.whatsapp)) {
      const url = `https://wa.me/${digits(e.whatsapp)}?text=${encodeURIComponent(text)}`;
      openExternal(url);
      return 'handoff';
    }
    if (e.method === 'email' && e.email) {
      location.href = `mailto:${e.email}?subject=${encodeURIComponent('Business enquiry from website')}&body=${encodeURIComponent(text)}`;
      return 'handoff';
    }
    return 'unset';
  }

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

  // Structured data for search engines (only details the admin has entered).
  function addBusinessSchema() {
    const ct = c.tabs.contact;
    const data = {
      '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.siteName,
      description: 'Wholesale trading and distribution across Tamil Nadu.',
      address: { '@type': 'PostalAddress', streetAddress: ct.address || undefined, addressLocality: 'Avinashi', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
      areaServed: 'Tamil Nadu',
    };
    if (ct.phone) data.telephone = ct.phone;
    if (ct.email) data.email = ct.email;
    if (c.logoFull || c.logo) data.logo = new URL(c.logoFull || c.logo, location.href).href;
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(data);
    document.head.append(s);
  }

  async function start() {
    defaultDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    try {
      c = normalize(await (await fetch('content.json', { cache: 'no-store' })).json());
    } catch {
      c = normalize({});
    }
    addBusinessSchema();
    SiteTicker($('ticker'), c.ticker);
    renderHeader();
    render(false);
    window.addEventListener('hashchange', () => render(true));
    $('navToggle').addEventListener('click', () => setMenu(!$('siteHeader').classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  start();
})();
