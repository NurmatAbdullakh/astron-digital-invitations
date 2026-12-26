# Astron — savdo yo‘li: qayta audit (PR #46 prodda + PR #49 tekshiruvda)

Sana: 2026-12-26 · Faqat o‘qish uchun audit (repo o‘zgartirilmagan)
Ko‘rilganlar: `astron-inv-taxonomy` (feat/event-taxonomy, e8e3c3c) kodi, `docs/design/screenshots/occasions-p1/` dagi 15 ta skrinshot, jonli `/uz/templates`.
Jonli sayt (200, 2,9 s) hozir PR #46 holatida: «Qanday tadbir?», 5 ta tadbir turi matnli havola ko‘rinishida, «49 000 so‘m · 5 daqiqada · doimiy havola + QR-kod», qidiruv tab bar’da bor.

---

## 0. Xulosa

**Avvalgidan ancha yaxshi.** Birinchi auditning P0 bandlaridan 3 tasi to‘liq bajarilgan, 1 tasi qisman, 1 tasi bajarilmagan:

| Birinchi audit | Holat | Izoh |
|---|---|---|
| P0-1 Narx va va’da birinchi ekranda, to‘lov matni to‘g‘ri | **Bajarildi** | `OfferLine` narxni serverdan oladi; «Click/Payme» o‘rniga «Kartaga o‘tkazing» |
| P0-2 «Qanday tadbir?» birinchi, keyin 3 ta dizayn | **Bajarildi** | 23 ta karta o‘rniga 4 → (5) → 3 |
| P0-3 Tadbir turi bo‘yicha deep link | **Qisman** | `parseStartParam("wedding_bride_ru_ig")` ishlaydi (`entry-link.ts:17-25`), lekin `src` qoralamaga **yozilmaydi**, ya’ni qaysi reklama sotganini bilib bo‘lmaydi |
| P0-4 Konstruktor qisqa, tadbir turi tupigi yopilgan | **Bajarildi** | Sarlavha qadami olib tashlangan, tadbir turi review’da o‘zgaradi, har qadamda tayyor javob chiplari |
| P0-5 Analitika Phase 2 (sahifa va qadam hodisalari) | **Bajarilmagan** | `src/lib/analytics` yo‘q. O‘zgarishlar «ko‘r-ko‘rona» chiqyapti |
| P1: rozilik bilan Telegram eslatma, davom etish havolasi | **Bajarilmagan** | Telefon olib tashlangani uchun **xaridor bilan endi umuman aloqa kanali yo‘q** (2.4 ga qarang) |

PO tamoyili («o‘ylamasin, ekranda tanlov kam, yozdi — bosdi — tayyor») bo‘yicha: **katalog va konstruktor bu tamoyilga deyarli to‘liq mos**.
Eng katta qolgan muammolar **pul to‘lanadigan joyda**:
1. To‘lov ekranida taklifnomaning o‘zi ko‘rinmaydi.
2. Review ekrani yana kichik formaga aylangan.
3. Kartaga o‘tkazmada ishonch beradigan matn yo‘q.
4. Chek yuborilgandan keyin odamga xabar berish yo‘li yo‘q.

**Vaqtga bog‘liq xavf:** bugun 26-dekabr, «Yangi yil tabrigi» PR #49 ichida va hali merge qilinmagan. Mavsum 5 kunda tugaydi.

---

## 1. Bosishlar va qarorlar soni (telefon, Telegram, til saqlangan, deep linksiz)

Belgilar: **B** = bosish, **Q** = tanlov qarori (ekrandagi variantlar soni qavsda), ⌨ = yozish.

### 1.1 Ochishdan ism yozilguncha

