import type { InvitationEventType, InvitationLocale } from "./draft";

// The only place that knows about invitation templates (spec: docs/design/INVITATION-TEMPLATE-COLLECTION.md §3.1).
// draft.ts (server validation) imports this file, so it must stay free of React and next/font.

export type TemplateFontKey = "manrope" | "playfair" | "cormorant" | "greatVibes" | "elMessiri" | "prata" | "ebGaramond" | "alumni" | "plexMono" | "playfairCut" | "forum" | "spectral" | "nunito" | "caveat" | "notoDisplay" | "comforter" | "oranienbaum" | "yeseva" | "yeseva" | "tenorSans" | "unbounded" | "cormorantInfant" | "marckScript" | "comfortaa" | "lobster" | "oswald" | "pacifico" | "monoton";

export type TemplateTokens = {
  bg: string; surface: string; soft: string; ink: string; muted: string;
  accent: string; accentInk: string; line: string;
  heroBg: string; heroInk: string; heroAccent: string;
  /** Decorative only, never text (except the pairs checked in spec §3.3). */
  deco: readonly string[];
};
export type TemplateShape = { radius: string; controlRadius: string; border: string; shadow: string };
export type EnvelopeTokens = {
  paper: string; paperDeep: string; flap: string; seal: string; sealDeep: string; sealInk: string;
  sealShape: "round" | "square" | "star" | "medallion";
};

type Localized = Readonly<Record<InvitationLocale, string>>;

export type InvitationTemplate = {
  id: string;
  order: number;
  name: Localized;
  description: Localized;
  /** The one event type this design is made for: designs are not shared between occasions (PO 2026-12-26). */
  occasion: InvitationEventType;
  fonts: { heading: TemplateFontKey; body: TemplateFontKey; mono?: TemplateFontKey; script?: TemplateFontKey };
  tokens: TemplateTokens;
  shape: TemplateShape;
  envelope: EnvelopeTokens;
};

