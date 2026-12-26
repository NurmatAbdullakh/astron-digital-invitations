# Invitation template collection — implementation specification

- **Task:** TASK-ASTRON-TEMPLATES-001
- **Branch:** `feat/real-invitation-templates`, based on PR #15 (`feat/product-design-motion`)
- **Owners:** Business Analyst (requirements) → UI/UX Designer (this spec) → Frontend Engineer
- **Inputs:**
  - Issue #6 (product brief, summarised in `docs/production/ISSUE-6-CODE-AUDIT-AND-IMPLEMENTATION-PLAN.md`);
  - `docs/design/PRODUCT-VISUAL-DESIGN-AND-MOTION.md` (direction, motion and accessibility rules, still in force);
  - the code on this branch:
    - `src/lib/invitations/templates.ts`, `draft.ts`, `initials.ts`;
    - `src/components/invitations/InvitationArtwork.tsx`, `EnvelopeIntro.tsx`;
    - `src/app/[locale]/i/[slug]/page.tsx`, `templates/page.tsx`, `templates/[template]/page.tsx`, `create/InvitationBuilder.tsx`, `invite/page.tsx`;
    - `src/app/globals.css`, `motion.css`, `catalog-first.css`.
- **Figma:** N/A. No Figma file exists. This document and the reference screenshots attached to the task during implementation are the design source.

---

## 1. Intent, scope and collection rules

The product is simple: **choose a ready template → fill in the wizard → pay → get a link and a QR code.**

Today the 3 templates are one card (`InvitationArtwork`) where only the ornament and colour change. Each template must become a **complete one-page invitation site** with its own visual identity from the envelope to the footer.

**Built only from the 7 existing fields** of `InvitationDetails`: `title`, `hosts`, `date`, `time`, `venue`, `address`, `message`. The PO's limits:

- no new data fields;
- no database migrations;
- no new API;
- no business logic.

