/**
 * Deterministic resume analysis + PII redaction.
 * Only reports what is literally present; never invents experience,
 * education or certificates.
 */
import { CATEGORIES } from "../reference";
import { detectSkills, getSkill, type SkillGroup } from "../skills/taxonomy";
import type { Locale, ResumeAnalysis } from "../types";

const SECTION_RE: Record<string, RegExp> = {
  education: /^(?:образование|education|білім|учеба|учёба)(?![\p{L}])/iu,
  experience: /^(?:опыт работы|опыт|experience|work experience|employment|жұмыс тәжірибесі|тәжірибе|стажировки|internships)(?![\p{L}])/iu,
  projects: /^(?:проекты|projects|жобалар|pet[- ]projects|портфолио|portfolio)(?![\p{L}])/iu,
  skills: /^(?:навыки|ключевые навыки|skills|technical skills|дағдылар|технологии|stack|стек)(?![\p{L}])/iu,
  languages: /^(?:языки|languages|тілдер|знание языков)(?![\p{L}])/iu,
  certificates: /^(?:сертификаты|certificates|certifications|курсы|courses|сертификаттар)(?![\p{L}])/iu,
  achievements: /^(?:достижения|achievements|награды|awards|жетістіктер)(?![\p{L}])/iu,
  contacts: /^(?:контакты|contacts|contact|байланыс)(?![\p{L}])/iu,
  about: /^(?:о себе|about me|summary|profile|өзім туралы)(?![\p{L}])/iu,
};

export function splitSections(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  let current = "header";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s•\-–—*·▪●]+/, "").trim();
    if (!line) continue;
    const plain = line.replace(/[:：]$/, "");
    const hit = Object.entries(SECTION_RE).find(([, re]) => re.test(plain) && plain.length < 40);
    if (hit) {
      current = hit[0];
      out[current] ??= [];
      continue;
    }
    (out[current] ??= []).push(line);
  }
  return out;
}

const GROUP_TO_CATEGORY: Partial<Record<SkillGroup, string>> = {
  frontend: "frontend",
  backend: "backend",
  data: "data",
  ml: "ml",
  devops: "devops",
  mobile: "mobile",
  qa: "qa",
  security: "security",
  design: "design",
  marketing: "marketing",
  business: "business_analysis",
};

export function relevantCategoriesForSkills(skills: string[]): string[] {
  const counts = new Map<string, number>();
  for (const s of skills) {
    const def = getSkill(s);
    let cat = def ? GROUP_TO_CATEGORY[def.group] : undefined;
    if (def?.group === "language") cat = ["JavaScript", "TypeScript"].includes(def.name) ? "frontend" : "backend";
    if (cat) counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c).filter((c) => CATEGORIES.some((x) => x.id === c));
}

const M = {
  ru: {
    skills: (n: number) => `Обнаружено технических навыков: ${n}`,
    hasProjects: (n: number) => `Есть раздел с проектами (${n})`,
    hasExperience: "Указан практический опыт",
    hasPortfolio: "Есть ссылка на GitHub или портфолио",
    hasLanguages: "Указаны языки",
    hasCerts: "Указаны курсы или сертификаты",
    noEducation: "Не найден раздел «Образование»",
    noProjects: "Нет раздела с проектами",
    noExperience: "Не указан опыт (для студента это нормально — его заменят проекты)",
    noPortfolio: "Нет ссылки на GitHub или портфолио",
    noLanguages: "Не указаны языки и уровень владения",
    noSkills: "Нет отдельного раздела с навыками",
    short: "Резюме очень короткое",
    sProjects: "Добавьте 2–3 учебных или pet-проекта: задача, стек, ваш вклад, результат",
    sPortfolio: "Добавьте ссылку на GitHub с README в проектах",
    sNumbers: "Добавьте измеримые результаты (цифры, сроки, объём данных)",
    sSkills: "Вынесите навыки в отдельный раздел, сгруппировав по категориям",
    sLanguages: "Укажите языки с уровнем (например, English — B2)",
    sEducation: "Укажите университет, специальность, курс и год выпуска",
    sTailor: "Адаптируйте резюме под конкретную стажировку: поднимите релевантные навыки выше",
  },
  kk: {
    skills: (n: number) => `Табылған техникалық дағдылар: ${n}`,
    hasProjects: (n: number) => `Жобалар бөлімі бар (${n})`,
    hasExperience: "Практикалық тәжірибе көрсетілген",
    hasPortfolio: "GitHub немесе портфолио сілтемесі бар",
    hasLanguages: "Тілдер көрсетілген",
    hasCerts: "Курстар немесе сертификаттар көрсетілген",
    noEducation: "«Білім» бөлімі табылмады",
    noProjects: "Жобалар бөлімі жоқ",
    noExperience: "Тәжірибе көрсетілмеген (студент үшін бұл қалыпты — оны жобалар алмастырады)",
    noPortfolio: "GitHub немесе портфолио сілтемесі жоқ",
    noLanguages: "Тілдер мен деңгей көрсетілмеген",
    noSkills: "Дағдылардың жеке бөлімі жоқ",
    short: "Түйіндеме өте қысқа",
    sProjects: "2–3 оқу немесе pet-жобасын қосыңыз: міндет, стек, үлесіңіз, нәтиже",
    sPortfolio: "README бар жобалары бар GitHub сілтемесін қосыңыз",
    sNumbers: "Өлшенетін нәтижелерді қосыңыз (сандар, мерзімдер, деректер көлемі)",
    sSkills: "Дағдыларды санаттар бойынша топтап, жеке бөлімге шығарыңыз",
    sLanguages: "Тілдерді деңгейімен көрсетіңіз (мысалы, English — B2)",
    sEducation: "Университетті, мамандықты, курсты және бітіру жылын көрсетіңіз",
    sTailor: "Түйіндемені нақты тағылымдамаға бейімдеңіз: сәйкес дағдыларды жоғары қойыңыз",
  },
  en: {
    skills: (n: number) => `Technical skills detected: ${n}`,
    hasProjects: (n: number) => `Has a projects section (${n})`,
    hasExperience: "Practical experience is listed",
    hasPortfolio: "Includes a GitHub or portfolio link",
    hasLanguages: "Languages are listed",
    hasCerts: "Courses or certificates are listed",
    noEducation: "No “Education” section found",
    noProjects: "No projects section",
    noExperience: "No experience listed (normal for students — projects can replace it)",
    noPortfolio: "No GitHub or portfolio link",
    noLanguages: "Languages and proficiency levels are not listed",
    noSkills: "No dedicated skills section",
    short: "The resume is very short",
    sProjects: "Add 2–3 study or pet projects: problem, stack, your contribution, result",
    sPortfolio: "Add a GitHub link with READMEs in your projects",
    sNumbers: "Add measurable results (numbers, timelines, data volume)",
    sSkills: "Move skills into a dedicated, grouped section",
    sLanguages: "List languages with levels (e.g. English — B2)",
    sEducation: "State your university, major, year of study and graduation year",
    sTailor: "Tailor the resume to a specific internship: put relevant skills first",
  },
} as const;