export const invitationTemplates = [
  {
    id: "botanical", order: 1,
    name: { uz: "Botanika", ru: "Ботаника", en: "Botanical" },
    description: {
      uz: "Akvarel gullar, evkalipt va oltin — romantik to‘y uchun",
      ru: "Акварельные цветы, эвкалипт и золото — для романтичной свадьбы",
      en: "Watercolour roses, eucalyptus and gold — for a romantic wedding",
    },
    occasion: "wedding",
    fonts: { heading: "cormorant", body: "manrope", script: "greatVibes" },
    // v2 "Garden letter" (spec: v2 art direction). deco-3 is the gold ink for small caps text (checked in the tests); deco-4 is foil only.
    tokens: {
      bg: "#F7F2EA", surface: "#FFFDF8", soft: "#F1E7DC", ink: "#2C3A2F", muted: "#5B675C",
      accent: "#52704E", accentInk: "#FFFFFF", line: "#E4D8C6",
      heroBg: "#F7F2EA", heroInk: "#2C3A2F", heroAccent: "#52704E",
      deco: ["#9DB394", "#E3A79C", "#7F6036", "#C9A563"],
    },
    shape: { radius: "22px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 50px -34px rgba(60,48,32,.45)" },
    envelope: { paper: "#FBF6EE", paperDeep: "#F1E7DC", flap: "#EADFCF", seal: "#5F7B5A", sealDeep: "#3F5A3C", sealInk: "#FFFDF8", sealShape: "round" },
  },
  {
    id: "editorial", order: 2,
    name: { uz: "Editorial", ru: "Журнал", en: "Editorial" },
    description: {
      uz: "Jurnal muqovasidek: katta harflar va aniq setka",
      ru: "Как обложка журнала: крупный шрифт и строгая сетка",
      en: "Like a magazine cover: big type and a strict grid",
    },
    occasion: "birthday",
    fonts: { heading: "playfair", body: "manrope", script: "playfairCut" },
    // v2 «Журнал» (spec §10.8): ink, paper and one vermilion. deco: the brighter vermilion of the art, never small text.
    tokens: {
      bg: "#FAF7F1", surface: "#FFFFFF", soft: "#F1ECE2", ink: "#121110", muted: "#57514A",
      accent: "#C0301A", accentInk: "#FFFFFF", line: "#D8D0C2",
      heroBg: "#FAF7F1", heroInk: "#121110", heroAccent: "#C0301A",
      deco: ["#E8462A"],
    },
    shape: { radius: "0px", controlRadius: "0px", border: "1px solid var(--t-ink)", shadow: "none" },
    envelope: { paper: "#FAF7F1", paperDeep: "#F1ECE2", flap: "#E8E1D4", seal: "#C0301A", sealDeep: "#8E2110", sealInk: "#FFFFFF", sealShape: "star" },
  },
  {
    id: "minimal", order: 3,
    name: { uz: "Minimal", ru: "Минимализм", en: "Minimal" },
    description: {
      uz: "Paxta qog‘oz, bosma monogramma, bitta nozik chiziq va zarhal",
      ru: "Хлопковая бумага, тиснёная монограмма, тонкий рисунок и фольга",
      en: "Cotton paper, a blind-embossed monogram, one fine drawing and foil",
    },
    occasion: "wedding",
    fonts: { heading: "spectral", body: "manrope" },
    // v2 "Letterpress" (spec §10.10): linen desk, cotton sheet, ink, cinnabar stamp. deco: foil gold (art only).
    tokens: {
      bg: "#E9E2D5", surface: "#F8F4EC", soft: "#EFE9DD", ink: "#23201C", muted: "#5C554B",
      accent: "#8C3524", accentInk: "#FFFFFF", line: "#D5CBB8",
      heroBg: "#E9E2D5", heroInk: "#23201C", heroAccent: "#8C3524",
      deco: ["#B08D4F"],
    },
    shape: { radius: "0px", controlRadius: "0px", border: "1px solid var(--t-line)", shadow: "none" },
    envelope: { paper: "#F8F4EC", paperDeep: "#EFE9DD", flap: "#F3EEE4", seal: "#8C3524", sealDeep: "#6A2517", sealInk: "#F8F4EC", sealShape: "square" },
  },
  {
    id: "night", order: 4,
    name: { uz: "Yulduzli tun", ru: "Звёздная ночь", en: "Starry Night" },
    description: {
      uz: "Oltin hilol, fonuslar va yulduz turkumlari — kechki bayram uchun",
      ru: "Золотой полумесяц, фонари и созвездия — для вечернего праздника",
      en: "A gold crescent, lanterns and constellations — for an evening celebration",
    },
    // v2 "Lantern sky" (spec §10.9). deco: gold, cream, flame.
    occasion: "newyear",
    fonts: { heading: "forum", script: "cormorant", body: "manrope" },
    tokens: {
      bg: "#0C1030", surface: "#141A42", soft: "#1A2150", ink: "#F6EDDA", muted: "#BDBAD4",
      accent: "#E3BD70", accentInk: "#161030", line: "#303872",
      heroBg: "#0B0F2A", heroInk: "#F6EDDA", heroAccent: "#E3BD70",
      deco: ["#E3BD70", "#F6EDDA", "#FFC56B"],
    },
    shape: { radius: "18px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 20px 50px -30px rgba(0,0,0,.6)" },
    envelope: { paper: "#1A2150", paperDeep: "#141A42", flap: "#232C66", seal: "#E3BD70", sealDeep: "#9C7232", sealInk: "#161030", sealShape: "round" },
  },
  {
    id: "heritage", order: 5,
    name: { uz: "Naqsh", ru: "Узоры", en: "Heritage" },
    description: {
      uz: "Ko‘k koshin darvoza, so‘zana gullari va anor — to‘y va oilaviy bayramlar uchun",
      ru: "Синие изразцовые врата, цветы сюзане и гранат — для свадьбы и семейного торжества",
      en: "A blue tiled gate, suzani blooms and pomegranates — for weddings and family feasts",
    },
    occasion: "wedding",
    fonts: { heading: "prata", body: "manrope", script: "elMessiri" },
    // v2 "The blue gate" (spec §10.7). deco: saffron, turquoise, pomegranate, cobalt. Saffron is never text on ivory.
    tokens: {
      bg: "#F6EEDD", surface: "#FFFAF0", soft: "#EFE1C4", ink: "#17233F", muted: "#525767",
      accent: "#1D4C96", accentInk: "#FFFFFF", line: "#E2CFA8",
      heroBg: "#F6EEDD", heroInk: "#17233F", heroAccent: "#9E2A2B",
      deco: ["#E4A11B", "#17938C", "#9E2A2B", "#1D4C96"],
    },
    shape: { radius: "18px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 22px 46px -32px rgba(23,35,63,.5)" },
    envelope: { paper: "#143A73", paperDeep: "#0F2C5C", flap: "#1D4C96", seal: "#E4A11B", sealDeep: "#B4780C", sealInk: "#17233F", sealShape: "medallion" },
  },
  {
    id: "confetti", order: 6,
    name: { uz: "Konfetti", ru: "Конфетти", en: "Confetti" },
    description: {
      uz: "Qirqma qog‘oz sharlar, tort va konfetti — quvnoq bayram uchun",
      ru: "Бумажные шары, торт и конфетти из хлопушки — для весёлого праздника",
      en: "Paper-cut balloons, a cake and a burst of confetti — for a joyful party",
    },
    occasion: "birthday",
    fonts: { heading: "nunito", script: "caveat", body: "manrope" },
    // v2 "Paper party" (spec §10.11). accent is the coral ink for text; deco: coral, mint, sunflower, lilac (art).
    tokens: {
      bg: "#FFF4E6", surface: "#FFFDF9", soft: "#FFE9DC", ink: "#23204A", muted: "#565275",
      accent: "#BC322C", accentInk: "#FFFFFF", line: "#F1D9C3",
      heroBg: "#FFF4E6", heroInk: "#23204A", heroAccent: "#BC322C",
      deco: ["#FF6F61", "#35A98B", "#FFC233", "#857BE0"],
    },
    shape: { radius: "26px", controlRadius: "999px", border: "0", shadow: "0 14px 26px -12px rgba(58,30,40,.34)" },
    envelope: { paper: "#23204A", paperDeep: "#17153A", flap: "#2F2B63", seal: "#FFC233", sealDeep: "#EDA10C", sealInk: "#23204A", sealShape: "star" },
  },
  {
    id: "summit", order: 7,
    name: { uz: "Sammit", ru: "Саммит", en: "Summit" },
    description: {
      uz: "Me’moriy chiziqlar, shampan rangli metall va dastur — kompaniya tadbiri uchun",
      ru: "Архитектура, шампанский металл и программа вечера — для события компании",
      en: "Architecture, champagne metal and a programme — for company events",
    },
    occasion: "corporate",
    fonts: { heading: "manrope", script: "notoDisplay", body: "manrope" },
    // v2 "Summit" (spec §10.12): graphite and champagne. deco: champagne, light, deep (art).
    tokens: {
      bg: "#15171C", surface: "#1D2027", soft: "#111317", ink: "#F3EDE1", muted: "#B9B3A6",
      accent: "#DCC390", accentInk: "#15171C", line: "#3B3A37",
      heroBg: "#101216", heroInk: "#F6F1E6", heroAccent: "#DCC390",
      deco: ["#DCC390", "#F6E9C6", "#8C7348"],
    },
    shape: { radius: "4px", controlRadius: "2px", border: "1px solid var(--t-line)", shadow: "0 24px 48px -24px rgba(0,0,0,.6)" },
    envelope: { paper: "#1D2027", paperDeep: "#101216", flap: "#262A33", seal: "#DCC390", sealDeep: "#8C7348", sealInk: "#15171C", sealShape: "square" },
  },
  {
    id: "campus", order: 8,
    name: { uz: "Kampus", ru: "Кампус", en: "Campus" },
    description: {
      uz: "Gerb, osmonga otilgan shapkalar va diplom o‘rami — bitiruv uchun",
      ru: "Герб, взлетающие шапочки и свиток диплома — для выпускного",
      en: "A crest, caps in the air and a diploma scroll — for graduation",
    },
    occasion: "graduation",
    fonts: { heading: "ebGaramond", script: "alumni", body: "ebGaramond" },
    // v2 "Campus" (spec §10.13): navy, old gold, parchment and oxblood. deco: gold, light gold, bronze, oxblood.
    tokens: {
      bg: "#EFE6CF", surface: "#FBF6E8", soft: "#E6DABB", ink: "#12294A", muted: "#4F5B6E",
      accent: "#8A2A2B", accentInk: "#FFFFFF", line: "#CDBB89",
      heroBg: "#102A43", heroInk: "#FBF6E8", heroAccent: "#E3BD62",
      deco: ["#C9A24A", "#F6E3A6", "#8A6A24", "#8A2A2B"],
    },
    shape: { radius: "6px", controlRadius: "4px", border: "1px solid var(--t-line)", shadow: "0 18px 36px -24px rgba(16,42,67,.6)" },
    envelope: { paper: "#102A43", paperDeep: "#081A2E", flap: "#163556", seal: "#C9A24A", sealDeep: "#8A6A24", sealInk: "#102A43", sealShape: "round" },
  },
  {
    id: "atlas", order: 9,
    name: { uz: "Atlas", ru: "Атлас", en: "Atlas" },
    description: {
      uz: "Marg‘ilon xon atlasi, fil suyagi rang qog‘oz va zarhal — zamonaviy o‘zbek to‘yi uchun",
      ru: "Маргиланский хан-атлас, слоновая кость и золото — для современной узбекской свадьбы",
      en: "Margilan khan-atlas silk, ivory and gold — for a modern Uzbek wedding",
    },
    occasion: "wedding",
    fonts: { heading: "oranienbaum", body: "manrope" },
    // v2 "Margilan silk" (spec §10.14). deco: saffron, emerald, gold ink (text on ivory), gold foil (art only).
    tokens: {
      bg: "#F8F1E4", surface: "#FFFBF2", soft: "#F1E5CF", ink: "#2A1418", muted: "#6A5450",
      accent: "#8E1830", accentInk: "#FFF8EA", line: "#E3D0AC",
      heroBg: "#5A0F20", heroInk: "#FFF4DF", heroAccent: "#F0B93A",
      deco: ["#E8A21E", "#0F6B4F", "#7A5A1E", "#C29A4B"],
    },
    shape: { radius: "4px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 46px -30px rgba(58,8,20,.55)" },
    envelope: { paper: "#8E1830", paperDeep: "#5A0F20", flap: "#A01F3A", seal: "#E8A21E", sealDeep: "#A86F0C", sealInk: "#3A0812", sealShape: "medallion" },
  },
  {
    id: "nikoh", order: 10,
    name: { uz: "Nikoh", ru: "Никох", en: "Nikoh" },
    description: {
      uz: "Kelin to‘ri, marvarid, oltin uzuklar va oq gullar — nafis to‘y uchun",
      ru: "Свадебное кружево, жемчуг, золотые кольца и белые цветы — для светлой свадьбы",
      en: "Bridal lace, pearls, gold rings and white blooms — for a classic ivory wedding",
    },
    occasion: "wedding",
    fonts: { heading: "oranienbaum", body: "manrope", script: "comforter" },
    // "Ivory lace" (spec §10.14). accent: dark champagne ink; deco: champagne, lace ivory, gold, white (art only).
    tokens: {
      bg: "#F8F4EC", surface: "#FFFDF8", soft: "#F1EADB", ink: "#3A3228", muted: "#675D4E",
      accent: "#775C2B", accentInk: "#FFFFFF", line: "#E5DAC2",
      heroBg: "#FBF8F1", heroInk: "#3A3228", heroAccent: "#775C2B",
      deco: ["#CBB284", "#EFE4CB", "#A8905F", "#FFFFFF"],
    },
    shape: { radius: "18px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 54px -38px rgba(92,72,34,.5)" },
    envelope: { paper: "#FFFDF8", paperDeep: "#F1EADB", flap: "#F5EFE2", seal: "#FFFDF8", sealDeep: "#E9DCBE", sealInk: "#775C2B", sealShape: "round" },
  },
  {
    id: "cloudlet", order: 11,
    name: { uz: "Bulutcha", ru: "Облачко", en: "Cloudlet" },
    description: {
      uz: "Pushti va moviy bulutlar, sharli havo kemasi va jajji pinetkalar — qiz yoki o‘g‘il sirini ochish uchun",
      ru: "Розовые и голубые облака, воздушный шар и крошечные пинетки — чтобы раскрыть, девочка или мальчик",
      en: "Pink and blue clouds, a hot-air balloon and tiny booties — to reveal girl or boy",
    },
    occasion: "genderparty",
    fonts: { heading: "cormorantInfant", body: "manrope", script: "marckScript" },
    // "Two skies" (spec §10.16). accent: lavender, the meeting of the two colours; deco: pink, blue, gold (art), pink ink, blue ink.
    tokens: {
      bg: "#FBF8FD", surface: "#FFFFFF", soft: "#F3EFFA", ink: "#38335E", muted: "#605C80",
      accent: "#6A5396", accentInk: "#FFFFFF", line: "#E6DFF1",
      heroBg: "#FCFAFE", heroInk: "#38335E", heroAccent: "#6A5396",
      deco: ["#F0A3BC", "#98C0EA", "#C9A45C", "#A63A62", "#336395"],
    },
    shape: { radius: "30px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 50px -32px rgba(96,74,140,.45)" },
    envelope: { paper: "#FFFFFF", paperDeep: "#F3EFFA", flap: "#F9F6FD", seal: "#FFFFFF", sealDeep: "#E9E2F6", sealInk: "#6A5396", sealShape: "round" },
  },
  {
    id: "balloons", order: 12,
    name: { uz: "Sharlar", ru: "Шары", en: "Balloons" },
    description: {
      uz: "Sirli katta shar, pushti va ko‘k sharlar hamda konfetti — gender party uchun",
      ru: "Большой шар с секретом, розовые и голубые шары и конфетти — для гендер-пати",
      en: "A big reveal balloon, pink and blue balloons and a burst of confetti — for a gender reveal",
    },
    occasion: "genderparty",
    fonts: { heading: "unbounded", body: "manrope" },
    // "The big reveal" (spec §10.16). accent: violet, between pink and blue; deco: pink, blue, gold, violet (art).
    tokens: {
      bg: "#FBF6F8", surface: "#FFFFFF", soft: "#F3ECF7", ink: "#231F4E", muted: "#5C5878",
      accent: "#5B3FA0", accentInk: "#FFFFFF", line: "#E8DEEC",
      heroBg: "#FBF6F8", heroInk: "#231F4E", heroAccent: "#5B3FA0",
      deco: ["#F06AA0", "#5C9BE6", "#C9A24A", "#5B3FA0"],
    },
    shape: { radius: "28px", controlRadius: "999px", border: "0", shadow: "0 22px 44px -26px rgba(60,35,90,.45)" },
    envelope: { paper: "#231F4E", paperDeep: "#191640", flap: "#342D6B", seal: "#F5EEF2", sealDeep: "#CBBCCB", sealInk: "#231F4E", sealShape: "round" },
  },
  {
    id: "lullaby", order: 13,
    name: { uz: "Alla", ru: "Колыбельная", en: "Lullaby" },
    description: {
      uz: "Hilol oy, laylak va beshik — farzand jinsini oshkor qilish bazmi uchun",
      ru: "Месяц, аист и колыбель — для гендер-пати под звёздами",
      en: "A crescent moon, a stork and a cradle — for a gender reveal under the stars",
    },
    occasion: "genderparty",
    fonts: { heading: "cormorant", body: "manrope" },
    // "Night nursery" (spec §10.16). deco: blush, sky, moon gold, cream.
    tokens: {
      bg: "#101634", surface: "#192148", soft: "#151C3F", ink: "#F6F0E6", muted: "#BEC2DC",
      accent: "#F2B8C6", accentInk: "#161B3A", line: "#333C6E",
      heroBg: "#0E1430", heroInk: "#F8F2E7", heroAccent: "#EBCF93",
      deco: ["#F2B8C6", "#A9CFF0", "#EBCF93", "#FFF6E4"],
    },
    shape: { radius: "22px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 50px -30px rgba(0,0,0,.65)" },
    envelope: { paper: "#192148", paperDeep: "#101634", flap: "#242E5E", seal: "#F3DFB0", sealDeep: "#C7A25E", sealInk: "#161B3A", sealShape: "round" },
  },
  {
    id: "frost", order: 14,
    name: { uz: "Qirov", ru: "Иней", en: "Frost" },
    description: {
      uz: "Kumush qor uchqunlari, derazadagi qirov va muz rangli osmon — Yangi yil tabrigi uchun",
      ru: "Серебряные снежинки, морозные узоры на стекле и ледяное небо — для новогоднего поздравления",
      en: "Silver snowflakes, window frost and an ice-blue sky — for a New Year greeting",
    },
    occasion: "newyear",
    fonts: { heading: "tenorSans", script: "cormorant", body: "manrope" },
    // "First frost" (spec §10.16). accent: deep ice ink; deco: silver, ice, steel, white (art only).
    tokens: {
      bg: "#EEF4F9", surface: "#FFFFFF", soft: "#E2ECF4", ink: "#122A45", muted: "#4A5E74",
      accent: "#24557F", accentInk: "#FFFFFF", line: "#C9D8E6",
      heroBg: "#D9E7F3", heroInk: "#122A45", heroAccent: "#24557F",
      deco: ["#9FB4C8", "#CFE3F2", "#5B86AE", "#FFFFFF"],
    },
    shape: { radius: "18px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 26px 50px -34px rgba(22,56,94,.55)" },
    envelope: { paper: "#EEF4F9", paperDeep: "#D9E7F3", flap: "#E2ECF4", seal: "#2E5882", sealDeep: "#1B395C", sealInk: "#FFFFFF", sealShape: "round" },
  },
  {
    id: "archa", order: 15,
    name: { uz: "Archa", ru: "Ёлка", en: "Fir tree" },
    description: {
      uz: "Archa shoxlari, shisha o‘yinchoqlar va oltin chiroqlar — iliq Yangi yil tabrigi",
      ru: "Еловые ветви, стеклянные шары и золотые огни — тёплое новогоднее поздравление",
      en: "Fir boughs, glass baubles and golden lights — a warm New Year greeting",
    },
    occasion: "newyear",
    fonts: { heading: "yeseva", body: "manrope", script: "greatVibes" },
    // "New Year by the fir" (spec §10.16). deco: gold, red, jade, snow (art only).
    tokens: {
      bg: "#0F2B21", surface: "#163627", soft: "#0B231A", ink: "#FBF0D8", muted: "#C3CBB4",
      accent: "#F0C46A", accentInk: "#2A1A05", line: "#3D5A41",
      heroBg: "#0C241B", heroInk: "#FBF0D8", heroAccent: "#F0C46A",
      deco: ["#F0C46A", "#B4232C", "#1F7A5A", "#FFF8E6"],
    },
    shape: { radius: "18px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 26px 50px -30px rgba(0,0,0,.8)" },
    envelope: { paper: "#0C241B", paperDeep: "#061610", flap: "#163627", seal: "#B4232C", sealDeep: "#5C0A12", sealInk: "#FFF3D0", sealShape: "round" },
  },
  {
    id: "cake", order: 16,
    name: { uz: "Tort", ru: "Торт", en: "Celebration Cake" },
    description: {
      uz: "Qavatli shirin tort, shamlar, lentalar va malina — tug‘ilgan kun uchun",
      ru: "Многоярусный торт со свечами, лентами и малиной — для дня рождения",
      en: "A tiered cake with candles, ribbons and raspberries — for a birthday party",
    },
    occasion: "birthday",
    fonts: { heading: "yeseva", body: "manrope" },
    // "Make a wish" (spec §10.21): peach, cream and raspberry. deco: raspberry, gold, pistachio, peach (art and sprinkles).
    tokens: {
      bg: "#FFF3E6", surface: "#FFFCF7", soft: "#FFE6DA", ink: "#4A1A2C", muted: "#7A4F5C",
      accent: "#A81E50", accentInk: "#FFF8F0", line: "#F2D3C2",
      heroBg: "#FFEBDD", heroInk: "#4A1A2C", heroAccent: "#A81E50",
      deco: ["#B8245A", "#D9A441", "#9CC3AB", "#F6A98B"],
    },
    shape: { radius: "26px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 20px 40px -28px rgba(126,20,64,.45)" },
    envelope: { paper: "#FFD6C4", paperDeep: "#FBC3AB", flap: "#FFE6DA", seal: "#FFFCF7", sealDeep: "#F2D3C2", sealInk: "#A81E50", sealShape: "round" },
  },
  {
    id: "neon", order: 17,
    name: { uz: "Neon", ru: "Неон", en: "Neon Night" },
    description: {
      uz: "Yonib turgan neon yozuvlar, disko shar va rangli nurlar — kattalar uchun tungi bazm",
      ru: "Неоновые вывески, диско-шар и цветной свет — для взрослой вечеринки",
      en: "Glowing neon signs, a mirror ball and coloured light — for a grown-up night party",
    },
    occasion: "birthday",
    fonts: { heading: "pacifico", body: "manrope", script: "monoton", mono: "unbounded" },
    // "Night sign" (spec §10.22): a dark velvet-brick wall. deco: magenta, cyan, amber, white (tubes and lights).
    tokens: {
      bg: "#140A24", surface: "#1E1035", soft: "#251442", ink: "#FFF3FA", muted: "#C8B5DD",
      accent: "#FF6FCB", accentInk: "#1A0726", line: "#45266B",
      heroBg: "#120820", heroInk: "#FFF3FA", heroAccent: "#FF6FCB",
      deco: ["#FF3DBB", "#38E8FF", "#FFC247", "#FFF3FA"],
    },
    shape: { radius: "24px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 22px 46px -30px rgba(0,0,0,.8)" },
    envelope: { paper: "#1E1035", paperDeep: "#140A24", flap: "#251442", seal: "#140822", sealDeep: "#0B0515", sealInk: "#FFF3FA", sealShape: "round" },
  },
  {
    id: "carnival", order: 18,
    name: { uz: "Karnaval", ru: "Карнавал", en: "Carnival" },
    description: {
      uz: "Sirk chodiri, karusel otchasi, bayroqchalar va popkorn — bolalar tug‘ilgan kuni uchun",
      ru: "Цирковой шатёр, карусельная лошадка, флажки и попкорн — для детского дня рождения",
      en: "A circus big top, a carousel horse, bunting and popcorn — for a children’s birthday",
    },
    occasion: "birthday",
    fonts: { heading: "lobster", body: "manrope", script: "oswald" },
    // "The big top" (spec §10.22): aged poster stock, circus red, teal and yellow. deco: red, yellow, teal, cream (art and stars).
    tokens: {
      bg: "#FBF0D5", surface: "#FFF9EA", soft: "#F6E3B8", ink: "#17313B", muted: "#4A5D60",
      accent: "#B3251E", accentInk: "#FFF6E0", line: "#E5CC96",
      heroBg: "#FBF0D5", heroInk: "#17313B", heroAccent: "#B3251E",
      deco: ["#D8342A", "#F2B21B", "#12807A", "#FFF4D6"],
    },
    shape: { radius: "16px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 20px 36px -26px rgba(84,40,8,.5)" },
    envelope: { paper: "#FFF4D6", paperDeep: "#EDD6A2", flap: "#D8342A", seal: "#F2B21B", sealDeep: "#C0820B", sealInk: "#17313B", sealShape: "round" },
  },
  {
    id: "bowtie", order: 22,
    name: { uz: "Bantik va galstuk", ru: "Бантик и бабочка", en: "Bow or Bow Tie" },
    description: {
      uz: "Atlas pushti bantik va to‘q ko‘k kapalak galstuk, oltin harflar — «Bantikmi yoki kapalak galstukmi?»",
      ru: "Розовый атласный бант и синяя бабочка, золотые буквы — «Бантик или бабочка?»",
      en: "A satin pink bow and a navy bow tie with gold foil lettering — bows or bow ties?",
    },
    occasion: "genderparty",
    fonts: { heading: "playfairCut", body: "manrope" },
    // "Fashion card" (spec §10.22): blush left, powder blue right. deco: pink, blue, gold (art), navy.
    tokens: {
      bg: "#FDF8F4", surface: "#FFFDFB", soft: "#F8ECEC", ink: "#1E2748", muted: "#565E7C",
      accent: "#9E3359", accentInk: "#FFF8F6", line: "#EAD9D2",
      heroBg: "#FBE7EB", heroInk: "#1E2748", heroAccent: "#9E3359",
      deco: ["#EFA3B8", "#8FB3DC", "#C9A252", "#26356B"],
    },
    shape: { radius: "4px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 24px 46px -30px rgba(30,39,72,.45)" },
    envelope: { paper: "#FBE7EB", paperDeep: "#F5D3DB", flap: "#DEE9F6", seal: "#E8CD86", sealDeep: "#A8842F", sealInk: "#1E2748", sealShape: "round" },
  },
  {
    id: "teddy", order: 21,
    name: { uz: "Ayiqcha", ru: "Плюшевый мишка", en: "Teddy Bear" },
    description: {
      uz: "Momiq ayiqcha, pushti va moviy sovg‘a qutilari, tugma va choklar — gender party uchun",
      ru: "Плюшевый мишка с розовой и голубой коробочками, пуговицы и стежки — для гендер-пати",
      en: "A plush bear with a pink and a blue gift box, buttons and stitches — for a gender reveal",
    },
    occasion: "genderparty",
    fonts: { heading: "comfortaa", body: "manrope", script: "caveat" },
    // "Stitched with love" (spec §10.22). accent: toffee ink; deco: dusty pink, baby blue, caramel, deep pink (art).
    tokens: {
      bg: "#F4EADB", surface: "#FFF9F0", soft: "#EFE0C9", ink: "#4A3024", muted: "#6E5140",
      accent: "#87491F", accentInk: "#FFF8EE", line: "#DFC9A9",
      heroBg: "#F4EADB", heroInk: "#4A3024", heroAccent: "#87491F",
      deco: ["#E9A2B0", "#9CC1DF", "#BC8350", "#C96F85"],
    },
    shape: { radius: "26px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 22px 40px -26px rgba(94,60,36,.55)" },
    envelope: { paper: "#A96F42", paperDeep: "#8A5630", flap: "#BC8350", seal: "#E4BC8C", sealDeep: "#B98150", sealInk: "#4A3024", sealShape: "round" },
  },
  {
    id: "fireworks", order: 19,
    name: { uz: "Mushaklar", ru: "Салют", en: "Fireworks" },
    description: {
      uz: "Oltin mushaklar, 00:00 ni ko‘rsatgan soat va tungi shahar — Yangi yil tabrigi uchun",
      ru: "Золотой салют, часы на 00:00 и ночной город — для новогоднего поздравления",
      en: "Gold fireworks, a clock at 00:00 and a city at night — for a New Year greeting",
    },
    occasion: "newyear",
    fonts: { heading: "notoDisplay", body: "manrope" },
    // "Midnight" (spec §10.22): black lacquer, gold and champagne. deco: gold, champagne, bronze, white (art and confetti).
    tokens: {
      bg: "#07060A", surface: "#141119", soft: "#0D0B12", ink: "#F7EEDC", muted: "#BDB29C",
      accent: "#E8C36A", accentInk: "#171106", line: "#3A3122",
      heroBg: "#0D0B1A", heroInk: "#F7EEDC", heroAccent: "#E8C36A",
      deco: ["#E8C36A", "#F7E3B5", "#B8893A", "#FFFFFF"],
    },
    shape: { radius: "4px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 30px 60px -34px rgba(232,185,90,.35)" },
    envelope: { paper: "#141119", paperDeep: "#07060A", flap: "#1D1924", seal: "#E8C36A", sealDeep: "#9A6B22", sealInk: "#FFF1C9", sealShape: "medallion" },
  },
  {
    id: "snowglobe", order: 20,
    name: { uz: "Qor shari", ru: "Снежный шар", en: "Snow Globe" },
    description: {
      uz: "Shisha shar ichida iliq derazali qishki shaharcha va guruch lavhada ismingiz — Yangi yil tabrigi uchun",
      ru: "Зимний городок с тёплыми окнами в стеклянном шаре и ваше имя на латунной табличке — для новогоднего поздравления",
      en: "A winter town with warm windows in a glass globe and your name on a brass plate — for a New Year greeting",
    },
    occasion: "newyear",
    fonts: { heading: "cormorantInfant", script: "marckScript", body: "manrope" },
    // "Snow globe" (spec §10.22). deco: amber, brass, snow, midnight (art only).
    tokens: {
      bg: "#F6F3EC", surface: "#FFFDF8", soft: "#ECEAF1", ink: "#14213F", muted: "#4C566E",
      accent: "#1F3470", accentInk: "#FFFFFF", line: "#DAD5C8",
      heroBg: "#101B3D", heroInk: "#FFF7E8", heroAccent: "#FFC871",
      deco: ["#F6B85A", "#C99B4A", "#FFFFFF", "#17244F"],
    },
    shape: { radius: "20px", controlRadius: "999px", border: "1px solid var(--t-line)", shadow: "0 26px 50px -34px rgba(20,33,63,.55)" },
    envelope: { paper: "#F6F3EC", paperDeep: "#ECEAF1", flap: "#E2DFEA", seal: "#C99B4A", sealDeep: "#8A6428", sealInk: "#1B1206", sealShape: "round" },
  },
] as const satisfies readonly InvitationTemplate[];

