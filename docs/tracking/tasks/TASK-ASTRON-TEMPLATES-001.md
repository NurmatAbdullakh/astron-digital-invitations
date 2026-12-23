---
id: TASK-ASTRON-TEMPLATES-001
title: Real invitation template collection (8 one-page invitation sites)
feature: invitation-templates
status: IN_PROGRESS
priority: HIGH
assignee: UI_UX_DESIGNER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-FE-001]
labels: [templates, design, frontend, catalogue, accessibility]
---

## Objective
The Product Owner: «нам надо сделать реальные шаблоны веб сайтов, сейчас тестовые».

Today the 3 templates (`botanical`, `editorial`, `minimal` in `src/lib/invitations/templates.ts`) are one card component (`InvitationArtwork.tsx`). Only the ornament and colour change between them.

Deliver a collection of **8 ready-made templates**. Each is a complete one-page invitation site with its own look across the whole page: envelope intro, hero, typography, palette, section headers, dividers, date and time, countdown, place, message, closing and footer. A paying customer should be proud to send it.

The design source is `docs/design/INVITATION-TEMPLATE-COLLECTION.md`.

**Base:** branch `feat/real-invitation-templates`, based on PR #15 (`feat/product-design-motion`, TASK-ASTRON-FE-001).

### Product scope (PO, simple launch)
Choose a ready template → fill in the wizard → pay → get a link and a QR code. There is no complex business logic.

Each template is built **only from the 7 existing fields** of `InvitationDetails` (`title`, `hosts`, `date`, `time`, `venue`, `address`, `message`):
- hero (hosts, title);
- date and time block;
- client-side countdown (display only);
- venue and address with an "Open in maps" link (plain maps search URL, only when the address is set);
- message;
- closing and footer;
- envelope intro.

### Constraints from the Product Owner's brief (Issue #6)
1. Templates are ready-made designs chosen in the catalogue by event type. This is **not** a website generator or no-code builder: no colour, font or layout pickers for customers. The only customer inputs are the existing wizard fields.
2. No AI-generated designs or artwork. Every ornament is a simple SVG or CSS shape described in the spec.
3. Keep Astron's design direction (`docs/design/PRODUCT-VISUAL-DESIGN-AND-MOTION.md`): premium, calm, mobile-first. Templates may differ strongly but must feel like one quality collection.
4. Non-technical users must finish on their own. With only the required fields filled (names, title, date), every template must look complete and good.
5. Uzbek, Russian and English copy must be of equal quality.
6. GIF, MP4, PDF and PNG export are non-goals.

## Actors and preconditions
- **Host (customer):** picks a template in the catalogue (`/[locale]/templates`), previews it (`/[locale]/templates/[template]`), fills in the builder (`/[locale]/create`), pays, and gets the link and QR code.
- **Guest:** opens `/[locale]/i/[slug]` on a phone, usually from Telegram. They read the page and may open the map.
- **Precondition:** saved drafts and paid invitations reference `template_id` ∈ {`botanical`, `editorial`, `minimal`}. These ids must keep working.

## Functional requirements
- **FR1:** One registry in `src/lib/invitations/templates.ts` holds all 8 templates. Each entry has its id, names and descriptions in uz/ru/en, recommended event types, design tokens, font keys, envelope tokens and catalogue order. No other file lists template ids or names.
- **FR2:** The public page, the shareable preview (`/invite`), the template preview page, the builder live preview and the catalogue cards all render from the registry. The root element carries `data-template` and the tokens as CSS custom properties.
- **FR3:** The page blocks (message, date and time, countdown, place, closing, footer) are written once and restyled only by tokens and `[data-template]` CSS. Only the hero is a separate component per template.
- **FR4:** The countdown is computed in the browser from `date` + `time` (Tashkent, UTC+5). It is display only: nothing is stored or sent. It is hidden when there is no valid date, and from 24 h after the start.
- **FR5:** The "Open in maps" link is a plain map search URL built from venue + address. It is shown only when the address is set and opens in a new tab.
- **FR6:** The catalogue filter by event type actually filters, using `recommendedFor`. **This is broken today:** `templates/page.tsx` renders every template for every category and only changes the sample title. The count shows the filtered number, with correct plurals in all 3 locales.
- **FR7:** The template preview page shows the full one-page site with sample content inside a phone frame.
- **FR8:** The existing ids keep resolving. Unknown ids fall back to `botanical` as today.

