---
id: TASK-ASTRON-EXTRAS-001
title: Photo gallery, background music, guest book and gift details
feature: invitation-experience
status: IN_REVIEW
priority: MEDIUM
assignee: BACKEND_ENGINEER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-GUESTS-001]
labels: [gallery, music, guestbook, gifts, frontend, backend, database]
---

## Objective
P2 from `docs/marketing/COMPETITOR-CHUNGDOI.md`, without the free trial (TASK-ASTRON-TRIAL-001): the invitation carries the hosts' photos and music, guests leave public wishes, and guests who want to can send a gift to a card.

## Pricing assumption (PO to confirm)
All four features are part of the one invitation price. No tiers, no price change. Nothing here charges extra or depends on the price.

## Acceptance criteria
- [x] **Gallery.** The builder has a new step, «Фото и музыка». It takes up to 6 photos. The browser re-encodes each one to JPEG with the longer side at most 1600 px; drawing to a canvas drops EXIF. The server checks the JPEG structure and size (≤ 1 MB, ≤ 4000 px) and strips metadata segments again: EXIF/GPS, XMP, IPTC and comments. Photos are stored in PostgreSQL (`invitation_photos`) and deleted with the invitation. On the public page the photos form a swipeable strip with a full-screen view (keyboard, previous/next, close).
- [x] **Photo access.** Guests read photos only through `/api/i/{slug}/photos/{id}`, which works only for invitations they can open. The builder reads them with the owner's token. Adding photos follows the content rules: drafts and unpaid always; paid invitations only inside the 30-day window. Removing a photo always works. The audit log records `photo_added` and `photo_removed` with no content.
- [x] **Music.** There are three moods: «Нежность» (piano), «Вальс» (music box) and «Шёлковый путь» (dutar and doira). They are original loops generated in the browser with Web Audio, so there are no files, licences or downloads. The hosts can listen in the builder. On the public page music starts on the guest's first tap, which browsers require; opening the envelope counts as that tap. A floating button turns it on and off. If a guest turns it off, it stays off for the session. Music pauses while the tab is hidden.
- [x] **Guest book.** It is on by default for new invitations and off for older ones. Guests post a name (≤ 80 characters) and a wish (≤ 400). A wish shows immediately, newest first; the page shows up to 100, 6 at a time. A wish from a personal link is tied to that guest. Limits: 8 posts an hour per IP and 500 per invitation. The owner reads all wishes on the order page and deletes the unwanted ones. There is no pre-moderation.
- [x] **Gift details.** Optional fields: card number (16–19 digits), holder, transfer link and a note. Transfer links are accepted only from Click, Payme/Paycom, Uzum, Paynet and Uzbek banks. Guests see the details after tapping «Показать реквизиты». The details show a copy button, a «Перевести онлайн» button and a QR code made on the server. The QR encodes the link, or the card number when there is no link.
- [x] Migration `005_photos_and_wishes`.
- [x] Builder review shows music, guest book and gift rows. The step counter now reads «08 / 10» instead of «08 / 010».

## Evidence
- Unit tests 48/48: JPEG reader and metadata stripping, wish validation, gift and music validation.
- Integration tests 27/27 on PostgreSQL 17:
  - photo cap, order, visibility (draft, published, cancelled), owner isolation, edit window, audit;
  - guest book order, guest link, draft/off/full, owner-only removal.
- Manual QA on the stand at 390 px, on the published demo invitation:
  - The builder uploaded 3 photos from 2400–3000 px JPEGs. They were stored at 1600 px and 95–245 KB, with no EXIF.
  - The public page shows 7 sections: countdown, photos, programme, directions, reply, gift, guest book.
  - Music started on the first tap.
  - The gift card, Click link and QR code showed.
  - A wish posted from a personal link and was tied to «Сардор».
  - A spam wish was removed from the order page and disappeared from the public page.
- API checks:
  - a PNG sent as JPEG → 422; wrong content type → 415; 1.2 MB → 413;
  - no token or a wrong token → 404; a photo under another slug → 404;
  - malformed guest code → 422; a gift link to another site → 422 `details.giftLink`.

## Risks
- Card numbers are visible to anyone with the link (the page is not indexed). The builder says so.
- The guest book has no pre-moderation. The owner removes wishes after they appear.
- Photos are stored in PostgreSQL, at most about 6 MB per invitation. Move them to object storage if backups grow.

## Handoff
- Owner: Backend Engineer (API, database) with Frontend Engineer (builder, public page, order page) → Product Owner.
- Operator: apply migration `005` with this release.
- Next step: PO review on the stand and confirmation that all of this is in the one price.
