/**
 * Reference list of languages for the student profile.
 *
 * `id` is the canonical English name. It is what gets stored in
 * `StudentProfile.languages[].language` and compared (case-insensitively)
 * with `Internship.eligibility.requiredLanguages`, so do not rename ids of
 * existing entries — add new ones instead.
 */
import type { CefrLevel, Locale } from "../types";

export interface LanguageDef {
  id: string;
  label: Record<Locale, string>;
}

export const LANGUAGES: LanguageDef[] = [
  { id: "Kazakh", label: { ru: "Казахский", kk: "Қазақ тілі", en: "Kazakh" } },
  { id: "Russian", label: { ru: "Русский", kk: "Орыс тілі", en: "Russian" } },
  { id: "English", label: { ru: "Английский", kk: "Ағылшын тілі", en: "English" } },
  { id: "Chinese", label: { ru: "Китайский", kk: "Қытай тілі", en: "Chinese" } },
  { id: "Turkish", label: { ru: "Турецкий", kk: "Түрік тілі", en: "Turkish" } },
  { id: "German", label: { ru: "Немецкий", kk: "Неміс тілі", en: "German" } },
  { id: "French", label: { ru: "Французский", kk: "Француз тілі", en: "French" } },
  { id: "Spanish", label: { ru: "Испанский", kk: "Испан тілі", en: "Spanish" } },
  { id: "Korean", label: { ru: "Корейский", kk: "Корей тілі", en: "Korean" } },
  { id: "Japanese", label: { ru: "Японский", kk: "Жапон тілі", en: "Japanese" } },
  { id: "Arabic", label: { ru: "Арабский", kk: "Араб тілі", en: "Arabic" } },
  { id: "Italian", label: { ru: "Итальянский", kk: "Итальян тілі", en: "Italian" } },
  { id: "Portuguese", label: { ru: "Португальский", kk: "Португал тілі", en: "Portuguese" } },
  { id: "Persian", label: { ru: "Персидский (фарси)", kk: "Парсы тілі", en: "Persian (Farsi)" } },
  { id: "Uzbek", label: { ru: "Узбекский", kk: "Өзбек тілі", en: "Uzbek" } },
  { id: "Kyrgyz", label: { ru: "Кыргызский", kk: "Қырғыз тілі", en: "Kyrgyz" } },
  { id: "Tajik", label: { ru: "Таджикский", kk: "Тәжік тілі", en: "Tajik" } },
  { id: "Turkmen", label: { ru: "Туркменский", kk: "Түрікмен тілі", en: "Turkmen" } },
  { id: "Azerbaijani", label: { ru: "Азербайджанский", kk: "Әзірбайжан тілі", en: "Azerbaijani" } },
  { id: "Tatar", label: { ru: "Татарский", kk: "Татар тілі", en: "Tatar" } },
  { id: "Uyghur", label: { ru: "Уйгурский", kk: "Ұйғыр тілі", en: "Uyghur" } },
  { id: "Ukrainian", label: { ru: "Украинский", kk: "Украин тілі", en: "Ukrainian" } },
  { id: "Belarusian", label: { ru: "Белорусский", kk: "Беларусь тілі", en: "Belarusian" } },
  { id: "Polish", label: { ru: "Польский", kk: "Поляк тілі", en: "Polish" } },
  { id: "Czech", label: { ru: "Чешский", kk: "Чех тілі", en: "Czech" } },
  { id: "Dutch", label: { ru: "Нидерландский", kk: "Нидерланд тілі", en: "Dutch" } },
  { id: "Swedish", label: { ru: "Шведский", kk: "Швед тілі", en: "Swedish" } },
  { id: "Norwegian", label: { ru: "Норвежский", kk: "Норвег тілі", en: "Norwegian" } },
  { id: "Danish", label: { ru: "Датский", kk: "Дат тілі", en: "Danish" } },
  { id: "Finnish", label: { ru: "Финский", kk: "Фин тілі", en: "Finnish" } },
  { id: "Greek", label: { ru: "Греческий", kk: "Грек тілі", en: "Greek" } },
  { id: "Hungarian", label: { ru: "Венгерский", kk: "Венгр тілі", en: "Hungarian" } },
  { id: "Romanian", label: { ru: "Румынский", kk: "Румын тілі", en: "Romanian" } },
  { id: "Bulgarian", label: { ru: "Болгарский", kk: "Болгар тілі", en: "Bulgarian" } },
  { id: "Serbian", label: { ru: "Сербский", kk: "Серб тілі", en: "Serbian" } },
  { id: "Georgian", label: { ru: "Грузинский", kk: "Грузин тілі", en: "Georgian" } },
  { id: "Armenian", label: { ru: "Армянский", kk: "Армян тілі", en: "Armenian" } },
  { id: "Hebrew", label: { ru: "Иврит", kk: "Иврит", en: "Hebrew" } },
  { id: "Hindi", label: { ru: "Хинди", kk: "Хинди тілі", en: "Hindi" } },
  { id: "Urdu", label: { ru: "Урду", kk: "Урду тілі", en: "Urdu" } },
  { id: "Mongolian", label: { ru: "Монгольский", kk: "Моңғол тілі", en: "Mongolian" } },
  { id: "Vietnamese", label: { ru: "Вьетнамский", kk: "Вьетнам тілі", en: "Vietnamese" } },
  { id: "Thai", label: { ru: "Тайский", kk: "Тай тілі", en: "Thai" } },
  { id: "Indonesian", label: { ru: "Индонезийский", kk: "Индонезия тілі", en: "Indonesian" } },
  { id: "Malay", label: { ru: "Малайский", kk: "Малай тілі", en: "Malay" } },
  { id: "Latin", label: { ru: "Латынь", kk: "Латын тілі", en: "Latin" } },
];

export function findLanguage(raw: string | null | undefined): LanguageDef | undefined {
  if (!raw) return undefined;
  const v = raw.trim().toLowerCase();
  return LANGUAGES.find((l) => l.id.toLowerCase() === v || Object.values(l.label).some((x) => x.toLowerCase() === v));
}

export function languageLabel(raw: string, locale: Locale): string {
  return findLanguage(raw)?.label[locale] ?? raw;
}

/* ---------------- Proficiency ---------------- */

/**
 * The UI offers four plain-language proficiency levels. Each is stored as a
 * CEFR level so the matching engine (which compares CEFR) keeps working and
 * existing profiles with precise CEFR values are still understood.
 */
export type Proficiency = "beginner" | "intermediate" | "advanced" | "fluent";

export const PROFICIENCY_LEVELS: Proficiency[] = ["beginner", "intermediate", "advanced", "fluent"];

/** CEFR level written when the user picks a proficiency. */
export const PROFICIENCY_TO_CEFR: Record<Proficiency, CefrLevel> = {
  beginner: "A2",
  intermediate: "B2",
  advanced: "C1",
  fluent: "C2",
};

export function proficiencyOf(level: CefrLevel): Proficiency {
  switch (level) {
    case "A1":
    case "A2":
      return "beginner";
    case "B1":
    case "B2":
      return "intermediate";
    case "C1":
      return "advanced";
    default:
      return "fluent";
  }
}
