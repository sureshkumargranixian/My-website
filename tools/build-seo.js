#!/usr/bin/env node
// Builds search-engine friendly pages from content.json.
//
// Every category, product type (subcategory), product and brand gets its own
// real page (e.g. /products/hand-tools/cutting-pliers/) with its own title,
// description, heading, text and links, plus sitemap.xml and robots.txt.
// Visitors get the normal interactive site on each page; search engines get
// complete HTML without needing to run JavaScript.
//
// Usage: node tools/build-seo.js [outDir]   (default: _site)
// Runs automatically on GitHub when content changes (.github/workflows/pages.yml).

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const SKIP = new Set(['.git', '.github', '.claude', 'tools', 'node_modules', '_site', path.basename(OUT)]);

// Load the shared content logic used by the site itself.
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/defaults.js'), 'utf8'), sandbox);
const { normalize, seoInfo, slug, TAB_PATHS } = sandbox.window.SiteDefaults;

const c = normalize(JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8')));
const template = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// The raw content is embedded in every page so the browser needs no extra request before showing it
const rawContent = fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8');
const inlineContent = `<script>window.SITE_CONTENT = ${JSON.stringify(JSON.parse(rawContent, (k, v) => (/Prompt$/.test(k) || k === 'adminHash' ? undefined : v))).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};</script>`;
const firstSlide = c.slider.enabled && c.slider.slides.find(x => x && x.image);

// Public address of the site (needed for canonical links and the sitemap).
let siteUrl = String(c.seo.siteUrl || '').trim();
if (!/^https?:\/\//.test(siteUrl) && process.env.GITHUB_REPOSITORY) {
  const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/');
  siteUrl = repo.toLowerCase() === `${owner.toLowerCase()}.github.io` ? `https://${repo}/` : `https://${owner}.github.io/${repo}/`;
}
siteUrl = siteUrl ? siteUrl.replace(/\/?$/, '/') : '';
const basePath = siteUrl ? new URL(siteUrl).pathname : '/';
const ghPath = '/' + ((process.env.GITHUB_REPOSITORY || 'x/My-website').split('/')[1]) + '/';
const abs = p => (siteUrl ? siteUrl + p : p);

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const P = c.tabs.products;
const cats = P.categories;
const products = P.items;
const brands = c.tabs.companies.items.filter(b => b.name);
const on = id => c.tabs[id] && c.tabs[id].enabled;
const ct = c.tabs.contact;

// ---------- Shared HTML pieces ----------
const crumbs = list => `<nav class="crumb dark" aria-label="Breadcrumb">${list.map(([l, href], i) =>
  i < list.length - 1 ? `<a href="${href}">${esc(l)}</a> <span class="sep" aria-hidden="true">/</span> ` : `<span>${esc(l)}</span>`).join('')}</nav>`;
const list = (items, cls = '') => `<ul class="${cls}">${items.join('')}</ul>`;
const li = (href, text) => `<li><a href="${href}">${esc(text)}</a></li>`;
const productLi = p => `<li><a href="product/${p.id}/">${esc(p.name)}${p.brand ? ' – ' + esc(p.brand) : ''}${p.model ? ' (' + esc(p.model) + ')' : ''}</a></li>`;
const subPath = (cat, s) => `products/${cat.id}/${slug(s)}/`;
const trust = `<ul><li>Small quantity orders welcome</li><li>New distributors supported</li><li>Goods transport arranged across Tamil Nadu from our Avinashi warehouse</li><li>Enquire for wholesale prices – no payment on the website</li>${c.tabs.contact.dispatchTerms ? `<li>${esc(c.tabs.contact.dispatchTerms)}</li>` : ''}${c.tabs.contact.paymentTerms ? `<li>${esc(c.tabs.contact.paymentTerms)}</li>` : ''}${c.tabs.contact.billTerms ? `<li>${esc(c.tabs.contact.billTerms)}</li>` : ''}</ul>`;
const contactBlock = () => {
  const lines = [ct.phone && `Phone: <a href="tel:${esc(ct.phone.replace(/[^\d+]/g, ''))}">${esc(ct.phone)}</a>`,
    ct.whatsapp && `WhatsApp: ${esc(ct.whatsapp)}`, ct.email && `Email: <a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a>`,
    `Address: ${esc(ct.address || 'Avinashi, Tamil Nadu')}`, ct.gst && `GSTIN: ${esc(ct.gst)}`, ct.established && `Serving since ${esc(ct.established)}`].filter(Boolean);
  return `<section><h2>Contact ${esc(c.siteName)}</h2><p>${lines.join('<br>')}</p><p><a href="request-quote/">Request a quote</a> · <a href="contact/">Contact us</a>${on('distributor') ? ' · <a href="new-distributor/">Become a distributor</a>' : ''}</p></section>`;
};
const rangeBlock = () => `<section><h2>Products we supply wholesale</h2>${cats.map(k =>
  `<h3><a href="products/${k.id}/">${esc(k.name)}</a></h3>${k.subcategories.length ? list(k.subcategories.map(s => li(subPath(k, s), s))) : ''}`).join('')}</section>`;
const paras = t => String(t || '').split(/\n\s*\n/).map(x => x.trim().replace(/^!\s*/, '')).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');

const orgLd = () => {
  const d = {
    '@context': 'https://schema.org', '@type': 'HardwareStore', name: c.siteName, url: siteUrl || undefined,
    description: 'Wholesale trading and distribution of power tools, hand tools, abrasives, rollers, paint, adhesives and hardware across Tamil Nadu.',
    address: postalAddress(ct.address),
    areaServed: [...new Set(['Avinashi', 'Tiruppur', 'Coimbatore', ...String(c.seo.areas || '').split(',').map(x => x.trim()).filter(Boolean)])]
      .map(n => ({ '@type': 'City', name: n })).concat({ '@type': 'State', name: 'Tamil Nadu' }),
  };
  if (ct.phone) d.telephone = ct.phone;
  if (ct.email) d.email = ct.email;
  if (ct.openingHours) d.openingHours = ct.openingHours;
  if (ct.gst) d.taxID = ct.gst;
  if (ct.mapLink) d.hasMap = ct.mapLink;
  const same = Object.values(ct.social || {}).filter(u => /^https?:\/\//.test(u || ''));
  if (same.length) d.sameAs = same;
  if (ct.established) d.foundingDate = String(ct.established);
  if (ct.owner) d.founder = { '@type': 'Person', name: ct.owner };
  if (c.logoFull || c.logo) d.logo = abs(c.logoFull || c.logo);
  if (brands.length) d.brand = brands.map(b => ({ '@type': 'Brand', name: b.name }));
  return d;
};
const breadcrumbLd = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })),
});

