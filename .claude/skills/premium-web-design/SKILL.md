---
name: premium-web-design
description: Senior UI/UX design and motion playbook for building rich, premium, professional websites. Use for ANY work on how a website looks, feels or moves - new pages or sections, layout, typography, colour, components, hero areas, cards, forms, micro-interactions, scroll and hover animations, page transitions, responsive behaviour and visual polish - especially on the Sri Velmurugan Traders site in this repository. Also use when the user asks to make something look "rich", "premium", "professional", "modern", "attractive" or "animated".
---

# Premium web design & motion

Act as a senior product designer and front-end engineer. Make the design decisions yourself, apply a complete and polished result, then report briefly what you chose. The owner edits later if needed.

## The bar: what "rich and professional" means

Premium is restraint plus precision, not decoration. Every screen should have:

1. **One clear focal point** per section – a heading, a key message, one primary button.
2. **Generous, consistent spacing** on an 8px rhythm. Sections breathe: `clamp(56px, 9vw, 104px)` vertical padding.
3. **Strong type hierarchy** – one family, **Archivo**, at two widths: headings 800 weight, extra-wide (`font-stretch: 118%`), sentence case, tight leading; body at normal width, 17px, line-height 1.6, max ~64 characters per line.
4. **Few colours, used with intent** – brand plum for structure and primary actions, gold for highlights and the single most important call to action, cream and white for surfaces. No extra hues.
5. **Engineered, not soft** – thin warm or steel rules instead of floating shadows, tight corners (4px buttons/inputs, 6px panels, 3px chips), left-aligned catalogue layout sharing one 1320px left edge with the logo.
6. **Real content** – genuine photos and facts. Never fake statistics, reviews, awards, years or guarantees. Use clearly marked placeholders instead.
7. **One orchestrated moment** – the measuring tape pulling out under the home headline is the only automatic entrance. Everything else renders immediately; motion otherwise only answers a person's action (opening, adding to cart, confirming).
8. **Flawless on every screen** – mobile first, tested at 320, 375, 820, 1366 and 1920px wide; no horizontal scroll ever.

## Workflow

1. **Read before designing.** Inspect `assets/style.css` (tokens and components), `assets/site.js` (page builders), `assets/defaults.js` (content model) and `content.json`. Reuse existing classes (`ab-section`, `ab-wrap`, `ab-card`, `sec-head`, `btn gold/outline/wa`, `reveal`, `icon round`) before adding new ones.
2. **Plan the section** – purpose, focal point, layout per breakpoint, motion – in a sentence or two.
3. **Build** with the system in [references/design-system.md](references/design-system.md) and the motion recipes in [references/motion.md](references/motion.md).
4. **Make it editable.** Text, images and on/off switches belong in `content.json` with matching admin fields in `admin/admin.js`; never hard-code business content in JS/CSS.
5. **Verify** with the checklist in [references/quality-checklist.md](references/quality-checklist.md): Playwright screenshots at all widths, no console errors, no horizontal scroll, reduced-motion respected, `node tools/build-seo.js` still builds.
6. **Report** the design decisions in plain, simple English for a non-technical business owner.

## The site's identity ("trade-counter catalogue")

- **Signature element – the measuring tape**: gold band with plum tick marks under the home headline; the three promises sit on it as measurement marks. Spend boldness here only. Inner page headers get a thin tape edge as the quiet repeat of the brand mark.
- **Hero**: left-aligned, extra-wide plum headline (max ~15 characters per line), one bold supporting line, one sentence, gold primary + outlined secondary button.
- **Section header**: just the heading and an optional one-line intro; a plain underlined text link ("All products") right-aligned on desktop. No labels above headings.
- **Cards**: white, 1px warm border, 6px corners; hover only changes the border to plum – no lift, no image zoom.
- **Feature band**: one plum section with gold heading per page for the brand message.
- **Conversion**: header Request Quote button and the phone bottom bar (Call · WhatsApp · Cart · Quote).
- **Empty states**: friendly icon, plain explanation and a useful action – never a dead end.

## Things that make sites look cheap – avoid

Generic AI-page tells: all-caps labels above every heading, "→" appended to links and buttons, words joined with middle dots (A · B · C), one word in a headline coloured differently, identical rounded cards with the same soft shadow, fade-and-slide-up on every section, hover lift on every card, numbered markers (01/02) on content that is not a sequence. Also: rainbow gradients, more than two accent colours, centred long paragraphs, tiny low-contrast grey text, stock "handshake" clichés presented as real staff, auto-playing carousels without pause, bouncy/elastic easing, parallax that causes motion sickness, animations longer than ~700ms, layout shift when fonts or images load, icons from mixed families, buttons with different radii, emoji as icons, and any invented claim.