| Tadbir | Yo‘l | Bosish | Qarorlar | Deep link bilan |
|---|---|---|---|---|
| To‘y | Tadbir (4) → tomon (5) → dizayn (3) → ⌨ ism | **3** (+iOS’da fokus uchun 1, 1.3 ga qarang) | 3 | `wedding_bride` → 1 bosish, 1 qaror |
| Tug‘ilgan kun | Tadbir (4) → dizayn (3) → ⌨ | **2** | 2 | 1 |
| Yangi yil | Tadbir (4) → dizayn (3) → ⌨ (+ «Oiladan/Kompaniyadan» chipi) | **2** | 2–3 | 1 |
| Gender party | Tadbir (4) → dizayn (3) → ⌨ | **2** | 2 | 1 |
| *Birinchi audit (avval)* | 23 ta karta → dizayn sahifasi → «Tanlash» → ⌨ | 2–3 | 1 ta, lekin 23 ta variantdan | yo‘q edi |

### 1.2 Ismdan keyin «To‘lash» tugmasigacha (minimal yo‘l: har qadamda chip yoki «O‘tkazib yuborish»)

| Tadbir | Qadamlar | Minimal bosish | Real holat (o‘z joyi va sanasini kiritadi) |
|---|---|---|---|
| To‘y | ism → sana → vaqt → joy → tilak → review = 6 | Enter, sana chipi, vaqt chipi, joyni o‘tkazish, tilak chipi, To‘lash = **6** | sana kalendardan (+2–3), joy ⌨ + Enter → ~8–9 |
| Tug‘ilgan kun | + yosh = 7 | **7** | ~9–10 |
| Yangi yil | ism → tilak → review = 3 | Enter, tilak chipi, To‘lash = **3** | 3–4 |
| Gender party | 6 | **6** | ~8–9 |

### 1.3 To‘lov (hamma tadbir uchun bir xil, `ManualPayment.tsx`)
Karta raqamini nusxalash (1) → «Davom etish» (1) → **bank ilovasiga o‘tish** (ilova ichida ~6–10 harakat) → qaytib «To‘lov qildim» (1) → chekni tanlash (1 + galereyada 1–2) → «Chekni yuborish» (1) → kutish (qo‘lda tekshiriladi, muddat aytilmagan).
**Ilova ichida ≈ 6 bosish, bunga bank ilovasidagi harakatlar qo‘shiladi.**

### 1.4 Jami: ochishdan to‘lovgacha (ilova ichida, minimal yo‘l)
- To‘y: 3 + 6 + 6 = **~15** (eng kam), real holatda ~18–20
- Tug‘ilgan kun: 2 + 7 + 6 = **~15**
- Yangi yil: 2 + 3 + 6 = **~11**
- Gender party: 2 + 6 + 6 = **~14**

Bosishlarning taxminan **40 foizi to‘lovga** ketadi va bu hozir eng sekin, eng kam ishonch beradigan qism.
Katalog bilan konstruktorni yana qisqartirishdan ko‘ra to‘lov qismi ko‘proq natija beradi.

> **iOS’da tekshirish kerak.** Konstruktorning 1-qadamidagi `autoFocus` sahifa ochilganda ishlaydi, bosish ichida emas. iOS (Safari va Telegram WebView) klaviaturani faqat foydalanuvchi bosgan paytda ochadi.
> Shuning uchun iPhone’da ism maydoni fokusda bo‘ladi, lekin klaviatura chiqmasligi mumkin. Unda «fokus uchun ham bosmasin» tamoyili buziladi.
> Keyingi qadamlar to‘g‘ri ishlaydi, chunki `showStep` fokusni bosish ichida beradi (`InvitationBuilder.tsx:337-345`). Haqiqiy iPhone’da Telegram ichida tekshirib ko‘rish kerak.

---

## 2. Qolgan to‘siqlar va regressiyalar

