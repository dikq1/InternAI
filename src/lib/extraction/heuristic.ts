/**
 * Deterministic extractor for internship announcements (RU / KK / EN).
 * Used when Gemini is not configured or fails, and as a cross-check.
 *
 * Principle: only output what is literally present in the text.
 * Anything inferred (category, deadline year, single unlabeled URL) is
 * listed in `uncertain_fields` so the admin reviews it.
 */
import { canonicalCity, findCityInText, guessCategory } from "../reference";
import { detectSkills } from "../skills/taxonomy";
import { extractedInternshipSchema } from "../schemas";
import type { ExtractedInternship, PaidStatus, WorkFormat } from "../types";
import { findEmails, findUrls, isTelegramUrl, toIsoDate } from "./text-utils";

export interface ExtractContext {
  sourceUrl?: string | null;
  publishedAt?: string | null;
  /** Reference date for year inference (tests inject it). */
  now?: Date;
}

const HEADER_RE = {
  requirements: /^(?:требования|что мы ждем|что мы ждём|мы ждем|мы ждём|ожидаем|от тебя|от вас|requirements|what we expect|талаптар|біз күтеміз)(?![\p{L}])/iu,
  responsibilities: /^(?:обязанности|задачи|чем предстоит заниматься|что нужно делать|что делать|responsibilities|what you will do|tasks|міндеттер|тапсырмалар)(?![\p{L}])/iu,
  preferred: /^(?:будет плюсом|плюсом будет|будет преимуществом|преимуществом будет|желательно|nice to have|preferred|bonus|is a plus|артықшылық)(?![\p{L}])/iu,
  conditions: /^(?:условия|мы предлагаем|что мы предлагаем|предлагаем|we offer|conditions|шарттар|біз ұсынамыз)(?![\p{L}])/iu,
  apply: /^(?:откликнуться|как откликнуться|подать заявку|заявки|регистрация|apply|how to apply|контакты|өтінім)(?![\p{L}])/iu,
};

const PREFERRED_INLINE = /(будет плюсом|плюсом будет|будет преимуществом|желательно|nice to have|is a plus|артықшылық)/i;
const APPLY_INLINE = /(отклик|подать|подача|заявк|анкет|apply|регистрац|форм[ау]|ссылк|резюме отправ|өтінім|тіркел)/i;

type Section = keyof typeof HEADER_RE | "intro" | "other";

interface Line {
  text: string;
  section: Section;
  isHeader: boolean;
}

function stripBullet(s: string): string {
  return s.replace(/^[\s•\-–—*·▪️●○✅✔️☑️👉🔹🔸➖➡️→>\d.)]+/u, "").trim();
}

function classify(text: string): Line[] {
  const raw = text.split(/\r?\n/).map((l) => l.trim());
  const out: Line[] = [];
  let section: Section = "intro";
  let itemsInSection = 0;
  for (const l of raw) {
    if (!l) {
      // a blank line after some list items closes the current section
      if (section !== "intro" && itemsInSection > 0) section = "other";
      continue;
    }
    itemsInSection++;
    const plain = stripBullet(l).replace(/[\p{Extended_Pictographic}️]/gu, "").trim();
    let matched: Section | null = null;
    for (const [k, re] of Object.entries(HEADER_RE) as [keyof typeof HEADER_RE, RegExp][]) {
      if (re.test(plain)) {
        matched = k;
        break;
      }
    }
    if (matched) {
      section = matched;
      // "Требования: Python, SQL, Git." — header with inline content
      const inline = plain.replace(/^[^:—]+[:—]\s*/, "");
      const hasInline = /[:—]/.test(plain) && inline.length > 0 && inline !== plain;
      out.push({ text: hasInline ? inline : plain, section, isHeader: !hasInline });
      itemsInSection = hasInline ? 1 : 0;
      continue;
    }
    // a generic "Something:" line with nothing after the colon also ends a section
    if (/^[\p{L} ]{3,40}:$/u.test(plain)) {
      section = "other";
      itemsInSection = 0;
      out.push({ text: plain, section, isHeader: true });
      continue;
    }
    // "Город: Астана" style key/value lines are metadata, not list items
    if (/^[\p{L} ]{2,25}\s*:\s*\S/u.test(plain) && !/^https?/i.test(plain)) {
      section = section === "intro" ? "intro" : "other";
      out.push({ text: l, section: "other", isHeader: false });
      continue;
    }
    out.push({ text: l, section, isHeader: false });
  }
  return out;
}

function firstMatch(text: string, res: RegExp[], valid: (v: string) => boolean = () => true): string | null {
  for (const re of res) {
    const m = re.exec(text);
    if (m?.[1]) {
      const v = m[1].replace(/\s+/g, " ").trim().replace(/[.,;:!]+$/, "");
      if (v.length >= 2 && valid(v)) return v;
    }
  }
  return null;
}