// Product-type details (what we supply, brands, who it is for, related types)
function subDetails(d, sub) {
  const lines = v => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => String(x).trim()).filter(Boolean);
  const findSub = name => { for (const k of cats) { const m = k.subcategories.find(x => x.toLowerCase() === name.toLowerCase()); if (m) return subPath(k, m); } return ''; };
  const supply = lines(d.supply), brandsL = lines(d.brands), usedBy = lines(d.usedBy), related = lines(d.related);
  return (supply.length ? `<h2>${esc(sub)} we supply</h2>${list(supply.map(x => `<li>${esc(x)}</li>`))}` : '')
    + (brandsL.length ? `<h2>Brands available</h2>${list(brandsL.map(b => brands.some(x => x.name.toLowerCase() === b.toLowerCase()) ? li(`brands/${slug(b)}/`, b) : `<li>${esc(b)}</li>`))}` : '')
    + (usedBy.length ? `<h2>Ideal for</h2>${list(usedBy.map(u => `<li>${esc(u)}</li>`))}` : '')
    + (related.length ? `<h2>Goes well with</h2>${list(related.map(r => { const p = findSub(r); return p ? li(p, r) : `<li>${esc(r)}</li>`; }))}` : '');
}

const postalAddress = a => {
  const flat = String(a || '').replace(/\s*\n\s*/g, ', ');
  const pin = (flat.match(/\b(\d{3}\s?\d{3})\b/) || [])[1];
  const street = flat.split(/,\s*/).filter(x => x && !/avinashi|tamil nadu|\b\d{6}\b|\d{3}\s\d{3}/i.test(x)).join(', ');
  return { '@type': 'PostalAddress', streetAddress: street || undefined, addressLocality: 'Avinashi', addressRegion: 'Tamil Nadu', postalCode: pin ? pin.replace(/\s/g, '') : undefined, addressCountry: 'IN' };
};

