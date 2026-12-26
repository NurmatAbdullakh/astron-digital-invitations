# Har qanday tadbir uchun taklifnoma — yo‘l xaritasi

Holat: taklif (ADR-004, PO tasdig‘i kutilmoqda) · 2026-12-26

## Maqsad
**O‘zbekistonda istalgan tadbirga taklifnoma yasab, yuborishning eng tez yo‘li.**
PO: «Huddi shu yo‘nalishda servis qilishimiz kerak, faqat foydalanuvchiga juda qulay interfeys bilan»; «foydalanuvchiga o‘ylash uchun ham qiyinchilik bermasligi kerak».

Namuna — Greetings Island (tadbirlar bo‘yicha katta katalog, yosh bo‘yicha yubiley, onlayn RSVP, ko‘p kanalda yuborish). Undan farqimiz: soddaroq va tezroq. Ulardagi xatolarni takrorlamaymiz: ro‘yxatdan o‘tish devori, bir-biriga o‘xshash mavzu nomlari, noaniq narx. Yangi yil bo‘limi ularda yo‘q — bizda oiladan va kompaniyadan tabrik muhim.

## UX tamoyillari
1. **Foydalanuvchi o‘ylamaydi.** Har qadamda tayyor javoblar (chip), yozish ixtiyoriy — faqat ism yoziladi. Input o‘zi fokusda, klaviaturadagi Enter = «Davom etish». Bitta maydonli qadamda chip bosilsa, darhol keyingisiga o‘tiladi. Modal yo‘q.
2. Bitta ekran — bitta savol. Sarlavha ostida izoh matni yo‘q: nima qilish kerakligi dizayndan ko‘rinadi (xato, narx va huquqiy satrlar qoladi).
3. Ko‘pi bilan 3–4 ta tanlov (istisno: to‘yning 5 ta bo‘limi).
4. Ro‘yxatdan o‘tish yo‘q.
5. Narx oldindan ko‘rinadi.
6. Ko‘rinish foydalanuvchining o‘z ismlari va matni bilan.
7. Avval Telegram (Mini App, BackButton, telefon ekrani).

## Tadbirlar tasnifi

PO qarori (2026-12-26): «To‘y, Tug‘ilgan kun, Yangi yil tabrigi, Gender party qolsin. Bitiruv, yubiley, oilaviy bayram kerak emas. Sub bo‘limlar ham bo‘lsin: To‘y — mehmonlar, kelin, kuyov, kelin dugonalari uchun, kuyov jo‘ralari uchun.»

| Tadbir (`eventType`) | Kichik tur (`subtype`) | Nima so‘raladi | Tavsiya dizaynlar |
|---|---|---|---|
| To‘y (`wedding`) | `guests` — Nikoh to‘yi | ism, sana, vaqt, joy, matn | atlas, botanical, heritage |
| | `bride` — Qiz uzatish | shu | nikoh, botanical, atlas |
| | `groom` — Kelin tushirish | shu | heritage, atlas, night |
| | `bridesmaids` — Qiz bazmi | shu | botanical, nikoh, minimal |
| | `groomsmen` — Jo‘ralar oshi | shu | heritage, night, minimal |
| Tug‘ilgan kun (`birthday`) | — | ism, yosh (ixtiyoriy, 1–120), sana, vaqt, joy, matn | confetti, night, editorial |
| Yangi yil tabrigi (`newyear`) | `family` — Oiladan, `corporate` — Kompaniyadan | **faqat** kimdan va tabrik matni (sana va joy so‘ralmaydi, ko‘rsatilmaydi) | night, confetti, editorial |
| Gender party (`genderparty`) | — | ota-ona ismlari, sana, vaqt, joy, matn | confetti, minimal, botanical |

`family`, `corporate`, `graduation` turlari endi taklif qilinmaydi (ekranda, havolada, tavsiyalarda yo‘q), lekin bazada va renderda qoladi: eski qoralama va e’lon qilingan taklifnomalar ishlayveradi.
To‘y va Gender party’da joy nomi to‘lovdan oldin majburiy. Yangi yil tabrigi plitkasi Toshkent vaqti bilan 7-yanvardan keyin yashirinadi (`NEWYEAR_UNTIL`). Keyinga qoldirildi: Telegram holat xabarlari, analitika hodisalari va `src` ni saqlash (`CATALOG-SALES-PATH-AUDIT-2.md`).

## Bosqichlar (S ≈ 1–2 kun, M ≈ 3–5 kun, L ≈ 1–2 hafta)

| Bosqich | Qamrov | Hajm | O‘lchov |
|---|---|---|---|
| **P1** (shu PR) | 4 ta tadbir, to‘yning 5 bo‘limi, Yangi yil tabrigi, Gender party, yosh maydoni va katta raqam (Konfetti, Editorial), tayyor javoblar | M | Konstruktorni boshlaganlarning necha foizi oxirgi qadamga yetadi; o‘rtacha vaqt ≤ 2 daqiqa |
| **P2** | RSVP tadbir sahifasi: mehmon «Boraman / Balki / Bormayman» deydi; egasi sonni buyurtma sahifasi yoki Telegramda ko‘radi (saqlash va shaxsiy ma’lumot uchun alohida ADR; to‘xtatib qo‘yilgan #16 ishidan foydalanish mumkin) | L | Javob bergan mehmonli takliflar ulushi |
| **P3** | Har tadbirga ko‘proq dizayn, art-direktor orqali, bir ishga 1 ta shablon (bolalar, Yangi yil birinchi) | har biri M | Tadbir bo‘yicha «dizayn ko‘rildi → boshlandi» |
| **P4** | Yuborish: Telegramda ulashish, chop etish uchun QR PDF | S–M | To‘langan taklifdan keyin ulashganlar ulushi, mehmon ochishlari |
| **P5** | Analitika hodisalari: tadbir tanlandi, dizayn ko‘rildi, qadam, to‘lov, ulashish; `src` saqlanadi | M | Voronkaning har qadami o‘lchanadi |

O‘lchovlarning aniq maqsad qiymatlari P5 dan keyin, haqiqiy ma’lumot bilan qo‘yiladi (hozir analitika yo‘q).

## PO dan kerak
- Yangi yil tabrigi narxi taklifnoma narxi bilan bir xil qolsinmi?
- Tayyor matnlar (uz/ru) tahriri.
