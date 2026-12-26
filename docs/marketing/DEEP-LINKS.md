# Deep links to one event's designs

Use these in ads, posts and messages so the guest lands on the three designs for their event.

## Website

| Link | Opens |
|---|---|
| `/uz/templates?type=wedding` | Three wedding designs, in Uzbek (`/ru/…`, `/en/…` for other languages) |
| `/uz/templates?type=wedding&src=ig` | The same, with a source code |
| `/?type=wedding&src=ig` | Short form: the visitor's saved language, or the language picker, then the three designs |
| `/uz/templates?view=all&type=birthday` | All eight designs, birthday ones first |
| `/uz/templates?type=birthday&subtype=kids` | Children's birthday designs (`subtype=adult` for jubilee/adult) |
| `/uz/templates?type=newyear` | New Year designs |
| `/uz/wedding` | The existing search-engine landing page (unchanged) |

`type`: `wedding`, `birthday`, `family`, `corporate`, `graduation`, `newyear`. `subtype`: `kids`, `adult` (birthday); `family`, `corporate` (newyear). The older `category=` name still works.

## Telegram Mini App (`startapp`)

```
https://t.me/xabarchi_sayt_bot?startapp=wedding
https://t.me/xabarchi_sayt_bot?startapp=wedding_ru
https://t.me/xabarchi_sayt_bot?startapp=birthday_uz_ig
https://t.me/xabarchi_sayt_bot?startapp=birthday_kids_uz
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
