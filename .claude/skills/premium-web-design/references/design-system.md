# Design system – Sri Velmurugan Traders

All tokens live at the top of `assets/style.css`. Use the variables, never raw hex values in new rules.

## Colour

| Token | Value | Use |
|---|---|---|
| `--plum` | #45283F | Primary brand, headings, primary buttons, feature bands |
| `--plum-2` | #5C3754 | Gradients, hover state of plum buttons |
| `--plum-dark` | #2A1826 | Footer, toasts |
| `--gold` | #E8B84A | Single most important CTA, highlights, active states, icons on plum |
| `--gold-soft` | #F7E7BE | Icon backgrounds, offer chips |
| `--gold-ink` | #A87A16 | Gold-coloured text on light backgrounds (passes contrast) |
| `--cream` | #FBF6EC | Alternate section background, input fields |
| `--line` | #EADFCB | Borders and dividers |
| `--text` / `--muted` | #2A1B27 / #6B5C67 | Body / secondary text |

Rules: gold text is only allowed on plum or as `--gold-ink` on light backgrounds. Alternate white and cream sections; at most one plum band between them. WhatsApp green (#25D366) only on WhatsApp buttons.

## Type

- Two families: **Bricolage Grotesque** (headings, buttons, brand; weight 800, `letter-spacing: -0.03em`, line-height ~1.08, sentence case) and **Manrope** (body 400–700, 17px, line-height 1.6). Metallic gold text uses the animated `foil` gradient; showcase panels (Offers / Best Sellers) are dark aurora panels with conic gold card frames, a hanging velvet offer tag and a gold best-seller seal (SVG, from `offerTag()` / `bestSeal()` in site.js). Background: warm paper, drifting aurora glows, 4–5% film grain on `.decor::after`. Shadows are layered (`--sh-soft`, `--sh-lift`).
- Added neutral: `--steel` #5F6770 for rules and secondary text; `--ink` #26171F for body text.
- Fluid sizes – always `clamp()`:
  - Display (hero h1): `clamp(2.1rem, 6.4vw, 3.9rem)`
  - Page h1: `clamp(1.8rem, 5vw, 2.8rem)`
  - Section h2: `clamp(1.6rem, 4vw, 2.4rem)`
  - Card h3: `1.1–1.3rem`
  - No all-caps eyebrow labels (they are hidden site-wide).
- Inputs are at least 16px (prevents iOS zoom).

## Space & layout

- Container: `.ab-wrap` / `.page` (max 1320px, same left edge as the header logo) with side padding `clamp(16px, 4vw, 32px)`.
- Section padding: `clamp(56px, 9vw, 104px) 0`.
- Grids: `repeat(auto-fill, minmax(min(100%, 260–300px), 1fr))` so cards reflow without breakpoints; two-column splits switch at 900px.
- Breakpoints in use: 480, 600, 640, 760, 900, 1024, 1200px. Header collapses to the menu button below 1200px; the sticky mobile bar appears below 768px.

## Shape & depth

- Radius: buttons/chips pill (999px); inputs 14px; cards 24px (`--radius`); panels and sections 32–40px (`--r-lg`, `--r-xl`).
- Depth: `--sh-soft` at rest, `--sh-lift` on hover, `--sh-gold` under gold buttons; gradients `--g-plum`, `--g-gold`.
- Borders: `1px solid var(--line)`; dashed borders mean "placeholder / coming soon".

## Components (reuse)

- Buttons: `.btn` (plum), `.btn.gold`, `.btn.outline`, `.btn.outline-light` (on plum), `.btn.wa`, sizes `.sm` / `.lg`. Min touch target 44px.
- Icons: `icon(name, 'icon round')` in `site.js` – one line-icon family, 1.8 stroke. Add new icons to `ICONS` in the same style (24×24, round caps).
- Cards: `.ab-card`, `.cat-card`, `.prod-card`, `.brand-card`, `.ct-card`, `.mv-card`.
- Sections: `.ab-section`, `.ab-cream`, `.ab-philosophy` (plum band), `.ab-hero`, `.page-head`.
- Lists: `.chip`, `.chip-row`, `.tick-list`, `.ab-promise`.

## Imagery

- Real business photos first; brand-coloured illustrations (assets/about, assets/categories) only as clearly replaceable placeholders.
- Product photos: `object-fit: contain` on white with padding; scene photos: `object-fit: cover`.
- Always width/height or aspect-ratio to prevent layout shift; `loading="lazy"` except the first visible image; meaningful `alt` text including the product name and "wholesale" where natural.
- Logos keep their natural shape – never crop, stretch or round them.
