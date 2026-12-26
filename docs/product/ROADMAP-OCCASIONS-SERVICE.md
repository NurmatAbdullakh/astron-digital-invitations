# Har qanday tadbir uchun taklifnoma — yo‘l xaritasi

Holat: taklif (ADR-004, PO tasdig‘i kutilmoqda) · 2026-12-26

## Maqsad
**O‘zbekistonda istalgan tadbirga taklifnoma yasab, yuborishning eng tez yo‘li.**
PO: «Huddi shu yo‘nalishda servis qilishimiz kerak, faqat foydalanuvchiga juda qulay interfeys bilan»; «foydalanuvchiga o‘ylash uchun ham qiyinchilik bermasligi kerak».

Namuna — Greetings Island (tadbirlar bo‘yicha katta katalog, yosh bo‘yicha yubiley, onlayn RSVP, ko‘p kanalda yuborish). Undan farqimiz: soddaroq va tezroq. Ulardagi xatolarni takrorlamaymiz: ro‘yxatdan o‘tish devori, bir-biriga o‘xshash mavzu nomlari, noaniq narx. Yangi yil bo‘limi ularda yo‘q — bizda oila va korporativ uchun muhim.

## UX tamoyillari
1. **Foydalanuvchi o‘ylamaydi.** Har qadamda tayyor javoblar (chip), yozish ixtiyoriy — faqat ism yoziladi. Input o‘zi fokusda, klaviaturadagi Enter = «Davom etish». Bitta maydonli qadamda chip bosilsa, darhol keyingisiga o‘tiladi. Modal yo‘q.
2. Bitta ekran — bitta savol. Sarlavha ostida izoh matni yo‘q: nima qilish kerakligi dizayndan ko‘rinadi (xato, narx va huquqiy satrlar qoladi).
3. Ko‘pi bilan 3–4 ta tanlov (istisno: birinchi ekrandagi tadbirlar ro‘yxati).
4. Ro‘yxatdan o‘tish yo‘q.
5. Narx oldindan ko‘rinadi.
6. Ko‘rinish foydalanuvchining o‘z ismlari va matni bilan.
7. Avval Telegram (Mini App, BackButton, telefon ekrani).

## Tadbirlar tasnifi

| Tadbir (`eventType`) | Kichik tur (`subtype`) | Holat |
|---|---|---|
| To‘y (`wedding`) | nikoh, fotiha, kelin salom | tur bor; kichik turlar — P3, PO bilan aniqlanadi |
| Tug‘ilgan kun (`birthday`) | `kids` (bolalar), `adult` (yubiley/kattalar) + yosh 1–120 | P1 |
| Yangi yil (`newyear`) | `family`, `corporate` | P1 |
| Oilaviy bayram (`family`) | beshik to‘yi, sunnat to‘yi va h.k. | tur bor |
| Korporativ (`corporate`) | — | tur bor |
| Bitiruv (`graduation`) | — | tur bor |

Keyin ko‘rib chiqiladi: o‘smir, erkak/ayol tug‘ilgan kuni, yosh bo‘yicha alohida dizaynlar.

## Bosqichlar (S ≈ 1–2 kun, M ≈ 3–5 kun, L ≈ 1–2 hafta)

| Bosqich | Qamrov | Hajm | O‘lchov |
|---|---|---|---|
| **P1** (shu PR) | Yangi yil, tug‘ilgan kunni ikkiga ajratish, yosh maydoni va katta raqam (Konfetti, Editorial), tayyor javoblar | M | Konstruktorni boshlaganlarning necha foizi oxirgi qadamga yetadi; o‘rtacha vaqt ≤ 2 daqiqa |
| **P2** | RSVP tadbir sahifasi: mehmon «Boraman / Balki / Bormayman» deydi; egasi sonni buyurtma sahifasi yoki Telegramda ko‘radi (saqlash va shaxsiy ma’lumot uchun alohida ADR; to‘xtatib qo‘yilgan #16 ishidan foydalanish mumkin) | L | Javob bergan mehmonli takliflar ulushi |
| **P3** | Har tadbirga ko‘proq dizayn, art-direktor orqali, bir ishga 1 ta shablon (bolalar, Yangi yil birinchi) | har biri M | Tadbir bo‘yicha «dizayn ko‘rildi → boshlandi» |
| **P4** | Yuborish: Telegramda ulashish, chop etish uchun QR PDF | S–M | To‘langan taklifdan keyin ulashganlar ulushi, mehmon ochishlari |
| **P5** | Analitika hodisalari: tadbir tanlandi, dizayn ko‘rildi, qadam, to‘lov, ulashish; `src` saqlanadi | M | Voronkaning har qadami o‘lchanadi |

O‘lchovlarning aniq maqsad qiymatlari P5 dan keyin, haqiqiy ma’lumot bilan qo‘yiladi (hozir analitika yo‘q).

## PO dan kerak
- To‘yning kichik turlari (nikoh, fotiha, kelin salom) alohida tanlov bo‘lsinmi?
- Tayyor matnlar (uz/ru) tahriri.
