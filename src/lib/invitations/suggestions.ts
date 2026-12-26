import { isSubtypeOf, parseAge, type InvitationEventType, type InvitationLocale } from "./draft";
import { autoTitle } from "./occasions";

// Ready answers for the builder, so that typing and deciding are optional. The names are the one thing to type.

export type SuggestionContext = { type: InvitationEventType; subtype?: string; age?: string; hosts?: string };

type Key =
  | "wedding:guests" | "wedding:bride" | "wedding:groom" | "wedding:bridesmaids" | "wedding:groomsmen"
  | "birthday" | "newyear:family" | "newyear:corporate" | "genderparty"
  // No longer offered, still editable.
  | "family" | "corporate" | "graduation";

/** A wedding without a side is for the guests, New Year without a sender is a family's. */
function keyOf({ type, subtype }: SuggestionContext): Key {
  if (type === "wedding") return `wedding:${isSubtypeOf(type, subtype) ? subtype : "guests"}` as Key;
  if (type === "newyear") return subtype === "corporate" ? "newyear:corporate" : "newyear:family";
  return type;
}

const titles: Record<Key, Record<InvitationLocale, [string, string]>> = {
  "wedding:guests": { uz: ["Nikoh to‘yi", "Visol oqshomi"], ru: ["Свадебный вечер", "Мы женимся!"], en: ["We’re getting married", "Wedding celebration"] },
  "wedding:bride": { uz: ["Qizimizning to‘yi", "Fotiha to‘yi"], ru: ["Проводы невесты", "Наша дочь выходит замуж"], en: ["Our bride’s farewell", "Our daughter is getting married"] },
  "wedding:groom": { uz: ["Nikoh to‘yi", "Kelin tushirish to‘yi"], ru: ["Наш сын женится", "Встречаем невестку"], en: ["Our son is getting married", "Welcoming the bride"] },
  "wedding:bridesmaids": { uz: ["Dugonalar bazmi", "Kelin bilan bir oqshom"], ru: ["Вечер подруг невесты", "Прощаемся с девичеством"], en: ["Bachelorette party", "An evening with the bride"] },
  "wedding:groomsmen": { uz: ["Kuyov jo‘ralari bazmi", "Jo‘ralar davrasi"], ru: ["Мальчишник", "Вечер друзей жениха"], en: ["Bachelor party", "An evening with the groom"] },
  birthday: { uz: ["Yubiley oqshomi", "Bayram dasturxoni"], ru: ["Юбилейный вечер", "Праздничный ужин"], en: ["Birthday dinner", "An evening to celebrate"] },
  "newyear:family": { uz: ["Baxtli yillar tilaymiz!", "Yangi baxt, yangi yil!"], ru: ["Счастья в новом году!", "Новых радостей и чудес!"], en: ["All the best in the New Year!", "New year, new joys!"] },
  "newyear:corporate": { uz: ["Jamoamizdan tabrik", "Yangi yutuqlar tilaymiz!"], ru: ["Поздравление от команды", "Новых успехов!"], en: ["Greetings from our team", "Here’s to new wins!"] },
  genderparty: { uz: ["Kichkintoy siri ochiladi", "Gender party"], ru: ["Раскрываем секрет малыша", "Гендер-пати"], en: ["The big reveal", "Gender reveal party"] },
  family: { uz: ["Beshik to‘yi", "Oilaviy ziyofat"], ru: ["Бешик-той", "Семейный ужин"], en: ["Beshik celebration", "Family dinner"] },
  corporate: { uz: ["Jamoa oqshomi", "Yil yakunlari"], ru: ["Вечер команды", "Итоги года"], en: ["Team evening", "Year in review"] },
  graduation: { uz: ["Bitiruv oqshomi", "Alvido, maktab!"], ru: ["Прощай, школа!", "Наш выпускной"], en: ["Farewell, school!", "Graduation night"] },
};

/** Two or three headlines; the first is the one the builder writes by itself. */
export function titleSuggestions(context: SuggestionContext, locale: InvitationLocale): string[] {
  return [...new Set([autoTitle(context.type, locale, context), ...titles[keyOf(context)][locale]])];
}

/** The headline after an answer changed: a ready one follows the answers, a typed one is kept. */
export function followingTitle(title: string, before: SuggestionContext, after: SuggestionContext, locale: InvitationLocale): string {
  const index = titleSuggestions(before, locale).indexOf(title);
  if (title.trim() && index < 0) return title;
  const next = titleSuggestions(after, locale);
  return next[Math.max(0, index)] ?? next[0]!;
}