export type InvitationTemplateId = (typeof invitationTemplates)[number]["id"];
export type InvitationTemplateEntry = (typeof invitationTemplates)[number];

export function isInvitationTemplateId(value: unknown): value is InvitationTemplateId {
  return invitationTemplates.some((template) => template.id === value);
}

/** Unknown ids fall back to the first template (botanical), as before. */
export function getInvitationTemplate(id: string | undefined): InvitationTemplateEntry {
  return invitationTemplates.find((template) => template.id === id) ?? invitationTemplates[0];
}

/** The registry in catalogue order: every design, or only the designs made for one event type. */
export function templatesFor(eventType: InvitationEventType | "all"): InvitationTemplateEntry[] {
  return [...invitationTemplates]
    .filter((template) => eventType === "all" || template.occasion === eventType)
    .sort((a, b) => a.order - b.order);
}

/** The three designs shown first for each event ("Tavsiya etamiz"), in the order the Product Owner chose. */
export const recommendedOrder: Readonly<Record<InvitationEventType, readonly InvitationTemplateId[]>> = {
  wedding: ["atlas", "botanical", "heritage"],
  birthday: ["confetti", "editorial", "cake"],
  // Hidden types are no longer offered; old drafts of them keep these designs.
  family: ["heritage", "botanical", "minimal"],
  corporate: ["summit"],
  graduation: ["campus"],
  newyear: ["night", "archa", "frost"],
  genderparty: ["balloons", "cloudlet", "lullaby"],
};

