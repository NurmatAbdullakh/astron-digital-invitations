# Astron Taklifnomalar — katalog va «birinchi qadam»gacha bo‘lgan yo‘l: audit

Sana: 2026-12-26 · Faqat o‘qish bo‘yicha audit (kod o‘zgartirilmagan) · Repo: `astron-digital-invitations` @ f9e6527
Jonli sayt tekshirildi: `/uz/templates` 200, 1,4 s, ~210 KB HTML.

---

## 0. Asosiy xulosa (bir paragraf)

Hozirgi katalog «kinoteatr vitrinasi» kabi qurilgan: avtomatik aylanadigan 5 ta slayd, 6 ta chip, 5 ta qator va jami **23 ta dizayn kartasi** (aslida 8 ta noyob dizayn, qolgani takror).
Foydalanuvchiga birinchi ekranda **savol berilmaydi**, aksincha undan «hammasini ko‘rib, o‘zing tanla» talab qilinadi. Shu bilan birga qaror uchun eng kerakli
uch narsa yo‘q: **narx** (faqat 7-qadamda chiqadi), **«bu menga mos» signali** (mashhur/tavsiya), va **o‘z ismlarim bilan qanday ko‘rinishi**.
Lead (qoralama) faqat odam ism yozganda paydo bo‘ladi, lekin bizda u bilan qayta bog‘lanish usuli yo‘q: telefon faqat oxirgi qadamda so‘raladi, Telegram foydalanuvchisi
qoralamaga bog‘lanmaydi. Ya’ni lead «sovib qolsa», uni qaytarishning mexanizmi yo‘q.

Taklif: **«Qanday tadbir?» → 3 ta tavsiya qilingan dizayn → darhol ism yozish (ismlar dizaynlarda jonli ko‘rinadi)**, narx birinchi ekranda,
Telegram/reklama havolalari to‘g‘ridan-to‘g‘ri tadbir turiga, va qoralamani qaytarish uchun **rozilik bilan** Telegram eslatmasi.

---

## 1. Tashxis: vaqt va qaror qayerda yo‘qoladi

### 1.1 Hozirgi yo‘l (telefonda, birinchi marta kelgan odam)

| # | Ekran | Odam nima qiladi | Tanlovlar soni | Manba |
|---|---|---|---|---|
| 0 | `/` til tanlash | Brauzerda saqlangan til yo‘q bo‘lsa — 1 ta bosish. Telegramda `language_code` bo‘yicha o‘zi o‘tadi | 3 | `src/app/LanguagePicker.tsx:18-40` |
| 1 | `/uz/templates` | Sarlavha yashirin (PO qarori), birinchi ko‘ringan narsa — 5 s da aylanadigan karusel | 5 slayd × 2 tugma | `templates/page.tsx:89-94`, `HeroCarousel.tsx:55-60` |
| 1 | o‘sha ekran | Chiplar: Barchasi + 5 tadbir | 6 | `templates/page.tsx:96-101` |
| 1 | o‘sha ekran | 5 ta qator: to‘y 5, tug‘ilgan kun 3, oilaviy 3, korporativ 4, bitiruv 3 = **18 karta** (8 noyob) | 18 | `templates/page.tsx:103-110`, `templates.ts:37-184` |
| 1 | o‘sha ekran pastida | «Qanday ishlaydi» — eng pastda, qaror qabul qilingandan keyin | — | `templates/page.tsx:118-121` |
| 2 | Karta bosiladi → dizayn sahifasi | Telefonda kartadagi «Tanlash» tugmasi ko‘rinmaydi (faqat sichqoncha hover’da), shuning uchun har doim shu sahifaga o‘tiladi | 2 (tanlash / ortga) | `catalog-first.css:72,78-82`, `parts.tsx:39-43` |
| 3 | «Shu shablonni tanlash» → konstruktor | 1-qadam «Kimlarni taklif qilamiz?» — kursor ism maydonida | — | `[template]/page.tsx:66`, `InvitationBuilder.tsx:360` |
| 4 | Ism yoziladi | 1,5 s dan keyin serverda qoralama yaratiladi (`draft_created`) — **bu birinchi majburiyatli harakat** | — | `InvitationBuilder.tsx:192-196`, `draft-sync.ts:53`, `server/invitations/repository.ts:79` |