export function analyzeResumeText(text: string, locale: Locale, opts: { id: string; fileName: string | null; now?: string }): ResumeAnalysis {
  const m = M[locale];
  const sections = splitSections(text);
  const skills = detectSkills(text);
  const education = (sections.education ?? []).slice(0, 6);
  const experience = (sections.experience ?? []).slice(0, 10);
  const projects = (sections.projects ?? []).slice(0, 10);
  const hasPortfolio = /github\.com|gitlab\.com|behance\.net|dribbble\.com|portfolio|портфолио/i.test(text);
  const hasLanguages = !!sections.languages?.length || /english|английск|ағылшын|\b(?:A1|A2|B1|B2|C1|C2|IELTS|TOEFL)\b/.test(text);
  const hasCerts = !!sections.certificates?.length;

  const strengths: string[] = [];
  const missing: string[] = [];
  const suggestions: string[] = [];
  if (skills.length) strengths.push(m.skills(skills.length));
  if (projects.length) strengths.push(m.hasProjects(projects.length));
  if (experience.length) strengths.push(m.hasExperience);
  if (hasPortfolio) strengths.push(m.hasPortfolio);
  if (hasLanguages) strengths.push(m.hasLanguages);
  if (hasCerts) strengths.push(m.hasCerts);

  if (!education.length) {
    missing.push(m.noEducation);
    suggestions.push(m.sEducation);
  }
  if (!projects.length) {
    missing.push(m.noProjects);
    suggestions.push(m.sProjects);
  }
  if (!experience.length) missing.push(m.noExperience);
  if (!hasPortfolio) {
    missing.push(m.noPortfolio);
    suggestions.push(m.sPortfolio);
  }
  if (!hasLanguages) {
    missing.push(m.noLanguages);
    suggestions.push(m.sLanguages);
  }
  if (!sections.skills?.length) {
    missing.push(m.noSkills);
    suggestions.push(m.sSkills);
  }
  const body = [...experience, ...projects].join(" ");
  if (body && !/\d/.test(body)) suggestions.push(m.sNumbers);
  if (text.replace(/\s+/g, " ").length < 600) missing.push(m.short);
  suggestions.push(m.sTailor);

  return {
    id: opts.id,
    fileName: opts.fileName,
    detectedSkills: skills,
    education,
    experience,
    projects,
    strengths,
    missingInformation: missing,
    suggestions,
    relevantCategories: relevantCategoriesForSkills(skills),
    engine: "deterministic",
    createdAt: opts.now ?? new Date().toISOString(),
  };
}

/**
 * Remove direct identifiers before any text is sent to an AI provider.
 * Names in the header line are dropped as well.
 */
export function redactPII(text: string): string {
  const lines = text.split(/\r?\n/);
  // drop the first non-empty line (usually the candidate's full name)
  const firstIdx = lines.findIndex((l) => l.trim());
  if (firstIdx >= 0 && lines[firstIdx].trim().split(/\s+/).length <= 4) lines[firstIdx] = "[name]";
  return lines
    .filter((l) => !/(?:дата рождения|date of birth|туған күні|адрес|address|мекенжай|ИИН|IIN|ЖСН)\s*[:：]/i.test(l))
    .join("\n")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/(?:\+?7|8)[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/g, "[phone]")
    .replace(/\b\d{12}\b/g, "[id]")
    .replace(/https?:\/\/(?:www\.)?(?!github\.com|gitlab\.com|behance\.net)[^\s]+/gi, "[link]")
    .replace(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|t\.me|instagram\.com|facebook\.com|vk\.com)\/[^\s]+/gi, "[link]");
}
