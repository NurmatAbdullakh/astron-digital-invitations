# Deep links to one event's designs

Use these in ads, posts and messages so the guest lands on the three designs for their event.

## Website

| Link | Opens |
|---|---|
| `/uz/templates?type=wedding` | The five wedding sides, in Uzbek (`/ru/…`, `/en/…` for other languages) |
| `/uz/templates?type=wedding&src=ig` | The same, with a source code |
| `/?type=wedding&src=ig` | Short form: the visitor's saved language, or the language picker, then the five wedding sides |
| `/uz/templates?view=all&type=birthday` | All designs, birthday ones first |
| `/uz/templates?type=wedding&subtype=bride` | Qiz uzatish designs (`subtype`: `guests`, `bride`, `groom`, `bridesmaids`, `groomsmen`) |
| `/uz/templates?type=newyear` | New Year greeting designs |
| `/uz/templates?type=genderparty` | Gender reveal designs |
| `/uz/wedding` | The existing search-engine landing page (unchanged) |

Wedding ids and their names: `guests` Nikoh to‘yi, `bride` Qiz uzatish, `groom` Kelin tushirish, `bridesmaids` Qiz bazmi,
`groomsmen` Jo‘ralar oshi. The New Year greeting is offered until `NEWYEAR_UNTIL` (default 2027-01-07); later its links open
the first screen.

`type`: `wedding`, `birthday`, `newyear`, `genderparty`. `subtype`: a wedding side (above); `family`, `corporate` (newyear).
The older `category=` name still works. `type=wedding` without a subtype asks whose invitation it is first.
Links to `family`, `corporate` or `graduation` open the first screen.

## Telegram Mini App (`startapp`)

```
https://t.me/xabarchi_sayt_bot?startapp=wedding
https://t.me/xabarchi_sayt_bot?startapp=wedding_ru
https://t.me/xabarchi_sayt_bot?startapp=birthday_uz_ig
https://t.me/xabarchi_sayt_bot?startapp=wedding_guests
https://t.me/xabarchi_sayt_bot?startapp=wedding_bride_ru
https://t.me/xabarchi_sayt_bot?startapp=wedding_groom
https://t.me/xabarchi_sayt_bot?startapp=wedding_bridesmaids_ru
https://t.me/xabarchi_sayt_bot?startapp=wedding_groomsmen
https://t.me/xabarchi_sayt_bot?startapp=genderparty_uz
https://t.me/xabarchi_sayt_bot?startapp=newyear_corporate_ig
```

- Parts are joined with `_`, in any order: event type, optional subtype, language (`uz`, `ru`, `en`), source code. At most 64 characters.
- A language written together with an event opens in that language. A language alone (`startapp=ru`) keeps its
  old meaning: it never overrides a language the guest chose before.
- The `?startapp=` form needs the bot's **Main Mini App** set in @BotFather to the site root (`https://<domain>/`),
  because the start parameter is read on `/`. A named app uses `t.me/<bot>/<app>?startapp=…` with the same value.
  This setting was not checked from the repository.

## Source codes

`tg`, `ig`, `fb`, `yt`, `tt`, `ads`, `qr`, `friend` (list: `src/lib/invitations/entry-link.ts`). Anything else is dropped.

The code is only carried in the URL (catalogue → design → builder). It is **not stored**: the database has no
column for it. Storing it belongs to analytics Phase 2.