### 2.1 Review = to‘lov ekrani (eng muhimi)
- **Taklifnomaning o‘zi ko‘rinmaydi.** Ekranda faqat matnli karta bor (dizayn nomi, ism, sana, vaqt, joy, narx), jonli ko‘rinish esa «Ko‘rish» tugmasi orqasida (skrinshot 06, 09).
  Odam 49 000 so‘mni **natijani ko‘rmasdan** to‘laydi. Bu yo‘ldagi eng kuchli «yopuvchi» element, va u yashirilgan.
- **Review yana formaga aylangan.** «Tadbir turi» select (8 ta variant), sarlavha chiplari (2–3 ta) va sarlavha maydoni bor (`InvitationBuilder.tsx:504-512`). Pul to‘lanadigan paytda 3 ta yangi qaror paydo bo‘ladi.
  Tamoyilga zid: bular «O‘zgartirish» havolasi orqasida turishi kerak.
- **Joy bo‘sh bo‘lsa ham to‘lov ochiq.** To‘y yoki gender party uchun «Joy nomi: —» (skrinshot 06). Mehmon qayerga kelishini bilmaydi, xaridor buni to‘lovdan keyin tushunadi, ya’ni pul qaytarish yoki shikoyat xavfi bor.
- **Tilak review’da ko‘rsatilmaydi.** Chip bosilganda avtomatik keyingi qadamga o‘tadi, natijada odam qaysi matn tanlanganini ko‘rmaydi (2.2).

### 2.2 Chipdan keyin avtomatik o‘tish
| Qadam | Baho | Sabab |
|---|---|---|
| Yosh, vaqt | Yaxshi | Javob qisqa, xato arzon, review’da ko‘rinadi |
| Joy («Avval ishlatilgan») | Yaxshi | Faqat qaytgan foydalanuvchida ko‘rinadi |
| **Tilak** | **Regressiya** | `pickAndGo(() => update("message", text))` (`:491`) **o‘zi yozgan matnni ogohlantirishsiz almashtiradi** va review’ga o‘tib ketadi, review’da esa matn ko‘rinmaydi. Uzun matnni o‘qimasdan bosib yuborish oson |
| **Sana** | **Xavfli** | Chiplar = «eng yaqin 2 ta shanba» (`suggestions.ts:70-74`). To‘y odatda 1–3 oy oldin rejalashtiriladi, ya’ni chip deyarli hech qachon to‘g‘ri bo‘lmaydi. Shoshib bosilsa, **noto‘g‘ri sana pullik taklifnomada mehmonlarga yetib boradi**. Skrinshot 06: kelin tomoni, to‘y 2-yanvar (bir hafta keyin) |

### 2.3 To‘yda ikkinchi qaror («Qaysi taklifnoma?»)
- **Qiymati bor.** Sarlavha, tilak matnlari, ism savoli va 3 ta dizayn shu tanlovga moslashadi. «Qiz uzatish» va «kelin tushirish» madaniy jihatdan haqiqatan ham turli tadbirlar.
- **Muammo — nomlar ikki xil o‘lchovni aralashtiradi.** «Mehmonlar **uchun**» (kimga) bilan «Kelin **tomonidan**» (kimdan) yonma-yon turibdi. Ruschasi ham shunday: «Для гостей / От невесты».
  Har qanday taklifnoma mehmonlar uchun, shuning uchun odam «Mehmonlar uchun» bilan «Kelin tomonidan» o‘rtasida o‘ylanib qoladi.
  «Kelin dugonalari uchun» / «Kuyov jo‘ralari uchun» esa aslida boshqa tadbirlar (qiz bazmi, jo‘ralar oshi).
- **Taklif:** odam biladigan **tadbir nomlari** bilan atash, masalan «Nikoh to‘yi (kelin-kuyovdan)», «Qiz uzatish», «Kelin tushirish», «Qiz bazmi», «Jo‘ralar oshi». Shunda tanlov «o‘ylash» emas, «tanish» bo‘ladi.
  Reklama deep link’i (`wedding_bride`) bu ekranni baribir o‘tkazib yuboradi.
