// Shared content structure and defaults for the site and the admin panel.
window.SiteDefaults = (function () {
  // Order here is the default menu order. 'enquire' is the Enquiry Cart / Request a Quote page.
  const TAB_IDS = ['home', 'about', 'products', 'companies', 'distributor', 'gallery', 'contact', 'enquire'];

  const field = (key, label, required = false, show = true) => ({ key, label, show, required });

  const defaults = () => ({
    siteName: 'My Website',
    logo: '',
    logoFull: '',
    footerText: '',
    footerSubtitle: 'Wholesale Trading & Distribution',
    footerLocation: 'Avinashi, Tamil Nadu',
    catalogPdf: '',
    faq: [],
    ticker: { enabled: true, speed: 60, background: '#1d2433', textColor: '#ffffff', items: [] },
    slider: {
      enabled: true, showOn: 'home', interval: 5,
      aspectDesktop: '16:9', aspectTablet: '16:9', aspectMobile: '4:3',
      maxHeight: 0, maxWidth: 0, fit: 'cover', slides: [],
    },
    tabOrder: [...TAB_IDS],
    tabs: {
      home: {
        label: 'Home', enabled: true, title: 'Welcome', subtitle: '', description: '', eyebrow: '',
        seoTitle: '', metaDescription: '',
        buttonText: 'Explore Products', buttonLink: '#/products',
        button2Text: 'Become a Distributor', button2Link: '#/distributor',
        highlights: [],
        categories: { show: true, heading: 'Our Product Categories', intro: '' },
        why: { show: true, heading: '', cards: [] },
        promo: { show: true, heading: '', body: '', buttonText: '', buttonLink: '#/distributor', image: '' },
        coverage: { show: true, heading: '', body: '' },
        brands: { show: true, heading: 'Brands You Can Trust', intro: '' },
        featured: { show: true, heading: 'Featured Products', count: 8 },
        newArrivals: { show: true, heading: 'New Arrivals' },
        offers: { show: true, heading: 'Special Offers' },
        testimonials: { show: true, heading: 'What Our Customers Say', intro: '', googleUrl: '', items: [] },
        cta: { show: true, heading: '', text: '', buttonText: 'Contact Us', buttonLink: '#/contact' },
      },
      about: {
        label: 'About Us', enabled: true, title: 'Your Growth Is Our Commitment.',
        seoTitle: '', metaDescription: '',
        hero: { show: true, subheading: '', description: '', buttonText: 'Contact Us', buttonLink: '#/contact', image: '', badges: [] },
        who: { show: true, heading: '', body: '', image: '', imageAlt: '', caption: '' },
        mission: { show: true, heading: 'Our Mission', text: '' },
        vision: { show: true, heading: 'Our Vision', text: '' },
        why: { show: true, heading: '', cards: [] },
        infra: { show: true, heading: '', body: '', gallery: [] },
        network: { show: true, heading: '', body: '' },
        philosophy: { show: true, heading: '', body: '', highlight: '' },
        cta: { show: true, heading: '', body: '', tagline: '', buttonText: 'Contact Us', buttonLink: '#/enquire' },
      },
      products: {
        label: 'Products', enabled: true, title: 'Our Products', intro: '',
        seoTitle: '', metaDescription: '',
        categories: [],
        items: [],
      },
      companies: {
        label: 'Brands', enabled: true, title: 'Brands We Deal In', intro: '',
        seoTitle: '', metaDescription: '', items: [],
      },
      distributor: {
        label: 'New Distributor', enabled: true, title: 'Every Big Business Starts Small.',
        subheading: '', body: '', image: '', seoTitle: '', metaDescription: '',
        benefits: [], ctaText: 'Start Your Distribution Journey',
        steps: { show: true, heading: 'How to Get Started', items: [] },
        form: {
          heading: 'Distributor Registration', intro: '', buttonText: 'Submit Distributor Enquiry',
          successTitle: 'Thank you! We have received your distributor enquiry.',
          successMessage: 'we will contact you soon on the mobile number you shared.',
          fields: [
            field('name', 'Name', true), field('mobile', 'Mobile Number', true),
            field('business', 'Business Name'), field('district', 'District', true),
            field('address', 'Business Address'), field('stage', 'Existing Business or New Business', true),
            field('categories', 'Interested Product Categories'), field('requirements', 'Additional Requirements'),
          ],
        },
      },
      gallery: {
        label: 'Gallery', enabled: true, title: 'Gallery', intro: '', seoTitle: '', metaDescription: '',
        categories: [], photos: [],
      },
      enquire: {
        label: 'Request Quote', enabled: true, title: 'Enquiry Cart', intro: '',
        seoTitle: '', metaDescription: '',
        method: 'email', email: '', whatsapp: '', formUrl: '',
        buttonText: 'Send Enquiry',
        successTitle: 'Thank you! We have received your enquiry.',
        successMessage: 'we will contact you soon with prices and availability.',
        sideHeading: '', sidePoints: [],
        fields: [
          field('name', 'Customer Name', true), field('mobile', 'Mobile Number', true),
          field('business', 'Business Name'), field('district', 'District', true),
          field('location', 'Delivery Location'), field('message', 'Additional Message'),
        ],
      },
      contact: {
        label: 'Contact Us', enabled: true, title: 'Contact us', intro: '',
        address: '', phone: '', email: '', whatsapp: '', hours: '', showMap: true, mapUrl: '',
        seoTitle: '', metaDescription: '',
        hero: { show: true, subheading: '', description: '', image: '', button1Text: 'Contact Us', button2Text: 'Become a Distributor', button2Link: '#/distributor' },
        form: {
          show: true, heading: 'How Can We Help You?', intro: '', buttonText: 'Send Enquiry',
          successTitle: 'Thank you! We have received your enquiry.',
          successMessage: 'Our team will contact you soon on the mobile number you shared.',
          types: [],
          fields: [
            field('name', 'Name', true), field('mobile', 'Mobile Number', true),
            field('business', 'Business Name'), field('city', 'District', true),
            field('type', 'Enquiry Type', true), field('products', 'Product Requirements'),
            field('message', 'Message'),
          ],
        },
        promo: { show: true, heading: '', body: '', highlight: '', buttonText: '', buttonLink: '#/distributor', image: '' },
        coverage: { show: true, heading: '', body: '' },
        info: { show: true, heading: 'Contact Information', intro: '' },
        faq: { show: true, heading: 'Frequently Asked Questions' },
        cta: { show: true, heading: '', body: '', buttonText: '' },
      },
    },
  });

  const arr = v => (Array.isArray(v) ? v : []);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const slug = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Merge saved fields (by key) into the fixed default field list.
  const mergeFields = (defs, saved) => defs.map(f => ({ ...f, ...(arr(saved).find(s => s && s.key === f.key) || {}), key: f.key }));

  // Shallow-merge each named sub-section with its defaults.
  function mergeSections(target, def, keys) {
    for (const k of keys) target[k] = { ...def[k], ...obj(target[k]) };
  }

  function normalize(c) {
    c = obj(c);
    const d = defaults();
    const tabsIn = obj(c.tabs);

    const out = {
      siteName: c.siteName ?? d.siteName,
      logo: c.logo || '',
      logoFull: c.logoFull || '',
      footerText: c.footerText || '',
      footerSubtitle: c.footerSubtitle ?? d.footerSubtitle,
      footerLocation: c.footerLocation ?? d.footerLocation,
      catalogPdf: c.catalogPdf || '',
      faq: arr(c.faq).filter(x => x && typeof x === 'object'),
      ticker: { ...d.ticker, ...obj(c.ticker) },
      slider: { ...d.slider, ...obj(c.slider) },
      tabs: {},
    };
    out.ticker.items = arr(out.ticker.items);
    out.slider.slides = arr(out.slider.slides);

    for (const id of TAB_IDS) out.tabs[id] = { ...d.tabs[id], ...obj(tabsIn[id]) };
    const T = out.tabs, D = d.tabs;

    mergeSections(T.home, D.home, ['categories', 'why', 'promo', 'coverage', 'brands', 'featured', 'newArrivals', 'offers', 'testimonials', 'cta']);
    T.home.highlights = arr(T.home.highlights);
    T.home.why.cards = arr(T.home.why.cards);
    T.home.testimonials.items = arr(T.home.testimonials.items);

    mergeSections(T.about, D.about, ['hero', 'who', 'mission', 'vision', 'why', 'infra', 'network', 'philosophy', 'cta']);
    T.about.hero.badges = arr(T.about.hero.badges);
    T.about.why.cards = arr(T.about.why.cards);
    T.about.infra.gallery = arr(T.about.infra.gallery);

    // Product catalogue
    const P = T.products;
    P.categories = arr(P.categories).filter(x => x && x.name).map(x => ({
      id: x.id || slug(x.name), name: x.name, description: x.description || '', image: x.image || '',
      subcategories: arr(x.subcategories).filter(Boolean),
    }));
    const ids = new Set();
    P.items = arr(P.items).filter(x => x && x.name && x.category !== undefined).map(x => {
      let id = x.id || slug([x.name, x.model].filter(Boolean).join(' ')) || 'item';
      while (ids.has(id)) id += '-2';
      ids.add(id);
      return {
        id, name: x.name, category: x.category || '', subcategory: x.subcategory || '', brand: x.brand || '',
        model: x.model || '', description: x.description || '', specs: arr(x.specs), variants: x.variants || '',
        image: x.image || '', isNew: !!x.isNew, isFeatured: !!x.isFeatured, offer: x.offer || '',
      };
    });

    T.companies.items = arr(T.companies.items).filter(x => x && typeof x === 'object')
      .map(x => ({ name: '', logo: '', description: '', link: '', newTab: true, ...x, categories: arr(x.categories) }));

    mergeSections(T.distributor, D.distributor, ['steps', 'form']);
    T.distributor.benefits = arr(T.distributor.benefits);
    T.distributor.steps.items = arr(T.distributor.steps.items);
    T.distributor.form.fields = mergeFields(D.distributor.form.fields, tabsIn.distributor?.form?.fields);

    T.gallery.categories = arr(T.gallery.categories).filter(Boolean);
    T.gallery.photos = arr(T.gallery.photos).filter(x => x && typeof x === 'object');

    T.enquire.sidePoints = arr(T.enquire.sidePoints);
    T.enquire.fields = mergeFields(D.enquire.fields, tabsIn.enquire?.fields);

    mergeSections(T.contact, D.contact, ['hero', 'form', 'promo', 'coverage', 'info', 'faq', 'cta']);
    T.contact.form.types = arr(T.contact.form.types);
    T.contact.form.fields = mergeFields(D.contact.form.fields, tabsIn.contact?.form?.fields);

    // Tabs added in a newer version go next to their default neighbour.
    const order = arr(c.tabOrder).filter((id, i, a) => TAB_IDS.includes(id) && a.indexOf(id) === i);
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

  return { TAB_IDS, defaults, normalize, safeLink, h, slug };
})();
