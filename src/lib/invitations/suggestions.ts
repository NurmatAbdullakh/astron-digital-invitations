import { parseAge, type InvitationEventType, type InvitationLocale } from "./draft";
import { autoTitle } from "./occasions";

// Ready answers for the builder, so that typing and deciding are optional. The names are the one thing to type.

export type SuggestionContext = { type: InvitationEventType; subtype?: string; age?: string; hosts?: string };

type Key = "wedding" | "birthday:kids" | "birthday:adult" | "newyear:family" | "newyear:corporate" | "family" | "corporate" | "graduation";

/** A birthday without a subtype reads as an adult's, New Year without one as a family's. */
function keyOf({ type, subtype }: SuggestionContext): Key {
  if (type === "birthday") return subtype === "kids" ? "birthday:kids" : "birthday:adult";
  if (type === "newyear") return subtype === "corporate" ? "newyear:corporate" : "newyear:family";
  return type;
}

const titles: Record<Key, Record<InvitationLocale, [string, string]>> = {
  wedding: { uz: ["Nikoh to‘yi", "Visol oqshomi"], ru: ["Свадебный вечер", "Мы женимся!"], en: ["We’re getting married", "Wedding celebration"] },
  "birthday:kids": { uz: ["Bayramimizga keling!", "Quvnoq tug‘ilgan kun"], ru: ["Приходи на праздник!", "Весёлый день рождения"], en: ["Come to my party!", "Birthday fun"] },
  "birthday:adult": { uz: ["Yubiley oqshomi", "Bayram dasturxoni"], ru: ["Юбилейный вечер", "Праздничный ужин"], en: ["Birthday dinner", "An evening to celebrate"] },
  "newyear:family": { uz: ["Yangi yilni birga kutamiz", "Bayram dasturxoni"], ru: ["Встречаем Новый год вместе", "Новогодний ужин"], en: ["Ring in the New Year with us", "New Year dinner"] },
  "newyear:corporate": { uz: ["Yangi yil oqshomi", "Yil yakuni bayrami"], ru: ["Новогодний вечер команды", "Провожаем год вместе"], en: ["New Year celebration", "End of year party"] },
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
  wedding: ["12:00", "17:00", "18:00", "19:00"],
  "birthday:kids": ["11:00", "12:00", "15:00", "17:00"],
  "birthday:adult": ["17:00", "18:00", "19:00", "20:00"],
  "newyear:family": ["19:00", "20:00", "21:00", "22:00"],
  "newyear:corporate": ["17:00", "18:00", "19:00"],
  family: ["12:00", "13:00", "17:00", "18:00"],
  corporate: ["12:00", "17:00", "18:00", "19:00"],
  graduation: ["16:00", "17:00", "18:00", "19:00"],
};

export const timeSuggestions = (context: SuggestionContext): readonly string[] => times[keyOf(context)];

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

/**
 * The two coming Saturdays; for New Year the 31st and the last Saturday before it.
 * `today` is the guest's local calendar day, `YYYY-MM-DD`.
 */
export function dateSuggestions({ type }: SuggestionContext, today: string): string[] {
  const now = new Date(`${today}T00:00:00Z`);
  if (type === "newyear") {
    let eve = new Date(`${today.slice(0, 4)}-12-31T00:00:00Z`);
    if (isoDay(eve) < today) eve = new Date(`${Number(today.slice(0, 4)) + 1}-12-31T00:00:00Z`);
    const saturday = addDays(eve, -(((eve.getUTCDay() - 6 + 7) % 7) || 7));
    return [isoDay(eve), ...(isoDay(saturday) > today ? [isoDay(saturday)] : [])];
  }
  const first = addDays(now, ((6 - now.getUTCDay() + 7) % 7) || 7);
  return [isoDay(first), isoDay(addDays(first, 7))];
}

export function ageSuggestions({ subtype }: SuggestionContext): readonly string[] {
  return subtype === "kids" ? ["3", "5", "7", "10"] : ["25", "30", "40", "50"];
}

