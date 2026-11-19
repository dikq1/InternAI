/**
 * Grounding checks for AI extraction output.
 * Gemini may hallucinate; every value it returns is verified against the
 * original text. Unverifiable values are removed and flagged for review.
 */
import { canonicalCity, findCityInText } from "../reference";
import { canonicalSkill, normalizeSkills, skillAppearsIn } from "../skills/taxonomy";
import type { ExtractedInternship } from "../types";
import { computeMissing } from "./heuristic";
import { findEmails, findUrls } from "./text-utils";

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");

function appears(value: string, text: string): boolean {
  return norm(text).includes(norm(value).trim());
}

/** Share of significant words of `value` present in `text`. */
function wordCoverage(value: string, text: string): number {
  const words = norm(value).split(/[^\p{L}\p{N}+#]+/u).filter((w) => w.length > 2);
  if (!words.length) return 0;
  const t = norm(text);
  return words.filter((w) => t.includes(w)).length / words.length;
}

export function groundExtraction(ai: ExtractedInternship, text: string): ExtractedInternship {
  const r: ExtractedInternship = { ...ai, uncertain_fields: [...ai.uncertain_fields] };
  const flag = (f: string) => {
    if (!r.uncertain_fields.includes(f)) r.uncertain_fields.push(f);
  };

  if (r.company_name && wordCoverage(r.company_name, text) < 0.5) {
    r.company_name = null;
    flag("company_name");
  }
  if (r.position && wordCoverage(r.position, text) < 0.5) flag("position");

  if (r.city) {
    const canon = canonicalCity(r.city);
    const inText = findCityInText(text);
    if (inText && canon && inText.toLowerCase() === canon.toLowerCase()) r.city = inText;
    else if (!appears(r.city, text)) {
      r.city = null;
      flag("city");
    }
  }

  // the application URL must literally exist in the post
  if (r.application_url) {
    const urls = findUrls(text).map((u) => u.toLowerCase().replace(/\/+$/, ""));
    const emails = findEmails(text).map((e) => `mailto:${e.toLowerCase()}`);
    const candidate = r.application_url.toLowerCase().replace(/\/+$/, "");
    if (!urls.includes(candidate) && !emails.includes(candidate)) {
      r.application_url = null;
      flag("application_url");
    }
  }

  // salary must contain digits that appear in the text
  if (r.salary) {
    const digits = r.salary.replace(/\D/g, "");
    if (!digits || !text.replace(/\D/g, "").includes(digits)) {
      r.salary = null;
      flag("salary");
    }
  }

  // paid status must be supported by explicit wording
  const t = norm(text);
  if (r.paid_status === "paid" && !r.salary && !/оплачиваем|оплачиваемая|с оплатой|стипенди|зарплат|salary|stipend|paid|ақылы|₸|тенге|kzt/.test(t)) {
    r.paid_status = "unknown";
    flag("paid_status");
  }
  if (r.paid_status === "unpaid" && !/неоплачива|без оплаты|бесплатн|unpaid|ақысыз/.test(t)) {
    r.paid_status = "unknown";
    flag("paid_status");
  }

  if (r.work_format) {
    const supported =
      (r.work_format === "remote" && /удал|дистанц|remote|онлайн|online|қашықтан/.test(t)) ||
      (r.work_format === "onsite" && /офис|office|on-?site|очно|offline|оффлайн|кеңсе/.test(t)) ||
      (r.work_format === "hybrid" && /гибрид|hybrid|аралас|(?=.*удал)(?=.*офис)/.test(t));
    if (!supported) {
      r.work_format = null;
      flag("work_format");
    }
  }

  // deadline: the day number must appear in the text next to a date-like token
  if (r.deadline) {
    const day = String(Number(r.deadline.slice(8, 10)));
    const month = String(Number(r.deadline.slice(5, 7)));
    const hasDay = new RegExp(`(?<!\\d)0?${day}(?!\\d)`).test(text);
    const hasMonthNum = new RegExp(`(?<!\\d)0?${day}[./]0?${month}(?!\\d)`).test(text);
    const hasMonthWord = /(?:январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|қаңтар|ақпан|наурыз|сәуір|мамыр|маусым|шілде|тамыз|қыркүйек|қазан|қараша|желтоқсан)/i.test(text);
    if (!hasDay || (!hasMonthNum && !hasMonthWord)) {
      r.deadline = null;
      flag("deadline");
    } else if (!new RegExp(r.deadline.slice(0, 4)).test(text)) {
      flag("deadline"); // year was inferred
    }
  }

  const keepGrounded = (list: string[], field: string) => {
    const kept = normalizeSkills(list).filter((s) => skillAppearsIn(s, text));
    if (kept.length < list.length) flag(field);
    return kept;
  };
  r.required_skills = keepGrounded(r.required_skills, "required_skills");
  r.preferred_skills = keepGrounded(r.preferred_skills, "preferred_skills").filter(
    (p) => !r.required_skills.some((q) => canonicalSkill(q).toLowerCase() === p.toLowerCase()),
  );

  r.responsibilities = r.responsibilities.filter((x) => wordCoverage(x, text) >= 0.5);
  r.requirements = r.requirements.filter((x) => wordCoverage(x, text) >= 0.5);
  if (r.category) flag("category");

  r.missing_information = computeMissing(r);
  return r;
}