const times: Record<Key, readonly string[]> = {
  "wedding:guests": ["12:00", "17:00", "18:00", "19:00"],
  "wedding:bride": ["11:00", "12:00", "17:00", "18:00"],
  "wedding:groom": ["12:00", "17:00", "18:00", "19:00"],
  "wedding:bridesmaids": ["12:00", "15:00", "17:00", "18:00"],
  "wedding:groomsmen": ["07:00", "12:00", "18:00", "19:00"],
  birthday: ["12:00", "17:00", "18:00", "19:00"],
  "newyear:family": ["19:00", "20:00", "21:00", "22:00"],
  "newyear:corporate": ["17:00", "18:00", "19:00"],
  genderparty: ["12:00", "15:00", "17:00", "18:00"],
  family: ["12:00", "13:00", "17:00", "18:00"],
  corporate: ["12:00", "17:00", "18:00", "19:00"],
  graduation: ["16:00", "17:00", "18:00", "19:00"],
};

export const timeSuggestions = (context: SuggestionContext): readonly string[] => times[keyOf(context)];

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

/** The two coming Saturdays. `today` is the guest's local calendar day, `YYYY-MM-DD`. */
export function dateSuggestions(today: string): string[] {
  const now = new Date(`${today}T00:00:00Z`);
  const first = addDays(now, ((6 - now.getUTCDay() + 7) % 7) || 7);
  return [isoDay(first), isoDay(addDays(first, 7))];
}

export const ageSuggestions: readonly string[] = ["5", "18", "30", "50"];