- **Kelin tomoni ism savoli noaniq:** «Kelin yoki ota-onasining ismi?» (skrinshot 04) — bitta maydon, ikki xil javob. Dizaynda katta yozuv bilan **kelinning ismi** chiqadi («Malika · Qiz uzatish to‘yi»).
  Ota-ona ismi yozilsa, dizayn noto‘g‘ri o‘qiladi. Taklif: faqat «Kelinning ismi?», «Hurmat bilan: … oilasi» esa review’da ixtiyoriy qator bo‘lsin.

### 2.4 Yordam matnlari olib tashlangan
- Konstruktorda bu deyarli zarar qilmagan, chunki savollar endi aniq («Kimning tug‘ilgan kuni?», «Tabrik kimdan?»).
- **To‘lovda zarar qilgan.** `ManualPayment.tsx` da yordam matnlari bo‘sh qolgan (`cardTitle: …, ` dan keyin bo‘sh qatorlar). 2-qadam «Pulni o‘tkazing» ostida bo‘lishi kerak bo‘lgan narsalar yo‘q:
  - qaysi ilovada o‘tkazish;
  - **aniq summani** o‘tkazish kerakligi;
  - chek skrinshotini saqlash kerakligi.
- 4-qadam «Chek tekshirilmoqda» — **qancha kutish** kerakligi aytilmagan.
- `OrderStatus.tsx:31` «bizga yozing» deydi, lekin **qayerga yozish** ko‘rsatilmagan (havola ham, username ham yo‘q).
- Dizayn sahifasidan tavsif va «keyingi bosqichda ismlaringizni kiritasiz» matni olib tashlangan — bu kichik masala.

### 2.5 Kartaga o‘tkazmada ishonch
Onlayn provayder yo‘q. Odam notanish odamning kartasiga pul o‘tkazadi va skrinshot yuklaydi. Ishonch beradigan narsalar hozir yetishmaydi:
1. **Kim oladi:** «Karta egasi» = jismoniy shaxs ismi bo‘lsa, yonida «Astron (YaTT …)» kabi biznes nomi bo‘lishi kerak.
2. **Kafolat:** «Chek tasdiqlanmasa, pulingizni 24 soatda qaytaramiz».
3. **Muddat:** «Odatda 15–30 daqiqada tekshiramiz, 09:00–23:00».
4. **Aloqa:** «Savol bo‘lsa → @bot» (bosiladigan havola).
5. **Natija:** to‘lov oldidan tayyor taklifnomaning o‘zi ko‘rinib tursin (2.1).

### 2.6 Lead’ni qaytarish: avvalgidan **yomonroq**
- Telefon olib tashlandi. Bu to‘siqni kamaytirdi, lekin endi xaridor bilan **hech qanday** aloqa kanali qolmadi.
- Chek yuklagan odam Mini App’ni yopib qo‘ysa, taklifnoma e’lon qilinganini yoki chek **rad etilganini** bilmaydi. Bu pul to‘lagan, ammo natija olmagan xaridor (eng xavfli holat).
- Qoralamada to‘xtagan lead’lar uchun ham hech narsa yo‘q: bot hamon faqat salom beradi, `initData` serverda tekshirilmaydi, Telegram chat qoralamaga bog‘lanmaydi.
- **Endi eng to‘g‘ri kirish nuqtasi — tranzaksion xabar.** «Taklifnomangiz tayyor bo‘lganda Telegramda yuboramiz» deyilganda odam rozilik beradi, chunki bu uning o‘ziga foydali. Keyinchalik shu kanal orqali tugallanmagan qoralama uchun 1–2 ta eslatma yuborish mumkin (alohida rozilik bilan).

### 2.7 Qidiruv olib tashlangani
**Regressiya emas.** 4 ta tadbir va ~10 ta dizayn uchun qidiruv kerak emas, «Barcha dizaynlar» qoldirilgan, eski `?q=` havolalari ishlaydi. Dizaynlar soni 20 dan oshganda qaytadan ko‘rib chiqish kerak.

