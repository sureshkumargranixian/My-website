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
      nav.append(h('li', {}, h('a', { href: '#/' + id, 'data-tab': id }, c.tabs[id].label)));
    });
    $('navToggle').hidden = enabledTabs().length < 2;

    $('footer').innerHTML = '';
    $('footer').append(`© ${new Date().getFullYear()} ${c.siteName} · `, h('a', { href: 'admin/' }, 'Admin'));
  }

  function setMenu(open) {
    $('siteHeader').classList.toggle('open', open);
    $('navToggle').setAttribute('aria-expanded', String(open));
  }

  // ---------- Pages ----------
  const pages = {
    home(t) {
      return [
        h('section', { class: 'hero' }, h('h1', {}, t.title || c.siteName), t.subtitle && h('p', {}, t.subtitle)),
        h('div', { class: 'container' },
          t.about && h('section', { class: 'card' }, t.aboutTitle && h('h2', {}, t.aboutTitle), pre(t.about)),
          t.sections.map(s => h('section', { class: 'card' }, s.title && h('h2', {}, s.title), pre(s.body)))),
      ];
    },

    products(t) {
      const items = t.items.filter(p => p.name || p.image);
      const canEnquire = t.enquireButton && c.tabs.enquire.enabled;
      return page(t,
        items.length
          ? h('div', { class: 'cards' }, items.map(p => {
              const link = linkAttrs(p.link, p.newTab);
              return h('article', { class: 'item-card' },
                p.image && h('img', { class: 'item-img', src: p.image, alt: p.name || '', loading: 'lazy' }),
                h('div', { class: 'item-body' },
                  p.name && h('h2', {}, p.name),
                  p.price && h('p', { class: 'price' }, p.price),
                  pre(p.description),
                  (canEnquire || link) && h('div', { class: 'item-actions' },
                    canEnquire && h('a', { class: 'btn', href: '#/enquire?product=' + encodeURIComponent(p.name || '') }, 'Enquire'),
                    link && h('a', { class: 'btn secondary', ...link }, 'View details'))));
            }))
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
      return page(t, form);
    },

    contact(t) {
      const wa = digits(t.whatsapp);
      const info = [
        ['Address', t.address],
        ['Phone', t.phone, t.phone && 'tel:' + t.phone.replace(/[^\d+]/g, '')],
        ['Email', t.email, t.email && 'mailto:' + t.email],
        ['WhatsApp', t.whatsapp, wa && 'https://wa.me/' + wa],
        ['Opening hours', t.hours],
      ].filter(([, v]) => v);

      let mapSrc = '';
      if (t.showMap) {
        if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(t.mapUrl)) mapSrc = t.mapUrl;
        else if (t.address) mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(t.address)}&output=embed`;
      }
      return page(t,
        info.length && h('div', { class: 'info-grid' }, info.map(([label, value, href]) =>
          h('div', { class: 'card info' }, h('h2', {}, label),
            href ? h('a', { href, target: label === 'WhatsApp' ? '_blank' : null, rel: 'noopener' }, value) : pre(value)))),
        mapSrc && h('div', { class: 'map' }, h('iframe', {
          src: mapSrc, title: 'Map', loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true,
        })));
    },
  };

  function page(t, ...body) {
    return h('div', { class: 'page' }, h('h1', {}, t.title || t.label), pre(t.intro, 'lead'), body);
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
      document.title = c.siteName;
      return;
    }
    main.append(...[pages[id](c.tabs[id], params)].flat());
    document.title = id === enabledTabs()[0] ? c.siteName : `${c.tabs[id].label} – ${c.siteName}`;
    if (scroll) window.scrollTo({ top: 0 });
  }

  async function start() {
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
