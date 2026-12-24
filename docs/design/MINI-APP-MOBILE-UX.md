# Mini App and mobile UX

Task: `TASK-ASTRON-MINIAPP-UX-001`. Source: PO testing on iPhone Telegram. Design only.

## 0. Telegram APIs (core.telegram.org/bots/webapps)

| API | Bot API | Older client / plain web |
|---|---|---|
| `disableVerticalSwipes()`, `isVerticalSwipesEnabled` | 7.7 | `enableClosingConfirmation()` in the builder; web needs nothing |
| `BackButton` | 6.1 | In-page back controls |
| `enableClosingConfirmation()` / `disable…` | 6.2 | None |
| `safeAreaInset`, `contentSafeAreaInset`, `safeAreaChanged`, `--tg-*safe-area-inset-*` | 8.0 | `env(safe-area-inset-*)`, else 0 |
| `viewportHeight`, `viewportStableHeight`, `viewportChanged {isStateStable}` | no version marker | `window.visualViewport`, else `100dvh` |

Gate every versioned call with `isVersionAtLeast`. Extend the `TelegramWebApp` type to match.

## 1. Keyboard hides «Next»; preview chip covers the input

**Root cause.** `.guided-builder` is `height:100dvh; min-height:560px; overflow:hidden` and `.guided-step-footer` is absolute at its bottom. The iOS keyboard does not shrink `dvh`, so the footer stays behind it; where the webview does shrink, `min-height` keeps the footer off screen. Under `html[data-tg]`, body inset padding adds further overflow. `.guided-mobile-preview-toggle` is `position:fixed; bottom:88px`, which is where the input lands.

**Design (≤680px).** The builder is a column that exactly fills the visible viewport: header / scrolling step area / footer in normal flow.

- A small hook sets `--app-h = min(visualViewport.height, tg.viewportHeight if present) - Telegram top inset` and `--app-top = visualViewport.offsetTop`; update on `visualViewport` `resize`/`scroll` and `viewportChanged`.
- `.guided-builder`: `position:fixed; inset-inline:0; top:calc(var(--app-top,0px) + var(--tg-top,0px)); height:var(--app-h,100dvh); min-height:0`. No body scroll.
- Step area: `flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain`. Remove the 108px bottom padding.
- Builder viewport export: `interactiveWidget:"resizes-content"`, `viewportFit:"cover"`.
- Do not use Telegram `MainButton`; one DOM button works everywhere.

**Preview chip** moves into the header's right slot, in flow, never fixed. It replaces the exit arrow; the brand mark on the left remains the exit to the catalogue. Size: min 44px high, max 96px wide, eye icon + label.

| | uz | ru | en |
|---|---|---|---|
| Chip | Ko‘rish | Обзор | Preview |
| Chip, preview open | Tahrirlash | Изменить | Edit |

`aria-label` keeps the existing `showPreview` / `hidePreview` strings. `aria-pressed` reflects state. Opening the preview blurs the input and hides the footer.

**States**

| State | Header | Step area | Footer |
|---|---|---|---|
| Keyboard closed | 66px | As today | Row 1: save-draft link. Row 2: Back, Skip, Next (52px, Next fills the rest) |
| Keyboard open (`innerHeight - visualViewport.height > 120`, or `viewportHeight` below `viewportStableHeight` by >120) | 48px | Hide eyebrow and help text, h1 24px, gaps 12px | Row 2 only, padding 8px, no bottom inset |
| Preview open | 66px | Preview fills the rest | Hidden |
| Validation error | — | Error directly under the field, scrolled into view | Next stays enabled |

- If neither measurement reports the keyboard (Android resize mode), also treat "a text field has focus on a coarse pointer" as keyboard open.
- Focused field: `scrollIntoView({block:"nearest"})` after the viewport settles; `scroll-margin:16px`. Applies to the second field (address) and textarea.
- Wrap the step in a `<form>`: Enter = Next, `enterKeyHint="next"` (textarea keeps newline).
- Next/Back/Skip call `preventDefault()` on `pointerdown`, so the first tap is not lost to blur. After the step changes, focus the new field within the same gesture (`flushSync` + `focus()`); best effort for keeping the iOS keyboard open.
- Order (within the builder): step content < header/footer (flex siblings, no z-index needed) < keyboard (OS). Nothing floats over the step area.
- Telegram BackButton in the builder: preview open → close preview; step > 1 → previous step; step 1 → leave. The bridge's default handler must not also fire.

**Accept**
- [ ] At 375×667 with the keyboard open, the focused field and Next are fully visible on every step, without manual scrolling.
- [ ] No element overlaps any input or Next at 320–680px.
- [ ] Closing the keyboard restores the full layout with no blank strip.
- [ ] Desktop (>680px) layout is unchanged.

## 2. Swiping closes the Mini App

**Root cause.** The bridge calls `expand()` but never `disableVerticalSwipes()`.

**Design.** In `init()`: if `isVersionAtLeast("7.7")`, call `disableVerticalSwipes()` for the whole app. Close and minimise remain available from Telegram's header. No new copy.

**Older clients.** In the builder, once any field has been edited, call `enableClosingConfirmation()` (6.2); disable it on leave and after share/payment hand-off. Telegram supplies the dialog text. Add `overscroll-behavior-y:none` to `html[data-tg]`; this does not by itself block the gesture, and browsing pages on <7.7 keep it.

**Accept**
- [ ] On a ≥7.7 client, repeated swipes up and down on catalogue, preview and builder never close or minimise the app; lists and rails scroll normally.
- [ ] On <7.7 an edited builder asks before closing; no script errors.

## 3. Bottom tab bar

**Root cause.** Phone navigation is a second row of small top links plus language codes: far from the thumb, gone after scrolling.