### 2.8 Matn (uz/ru) muammolari
| Joy | Hozir | Muammo | Taklif |
|---|---|---|---|
| `suggestions.ts` bride sarlavhasi | «Fotiha to‘yi» | Fotiha — unashtiruv, to‘y emas | «Qiz uzatish oqshomi» |
| `occasions.ts:65` ru groomsmen | «Ош для друзей жениха» | G‘alizroq | «Плов для друзей жениха» yoki «Мальчишник» |
| `occasions.ts:78` ru, ismsiz yosh | «Нам 30 лет!» | «Нам» bitta odam uchun g‘alati | «Юбилей — 30 лет!» |
| Yosh chiplari | 5 · 18 · 30 · 50 | O‘zbekistonda eng katta bayramlar — 1 yosh va 60/70 yubiley | 1 · 18 · 50 · 60 (iloji bo‘lsa, ma’lumotga qarab) |
| Tomon nomlari | «Mehmonlar uchun / Для гостей» | 2.3 ga qarang | «Kelin-kuyovdan / От жениха и невесты» |
| To‘lov | «bizga yozing» | Qayerga? | «@… botga yozing» havola bilan |
| «Gender party» (uz) | inglizcha | Qabul qilinadi, lekin qishloq auditoriyasi uchun tekshirish kerak | «Gender party (qiz yoki o‘g‘il?)» — PO hal qiladi |

### 2.9 Yangi yil
- **Mavsum 31-dekabrda tugaydi.** PR #49 merge qilinmaguncha sotuv yo‘q. Chek qo‘lda tekshirilishi sababli 30–31-dekabr kechalari ham navbatchi kerak.
- **Mavsumdan keyin plitka avtomatik yashirilmaydi.** 2-yanvarda «Yangi yil tabrigi» — tupik taklif.
  Oddiy qoida kerak: masalan 10-dekabr – 7-yanvar oralig‘ida ko‘rinadi. Mavsumiy tadbirlar 3 tadan oshmaguncha bu kodda yozilgan sana bo‘lsin; qoidalar dvigateli kerak emas.
- `newYearDate` 1–7-yanvarda tuzilgan tabrikka **keyingi** yilning 31-dekabrini yozadi (`occasions.ts:55`). Sana ko‘rinmaydi, shuning uchun xavfsiz, lekin analitikada sanani buzadi.

---

## 3. Tuzatishlar (ta’sir va kuch bo‘yicha)

Kuch: S ≤ 1 kun, M = 2–4 kun, L ≥ 1 hafta.
O‘lchov:
- **Phase 1** — hozir mavjud: `audit_events` (`draft_created`, `checkout_started`, `receipt_submitted`, `order_paid`, `invitation_published`) tadbir turi va `subtype` bo‘yicha. `draft_created → checkout_started` vaqtining medianini **hozir ham** o‘lchash mumkin.
- **Phase 2** — qurilmagan: `catalog_view`, `template_view`, `builder_step` va boshqalar.