export function recommendedTemplates(eventType: InvitationEventType): InvitationTemplateEntry[] {
  return recommendedOrder[eventType].map(getInvitationTemplate);
}

/** The designs of one event type, recommended first; without a type, every design. */
export function catalogueOrder(eventType?: InvitationEventType): InvitationTemplateEntry[] {
  const first = eventType ? recommendedTemplates(eventType).filter((template) => template.occasion === eventType) : [];
  return [...first, ...templatesFor(eventType ?? "all").filter((template) => !first.includes(template))];
}

const fontStacks: Record<TemplateFontKey, string> = {
  lobster: 'var(--font-lobster), "Lobster", Georgia, cursive',
  oswald: 'var(--font-oswald), "Oswald", "Arial Narrow", system-ui, sans-serif',
  forum: 'var(--font-forum), "Forum", Georgia, "Times New Roman", serif',
  manrope: 'var(--font-sans), "Manrope", system-ui, sans-serif',
  spectral: 'var(--font-spectral), "Spectral", Georgia, "Times New Roman", serif',
  playfairCut: 'var(--font-playfair-cut), var(--font-serif), Georgia, serif',
  playfair: 'var(--font-serif), "Playfair Display", Georgia, "Times New Roman", serif',
  cormorant: 'var(--font-cormorant), "Cormorant Garamond", Georgia, "Times New Roman", serif',
  greatVibes: 'var(--font-great-vibes), "Great Vibes", var(--font-cormorant), Georgia, cursive',
  elMessiri: 'var(--font-el-messiri), "El Messiri", Georgia, serif',
  prata: 'var(--font-prata), "Prata", Georgia, "Times New Roman", serif',
  ebGaramond: 'var(--font-eb-garamond), "EB Garamond", Georgia, serif',
  alumni: 'var(--font-alumni), "Alumni Sans", "Arial Narrow", system-ui, sans-serif',
  nunito: 'var(--font-nunito), "Nunito", "Arial Rounded MT Bold", system-ui, sans-serif',
  notoDisplay: 'var(--font-noto-display), "Noto Serif Display", Georgia, serif',
  comforter: 'var(--font-comforter), "Comforter", var(--font-cormorant), Georgia, cursive',
  yeseva: 'var(--font-yeseva), "Yeseva One", Georgia, "Times New Roman", serif',
  oranienbaum: 'var(--font-oranienbaum), "Oranienbaum", Georgia, "Times New Roman", serif',
  cormorantInfant: 'var(--font-cormorant-infant), "Cormorant Infant", Georgia, "Times New Roman", serif',
  marckScript: 'var(--font-marck), "Marck Script", var(--font-cormorant-infant), cursive',
  tenorSans: 'var(--font-tenor), "Tenor Sans", "Optima", system-ui, sans-serif',
  caveat: 'var(--font-caveat), "Caveat", "Bradley Hand", cursive',
  pacifico: 'var(--font-pacifico), "Pacifico", "Brush Script MT", cursive',
  monoton: 'var(--font-monoton), "Monoton", var(--font-unbounded), system-ui, sans-serif',
  unbounded: 'var(--font-unbounded), "Unbounded", var(--font-sans), system-ui, sans-serif',
  comfortaa: 'var(--font-comfortaa), "Comfortaa", "Arial Rounded MT Bold", system-ui, sans-serif',
  plexMono: 'var(--font-plex-mono), "IBM Plex Mono", ui-monospace, Menlo, monospace',
};

