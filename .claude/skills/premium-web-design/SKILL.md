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
3. **Strong type hierarchy** – display headings in Plus Jakarta Sans 700–800 with slight negative tracking; body in Inter at 16–18px, line-height 1.6–1.7, max ~70 characters per line.
4. **Few colours, used with intent** – brand plum for structure and primary actions, gold for highlights and the single most important call to action, cream and white for surfaces. No extra hues.
5. **Depth through layering** – soft tinted shadows, 1px warm borders, rounded corners (14–28px), subtle overlap (cards rising over a hero). Never harsh black shadows.
6. **Real content** – genuine photos and facts. Never fake statistics, reviews, awards, years or guarantees. Use clearly marked placeholders instead.
7. **Motion that explains** – things enter, respond and transition smoothly; nothing loops for attention except tiny, meaningful cues (a map pin pulse).
8. **Flawless on every screen** – mobile first, tested at 320, 375, 820, 1366 and 1920px wide; no horizontal scroll ever.

## Workflow

1. **Read before designing.** Inspect `assets/style.css` (tokens and components), `assets/site.js` (page builders), `assets/defaults.js` (content model) and `content.json`. Reuse existing classes (`ab-section`, `ab-wrap`, `ab-card`, `sec-head`, `btn gold/outline/wa`, `reveal`, `icon round`) before adding new ones.
2. **Plan the section** – purpose, focal point, layout per breakpoint, motion – in a sentence or two.
3. **Build** with the system in [references/design-system.md](references/design-system.md) and the motion recipes in [references/motion.md](references/motion.md).
4. **Make it editable.** Text, images and on/off switches belong in `content.json` with matching admin fields in `admin/admin.js`; never hard-code business content in JS/CSS.
5. **Verify** with the checklist in [references/quality-checklist.md](references/quality-checklist.md): Playwright screenshots at all widths, no console errors, no horizontal scroll, reduced-motion respected, `node tools/build-seo.js` still builds.
6. **Report** the design decisions in plain, simple English for a non-technical business owner.

## Signature patterns that read as "premium"

- **Hero**: full-width image under a deep plum gradient tint, short eyebrow line, 2-line display heading, one supporting sentence, a gold primary + outline secondary button, and a strip of 3 benefit cards overlapping the hero's bottom edge.
- **Section header**: small uppercase gold eyebrow (letter-spacing .14em) → heading → one-line intro, optionally a "View all →" text link aligned right on desktop.
- **Cards**: white, 1px warm border, 18–22px radius, icon in a soft gold rounded square, lift 3–4px and border turns gold on hover, image zooms 4–5% inside its frame.
- **Feature band**: one full-width plum section per page with gold heading and a pill-outlined gold highlight line – used for the brand message.
- **Closing CTA**: plum band with large gold heading and 1–2 buttons; on phones the sticky bottom bar (Call · WhatsApp · Cart · Quote) is the conversion path.
- **Empty states**: friendly icon, plain explanation, and a useful action (never a dead end).

## Things that make sites look cheap – avoid

Rainbow gradients, more than two accent colours, centred long paragraphs, tiny low-contrast grey text, stock "handshake" clichés presented as real staff, auto-playing carousels without pause, bouncy/elastic easing, parallax that causes motion sickness, animations longer than ~700ms, layout shift when fonts or images load, icons from mixed families, buttons with different radii, emoji as icons, and any invented claim.
