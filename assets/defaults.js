// Shared content structure and defaults for the site and the admin panel.
window.SiteDefaults = (function () {
  // Order here is the default menu order. 'enquire' is the Enquiry Cart / Request a Quote page.
  const TAB_IDS = ['home', 'about', 'products', 'catalogue', 'companies', 'distributor', 'gallery', 'contact', 'enquire'];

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
    watermark: { enabled: true, text: '' },
    analytics: { goatcounter: '' },
    trust: { show: true, heading: 'Why businesses trust us', onHome: true, onProduct: true, onFooter: true, onEnquire: true, items: [] },
    share: { enabled: true, linkType: 'product', baseUrl: '', customLink: '', message: 'Have a look at {product}{brand} from {site}.', whatsapp: true, facebook: true, telegram: true, email: true, copy: true },
    seo: { siteUrl: '', googleVerification: '', bingVerification: '', keywords: [], areas: 'Tiruppur, Coimbatore, Erode', mainAreas: 'Avinashi, Tiruppur, Coimbatore', tamilText: '', pages: {} },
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
        highlights: [], heroImages: [],
        howto: { show: true, heading: 'How Ordering Works', intro: '', steps: [] },
        stats: { show: true, categoriesLabel: 'Product categories', typesLabel: 'Product types', brandsLabel: 'Brands', productsLabel: 'Products listed', extra: 'Supply across Tamil Nadu', custom: [], hideCounts: [] },
        categories: { show: true, heading: 'Our Product Categories', intro: '' },
        why: { show: true, heading: '', cards: [] },
        promo: { show: true, heading: '', body: '', buttonText: '', buttonLink: '#/distributor', image: '' },
        coverage: { show: true, heading: '', body: '' },
        brands: { show: true, heading: 'Brands You Can Trust', intro: '' },
        focus: { show: true, heading: 'Our Main Brands', intro: '', brands: '', badge: 'Best Price' },
        range: { show: true },
        featured: { show: true, heading: 'Featured Products', count: 8 },
        newArrivals: { show: true, heading: 'New Arrivals' },
        offers: { show: true, heading: 'Special Offers', intro: 'Limited-period prices on selected products. Enquire before they run out.' },
        bestSellers: { show: true, heading: 'Best Sellers', intro: 'The products our customers buy most often.' },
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
      catalogue: {
        label: 'Catalogue', enabled: true, title: 'Our Catalogue', intro: 'Every product we stock, brand by brand. Tap a product to see sizes and send an enquiry.', seoTitle: '', metaDescription: '',
        showDescription: true, showSizes: true,
      },
      gallery: {
        label: 'Gallery', enabled: true, title: 'Gallery', intro: '', seoTitle: '', metaDescription: '',
        categories: [], photos: [],
      },
      enquire: {
        label: 'Request Quote', enabled: true, title: 'Send an Enquiry', intro: '',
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
        address: '', phone: '', email: '', whatsapp: '', hours: '', openingHours: '', showMap: true, mapUrl: '', mapLink: '',
        gst: '', established: '', owner: '', ownerTitle: 'Proprietor', showOwner: true, paymentTerms: '', dispatchTerms: '', billTerms: '',
        social: { facebook: '', instagram: '', youtube: '', linkedin: '', x: '', indiamart: '', justdial: '', google: '' },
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
        chat: { enabled: true, title: 'Chat on WhatsApp', subtitle: 'Send us your query on WhatsApp', nudge: 'Need help? Chat with us', greeting: '', askNumber: '', doneText: '' },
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
      logoPrompt: c.logoPrompt || '',
      logoFullPrompt: c.logoFullPrompt || '',
      footerText: c.footerText || '',
      footerSubtitle: c.footerSubtitle ?? d.footerSubtitle,
      footerLocation: c.footerLocation ?? d.footerLocation,
      catalogPdf: c.catalogPdf || '',
      faq: arr(c.faq).filter(x => x && typeof x === 'object'),
      seo: { ...d.seo, ...obj(c.seo) },
      share: { ...d.share, ...obj(c.share) },
      watermark: { ...d.watermark, ...obj(c.watermark) },
      analytics: { ...d.analytics, ...obj(c.analytics) },
      adminHash: typeof c.adminHash === 'string' ? c.adminHash : '',
      trust: { ...d.trust, ...obj(c.trust) },
      ticker: { ...d.ticker, ...obj(c.ticker) },
      slider: { ...d.slider, ...obj(c.slider) },
      tabs: {},
    };
    out.seo.keywords = arr(out.seo.keywords).filter(Boolean);
    out.seo.pages = obj(out.seo.pages);
    out.ticker.items = arr(out.ticker.items);
    out.slider.slides = arr(out.slider.slides);
    out.trust.items = arr(out.trust.items).filter(x => x && typeof x === 'object');

    for (const id of TAB_IDS) out.tabs[id] = { ...d.tabs[id], ...obj(tabsIn[id]) };
    const T = out.tabs, D = d.tabs;

    mergeSections(T.home, D.home, ['focus', 'range', 'howto', 'stats', 'categories', 'why', 'promo', 'coverage', 'brands', 'featured', 'newArrivals', 'offers', 'bestSellers', 'testimonials', 'cta']);
    T.home.highlights = arr(T.home.highlights);
    T.home.stats.custom = arr(T.home.stats.custom).filter(x => x && x.label);
    T.home.stats.hideCounts = arr(T.home.stats.hideCounts);
    T.contact.social = { ...D.contact.social, ...obj(T.contact.social) };
    T.home.heroImages = arr(T.home.heroImages);
    T.home.howto.steps = arr(T.home.howto.steps);
    T.home.why.cards = arr(T.home.why.cards);
    T.home.testimonials.items = arr(T.home.testimonials.items);

    mergeSections(T.about, D.about, ['hero', 'who', 'mission', 'vision', 'why', 'infra', 'network', 'philosophy', 'cta']);
    T.about.hero.badges = arr(T.about.hero.badges);
    T.about.why.cards = arr(T.about.why.cards);
    T.about.infra.gallery = arr(T.about.infra.gallery);

    // Product catalogue
    const P = T.products;
    P.categories = arr(P.categories).filter(x => x && x.name).map(x => ({
      id: x.id || slug(x.name), name: x.name, description: x.description || '', image: x.image || '', imagePrompt: x.imagePrompt || '',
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
        image: x.image || '', imagePrompt: x.imagePrompt || '',
        images: arr(x.images).map(g => (typeof g === 'string' ? { image: g } : g)).filter(g => g && typeof g === 'object').slice(0, 3),
        isNew: !!x.isNew, isFeatured: !!x.isFeatured, offer: x.offer || '',
        isOffer: x.isOffer !== undefined ? !!x.isOffer : !!x.offer, isBestSeller: !!x.isBestSeller,
        shareLink: x.shareLink || '',
      };
    });

    T.companies.items = arr(T.companies.items).filter(x => x && typeof x === 'object')
      .map(x => ({ name: '', logo: '', description: '', link: '', newTab: true, ...x, categories: arr(x.categories),
        docs: arr(x.docs).filter(d => d && typeof d === 'object').slice(0, 5).map(d => ({ title: '', kind: 'catalogue', file: '', link: '', date: '', size: 0, fileName: '', ...d })) }));

    mergeSections(T.distributor, D.distributor, ['steps', 'form']);
    T.distributor.benefits = arr(T.distributor.benefits);
    T.distributor.steps.items = arr(T.distributor.steps.items);
    T.distributor.form.fields = mergeFields(D.distributor.form.fields, tabsIn.distributor?.form?.fields);

    T.gallery.categories = arr(T.gallery.categories).filter(Boolean);
    T.gallery.photos = arr(T.gallery.photos).filter(x => x && typeof x === 'object');

    T.enquire.sidePoints = arr(T.enquire.sidePoints);
    T.enquire.fields = mergeFields(D.enquire.fields, tabsIn.enquire?.fields);

    mergeSections(T.contact, D.contact, ['hero', 'form', 'promo', 'coverage', 'info', 'faq', 'chat', 'cta']);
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

  // ---------- SEO: clean page addresses, titles and descriptions ----------
  const TAB_PATHS = { home: '', about: 'about/', products: 'products/', catalogue: 'catalogue/', companies: 'brands/', distributor: 'new-distributor/', gallery: 'gallery/', contact: 'contact/', enquire: 'request-quote/' };
  const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,.;–-]+\S*$/, '') + '…');
  const lc = s => String(s || '').toLowerCase();

  // kind: 'tab' (x = tab id), 'cat' (x = category), 'sub' (x = { cat, sub }), 'brand' (x = brand), 'product' (x = product)
  function seoInfo(c, kind, x) {
    const site = c.siteName;
    const areas = (c.seo && c.seo.areas) || '';
    const reach = areas ? `across Tamil Nadu – ${areas} and more` : 'across Tamil Nadu';
    const loc = 'Tiruppur, Coimbatore';
    // first title that fits in Google's ~70 characters
    const fit = (...ts) => ts.find(t => t.length <= 70) || ts[ts.length - 1];
    const P = c.tabs.products;
    let key, path, title, description, h1, intro;
    if (kind === 'tab') {
      const t = c.tabs[x];
      key = 'tab:' + x; path = TAB_PATHS[x] ?? x + '/';
      title = t.seoTitle || (x === 'home' ? site : `${t.label} | ${site}`);
      description = t.metaDescription || '';
      h1 = t.title || t.label; intro = t.intro || '';
    } else if (kind === 'cat') {
      const brands = [...new Set(P.items.filter(p => p.category === x.id && p.brand).map(p => p.brand))];
      key = 'cat:' + x.id; path = `products/${x.id}/`;
      title = fit(`${x.name} Wholesale in ${loc}, Tamil Nadu | ${site}`, `${x.name} Wholesale – ${loc} | ${site}`, `${x.name} Wholesale Supplier in Tamil Nadu | ${site}`);
      description = `${x.name} wholesale from ${site}, Avinashi (Tiruppur)${x.subcategories.length ? ': ' + x.subcategories.slice(0, 6).join(', ').toLowerCase() : ''}${brands.length ? '. Brands: ' + brands.slice(0, 5).join(', ') : ''}. Supply to shops, dealers and distributors ${reach}. Small orders welcome.`;
      h1 = `${x.name} – Wholesale Supplier in ${loc} & Tamil Nadu`;
      intro = `${x.description ? x.description + ' ' : ''}${site} supplies ${lc(x.name)} wholesale from our warehouse in Avinashi to hardware shops, dealers and distributors ${reach}. Small quantity orders are welcome and new distributors are supported.`;
    } else if (kind === 'sub') {
      const { cat, sub } = x;
      const items = P.items.filter(p => p.category === cat.id && p.subcategory === sub);
      const brands = [...new Set(items.map(p => p.brand).filter(Boolean))];
      key = `sub:${cat.id}/${slug(sub)}`; path = `products/${cat.id}/${slug(sub)}/`;
      title = fit(`${sub} Wholesale Supplier – ${loc}, Tamil Nadu | ${site}`, `${sub} Wholesale – ${loc} | ${site}`, `${sub} Wholesale – Tamil Nadu | ${site}`, `${sub} Wholesale | ${site}`);
      description = `Buy ${sub} wholesale from ${site}, Avinashi (Tiruppur)${brands.length ? ' – ' + brands.slice(0, 4).join(', ') : ''}. Supply to hardware shops, dealers and distributors ${reach}. Small quantity orders welcome.`;
      h1 = `${sub} – Wholesale Supplier in ${loc} & Tamil Nadu`;
      intro = `Looking for ${sub} at wholesale? ${site} supplies ${sub}${brands.length ? ' from brands such as ' + brands.join(', ') : ''} from our warehouse in Avinashi to retailers, hardware shops, dealers and distributors ${reach}. You don't have to buy in bulk – small quantity orders are welcome. Add the items you need to your enquiry cart or call us for prices.`;
    } else if (kind === 'brand') {
      const cats = (x.categories || []).map(id => P.categories.find(k => k.id === id)).filter(Boolean).map(k => k.name);
      key = 'brand:' + slug(x.name); path = `brands/${slug(x.name)}/`;
      title = fit(`${x.name} Products Wholesale – ${loc} | ${site}`, `${x.name} Wholesale – ${loc} | ${site}`, `${x.name} Products Wholesale in Tamil Nadu | ${site}`);
      const what = x.description ? lc(x.description).replace(/\.\s*$/, '') : cats.length ? cats.join(', ').toLowerCase() : 'products';
      description = `${x.name} ${what} available wholesale from ${site}, Avinashi (Tiruppur). Supply ${reach}. Small quantity orders welcome.`;
      h1 = `${x.name} Products – Wholesale in ${loc}`;
      intro = `${x.description ? x.description + ' ' : ''}Enquire with ${site}, Avinashi, for ${x.name} products${cats.length ? ' – ' + cats.join(', ').toLowerCase() : ''}. We supply retailers, hardware shops, dealers and distributors ${reach}.`;
    } else {
      const cat = P.categories.find(k => k.id === x.category);
      key = 'product:' + x.id; path = `product/${x.id}/`;
      { const nm = `${x.name}${x.model ? ' ' + x.model : ''}${x.brand ? ' – ' + x.brand : ''}`; title = fit(`${nm} | Wholesale ${loc} | ${site}`, `${nm} | Wholesale | ${site}`); }
      description = x.description || `${x.name}${x.brand ? ' by ' + x.brand : ''}${x.model ? ', model ' + x.model : ''} – available wholesale from ${site}, Avinashi (Tiruppur). ${cat ? cat.name + '. ' : ''}Supply ${reach}. Small quantity orders welcome.`;
      h1 = x.name; intro = x.description || '';
    }
    const o = (c.seo && c.seo.pages && c.seo.pages[key]) || {};
    return { key, path, title: o.title || title, description: clip(o.description || description, 300), h1, intro: o.intro || intro, autoTitle: title, autoDescription: description };
  }

  // Where a hash route (#/products?cat=x&sub=y) lives as a real page.
  function routeToPath(c, id, rest, params) {
    if (id === 'products' && rest && rest[0]) return `product/${rest[0]}/`;
    if (id === 'products' && params) {
      const cat = c.tabs.products.categories.find(k => k.id === params.get('cat'));
      if (cat && params.get('sub')) return `products/${cat.id}/${slug(params.get('sub'))}/`;
      if (cat) return `products/${cat.id}/`;
      if (params.get('brand')) return `brands/${slug(params.get('brand'))}/`;
    }
    return TAB_PATHS[id] ?? '';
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

  return { TAB_IDS, TAB_PATHS, defaults, normalize, safeLink, h, slug, seoInfo, routeToPath };
})();
