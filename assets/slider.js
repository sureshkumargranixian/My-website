// Auto-running image slider used by the home page and the admin preview.
// Usage: const destroy = SiteSlider(element, content.slider, { base: '', preview: false });
(function () {
  const DEFAULT_RATIO = '16 / 9';

  // "16:9", "16/9" or "16x9" -> "16 / 9" (CSS aspect-ratio value)
  function ratio(value, fallback) {
    const m = String(value || '').match(/^\s*(\d+(?:\.\d+)?)\s*[:\/x]\s*(\d+(?:\.\d+)?)\s*$/i);
    return m && +m[1] > 0 && +m[2] > 0 ? `${m[1]} / ${m[2]}` : fallback;
  }

  // Allow web, mail, phone and on-site links only.
  function safeLink(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/^[a-z][\w+.-]*:/i.test(url)) return /^(https?|mailto|tel):/i.test(url) ? url : '';
    if (/^www\./i.test(url)) return 'https://' + url;
    return url;
  }

  function resolveImage(src, base) {
    return /^(data:|https?:|\/)/i.test(src) ? src : base + src;
  }

  function el(tag, cls) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }

  window.SiteSlider = function (root, cfg, opts = {}) {
    cfg = cfg || {};
    const base = opts.base || '';
    const slides = (cfg.slides || []).filter(s => s && s.image);
    root.innerHTML = '';
    root.className = 'slider';
    if (cfg.enabled === false || !slides.length) {
      root.hidden = true;
      return () => {};
    }
    root.hidden = false;

    const d = ratio(cfg.aspectDesktop, DEFAULT_RATIO);
    const st = root.style;
    st.setProperty('--ar-d', d);
    st.setProperty('--ar-t', ratio(cfg.aspectTablet, d));
    st.setProperty('--ar-m', ratio(cfg.aspectMobile, ratio(cfg.aspectTablet, d)));
    st.setProperty('--slider-max-h', +cfg.maxHeight > 0 ? `${+cfg.maxHeight}px` : 'none');
    st.setProperty('--slider-max-w', +cfg.maxWidth > 0 ? `${+cfg.maxWidth}px` : 'none');
    st.setProperty('--slider-fit', cfg.fit === 'contain' ? 'contain' : 'cover');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', 'Featured images');

    const track = el('div', 'slider-track');
    slides.forEach((s, i) => {
      const link = safeLink(s.link);
      const slide = el(link ? 'a' : 'div', 'slide');
      if (link) {
        slide.href = link;
        if (s.newTab) { slide.target = '_blank'; slide.rel = 'noopener noreferrer'; }
      }
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
      const img = el('img');
      img.src = resolveImage(s.image, base);
      img.alt = s.alt || '';
      img.loading = i === 0 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.draggable = false;
      slide.append(img);
      track.append(slide);
    });
    root.append(track);

    let index = 0, timer = null, moved = false;
    const pauses = new Set();
    const dots = [];
    const cleanups = [];
    const on = (target, type, fn, o) => {
      target.addEventListener(type, fn, o);
      cleanups.push(() => target.removeEventListener(type, fn, o));
    };

    function secondsFor(i) {
      const own = +slides[i].duration;
      const all = +cfg.interval;
      return own > 0 ? own : all > 0 ? all : 5;
    }

    function schedule() {
      clearTimeout(timer);
      if (slides.length < 2 || pauses.size) return;
      timer = setTimeout(() => go(index + 1), secondsFor(index) * 1000);
    }

    function go(n) {
      index = (n + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      [...track.children].forEach((c, i) => c.setAttribute('aria-hidden', i === index ? 'false' : 'true'));
      dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));
      schedule();
    }

    function pause(reason, yes) {
      yes ? pauses.add(reason) : pauses.delete(reason);
      schedule();
    }

    if (slides.length > 1) {
      const prev = el('button', 'slider-btn prev');
      prev.type = 'button'; prev.setAttribute('aria-label', 'Previous image'); prev.textContent = '‹';
      const next = el('button', 'slider-btn next');
      next.type = 'button'; next.setAttribute('aria-label', 'Next image'); next.textContent = '›';
      on(prev, 'click', () => go(index - 1));
      on(next, 'click', () => go(index + 1));

      const dotWrap = el('div', 'slider-dots');
      slides.forEach((_, i) => {
        const dot = el('button', 'slider-dot');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Show image ${i + 1}`);
        on(dot, 'click', () => go(i));
        dots.push(dot);
        dotWrap.append(dot);
      });
      root.append(prev, next, dotWrap);

      // Swipe on touch screens / drag with mouse
      let x0 = null;
      on(track, 'pointerdown', e => { x0 = e.clientX; moved = false; });
      on(track, 'pointerup', e => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) { moved = true; go(index + (dx < 0 ? 1 : -1)); }
      });
      on(track, 'pointercancel', () => { x0 = null; });

      on(root, 'mouseenter', () => pause('hover', true));
      on(root, 'mouseleave', () => pause('hover', false));
      on(root, 'focusin', () => pause('focus', true));
      on(root, 'focusout', () => pause('focus', false));
      on(root, 'keydown', e => {
        if (e.key === 'ArrowLeft') go(index - 1);
        if (e.key === 'ArrowRight') go(index + 1);
      });
      on(document, 'visibilitychange', () => pause('hidden', document.hidden));
    }

    // Don't follow a link right after a swipe; in admin preview never follow.
    on(track, 'click', e => {
      if (moved || opts.preview) e.preventDefault();
      moved = false;
    }, true);

    go(0);
    return () => { clearTimeout(timer); cleanups.forEach(f => f()); };
  };
})();