### P0
| # | Ekranda nima o‘zgaradi | Nega | Kuch | Metrika |
|---|---|---|---|---|
| P0-1 | **Yangi yilni bugun-ertaga prodga chiqarish** (kerak bo‘lsa PR #49 dan alohida). 29-dek – 1-yan kunlari chek tekshirish navbatchiligi; plitka 7-yanvardan keyin yashirinadi | Mavsum 5 kunda tugaydi; har kechikkan kun — yo‘qotilgan savdo | S | Kunlik NY `draft_created` / `order_paid`; chek kelgandan tasdiqlanguncha median vaqt |
| P0-2 | **Review’da taklifnomaning o‘zi** (jonli ko‘rinish to‘lov tugmasi ustida). «Tadbir turi», sarlavha chiplari va maydoni «O‘zgartirish» havolasi orqasiga | To‘lov oldidan natijani ko‘radi; review’da 3 ta qaror kamayadi | S | Phase 1: sana kiritilgan qoralamalardan `checkout_started` ulushi; review’da o‘tgan median vaqt (`draft` yangilanishi → checkout) |
| P0-3 | **Tilak chipi:** o‘zi yozgan matnni almashtirmaydi; maydon bo‘sh bo‘lmasa avtomatik o‘tmaydi; tilak review’da ko‘rinadi. **Sana:** to‘y uchun «2 ta yaqin shanba» chipi olib tashlanadi (yoki sana chipida avtomatik o‘tish o‘chiriladi) | Ma’lumot yo‘qolishi va noto‘g‘ri sanali pullik taklifnoma | S | Review’dan ortga qaytishlar (Phase 2); to‘langandan keyin sana yoki matnni tahrirlash so‘rovlari (qo‘llab-quvvatlashga) |
| P0-4 | **To‘lovda ishonch matni** (har qadamda bitta qator): «Bank ilovangizda shu kartaga aniq 49 000 so‘m o‘tkazing va chek skrinshotini saqlang»; «Odatda 15–30 daqiqada tekshiramiz»; «Tasdiqlanmasa, pul 24 soatda qaytariladi»; karta egasi yonida biznes nomi; «Savol bo‘lsa → @bot» havolasi | Notanish kartaga o‘tkazishdagi qo‘rquv eng katta to‘siq | S | Phase 1: `checkout_started → receipt_submitted` ulushi va vaqti; rad etilgan cheklar ulushi |
| P0-5 | **Telegram orqali tranzaksion xabar:** to‘lov 1- yoki 4-qadamida «Tayyor bo‘lganda Telegramda yuboramiz» (Mini App’da `requestWriteAccess` yoki botda `/start` bor bo‘lsa avtomatik). Serverda `initData` HMAC tekshiruvi, chatni buyurtmaga bog‘lash; xabarlar: «tayyor + havola + QR» / «chek rad etildi + sabab + qayta yuborish» | Telefon olib tashlangandan keyin yagona aloqa kanali; pul to‘lagan, ammo natija olmagan odamni yo‘qotmaslik | M | Chat bog‘langan buyurtmalar ulushi; tasdiqlangandan keyin havola birinchi ochilguncha vaqt; rad etilgandan keyin qayta yuborish ulushi |
| P0-6 | **O‘lchov:** Phase 2 minimumi (`catalog_view`, `filter_select`/occasion, `template_view`, `builder_start`, `builder_step`) + **`src` ni qoralamaga yozish** | Busiz «katalogdan ismgacha» vaqtini va qaysi kanal sotganini bilib bo‘lmaydi. Birinchi auditdan beri ochiq | M | O‘zi o‘lchov |
| P0-7 | **iPhone’da tekshirish:** Telegram iOS’da 1-qadamda klaviatura o‘zi ochiladimi. Ochilmasa, P1-1 ga o‘tiladi | PO tamoyilining asosiy va’dasi | S (tekshirish) | — |

### P1
| # | Nima | Nega | Kuch | Metrika |
|---|---|---|---|---|
| P1-1 | «Shu dizayn bilan boshlash» bosilganda **o‘sha ekranning o‘zida** pastdan ism maydoni chiqadi (fokus bosish ichida, iOS’da ham klaviatura ochiladi). Ism yozilgach konstruktor 2-qadamdan boshlanadi | Fokus uchun bosish yo‘q; ism dizaynda darhol ko‘rinadi (birinchi auditdagi «avval ism» g‘oyasi) | M | Phase 2: `builder_start → draft_created` ulushi va vaqti |
| P1-2 | To‘y «tomonlari»ni **tadbir nomlari** bilan atash; kelin tomoni uchun faqat «Kelinning ismi?» va review’da ixtiyoriy «Hurmat bilan: …» | Qaror «o‘ylash» emas, «tanish» bo‘ladi; noto‘g‘ri ism yozilmaydi | S | Phase 2: tomonlar ekranida o‘tgan vaqt; Phase 1: `subtype` taqsimoti va to‘lov ulushi |
| P1-3 | To‘y yoki gender party’da joy bo‘sh bo‘lsa, review’da bitta ogohlantirish: «Mehmonlar manzilni ko‘rmaydi — qo‘shasizmi?» [Qo‘shish] [Shart emas] | To‘lovdan keyingi shikoyatlarning oldini oladi | S | Joysiz to‘langan to‘y taklifnomalari ulushi |
| P1-4 | Tugallanmagan qoralama uchun eslatma (P0-5 kanali orqali, alohida opt-in, ko‘pi bilan 2 ta: ~3 soat va ~24 soat, ism/sanasiz matn, «Eslatmang» tugmasi) + «davom etish havolasi» | Akkauntsiz lead’ni qaytarish | M | Eslatma → qaytish → 7 kunda to‘lov; 10–20% nazorat guruhi |
| P1-5 | Matnlarni tuzatish (2.8 jadval) | Ishonch, madaniy aniqlik | S | — |

### P2
| # | Nima | Kuch |
|---|---|---|
| P2-1 | Onlayn provayder (Click/Payme) qo‘shimcha variant sifatida (kodi bor, shartnoma kerak) | L |
| P2-2 | Mavsumiy tadbirlar jadvali (Navro‘z, Ramazon hayiti, 8-mart …), ular 3 tadan oshganda | M |
| P2-3 | Dizayn sahifasiga 1 qatorli «Mehmon nima oladi: havola · QR · xarita» | S |
| P2-4 | Qidiruvni qaytarish — faqat dizaynlar 20 tadan oshganda | S |

**Keraksiz narsa:** tadbir yoki tomon tanlovi uchun qoidalar dvigateli yoki skoring. 4 tadbir × 5 tomon × 3 dizayn uchun kodda yozilgan jadval (`sideTemplates`) to‘g‘ri yechim.

---

## 4. PO uchun savollar (tavsiya bilan)

1. **To‘yning ikkinchi ekrani:** 5 ta «tomon»ni tadbir nomlari bilan qayta atasak bo‘ladimi (Nikoh to‘yi, Qiz uzatish, Kelin tushirish, Qiz bazmi, Jo‘ralar oshi)?
   *Tavsiya:* ha, ekran qolsin, nomlar o‘zgarsin. Reklama havolalari bu ekranni baribir o‘tkazib yuboradi.
2. **Telegram orqali xabar:** buyurtma holati haqida (tayyor / chek rad etildi) xabar yuboramizmi va tugallanmagan qoralama uchun eslatma ruxsat etiladimi?
   *Tavsiya:* holat xabari — odam bitta tugma bilan rozilik bergandan keyin, har doim; eslatma — faqat alohida opt-in, ko‘pi bilan 2 ta, matnda ism va sana bo‘lmaydi.
3. **Yangi yil:** PR #49 ni (yoki faqat Yangi yil qismini) bugun chiqaramizmi va 29-dekabr – 1-yanvar kunlari cheklarni kim tekshiradi?
   *Tavsiya:* ha, bugun chiqaramiz; mavsumdan keyin narxni o‘zgartirmaymiz; navbatchi tayinlanadi, plitka 7-yanvarda yashirinadi.
4. **To‘lovda nimani va’da qila olamiz:** karta egasi yonida qanday biznes nomi chiqadi, pulni qaytarish muddati va tekshirish vaqti qanday?
   *Tavsiya:* YaTT yoki brend nomi; «tasdiqlanmasa 24 soatda qaytaramiz»; «odatda 15–30 daqiqa, 09:00–23:00»; savol uchun bot havolasi.