Customers cannot change colours, fonts or layouts. There are no AI-generated designs (Issue #6).

### 1.1 Page structure (identical order for all 8 templates)

| # | Block | Content | Shown when |
|---|---|---|---|
| 0 | Envelope intro | Existing `EnvelopeIntro`, restyled per template | Always (skipped with reduced motion, as today) |
| 1 | Hero | Kicker («ПРИГЛАШАЕМ ВАС»), `hosts`, `title`, short date; template-specific layout | Always |
| 2 | Message | `message`, or the default `note` copy when empty | Always |
| 3 | Date & time | Full date, weekday, `time` | `date` is valid |
| 4 | Countdown | Days, hours, minutes and seconds to the start, computed in the browser. Display only; nothing is stored or sent. | `date` is valid and less than 24 h have passed since the start |
| 5 | Place | `venue`, `address`, «Открыть на карте» link | `venue` or `address` set; the link only when `address` is set |
| 6 | Closing | Closing line + `hosts` as a signature | Always |
| 7 | Footer | «Astron · Digital invitations» + "Create your own invitation" link (existing) | Always |

### 1.2 Collection-wide rules (one quality family, Astron's calm premium direction)

| Rule | Value for every template |
|---|---|
| Content column | Sections 2–6: `width: min(100% - 32px, 560px)`, 640 px at ≥ 768 px. The hero is full-bleed. |
| Vertical rhythm | 56 px between sections on mobile, 88 px at ≥ 768 px. Card padding 28/22 px on mobile, 40/36 px on desktop. |
| Motion | `--ease-paper` (`cubic-bezier(.22,1,.36,1)`). Transform and opacity only. One signature entrance played once after the envelope opens, plus at most one slow ambient loop. All off with `prefers-reduced-motion`. |
| Text | Reading text ≥ 16 px (message ≥ 18 px), labels ≥ 12 px, paragraph line-height ≥ 1.5. |
| Buttons and links | The map link is a button-styled `<a>`, ≥ 48 px high. The footer link has a ≥ 44 px hit area. |
| Icons | Map pin SVG (`M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z` + circle r 2.6), coloured by tokens. No emoji. |
| Minimum data | The page looks complete with only `hosts`, `title` and `date` (§5.3). |

## 2. The collection at a glance

| # | id | Name uz / ru / en | Recommended for | Heading / body font | Hero concept |
|---|---|---|---|---|---|
| 1 | `botanical` | Botanika / Ботаника / Botanical | wedding, family | Cormorant Garamond / Manrope | Centred arched window with line-drawn branches climbing its sides |
| 2 | `editorial` | Editorial / Журнал / Editorial | wedding, birthday, corporate | Playfair Display / Manrope | Magazine cover: masthead, huge stacked names, accent cover block, ruled info strip |
| 3 | `minimal` | Minimal / Минимализм / Minimal | wedding, family, corporate, graduation | Manrope only | Date-led: giant thin "12.06" numerals, names small beneath, left-aligned |
| 4 | `night` | Yulduzli tun / Звёздная ночь / Starry Night | wedding, birthday, corporate | Forum / Manrope (Cormorant italic) | v2 «Lantern sky» (§10.9): gold-leaf crescent, hanging lanterns, initials as constellations |
| 5 | `heritage` | Naqsh / Узоры / Heritage | family, wedding | Prata / Manrope | Pomegranate band with geometric star border and a rosette medallion; cream lower half |
| 6 | `confetti` | Konfetti / Конфетти / Confetti | birthday, graduation | Unbounded / Manrope | Tilted "sticker" card with a bold outline and hard shadow on butter yellow, confetti shapes, age badge |
| 7 | `summit` | Sammit / Саммит / Summit | corporate | Manrope 800 / Manrope + IBM Plex Mono | Dark hero with visible grid lines; event title first; 2×2 facts grid |
| 8 | `campus` | Kampus / Кампус / Campus | graduation | Unbounded / Manrope + IBM Plex Mono | Giant outlined class year, mortarboard, diagonal yellow ribbon with the facts |

Event coverage: wedding 5 · birthday 3 · family 3 · corporate 4 · graduation 3. Every catalogue filter shows ≥ 3 designs.

## 3. Architecture (for the engineer)

### 3.1 Registry: `src/lib/invitations/templates.ts`

This is the only place that knows about templates. `draft.ts` (server validation) imports it, so **no `next/font` or React imports here.**

```ts
export type TemplateFontKey = "manrope" | "playfair" | "cormorant" | "prata" | "unbounded" | "plexMono";
export type TemplateTokens = {
  bg: string; surface: string; soft: string; ink: string; muted: string;
  accent: string; accentInk: string; line: string;
  heroBg: string; heroInk: string; heroAccent: string;
  deco: string[];                       // decorative only, never text
};
export type TemplateShape = { radius: string; controlRadius: string; border: string; shadow: string };
export type EnvelopeTokens = { paper: string; paperDeep: string; flap: string; seal: string; sealDeep: string; sealInk: string;
  sealShape: "round" | "square" | "star" | "medallion" };

export const invitationTemplates = [
  { id: "botanical", order: 1,
    name: { uz: "Botanika", ru: "Ботаника", en: "Botanical" }, description: { uz, ru, en },
    recommendedFor: ["wedding", "family"],
    fonts: { heading: "cormorant", body: "manrope" /*, mono: "plexMono" */ },
    tokens: { … }, shape: { … }, envelope: { … } },
  …
] as const satisfies readonly InvitationTemplate[];
```

- **Keep** `isInvitationTemplateId` and `getInvitationTemplate` (the fallback stays `botanical`), plus the `InvitationTemplateId` type.
- **Add** `templatesFor(eventType | "all")`, which returns the registry in `order`, filtered by `recommendedFor`.
- **Add** `templateStyle(template)`, which returns a `CSSProperties`-compatible record of the custom properties in §3.2. Font keys map to `var(--font-<key>)` with fallbacks.
- **Remove** `theme`, `marker` and the `InvitationTheme` type. Update the consumers:
  - `invite/page.tsx`: `theme` becomes optional and ignored. Drop the `["sage","rose","sand"]` check and the template/theme match check, so old preview links keep opening.
  - `InvitationBuilder.tsx` (~line 206, the `theme: selectedTemplate.theme` in the preview URL): stop sending it.
- **Remove** every hard-coded `["botanical", "editorial", "minimal"]` list and the per-page `names` / `descriptions` / `templateNames` arrays. They live in `templates/page.tsx`, `templates/[template]/page.tsx` and `InvitationBuilder.tsx`. Read from the registry.

### 3.2 Token contract (CSS custom properties)

The page root sets them: `<main className="tpl-page" data-template={id} style={templateStyle(t)}>`. CSP already allows inline styles (`style-src 'self' 'unsafe-inline'` in `next.config.ts`).

| Property | Meaning |
|---|---|
| `--t-bg`, `--t-surface`, `--t-soft` | Page background, card surface, tinted fill (countdown tiles) |
| `--t-ink`, `--t-muted` | Main text, secondary text |
| `--t-accent`, `--t-accent-ink` | Highlights, map button; text on accent |
| `--t-line` | Decorative hairlines and card borders (no contrast duty) |
| `--t-hero-bg`, `--t-hero-ink`, `--t-hero-accent` | Hero colours (equal to bg, ink and accent for light heroes) |
| `--t-focus` | `var(--t-accent)` on the page; `var(--t-hero-accent)` inside the hero and on a dark envelope |
| `--t-font-heading`, `--t-font-body`, `--t-font-mono` | Font stacks |
| `--t-radius`, `--t-radius-control`, `--t-border`, `--t-shadow` | Shape |
| `--t-env-paper`, `--t-env-paper-deep`, `--t-env-flap`, `--t-env-seal`, `--t-env-seal-deep`, `--t-env-seal-ink` | Envelope |
| `--t-deco-1` … `--t-deco-4` | Decorative colours |

**Where the styles live:**
- **New stylesheet** `src/app/templates.css`, imported in `layout.tsx` after `motion.css`.
- **Shared layout** of the blocks in §1.1 (`.tpl-message`, `.tpl-date`, `.tpl-countdown`, `.tpl-place`, `.tpl-closing`, `.tpl-footer`) is written once using tokens only.
- **Per-template differences** are grouped under `[data-template="…"]` selectors, one commented block per template.
- **No per-template copies of block components.** Only the hero differs per template in React.

**Envelope:** `.envelope-back`, `.envelope-pocket`, `.envelope-flap` and `.envelope-seal` in `motion.css` switch their hard-coded colours to `--t-env-*`, with today's values as `var()` fallbacks so nothing else changes. The seal shape is set per template with `[data-template] .envelope-seal` (radius or `clip-path`). `.envelope-sparkles i` uses `var(--t-deco-1, var(--gold-soft))`.

### 3.3 Palettes and checked contrast

Ratios are WCAG 2.x relative luminance, computed from these hex values. The unit test `templates.test.ts` must recompute them from the registry and fail below these thresholds:

- **4.5:1:** ink, muted and accent on bg, surface and soft; accent-ink on accent; hero-ink on hero-bg.
- **3:1:** hero-accent on hero-bg (used for large text, focus rings and decoration).

| id | bg | surface | soft | ink | muted | accent | accent-ink | line | hero-bg / hero-ink / hero-accent |
|---|---|---|---|---|---|---|---|---|---|
| botanical | #F3F4EE | #FBFBF7 | #E6EADF | #24332A | #56645A | #4F6B4B | #FFFFFF | #D9DFD2 | = bg / ink / accent |
| editorial | #F5F0E8 | #FFFFFF | #EDE4D8 | #1B1916 | #5C554D | #A3442A | #FFFFFF | #D9CFC2 | = bg / ink / accent |
| minimal | #FBF8F7 | #FFFFFF | #F3ECEB | #1F1B1C | #695F61 | #94505A | #FFFFFF | #EAE2E2 | = bg / ink / accent |
| night | #0E1729 | #16223A | #1D2C48 | #F4ECDD | #B8B1A4 | #D8B46A | #1A1409 | #2B3A57 | = bg / ink / accent |
| heritage | #F8F1E6 | #FFFBF4 | #F1E3CF | #2B1F1A | #65554B | #1F4E79 | #FFFFFF | #E6D6BF | #8E2F25 / #FFF6E8 / #E9C46A |
| confetti | #FFF3D1 | #FFFFFF | #FFE7A8 | #1D1A38 | #4A4668 | #C8285A | #FFFFFF | #1D1A38 | = bg / ink / accent |
| summit | #FFFFFF | #F4F5F7 | #E8ECF4 | #0F1720 | #525B67 | #1D44D8 | #FFFFFF | #DDE1E7 | #0F1720 / #FFFFFF / #7D97FF |
| campus | #F4F1E8 | #FFFFFF | #ECE6D6 | #102A43 | #4A5A6B | #B42318 | #FFFFFF | #D8D2C2 | #102A43 / #FFFFFF / #F2B705 |

Checked ratios (rounded to 0.1; exact values all clear their threshold):

| id | ink/bg | ink/surf | ink/soft | muted/bg | muted/surf | muted/soft | accent/bg | accent/surf | accent-ink/accent | hero-ink/hero-bg | hero-accent/hero-bg |
|---|---|---|---|---|---|---|---|---|---|---|---|
| botanical | 12.0 | 12.8 | 10.9 | 5.6 | 6.0 | 5.1 | 5.4 | 5.7 | 5.9 | 12.0 | 5.4 |
| editorial | 15.5 | 17.5 | 13.9 | 6.5 | 7.3 | 5.8 | 5.4 | 6.1 | 6.1 | 15.5 | 5.4 |
| minimal | 16.1 | 17.0 | 14.6 | 5.8 | 6.2 | 5.3 | 5.6 | 5.9 | 5.9 | 16.1 | 5.6 |
| night | 15.2 | 13.5 | 11.9 | 8.4 | 7.4 | 6.5 | 9.1 | 8.0 | 9.3 | 15.2 | 9.1 |
| heritage | 14.2 | 15.5 | 12.7 | 6.3 | 6.9 | 5.6 | 7.7 | 8.4 | 8.7 | 7.6 | 4.9 |
| confetti | 15.1 | 16.7 | 13.7 | 8.0 | 8.9 | 7.3 | 4.9 | 5.4 | 5.4 | 15.1 | 4.9 |
| summit | 18.0 | 16.5 | 15.2 | 6.9 | 6.3 | 5.8 | 7.3 | 6.7 | 7.3 | 18.0 | 6.7 |
| campus | 13.0 | 14.6 | 11.8 | 6.3 | 7.1 | 5.7 | 5.8 | 6.6 | 6.6 | 14.6 | 8.1 |

Other pairs used in §4, also checked:

| Template | Pair | Ratio | Rule |
|---|---|---|---|
| heritage | `#FFFFFF` on `#8E2F25` | 8.1 | |
| heritage | hero-ink on envelope flap `#7A271F` | 9.2 | |
| confetti | ink on deco `#FFB020` | 9.1 | |
| confetti | ink on deco `#5BA3FF` | 6.5 | |
| confetti | ink on deco `#14A38B` | 5.3 | |
| confetti | ink on `#E8487A` | 4.49 | Fails for small text: **pink is decorative only** |
| confetti | accent on soft | 4.41 | In confetti, **accent text never sits on soft**; labels on tiles use ink |
| summit | `#0F1720` on `#7D97FF` | 6.7 | |
| summit | hero muted `#C9CED6` on hero-bg | 11.4 | |
| campus | `#102A43` on `#F2B705` | 8.0 | |
| campus | `#D8DEE6` on hero-bg | 10.8 | |

Deco colours (never text unless listed above):

| Template | Deco colours |
|---|---|
| botanical | `#A9B9A0` leaf lines, `#C8D3BF` leaf fill |
| night | `#D8B46A`, `#F4ECDD` (stars) |
| heritage | `#C9A227` gold, `#2F7D7A` turquoise, `#8E2F25` pomegranate, `#E9C46A` |
| confetti | `#FFB020`, `#5BA3FF`, `#14A38B`, `#E8487A` |
| summit | `#1D44D8` |
| campus | `#F2B705` |

### 3.4 Fonts

All fonts come from `next/font/google`, are self-hosted at build (CSP `font-src 'self'` unchanged), and have Latin + Cyrillic support. This was checked in `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`. Google's `latin` subset includes U+02BB and U+2018, so the Uzbek oʻ / o‘ render.

| Family | `next/font` export | Weights / styles | Used by |
|---|---|---|---|
| Manrope (existing) | `Manrope` | 200, 300, 400, 500, 600, 700, 800 (adds 200, 300, 800) | all (body); minimal, summit (headings) |
| Playfair Display (existing) | `Playfair_Display` | 400, 500, 600, 700 + italic (adds 700) | editorial; Astron UI |
| **Cormorant Garamond** | `Cormorant_Garamond` | 400, 500 + italic 400 | botanical |
| **Prata** | `Prata` | 400 | night, heritage |
| **Unbounded** | `Unbounded` | 600, 700, 800 | confetti, campus |
| **IBM Plex Mono** | `IBM_Plex_Mono` | 400, 500 | summit, campus |

That is **4 extra families** (limit 5).

- Declare them in a new `src/app/template-fonts.ts` with `subsets: ["latin", "cyrillic"]`, `display: "swap"`, **`preload: false`**, and the variables `--font-cormorant`, `--font-prata`, `--font-unbounded` and `--font-plex-mono`.
- Add the `.variable` classes to `<html>` in `layout.tsx`. A browser downloads a font file only when text uses it, so each page fetches only its own template's files.
- Fallback stacks:
  - serif: `Georgia, "Times New Roman", serif`;
  - Unbounded: `"Arial Black", system-ui, sans-serif`;
  - mono: `ui-monospace, Menlo, monospace`.

### 3.5 Components

```
src/components/invitations/
  TemplatePage.tsx        // root <main data-template style> + EnvelopeIntro + Hero + blocks 2–7; props: template, locale, eventType, details, mode
  TemplateHero.tsx        // dispatcher: heroes[template.id]
  heroes/BotanicalHero.tsx … CampusHero.tsx   // 8 files: layout + inline SVG ornaments only
  TemplateOrnaments.tsx   // <SectionMark template/> above block titles, <Divider template/> between blocks
  InvitationBlocks.tsx    // Message, DateTime, Place, Closing, Footer — shared markup, styled by tokens
  Countdown.tsx           // "use client"; display-only timer (§3.6)
```

- **Hero props** (identical for all 8):

  ```ts
  { template; locale; eventType; hosts; title; date /*ISO*/; time; venue; labels; mode: "page" | "compact" }
  ```

  `labels` is the page translations (invite, date, time, place).
- **Block titles:** a `<header class="tpl-head"><SectionMark/><h2 id=…>…</h2></header>` used by Date & time, Countdown and Place. Message and Closing have no visible heading (the message is a `<p>` under an `sr-only` h2 «Приглашение» / «Taklifnoma» / «Invitation»). `index` (1-based among the blocks shown) is passed for editorial and summit.
- **Dividers:** `TemplatePage` puts `<Divider/>` between consecutive rendered blocks 2–6 (filter out hidden blocks first).
- **Delete `InvitationArtwork.tsx`,** then remove its CSS in `globals.css`: the `/* Shared, fully composed invitation artwork */` block, all `.invitation-artwork*` and `.artwork-*` rules, and `.preview-sage|sand|rose` and `.studio-preview-stage .invitation-preview.preview-*` if `grep` shows no remaining user.
- **Viewport colour:** add `generateViewport` on `i/[slug]/page.tsx` with `themeColor` = template `heroBg`. Set `color-scheme: dark` on `[data-template=night]`.

### 3.6 Countdown and map link (no data, no API)

- **`Countdown`:**
  - Client component. Its prop is `startsAt` (ISO string), built on the server from `date` + `time` in Tashkent time (UTC+05:00, no DST): `${date}T${time || "00:00"}:00+05:00`.
  - It renders nothing on the server (`now === null` → placeholders «··»), then ticks every second after mount. This avoids a hydration mismatch.
  - After the start: «Сегодня — тот самый день!» / «Bugun — bayram kuni!» / «Today is the day!». Twenty-four hours after the start it renders nothing.
  - Markup: `role="timer"`, `aria-live="off"`, `aria-labelledby` its title.
  - Unit plurals use `Intl.PluralRules`:
    - ru: день|дня|дней, час|часа|часов, минута|минуты|минут, секунда|секунды|секунд;
    - uz: kun, soat, daqiqa, soniya (no plural);
    - en: day|days, hour|hours, minute|minutes, second|seconds.
  - It stores nothing and sends nothing.
- **Map link:**
  - Shown only when `address` is non-empty.
  - Built in a pure helper `mapsSearchUrl(venue, address)` = `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent([venue, address].filter(Boolean).join(", "))`. On phones, this opens the Google Maps app or the browser.
  - `target="_blank" rel="noopener noreferrer"`. The label is «Открыть на карте» / «Xaritada ochish» / «Open in maps», with the pin icon.
  - Unit-test the helper with Cyrillic, Uzbek ‘ and `&`. The provider is a PO decision (§9 Q4).

### 3.7 Where each surface renders what

| Surface | What renders |
|---|---|
| Public page `/[locale]/i/[slug]` | `TemplatePage mode="page"`: envelope, hero (`min-height: 100svh`, capped at 920 px), blocks 2–7 with real data. Replaces `InvitationArtwork` + the old footer. |
| Shareable preview `/[locale]/invite?data=` | `TemplatePage mode="page"` without the envelope (this is the builder's free preview link). Old links with `theme` still open. |
| Template preview `/[locale]/templates/[template]` | Keeps the site header and the copy column (name, description, event chip, CTA). The artwork column becomes a **phone frame** containing `TemplatePage mode="page"` with sample data (§7) and no envelope. The frame is 390 px wide, radius 28 px, 1 px `#e4e2d8` border, height `min(80vh, 820px)`, `overflow-y: auto`, labelled «Пример приглашения» / «Taklifnoma namunasi» / «Sample invitation». Below 1024 px it is full width and 70vh tall. `generateStaticParams` and metadata come from the registry (8 × 3). |
| Builder live preview (`InvitationBuilder.tsx`, `.guided-preview-stage`) | `.tpl-frame` (`data-template`, tokens, `container-type: inline-size`, `aspect-ratio: 9/16`, radius 20 px, `overflow: hidden`) containing `TemplateHero mode="compact"` with the host's typed data, updated live. Empty hosts fall back to the builder's existing placeholder copy. No envelope, no motion. The template name in the review summary comes from the registry. |
| Catalogue card and hero fan (`/[locale]/templates`) | `.tpl-thumb` (3:4, `container-type: inline-size`, `overflow: hidden`, `aria-hidden`) containing `TemplateHero mode="compact"` with the selected category's sample data (§7), cropped as in each template's "Thumbnail" row. The fan shows the first 3 templates of the filtered list. |

**Compact mode:** no `100svh`, no envelope, no motion. The hero fills its frame. Every hero size is written in container units (`font-size: clamp(min, Ncqi, max)`), so one component scales from a 220 px card to a 1280 px page. `.tpl-page` also gets `container-type: inline-size`.

## 4. The templates

Sizes are for 390 px (mobile) unless marked **D** (desktop, ≥ 1024 px). "s/m/l" are the name-length buckets from §5.1. Every `h2` uses `--t-font-heading`.

Each template's block table uses the same rows:

| Row | Block |
|---|---|
| Title | Section mark + h2 for Date & time, Countdown and Place |
| Divider | Between blocks |
| Cards | The container of the Date, Countdown and Place blocks |
| Message | Block 2 |
| Date & time | Block 3 |
| Countdown | Block 4 |
| Place | Block 5 |
| Closing | Block 6 |
| Footer | Block 7 |

### 4.1 `botanical`: Botanika / Ботаника / Botanical

| | |
|---|---|
| Description | uz «Ravoq va yashil novdalar — nafis va tabiiy» · ru «Арка и живые ветви — нежно и естественно» · en «An arched window of climbing greenery — soft and natural» |
| For | wedding, family |
| Fonts | Cormorant Garamond 400/500 + italic 400 (headings, names, numbers); Manrope 400/500/600 |
| Shape | radius 20 px, control radius 999 px, border 1 px `--t-line`, shadow `0 18px 40px -28px rgba(36,51,42,.35)` |

**Hero (centred arch)**
- Background `--t-bg` with a radial `--t-soft` glow behind the arch.
- **Arch:** centred box, width 84 % (D 460 px), height 76svh (D 760 px).
  - `border-radius: 999px 999px 0 0`, 1 px `--t-accent` border at 45 % opacity.
  - Inner second line via `::before` at `inset: 8px`, same radius, 25 % opacity.
- **Inside the arch, centred, top to bottom:**
  1. Kicker: Manrope 600 11 px, `letter-spacing: .28em`, uppercase, `--t-muted`, top margin 18 % of the arch height.
  2. Names: Cormorant italic 400, s 58 / m 46 / l 36 px (D ×1.4), line-height 1.02, `--t-ink`. Name 1, then the joiner on its own line (Cormorant italic 30 px `--t-accent`), then name 2.
  3. Title: Manrope 500 13 px uppercase `.2em` `--t-muted`.
  4. **Date row:** three cells divided by 1 px `--t-line` verticals: weekday (Manrope 500 12 px uppercase) | day (Cormorant 500 44 px) over month (Manrope 500 12 px uppercase) | year (Manrope 500 12 px).
  5. Venue: Cormorant italic 20 px (omitted if empty).
- **Ornament:** two mirrored SVG branches (`viewBox 0 0 80 420`, 64 px wide on mobile) hugging the outside left and right of the arch, from its bottom up to about 70 % of its height.
  - Stem: a cubic S-curve.
  - 7 alternating almond leaves, `M0 0 C6 -9 18 -9 24 0 C18 9 6 9 0 0Z`, rotated ±38°.
  - Stroke `--t-deco-1` 1.2 px, leaf fill `--t-deco-2` at 50 %.
  - The right branch is `scaleX(-1)`. The current `BotanicalOrnament` curve may be reused.

**Blocks**

| Block | Style |
|---|---|
| Title | Sprig (28 × 14 SVG: short curved stem + 2 leaves, `--t-accent`) 10 px above the h2 in Cormorant 500 34 px, centred |
| Divider | 140 px hairline `--t-line` with a centred 4-petal flower (4 ellipses rx 3 ry 6 at 0/90°, centre dot), `--t-accent` |
| Cards | `--t-surface`, radius 20, border, shadow, centred text |
| Message | Cormorant italic 24 px/1.4, centred, `--t-ink`, max 30 ch; sprig below |
| Date & time | Full date in Cormorant 500 30 px; weekday Manrope 500 13 px uppercase `--t-muted`; time Cormorant italic 26 px `--t-accent` («в 18:00» / «soat 18:00 da» / «at 6:00 pm» per §5.2) |
| Countdown | 4 circles 68 px (D 88), fill `--t-soft`, 1 px `--t-line`; number Cormorant 500 30 px; label Manrope 600 11 px uppercase `--t-muted` under each circle |
| Place | Venue Cormorant 500 26 px; address Manrope 15 px `--t-muted`; map button: pill, `--t-accent` fill, `--t-accent-ink` text, Manrope 600 15 px |
| Closing | Closing line Cormorant italic 22 px; hosts Cormorant 500 28 px |
| Footer | `--t-soft` band; sprig; Astron line Manrope 12 px `--t-muted`; link `--t-accent` |

**Envelope:** paper `#F1F2EA` → deep `#E2E7DA`, flap `#DCE3D3`. Seal: round wax, radial `#6E8A69` → `#4F6B4B` → `#3C5239`; initials Cormorant italic 22 px `#FFFFFF`.

**Motion:** after open, the branches draw in (`stroke-dashoffset`, 1.8 s) and the leaves scale .85 → 1, staggered 60 ms. Ambient: none.

**Thumbnail:** the top 75 % of the arch (kicker, names, date row) with the branches.

### 4.2 `editorial`: Editorial / Журнал / Editorial

| | |
|---|---|
| Description | uz «Jurnal muqovasidek: katta harflar va aniq setka» · ru «Как обложка журнала: крупный шрифт и строгая сетка» · en «Like a magazine cover: big type and a strict grid» |
| For | wedding, birthday, corporate |
| Fonts | Playfair Display 600/700 + italic 400; Manrope 400/500/700 |
| Shape | radius 0, control radius 0, border 1 px `--t-ink`, shadow none |

**Hero (magazine cover)**
- Left-aligned, padding 20 px.
- **Masthead:** flex row with «№ 01» (Manrope 700 11 px `.18em`) on the left and the numeric date «12.06.2027» on the right. Below: a 1 px `--t-ink` rule, then a second row with `kicker · title`, uppercase, Manrope 700 11 px `--t-muted`.
- **Names:** Playfair 600, s 76 / m 60 / l 44 px (D up to 150 px), line-height .92, `letter-spacing: -.02em`, one name per line. The joiner is Playfair italic 400 at 0.45× size in `--t-accent`, inline at the start of line 2.
- **Cover block:** full width, aspect 5/4 (D 4/5), 20 px below the names, fill `--t-accent`. It holds a giant Playfair italic «&» (or the single initial for one host) in `--t-accent-ink` at 35 % opacity, size 60cqi, centred. (There are no photos in this product.)
- **Info strip:** 1 px `--t-ink` rules top and bottom. Grid `repeat(auto-fit, minmax(0, 1fr))` with up to 3 cells: DATE, TIME, PLACE (venue). Label Manrope 700 11 px uppercase `--t-muted`; value Playfair 500 18 px. Empty cells are not rendered.
- **D:** 12-column grid. Masthead across all columns; names in columns 1–7, vertically centred; cover block in columns 8–12 (max height 78vh); info strip across all columns.

**Blocks**

| Block | Style |
|---|---|
| Title | Left-aligned row: index «01» (Playfair italic 22 px `--t-accent`) and a 1 px `--t-ink` rule filling the rest; h2 below in Playfair 700 34 px |
| Divider | None (the title rule separates blocks) |
| Cards | Flat on `--t-bg`, no box |
| Message | Playfair italic 24 px/1.4 left; first letter is a 3-line drop cap (`::first-letter`, Playfair 700, `--t-accent`) |
| Date & time | Two columns split by a 1 px `--t-ink` vertical: full date (Playfair 600 30 px) + weekday (Manrope 700 12 px uppercase) on the left, time (Playfair 600 30 px) on the right |
| Countdown | One row of 4 cells split by 1 px `--t-ink` verticals; number Playfair 600 34 px (D 46); label Manrope 700 11 px uppercase, left-aligned |
| Place | Venue Playfair 600 26 px; address Manrope 15 px `--t-muted`; map button: `--t-ink` fill, `--t-bg` text, Manrope 700 13 px uppercase `.14em`, radius 0, trailing «→» |
| Closing | Playfair italic 22 px + hosts Playfair 700 26 px, left; 1 px rule above |
| Footer | Full-bleed `--t-ink`, `--t-bg` text, «ASTRON» masthead line; link underlined |

**Envelope:** paper `#EFE7DA` → `#E3D8C8`, flap `#E8DECF`. Seal: **square** 64 px, radius 2, `#1B1916` with a 1 px `#A3442A` inner border; initials Playfair italic 20 px `#F5F0E8`.

**Motion:** names rise line by line inside `overflow: hidden` wrappers (translateY 100 % → 0, 700 ms, 90 ms stagger); the cover block scales 1.04 → 1 (1.2 s).

**Thumbnail:** masthead, names and the top third of the cover block.

### 4.3 `minimal`: Minimal / Минимализм / Minimal

| | |
|---|---|
| Description | uz «Faqat sana va ismlar — ko‘p havo, ortiqcha hech narsa yo‘q» · ru «Только дата и имена — много воздуха, ничего лишнего» · en «Just the date and the names — lots of air, nothing extra» |
| For | wedding, family, corporate, graduation |
| Fonts | Manrope 200/300/500/700 only |
| Shape | radius 0, control radius 0, border 1 px `--t-line`, shadow none |

**Hero (date-led)**
- Left-aligned, padding 24 px, content bottom-aligned within 100svh.
- **Top:** kicker Manrope 500 12 px `.24em` uppercase `--t-muted`.
- **Date:**
  - «12.06» in Manrope 200, `font-size: clamp(96px, 34cqi, 240px)`, line-height .85, `letter-spacing: -.04em`, tabular numerals, `--t-ink`.
  - «2027» below in Manrope 300 40 px `--t-muted`, followed by a 10 px `--t-accent` dot.
- A 48 × 1 px `--t-ink` hairline.
- **Names:** Manrope 500, s 30 / m 26 / l 22 px, one name per line; joiner Manrope 300 `--t-muted`.
- **Details:** a 2-column `<dl>`. Label Manrope 700 11 px uppercase `--t-muted`; value Manrope 500 14 px. Items: title, time, venue (each omitted if empty).
- **D:** date at left (up to 240 px), names and details in a right column on the date's baseline.
- **No date** (builder only): the names take the giant role in Manrope 300 64 px.

**Blocks**

| Block | Style |
|---|---|
| Title | 24 × 1 px `--t-accent` line, then h2 Manrope 300 30 px, left |
| Divider | Full-width 1 px `--t-line` |
| Cards | Flat on bg |
| Message | Manrope 300 22 px/1.5 left, max 28 ch |
| Date & time | One line: full date Manrope 500 22 px, «·», time Manrope 500 22 px `--t-accent`; weekday Manrope 400 15 px `--t-muted` under it |
| Countdown | 2 × 2 grid (D 1 × 4): number Manrope 200 48 px tabular; label Manrope 500 13 px `--t-muted` beside it, baseline-aligned |
| Place | Venue Manrope 500 20 px; address Manrope 15 px `--t-muted`; map button: 1 px `--t-ink` outline, `--t-ink` text, radius 0; on hover / focus it fills `--t-ink` with white text |
| Closing | Manrope 300 20 px + hosts Manrope 500 18 px, left |
| Footer | Hairline + one 12 px line |

**Envelope:** paper `#FFFFFF` → `#F3ECEB`, flap `#F6F0EF`. Seal: round 60 px, flat `#94505A`; initials Manrope 500 16 px `#FFFFFF`.

**Motion:** the date fades and rises 8 px (800 ms), then the names (150 ms later). Ambient: none.

**Thumbnail:** date numerals, year and names.

### 4.4 `night`: Yulduzli tun / Звёздная ночь / Starry Night

> Superseded by §10.9 (v2 art direction).

| | |
|---|---|
| Description | uz «To‘q osmon, yulduzlar va oltin — kechki bayram uchun» · ru «Тёмное небо, звёзды и золото — для вечернего праздника» · en «Midnight sky, stars and gold — for an evening celebration» |
| For | wedding, birthday (milestone or jubilee), corporate (gala) |
| Fonts | Prata 400 (names, headings, numbers); Manrope 400/500/600 |
| Shape | radius 6 px, control radius 6 px, border 1 px `--t-line`, shadow `0 20px 50px -30px rgba(0,0,0,.6)` |

**Hero (centred night sky)**
- Full-bleed `linear-gradient(180deg, #0E1729, #16223A)`.
- **Star field:** two pseudo-element layers, each 12 `radial-gradient(1px 1px at X% Y%, #F4ECDD 50%, transparent 51%)` (the second layer 1.5 px at 70 %), `background-size: 390px 640px`, repeat. Hand-spread positions.
- **Centred stack:**
  1. Crescent SVG 44 px: a `--t-accent` circle masked by an offset circle (`<mask>`, cx +12).
  2. Kicker Manrope 600 11 px `.32em` `--t-accent`.
  3. Names Prata s 52 / m 42 / l 32 px (D ×1.6), `--t-ink`. Joiner in Prata 30 px `--t-accent` on its own line.
  4. Gold rule: 72 px line, a 12 px 4-point star (`M12 0L14 10 24 12 14 14 12 24 10 14 0 12 10 10Z`), 72 px line.
  5. Full date Manrope 500 15 px uppercase `.2em` `--t-ink`.
  6. Weekday · time Manrope 14 px `--t-muted`.
  7. Venue Prata 18 px `--t-muted`.
- **D:** two decorative constellations (SVG, 5 dots joined by 0.5 px `--t-accent` lines at 40 %), top-left and bottom-right.

**Blocks**

| Block | Style |
|---|---|
| Title | 14 px 4-point star `--t-accent` above the h2 in Prata 30 px |
| Divider | 160 px gold hairline at 35 % with a 10 px star centred |
| Cards | `--t-surface`, 1 px `--t-line`, radius 6; inner frame `::before` inset 6 px in `--t-accent` at 22 % |
| Message | Prata 22 px/1.5 centred |
| Date & time | Full date Prata 28 px; weekday Manrope 500 13 px uppercase `.2em` `--t-muted`; time Prata 26 px `--t-accent` |
| Countdown | Tiles `--t-soft` with a 2 px `--t-accent` top border; number Prata 34 px; label Manrope 600 11 px `--t-muted` |
| Place | Venue Prata 24 px; address `--t-muted`; map button: `--t-accent` fill, `--t-accent-ink` text, radius 6 |
| Closing | Prata 22 px + hosts Prata 28 px `--t-accent` |
| Footer | Star field continues at 50 %; text `--t-muted`; link `--t-accent` |

**Envelope:** paper `#1D2C48` → `#16223A`, flap `#22335A`. Seal: round gold, radial `#E9CF95` → `#D8B46A` → `#A8843F`; initials Prata 20 px `#1A1409`. Hint text `--t-muted`.

**Motion:** ambient twinkle on the two star layers (opacity 1 ↔ .45, 4 s / 6 s alternate, no per-star animation). Entrance: the crescent fades in, then one light sweep crosses the names (pseudo-element translateX, 1.4 s).

**Thumbnail:** crescent, names, gold rule and stars.

### 4.5 `heritage`: Naqsh / Узоры / Heritage

| | |
|---|---|
| Description | uz «Milliy naqshlar, anor rangi va zarhal — oilaviy bayram uchun» · ru «Национальные узоры, гранатовый цвет и золото — для семейного торжества» · en «Uzbek-inspired patterns, pomegranate and gold — for family celebrations» |
| For | family (beshik to‘y, sunnat to‘y, kelin salom, anniversaries), wedding |
| Fonts | Prata 400 (names, headings); Manrope 400/500/600 |
| Shape | radius 4 px, control radius 4 px, border 1 px `--t-line`, shadow `0 14px 34px -24px rgba(43,31,26,.4)` |

**Originality rule:** every motif is simple original geometry (circles, rotated squares, ellipses), inspired by Central Asian tile and embroidery traditions. Do not trace or copy any existing suzani, ikat or tile artwork. No calligraphy, script or religious symbols.

**Hero (two-tone with medallion)**
- **Upper band** (62 % of the hero): `--t-hero-bg` `#8E2F25`.
- **Pattern strips:** 28 px strips at the top of the band and at its bottom.
  - Inline SVG `<pattern>`, 28 × 28 tile: an 8-point star made of two 14 px squares (one rotated 45°), stroke `#E9C46A` 1 px, no fill, with a 3 px `#2F7D7A` centre dot.
  - Use `useId()` for the pattern id, because several heroes can share one page (catalogue).
- **Medallion** (rosette), 132 px (D 180), centred, 36 px below the top strip. SVG `viewBox -50 -50 100 100`, `aria-hidden`:
  - 12 petals (ellipse rx 5 ry 14 at r 34, every 30°), `#E9C46A`;
  - circle r 22, stroke `#2F7D7A` 3 px;
  - 8-point star (two 22 px squares), `#E9C46A`;
  - centre circle r 5, `#8E2F25`.
- **In the band:** kicker Manrope 600 11 px `.28em` `--t-hero-accent`; names Prata s 46 / m 38 / l 30 px `--t-hero-ink`; joiner Prata 24 px `--t-hero-accent`.
- **Band edge:** scalloped lower edge (24 px semicircles via a repeating `radial-gradient` mask, or an SVG wave path, whichever is simpler) into the cream.
- **Lower half** on `--t-bg`, centred: title Manrope 600 13 px uppercase `.2em` `--t-accent` (indigo); date Prata 28 px `--t-ink`; weekday · time Manrope 14 px `--t-muted`; venue Prata 18 px.
- **D:** band 70vh, medallion 200 px, names up to 72 px.

**Blocks**

| Block | Style |
|---|---|
| Title | 16 px 8-point star `#C9A227` between two 24 px `--t-accent` lines; h2 Prata 30 px |
| Divider | 240 × 14 px strip of the star pattern at 60 % |
| Cards | `--t-surface`, 1 px `--t-line`, radius 4, 4 px `#8E2F25` top border, 14 px L-shaped gold corner brackets top-left and top-right (`::before`/`::after`, 1.5 px `#C9A227`) |
| Message | Prata 21 px/1.55 centred; mini medallion (40 px) above |
| Date & time | Full date Prata 28 px; weekday Manrope 500 13 px uppercase; time in an indigo pill (`--t-accent` fill, white Manrope 600 15 px) |
| Countdown | Octagonal tiles (`clip-path: polygon(14% 0,86% 0,100% 14%,100% 86%,86% 100%,14% 100%,0 86%,0 14%)`) in `--t-soft`; number Prata 30 px; label `--t-muted` |
| Place | Venue Prata 24 px; map button indigo fill, white, radius 4 |
| Closing | Prata 22 px + hosts Prata 28 px; pattern strip below |
| Footer | Pattern strip, then text on `--t-bg` |

**Envelope:** paper `#8E2F25` → `#7A271F`, flap `#9A3A2E`. A 6 px gold dashed line along the flap edge (`repeating-linear-gradient` of `#E9C46A`). Seal: **medallion**, round 68 px `#E9C46A` with a 12-scallop edge (`clip-path`); initials Prata 20 px `#2B1F1A`. Hint text `--t-muted` (the page behind is cream).

**Motion:** on open, the medallion rotates −30° → 0 with opacity (1.6 s) and the petals fade in, staggered. The strips slide in from ±12 px. Ambient: none.

**Thumbnail:** pomegranate band with the top strip, medallion and names.

### 4.6 `confetti`: Konfetti / Конфетти / Confetti

| | |
|---|---|
| Description | uz «Yorqin ranglar, katta harflar va konfetti — quvnoq bayram uchun» · ru «Яркие цвета, крупные буквы и конфетти — для весёлого праздника» · en «Bright colours, big letters and confetti — for a joyful party» |
| For | birthday (kids, teens, adults), graduation |
| Fonts | Unbounded 600/800 (headings, names, numbers); Manrope 500/600/700 |
| Shape | radius 20 px, control radius 999 px, border 2 px `--t-ink`, shadow `6px 6px 0 var(--t-ink)` (hard) |

**Premium guard:** bright but disciplined. Four deco colours only, generous whitespace, no clip-art (no balloons, animals or cartoons), rotations ≤ 3°.

**Hero (sticker card)**
- Background `--t-bg`.
- **Confetti:** 14 absolutely positioned shapes (`aria-hidden`) around the edges, away from the text:
  - circles 12–16 px;
  - triangles 16 px (`clip-path: polygon(50% 0,100% 100%,0 100%)`);
  - rounded bars 8 × 22 px rotated ±25°;
  - 2 squiggles (SVG `M0 6 Q5 0 10 6 T20 6 T30 6`, stroke 3 px, round caps).
  - Colours cycle through `--t-deco-1..4`.
- **Sticker card:** centred, width 88 % (D 520 px), `--t-surface`, 3 px `--t-ink` border, radius 28, shadow `8px 8px 0 var(--t-ink)`, `rotate(-2deg)`, padding 32/24. Contents:
  1. Kicker chip: pill, `--t-accent` fill, white Manrope 700 12 px uppercase.
  2. Names: Unbounded 800, s 44 / m 34 / l 26 px (D ×1.5), line-height 1.05, sentence case.
  3. Joiner: a 40 px `#FFB020` circle with the joiner in Unbounded 600 15 px ink, on its own line.
  4. Title: Unbounded 600 18 px `--t-accent`.
- **Age badge:** shown when the title contains a standalone number 1–120 (`/(?:^|\s)(\d{1,3})(?=\D|$)/`), e.g. «Malikaga 7 yosh».
  - A 96 px 12-point starburst (polygon alternating r 48/38), `#FFB020`, 2 px ink stroke.
  - The number in Unbounded 800 38 px ink (30 px for 3 digits).
  - Placed at the card's top-right (`top: -28px; right: -16px; rotate(8deg)`), `aria-hidden` (the title says it).
  - With no number: a 64 px starburst with a 4-point star.
- **Chip row** under the card: pills with a 2 px ink border, Manrope 700 14 px ink.
  - Chips: date (`#FFB020` fill), weekday + time (`#5BA3FF`), venue (`#14A38B`).
  - Chips wrap; empty ones are skipped.

**Blocks**

| Block | Style |
|---|---|
| Title | h2 Unbounded 800 26 px with a highlighter (`background: linear-gradient(transparent 58%, #FFB020 58%)`, inline, `box-decoration-break: clone`); a small `#5BA3FF` squiggle above |
| Divider | 5 dots, 10 px, in the deco colours, 8 px apart |
| Cards | `--t-surface`, 2 px ink, radius 20, hard shadow; Date, Countdown and Place cards alternate `rotate(-.6deg)` / `rotate(.6deg)` |
| Message | Manrope 600 20 px/1.5 centred |
| Date & time | Full date Unbounded 800 26 px; weekday Manrope 700 14 px uppercase; time in a `--t-ink` chip with white Unbounded 600 18 px |
| Countdown | 4 tiles filled `#FFB020`, `#5BA3FF`, `#14A38B` and `--t-soft`; 2 px ink border, radius 16; number Unbounded 800 30 px ink; label Manrope 700 12 px ink. **No accent text on tiles.** |
| Place | Venue Unbounded 600 20 px; map button: `--t-accent` fill, white Unbounded 600 14 px, radius 999, shadow `4px 4px 0 var(--t-ink)`; `:active` → `translate(2px,2px)` with shadow `2px 2px 0` |
| Closing | Unbounded 600 20 px + hosts Unbounded 800 24 px; 3 confetti dots |
| Footer | `--t-ink` band with `--t-bg` text |

**Envelope:** paper `#FFD6E2` → `#FFC2D3`, flap `#FFB3C8`. Seal: **star**, a 72 px 12-point starburst `clip-path` in `#FFB020`; initials Unbounded 700 16 px `#1D1A38`.

**Motion:**
- On open, the sticker pops (scale .92 → 1, `cubic-bezier(.34,1.56,.64,1)`, 600 ms).
- The envelope sparkles become 30 confetti pieces falling once (translateY −10vh → 105vh, rotate 0 → 540°, 2.6 s, delays from a fixed list), then the layer is removed. Implement this as a `pieces` prop on `EnvelopeIntro` (default 14) plus `[data-template=confetti]` CSS.
- Ambient: the hero shapes bob ±4 px (6 s alternate).

**Thumbnail:** sticker card with names and age badge, plus confetti.

### 4.7 `summit`: Sammit / Саммит / Summit

| | |
|---|---|
| Description | uz «Qat’iy setka va aniq ma’lumotlar — korporativ tadbir uchun» · ru «Строгая сетка и ясная информация — для корпоративного события» · en «A strong grid and clear facts — for company events» |
| For | corporate |
| Fonts | Manrope 800 (headings) and 400/600 (body); IBM Plex Mono 400/500 (labels, numbers) |
| Shape | radius 8 px, control radius 8 px, border 1 px `--t-line`, shadow none |

**Content priority:** the **title** is the headline; `hosts` (company or team) is the byline.

**Hero (dark grid)**
- Full-bleed `--t-hero-bg`.
- **Grid lines:** `repeating-linear-gradient(90deg, rgba(255,255,255,.08) 0 1px, transparent 1px 25%)` (4 columns; D 12 at 8.333 %).
- **Top bar:** hosts in Manrope 700 14 px white on the left; kicker in IBM Plex Mono 500 12 px uppercase `#C9CED6` on the right.
- **Accent bar:** 64 × 6 px `--t-hero-accent`, 18vh from the top.
- **Title:** Manrope 800, s 50 / m 40 / l 32 px (bucket by **title**; D up to 96 px), line-height 1, `letter-spacing: -.03em`, white, left-aligned.
- **Facts grid:** 2 × 2 cells, each with 1 px `rgba(255,255,255,.16)` borders and padding 14. Cells: DATE, TIME, VENUE, ADDRESS. Label IBM Plex Mono 500 12 px uppercase `--t-hero-accent`; value Manrope 600 16 px white (address 14 px `#C9CED6`). Missing cells are removed; a lone last cell spans 2 columns.

**Blocks**

| Block | Style |
|---|---|
| Title | Full-width 1 px `--t-line` above, IBM Plex Mono 500 13 px «02 /» `--t-accent`, then h2 Manrope 800 28 px, left |
| Divider | None; blocks alternate full-bleed bands of `--t-bg` and `--t-surface` (even blocks: `box-shadow: 0 0 0 100vmax var(--t-surface); clip-path: inset(0 -100vmax)`) |
| Cards | Flat inside their band |
| Message | Manrope 400 18 px/1.6 left, max 34 ch |
| Date & time | Two mono cells: label IBM Plex Mono 12 px uppercase `--t-muted`; values Manrope 800 24 px (date) and IBM Plex Mono 500 24 px (time) |
| Countdown | Departure-board style: 4 cells split by 1 px `--t-line`; number IBM Plex Mono 500 36 px; label IBM Plex Mono 400 12 px uppercase `--t-muted` |
| Place | Venue Manrope 800 22 px; address `--t-muted`; map button `--t-accent` fill, white, radius 8, Manrope 700 |
| Closing | Manrope 600 18 px + hosts Manrope 800 20 px |
| Footer | `--t-ink` band, white text, mono line «ASTRON / DIGITAL INVITATIONS» |

**Envelope:** paper `#FFFFFF` → `#E8ECF4`, flap `#F4F5F7`. Seal: **square** 64 px, radius 12, `#1D44D8`; initials Manrope 800 16 px `#FFFFFF`.

**Motion:** on open, the grid lines grow (`scaleY` 0 → 1 from the top, 800 ms), the title fades and rises, and the fact cells stagger in at 70 ms intervals.

**Thumbnail:** top bar, accent bar, title and the first facts row.

### 4.8 `campus`: Kampus / Кампус / Campus

> Superseded by §10.13 (v2 art direction).

| | |
|---|---|
| Description | uz «Bitiruvchilar uchun: katta yil raqami, shapka va lenta» · ru «Для выпускников: крупный год выпуска, шапочка и лента» · en «For graduates: a big class year, a cap and a ribbon» |
| For | graduation |
| Fonts | Unbounded 700/800 (headings, year, names); IBM Plex Mono 500 (ribbon, times); Manrope 400/500/600 |
| Shape | radius 12 px, control radius 10 px, border 1 px `--t-line`, shadow `0 12px 30px -22px rgba(16,42,67,.45)` |

**Hero (class year poster)**
- `--t-hero-bg` navy, 100svh.
- **Year:** the event year, Unbounded 800, `font-size: clamp(120px, 40cqi, 340px)`, line-height .8, `color: transparent; -webkit-text-stroke: 2px var(--t-hero-accent)`. Top-left, bleeding slightly off the right edge. `aria-hidden` (the full date is in normal text). Fallback without a date: «★».
- **Mortarboard SVG** (120 × 90, `--t-hero-ink`, `aria-hidden`), over the year's top-right, rotated −12°:
  - diamond `polygon(0,22 60,0 120,22 60,44)`;
  - band `rect` 70 × 22 under the centre;
  - tassel: line to (100, 60) plus a 6 × 14 rounded rect in `--t-hero-accent`.
- **Text block** (bottom-left):
  1. Kicker IBM Plex Mono 500 12 px uppercase `--t-hero-accent`.
  2. Names / class Unbounded 700, s 40 / m 32 / l 26 px white.
  3. Title Manrope 500 16 px `#D8DEE6`.
- **Ribbon:** full-bleed band across the lower hero, `rotate(-4deg)`, `--t-hero-accent` background, 48 px tall.
  - One line of IBM Plex Mono 500 13 px uppercase `#102A43`: `date ✦ time ✦ venue` (skip empty parts), `nowrap`, ellipsis.
  - Static, not a marquee.
  - `aria-hidden`; a visually hidden `<p>` repeats the facts for screen readers.

**Blocks**

| Block | Style |
|---|---|
| Title | 16 × 22 px pennant (`clip-path: polygon(0 0,100% 50%,0 100%)`) `--t-accent` before the h2 in Unbounded 700 24 px, left |
| Divider | 3 chevrons (10 px, 2 px `--t-accent` borders, rotate 45°) centred |
| Cards | `--t-surface`, 1 px `--t-line`, radius 12, 6 px `--t-ink` left border |
| Message | Manrope 500 19 px/1.55 left |
| Date & time | Full date Unbounded 700 24 px; weekday Manrope 600 13 px uppercase `--t-muted`; time in a navy pill (white IBM Plex Mono 500 16 px) |
| Countdown | Scoreboard: 4 navy tiles (`--t-ink`), radius 10; number IBM Plex Mono 500 34 px `#F2B705` (8.0:1); label Manrope 600 12 px uppercase `--t-muted` under each tile |
| Place | Venue Unbounded 700 20 px; map button `--t-accent` red fill, white Unbounded 600 14 px, radius 10 |
| Closing | Unbounded 700 20 px + hosts Manrope 600 17 px |
| Footer | Navy band, white text, 4 px yellow top line |

**Envelope:** paper `#102A43` → `#0B1F33`, flap `#163556`. Seal: round 64 px `#F2B705`, a 4-point star above the initials (Unbounded 700 15 px `#102A43`). Hint text `--t-muted` (the page behind is cream).

**Motion:** on open, the cap "tosses" once (translateY −24 px with rotate −12° → 6° → −12°, 900 ms), the ribbon slides in from the left (translateX −20 % → 0, 700 ms), and the year fades in.

**Thumbnail:** year, cap and the top of the ribbon.

## 5. Content rules

### 5.1 Helpers (pure functions in `src/lib/invitations/`, unit-tested)

- **`splitHosts(hosts)`** returns `{ first, joiner, second } | { single }`.
  - Splits on the **first** standalone connector token: `va`, `и`, `and`, `&`, `+`. Matching is case-insensitive and between spaces.
  - The joiner is shown as typed, so the language is preserved. Reuse the connector set in `initials.ts`.
  - Examples: «Abdulazizbek va Mohinabonu» → Abdulazizbek / va / Mohinabonu. «Семья Каримовых» → single.
- **`dateParts(iso, locale)`** returns `{ day, monthName, monthNumber, year, weekday, full, numeric }`. Use **own month and weekday tables** (deterministic regardless of server ICU), not `Intl`.

  | Locale | Months | Weekdays | `full` |
  |---|---|---|---|
  | ru | genitive: января … декабря | понедельник … воскресенье | «12 июня 2027» |
  | uz | yanvar, fevral, mart, aprel, may, iyun, iyul, avgust, sentabr, oktabr, noyabr, dekabr | dushanba, seshanba, chorshanba, payshanba, juma, shanba, yakshanba | «12-iyun 2027-yil» |
  | en | — | — | «June 12, 2027» |

  `numeric` is «12.06.2027» in every locale. The weekday comes from `${date}T12:00:00+05:00`.
- **`nameScale(lines)`** returns `"s"` when the longest line is ≤ 10 characters, `"m"` for ≤ 16, `"l"` otherwise. The hero sets `data-scale`. Summit applies it to the title.
- **`mapsSearchUrl(venue, address)`**: see §3.6.

### 5.2 Locale copy (all three at equal quality; add to the `translations` object of the public page or a shared `invitation-copy.ts`)

| Key | uz | ru | en |
|---|---|---|---|
| `invite` (existing) | SIZNI TAKLIF ETAMIZ | ПРИГЛАШАЕМ ВАС | YOU ARE INVITED |
| `messageTitle` (sr-only) | Taklifnoma | Приглашение | Invitation |
| `dateTitle` | Sana va vaqt | Дата и время | Date and time |
| `timeFormat` | soat {t} da | в {t} | at {t} (24 h, e.g. «at 18:00») |
| `countdownTitle` | Bayramgacha qoldi | До праздника осталось | Time until the celebration |
| `countdownToday` | Bugun — bayram kuni! | Сегодня — тот самый день! | Today is the day! |
| `placeTitle` | Manzil | Место проведения | Venue |
| `mapLink` | Xaritada ochish | Открыть на карте | Open in maps |
| `closing` | Sizni kutib qolamiz! | Ждём вас! | We look forward to seeing you! |
| `note` (existing default message) | Sizni kutib qolamiz | Будем рады вас видеть | We look forward to seeing you |
| `sampleFrame` | Taklifnoma namunasi | Пример приглашения | Sample invitation |

When the message is empty, the default `note` and the `closing` line would say almost the same thing. In that case, change the closing to: uz «Ko‘rishguncha!» / ru «До встречи!» / en «See you there!».

**Remove** the hard-coded English decorations of the old artwork («AN INVITATION TO CELEBRATE», «WITH LOVE», «EST. IN LOVE · 2027», «THE DAY WE CELEBRATE», «MADE FOR YOUR MOMENT»). No English appears on uz or ru pages. «№ 01» and «ASTRON» are language-neutral.

### 5.3 Long text and missing fields

**Long text**
- All display text gets `text-wrap: balance; overflow-wrap: break-word; hyphens: manual`. Never `break-all`.
- The joiner split keeps «Abdulazizbek» (bucket m) on one line at 360 px in every template.
- Hosts (≤ 70 characters) without a connector use the l bucket and wrap between words.
- Titles (≤ 90 characters) are small text everywhere except summit, where the l bucket gives 32 px.
- The address (≤ 140 characters) is always body text. There is no ellipsis except in the campus ribbon, which is duplicated in full in hidden text.
- The message (≤ 220 characters, may contain line breaks) uses `white-space: pre-line`.

**Missing fields.** Required for publishing: `hosts` + a valid `date` (`isInvitationComplete`). `title` has a default per event type in the builder.

| Missing | Behaviour |
|---|---|
| time | Omit the time element and its separators; the countdown targets 00:00 (Tashkent); editorial, summit and campus cells or parts are removed |
| venue | Hero venue line or cell removed; Place block shows only the address |
| address | No map link; Place block shows only the venue |
| venue and address | Place block hidden |
| message | Default `note` copy; closing switches to «До встречи!» |
| title (builder only) | Builder default; heroes never print an empty line |
| hosts (builder preview only) | Builder placeholder |

**Minimum-data look.** With only `hosts`, `title` and `date`, every template shows:
- the full hero (names, title, date);
- the message (default copy);
- the Date block;
- the countdown;
- the closing and footer.

That is 5 designed blocks, enough to look complete. Each hero's composition is centred on names + date, so it never looks empty.

## 6. Catalogue (`/[locale]/templates`)

- **Filter fix.** Today the filter does not filter: the grid and count always use all `invitationTemplates`, and only the sample title changes. Use `const shown = templatesFor(category)` for the grid, the count and the hero fan.
- **Count:** ru «{n} дизайн|дизайна|дизайнов» via `Intl.PluralRules`; uz «{n} ta dizayn»; en «1 design / {n} designs».
- **Card:**
  1. Thumbnail (§3.7).
  2. `0{n} / SIGNATURE` index (keep).
  3. `name[lang]`.
  4. `description[lang]`.
  5. **Event chips:** localised `recommendedFor`, Manrope 600 12 px, pill, 1 px `#e4e2d8`. The selected category's chip is ink-filled.
  6. "Preview →".
- **Links** carry `?category=`. With "all", they carry the template's first `recommendedFor` (not always "wedding"). The same applies to the preview page CTA `/create?type=…&template=…`.
- **Chrome:** the catalogue keeps the Astron UI (paper, ink, gold, tilt E4, reveal E5). Only the thumbnails show the template designs.
- **Unchanged:** the event landing pages `/[locale]/[category]` keep their copy. Any template list they show must also use `templatesFor`.

## 7. Sample content (catalogue, preview page, QA)

| Event | uz | ru | en |
|---|---|---|---|
| wedding | Aziza va Mirjalol · «Nikoh to‘yi» | Азиза и Мирджалол · «Свадьба» | Aziza & Mirjalol · «Wedding» |
| birthday | Malika · «Malikaga 7 yosh» | Малика · «Малике 7 лет» | Malika · «Malika turns 7» |
| family | Karimovlar oilasi · «Beshik to‘yi» | Семья Каримовых · «Бешик-той» | The Karimov family · «Beshik celebration» |
| corporate | Jamoamiz · «Yil yakunlari 2027» | Наша команда · «Итоги года 2027» | Our team · «Year in review 2027» |
| graduation | 11-B sinfi · «Bitiruv kechasi» | 11 «Б» класс · «Выпускной вечер» | Class 11B · «Graduation night» |

- **Common values:** date 2027-06-12, time 18:00, venue «Villa Garden», address «Toshkent, Amir Temur ko‘chasi» / «Ташкент, улица Амира Темура» / «Tashkent, Amir Temur street». The message is the existing `note` copy of the preview page.
- **QA long set:**
  - hosts «Abdulazizbek va Mohinabonu» / «Абдулазизбек и Мохинабону»;
  - a 90-character title;
  - a 140-character address;
  - a 220-character message with two line breaks.
- **QA minimum set:** hosts + title + date only.

## 8. Build order and QA

1. **Registry, tokens and fonts:**
   - `templates.ts` (8 entries), `templateStyle`, `templatesFor`, `template-fonts.ts`;
   - `templates.test.ts` (8 unique ids, 3-locale names and descriptions, ≥ 2 templates per event type, hex format, contrast thresholds from §3.3);
   - helpers and tests (`splitHosts`, `dateParts`, `nameScale`, `mapsSearchUrl`).
2. **Shared page structure:** `TemplatePage`, `InvitationBlocks`, `Countdown`, `TemplateOrnaments`, envelope CSS variables, `templates.css` shared rules. Verify botanical end to end on the public page.
3. **Redesigned existing templates:** heroes and CSS for botanical, editorial and minimal. Remove `InvitationArtwork` and its CSS. Wire the builder compact preview, `/invite` and the preview page phone frame.
4. **Catalogue:** filter fix, registry-driven cards and chips, plurals.
5. **New templates:** night, heritage, confetti, summit, campus. Each enters the registry only together with its hero, so the catalogue never lists an unfinished design.

**QA matrix (attach screenshots to the task):**
- 8 templates × {390, 768, 1280} px × {uz, ru, en} with sample data;
- 8 × 390 px with the long set and with the minimum set;
- reduced motion on 2 templates;
- keyboard-only on `night` and `minimal` (envelope button → hero → map link → footer link; visible focus everywhere);
- Lighthouse accessibility ≥ 95 and the font requests on one public page.

## 9. Decisions for the Product Owner

1. **Redesign applies to existing invitations.** Already-published botanical, editorial and minimal invitations change appearance on deploy (same data and link). **Default: yes.**
2. **Names of the new templates** (Yulduzli tun, Naqsh, Konfetti, Sammit, Kampus) and the Russian rename «Редакционный» → «Журнал». **Default: as specified.**
3. **Envelope for corporate (`summit`).** **Default:** the envelope stays on for all 8. The alternative is to skip it for summit.
4. **Map provider for "Open in maps".** **Default:** a Google Maps search URL. The alternative is Yandex Maps (`https://yandex.uz/maps/?text=…`), which is widely used in Uzbekistan. It is a one-line change in `mapsSearchUrl`.
5. **Heritage cultural review.** Please review the pomegranate, indigo and gold palette and the geometric motifs for local fit before launch.
6. **Confetti age badge.** It is derived from the first number in the title (e.g. «Malikaga 7 yosh»), with no new field. **Default: on.**

---

## 10. v2 art direction (flagship: `botanical`)

**Why v2.** After the first pass, the PO said: «мне не понравился дизайн, слишком простой». The first brief asked for simple line ornaments, a token system and 8 templates at once, and the result was clean but flat. The PO then narrowed v2 to **one flagship template** («один хватит»): `botanical`, made truly premium. Night stays as in commit 96c57bf. The other templates are redone one at a time at this level; `heritage` is the second (§10.7, which supersedes §4.5).

This section **supersedes §4.1 for `botanical`**. The data rules (§1, §5), the page order and the other templates are unchanged.

### 10.1 Concept: "Garden letter" (Bog‘dagi maktub / Письмо из сада)

| | |
|---|---|
| Mood | A hand-written letter tucked into a spring garden in bloom. Romantic, soft morning light, watercolour on cotton paper, a touch of gold. |
| References in words (nothing copied) | Botanical watercolour wedding stationery; pressed flowers on letter paper; letterpress with gold foil; garden roses, anemones and silver-dollar eucalyptus in a loose bridal bouquet. |
| Signature moment | Two bouquets cover the screen around a green wax seal with the couple's initials. Then they part to the sides, petals fall, and the arched letter rises with the names in script. Petals keep drifting across the hero. |
| Composition, 390 px | A full-height arched paper letter (318 design px) on ivory paper. Bouquets overlap its top-left and bottom-right shoulders; smaller sprays sit on the other two corners; a blurred foliage layer lies behind. The letter holds: sprig crest → kicker → names → title → composed date → time and venue. |
| Composition, 1280 px | The same letter at 410 design px (≈ 530 px), centred. Larger bouquets frame it from all four corners and stay outside the text column. The blurred foliage fills the wide sides. |

**Palette and roles**

| Role | Hex | Use |
|---|---|---|
| bg / heroBg | `#F7F2EA` | Ivory paper (with grain) |
| surface | `#FFFDF8` | Letter and cards |
| soft | `#F1E7DC` | Footer band |
| ink | `#2C3A2F` | Names, headings, body (10.8:1) |
| muted | `#5B675C` | Secondary text |
| accent | `#52704E` | Sage: time, map button (white on it 5.6:1) |
| deco-3 | `#7F6036` | Gold ink for small caps labels (≥ 4.7:1 on bg, surface and soft) |
| foil | `#6F5128 → #B08A4E` gradient | Large numerals and the monogram only (≥ 3:1) |
| art | blush `#E3A79C`, rose `#CF8580`, cream `#EFD8BC`, peach `#EDB79B`, leaf `#6C8A66`, eucalyptus `#7C9D96` | Illustration only, never text |

**Type**

| Role | Font | Notes |
|---|---|---|
| Names, section titles, signature, monogram | **Great Vibes** 400 (script) | Latin and Cyrillic. Glyphs verified in Chrome from the built font files: ʻ ‘ ’, Ж щ Ё ё й Ю. |
| Numerals, message, date words, venue | **Cormorant Garamond** 500/600 + italic | Large old-style numerals ("12", countdown) |
| Labels, body | Manrope | Caps labels at .2–.34em tracking |

### 10.2 Illustration (original, generated)

All art is original vector drawing built from simple geometry:

- bezier leaves with veins;
- layered petal rings for garden roses;
- anemones with stamen hearts;
- eucalyptus, olive, willow and fern sprays;
- waxflowers, berries, baby's breath and watercolour washes.

The art is deterministic (seeded). It is softened by an SVG turbulence displacement for a watercolour edge. Nothing is traced or copied.

- **Source:** `docs/design/templates-v2/generate-botanical-art.mjs`. Run it with `node` to regenerate.
- **Output:** `public/templates/botanical/`.

| File | Content | Size |
|---|---|---|
| `cluster-a.svg`, `cluster-b.svg` | Corner bouquets (≈ 560 paths, 110 circles each; 3 layers: back sprays, mid sprays and collars, blooms and foreground leaves) | 51 KB each |
| `cluster-c.svg` | Small accent bouquet (shoulders, letter corners, place card) | 18 KB |
| `wreath.svg` | Monogram wreath | 16 KB |
| `foliage-back.svg` | Blurred foliage (deepest parallax layer) | 5 KB |
| `ring.svg`, `sprig.svg`, `petal.svg`, `paper.svg` | Countdown leaf ring, divider sprig, petal, paper grain | 12 KB |
| **Total** | | **≈ 155 KB raw, ≈ 39 KB gzip** |

All art is CSS `background-image`: decorative by construction, and fetched only where a botanical hero, thumb or page renders.

### 10.3 Sections

| Block | Design |
|---|---|
| Divider | `sprig.svg` (two sprays from a tiny bloom). The section titles carry no second mark. |
| Section title | Great Vibes 46 px |
| Message | A letter card with a double gold hairline and pressed-flower bouquets on two corners; Cormorant italic 25 px |
| Date and time | An arch-topped card. Composed date: weekday │ foil "12" over the month in italic │ year, between gold hairlines. The time sits in a pill with two gold diamonds. The plain full date stays in the DOM for screen readers (the composition is `aria-hidden`). |
| Countdown | Four Cormorant numerals inside leaf rings |
| Place | A card with a bouquet on its corner and a sage map pill with a soft shadow |
| Closing | Foil monogram (initials and "&") in the wreath, the closing line, and a script signature |
| Footer | A soft paper band with the sprig |

### 10.4 Motion (transform and opacity only; all off with `prefers-reduced-motion`)

1. **Intro (public page):** `EnvelopeIntro variant="leaves"`.
   - The two bouquets and a wax seal cover the screen.
   - The intro opens on the seal (a real button) or after 2.4 s.
   - The bouquets slide and rotate apart, the veil fades, and 22 petals fall.
2. **Hero entrance:**
   - the letter rises;
   - the bouquets bloom in from their corners;
   - the hero lines rise in sequence, 110 ms apart.
3. **Ambient:**
   - 8 petals drift across the hero (fall plus sway);
   - the bouquets breathe ±0.7°.
   - Both pause while the hero is off screen (IntersectionObserver).
4. **Parallax:** the foliage and the bouquets move at different depths (`data-depth`) with the page, or with the scroll of the preview phone frame.
5. **Scroll reveal:** each block rises once; its card follows 180 ms later. Blocks above the fold show at once. Without JavaScript, everything is visible.

Implementation: `TemplateMotion.tsx` (client) and the motion section of `src/app/templates-botanical.css`.

### 10.5 Self-critique log (390 × 844 and 1280 × 800, ru and uz)

| Iteration | Found | Fixed |
|---|---|---|
| 1 | Desktop: blurred-foliage tile seams; a bouquet across the date and time; double sprigs per section | One wide foliage image; bouquets moved outside the text column; section marks removed |
| 2 | Mobile: eucalyptus crossing the venue; a letter-corner bouquet on the message text; the monogram touching the wreath | Bouquet b lowered, more bottom padding; corner bouquet moved out; monogram 56 px with padding |
| 3 | Long venue (uz, 360 px) touching a spray; preview frame: a spray over the kicker; catalogue card: date covered | Venue width capped; bouquet a raised; thumb-only bouquet offsets |
| 4 | After the animated entrance, two bouquets were missing: `transform-origin` also moved their static flip and rotate | Centred origin for those two |

**Final self-scores, 1–10 (mobile / desktop):**

| Criterion | Mobile | Desktop |
|---|---|---|
| Richness | 9 | 9 |
| Originality | 8 | 8 |
| Emotional impact | 9 | 9 |
| Typography | 8 | 8 |
| Composition | 8 | 8 |
| Craft | 8 | 8 |
| Mobile | 9 | — |

**Screenshots:** `docs/design/screenshots/templates-v2/`.
- `botanical-390.png` and `botanical-1280.png`: the full invitation, ru.
- `botanical-preview-ru-1280.png` and `botanical-preview-uz-390.png`: the template preview page.
- `botanical-catalogue-1280.png`, `botanical-builder-1280.png`: the catalogue card and the builder preview.
- `botanical-intro-sealed-390.png`: the intro.

### 10.6 Long names (botanical and heritage)

At 390 px the botanical preview clipped «Мирджалол» on the right: Cyrillic in the script font is wider than the estimate. `Names` now marks Cyrillic hosts (`data-script="cyrl"`), and each v2 template sets its own average character width per script inside a narrower text column. Checked at 390 px: «Азиза и Мирджалол», «Александр и Екатерина», «Abdulazizbek va Mohinabonu». Sizes are proportional to the frame width, so 360 px scales the same way.

### 10.7 `heritage`: "The blue gate" (Ko‘k darvoza / Синие врата) — TASK-ASTRON-TEMPLATES-002

| | |
|---|---|
| Mood | A festive Uzbek courtyard: a glazed tile gate in morning light, suzani blooms and ripe pomegranates. Celebratory, warm, dignified. |
| References in words (nothing copied or traced) | Girih star-and-cross tiling; suzani embroidery medallions; Rishtan cobalt and turquoise glaze; the pointed arch of a peshtaq. |
| Signature moment | A carved blue gate covers the screen; a suzani medallion with the initials is its knocker. Its two leaves swing inwards, warm light comes through, blossoms fall, and the arched invitation rises. |
| Composition, 390 px | A suzani medallion peeks over a tiled portal (336 design px) with a pointed arch. In the niche: rosette crest, kicker, names, title, composed date, time and venue. Pomegranate sprays at both feet. |
| Composition, 1280 px | The same portal (440 px) centred, a large medallion top left, a smaller one right, sprays outside the portal. |
| Ambient | The medallion turns very slowly (140 s); 6 almond blossoms drift along the edges; parallax on the medallion and sprays; scroll reveal of each block. |

**Palette** (contrast is checked in `templates.test.ts`): ivory `#F6EEDD` (bg), niche `#FFF8E8`, soft `#EFE1C4`, indigo ink `#17233F`, muted `#525767`, cobalt `#1D4C96` (names, headings, buttons), pomegranate `#9E2A2B` (kickers, date numeral), turquoise ink `#0E605D` (titles); saffron `#E4A11B`, turquoise `#17938C` and gold `#B98A34` are decoration only.

**Type:** El Messiri 500/600 (names, headings, message), Prata (numerals, time), Manrope (labels). El Messiri and Prata have no U+02BB glyph, so heritage shows it as the identical-looking U+2018; stored text is unchanged.

**Art:** `docs/design/templates-v2/generate-heritage-art.mjs` → `public/templates/heritage/` (tile, crown, spray, rosette, frame, door, star, divider, blossom, paper): ≈ 111 KB raw, ≈ 11 KB gzip.

**Sections:** tile divider; message on a tile-framed plate under a medallion; arch-topped date card; countdown on eight-point plates; place card with a tile band; monogram in a medallion frame; tile band over the footer.

**Motion** is off with `prefers-reduced-motion` (the gate is skipped).

**Self-critique** (3 rounds; 390 and 1280): 1 — the animated niche hid the names behind the crown; 2 — weak crest, botanical and Latin long names checked; 3 — the mirrored right spray sat inside the portal, desktop art covered the venue, desktop hero too tall. Final scores: richness 9, originality 9, emotion 9, typography 8, composition 8, craft 8, mobile 9.

**Screenshots:** `docs/design/screenshots/templates-v2/heritage-{390,1280,intro-390}.jpg`.

### 10.8 `editorial`: "The cover" (Журнал / Editorial) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.2.

| | |
|---|---|
| Mood | A fashion-magazine special issue about one evening: confident, witty, modern. |
| References in words (nothing copied) | Two-colour risograph printing, mid-century editorial illustration, didone mastheads, cover lines, folios, pull quotes. No real magazine is imitated. |
| Signature moment | The closed magazine, printed on vermilion stock, lies over the screen; it flips open on its spine (1.6 s) and the paper page is underneath. A real button (a disc with the initials) opens it, or it opens after 2.6 s. |
| Composition, 390 px | Issue line (№ = event month, month and year, event) → full-measure masthead → cover lines → the still life with a round sticker → stacked names → ruled date, time, venue and bar code. |
| Composition, 1280 px | Issue line and masthead across; names and facts on the left, the still life on the right. |
| Ambient | The sticker burst turns slowly (30 s), paused off screen; parallax on the still life. |

**Masthead** (one short word per event type, uz / ru / en): wedding NIKOH / СОЮЗ / VOWS; birthday BAYRAM / ПОВОД / CHEERS; family OILA / СЕМЬЯ / HOME; corporate KECHA / ВЕЧЕР / GALA; graduation FINAL / ФИНАЛ / FINALE. It is SVG text stretched to the measure, so it never overflows. **Sticker:** Kutamiz! / Ждём вас! / Join us!.

**Palette** (contrast checked in `templates.test.ts`): paper `#FAF7F1`, ink `#121110`, muted `#57514A`, soft `#F1ECE2`, vermilion ink `#C0301A` (text and buttons), bright vermilion `#E8462A` (art, cover stock, large numerals on ink only).

**Type:** Playfair (variable optical size; Latin and Cyrillic) for the masthead, names, numerals and pull quotes; Manrope for labels. U+02BB was checked in the browser.

**Art:** `docs/design/templates-v2/generate-editorial-art.mjs` → `public/templates/editorial/` (still life of calla lilies, anemones, a ribbed vase, coupes and cherries; spots `coupes`, `bloom`, `stem`; burst, bar code, paper): ≈ 160 KB raw, ≈ 33 KB gzip. The bar code is random and encodes nothing.

**Sections:** pull quote with a bloom; numbered folios; a date spread with a huge numeral; countdown on a full-bleed ink spread; place with two coupes; a back page with a calla stem; ink footer.

**Motion** is off with `prefers-reduced-motion` (the cover is skipped).

**Self-critique** (3 rounds; 390, 360 and 1280): 1 — small art under an empty column, the Uzbek sticker overflowed, Cyrillic "и" hairlines vanished at the largest optical size; 2 — cover lines moved above the art, one facts bar under the names; 3 — the intro looked like the page itself (now vermilion stock), desktop left column centred, the two glasses separated.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotional impact | 8 |
| Typography | 9 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/editorial-{390,1280,intro-390}.jpg`.

### 10.9 `night`: "Lantern sky" (Yulduzli tun / Звёздная ночь) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.4.

| | |
|---|---|
| Mood | An evening celebration in a garden under the open sky: calm, warm, quietly luxurious. |
| References in words (nothing copied) | Engraved celestial charts, gold leaf, pierced metal lanterns, poplars against a summer dusk. |
| Signature moment | Five unlit lanterns hang in the dark and light up one by one; they rise away, the sky fades in, and the hosts' initials draw themselves star by star as constellations. A real button (a ringed disc with the initials) opens it, or it opens after 3 s. |
| Composition, 390 px | Lanterns at the sides → gold crescent on an engraved chart → constellation initials → kicker → names → title → ruled date → time and venue → garden horizon. |
| Composition, 1280 px | The same centred column; the sky fills the width, six larger lanterns frame it, the horizon runs across. |
| Ambient | Lanterns sway, the moon's glow breathes; paused off screen. Parallax on sky and lanterns. |

**Constellations:** original single-stroke letter skeletons for Latin and Cyrillic (including Ў Қ Ғ Ҳ) in `heroes/constellation.tsx`; up to two initials from the hosts line (the title if there are no hosts); a star figure as fallback.

**Palette** (contrast in `templates.test.ts`): sky `#080A20`→`#2C2C66`, page `#0C1030`, surface `#141A42`, ink `#F6EDDA`, muted `#BDBAD4`, gold `#E3BD70`, pale gold `#F3DDAA`.

**Type:** Forum (names, headings, numerals), Cormorant Garamond italic (joiner, title, message), Manrope (labels). Forum has no U+02BB, so U+2018 is shown (as in heritage).

**Art:** `docs/design/templates-v2/generate-night-art.mjs` → `public/templates/night/` (sky, star tile, gold-leaf moon, three lanterns, horizon, astrolabe ring, divider): ≈ 64 KB raw, ≈ 26 KB gzip.

**Sections:** message in an arched window; date in an astrolabe ring; countdown in four lantern panes; place card ending in the horizon; initials again in the ring; dark footer with the horizon. Blocks come out of the dark on scroll.

**Motion** is off with `prefers-reduced-motion` (the intro is skipped).

**Self-critique** (2 rounds; 390, 360 and 1280): 1 — the gold leaf read as square pixels, the intro hint was faint, the lanterns sat high; 2 — on 1280 the sky art was a narrow column with visible seams (redrawn 1200 px wide).

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotional impact | 9 |
| Typography | 8 |
| Composition | 9 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/night-{390,1280,intro-390}.jpg`.

### 10.10 `minimal`: "Letterpress" (Минимал / Minimal) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.3.

| | |
|---|---|
| Mood | Japanese and Swiss letterpress: quiet, generous, expensive by material rather than by quantity. |
| References in words (nothing copied) | Cotton stationery with a deckled edge, blind embossing, botanical line engraving, a printer's stamp, the Swiss grid. |
| Signature moment | The invitation lies under a sheet of vellum, seen softly through it, held by a paper band with a square cinnabar stamp. The stamp (a real button; or 2.4 s) lets the band slip off and the vellum slide up and away; the branch settles, the monogram is pressed and the foil hairlines are drawn. |
| Composition, 390 px | Deckled sheet on linen: kicker and day·month → foil hairline → one ginkgo branch with a blind-embossed monogram under it → names left-aligned on their own lines → title → foil hairline → large day, month and year | weekday, time, venue. |
| Composition, 1280 px | One wide sheet: the branch and monogram on the left, the type on the right. |
| Ambient | None (deliberately); a light parallax on the branch. |

**Palette** (contrast in `templates.test.ts`): linen `#E9E2D5`, sheet `#F8F4EC`, ink `#23201C`, muted `#5C554B`, cinnabar `#8C3524`, foil gold `#B08D4F` (art and hairlines only).

**Type:** Spectral 200/300 and italic (names, numerals, headings, message; Latin, Cyrillic including Ў Қ Ғ Ҳ, and U+02BB), Manrope (labels).

**Art:** `docs/design/templates-v2/generate-minimal-art.mjs` → `public/templates/minimal/` (ginkgo branch with one gilded leaf, two single leaves, emboss medallion, three deckled sheets, linen, vellum, stamp): ≈ 128 KB raw, ≈ 50 KB gzip.

**Sections:** message on its own sheet under a gilded leaf; date as a letterpress plate; countdown ruled like a ledger; place on a sheet; names with the stamp; leaf dividers. Blocks are "pressed" onto the page on scroll.

**Motion** is off with `prefers-reduced-motion` (the intro is skipped).

**Self-critique** (3 rounds; 390, 360 and 1280): 1 — the branch crossed the monogram, a leaf was cut off, the grain was noisy, the joiner had a double gap; 2 — the vellum was opaque (nothing seen through it) and the catalogue card was crowded; 3 — the invitation now shows through the vellum, the hero no longer starts invisible under it, the card's art takes only the free height.

| Criterion | Score |
|---|---|
| Richness | 8 |
| Originality | 9 |
| Emotional impact | 8 |
| Typography | 9 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/minimal-{390,1280,intro-390}.jpg`.

### 10.11 `confetti`: "Paper party" (Конфетти / Konfetti) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.6.

| | |
|---|---|
| Mood | A joyful birthday table made of cut paper: bright, tactile, bouncy, for children and adults alike. |
| References in words (nothing copied) | Paper-cut collage with drop shadows, pennant garlands, pop-up cards, fan rosettes, bakery-window cakes. No characters or brands. |
| Signature moment | A party popper on an ink sheet. It bursts 80 pieces of paper confetti and a round hole grows from its mouth through three sheets (ink, coral, mint) onto the invitation. A real button (the popper, with the initials) opens it, or it opens after 2.8 s. |
| Composition, 390 px | Bunting → balloon bunches at the sides → age rosette (a star without an age) → kicker → names → handwritten title → ticket (day stub, weekday, time, venue) → three-tier cake with candles on four paper hills. |
| Composition, 1280 px | Bunting across, balloons in the corners; rosette, names and ticket on the left, a large cake on the right, hills full width. |
| Motion | Balloons rise then float, the cake drops tier by tier, candles flicker, names pop; blocks bounce in on scroll; parallax on balloons. Ambient loops pause off screen. |

**Palette** (contrast in `templates.test.ts`): cream `#FFF4E6`, paper `#FFFDF9`, ink `#23204A`, muted `#565275`, coral ink `#BC322C` (text, buttons); coral `#FF6F61`, mint `#35A98B`/`#8FD9C1`, sunflower `#FFC233`, lilac `#857BE0` (art).

**Type:** Nunito 700–900 (names, headings, numerals; all Uzbek letters, Latin and Cyrillic), Caveat 700 (title, joiner, closing), Manrope (labels). Caveat has no U+02BB, so U+2018 is shown (as in heritage).

**Art:** `docs/design/templates-v2/generate-confetti-art.mjs` → `public/templates/confetti/` (bunting, flags, two balloon bunches, four countdown balloons, cake in three tiers and flames, hills, rosette, streamer, gifts, cupcake, popper, scallop, scatter, paper): ≈ 47 KB raw, ≈ 16 KB gzip.

**Sections:** message on a taped letter under three balloons; date as a calendar page; countdown in four balloons; place card with presents; cupcake and signature; ink footer with a scalloped edge and bunting.

**Motion** is off with `prefers-reduced-motion` (the popper is skipped).

**Self-critique** (3 rounds; 390, 360 and 1280): 1 — a gap between the ticket and the cake, a weak popper and footer; 2 — section flags did not render, the cake floated on desktop and was cut off in the preview frame; 3 — desktop hills covered the ticket.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 8 |
| Emotional impact | 9 |
| Typography | 8 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/confetti-{390,1280,intro-390}.jpg`.

### 10.12 `summit`: "The atrium" (Sammit / Саммит) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.7.

| | |
|---|---|
| Mood | A company summit and its evening: composed, architectural, premium. |
| References in words (nothing copied) | Architects' drafting sheets, champagne anodised metal, engraved passes, conference programmes, the view up an atrium. The buildings are invented. |
| Signature moment | An access badge (event type, skyline, headline, date, a decorative bar strip) stands in a graphite sleeve over an atrium seen from below. A real button (a champagne diamond with the initials) slides the badge out, the sleeve drops and the invitation appears; it also opens after 2.8 s. |
| Composition, 390 px | Double champagne frame → kicker and day.month — year → skyline inside drafting orbits → serif line → uppercase sans headline → programme (date, time, venue) on a rail. |
| Composition, 1280 px | Headline and programme on the left, the skyline on the right, one frame around both. |
| Headline | Company events and graduations lead with the title; weddings, birthdays and family days lead with the names (`summitLines`). |
| Motion | The skyline builds from the ground, the headline rises, programme rows slide in; blocks slide up on scroll; parallax on the skyline. No ambient loop. |

**Palette** (contrast in `templates.test.ts`): graphite `#101216` / `#15171C`, surface `#1D2027`, ink `#F3EDE1`, muted `#B9B3A6`, champagne `#DCC390`; ivory ticket `#EDE4D0` with ink `#1B1D22` and labels `#6B5526`.

**Type:** Manrope 800 (headline) with Noto Serif Display 300 and italic (serif line, numerals, section titles). Manrope has no U+02BB, so U+2018 is shown (as in heritage). Manrope also has no Uzbek Ҳ Қ Ғ glyphs (in any subset), so these letters use the system sans.

**Art:** `docs/design/templates-v2/generate-summit-art.mjs` → `public/templates/summit/` (skyline, atrium, emblem, facade, grain): ≈ 48 KB raw, ≈ 15 KB gzip.

**Sections:** message as an opening remark; date as a champagne ticket with a time stub; countdown on split-flap plates; place under the atrium; initials in a drafting rosette; footer with a facade of fins.

**Motion** is off with `prefers-reduced-motion` (the intro is skipped).

**Self-critique** (2 rounds; 390, 360 and 1280): 1 — the ticket stub showed the phrase form of the time, the badge was blank below the headline once pulled out; 2 — the catalogue card carried time and venue rows, Manrope lacked U+02BB and Uzbek Cyrillic letters.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotional impact | 8 |
| Typography | 8 |
| Composition | 9 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/summit-{390,1280,intro-390}.jpg`.

### 10.13 `campus`: "The diploma" (Kampus / Кампус) — TASK-ASTRON-TEMPLATES-003

Supersedes §4.8.

| | |
|---|---|
| Mood | Graduation day: proud and joyful. Navy, old gold, parchment, oxblood ribbon. |
| References in words (nothing copied) | Chalk boards, diploma scrolls with wax-red ribbon, engraved collegiate stationery, caps thrown in the air. The crest and the college hall are invented. |
| Signature moment | A rolled diploma, tied with a bow and a gold knot with the initials, hangs under the crest. The knot is a real button; it also opens after 2.6 s. The bow comes undone, the two rolls part and the sheet unrolls over the screen, then fades into the invitation. |
| Composition, 390 px | Three mortarboards around the crest → the year on a gold ribbon → a diploma between two rolls (kicker, names, title, flourish, date, weekday and time, venue) with a medal. |
| Composition, 1280 px | Crest, year and caps on the left, the diploma on the right. |
| Motion | Caps are thrown up from below and then sway; crest and sheet rise; blocks settle in on scroll; parallax on the caps. Paused off screen. |

**Palette** (contrast in `templates.test.ts`): navy `#102A43`, parchment `#F7EFDA`, bg `#EFE6CF`, ink `#12294A`, muted `#4F5B6E`, gold `#E3BD62` on navy, gold ink `#735516` on parchment, oxblood `#8A2A2B`.

**Type:** EB Garamond (all user text; Latin, Cyrillic with Ў Қ Ғ Ҳ, and U+02BB) with Alumni Sans 800 for numerals only (year, day, time, countdown).

**Art:** `docs/design/templates-v2/generate-campus-art.mjs` → `public/templates/campus/` (crest, three caps, year ribbon, diploma roll, bow and tail, medal, chalk doodles, paper, flourish, corner, hall, wreath, books): ≈ 143 KB raw, ≈ 31 KB gzip.

**Sections:** message as a citation with engraved corners; date on a chalk board with a large day numeral; countdown on four pennants; place under the invented hall; initials in a laurel; footer with books.

**Motion** is off with `prefers-reduced-motion` (the intro is skipped).

**Self-critique** (2 rounds; 390, 360 and 1280): 1 — a gap between the ribbon and the diploma, chalk drawings behind the countdown and date numerals, a blank unrolling sheet; 2 — chalk tile repeated too densely on desktop.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotional impact | 9 |
| Typography | 9 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/campus-{390,1280,intro-390}.jpg`.

### 10.14 `atlas` — «Atlas» (Margilan silk)

A new wedding template (TASK-ASTRON-TEMPLATE-ATLAS-001), made at the same level as the v2 set.

| | |
|---|---|
| Mood | A modern Uzbek wedding: festive silk, calm ivory card, gold hairlines. Celebratory, not kitsch. |
| References in words (nothing copied) | Margilan khan-atlas and adras: warp-dyed silk whose edges blur along the thread; ram's-horn, comb and almond-lozenge motifs; silk tassels. Every motif is drawn from scratch. |
| Signature moment | Six lengths of ikat silk cover the screen around a gold diamond seal with the initials; they part like warp threads, alternately up and down. |
| Composition, 390 px | Full-bleed silk → ivory card (306 design px) whose top and bottom run out into threads → ikat medallion → kicker, names, title, composed date, time and venue → two tassels. A wine halo keeps the silk quiet around the card. |
| Composition, 1280 px | The same card at 380 design px; the silk sinks into shadow towards the sides. |
| Ambient motion | A slow sheen across the silk and swaying tassels; paused off screen. |

**Palette** (contrast in `templates.test.ts`): pomegranate `#8E1830` (accent), deep wine `#4E0E1E` (names), ink `#2A1418`, muted `#6A5450`, ivory `#F8F1E4` / card `#FFFAF0`, emerald `#0F6B4F` (title, time) and `#0C4334` (countdown), saffron `#E8A21E` (silk, seal), gold ink `#7A5A1E` (small caps).

**Type:** Oranienbaum (names, headings, numerals; Latin and Cyrillic with Ў Қ Ғ Ҳ; no U+02BB, so ‘ is shown) with Manrope.

**Art:** `docs/design/templates-v2/generate-atlas-art.mjs` → `public/templates/atlas/` (silk, band, fray, medallion, rule, tassel, paper): ≈ 64 KB raw. The ikat effect is built thread by thread: each warp column has its own slip and bleeding tips.

**Sections:** message between two silk ribbons; large date numeral; countdown in gold diamonds on emerald silk; place under a ribbon; initials in a woven diamond; pomegranate footer.

**Self-critique** (3 rounds; 390, 360, 1280): 1 — the silk competed with the card, small monogram; 2 — a hairline above the card (tile wrap), abrupt intro with a blank page behind it; 3 — fixed, confirmed on screenshots.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotion | 9 |
| Typography (hierarchy, readability) | 9 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/atlas/`.

### 10.15 `nikoh`: "Ivory lace" (Nikoh / Никох) — TASK-ASTRON-TEMPLATE-NIKOH-001

**Concept.** A classic ivory wedding drawn as fine linework: the bride's lace, strung pearls, two champagne-gold rings, white peonies and jasmine. Much white space, no religious text. Unlike `botanical` there is no watercolour and no letter card; unlike `minimal` there is ornament and material.

**Palette.** ivory `#F8F4EC` (page), lace white `#FFFDF8` (cards), ink `#3A3228`, muted `#675D4E`, champagne ink `#775C2B` (≥ 4.5:1 on ivory, lace white and soft `#F1EADB`), champagne thread `#CBB284` (art only). Large names and numerals use a foil gradient between `#6B5122` and `#A38444` (≥ 3:1).

**Type.** Comforter (script, names and headings), Oranienbaum (numerals, caps, message), Manrope (small labels). All Latin and Cyrillic. Neither display face has U+02BB (the turned comma falls back to U+2018) or Uzbek Қ Ғ Ҳ (the browser takes them from Cormorant Garamond).

**Hero.** 390 px: a scalloped lace edging hangs from the top; rings, kicker, names, title, month over a large day, time and venue; jasmine trails at both sides and a peony garland below. 1280 px: the same column, sized by screen height, with corner sprays added.

**Intro (signature moment).** A tulle veil with a lace hem covers the invitation under a pearl-ringed monogram; it lifts away upwards and jasmine blossoms fall.

**Motion.** The lace drapes down, the text rises line by line, the garland blooms in; small glints twinkle on the hero and pause off screen. All off with `prefers-reduced-motion`.

**Sections.** Lace-edged letter with a white spray; the day inside a lace medallion; countdown in lace rounds; place card under a pearl swag; monogram medallion at the close; pearl swags as dividers.

**Art.** `docs/design/templates-v2/generate-nikoh-art.mjs` → `public/templates/nikoh/` (about 158 KB raw).

**Self-critique** (390 × 844 and 1280 × 800).

| Round | Fixed | Scores after |
|---|---|---|
| 1 | White bar across the second ring (path shortener); rings too small; date crowding the title | — |
| 2 | Doubled ornament above section titles; on desktop the garland fell below the first screen and the side trails were clipped | Richness 9, Originality 8, Emotion 8, Typography 8, Composition 9, Craft 8, Mobile 9 |

### 10.16 `cloudlet`: «Two skies» (Bulutcha / Облачко) — TASK-ASTRON-TEMPLATE-CLOUDLET-001

**Concept.** A gender reveal as a soft paper sky: pink on the left, blue on the right, neither winning. A hot-air balloon with both colours carries a "?" medallion, a nursery mobile of stars, hearts and a gold moon hangs above, and layered paper clouds fill the bottom. Tender and airy; no answer is shown anywhere.

**Palette.** page `#FBF8FD`, white cards, ink `#38335E`, muted `#605C80`, accent lavender `#6A5396` (where the two colours meet), pink ink `#A63A62` and blue ink `#336395` (both ≥ 4.5:1 on white and on their washes), art pink `#F0A3BC`, blue `#98C0EA`, gold `#C9A45C`.

**Type.** Cormorant Infant (question, headings, numerals; Latin, Cyrillic incl. Ў Қ Ғ Ҳ, U+02BB) and Marck Script (parents' names; Latin and Cyrillic, no U+02BB so ‘ is shown; Қ Ғ Ҳ fall back to Cormorant Infant), with Manrope for small labels.

**Hero.** 390 px: mobile, balloon, kicker, the question in a pink-to-blue gradient, names, pink month · large day · blue year, weekday, time and venue, cloud bank. 1280 px: the same column sized by screen height, wider mobile and side clouds.

**Intro (signature moment).** A pink and a blue cloud bank cover the screen around a "?" seal; they drift apart and pink and blue dots fall.

**Motion.** The balloon rises and floats, the mobile sways, side clouds drift, gold glints twinkle; paused off screen, all off with `prefers-reduced-motion`.

**Sections.** White cards crowned with puffs (message, place); the day in a ring of little clouds; countdown in pink and blue clouds; closing with a pink and a blue bootie and the initials; a garland of stars and hearts as divider; the cloud bank in the footer.

**Art.** `docs/design/templates-v2/generate-cloudlet-art.mjs` → `public/templates/cloudlet/` (≈ 94 KB raw).

**Self-critique** (2 rounds; 390, 360, 1280): 1 — visible bar under the card crowns, grid-like intro curtains, pom-pom date ring, small question; 2 — fixed.

| Criterion | Score |
|---|---|
| Richness | 9 |
| Originality | 9 |
| Emotion | 9 |
| Typography | 8 |
| Composition | 8 |
| Craft | 8 |
| Mobile | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/cloudlet-{390,1280}.jpg`.

### 10.17 `balloons`: "The big reveal" (Sharlar / Шары) — TASK-ASTRON-TEMPLATE-BALLOONS-001

**Occasion.** Gender reveal party only.

**Concept.** A studio set for the reveal: glossy latex balloons, pink on the left and blue on the right, and one giant pearl balloon that keeps the secret behind a gold foil question mark. Bold modern type, no babies, storks or clip-art. Unlike `confetti` (flat cut paper, cream and coral) everything here is glossy, dimensional and built on the pink–blue duet.

**Palette.** pearl `#FBF6F8` (page), white `#FFFFFF` (cards), soft `#F3ECF7`, ink `#231F4E`, muted `#5C5878`, violet `#5B3FA0` (accent, neutral between the two sides; all ≥ 4.5:1). The title and date numeral run a gradient `#A82664` → `#5B3FA0` → `#1F579E` (both ends ≥ 4.5:1 on the page). Pink `#F06AA0`, blue `#5C9BE6` and gold `#C9A24A` are art only.

**Type.** Unbounded (names, headings, numerals) with Manrope (details). Both Latin and Cyrillic; the Uzbek turned comma falls back to U+2018.

**Hero.** 390 px: balloon garland across the top, kicker, the reveal balloon in a ring of confetti, parents' names, title, date pill, time and venue, balloon clusters in the lower corners. 1280 px: a wide garland drawn separately (no tiling seams), the same centred column sized by screen height, large clusters at both sides.

**Intro (signature moment).** In a deep indigo evening the reveal balloon breathes; on tap (or after 2.8 s) it swells, pops into pink and blue confetti and the night fades to the invitation.

**Motion.** Garland drops, clusters rise, the balloon springs in and floats (paused off screen); blocks bounce in. All off with `prefers-reduced-motion`.

**Sections.** Message card under three balloons; giant gradient day; countdown in pink, blue and pearl balloons; place card; two balloons tied with a gold bow at the close; curling-ribbon dividers; indigo confetti footer.

**Art.** `docs/design/templates-v2/generate-balloons-art.mjs` → `public/templates/balloons/` (about 111 KB raw).

**Self-critique** (390 × 844 and 1280 × 800).

| Round | Fixed | Scores after |
|---|---|---|
| 1 | Confetti burst crossed the kicker and crowded the names; lower clusters too small | — |
| 2 | Phone garland tiled with seams on desktop: added a wide drawing | Richness 9, Originality 8, Emotion 9, Typography 8, Composition 8, Craft 8, Mobile 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/balloons-{390,1280}.jpg`.

### 10.18 `lullaby`: "Night nursery" (Alla / Колыбельная / Lullaby) — gender reveal

**Concept.** The quiet night before the secret is out: a stork crosses a crescent moon carrying a bundle that is half blush, half sky, with a question mark. Stars hang from threads like a cot mobile and a cradle rocks on the clouds. Calm and premium, not a balloon party.

**Palette.** night `#101634` (page), card `#192148`, ink `#F6F0E6`, muted `#BEC2DC`, blush `#F2B8C6` (accent), sky `#A9CFF0`, moon gold `#EBCF93`, hero `#0E1430`. Ink on night ≈ 15:1, muted ≈ 10:1, blush ≈ 10:1; `#161B3A` on the blush and sky countdown moons ≥ 7:1.

**Type.** Cormorant Garamond (italic names and headings, title in a blush-to-sky gradient), Manrope (labels). Latin and Cyrillic; Manrope lacks U+02BB, so it falls back to U+2018.

**Hero.** 390 px: mobile of stars, moon with the stork, kicker, names, title, date between hairlines, time and venue, then cloud banks and the cradle. 1280 px: the same column, sized by screen height.

**Intro (signature moment).** A blush cloud and a sky cloud meet around a full-moon seal; they part and blush, sky and gold stars fall.

**Motion.** The stork flies in and then glides, the cradle rocks, the mobile sways, stars twinkle (paused off screen). All off with `prefers-reduced-motion`.

**Sections.** Message in an arched nursery window under the moon; date card; countdown in blush and sky moons; place card with a two-colour map button; the cradle above the signature; strings of stars as dividers; clouds in the footer.

**Art.** `docs/design/templates-v2/generate-lullaby-art.mjs` → `public/templates/lullaby/` (about 49 KB raw).

**Self-critique** (390 × 844 and 1280 × 800, ru and uz, two rounds). Round 1: clipped cloud tops and footer clouds, a grey halo in the crescent. Round 2: intro curtain edge read as a column of beads, stork crowded the catalogue thumb. All fixed. Scores: richness 8.5, originality 8.5, emotion 9, typography 8.5, composition 8.5, craft 8, mobile 9.


### 10.19 `frost`: "First frost" (Qirov / Иней) — TASK-ASTRON-TEMPLATE-FROST-001

**Concept.** A New Year greeting seen through a winter window: layered six-fold snowflakes, silver-white on an ice-blue sky, hoarfrost growing from the corners, frosted firs in the snow. Quiet luxury: no red, no toys. Unlike `night` it is light, crisp and daytime. A greeting shows only the sender and the text: no date, time or venue.

**Palette** (contrast in `templates.test.ts`): page `#EEF4F9`, card `#FFFFFF`, soft `#E2ECF4`, ink `#122A45`, muted `#4A5E74`, deep ice `#24557F` (small caps, title), line `#C9D8E6`; silver `#9FB4C8`, ice `#CFE3F2`, steel `#5B86AE` (art only).

**Type.** Tenor Sans (names, headings; Latin and Cyrillic; no U+02BB, so ‘ is shown), Cormorant italic (title, message), Manrope (labels).

**Hero.** 390 px: ferns of hoarfrost in both top corners, flakes on silver threads, one great crystal, kicker, names, title, firs in drifts. 1280 px: the same centred column with wider ferns, threads and horizon.

**Intro (signature moment).** A frosted window pane lies over the greeting under a crystal seal with the initials; a warm "breath" melts a round hole until the whole greeting is clear.

**Motion.** The crystal forms and then turns very slowly, the frost creeps in from the corners, threads sway, flakes fall; blocks come into focus on scroll. Paused off screen; all off with `prefers-reduced-motion`.

**Sections.** Frosted-glass letter with frost in two corners; the crystal in a deep-ice medallion at the close; crystal dividers; snowfield footer.

**Art.** `docs/design/templates-v2/generate-frost-art.mjs` → `public/templates/frost/` (about 71 KB raw).

**Self-critique** (390 × 844 and 1280 × 800; ru, uz long names).

| Round | Fixed | Scores after |
|---|---|---|
| 1 | Invalid crystal SVG (great flake missing) | Richness 8, Originality 8, Emotion 8, Typography 8, Composition 7, Craft 8, Mobile 8 |
| 2 | Deeper sky and crystal edge; taller, denser firs; footer seam | Richness 9, Originality 8, Emotion 9, Typography 8, Composition 8, Craft 8, Mobile 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/frost-{390,1280}.jpg`.

### 10.20 `archa`: "New Year by the fir" (Archa / Ёлка / Fir tree)

**Concept.** A warm family New Year card: fir boughs heavy with glass baubles, a gold garland of lights, pine cones, rowan berries and wrapped gifts in a snow drift. It is a greeting (`newyear` only): sender and text, no date or venue. Unlike `night` (a sky with lanterns) it is indoors, close and tactile.

**Palette.** fir `#0F2B21` (page), surface `#163627`, soft `#0B231A`, cream text `#FBF0D8`, muted `#C3CBB4`, gold `#F0C46A`, bauble red `#B4232C`, jade `#1F7A5A`. The message card is cream `#FBF1DC` with ink `#3A1A12` (13:1) and red `#8E1B22` (≥ 4.5:1). Token pairs are covered by the contrast test.

**Type.** Yeseva One (the wish, message and closing line), Great Vibes (sender names), Manrope (labels). All Latin and Cyrillic. The turned comma U+02BB falls back to U+2018.

**Hero.** The wish (title) is the headline and the sender signs under it. 390 px: the fir swag with hanging baubles and lights on top, the wish in gold foil, the signature, then boughs and gifts. 1280 px: the swag repeats across the width, with corner boughs at both sides of the gifts. Short screens scale the whole column by height.

**Intro (signature moment).** A dark evening: the glow comes up around a red glass bauble with the sender's initial, swaying on its thread. It is drawn up and the warm room appears while snow and gold flecks fall.

**Motion.** The swag drops in, the text rises line by line, the two light layers twinkle in turn and pause off screen. All off with `prefers-reduced-motion`.

**Sections.** A cream greeting card with a gold double frame, a bauble and a fir bough; sprig dividers; the monogram in a fir wreath with a red bow; three baubles in the footer. Date, countdown and place never render for a greeting.

**Art.** `docs/design/templates-v2/generate-archa-art.mjs` → `public/templates/archa/`.

**Self-critique** (390 × 844 and 1280 × 800).

| Round | Fixed | Scores after |
|---|---|---|
| 1 | Wish too small for a headline; short screens cut the gifts; the bough crowded the message | — |
| 2 | Mirrored corners had baubles hanging upwards; the gift bed had hard edges on desktop | Richness 9, Originality 8, Emotion 9, Typography 8, Composition 8, Craft 8, Mobile 9 |

### 10.21 `cake` — «Celebration Cake» (Tort / Торт) — TASK-ASTRON-TEMPLATE-CAKE-001

| | |
|---|---|
| Mood | A birthday party from a good patisserie: cheerful, glossy, for children and adults. |
| Concept | Unlike `confetti` (flat cut paper, balloons) this is one tall, dimensional cake with buttercream, glaze, piping, raspberries and satin. |
| Signature moment | A striped cake box tied with a raspberry bow: the bow comes off, the ribbons slide away, the lid lifts and sprinkles fall. Then the four tiers stack and the candles light. |
| Age | An entered age (or one found in the title) stands on the cake as number candles; without it, five striped candles. |
| Composition, 390 px | Raspberry frosting from the top edge → kicker, name, title → cake with side ribbons → date pill, weekday and time, venue. |
| Composition, 1280 px | Two columns: name and facts left, cake right; sized by screen height. |
| Ambient motion | Flickering flames; paused off screen. All motion is off with `prefers-reduced-motion`. |

**Palette** (contrast in `templates.test.ts`): peach `#FFEBDD` / cream `#FFFCF7`, raspberry `#A81E50` (names, accent), ink `#4A1A2C`, muted `#7A4F5C`; gold `#D9A441`, pistachio `#9CC3AB`, peach `#F6A98B` (art only).

**Type:** Yeseva One (name, headings, numerals; Latin and Cyrillic; ‘ stands in for U+02BB) with Manrope.

**Art:** `docs/design/templates-v2/generate-cake-art.mjs` → `public/templates/cake/`, about 98 KB raw.

**Sections:** message on an iced card with a bow; the day on a scalloped doily; countdown as four little iced cakes with candles; place card as a gift box; a slice and the signature at the close; berries and sprinkles in the footer.

**Self-critique** (2 rounds; 390, 1280, catalogue card): 1 — side streamers read as crossed wires, the number candle's flame touched the title; 2 — satin ribbons, more space over the cake, dividers made visible, intro bow moved clear of the seal.

| Richness | Originality | Emotion | Typography | Composition | Craft | Mobile |
|---|---|---|---|---|---|---|
| 9 | 8 | 9 | 8 | 9 | 8 | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/cake/`.

### 10.22 `neon` — «Neon Night» (Neon / Неон) — TASK-ASTRON-TEMPLATE-NEON-001

| | |
|---|---|
| Mood | A grown-up birthday night: neon tubes on a dark brick wall, a mirror ball, coloured light. |
| Concept | Unlike `confetti` (cut paper), `editorial` (a magazine) and `cake` (patisserie), this is a lit night wall where every element is a sign. |
| Signature moment | A dark room: a tube sign flickers on around the initials; on opening it surges, the view walks through it and coloured spots fall. |
| Age | An entered age (or one found in the title) glows inside a ring of bulbs; without it, two cocktails clink. |
| Composition, 390 px | Mirror ball → neon frame with kicker, name, title → age ring with bolt and heart → marquee with date, time, venue → glossy floor. |
| Composition, 1280 px | Two columns: sign and marquee left, ball and ring right; sized by screen height. |
| Envelope | The sign intro above (`EnvelopeIntro` variant `neon`), with a round seal holding the initials. |
| Ambient motion | Tubes switch on in turn, the ball sways, beams breathe; paused off screen. All motion is off with `prefers-reduced-motion`. |

**Palette** (contrast): wall `#140A24`, ink `#FFF3FA` (17.7:1), muted `#C8B5DD` on card `#281346` (8.7:1), accent magenta `#FF6FCB` (7.6:1, also under `#1A0726` button text), cyan `#9EF3FF` on card (13.1:1), amber `#FFE7B0` on marquee `#1B0C30` (15.2:1); `#FF3DBB`, `#38E8FF`, `#FFC247` for tubes.

**Type:** Pacifico (names, headings; Latin and Cyrillic; ‘ stands in for U+02BB), Monoton (digits only), Manrope (body) and Unbounded (labels).

**Art:** `docs/design/templates-v2/generate-neon-art.mjs` → `public/templates/neon/`, about 101 KB raw.

**Sections:** the wish under clinking glasses; a giant neon day; countdown as four coloured tubes; an amber place sign with an arrow; a neon heart and the signature; the dance floor in the footer.

**Self-critique** (2 rounds; 390, 1280, catalogue card): 1 — on desktop the mirror ball crowded the age ring, floor reflections read as blobs; 2 — ball raised, reflections narrowed.

| Richness | Originality | Emotion | Typography | Composition | Craft | Mobile |
|---|---|---|---|---|---|---|
| 9 | 9 | 9 | 8 | 8 | 8 | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/neon/`.

### 10.22 `carnival`: «The big top» (Karnaval / Карнавал) — TASK-ASTRON-TEMPLATE-CARNIVAL-001

| | |
|---|---|
| Mood | A children's birthday at a travelling circus: joyful, loud, crafted like a printed poster. |
| Concept | A vintage circus poster on aged stock. Unlike `confetti` (flat cut paper), `editorial` (magazine) and `cake` (one dessert), this is a scene: tent, curtains, bunting and a carousel horse. |
| Signature moment | The big top's striped curtains are drawn aside from a round rosette ticket, paper stars fall, and the horse starts to ride its brass pole. |
| Age | Optional: on the rosette beside the horse; a star without one. |
| Composition, 390 px | Canopy, valance and bunting → kicker ribbon, name, title → horse with balloons, popcorn and rosette → admission ticket with date, time and venue. |
| Composition, 1280 px | Two columns: name and ticket left, carousel right; curtains widen. |
| Envelope | Two striped drapes under a pelmet, the initial on a rosette. |
| Ambient motion | The horse rises and falls, balloons sway; paused off screen. All motion is off with `prefers-reduced-motion`. |

**Palette** (contrast on stock `#FBF0D5`): ink `#17313B` 11.9:1 (text), muted `#4A5D60` 6.0:1, circus red `#B3251E` 5.8:1 (names, buttons). Cream `#FFF6E0` on teal `#0B5652` and on red, ink on ticket yellow `#F7BE35`: all AA, covered in `templates.test.ts`. Art only: red `#D8342A`, yellow `#F2B21B`, teal `#12807A`, cream `#FFF4D6`.

**Type:** Lobster (names and headings), Oswald (labels and numerals), Manrope (body); Latin and Cyrillic. ‘ stands in for U+02BB.

**Art:** `docs/design/templates-v2/generate-carnival-art.mjs` → `public/templates/carnival/`, about 96 KB on disk.

**Sections:** message as a playbill with bunting; the day on a large rosette; countdown as four circus drums; place under a striped awning; popcorn and signature at the close; tents and a big wheel in the footer.

**Self-critique** (1 round; intro, every section, long names in uz and ru, 1280, catalogue card): nothing below 8. Weakest: the intro's curtains are flatter than the hero.

| Richness | Originality | Emotion | Typography | Composition | Craft | Mobile |
|---|---|---|---|---|---|---|
| 9 | 9 | 9 | 8 | 9 | 8 | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/carnival-{390,1280}.jpg`.

### 10.22 `bowtie`: «Bow or bow tie?» (Bantik va galstuk / Бантик и бабочка) — TASK-ASTRON-TEMPLATE-BOWTIE-001

| | |
|---|---|
| Mood | A chic, graphic fashion card for a gender reveal: «Bantikmi yoki kapalak galstukmi?» / «Бантик или бабочка?». |
| Concept | A split tone, blush with swiss dots on the left and powder blue with pinstripes on the right. A satin pink bow faces a woven navy bow tie; gold foil lettering and a double foil frame. Unlike `cloudlet`, `balloons` and `lullaby` there is no sky, balloon or nursery motif. |
| Signature moment | A split gift wrap with the bow above and the tie below; a gold «?» button. The halves part up and down and small foil and fabric pieces rise. |
| Composition, 390 px | Ribbon swag (pink and navy) → bow «?» tie with captions → kicker, names, question → month, day, weekday → time and venue. |
| Composition, 1280 px | The bow and the tie flank a narrow centre column, each on its own half. |
| Ambient motion | The bow and tie sway slowly; paused off screen. All motion is off with `prefers-reduced-motion`. |

**Palette** (contrast in `templates.test.ts`): blush `#FBE7EB`, powder blue `#DDE9F6`, ivory `#FDF8F4`; navy `#1E2748` (ink, 12:1), rose `#9E3359` (accent), muted `#565E7C`; gold foil text stops `#6A4A10`–`#96722A` (large text only for the lightest stop). Art only: pink `#EFA3B8`, blue `#8FB3DC`, gold `#C9A252`.

**Type:** Playfair at its large optical size (names, numerals, headings; italic for the question and captions) with Manrope; ‘ stands in for U+02BB.

**Art:** `docs/design/templates-v2/generate-bowtie-art.mjs` → `public/templates/bowtie/`, about 110 KB raw.

**Sections:** message on a foil-framed card with the pair on its edge; a split date card; countdown as four swatch tags topped by bows and ties; place card; the pair and signature; navy footer with a pink and blue edge.

**Self-critique** (2 rounds): 1 — uneven date rules, loose space between art and names, desktop art ran into the date; 2 — larger bow, tie and names, a foil rule over the kicker, narrower desktop column.

| Richness | Originality | Emotion | Typography | Composition | Craft | Mobile |
|---|---|---|---|---|---|---|
| 8 | 9 | 8 | 9 | 8 | 8 | 9 |

**Screenshots:** `docs/design/screenshots/templates-v2/bowtie-{390,1280}.jpg`.

### 10.22 `teddy`: "Stitched with love" (Ayiqcha / Плюшевый мишка / Teddy Bear) — gender reveal

**Concept.** A hand-made toy keeps the secret: a plush bear hugs a pink and a blue gift box marked "?". Knit, felt, yarn, buttons and running stitches. Warm and tactile, unlike the skies of `cloudlet` and `lullaby` and the glossy party of `balloons`.

**Palette** (contrast in `templates.test.ts`): page `#F4EADB`, felt `#FFF9F0`, soft `#EFE0C9`, ink `#4A3024`, muted `#6E5140`, toffee `#87491F` (accent); dusty pink `#E9A2B0`, baby blue `#9CC1DF`, caramel `#BC8350` (art only).

**Type.** Comfortaa 700 (names, headings, numerals), Caveat (title, message), Manrope (labels). Latin and Cyrillic; U+02BB falls back to U+2018.

**Hero.** 390 px: felt bunting with pompoms, kicker, names between pink and blue stitches, title, the bear, a sewn fabric label with the date. 1280 px: words and label on the left, the bear on the right.

**Intro (signature moment).** The bear peeks over a knitted blanket with a wooden button bearing the initials; the bear ducks, the blanket slides down and felt hearts fall.

**Motion.** The bunting drops, the bear settles and then sways gently (paused off screen), blocks bounce in on scroll. All off with `prefers-reduced-motion`.

**Sections.** A quilted message patch the bear peeks over; the day on a big button; the countdown as pink and blue buttons; a stitched felt place card; two balls of yarn joined by a heart; cocoa-knit footer.

**Art.** `docs/design/templates-v2/generate-teddy-art.mjs` → `public/templates/teddy/` (about 119 KB raw).

**Self-critique** (390 × 844 and 1280 × 800; ru, uz long names; catalogue card). Round 1: the place section showed the button mark twice — the card copy removed. Scores: richness 9, originality 8.5, emotion 9, typography 8.5, composition 8.5, craft 8.5, mobile 9.

**Screenshots:** `docs/design/screenshots/templates-v2/teddy-{390,1280}.jpg`.

### 10.22 `fireworks`: «Midnight» (Mushaklar / Салют) — TASK-ASTRON-TEMPLATE-FIREWORKS-001

**Concept.** The stroke of twelve over a city: gold, champagne and rose-gold shells in a black sky, an Art Deco dial with both hands at XII reading 00:00, curling gold streamers and a lit skyline with a TV mast and water. Elegant enough for a company, warm enough for a family. A greeting (`newyear`): sender and text only. Unlike `night` (indigo, lanterns, crescent), `frost` (daylight, ice) and `archa` (fir, indoors) it is black lacquer and gold, urban and celebratory.

**Palette** (contrast in `templates.test.ts`): page `#07060A`, card `#141119`, soft `#0D0B12`, champagne ink `#F7EEDC`, muted `#BDB29C`, gold `#E8C36A` (accent), line `#3A3122`; art: champagne `#F7E3B5`, bronze `#B8893A`, rose-gold `#E7A083`.

**Type.** Noto Serif Display light (wish, names, message, numerals; Latin, Cyrillic, U+02BB) with Manrope (kicker, labels).

**Hero.** 390 px: streamers in both top corners, shells behind the dial, kicker, the wish in gold foil as headline, the sender signs under it, skyline at the foot. 1280 px: the same centred column with larger shells spread to the sides and a taller, repeating skyline.

**Intro (signature moment).** A black sky and a gold midnight dial with the sender's initials; on opening three shells burst, gold confetti flies and the night clears to the greeting.

**Motion.** Shells bloom and then glimmer, the dial strikes in, streamers unfurl, text rises; blocks rise on scroll. Glimmer pauses off screen; all off with `prefers-reduced-motion`.

**Sections.** A lacquer card with stepped deco corners under a shell; two champagne coupes clinking at the close; deco fan dividers; skyline footer.

**Art.** `docs/design/templates-v2/generate-fireworks-art.mjs` → `public/templates/fireworks/` (about 67 KB raw).

**Screenshots:** `docs/design/screenshots/templates-v2/fireworks/`.

### 10.22 `snowglobe`: "Snow globe" (Qor shari / Снежный шар) — TASK-ASTRON-TEMPLATE-SNOWGLOBE-001

| | |
|---|---|
| Mood | A warm winter night and a keepsake you want to shake. |
| Concept | A glass globe with a snow-covered old town (domes, minarets, lit windows) on a walnut base; the sender is engraved on its brass plate. Unlike `night`, `frost` and `archa` the design is one tactile object. |
| Signature moment | A small globe in the night shakes, a snowstorm fills the screen and clears to the greeting; the big globe lands and rocks to rest. |
| Occasion | `newyear` only: a greeting with sender and text; date, countdown and place never render. |
| Composition | 390 px and 1280 px: kicker, wish, globe, brass plate, snow drift; screen height limits the globe. |
| Motion | Looping snow inside and outside the globe, paused off screen. All off with `prefers-reduced-motion`. |

**Palette** (contrast in `templates.test.ts`): midnight `#101B3D` / amber `#FFC871` on the hero, snow paper `#F6F3EC`, ink `#14213F`, accent `#1F3470`; brass `#C99B4A` (art).

**Type:** Cormorant Infant (name, message), Marck Script (wish, closing line), Manrope.

**Art:** `docs/design/templates-v2/generate-snowglobe-art.mjs` → `public/templates/snowglobe/`, about 103 KB raw.

**Sections:** message in a frosted arched window with a snowy sill; dome divider; a small night globe with the initial above the signature; town rooftops in the footer.

**Screenshots:** `docs/design/screenshots/templates-v2/snowglobe/`.
