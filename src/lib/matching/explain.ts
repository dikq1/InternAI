/**
 * Template-based, grounded explanation of a match result.
 * Used directly when Gemini is unavailable and as the factual basis
 * Gemini must rephrase (it may not change numbers or skills).
 */
import type { Internship, Locale, MatchResult } from "../types";
import { canonicalSkill, detectSkills } from "../skills/taxonomy";

const T = {
  ru: {
    score: (s: number) => `Совместимость: ${s}%.`,
    matched: (l: string) => `Ваши подходящие навыки: ${l}.`,
    noneMatched: "Пока ни один из обязательных навыков не совпадает.",
    missing: (l: string) => `Недостающие навыки: ${l}.`,
    allRequired: "У вас есть все обязательные навыки.",
    adviceOne: (s: string) => `Вы подходите по большинству требований, но рекомендуем изучить основы ${s}.`,
    adviceMany: (l: string) => `Чтобы повысить совместимость, начните с: ${l}.`,
    unspecified: "Работодатель не указал конкретные навыки — ориентируйтесь на описание.",
    ineligible: "Внимание: есть формальное требование, которому вы пока не соответствуете.",
    unknown: "Уточните данные профиля, чтобы проверить формальные требования.",
    disclaimer: "Это оценка совместимости, а не вероятность трудоустройства.",
  },
  kk: {
    score: (s: number) => `Сәйкестік: ${s}%.`,
    matched: (l: string) => `Сәйкес келетін дағдыларыңыз: ${l}.`,
    noneMatched: "Әзірге міндетті дағдылардың ешқайсысы сәйкес келмейді.",
    missing: (l: string) => `Жетіспейтін дағдылар: ${l}.`,
    allRequired: "Сізде барлық міндетті дағдылар бар.",
    adviceOne: (s: string) => `Сіз талаптардың көбіне сәйкес келесіз, бірақ ${s} негіздерін үйренуді ұсынамыз.`,
    adviceMany: (l: string) => `Сәйкестікті арттыру үшін мынадан бастаңыз: ${l}.`,
    unspecified: "Жұмыс беруші нақты дағдыларды көрсетпеген — сипаттамаға назар аударыңыз.",
    ineligible: "Назар аударыңыз: сіз әлі сәйкес келмейтін ресми талап бар.",
    unknown: "Ресми талаптарды тексеру үшін профиль деректерін толықтырыңыз.",
    disclaimer: "Бұл сәйкестік бағасы, жұмысқа орналасу ықтималдығы емес.",
  },
  en: {
    score: (s: number) => `Compatibility: ${s}%.`,
    matched: (l: string) => `Your matching skills: ${l}.`,
    noneMatched: "None of the required skills match yet.",
    missing: (l: string) => `Missing skills: ${l}.`,
    allRequired: "You have all the required skills.",
    adviceOne: (s: string) => `You meet most requirements, but we recommend learning ${s} fundamentals.`,
    adviceMany: (l: string) => `To improve your match, start with: ${l}.`,
    unspecified: "The employer did not list specific skills — rely on the description.",
    ineligible: "Note: there is a formal requirement you do not meet yet.",
    unknown: "Complete your profile so formal requirements can be checked.",
    disclaimer: "This is a compatibility estimate, not a probability of being hired.",
  },
} as const;

export function buildExplanation(match: MatchResult, _internship: Internship | null, locale: Locale): string {
  const t = T[locale];
  const parts: string[] = [t.score(match.score)];
  const matched = [...match.matchedSkills, ...match.matchedPreferred];
  if (match.requiredCoverage.total === 0 && match.missingPreferred.length === 0 && matched.length === 0) {
    parts.push(t.unspecified);
  } else {
    parts.push(matched.length ? t.matched(matched.join(", ")) : t.noneMatched);
    if (match.missingRequired.length === 0) parts.push(t.allRequired);
    else parts.push(t.missing(match.missingRequired.join(", ")));
    if (match.missingRequired.length === 1) parts.push(t.adviceOne(match.missingRequired[0]));
    else if (match.missingRequired.length > 1) parts.push(t.adviceMany(match.missingRequired.slice(0, 3).join(", ")));
  }
  if (match.eligibility.status === "ineligible") parts.push(t.ineligible);
  else if (match.eligibility.status === "unknown") parts.push(t.unknown);
  return parts.join(" ");
}

/**
 * Verify that a generated explanation is grounded: any percentage it
 * mentions must equal the computed score, and it must not promise hiring.
 */
export function isGroundedExplanation(text: string, match: MatchResult): boolean {
  if (!text || text.length > 1200) return false;
  const percents = [...text.matchAll(/([+-]?\d+(?:[.,]\d+)?)\s*%/g)].map((m) => Number(m[1].replace(",", ".")));
  if (percents.some((p) => p !== match.score)) return false;
  if (/гарантир|guarantee|кепілд/i.test(text)) return false;
  if (/https?:\/\//i.test(text)) return false;
  const known = new Set([...match.matchedSkills, ...match.matchedPreferred, ...match.missingRequired, ...match.missingPreferred,
    ...match.partialMatches.flatMap((p) => [p.skill, p.via])].map((s) => canonicalSkill(s).toLowerCase()));
  if (detectSkills(text, { includeSoft: true }).some((s) => !known.has(s.toLowerCase()))) return false;
  return true;
}