**Minimal yo‘l:** 2–3 bosish (karta → «Tanlash» → yozish). Bosishlar soni kam — muammo bosishda emas, **bosishdan oldingi o‘ylashda**:
ekranda 23 ta karta, 11 ta tugma va harakatlanuvchi karusel bor, lekin «qaysi biri menga?» degan savolga javob beradigan hech narsa yo‘q.

### 1.2 Aniq muammolar

1. **Birinchi ekran savol bermaydi, vitrina ko‘rsatadi.** Odam «to‘y uchun kerak» deb keladi, lekin avval karuseldagi aralash dizaynlarni ko‘radi.
   Tadbir turi chip ko‘rinishida, kichik, karuseldan pastda (`page.tsx:92-101`). Tadbir turini tanlash — eng oson va eng ko‘p narsani hal qiladigan savol, u birinchi bo‘lishi kerak.
2. **Tanlov ortiqcha va takrorlanadi.** «Barchasi» rejimida 18 karta, lekin 8 dizayn: `minimal` 4 qatorda, `editorial`/`night` 3 tadan (`templates.ts:64,84,105`).
   Odam bir xil dizaynni qayta-qayta ko‘radi va «hali ko‘rmaganim bormi?» deb pastga aylantiradi — vaqt yo‘qoladi.
3. **Narx hech qayerda yo‘q, faqat 7-qadamda.** 49 000 so‘m faqat `review` qadamida, telefon maydoni bilan birga chiqadi (`InvitationBuilder.tsx:369-371`).
   Jonli sahifada ham «49 000» topilmadi. Narxni bilmagan odam «qimmatdir» deb o‘ylab, boshlamaydi yoki 6 qadamni to‘ldirib, oxirida to‘xtaydi (bu ham sovigan lead).
4. **Noto‘g‘ri va’da.** «Qanday ishlaydi» blokida «Click yoki Payme orqali to‘lov» deyilgan (`templates/page.tsx:17,23,29`, jonli sahifada ham bor), hozirgi amaldagi yo‘l esa kartaga qo‘lda o‘tkazma va chek yuklash (4 qadam).
   Odam oxirida boshqa narsani ko‘rsa, ishonch yo‘qoladi.
5. **«Menga mos» signali yo‘q.** Yagona belgi — `botanical` uchun qattiq yozilgan «Yangi» (`parts.tsx:45,58`). «Ko‘p tanlanadi», «To‘y uchun tavsiya», «eng ko‘p sotilgan» kabi signal yo‘q,
   qatorlar tartibi esa faqat `order` bo‘yicha (`templates.ts:211-215`), tadbir turiga qarab emas.
6. **Namuna ismlar «begona».** Kartalar va dizayn sahifasi namunaviy ismlar bilan (`invitation-copy.ts:84-87`, sana 2027-06-12, «Villa Garden»).
   Bu yaxshi, lekin odam o‘z ismlarini ko‘rmaguncha «menikiday chiqadimi?» degan savol qoladi. Konstruktorda jonli ko‘rinish bor (`InvitationBuilder.tsx:399-409`), lekin u **dizayn tanlangandan keyin**, va telefonda alohida «Ko‘rish» tugmasi orqali ochiladi.
7. **Tadbir turi noto‘g‘ri qolishi mumkin.** Karusel yoki «Barchasi» rejimidan kirilganda tadbir turi = dizaynning birinchi tavsiyasi (`page.tsx:74`): `night`/`editorial` → to‘y.
   Tug‘ilgan kun uchun kirgan odam konstruktorda «To‘yimiz» sarlavhasini oladi (`InvitationBuilder.tsx:44,98`), konstruktorda tadbir turini o‘zgartirish yo‘q — faqat ortga qaytish. Bu **tupik**.
8. **Dizaynni almashtirib bo‘lmaydi, ma’lumot yo‘qolmasdan.** Qoralama kaliti `locale:type:template` ga bog‘langan (`InvitationBuilder.tsx:125`). Boshqa dizaynni sinab ko‘rmoqchi bo‘lsa — katalogga qaytadi va hammasini qaytadan yozadi.
   Natija: odam yozishdan oldin «to‘g‘ri dizaynni tanlashim kerak» deb ko‘proq o‘ylaydi (chunki xato qimmat).
