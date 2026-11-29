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
3. **Strong type hierarchy** – **Bricolage Grotesque** headings (800, tight -0.03em tracking, sentence case, tight leading) with **Manrope** body, 17px, line-height 1.6, max ~64 characters per line.
4. **Few colours, used with intent** – brand plum for structure and primary actions, gold for highlights and the single most important call to action, cream and white for surfaces. No extra hues.
5. **Soft, layered, modern** – rounded shapes, gradients, glass and tinted depth; left-aligned layout sharing one 1320px left edge with the logo.
6. **Real content** – genuine photos and facts. Never fake statistics, reviews, awards, years or guarantees. Use clearly marked placeholders instead.
7. **Lively but purposeful motion** – staggered scroll reveals, hover depth, a brand marquee and the measuring tape drawing out; nothing flashy, all switched off for reduced-motion users.
8. **Flawless on every screen** – mobile first, tested at 320, 375, 820, 1366 and 1920px wide; no horizontal scroll ever.

## Workflow

1. **Read before designing.** Inspect `assets/style.css` (tokens and components), `assets/site.js` (page builders), `assets/defaults.js` (content model) and `content.json`. Reuse existing classes (`ab-section`, `ab-wrap`, `ab-card`, `sec-head`, `btn gold/outline/wa`, `reveal`, `icon round`) before adding new ones.
2. **Plan the section** – purpose, focal point, layout per breakpoint, motion – in a sentence or two.
3. **Build** with the system in [references/design-system.md](references/design-system.md) and the motion recipes in [references/motion.md](references/motion.md).
4. **Make it editable.** Text, images and on/off switches belong in `content.json` with matching admin fields in `admin/admin.js`; never hard-code business content in JS/CSS.
5. **Verify** with the checklist in [references/quality-checklist.md](references/quality-checklist.md): Playwright screenshots at all widths, no console errors, no horizontal scroll, reduced-motion respected, `node tools/build-seo.js` still builds.
6. **Report** the design decisions in plain, simple English for a non-technical business owner.

## The site's identity – "modern trade, alive" (owner-approved direction)

The owner rejected flat, square, "2010-style" boxes. Keep the site trendy, warm and lively:

- **Shapes**: generous radii – cards 24px, panels/sections 32–40px, buttons and chips fully pill-shaped. No square boxes.
- **Depth & light**: plum (#45283F → #7A3470) and gold/amber (#F9D77E → #DE9A2E) gradients, soft glows, tinted layered shadows (`--sh-soft`, `--sh-lift`, `--sh-gold`), faint background glow blobs.
- **Glass**: floating frosted-glass pill menu bar; glass floating badges; glass phone bottom bar.
- **Home hero**: gradient headline text left, rounded photo collage right (asymmetric corner radii) with floating, gently bobbing glass badges; the gold measuring-tape ribbon below carries the three promises.
- **Sections**: cream sections and plum bands are inset, rounded floating panels; "Why choose us" is a bento grid (featured tiles 2×2).
- **Cards**: inset rounded image inside the card, lift 6px + image zoom on hover, gold border glow.
- **Motion**: staggered scroll reveals (`.reveal` + `--i`, animation with `backwards` fill so hover still works), hover depth, button glow, brand marquee, pulsing status dot. Always disabled under `prefers-reduced-motion`.
- **Type**: Bricolage Grotesque headings 800 + Manrope body; sentence case; small uppercase kicker pills only on showcase sections.
- **Flow**: home order = hero → how ordering works → categories → why us → start-small promo → Tamil Nadu map → full product index → brands → closing CTA. Keep placements; restyle rather than reorder unless asked.

## Things that make sites look cheap – avoid

Generic AI-page tells: all-caps labels above every heading, "→" appended to links and buttons, words joined with middle dots (A · B · C), one word in a headline coloured differently, identical rounded cards with the same soft shadow, fade-and-slide-up on every section, hover lift on every card, numbered markers (01/02) on content that is not a sequence. Also: rainbow gradients, more than two accent colours, centred long paragraphs, tiny low-contrast grey text, stock "handshake" clichés presented as real staff, auto-playing carousels without pause, bouncy/elastic easing, parallax that causes motion sickness, animations longer than ~700ms, layout shift when fonts or images load, icons from mixed families, buttons with different radii, emoji as icons, and any invented claim.