const STOPWORD_START = /^(?:для|в|на|по|с|от|и|у|к|студент|for|in|at|the|with|and)(?:\s|$)/i;

function extractCompany(text: string): string | null {
  return firstMatch(text, [
    /^(?:компания-партн[её]р|компания|company|работодатель|employer)\s*[:—-]\s*[«"“]?([^\n«»"”]{2,80})/im,
    /(?:компания|компании|company|компаниясы)\s+[«"“]?([^\n«»"”,.!]{2,60}?)[»"”]?\s+(?:приглашает|ищет|открывает|объявляет|набирает|запускает|проводит|invites|is hiring|is looking|шақырады)/i,
    /(?:^|\n)[«"“]?([A-ZА-ЯЁ][\w&.\- ]{1,40}?)[»"”]?\s+(?:приглашает|ищет|открывает набор|объявляет набор|invites|is hiring|шақырады)/u,
    /(?:в компанию|в компании|в команду|at)\s+[«"“]([^»"”\n]{2,60})[»"”]/i,
    /[«"“]([^»"”\n]{2,50})[»"”]\s+(?:приглашает|ищет|открывает)/i,
  ]);
}

function extractPosition(text: string): string | null {
  const p = firstMatch(text, [
    /^(?:позиция|вакансия|должность|направление|position|role|vacancy|лауазым)\s*[:—-]\s*([^\n]{2,80})/im,
    /стажировк[уаие]\s+(?:на позицию|на должность|по направлению|в направлении|в отдел)?\s*[«"“]?([A-Za-zА-ЯЁа-яё][^\n.,!«»"”()]{1,60}?)[»"”]?(?=[.,!\n(]|$|\s+(?:в|для|на|в г\.))/i,
    /(?:internship|intern)\s+(?:as\s+)?(?:a\s+|an\s+)?([A-Z][\w /+#.-]{2,50}?)(?=[.,!\n(]|$)/,
    /([A-Za-z][\w /+#.-]{2,40}\s(?:Intern|Trainee|стажер|стажёр))/i,
    /((?:стажер|стажёр|intern|trainee)[- ][^\n.,!]{2,40})/i,
  ], (v) => !STOPWORD_START.test(v));
  if (!p) return null;
  return p.replace(/\s+(?:в|для|на)$/i, "").trim();
}

function extractCity(text: string): string | null {
  const labeled = firstMatch(text, [/^(?:город|city|локация|location|место|қала)\s*[:—-]\s*([^\n,.]{2,40})/im]);
  if (labeled) {
    const canon = canonicalCity(labeled);
    if (canon && !/удал|remote|онлайн|online/i.test(canon)) return canon;
  }
  return findCityInText(text);
}

function extractFormat(text: string): WorkFormat | null {
  const t = text.toLowerCase();
  if (/гибрид|hybrid|аралас/.test(t)) return "hybrid";
  const remote = /удал[её]нн|удаленк|удалённ|дистанционн|remote|онлайн-формат|online format|из дома|қашықтан/.test(t);
  const onsite = /офис|office|on-?site|очно|оффлайн|offline|в офисе|кеңсе/.test(t);
  if (remote && onsite) return "hybrid";
  if (remote) return "remote";
  if (onsite) return "onsite";
  return null;
}

function extractPaid(text: string): { status: PaidStatus; salary: string | null; negotiable: boolean } {
  const t = text.toLowerCase();
  if (/неоплачива|без оплаты|бесплатн(?:ая|ой|о) стажир|unpaid|ақысыз/.test(t)) return { status: "unpaid", salary: null, negotiable: false };
  const amount =
    /((?:от|до|from|up to)?\s*\d[\d\s]{2,}(?:[.,]\d+)?\s?(?:₸|тг\.?|тенге|kzt|теңге|\$|usd)(?:\s*(?:\/|в)\s*(?:мес(?:яц)?|month))?)/i.exec(text) ??
    /(?:зарплата|зп|оплата|стипендия|salary|stipend)\s*[:—-]?\s*((?:от\s*)?\d[\d\s]{2,}[^\n]{0,20})/i.exec(text);
  if (amount) return { status: "paid", salary: amount[1].replace(/\s+/g, " ").trim(), negotiable: false };
  const negotiable = /обсужда|по договор[её]нност|по результатам собеседования|negotiable|to be discussed|келісім/.test(t);
  if (negotiable) return { status: "unknown", salary: null, negotiable: true };
  if (/оплачиваем|оплачиваемая|с оплатой|стипенди|paid internship|we pay|ақылы/.test(t)) return { status: "paid", salary: null, negotiable: false };
  return { status: "unknown", salary: null, negotiable: false };
}

const MONTHS: Record<string, number> = {
  январ: 1, феврал: 2, март: 3, апрел: 4, мая: 5, май: 5, июн: 6, июл: 7, август: 8, сентябр: 9, октябр: 10, ноябр: 11, декабр: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  қаңтар: 1, ақпан: 2, наурыз: 3, сәуір: 4, мамыр: 5, маусым: 6, шілде: 7, тамыз: 8, қыркүйек: 9, қазан: 10, қараша: 11, желтоқсан: 12,
};

function monthFromWord(w: string): number | null {
  const lw = w.toLowerCase();
  // longest stem first so "ма" (мая) doesn't shadow "март"
  const keys = Object.keys(MONTHS).sort((a, b) => b.length - a.length);
  for (const k of keys) if (lw.startsWith(k) || (lw.length >= 3 && k.startsWith(lw))) return MONTHS[k];
  return null;
}

function extractDeadline(text: string, ctx: ExtractContext): { date: string | null; inferredYear: boolean } {
  const kw = "(?:до|дедлайн|deadline|срок подачи(?: заявок)?|при[её]м заявок до|заявки принимаются до|регистрация до|until|by|apply by|due)";
  const iso = new RegExp(`${kw}\\s*[:—-]?\\s*(\\d{4})-(\\d{2})-(\\d{2})(?!\\d)`, "i").exec(text);
  const numeric = new RegExp(`${kw}\\s*[:—-]?\\s*(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?`, "i").exec(text);
  const worded = new RegExp(`${kw}\\s*[:—-]?\\s*(\\d{1,2})\\s+([\\p{L}]{3,12})(?:\\s+(\\d{4}))?`, "iu").exec(text);
  const kazakh = /(\d{1,2})\s+([\p{L}]{4,12})\s+(?:(\d{4})\s+)?(?:\p{L}*\s+)?дейін/iu.exec(text);
  const english = /(?:deadline|apply by|until|by)\s*[:—-]?\s*([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{4}))?/i.exec(text);

  let day: number | null = null;
  let month: number | null = null;
  let year: number | null = null;
  if (iso) {
    year = +iso[1];
    month = +iso[2];
    day = +iso[3];
  } else if (numeric) {
    day = +numeric[1];
    month = +numeric[2];
    year = numeric[3] ? +numeric[3] : null;
  } else if (worded && monthFromWord(worded[2])) {
    day = +worded[1];
    month = monthFromWord(worded[2]);
    year = worded[3] ? +worded[3] : null;
  } else if (kazakh && monthFromWord(kazakh[2])) {
    day = +kazakh[1];
    month = monthFromWord(kazakh[2]);
    year = kazakh[3] ? +kazakh[3] : null;
  } else if (english && monthFromWord(english[1])) {
    day = +english[2];
    month = monthFromWord(english[1]);
    year = english[3] ? +english[3] : null;
  }
  if (!day || !month || month > 12 || day > 31) return { date: null, inferredYear: false };
  if (year !== null && year < 100) year += 2000;

  let inferredYear = false;
  if (year === null) {
    inferredYear = true;
    const ref = ctx.publishedAt ? new Date(`${ctx.publishedAt}T00:00:00`) : (ctx.now ?? new Date());
    year = ref.getFullYear();
    const candidate = new Date(year, month - 1, day);
    if (candidate < new Date(ref.getFullYear(), ref.getMonth(), ref.getDate())) year += 1;
  }
  const d = new Date(year, month - 1, day);
  if (d.getMonth() !== month - 1) return { date: null, inferredYear: false };
  return { date: toIsoDate(d), inferredYear };
}

function extractApplication(text: string, lines: Line[], sourceUrl: string | null | undefined): { url: string | null; uncertain: boolean } {
  const urls = findUrls(text).filter((u) => !isTelegramUrl(u) || /forms|bot/i.test(u));
  const src = sourceUrl?.toLowerCase();
  const candidates = urls.filter((u) => u.toLowerCase() !== src);
  // URL on/after a line that talks about applying
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (APPLY_INLINE.test(l.text) || l.section === "apply") {
      const here = findUrls(l.text).find((u) => candidates.includes(u));
      if (here) return { url: here, uncertain: false };
      const next = lines[i + 1] ? findUrls(lines[i + 1].text).find((u) => candidates.includes(u)) : undefined;
      if (next) return { url: next, uncertain: false };
      const email = findEmails(l.text)[0] ?? (lines[i + 1] ? findEmails(lines[i + 1].text)[0] : undefined);
      if (email) return { url: `mailto:${email}`, uncertain: false };
    }
  }
  const forms = candidates.find((u) => /forms\.gle|docs\.google\.com\/forms|typeform|hh\.kz|career|jobs|apply/i.test(u));
  if (forms) return { url: forms, uncertain: true };
  if (candidates.length === 1) return { url: candidates[0], uncertain: true };
  return { url: null, uncertain: false };
}

function extractDescription(lines: Line[], position: string | null): string | null {
  const intro = lines
    .filter((l) => l.section === "intro" && !l.isHeader)
    .map((l) => l.text)
    .filter((t) => !/^(?:город|city|формат|format|оплата|зарплата|дедлайн|deadline|позиция|position)\s*[:—-]/i.test(stripBullet(t)))
    .filter((t) => findUrls(t).length === 0);
  const text = intro.join(" ").replace(/\s+/g, " ").trim();
  if (text) return text.slice(0, 600);
  return position ? null : null;
}

export function extractHeuristic(text: string, ctx: ExtractContext = {}): ExtractedInternship {
  const lines = classify(text);
  const uncertain: string[] = [];

  const company = extractCompany(text);
  const position = extractPosition(text);
  const city = extractCity(text);
  const work_format = extractFormat(text);
  const paid = extractPaid(text);
  if (paid.negotiable) uncertain.push("paid_status");
  const deadline = extractDeadline(text, ctx);
  if (deadline.inferredYear) uncertain.push("deadline");
  const app = extractApplication(text, lines, ctx.sourceUrl);
  if (app.uncertain) uncertain.push("application_url");

  const preferredText = lines
    .filter((l) => l.section === "preferred" || PREFERRED_INLINE.test(l.text))
    .map((l) => l.text)
    .join("\n");
  const preferred = detectSkills(preferredText, { includeSoft: true }).slice(0, 30);
  // Training offers and responsibilities describe the role, not entry requirements.
  const requiredText = lines.filter((l) =>
    !l.isHeader && ["intro", "requirements", "other"].includes(l.section) && !PREFERRED_INLINE.test(l.text),
  ).map((l) => l.text).join("\n");
  const all = detectSkills(requiredText, { includeSoft: true });
  const required = all.filter((s) => !preferred.includes(s)).slice(0, 30);

  const listOf = (section: Section) =>
    lines
      .filter((l) => l.section === section && !l.isHeader)
      .map((l) => stripBullet(l.text))
      .filter((t) => t.length > 1 && findUrls(t).length === 0)
      .map((t) => t.slice(0, 400))
      .slice(0, 15);
  const requirements = listOf("requirements");
  const responsibilities = listOf("responsibilities");

  const description = extractDescription(lines, position);
  const category = guessCategory(`${position ?? ""} ${description ?? ""} ${required.join(" ")}`);
  if (category) uncertain.push("category");

  const found = {
    company: company ? 0.2 : 0,
    position: position ? 0.25 : 0,
    city: city || work_format === "remote" ? 0.1 : 0,
    format: work_format ? 0.1 : 0,
    skills: required.length ? 0.15 : 0,
    url: app.url ? 0.1 : 0,
    paid: paid.status !== "unknown" ? 0.05 : 0,
    deadline: deadline.date ? 0.05 : 0,
  };
  // heuristic extraction is never fully certain
  const confidence = Math.round(Math.min(0.9, Object.values(found).reduce((a, b) => a + b, 0)) * 100) / 100;

  const result: ExtractedInternship = {
    company_name: company,
    position,
    description,
    city,
    work_format,
    paid_status: paid.status,
    salary: paid.salary && paid.salary.length <= 120 ? paid.salary : null,
    category,
    required_skills: required,
    preferred_skills: preferred,
    responsibilities,
    requirements,
    deadline: deadline.date,
    application_url: extractedInternshipSchema.shape.application_url.safeParse(app.url).success ? app.url : null,
    source_url: ctx.sourceUrl || null,
    source_type: "telegram",
    confidence,
    missing_information: [],
    uncertain_fields: uncertain,
  };
  result.missing_information = computeMissing(result);
  return result;
}

export function computeMissing(r: ExtractedInternship): string[] {
  const missing: string[] = [];
  if (!r.company_name) missing.push("company_name");
  if (!r.position) missing.push("position");
  if (!r.city && r.work_format !== "remote") missing.push("city");
  if (!r.work_format) missing.push("work_format");
  if (r.paid_status === "unknown") missing.push("paid_status");
  if (r.paid_status === "paid" && !r.salary) missing.push("salary");
  if (!r.required_skills.length) missing.push("required_skills");
  if (!r.deadline) missing.push("deadline");
  if (!r.application_url) missing.push("application_url");
  return missing;
}