9. **7 qadam, ulardan 4 tasi majburiy emas.** `title` (oldindan to‘ldirilgan), `time`, `venue`, `message` ixtiyoriy (`InvitationBuilder.tsx:22,331`). Majburiy faqat ism va sana (`:233-237`).
   «1/7» progressi odamga «uzoq» tuyuladi.
10. **Lead bor, lekin u bilan bog‘lanish yo‘q.** Serverda qoralama birinchi harfdan keyin paydo bo‘ladi, lekin telefon faqat to‘lov oldidan so‘raladi (`:371`), Telegram foydalanuvchi ID si qoralamaga yozilmaydi
    (`initDataUnsafe` faqat tilni aniqlash uchun ishlatiladi, `LanguagePicker.tsx:34`; serverda `initData` tekshiruvi yo‘q). Qoralama faqat o‘sha qurilmada «Mening taklifnomalarim»da qoladi (`my/MyInvitations.tsx`).
    Bot `/start` ga faqat bitta salom va 2 tugma bilan javob beradi (`server/telegram/bot.ts:34-60`), hech qanday eslatma yo‘q.
11. **Telegram deep link ishlatilmaydi.** `start_param` faqat til kodi sifatida o‘qiladi (`i18n/locale.ts:20-21`). Reklama/postdan «to‘y taklifnomasi» havolasi bilan kelgan odam ham umumiy katalogga tushadi.
    (Saytda esa `/uz/templates?category=wedding` va `/uz/wedding` sahifalari bor — `[locale]/[category]/page.tsx` — ular deep link sifatida ishlatilishi mumkin.)
12. **Oxirgi qadamda nima olishi aniq emas.** Odam «mehmonlarim nima oladi?» (havola, QR, xarita, mehmon telefonida qanday ochiladi) degan savolga katalogda javob topmaydi. «Qanday ishlaydi» eng pastda.

### 1.3 «Sovib qolish» nuqtalari (taxmin — Phase 2 hodisalari bo‘lmaguncha o‘lchab bo‘lmaydi)
- Katalog → dizayn sahifasi: tanlov charchog‘i (23 karta).
- Dizayn sahifasi → «Tanlash»: narx noma’lum, «menga mosmi» noma’lum.
- Konstruktor 1-qadam: ism yozilmay chiqib ketish (ism — shaxsiy narsa, «kim uchun?» bosimi).
- Konstruktor 7-qadam: narx + telefon birdaniga chiqadi — eng katta «ajablanish» nuqtasi.
- Buyurtma sahifasi: 4 qadamli qo‘lda to‘lov (chek yuklash) — katalogdan tashqari, lekin eng og‘ir qadam.

---

## 2. Maqsadli savdo yo‘li

### 2.1 Ta’riflar

| Termin | Ta’rif | Qayerdan o‘lchaymiz |
|---|---|---|
| **North Star** | To‘langan (yoki test rejimida berilgan) va e’lon qilingan taklifnoma | `orders.status='paid'`, `invitation_published` (Phase 1, bor) |
| **Birinchi majburiyatli harakat (commit)** | Odam **o‘z ismini yozdi** → serverda qoralama yaratildi | `audit_events.draft_created` (Phase 1, bor) |
| **Lead** | Ism yozilgan qoralama. Darajalar: **sovuq** = faqat ism; **iliq** = ism + sana (to‘lovga tayyor); **issiq** = telefon berildi (`checkout_started`); **eng issiq** = chek yuklandi | `invitations.event_details`, `audit_events` |
| **Qaytariladigan lead** | Lead + biz bilan bog‘lanish uchun **rozilik** bergan kanal (Telegram chat yoki saqlangan havola) | yangi: `draft_reminders` (2.4 ga qarang) |
| **Time-to-commit** | Katalog birinchi ochilgandan ism yozilguncha bo‘lgan vaqt (median) | Phase 2: `catalog_view` → `invitations.created_at` (`anon_id` orqali) |

Nega commit = ism, telefon emas: ism yozish arzon (1 maydon), lekin odam o‘zini «boshladim» deb his qiladi va biz uchun qaytarish mumkin bo‘lgan obyekt paydo bo‘ladi.
Telefonni erta so‘rash — yangi to‘siq va hozirgi matnga zid («raqam faqat buyurtma bo‘yicha aloqa uchun», `InvitationBuilder.tsx:27`).