**Design (≤640px, includes narrow Telegram Desktop windows).** Fixed bar with four items on `/[locale]/templates` (also `?category`, `?q=`) and `/[locale]/my`. Not on template preview, builder, order, `/invite`, `/i/…`.

| Tab | uz | ru | en | Action |
|---|---|---|---|---|
| Catalogue | Katalog | Каталог | Catalogue | `/templates` |
| Search | Qidiruv | Поиск | Search | `/templates?q=` |
| Mine | Taklifnomalarim | Мои | Mine | `/my`; aria-label = existing `mine` |
| Language | Til | Язык | Language | Opens sheet |

- **Header on phones:** logo only, 52px, scrolls away. Category chips stay sticky at the top. "How it works" stays a page section without a link.
- **Desktop (>640px):** no tab bar; current top nav and UZ/RU/EN switcher stay. Selecting a language there also saves it.
- **Size:** 56px + bottom inset (`max(env(safe-area-inset-bottom), --tg-safe-area-inset-bottom + --tg-content-safe-area-inset-bottom)`, i.e. `--tg-bottom`). Four equal columns, 22px inline SVG icon + 11px label, one line, ellipsis. Background `rgba(13,11,10,.96)`, top border as on chips.
- Page gets `padding-bottom:calc(56px + inset)`; on tab-bar pages set body bottom padding to 0 so the inset is not doubled. Catalogue and My viewport: `viewportFit:"cover"`.
- **States:** active = `#f0cd85` + `aria-current="page"`; inactive `#b3a99c`; pressed opacity .7; hidden while the keyboard is open (search). Re-tapping the active tab scrolls to top; re-tapping Search focuses the field.
- Tab links use `replace`, so tabs do not pile up in history. `/my` counts as a root: no Telegram BackButton.
- **z-index:** content < chips 30 < tab bar 40 < sheet backdrop 60 < language sheet 61.
- **Language sheet:** title `Tilni tanlang` / `Выберите язык` / `Choose a language`; rows `O‘zbekcha`, `Русский`, `English` (52px, check on current); close button label `Yopish` / `Закрыть` / `Close`. Choice saves and `replace`s the same page and query in the new locale. `dialog` semantics: focus trapped, Esc, backdrop tap and Telegram BackButton close it, focus returns to the tab.

**Accept**
- [ ] On phones all destinations and language are reachable from the bar at any scroll position; no duplicate top links.
- [ ] Last card and footer scroll fully above the bar.
- [ ] Desktop header behaves as before.

## 4. First-entry language

**Root cause.** `/` always redirects to `/uz`; the bot menu button opens `/uz/templates`; unknown `language_code` also becomes `uz`. So "uz" in a URL can mean "nobody chose", and no choice is remembered.

**Resolution, first match wins**
1. Saved choice: `localStorage["astron.locale"]`.
2. Telegram `start_param` equal to `uz|ru|en`.
3. Telegram `initDataUnsafe.user.language_code`, first two letters in `uz|ru|en` (UI hint only, never trusted for anything else).
4. Otherwise: picker.

- This runs only on `/`. A `/uz|ru|en/…` URL is already determined and is never redirected (shared links, payment return, `/i/…`, `/invite`).
- Only an explicit tap (picker, sheet, header switcher) writes the saved choice. Language never changes by itself after that.
- **Required entry changes:** menu button → `/` (re-run `scripts/telegram-setup.mjs`); bot reply buttons with unsupported or missing `language_code` → `/`, and `/?next=my` for "My invitations" (accept only `templates` or `my`). Supported codes keep `/{locale}/…`.
- In Telegram, redirect with client-side `router.replace` **after** `TELEGRAM_READY_EVENT`; a full redirect drops the launch hash. If the script is not ready in 2s, show the picker.

**Screen (`/`)**: dark catalogue background, logo, centred, three full-width 56px buttons (max 360px), safe-area padding, no tab bar, no BackButton.

- Heading: `Tilni tanlang`; below, smaller: `Выберите язык · Choose a language` (each with its `lang` attribute).
- Buttons: `O‘zbekcha`, `Русский`, `English`. Real links to `/{locale}/templates`, so crawlers and no-JS work.
- Footnote: `Keyin o‘zgartirish mumkin · Можно изменить позже · You can change it later`
- States: resolving = logo only (buttons hidden until resolved, max 2s; visible without JS); tapped = that button pressed, others disabled; storage blocked = continue, ask again next time; browser language may pre-outline a button but never auto-selects.

**Accept**
- [ ] Telegram `ru-RU` lands on `/ru/templates` with no picker; `de` or none shows the picker.
- [ ] After a choice, reopening from the menu button uses it, even if Telegram's language differs.
- [ ] A shared `/ru/...` link opens in Russian without a picker.

## Test checklist

| Check | iPhone TG | Android TG | TG Desktop / Web | Mobile Safari | Desktop browser |
|---|---|---|---|---|---|
| Builder, every step, keyboard open: field + Next visible | [ ] | [ ] | n/a (narrow window layout) [ ] | [ ] | unchanged [ ] |
| Preview chip open/close, no overlap | [ ] | [ ] | [ ] | [ ] | side panel [ ] |
| Swipe up/down does not close | [ ] | [ ] | n/a | n/a | n/a |
| BackButton: sheet, preview, previous step | [ ] | [ ] + system back | [ ] | n/a | n/a |
| Tab bar and safe areas (home indicator, rotation) | [ ] | [ ] | [ ] narrow | [ ] incl. toolbar collapse | no bar [ ] |
| Language: saved, Telegram code, picker | [ ] | [ ] | [ ] | picker on `/` [ ] | picker on `/` [ ] |

Also test with a 320px width and, where available, a client older than 7.7.