// ---------- Page writer ----------
const pages = [];
function writePage({ path: p, route, title, description, body, ld = [], priority = 0.6, image, noindex }) {
  const url = abs(p);
  const head = [
    `<base href="${esc(basePath)}">`,
    // works on both the own domain and the old github.io/<repo>/ address while DNS switches over
    `<script>(function(){var g=${JSON.stringify(ghPath)};if(/\\.github\\.io$/.test(location.hostname)&&location.pathname.indexOf(g)===0)document.querySelector('base').href=g;})();</script>`,
    siteUrl && `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(c.siteName)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    siteUrl && `<meta property="og:url" content="${esc(url)}">`,
    (image || c.logoFull) && `<meta property="og:image" content="${esc(abs(image || c.logoFull))}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    c.seo.googleVerification && `<meta name="google-site-verification" content="${esc(c.seo.googleVerification)}">`,
    c.seo.bingVerification && `<meta name="msvalidate.01" content="${esc(c.seo.bingVerification)}">`,
    noindex && `<meta name="robots" content="noindex">`,
    p === '' && firstSlide && !/^data:/.test(firstSlide.image) && `<link rel="preload" as="image" href="${esc(firstSlide.image)}" fetchpriority="high">`,
    ...[orgLd(), ...ld].map(d => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`),
  ].filter(Boolean).join('\n  ');
  const nav = Object.keys(TAB_PATHS).filter(id => id !== 'enquire' && on(id))
    .sort((a, b) => c.tabOrder.indexOf(a) - c.tabOrder.indexOf(b))
    .map(id => `<li><a href="${TAB_PATHS[id]}">${esc(c.tabs[id].label)}</a></li>`).join('');
  const footer = `<div class="ft-inner"><div><p class="ft-name">${esc(c.siteName)}</p><p>${esc(c.footerSubtitle)} · ${esc(c.footerLocation)}</p><p>${esc(c.footerText)}</p><p>Serving ${esc(c.seo.mainAreas || 'Avinashi, Tiruppur, Coimbatore')} and all of Tamil Nadu.</p>${c.seo.tamilText ? `<p lang="ta">${esc(c.seo.tamilText)}</p>` : ''}</div>
    <nav aria-label="Product categories">${list(cats.map(k => li(`products/${k.id}/`, k.name)))}</nav></div>`;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  ${head}`)
    .replace('<ul class="nav-links" id="navLinks"></ul>', `<ul class="nav-links" id="navLinks">${nav}</ul>`)
    .replace('<main id="page"></main>', `<main id="page"><div class="page seo-prerender">${body}</div></main>`)
    .replace(/<footer class="site-footer" id="footer"><\/footer>/, `<footer class="site-footer" id="footer">${footer}</footer>`)
    .replace('<script defer src="assets/defaults.js"></script>', `<script>window.SITE_ROUTE = ${JSON.stringify(route)};</script>\n  ${inlineContent}\n  <script defer src="assets/defaults.js"></script>`);
  const file = path.join(OUT, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!noindex) pages.push({ url, priority });
}

// ---------- Copy the site ----------
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(ROOT, OUT);

// ---------- Pages ----------
const home = c.tabs.home;
const homeInfo = seoInfo(c, 'tab', 'home');
writePage({
  path: '', route: '', title: homeInfo.title, description: homeInfo.description || home.subtitle, priority: 1.0,
  body: `<h1>${esc(home.title)}</h1><p>${esc(home.subtitle)}</p><p>${esc(home.description)}</p>${trust}${rangeBlock()}
    ${brands.length && on('companies') ? `<section><h2>${esc(home.brands.heading)}</h2>${list(brands.map(b => li(`brands/${slug(b.name)}/`, b.name)))}</section>` : ''}
    <section><h2>${esc(home.why.heading)}</h2><ul>${home.why.cards.map(x => `<li><strong>${esc(x.title)}</strong> – ${esc(x.text)}</li>`).join('')}</ul></section>${contactBlock()}`,
});

// Tab pages
const tabBodies = {
  about: t => `<h1>${esc(t.title)}</h1><h2>${esc(t.who.heading)}</h2>${paras(t.who.body)}<h2>${esc(t.mission.heading)}</h2><p>${esc(t.mission.text)}</p><h2>${esc(t.vision.heading)}</h2><p>${esc(t.vision.text)}</p><h2>${esc(t.network.heading)}</h2><p>${esc(t.network.body)}</p>${contactBlock()}`,
  products: t => `<h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p>${rangeBlock()}${products.length ? `<section><h2>All products</h2>${list(products.map(productLi))}</section>` : ''}`,
  companies: t => `<h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p>${list(brands.map(b => li(`brands/${slug(b.name)}/`, b.name)))}`,
  distributor: t => `<h1>${esc(t.title)}</h1><p>${esc(t.subheading)}</p>${paras(t.body)}<ul>${t.benefits.map(b => `<li>${esc(b.text)}</li>`).join('')}</ul>${contactBlock()}`,
  catalogue: t => `<h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p>${list(brands.map(b => li(`brands/${slug(b.name)}/`, b.name)))}`,
  gallery: t => `<h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p>`,
  contact: t => `<h1>${esc(t.title)}</h1><p>${esc(t.hero.subheading)}</p><p>${esc(t.hero.description)}</p>${contactBlock()}${c.faq.length ? `<section><h2>${esc(t.faq.heading)}</h2>${c.faq.map(f => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''}`,
  enquire: t => `<h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p>${trust}`,
};
for (const id of Object.keys(tabBodies)) {
  if (!on(id)) continue;
  const info = seoInfo(c, 'tab', id);
  const t = c.tabs[id];
  const ld = [breadcrumbLd([['Home', ''], [t.label, info.path]])];
  if (id === 'contact' && c.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: c.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  writePage({ path: info.path, route: id, title: info.title, description: info.description || t.intro || homeInfo.description, body: crumbs([['Home', './'], [t.label]]) + tabBodies[id](t), ld, priority: id === 'products' ? 0.9 : 0.7 });
}

// Category, product-type, product and brand pages
if (on('products')) {
  for (const cat of cats) {
    const info = seoInfo(c, 'cat', cat);
    const items = products.filter(p => p.category === cat.id);
    writePage({
      path: info.path, route: `products?cat=${cat.id}`, title: info.title, description: info.description, priority: 0.9, image: cat.image,
      ld: [breadcrumbLd([['Home', ''], ['Products', 'products/'], [cat.name, info.path]])],
      body: crumbs([['Home', './'], ['Products', 'products/'], [cat.name]]) + `<h1>${esc(info.h1)}</h1><p>${esc(info.intro)}</p>
        ${cat.subcategories.length ? `<h2>${esc(cat.name)} we supply</h2>${list(cat.subcategories.map(s => li(subPath(cat, s), s + ' – wholesale')))}` : ''}
        ${items.length ? `<h2>${esc(cat.name)} products</h2>${list(items.map(productLi))}` : ''}${trust}${contactBlock()}`,
    });
    for (const sub of cat.subcategories) {
      const si = seoInfo(c, 'sub', { cat, sub });
      const subItems = items.filter(p => p.subcategory === sub);
      const siblings = cat.subcategories.filter(x => x !== sub);
      const ld = [breadcrumbLd([['Home', ''], ['Products', 'products/'], [cat.name, `products/${cat.id}/`], [sub, si.path]])];
      if (subItems.length) ld.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: sub, itemListElement: subItems.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`product/${p.id}/`), name: p.name })) });
      writePage({
        path: si.path, route: `products?cat=${cat.id}&sub=${encodeURIComponent(sub)}`, title: si.title, description: si.description, priority: 0.8, image: cat.image, ld,
        body: crumbs([['Home', './'], ['Products', 'products/'], [cat.name, `products/${cat.id}/`], [sub]]) + `<h1>${esc(si.h1)}</h1><p>${esc(si.intro)}</p>${subDetails(c.seo.pages[si.key] || {}, sub)}
          ${subItems.length ? `<h2>${esc(sub)} available</h2>${list(subItems.map(productLi))}` : `<p>Ask us for the ${esc(sub.toLowerCase())} you need – tell us the size, brand and quantity.</p>`}
          <h2>Why buy ${esc(sub.toLowerCase())} from ${esc(c.siteName)}?</h2>${trust}
          ${siblings.length ? `<h2>More ${esc(cat.name.toLowerCase())}</h2>${list(siblings.map(s => li(subPath(cat, s), s)))}` : ''}${contactBlock()}`,
      });
    }
  }
  for (const p of products) {
    const info = seoInfo(c, 'product', p);
    const cat = cats.find(k => k.id === p.category);
    const specs = p.specs.filter(s => s && s.label && s.value);
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || info.description, category: cat?.name, url: abs(info.path) };
    if (p.brand) ld.brand = { '@type': 'Brand', name: p.brand };
    if (p.model) { ld.model = p.model; ld.mpn = p.model; }
    const pics = [p.image, ...(p.images || []).map(g => g.image)].filter(Boolean);
    if (pics.length) ld.image = pics.map(abs);
    const trail = [['Home', './'], ['Products', 'products/']];
    if (cat) trail.push([cat.name, `products/${cat.id}/`]);
    if (cat && p.subcategory) trail.push([p.subcategory, subPath(cat, p.subcategory)]);
    writePage({
      path: info.path, route: `products/${p.id}`, title: info.title, description: info.description, priority: 0.7, image: p.image || cat?.image,
      ld: [ld, breadcrumbLd(trail.map(([n, h]) => [n, h === './' ? '' : h]).concat([[p.name, info.path]]))],
      body: crumbs([...trail, [p.name]]) + `<h1>${esc(p.name)}</h1>${pics.map((src, i) => `<img src="${esc(src)}" alt="${esc(p.name + (p.brand ? ' – ' + p.brand : '') + (i ? ' – photo ' + (i + 1) : ''))}" width="400" loading="lazy">`).join('')}
        <p>${p.brand ? `Brand: <a href="brands/${slug(p.brand)}/">${esc(p.brand)}</a>` : ''}${p.model ? ` · Model: ${esc(p.model)}` : ''}</p>${paras(p.description)}
        ${specs.length ? `<h2>Specifications</h2><table>${specs.map(s => `<tr><th>${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`).join('')}</table>` : ''}
        ${p.variants ? `<h2>Available variants</h2>${list(String(p.variants).split(/\n|,/).map(v => v.trim()).filter(Boolean).map(v => `<li>${esc(v)}</li>`))}` : ''}
        <p>Enquire for the wholesale price – small quantity orders are welcome.</p>${contactBlock()}`,
    });
  }
}
if (on('companies')) {
  for (const b of brands) {
    const info = seoInfo(c, 'brand', b);
    const items = products.filter(p => p.brand && p.brand.toLowerCase() === b.name.toLowerCase());
    const bcats = b.categories.map(id => cats.find(k => k.id === id)).filter(Boolean);
    writePage({
      path: info.path, route: `products?brand=${encodeURIComponent(b.name)}`, title: info.title, description: info.description, priority: 0.7, image: b.logo,
      ld: [breadcrumbLd([['Home', ''], ['Brands', 'brands/'], [b.name, info.path]])],
      body: crumbs([['Home', './'], ['Brands', 'brands/'], [b.name]]) + `<h1>${esc(info.h1)}</h1>${b.logo ? `<img src="${esc(b.logo)}" alt="${esc(b.name)} logo" width="200">` : ''}<p>${esc(info.intro)}</p>
        ${bcats.length ? `<h2>${esc(b.name)} product categories</h2>${list(bcats.map(k => li(`products/${k.id}/`, k.name)))}` : ''}
        ${b.docs.filter(d => d.file || d.link).length ? `<h2>${esc(b.name)} catalogues &amp; price lists</h2>${list(b.docs.filter(d => d.file || d.link).map(d => `<li><a href="${esc(d.file || d.link)}">${esc(d.title || d.kind)}</a>${d.date ? ' – ' + esc(d.date) : ''}</li>`))}` : ''}
        ${items.length ? `<h2>${esc(b.name)} products</h2>${list(items.map(productLi))}` : `<p>Ask us about ${esc(b.name)} products and quantities you need.</p>`}${contactBlock()}`,
    });
  }
}

// ---------- Speed: smaller stylesheet, cache-busting, offline cache ----------
const VERSION = Date.now().toString(36);
{
  const cssFile = path.join(OUT, 'assets/style.css');
  const css = fs.readFileSync(cssFile, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
  fs.writeFileSync(cssFile, css);
  const stamp = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'admin') stamp(f); continue; }
      if (!e.name.endsWith('.html')) continue;
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(assets\/(?:style\.css|defaults\.js|ticker\.js|slider\.js|site\.js))"/g, `$1?v=${VERSION}"`));
    }
  };
  stamp(OUT);
  const swFile = path.join(OUT, 'sw.js');
  fs.writeFileSync(swFile, fs.readFileSync(swFile, 'utf8').replace("const VERSION = 'dev';", `const VERSION = '${VERSION}';`));
}

// 404: load the normal site (handles old #/ links too)
fs.writeFileSync(path.join(OUT, '404.html'), fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="robots" content="noindex">'));

// ---------- sitemap.xml & robots.txt ----------
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${esc(p.url)}</loc><lastmod>${today}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: ${basePath}admin/\n${siteUrl ? `Sitemap: ${siteUrl}sitemap.xml\n` : ''}`);

console.log(`Built ${pages.length} pages into ${path.relative(ROOT, OUT) || OUT}${siteUrl ? ' for ' + siteUrl : ' (no site address set – canonical links skipped)'}`);