### 2.2 Maqsadli yo‘l (eng qisqa)

```
Kirish (reklama / Telegram post / bot / qidiruv)
   │  deep link tadbir turini bersa → 1-ekranni o‘tkazib yuboramiz
   ▼
[1] «Qanday tadbir?»  — 5 ta katta tugma (To‘y · Tug‘ilgan kun · Oilaviy · Korporativ · Bitiruv)
    tepada bir qator: «49 000 so‘m · 5 daqiqada tayyor · havola + QR-kod»
   ▼
[2] «Siz uchun 3 ta dizayn» + tepada bitta maydon: «Ismlaringizni yozing — dizaynlarda ko‘rasiz»
    • 3 ta karta (shu tadbir uchun eng yaxshi tartibda), ismlar jonli chiqadi
    • pastda: «Barcha dizaynlar (8)» — ixtiyoriy
    • ism yozilishi bilan = COMMIT (qoralama yaratiladi)
   ▼
[3] Karta bosiladi → konstruktor ism tayyor holda «Sana» qadamidan boshlanadi
    Qadamlar: Sana (+vaqt) → Joy → Tilak (ixtiyoriy) → Ko‘rib chiqish   [4 qadam, 7 emas]
    Ko‘rib chiqishda: sarlavha tahriri, dizaynni 3 tasi orasida almashtirish (ma’lumot saqlanadi)
   ▼
[4] Narx + telefon + to‘lov (narx endi ajablanish emas — 1-ekrandan beri ma’lum)
   │
   └─ chiqib ketsa → «Qoralamangiz saqlandi. Telegramda eslatamizmi?» (rozilik bilan) → 2.4
```

Qaror soni: hozir «23 kartadan bittasi» → maqsad «5 tadan biri, keyin 3 tadan biri». Bosishlar: deep link bilan **0 bosishda ism maydoni**, umumiy kirishda 1 bosish.

### 2.3 Qo‘shimcha mexanikalar
- **Deep link (start-param).** Telegram: `t.me/xabarchi_sayt_bot/<app>?startapp=wedding` yoki `wedding_ru`, `t_botanical_wedding`. Format: `[A-Za-z0-9_-]`, 64 belgigacha (Telegram cheklovi).
  Til kodi bilan birlashtiriladi (hozirgi `resolveLocale` buzilmasin: `ru` hali ham til). Sayt: `/uz/wedding` yoki `/uz/templates?category=wedding` → 2-ekranga.
  Har reklama/post uchun alohida kod → keyin «qaysi kanal sotdi» (analitika spetsifikatsiyasidagi §5 savol 4).
- **Standart qiymatlar.** Sarlavha tadbir turidan (bor), vaqt bo‘sh, sana kalendari 2–3 oy oldinga ochiladi; to‘y uchun «Sizni quvonchli kunimizda kutamiz» tilagi tayyor (bor).
- **«Tavsiya / Ko‘p tanlanadi» tartibi.** v1: har tadbir turi uchun PO tanlagan tartib, belgisi «Tavsiya etamiz». v2: oxirgi 30 kunda to‘langan buyurtmalar soni bo‘yicha, belgisi «Ko‘p tanlanadi»
  — faqat haqiqiy ma’lumot bo‘lsa (masalan ≥10 to‘lov/30 kun). Yolg‘on «mashhur» belgisi qo‘ymaymiz.
- **O‘z ismlaring bilan preview.** `TemplateThumb` allaqachon `details` qabul qiladi (`parts.tsx:28`), ya’ni 3 kartaga ism uzatish texnik jihatdan oson.

### 2.4 Lead’ni qaytarish (akkauntsiz)