const messages: Record<Key, Record<InvitationLocale, [string, string, string]>> = {
  "wedding:guests": {
    uz: [
      "Hayotimizdagi eng baxtli kunda yonimizda bo‘lishingizni chin dildan istaymiz.",
      "Sizni nikoh to‘yimizga hurmat bilan taklif etamiz. Tashrifingiz biz uchun katta sharaf.",
      "Quvonchimizga sherik bo‘ling — duolaringiz bilan yangi oilamizni qutlang.",
    ],
    ru: [
      "Будем счастливы видеть вас рядом в самый важный для нас день.",
      "С радостью и уважением приглашаем вас на нашу свадьбу. Ваше присутствие — честь для нас.",
      "Разделите нашу радость и благословите начало нашей семьи.",
    ],
    en: [
      "We would love to have you with us on the happiest day of our lives.",
      "It would be an honour to have you at our wedding.",
      "Come share our joy and celebrate the start of our family.",
    ],
  },
  "wedding:bride": {
    uz: [
      "Qizimizni yangi hayotga kuzatar ekanmiz, duolaringiz bilan yonimizda bo‘ling.",
      "Aziz mehmonimiz, qizimizning to‘y oqshomiga lutfan tashrif buyuring.",
      "Oilamizning eng hayajonli kunida sizni ko‘rishdan baxtiyor bo‘lamiz.",
    ],
    ru: [
      "Провожаем нашу дочь в новую жизнь и ждём вас с добрыми пожеланиями.",
      "Дорогие гости, приглашаем вас на свадьбу нашей дочери.",
      "Будем счастливы видеть вас в самый волнительный для семьи день.",
    ],
    en: [
      "Join us with your blessings as our daughter begins her new life.",
      "Dear guest, please join us at our daughter’s wedding.",
      "We would be so happy to see you on our family’s big day.",
    ],
  },
  "wedding:groom": {
    uz: [
      "O‘g‘limizning baxtli kunida aziz mehmonimiz bo‘lishingizni so‘raymiz.",
      "Xonadonimizga kelin tushmoqda — quvonchimizga sherik bo‘ling.",
      "Sizni to‘y dasturxonimizga hurmat bilan taklif etamiz.",
    ],
    ru: [
      "Просим вас быть нашим дорогим гостем в счастливый день нашего сына.",
      "В наш дом приходит невестка — разделите нашу радость.",
      "С уважением приглашаем вас к нашему свадебному столу.",
    ],
    en: [
      "Please be our honoured guest on our son’s happy day.",
      "We are welcoming a bride into our home. Share our joy.",
      "We respectfully invite you to our wedding table.",
    ],
  },
  "wedding:bridesmaids": {
    uz: [
      "Qizlar, qiz bazmida birga kulib, birga raqsga tushamiz!",
      "Aziz dugonam, eng shirin oqshomimda yonimda bo‘l.",
      "Turmushga chiqishimdan oldin dugonalarim bilan bir yayraylik.",
    ],
    ru: [
      "Девочки, ждём вас: будем смеяться и танцевать вместе!",
      "Дорогая подруга, будь рядом в этот особенный вечер.",
      "Соберёмся с подругами перед свадьбой и повеселимся.",
    ],
    en: [
      "Girls, come laugh and dance the evening away with us!",
      "Dear friend, be with me on this special evening.",
      "One more lovely evening with my girls before the wedding.",
    ],
  },
  "wedding:groomsmen": {
    uz: [
      "Jo‘ralar, oshga marhamat! Suhbat va duolar bizdan qolmasin.",
      "Aziz do‘stim, to‘y oldidan jo‘ralar davrasida ko‘rishaylik.",
      "Kuyovlik oldidan bir yayraylik — albatta kel!",
    ],
    ru: [
      "Друзья, приходите на ош! Посидим и поговорим по душам.",
      "Дорогой друг, увидимся в кругу друзей перед свадьбой.",
      "Отметим последние холостые дни — обязательно приходи!",
    ],
    en: [
      "Friends, come for plov, good talk and good wishes.",
      "Dear friend, join the boys before the wedding.",
      "One last bachelor evening. Don’t miss it!",
    ],
  },
  birthday: {
    uz: [
      "Shu quvonchli kunni siz azizlar bilan nishonlashni istaymiz.",
      "Bayram dasturxonimizga lutfan tashrif buyuring. Sizni kutib qolamiz.",
      "O‘yin-kulgi, shirinliklar va iliq tilaklar kutmoqda. Albatta keling!",
    ],
    ru: [
      "Хотим отметить этот день вместе с самыми дорогими людьми.",
      "Будем рады видеть вас за праздничным столом.",
      "Веселье, сладости и тёплые пожелания — обязательно приходите!",
    ],
    en: [
      "We would love to spend this day with the people who matter most.",
      "Please join us at the table to celebrate.",
      "Fun, treats and warm wishes. Please come!",
    ],
  },
  "newyear:family": {
    uz: [
      "Yangi yilingiz muborak! Xonadoningizga tinchlik, sog‘lik va baraka tilaymiz.",
      "Yangi yil yangi quvonchlar olib kelsin, orzularingiz ushalsin!",
      "Siz azizlarga mehr, omad va baxtli kunlar tilaymiz.",
    ],
    ru: [
      "С Новым годом! Мира, здоровья и достатка вашему дому.",
      "Пусть новый год принесёт радость и исполнит ваши мечты!",
      "Желаем вам тепла, удачи и счастливых дней.",
    ],
    en: [
      "Happy New Year! Peace, health and plenty to your home.",
      "May the New Year bring new joys and make your dreams come true!",
      "Wishing you warmth, luck and happy days.",
    ],
  },
  "newyear:corporate": {
    uz: [
      "Hurmatli hamkasblar, Yangi yilingiz muborak! Ishlaringizga ulkan omad tilaymiz.",
      "O‘tgan yildagi hamkorligingiz uchun rahmat. Yangi yil yangi muvaffaqiyatlar olib kelsin!",
      "Sizga va oilangizga sog‘lik, tinchlik va farovonlik tilaymiz.",
    ],
    ru: [
      "Уважаемые коллеги, с Новым годом! Больших вам успехов.",
      "Спасибо за сотрудничество в этом году. Пусть новый принесёт новые победы!",
      "Здоровья, мира и благополучия вам и вашим близким.",
    ],
    en: [
      "Dear colleagues, Happy New Year and every success!",
      "Thank you for this year together. May the next one bring new wins!",
      "Health, peace and prosperity to you and your family.",
    ],
  },
  genderparty: {
    uz: [
      "Kichkintoyimiz qiz yoki o‘g‘il? Sirni birga ochamiz!",
      "Oilamizdagi eng shirin yangilikni siz bilan bo‘lishmoqchimiz.",
      "Pushti yoki ko‘k? Taxminingiz bilan keling!",
    ],
    ru: [
      "Девочка или мальчик? Узнаем вместе!",
      "Хотим разделить с вами самую нежную новость нашей семьи.",
      "Розовый или голубой? Приходите со своей догадкой!",
    ],
    en: [
      "Girl or boy? Let’s find out together!",
      "We want to share our sweetest news with you.",
      "Pink or blue? Come with your best guess!",
    ],
  },
  family: {
    uz: [
      "Oilamizdagi quvonchli kunda sizni aziz mehmon sifatida kutamiz.",
      "Dasturxonimizga lutfan tashrif buyurib, duo qilib keting.",
      "Qarindosh-urug‘, yaqinlar bir davrada jam bo‘laylik.",
    ],
    ru: [
      "У нашей семьи радостный день, и мы ждём вас дорогими гостями.",
      "Просим к нашему столу — разделить радость и сказать добрые слова.",
      "Соберёмся всей роднёй и близкими в тёплом кругу.",
    ],
    en: [
      "Our family has a happy day, and we would love you to be our guest.",
      "Please join us at our table and share the joy.",
      "Let’s gather everyone close for a warm family day.",
    ],
  },
  corporate: {
    uz: [
      "Sizni tadbirimizda ko‘rishdan mamnun bo‘lamiz.",
      "Hurmatli hamkasblar va hamkorlar, sizni bayram oqshomiga taklif etamiz.",
      "Birgalikdagi natijalarimizni nishonlaymiz. Ishtirokingizni kutamiz.",
    ],
    ru: [
      "Будем рады видеть вас на нашем мероприятии.",
      "Уважаемые коллеги и партнёры, приглашаем вас на праздничный вечер.",
      "Отметим наши общие результаты. Ждём вашего участия.",
    ],
    en: [
      "We would be delighted to see you at our event.",
      "Dear colleagues and partners, please join us for the evening.",
      "Let’s celebrate what we achieved together.",
    ],
  },
  graduation: {
    uz: [
      "Bitiruv oqshomimizga keling — bu kunni birga eslab qolaylik.",
      "Hurmatli ustozlar va ota-onalar, sizni bitiruv kechamizga taklif etamiz.",
      "Bir bosqich yakunlandi. Yangisini quvonch bilan birga boshlaymiz!",
    ],
    ru: [
      "Приходите на наш выпускной — запомним этот день вместе.",
      "Дорогие учителя и родители, приглашаем вас на выпускной вечер.",
      "Один этап пройден. Начнём новый вместе и с радостью!",
    ],
    en: [
      "Come to our graduation night and make the memory with us.",
      "Dear teachers and parents, please join us for our graduation.",
      "One chapter is done. Let’s start the next one together!",
    ],
  },
};