const messages: Record<Key, Record<InvitationLocale, [string, string, string]>> = {
  wedding: {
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
  "birthday:kids": {
    uz: [
      "O‘yinlar, shirinliklar va quvonch kutmoqda. Albatta keling!",
      "Farzandimizning bayramiga sizni ham taklif qilamiz. Bolajonlar bilan keling!",
      "Kichkina bayramimiz sizsiz to‘liq bo‘lmaydi. Kutib qolamiz!",
    ],
    ru: [
      "Игры, сладости и много веселья. Обязательно приходите!",
      "Приглашаем вас на праздник нашего ребёнка. Приходите вместе с детьми!",
      "Без вас наш маленький праздник будет неполным. Ждём!",
    ],
    en: [
      "Games, treats and lots of fun. Please come!",
      "Join us to celebrate our little one, and bring the kids!",
      "Our little party would not be complete without you.",
    ],
  },
  "birthday:adult": {
    uz: [
      "Shu quvonchli kunni siz azizlar bilan nishonlashni istaymiz.",
      "Bayram dasturxonimizga lutfan tashrif buyuring. Sizni kutib qolamiz.",
      "Yaxshi suhbat, iliq tilaklar va shirin lahzalar uchun yig‘ilamiz.",
    ],
    ru: [
      "Хочу отметить этот день вместе с самыми дорогими людьми.",
      "Буду рад видеть вас за праздничным столом.",
      "Соберёмся ради тёплых слов, хорошей беседы и приятного вечера.",
    ],
    en: [
      "I would love to spend this day with the people who matter most.",
      "Please join me at the table to celebrate.",
      "Good company, warm wishes and a lovely evening. See you there!",
    ],
  },
  "newyear:family": {
    uz: [
      "Yangi yilni bir dasturxon atrofida, birga kutib olaylik.",
      "Eski yilni kuzatib, yangisini iliq davrada qarshilaymiz. Marhamat, keling!",
      "Archa, sovg‘alar va shirin suhbat — sizni bayramimizga kutamiz.",
    ],
    ru: [
      "Давайте встретим Новый год вместе, за одним столом.",
      "Проводим старый год и встретим новый в тёплом кругу. Приходите!",
      "Ёлка, подарки и душевные разговоры — ждём вас на празднике.",
    ],
    en: [
      "Let’s welcome the New Year together around one table.",
      "Join us to see off the old year and greet the new one.",
      "A tree, presents and good talk. We are waiting for you.",
    ],
  },
  "newyear:corporate": {
    uz: [
      "Hurmatli hamkasblar, yil yakunini birga nishonlashga taklif qilamiz.",
      "Samarali yil uchun rahmat! Sizni Yangi yil oqshomimizga kutamiz.",
      "Musiqa, o‘yinlar va sovg‘alar bilan yangi yilni birga qarshilaymiz.",
    ],
    ru: [
      "Уважаемые коллеги, приглашаем вместе отметить итоги года.",
      "Спасибо за этот год! Ждём вас на новогоднем вечере.",
      "Музыка, игры и подарки: встречаем Новый год всей командой.",
    ],
    en: [
      "Dear colleagues, join us to celebrate the year we had.",
      "Thank you for a great year! See you at our New Year party.",
      "Music, games and gifts: let’s welcome the New Year as a team.",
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
  wedding: { uz: "Aziz va Malika", ru: "Азиз и Малика", en: "Aziz & Malika" },
  "birthday:kids": { uz: "Amirjon", ru: "Амир", en: "Amir" },
  "birthday:adult": { uz: "Dilnoza", ru: "Дильноза", en: "Dilnoza" },
  "newyear:family": { uz: "Karimovlar oilasi", ru: "Семья Каримовых", en: "The Karimov family" },
  "newyear:corporate": { uz: "Astron jamoasi", ru: "Команда Astron", en: "The Astron team" },
  family: { uz: "Karimovlar oilasi", ru: "Семья Каримовых", en: "The Karimov family" },
  corporate: { uz: "Astron jamoasi", ru: "Команда Astron", en: "The Astron team" },
  graduation: { uz: "11-B sinfi", ru: "11 «Б» класс", en: "Class 11B" },
};

export const hostsExample = (context: SuggestionContext, locale: InvitationLocale) => hostsExamples[keyOf(context)][locale];

/** True when an age step makes sense and the typed value is wrong (empty is fine: the step is optional). */
export const isBadAge = (age: string) => age !== "" && parseAge(age) === null;