| Mexanika | Kim uchun | Qanday ishlaydi | Rozilik / cheklov |
|---|---|---|---|
| **Qurilmada davom etish** (bor) | hamma | localStorage + server qoralama, «Mening taklifnomalarim» | Boshqa qurilmada yo‘q; Telegram ichida WebView xotirasi tozalanishi mumkin |
| **«Davom etish havolasi»** | sayt + Mini App | Konstruktordan chiqishda/ko‘rib chiqishda: «Havolani o‘zingizga yuboring» → `t.me/share/url` yoki nusxalash. Havola = maxfiy, muddatli token (masalan 30 kun) | Shaxsiy ma’lumot yo‘q, chunki odam o‘zi yuboradi. Token taxmin qilib bo‘lmaydigan bo‘lishi, faqat **tahrir**ga ruxsat berishi va to‘langandan keyin yopilishi kerak |
| **Telegram eslatma (opt-in)** | Mini App foydalanuvchisi **va** sayt foydalanuvchisi | Tugma «Telegramda eslatib qo‘ying» → Mini App’da `WebApp.requestWriteAccess()` (yoki `initDataUnsafe.user.allows_write_to_pm`), saytda `t.me/xabarchi_sayt_bot?start=r_<token>` → bot chatni qoralamaga bog‘laydi. Keyin **ko‘pi bilan 2 ta** xabar: ~3 soat va ~24 soat keyin, tugma «Davom etish» (web_app) va «Eslatmang» | Faqat odam o‘zi bosgandan keyin. To‘lov/e’lon/«Eslatmang»/bot bloklanishi bilan darhol to‘xtaydi. Telegram qoidasi: bot faqat botni boshlagan yoki yozishga ruxsat bergan odamga yoza oladi; spam = bloklash va bot reytingi tushishi |
| **To‘lanmagan buyurtma bo‘yicha qo‘ng‘iroq/SMS** | telefon bergan (issiq lead) | `pending_payment` > 2 soat, chek yo‘q → operator 1 marta bog‘lanadi | Telefon «buyurtma bo‘yicha aloqa uchun» berilgan — bu chegara ichida, **marketing emas**. Bitta murojaat, matn qoidasi PO tomonidan tasdiqlanadi |
| **Oila bilan maslahat havolasi** | hamma | «Ota-onangizga ko‘rsating» → suv belgili (watermark) preview havolasi; ochilganda egasiga bot orqali «ko‘rishdi» xabari (agar opt-in bo‘lsa) | To‘y qarori ko‘pincha jamoaviy — bu tabiiy qaytish sababi. Preview’da ism/sana bor, shuning uchun maxfiy token, `noindex`, muddatli |

**Texnik shart (hozir yo‘q):** serverda Telegram `initData` HMAC tekshiruvi (hozir faqat `initDataUnsafe` UI uchun) — Telegram user ID ni qoralamaga bog‘lashdan oldin majburiy.

**Maxfiylik chegaralari:**
- Analitika spetsifikatsiyasi «Telegram user id va initData hodisalarda saqlanmaydi» deydi — eslatma ma’lumoti **alohida jadvalda**, aniq maqsad bilan (eslatma), analitikaga qo‘shilmaydi.
- Saqlash muddati: chat ID — eslatma tugagach yoki 30 kundan keyin o‘chiriladi.
- Bot xabarida qoralamadagi ism/sana **ko‘rsatilmaydi** (chat boshqalar ko‘rishi mumkin): «Taklifnomangiz tayyor bo‘lishiga 2 qadam qoldi» kifoya.
- O‘zR «Shaxsga doir ma’lumotlar to‘g‘risida»gi qonuni (ZRU-547, 27-1-modda: ma’lumotlar O‘zbekistondagi bazada) — bu umumiy mahsulot savoli, ism/telefon hozir ham saqlanadi; eslatma uchun alohida rozilik matni va maxfiylik eslatmasi qo‘shiladi. Yurist tekshiruvi kerak.

---

## 3. Yechimlar (ta’sir/kuch bo‘yicha)

Kuch: S ≤ 1 kun, M 2–4 kun, L ≥ 1 hafta (bitta dasturchi, taxminan).
O‘lchov: **Phase 1** = hozirgi jadvallardan (qoralama, checkout, chek, to‘lov, shablon/tadbir/til bo‘yicha). **Phase 2** = sahifa/qadam hodisalari (`catalog_view`, `template_view`, `builder_start`, `builder_step`, `filter_select`), **hali qurilmagan**.

### P0 — darhol, arzon, katta ta’sir