export const messageSuggestions = (context: SuggestionContext, locale: InvitationLocale): readonly string[] => messages[keyOf(context)][locale];

const hostsExamples: Record<Key, Record<InvitationLocale, string>> = {
  "wedding:guests": { uz: "Aziz va Malika", ru: "Азиз и Малика", en: "Aziz & Malika" },
  "wedding:bride": { uz: "Malika", ru: "Малика", en: "Malika" },
  "wedding:groom": { uz: "Aziz", ru: "Азиз", en: "Aziz" },
  "wedding:bridesmaids": { uz: "Malika", ru: "Малика", en: "Malika" },
  "wedding:groomsmen": { uz: "Aziz", ru: "Азиз", en: "Aziz" },
  birthday: { uz: "Dilnoza", ru: "Дильноза", en: "Dilnoza" },
  "newyear:family": { uz: "Karimovlar oilasi", ru: "Семья Каримовых", en: "The Karimov family" },
  "newyear:corporate": { uz: "Astron jamoasi", ru: "Команда Astron", en: "The Astron team" },
  genderparty: { uz: "Aziz va Malika", ru: "Азиз и Малика", en: "Aziz & Malika" },
  family: { uz: "Karimovlar oilasi", ru: "Семья Каримовых", en: "The Karimov family" },
  corporate: { uz: "Astron jamoasi", ru: "Команда Astron", en: "The Astron team" },
  graduation: { uz: "11-B sinfi", ru: "11 «Б» класс", en: "Class 11B" },
};

const hostsQuestions: Record<Key, Record<InvitationLocale, string>> = {
  "wedding:guests": { uz: "Kelin va kuyov kim?", ru: "Кто жених и невеста?", en: "Who is getting married?" },
  "wedding:bride": { uz: "Kelin yoki ota-onasining ismi?", ru: "Имя невесты или родителей?", en: "The bride’s or her parents’ name?" },
  "wedding:groom": { uz: "Kuyov yoki ota-onasining ismi?", ru: "Имя жениха или родителей?", en: "The groom’s or his parents’ name?" },
  "wedding:bridesmaids": { uz: "Kelinning ismi?", ru: "Имя невесты?", en: "The bride’s name?" },
  "wedding:groomsmen": { uz: "Kuyovning ismi?", ru: "Имя жениха?", en: "The groom’s name?" },
  birthday: { uz: "Kimning tug‘ilgan kuni?", ru: "Чей день рождения?", en: "Whose birthday?" },
  "newyear:family": { uz: "Tabrik kimdan?", ru: "От кого поздравление?", en: "Who is the greeting from?" },
  "newyear:corporate": { uz: "Tabrik kimdan?", ru: "От кого поздравление?", en: "Who is the greeting from?" },
  genderparty: { uz: "Ota-onaning ismlari?", ru: "Имена родителей?", en: "The parents’ names?" },
  family: { uz: "Kimning bayrami?", ru: "Чей это праздник?", en: "Whose celebration?" },
  corporate: { uz: "Kimning bayrami?", ru: "Чей это праздник?", en: "Whose celebration?" },
  graduation: { uz: "Kimning bayrami?", ru: "Чей это праздник?", en: "Whose celebration?" },
};

export const hostsQuestion = (context: SuggestionContext, locale: InvitationLocale) => hostsQuestions[keyOf(context)][locale];

export const hostsExample = (context: SuggestionContext, locale: InvitationLocale) => hostsExamples[keyOf(context)][locale];

/** True when an age step makes sense and the typed value is wrong (empty is fine: the step is optional). */
export const isBadAge = (age: string) => age !== "" && parseAge(age) === null;