## Business rules and data
- No new data fields, no database migration and no new API. `InvitationDetails`, validation and checkout are unchanged.
- Required fields are unchanged (`isInvitationComplete`: hosts + a valid date; the builder supplies a default title per event type). Every other field may be empty.
- The `theme` field (`sage` | `rose` | `sand`) is retired from the registry. `/invite?data=` must still open old links that carry `theme`, and ignore its value.

## Acceptance criteria
### Registry and architecture
- [x] `invitationTemplates` has exactly 8 entries with unique ids, in this order: `botanical`, `editorial`, `minimal`, `night`, `heritage`, `confetti`, `summit`, `campus`.
- [x] Each entry has non-empty uz/ru/en `name` and `description` and a non-empty `recommendedFor`.
- [x] Every event type (wedding, birthday, family, corporate, graduation) is recommended by ≥ 2 templates.
- [x] Unit test `templates.test.ts`:
  - checks the counts above and the 6-digit hex format;
  - recomputes WCAG contrast from the registry and fails below 4.5:1 for text pairs and 3:1 for hero accent (spec §3.3).
- [x] Unit tests cover `splitHosts`, `dateParts` (ru genitive «12 июня 2027», uz «12-iyun 2027-yil», en «June 12, 2027», correct weekday), `nameScale` and `mapsSearchUrl` (Cyrillic, ‘ and `&` encoded).
- [x] Template fonts are loaded once via `next/font/google` (`latin` + `cyrillic`, `preload: false`). There are at most 4 families beyond Manrope and Playfair Display, and no new npm dependency.
- [x] `InvitationArtwork.tsx` and its CSS are removed, and no page imports it.
- [x] `grep -rn '"botanical", "editorial", "minimal"' src` returns nothing.

### Public page (`/[locale]/i/[slug]`)
- [ ] For each of the 8 templates at 390 px and 1280 px, the page matches spec §4:
  - hero layout, fonts and palette;
  - section header and divider;
  - message, date and time, countdown, place and map button, closing and footer styling;
  - envelope colours and seal.
- [ ] Screenshots are attached to this task.
- [x] No two templates share a hero structure (spec §2).
- [x] Minimum data (only names, title and date): every template shows a complete hero, the default message, the date block, the countdown, the closing and the footer. The Place block is hidden, and nothing on the page is empty or misaligned.
- [x] Without an address there is no map link. With an address, the link opens a maps search for venue + address in a new tab.
- [x] Long data at 360–390 px: hosts «Abdulazizbek va Mohinabonu» / «Абдулазизбек и Мохинабону», a 90-character title, a 140-character address and a 220-character message with line breaks. There is no horizontal scroll, nothing is clipped, and names break only between words or at the joiner.
- [ ] uz, ru and en pages contain no hard-coded text in another language. Uzbek ‘ and ʻ render in every template font.
- [x] Existing botanical, editorial and minimal invitations open in their new design. Data and links are unchanged.

### Catalogue, preview, builder
- [x] `/ru/templates` shows 8 cards.
- [x] `?category=corporate` shows only the 4 templates recommended for corporate, and the count reads «4 дизайна». Every category shows ≥ 3 cards.
- [x] Card names and descriptions come from the registry. Each card shows its recommended event types as chips.
- [x] Card thumbnails render the template's compact hero with sample data for the selected category.
- [ ] `/[locale]/templates/[template]` is statically generated for all 8 × 3 combinations and shows the full sample site in a phone frame.
- [x] The builder live preview renders the chosen template's compact hero with the host's typed data, live. The builder's shareable preview link (`/invite?data=`) renders the full template page.

### Accessibility and motion
- [ ] Every interactive element (envelope button, map link, footer link, catalogue links) has a visible `:focus-visible` ring with ≥ 3:1 contrast on its background, on every template.
- [ ] Tap targets are ≥ 44 × 44 px.
- [x] Decorative SVG and CSS shapes are `aria-hidden`. Decorative duplicates of text (campus outlined year, ribbon, confetti age badge) are `aria-hidden`, and the same facts exist as normal text.
- [x] The countdown does not announce every second (`aria-live="off"`) and causes no hydration warning.
- [ ] With `prefers-reduced-motion: reduce`: no envelope, no looping or entrance animation, no falling confetti, and content fully visible.
- [ ] Keyboard-only walkthrough of `night` and `minimal` passes.