| # | Ekranda nima o‘zgaradi | Nega vaqtni qisqartiradi | Kuch | Qanday o‘lchaymiz |
|---|---|---|---|---|
| P0-1 | **Narx va va’da birinchi ekranda va dizayn sahifasida**: «49 000 so‘m · 5 daqiqada · havola + QR-kod». Narx serverdan (`loadCheckoutOffer`), qattiq yozilmaydi. «Click yoki Payme» matnini haqiqiy to‘lov usuliga moslash | «Qimmatmi?» savoli yo‘qoladi; 7-qadamdagi ajablanish yo‘qoladi; noto‘g‘ri va’da ishonchni buzmaydi | S | Phase 1: review’ga yetgan (sana to‘ldirilgan) qoralamalardan `checkout_started` ulushi — oldin/keyin. Phase 2: `template_view → builder_start` |
| P0-2 | **«Qanday tadbir?» birinchi blok**: 5 ta katta tugma karuseldan **yuqorida** (yoki karusel o‘rnida). Tanlangandan keyin shu tadbir uchun **3 ta** dizayn + «Barcha dizaynlar». «Barchasi» rejimidagi 18 kartali qatorlar pastga yoki alohida sahifaga | Birinchi savol oson va hal qiluvchi; tanlov 23 → 3 | S–M (filtrlangan ko‘rinish va chiplar bor: `page.tsx:96-116`) | Phase 2: `filter_select` ulushi, `catalog_view → builder_start` median vaqti. Phase 1 proksi: tadbir turi bo‘yicha qoralamalar soni/kun |
| P0-3 | **Tadbir turi bo‘yicha deep link**: Mini App `startapp=wedding[_ru]`, bot tugmalari va reklama havolalari to‘g‘ridan-to‘g‘ri 2-ekranga (3 dizayn). Saytda `/uz/wedding` ni reklama uchun ishlatish | Reklamadan kelgan odam qayta «nima kerak» deb javob bermaydi — 0 bosish | S (`resolveLocale` yonida parser) | Phase 1 ham qisman: qoralamaga `source` kodi yoziladi (analitika spetsifikatsiyasi §5.4 — tavsiya: allowlist kod). Kanal bo‘yicha qoralama → to‘lov |
| P0-4 | **Konstruktorni qisqartirish va tupikni yopish**: `title` qadami olib tashlanadi (standart sarlavha, tahrir review’da), `time` sana bilan bitta ekranda → **5 qadam**. Tadbir turi har doim katalogdagi tanlovdan keladi; review’da «Tadbir turi» o‘zgartiriladi (sarlavha ham) | Progress «1/5», oxirigacha tezroq; tug‘ilgan kun uchun «To‘yimiz» xatosi yo‘q | S–M (`InvitationBuilder.tsx:22,97-99`) | Phase 1: qoralama → `checkout_started` konversiyasi; `title` bo‘sh/standart ulushi. Phase 2: `builder_step` bo‘yicha tushish |
| P0-5 | **O‘lchovni yoqish (Phase 2 minimumi)**: `catalog_view`, `filter_select`, `template_view`, `builder_start`, `builder_step` + `source`. Bu ekran o‘zgarishi emas, lekin busiz yuqoridagilar ishladimi-yo‘qmi bilib bo‘lmaydi | Time-to-commit va «qayerda sovidi» faqat shu bilan ko‘rinadi | M (spetsifikatsiya tayyor: `ANALYTICS-DASHBOARD-SPEC.md` §2) | O‘zi o‘lchov. P0-1…4 ni **avval** shu yoqilgandan keyin 1–2 hafta bazaviy ma’lumot bilan chiqarish ma’qul |

### P1 — o‘rtacha kuch, katta ta’sir

