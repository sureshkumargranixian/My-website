// Shared content structure and defaults for the site and the admin panel.
window.SiteDefaults = (function () {
  const TAB_IDS = ['home', 'about', 'products', 'companies', 'enquire', 'contact'];

  const defaults = () => ({
    siteName: 'My Website',
    logo: '',
    logoFull: '',
    footerText: '',
    ticker: {
      enabled: true, speed: 60, background: '#1d2433', textColor: '#ffffff', items: [],
    },
    slider: {
      enabled: true, showOn: 'home', interval: 5,
      aspectDesktop: '16:9', aspectTablet: '16:9', aspectMobile: '4:3',
      maxHeight: 0, maxWidth: 0, fit: 'cover', slides: [],
    },
    tabOrder: [...TAB_IDS],
    tabs: {
      home: {
        label: 'Home', enabled: true, title: 'Welcome', subtitle: '', eyebrow: '',
        buttonText: '', buttonLink: '#/enquire', button2Text: '', button2Link: '#/about',
        highlights: [],
        aboutTitle: 'About us', about: '', aboutLinkText: 'Read more about us', sections: [],
        showProducts: true, productsHeading: 'Our products', productCount: 3,
        showCompanies: true, companiesHeading: 'Companies we deal with',
        cta: { show: true, heading: '', text: '', buttonText: 'Enquire Now', buttonLink: '#/enquire' },
      },
      about: {
        label: 'About us', enabled: true, title: 'Your Growth Is Our Commitment.',
        seoTitle: '', metaDescription: '',
        hero: { show: true, subheading: '', description: '', buttonText: 'Contact Us', buttonLink: '#/contact', image: '', badges: [] },
        who: { show: true, heading: '', body: '', image: '', imageAlt: '', caption: '' },
        why: { show: true, heading: '', cards: [] },
        infra: { show: true, heading: '', body: '', gallery: [] },
        philosophy: { show: true, heading: '', body: '', highlight: '' },
        cta: { show: true, heading: '', body: '', tagline: '', buttonText: 'Contact Us', buttonLink: '#/enquire' },
      },
      products: {
        label: 'Products', enabled: true, title: 'Our products', intro: '',
        enquireButton: true, items: [],
      },
      companies: {
        label: 'Companies we deal', enabled: true, title: 'Companies we deal with', intro: '', items: [],
      },
      enquire: {
        label: 'Enquire now', enabled: true, title: 'Enquire now', intro: '',
        method: 'email', email: '', whatsapp: '', formUrl: '',
        sideHeading: '', sidePoints: [],
        buttonText: 'Send enquiry',
        successMessage: 'Thank you! We will get back to you soon.',
        fields: [
          { key: 'name', label: 'Your name', show: true, required: true },
          { key: 'phone', label: 'Phone number', show: true, required: true },
          { key: 'email', label: 'Email', show: true, required: false },
          { key: 'product', label: 'Product', show: true, required: false },
          { key: 'message', label: 'Message', show: true, required: false },
        ],
      },
      contact: {
        label: 'Contact us', enabled: true, title: 'Contact us', intro: '',
        address: '', phone: '', email: '', whatsapp: '', hours: '', showMap: true, mapUrl: '',
        seoTitle: '', metaDescription: '',
        hero: { show: true, subheading: '', description: '', image: '', button1Text: 'Contact Us', button2Text: 'Become a Distributor', button2Type: 0 },
        form: {
          show: true, heading: 'How Can We Help You?', intro: '', buttonText: 'Send Enquiry',
          successTitle: 'Thank you! We have received your enquiry.',
          successMessage: 'Our team will contact you soon on the mobile number you shared.',
          types: [],
          fields: [
            { key: 'name', label: 'Full Name', show: true, required: true },
            { key: 'mobile', label: 'Mobile Number', show: true, required: true },
            { key: 'business', label: 'Business / Shop Name', show: true, required: false },
            { key: 'city', label: 'District / City', show: true, required: true },
            { key: 'type', label: 'Enquiry Type', show: true, required: true },
            { key: 'products', label: 'Product Requirements', show: true, required: false },
            { key: 'message', label: 'Additional Message', show: true, required: false },
          ],
        },
        promo: { show: true, heading: '', body: '', highlight: '', buttonText: '', buttonType: 3, image: '' },
        coverage: { show: true, heading: '', body: '' },
        info: { show: true, heading: 'Contact Information', intro: '' },
        cta: { show: true, heading: '', body: '', buttonText: '' },
      },
    },
  });

  const arr = v => (Array.isArray(v) ? v : []);

  function normalize(c) {
    c = c && typeof c === 'object' ? c : {};
    const d = defaults();

    // Older content format (before tabs existed)
    if (!c.tabs) {
      c.tabs = {
        home: { title: c.siteName || d.tabs.home.title, subtitle: c.tagline || '', about: c.about || '', sections: arr(c.sections) },
        contact: { email: c.contactEmail || '' },
      };
    }

    const out = {
      siteName: c.siteName ?? d.siteName,
      logo: c.logo || '',
      logoFull: c.logoFull || '',
      footerText: c.footerText || '',
      ticker: { ...d.ticker, ...(c.ticker || {}) },
      slider: { ...d.slider, ...(c.slider || {}) },
      tabs: {},
    };
    out.ticker.items = arr(out.ticker.items);
    out.slider.slides = arr(out.slider.slides);

    for (const id of TAB_IDS) out.tabs[id] = { ...d.tabs[id], ...((c.tabs || {})[id] || {}) };
    out.tabs.home.sections = arr(out.tabs.home.sections);
    out.tabs.home.highlights = arr(out.tabs.home.highlights);
    out.tabs.home.cta = { ...d.tabs.home.cta, ...(out.tabs.home.cta || {}) };
    out.tabs.enquire.sidePoints = arr(out.tabs.enquire.sidePoints);
    const ct = out.tabs.contact, dct = d.tabs.contact;
    for (const k of ['hero', 'form', 'promo', 'coverage', 'info', 'cta']) ct[k] = { ...dct[k], ...(ct[k] || {}) };
    ct.form.types = arr(ct.form.types);
    const savedCf = arr((c.tabs?.contact?.form || {}).fields);
    ct.form.fields = dct.form.fields.map(f => ({ ...f, ...(savedCf.find(x => x && x.key === f.key) || {}), key: f.key }));
    const ab = out.tabs.about, dab = d.tabs.about;
    for (const k of ['hero', 'who', 'why', 'infra', 'philosophy', 'cta']) ab[k] = { ...dab[k], ...(ab[k] || {}) };
    ab.hero.badges = arr(ab.hero.badges);
    ab.why.cards = arr(ab.why.cards);
    ab.infra.gallery = arr(ab.infra.gallery);
    out.tabs.products.items = arr(out.tabs.products.items);
    out.tabs.companies.items = arr(out.tabs.companies.items);

    // Keep enquiry fields in a fixed set, but remember admin's labels/settings.
    const saved = arr((c.tabs?.enquire || {}).fields);
    out.tabs.enquire.fields = d.tabs.enquire.fields.map(f => ({ ...f, ...(saved.find(s => s && s.key === f.key) || {}), key: f.key }));

    const order = arr(c.tabOrder).filter((id, i, a) => TAB_IDS.includes(id) && a.indexOf(id) === i);
    // Tabs added in a newer version go next to their default neighbour.
    TAB_IDS.forEach((id, i) => {
      if (order.includes(id)) return;
      const before = TAB_IDS.slice(0, i).reverse().find(x => order.includes(x));
      order.splice(before ? order.indexOf(before) + 1 : 0, 0, id);
    });
    out.tabOrder = order;
    return out;
  }

  function safeLink(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/^[a-z][\w+.-]*:/i.test(url)) return /^(https?|mailto|tel):/i.test(url) ? url : '';
    if (/^www\./i.test(url)) return 'https://' + url;
    return url;
  }

  // Tiny element builder: h('a', { href: '#', class: 'btn' }, 'Text', child, ...)
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k in e && !k.includes('-')) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false || kid === '' || kid === 0) continue; // 0 comes from `list.length && …`
      e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return e;
  }

  return { TAB_IDS, defaults, normalize, safeLink, h };
})();
