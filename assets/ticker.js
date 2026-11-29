// Scrolling offer text ("ticker") used by the home page and the admin preview.
// Usage: const destroy = SiteTicker(element, content.ticker, { preview: false });
(function () {
  function safeLink(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/^[a-z][\w+.-]*:/i.test(url)) return /^(https?|mailto|tel):/i.test(url) ? url : '';
    if (/^www\./i.test(url)) return 'https://' + url;
    return url;
  }

  function color(value, fallback) {
    return /^#[0-9a-f]{3,8}$/i.test(String(value || '')) ? value : fallback;
  }

  window.SiteTicker = function (root, cfg, opts = {}) {
    cfg = cfg || {};
    const items = (cfg.items || []).filter(i => i && String(i.text || '').trim());
    root.innerHTML = '';
    root.className = 'ticker';
    if (cfg.enabled === false || !items.length) {
      root.hidden = true;
      return () => {};
    }
    root.hidden = false;
    root.style.setProperty('--ticker-bg', color(cfg.background, '#1d2433'));
    root.style.setProperty('--ticker-fg', color(cfg.textColor, '#ffffff'));
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Offers');

    const track = document.createElement('div');
    track.className = 'ticker-track';
    root.append(track);

    function makeGroup(hidden) {
      const g = document.createElement('div');
      g.className = 'ticker-group';
      if (hidden) g.setAttribute('aria-hidden', 'true');
      items.forEach(item => {
        const link = safeLink(item.link);
        const el = document.createElement(link ? 'a' : 'span');
        el.className = 'ticker-item';
        el.textContent = item.text.trim();
        if (link) {
          el.href = link;
          if (item.newTab) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
          if (hidden) el.tabIndex = -1;
        }
        g.append(el);
      });
      return g;
    }

    // Fill one "group" until it is at least as wide as the bar, then add an
    // identical copy so the loop scrolls without a gap.
    function build() {
      track.innerHTML = '';
      const first = makeGroup(false);
      track.append(first);
      let guard = 0;
      while (first.scrollWidth < root.clientWidth && guard++ < 20) {
        makeGroup(true).childNodes.forEach(n => first.append(n.cloneNode(true)));
        first.querySelectorAll('.ticker-item').forEach((n, i) => {
          if (i >= items.length) { n.setAttribute('aria-hidden', 'true'); n.tabIndex = -1; }
        });
      }
      const copy = first.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
      track.append(copy);
      const speed = Math.min(400, Math.max(10, +cfg.speed || 60)); // pixels per second
      track.style.animationDuration = `${first.scrollWidth / speed}s`;
    }

    build();
    let lastWidth = root.clientWidth;
    const ro = new ResizeObserver(() => {
      if (root.clientWidth !== lastWidth) { lastWidth = root.clientWidth; build(); }
    });
    ro.observe(root);

    // Tap to pause / resume on touch screens (hover pauses via CSS on mouse devices).
    const toggle = e => {
      if (e.pointerType === 'mouse' || e.target.closest('a')) return;
      root.classList.toggle('paused');
    };
    root.addEventListener('pointerup', toggle);
    const noNav = e => { if (opts.preview) e.preventDefault(); };
    root.addEventListener('click', noNav, true);

    return () => {
      ro.disconnect();
      root.removeEventListener('pointerup', toggle);
      root.removeEventListener('click', noNav, true);
    };
  };
})();