| # | Nima o‘zgaradi | Nega | Kuch | O‘lchov |
|---|---|---|---|---|
| P1-1 | **«Avval ism» shortlist**: 3 dizayn tepasida «Ismlaringizni yozing — dizaynlarda ko‘rasiz»; ism kartalarda jonli; karta bosilganda konstruktor ism tayyor holda sanadan boshlanadi | Commit dizayn tanlashdan **oldin** sodir bo‘ladi; tanlov abstrakt emas, «mening taklifnomam» bo‘lib qoladi | M (`TemplateThumb` `details` qabul qiladi; qoralama yaratish shortlist’dan) | Phase 1: kunlik `draft_created` / tashrif; Phase 2: `catalog_view → draft` median vaqti |
| P1-2 | **Dizaynni almashtirish ma’lumotni yo‘qotmasdan** (review’da 3 tavsiya orasida swipe). Qoralama kalitidan `template` ni chiqarish | «Xato tanlasam?» qo‘rquvi yo‘qoladi → tezroq boshlaydi | M (`InvitationBuilder.tsx:125` + server `template_id` yangilash) | Phase 2: almashtirish hodisasi; Phase 1: shablon bo‘yicha to‘lov |
| P1-3 | **Telegram eslatma (opt-in)** + `initData` tekshiruvi + `draft_reminders` jadvali + 2 ta xabar | Akkauntsiz yagona ishonchli qaytarish kanali | M–L | Eslatma yuborilgan → qaytgan → 7 kunda to‘lagan; **10–20% nazorat guruhi** (eslatmasiz) — aks holda ta’sirni isbotlab bo‘lmaydi |
| P1-4 | **«Davom etish havolasi»** (o‘zingizga yuboring / nusxalang) | Boshqa qurilmada, keyinroq davom etish | S–M | Havola orqali ochilgan qoralamalar ulushi va ularning to‘lovi |
| P1-5 | **Tavsiya tartibi per tadbir turi** (v1 PO tanlovi, «Tavsiya etamiz»; v2 haqiqiy to‘lov soni bo‘yicha «Ko‘p tanlanadi») | Ijtimoiy isbot — tez qaror | S (v1) / S–M (v2) | Phase 1: 1-o‘rindagi dizaynning to‘lov ulushi |
| P1-6 | **«Mehmon nima oladi»** — dizayn sahifasida 3 ikonka: havola · QR · xarita/manzil; «Qanday ishlaydi» yuqoriga, 1 qatorga | Natijani ko‘rgan odam tezroq to‘laydi | S | Phase 2: `template_view → builder_start` |

### P2 — keyinroq yoki katta ish

| # | Nima | Nega | Kuch | O‘lchov |
|---|---|---|---|---|
| P2-1 | To‘lanmagan buyurtma (`pending_payment` > 2 soat, chek yo‘q) — admin’da ro‘yxat + operator 1 marta bog‘lanadi | Eng issiq lead’lar | S (admin filtri) + jarayon | `checkout_started → receipt_submitted` oldin/keyin |
| P2-2 | Onlayn to‘lov (Click/Payme) qo‘lda o‘tkazma o‘rniga yoki yonida | 4 qadamli chek yuklash — eng og‘ir joy | L (kod bor: `server/commerce/click.ts`, `payme.ts`; shartnoma kerak) | `checkout_started → paid` median vaqti va ulushi |
| P2-3 | «Oila bilan maslahat» suv belgili preview havolasi | To‘y qarori jamoaviy, tabiiy qaytish | M | Preview ochilgan qoralamalarning to‘lovi |
| P2-4 | A/B sinov (masalan, «avval ism» vs «avval dizayn») | Taxmin emas, raqam | M | `EXPERIMENT_CARD.md` shabloni bo‘yicha |
| P2-5 | Karuselni olib tashlash yoki statik «Haftaning dizayni»ga almashtirish | Avtomatik harakat diqqatni o‘g‘irlaydi, qaror bermaydi | S | Phase 2: karusel CTA bosish ulushi (avval o‘lchash, keyin olib tashlash) |

**Majburlamaslik kerak bo‘lgan narsalar:** katalog uchun alohida qoidalar dvigateli (8 dizayn, 5 tadbir — oddiy jadval yetadi); murakkab skoring (hozircha «tadbir turi + PO tartibi», keyin to‘lov soni yetarli).

---

## 4. Lead’ni qaytarish mexanikasi — qisqa reja

1. **v1 (S–M):** «Davom etish havolasi» + konstruktordan chiqishda (Telegram `BackButton`/yopishda, `confirmClosing` bor: `InvitationBuilder.tsx:208-214`) bitta ekran:
   «Qoralamangiz saqlandi. [Havolani o‘zimga yuborish] [Telegramda eslatib qo‘ying] [Shart emas]».