### Checks
- [x] `npm run validate`, `npm run test:unit`, `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Out of scope
- RSVP, personal guest links, guest book, photo gallery, music, gift details, programme of the day and free trial. These are not in this base (PRs #16–#19).
- New wizard or data fields (such as an age field), database migrations and new API endpoints.
- Website-generator features: colour, font or layout pickers, custom sections, section reordering, uploaded backgrounds.
- AI-generated designs or images.
- Switching template inside the builder (the host goes back to the catalogue).
- GIF, MP4, PDF and PNG export (Issue #6 non-goals).
- Per-template pricing or premium tiers.
- SEO indexing of published invitations (they stay `noindex`).

## Risks
- **Published invitations change appearance on deploy** (botanical, editorial and minimal are redesigned). Mitigation: the PO confirms (spec §9 Q1). Ids and data are unchanged.
- **Font weight** (4 extra families). Mitigation: `preload: false`, so each page downloads only its template's files. Check the font requests on one public page.
- **Long Uzbek and Russian names in display type.** Mitigation: the joiner split and length buckets (spec §5), plus the QA matrix.
- **Scope size** (8 heroes). Mitigation: build order in spec §8. A template enters the registry only together with its hero, so the work can ship as 2 PRs (foundation + 3 redesigned templates, then the 5 new ones).
- **Heritage cultural fit.** Patterns must be original geometry and not copied artwork, with no religious text or symbols. The PO reviews.

## Open questions and assumptions
See spec §9. Defaults until the PO answers:
- The redesign applies to published invitations.
- The envelope stays on for all 8 templates.
- «Редакционный» becomes «Журнал».
- "Open in maps" uses a Google Maps search URL.
- The confetti age badge comes from a number in the title.

## Handoff
- **Owner:** Business Analyst + UI/UX Designer (spec) → Frontend Engineer (implementation, done) → **QA Engineer (now)** → Product Owner.
- **Deliverables (spec stage):**
  - `docs/design/INVITATION-TEMPLATE-COLLECTION.md` (implementation spec);
  - this task file.
- **Evidence (spec stage):**
  - Palette contrast ratios computed with the WCAG 2.x relative-luminance formula (spec §3.3).
  - Font availability (Latin + Cyrillic) checked against the `next/font` font data in `node_modules/next`.
  - Scope checked against the code on the PR #15 base: `draft.ts` has the 7 fields; there is no extras, RSVP, gallery or trial code.

### Implementation (Frontend Engineer, 2026-12-23)
- **Architecture:**
  - Registry `src/lib/invitations/templates.ts`: 8 entries; tokens → `--t-*` CSS vars via `templateStyle()`.
  - Heroes: `src/components/invitations/heroes/*Hero.tsx`, dispatched by `TemplateHero.tsx`.
  - Shared blocks: `InvitationBlocks.tsx` and `Countdown.tsx`, assembled by `TemplatePage.tsx`.
  - Ornaments: `TemplateOrnaments.tsx`.
  - Styles: `src/app/templates.css`, using container queries.
  - Fonts: `src/app/template-fonts.ts`.
  - Copy and date helpers: `invitation-copy.ts`, `content.ts`.
- **Evidence (exact commands, all run in `astron-digital-invitations` on 2026-12-23):**
  - `npx tsc --noEmit` → exit 0.
  - `npx eslint .` → exit 0, 0 problems.
  - `npm run -s test:unit` → tests 40, pass 40, fail 0 (includes `templates.test.ts` and `content.test.ts`).
  - `npm run -s validate` → "Validated 10 task files."
  - `npm run -s build` → success.
  - `DATABASE_URL_TEST=postgresql://astron_app:test@127.0.0.1:55432/astron_itest npm run -s test:integration` → tests 13, pass 13, fail 0.
  - `grep -rn '"botanical", "editorial", "minimal"' src` → no matches.
  - `grep -rn InvitationArtwork src` → no matches.
  - The checks below used `next start -p 3071` against the local DB:
    - All 24 `/{uz,ru,en}/templates/<id>` → 200, each contains `tpl-hero--<id>`.
    - Catalogue `/ru/templates`: all 8 «8 дизайнов»; wedding 5; birthday 3; family 3; corporate 4 «4 дизайна»; graduation 3. Card count equals the count text in each case.
    - Existing published botanical invitation `/uz/i/<slug>` → 200, `data-template="botanical"`, `theme-color` = hero bg. Only Manrope/Playfair preloaded; template fonts are not preloaded.
  - Headless Chrome (DevTools device emulation), `/invite?data=`:
    - sample data at 390×844, minimum data at 390×844 and long data at 360×780, for all 8 templates;
    - `scrollWidth == clientWidth` in every case (no horizontal scroll);
    - visual review fixed: editorial name breaking mid-word, confetti name touching the card edge, summit facts placement, campus year bleed, night sweep artefact, heritage band spacing, the countdown digit overflow, and the summit date column with no time.
  - Catalogue graduation filter and night hero checked at 1280 px.
- **Not ticked / open for QA:**
  - **Screenshots are not attached.** They were taken in the engineer's scratchpad only; QA should take the 390/1280 matrix for the record.
  - **The 390/1280 per-template spec §4 match** needs QA sign-off.
  - **uz/ru/en hard-coded text** needs QA sign-off.
  - **Focus ring ≥ 3:1** on every template needs QA sign-off.
  - **Tap targets** need QA sign-off.
  - **Reduced motion** needs QA sign-off in a real browser.
  - **Keyboard walkthrough of night and minimal** needs QA sign-off in a real browser. Focus styles and 44 px targets are in CSS; the walkthrough itself was not done.
  - **`/[locale]/templates/[template]` is dynamic (ƒ), not SSG.** It reads `searchParams` for the category sample data, as the page already did before. `generateStaticParams` lists all 8×3.
- **Deviations from spec:**
  - The countdown hides itself in the client (no server pre-filter).
  - The night hero also shows the title.
  - Minimal's detail label is «Событие».
  - `/invite` falls back to botanical for an unknown template instead of 404.
  - The public page uses the route locale for copy and dates.
  - Manrope switched to the variable font.
  - The dead tail of `globals.css` (old builder/card CSS) was pruned.
- **Blockers:** none. Spec §9 PO questions are still open; the defaults above are implemented. Heritage needs the PO's cultural review.
- **Next step:**
  - QA Engineer runs the QA matrix (8 templates × 390/1280 × uz/ru/en × sample/minimum/long, reduced motion, keyboard).
  - QA attaches screenshots, then hands off to the PO.
- **Recommended status:** IN_REVIEW.

### PO feedback and v2 flagship pass (UI/UX Designer, 2026-12-23)
- **PO feedback on the first pass:** «мне не понравился дизайн, слишком простой». The first brief asked for simple line ornaments and 8 templates at once.
- **Scope change from the PO:** «один хватит».
  - v2 makes **one** flagship template truly premium: `botanical`.
  - `night` and `heritage` stay as in 96c57bf.
  - The other templates are untouched.
- **Plan:**
  1. The PO approves the botanical v2 level.
  2. The remaining 7 templates are redone to the same level, one at a time.
- **Design source:** spec §10 "v2 art direction (flagship: botanical)".
- **Delivered:**
  - original layered SVG illustration (`public/templates/botanical/`, ≈ 155 KB raw, ≈ 39 KB gzip), with its generator in `docs/design/templates-v2/`;
  - Great Vibes script (Latin and Cyrillic, glyphs verified);
  - new botanical hero, sections, intro (`EnvelopeIntro variant="leaves"`), parallax, scroll reveal and drifting petals (`TemplateMotion.tsx`, `templates-botanical.css`);
  - new botanical tokens with contrast tests.
- **Evidence** (local, port 3072, 2026-12-23):
  - Headless Chrome screenshots: 390 and 1280 for ru and uz; long data at 360; minimum data; preview page; catalogue; builder; intro on a published invitation; reduced motion.
  - `scrollWidth == clientWidth` in every case.
  - `npx tsc --noEmit` → 0.
  - `npx eslint .` → 0.
  - `npm run -s test:unit` → 40/40.
  - `npm run -s validate` and `npm run -s build` → pass.
- **Open for the PO:**
  - approve the botanical v2 level;
  - the new botanical description copy (uz, ru, en);
  - whether the intro auto-open (2.4 s) should wait for a tap instead.
- **Next step:** the PO reviews `docs/design/screenshots/templates-v2/`. After approval, the Designer applies the v2 level to the next template.