/** CSS custom properties of the token contract (spec §3.2), for a `style` attribute. */
export function templateStyle(template: InvitationTemplate): Record<string, string> {
  const { tokens: t, shape, envelope: e, fonts } = template;
  const style: Record<string, string> = {
    "--t-bg": t.bg, "--t-surface": t.surface, "--t-soft": t.soft,
    "--t-ink": t.ink, "--t-muted": t.muted, "--t-accent": t.accent, "--t-accent-ink": t.accentInk,
    "--t-line": t.line, "--t-hero-bg": t.heroBg, "--t-hero-ink": t.heroInk, "--t-hero-accent": t.heroAccent,
    "--t-focus": t.accent,
    "--t-font-heading": fontStacks[fonts.heading],
    "--t-font-body": fontStacks[fonts.body],
    "--t-font-mono": fontStacks[fonts.mono ?? "plexMono"],
    "--t-font-script": fontStacks[fonts.script ?? fonts.heading],
    "--t-radius": shape.radius, "--t-radius-control": shape.controlRadius,
    "--t-border": shape.border, "--t-shadow": shape.shadow,
    "--t-env-paper": e.paper, "--t-env-paper-deep": e.paperDeep, "--t-env-flap": e.flap,
    "--t-env-seal": e.seal, "--t-env-seal-deep": e.sealDeep, "--t-env-seal-ink": e.sealInk,
  };
  t.deco.forEach((color, index) => { style[`--t-deco-${index + 1}`] = color; });
  return style;
}
