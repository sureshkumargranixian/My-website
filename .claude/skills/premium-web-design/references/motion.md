# Motion playbook

Good motion is felt, not noticed. It guides attention, confirms actions and makes the site feel crafted.

## House rule for this site

The owner wants a lively, trendy feel: staggered scroll reveals, hover lift and image zoom on cards, glowing buttons, floating badges, the brand marquee and the measuring tape. Use the recipes below freely, keep durations under ~800ms (ambient loops slow and subtle), and always provide the reduced-motion fallback. For reveals use an animation with `backwards` fill (not transitions) so hover transforms keep working.

## Principles

- **Duration**: micro-interactions 150–250ms; entrances 500–700ms; never above 800ms.
- **Easing**: `cubic-bezier(.2, .7, .2, 1)` (smooth "ease-out-quint") for entrances; `ease` for hovers. No bounce/elastic.
- **Distance**: move 12–24px, scale 1.02–1.05. Subtle beats dramatic.
- **Animate only `transform` and `opacity`** (and `filter` sparingly) – they are GPU-cheap and don't cause layout shift.
- **Stagger** groups by 60–90ms per item, max ~6 items, so a grid "flows" in.
- **Always respect `prefers-reduced-motion: reduce`** – show the final state instantly.
- **Never block content**: elements must be readable if JavaScript fails (the SEO build pre-renders HTML without the `reveal` class).

## Recipes (vanilla CSS/JS, no libraries needed)

### 1. Scroll reveal with stagger (extends the existing `.reveal`)

```css
.about .reveal { opacity: 0; transform: translateY(18px); transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); transition-delay: calc(var(--i, 0) * 70ms); }
.about .reveal.in { opacity: 1; transform: none; }
```
```js
// after building a grid: give children an index for the stagger
grid.querySelectorAll('.reveal').forEach((el, i) => el.style.setProperty('--i', i % 6));
```

### 2. Hover lift for cards

```css
.card-x { transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; }
.card-x:hover { transform: translateY(-4px); box-shadow: var(--shadow); border-color: var(--gold); }
.card-x img { transition: transform .5s ease; }
.card-x:hover img { transform: scale(1.04); }
```

### 3. Button press & arrow nudge

```css
.btn:active { transform: translateY(1px) scale(.98); }
.text-link .icon svg { transition: transform .2s ease; }
.text-link:hover .icon svg { transform: translateX(3px); }
```

### 4. Smooth page transitions (View Transitions API, progressive)

```js
function navigate(render) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return render();
  document.startViewTransition(render);
}
// in the router: window.addEventListener('hashchange', () => navigate(() => render(true)));
```
```css
::view-transition-old(root), ::view-transition-new(root) { animation-duration: .35s; }
```

### 5. Hero entrance sequence

Eyebrow → heading → text → buttons, each 90ms later:
```css
.ab-hero .reveal:nth-child(1) { --i: 0 } .ab-hero .reveal:nth-child(2) { --i: 1 } /* … */
```
Optionally a very slow background zoom (Ken Burns) on the hero image only:
```css
@keyframes kb { from { background-size: 105% } to { background-size: 112% } }
.ab-hero { animation: kb 18s ease-out both; }
```

### 6. Sticky header that condenses on scroll

```js
const hdr = document.getElementById('siteHeader');
addEventListener('scroll', () => hdr.classList.toggle('scrolled', scrollY > 24), { passive: true });
```
```css
.site-header { transition: box-shadow .25s ease, padding .25s ease; }
.site-header.scrolled { box-shadow: 0 6px 24px rgba(69,40,63,.10); }
.site-header.scrolled .nav-inner { padding-top: 6px; padding-bottom: 6px; }
```

### 7. Animated underline for nav links

```css
.nav-links a::after { content: ""; position: absolute; left: 14px; right: 14px; bottom: 4px; height: 3px; border-radius: 3px; background: var(--gold); transform: scaleX(0); transition: transform .25s ease; }
.nav-links a:hover::after, .nav-links a[aria-current="page"]::after { transform: scaleX(1); }
```

### 8. Skeleton shimmer while content loads

```css
.skeleton { background: linear-gradient(90deg, var(--cream) 0%, #fff 50%, var(--cream) 100%); background-size: 200% 100%; animation: sk 1.2s ease-in-out infinite; border-radius: 12px; }
@keyframes sk { to { background-position: -200% 0 } }
```

### 9. Toasts and confirmations

Slide up 140% → 0 with `transform`, auto-hide after ~3.5s, `role="status"`. Success panels "pop" in with `scale(.96) → 1` over 500ms.

### 10. Meaningful ambient motion (sparingly)

The Tamil Nadu map pin pulse and dashed route flow are the model: tiny, slow, tied to meaning. Never animate text or large areas continuously.

### Reduced motion – required in every change

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## Libraries (only if a feature truly needs them)

Vanilla CSS/JS covers almost everything here. If a richer effect is genuinely needed, load an exact, pinned version from cdnjs/jsDelivr (e.g. GSAP for complex timelines, Lottie for a supplied brand animation), lazy-load it, and keep the vanilla fallback working.