2. **v1.5 (M):** server `initData` tekshiruvi; `draft_reminders(invitation_id, chat_id, consent_at, source, sent_count, next_at, stopped_reason)`; cron 2 ta xabar; to‘lov/e’lon/«Eslatmang»/`403 bot blocked` → to‘xtatish.
3. **Xabar matni (uz, taklif):** «Taklifnomangiz deyarli tayyor — 2 qadam qoldi. Davom etasizmi?» [Davom etish] [Eslatmang]. Ism, sana, joy — yo‘q.
4. **Cheklovlar:** faqat opt-in; ko‘pi bilan 2 ta; tungi soatlarda (22:00–09:00 Toshkent) yubormaslik; reklama/aksiya yo‘q (alohida rozilik bo‘lmaguncha).

---

## 5. PO uchun savollar (har birida tavsiya)

1. **Lead deb nimani sanaymiz?** Ism yozilgan qoralamami yoki telefon berilganmi?
   *Tavsiya:* ism yozilgan qoralama = lead (bugun `draft_created` sifatida bor), telefon = issiq lead. KPI: «katalog → ism» vaqti va «lead → to‘lov» ulushi.
2. **Birinchi ekranni «Qanday tadbir?» + 3 tavsiyaga almashtirsak bo‘ladimi** (karusel va 18 kartali qatorlar pastga/alohida sahifaga)?
   *Tavsiya:* ha; avval P0-5 bilan 1–2 hafta bazaviy raqam yig‘ib, keyin almashtiramiz.
3. **Telegram eslatmalariga ruxsat berasizmi va qancha?**
   *Tavsiya:* faqat odam tugmani bosgandan keyin, ko‘pi bilan 2 ta (≈3 soat va ≈24 soat), ism/sanasiz matn, «Eslatmang» tugmasi bilan; 10–20% nazorat guruhi.
4. **Telefon berib to‘lamagan odamga bir marta qo‘ng‘iroq/xabar qilsak bo‘ladimi?** (hozirgi matn: «raqam faqat buyurtma bo‘yicha aloqa uchun»)
   *Tavsiya:* ha, faqat shu buyurtma bo‘yicha, bitta murojaat, marketing emas; matnni ochiqroq qilish: «…to‘lov bo‘yicha savol bo‘lsa, siz bilan bog‘lanamiz».
5. **Qaysi tadbir — asosiy savdo yo‘nalishi va «Tavsiya/Ko‘p tanlanadi» belgisi qanday qo‘yiladi?**
   *Tavsiya:* to‘y birinchi (5 dizayn, reklama havolasi shunga); hozir har tadbir uchun siz tanlagan 3 ta «Tavsiya etamiz», «Ko‘p tanlanadi» faqat haqiqiy to‘lov soni ≥10/30 kun bo‘lganda.

---

## Ilova: ishlatilgan fayllar
- `src/app/[locale]/templates/page.tsx` (14-33 matn, 70-74 tanlangan/tadbir turi, 92-121 tuzilma)
- `src/app/[locale]/templates/[template]/page.tsx` (11, 47, 55, 65-67)
- `src/components/catalog/parts.tsx` (21-22 havolalar, 31-50 karta, 52-67 slayd), `HeroCarousel.tsx` (55-60 avtomatik aylanish), `Chips.tsx`, `Rail.tsx`, `SearchView.tsx`
- `src/app/catalog-first.css` (72-82: telefonda karta tugmalari yashirin)
- `src/lib/invitations/templates.ts` (37-184 8 dizayn va `recommendedFor`, 211-215 tartib), `invitation-copy.ts` (84-87 namuna)
- `src/app/[locale]/create/InvitationBuilder.tsx` (22 qadamlar, 98 standart sarlavha, 125 qoralama kaliti, 192-196 avtosaqlash, 233-237 majburiy maydonlar, 369-375 narx va telefon)
- `src/lib/invitations/draft-sync.ts` (34-59 server qoralama), `src/server/invitations/repository.ts:79` (`draft_created`)
- `src/app/LanguagePicker.tsx`, `src/lib/i18n/locale.ts:20` (`start_param` faqat til)
- `src/server/telegram/bot.ts`, `src/app/api/telegram/webhook/route.ts` (bot faqat salom beradi)
- `docs/product/PRD.md` §3, §8, §11; `docs/design/MINI-APP-MOBILE-UX.md` §4; `astron-inv-analytics/docs/design/ANALYTICS-DASHBOARD-SPEC.md` §1-2, §5
