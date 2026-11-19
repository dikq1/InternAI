import type { Locale, MajorFamily } from "./types";

export interface CategoryDef {
  id: string;
  label: Record<Locale, string>;
  /** Major families for which this category is a natural fit. */
  families: MajorFamily[];
  keywords: string[];
}

export const CATEGORIES: CategoryDef[] = [
  { id: "backend", label: { ru: "Backend-разработка", kk: "Backend-әзірлеу", en: "Backend development" }, families: ["it", "math", "engineering"], keywords: ["backend", "бэкенд", "бекенд", "python developer", "java developer", "server", "серверн", "api"] },
  { id: "frontend", label: { ru: "Frontend-разработка", kk: "Frontend-әзірлеу", en: "Frontend development" }, families: ["it", "design"], keywords: ["frontend", "фронтенд", "react", "верстк", "web", "веб"] },
  { id: "mobile", label: { ru: "Мобильная разработка", kk: "Мобильді әзірлеу", en: "Mobile development" }, families: ["it"], keywords: ["mobile", "мобильн", "android", "ios", "flutter"] },
  { id: "data", label: { ru: "Аналитика данных", kk: "Деректер талдауы", en: "Data analytics" }, families: ["it", "math", "economics"], keywords: ["data analyst", "аналитик данных", "аналитика данных", "bi", "дашборд", "data", "данн"] },
  { id: "ml", label: { ru: "ML и ИИ", kk: "ML және ЖИ", en: "ML & AI" }, families: ["it", "math"], keywords: ["machine learning", "машинн", "ml", "ai", "ии", "искусственн", "nlp", "data scien"] },
  { id: "qa", label: { ru: "Тестирование (QA)", kk: "Тестілеу (QA)", en: "Quality assurance" }, families: ["it"], keywords: ["qa", "тестиров", "tester", "тестировщик"] },
  { id: "devops", label: { ru: "DevOps и инфраструктура", kk: "DevOps және инфрақұрылым", en: "DevOps & infrastructure" }, families: ["it", "engineering"], keywords: ["devops", "инфраструктур", "sre", "cloud", "облак", "системный администратор"] },
  { id: "security", label: { ru: "Кибербезопасность", kk: "Киберқауіпсіздік", en: "Cybersecurity" }, families: ["it", "engineering"], keywords: ["security", "безопасн", "soc", "pentest"] },
  { id: "design", label: { ru: "UI/UX-дизайн", kk: "UI/UX-дизайн", en: "UI/UX design" }, families: ["design", "it", "marketing"], keywords: ["design", "дизайн", "ui", "ux", "figma"] },
  { id: "product", label: { ru: "Продукт и проекты", kk: "Өнім және жобалар", en: "Product & project management" }, families: ["management", "it", "economics"], keywords: ["product", "продукт", "project manager", "проджект", "менеджер проекта"] },
  { id: "business_analysis", label: { ru: "Бизнес-анализ", kk: "Бизнес-талдау", en: "Business analysis" }, families: ["economics", "management", "it", "math"], keywords: ["business analyst", "бизнес-аналитик", "бизнес аналитик", "системный аналитик"] },
  { id: "finance", label: { ru: "Финансы и аудит", kk: "Қаржы және аудит", en: "Finance & audit" }, families: ["economics", "math"], keywords: ["finance", "финанс", "аудит", "audit", "бухгалт", "accounting", "банк"] },
  { id: "marketing", label: { ru: "Маркетинг и SMM", kk: "Маркетинг және SMM", en: "Marketing & SMM" }, families: ["marketing", "management"], keywords: ["marketing", "маркетинг", "smm", "pr", "контент", "content"] },
  { id: "hr", label: { ru: "HR и рекрутинг", kk: "HR және рекрутинг", en: "HR & recruiting" }, families: ["management"], keywords: ["hr", "рекрут", "кадр", "talent"] },
  { id: "other", label: { ru: "Другое", kk: "Басқа", en: "Other" }, families: [], keywords: [] },
];

export function categoryLabel(id: string | null | undefined, locale: Locale, custom: { id: string; label: string }[] = []): string {
  if (!id) return "—";
  const c = CATEGORIES.find((x) => x.id === id);
  if (c) return c.label[locale];
  return custom.find((x) => x.id === id)?.label ?? id;
}

/** Guess a category from free text (position + description). Deterministic. */
export function guessCategory(text: string): string | null {
  const t = text.toLowerCase();
  let best: { id: string; hits: number } | null = null;
  for (const c of CATEGORIES) {
    const hits = c.keywords.filter((k) => t.includes(k)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { id: c.id, hits };
  }
  return best?.id ?? null;
}

export const UNIVERSITIES = [
  "Astana IT University",
  "Nazarbayev University",
  "L.N. Gumilyov Eurasian National University (ENU)",
  "Kazakh-British Technical University (KBTU)",
  "International Information Technology University (IITU)",
  "SDU University",
  "Al-Farabi Kazakh National University (KazNU)",
  "Satbayev University",
  "Narxoz University",
  "KIMEP University",
  "Karaganda Buketov University",
  "M. Auezov South Kazakhstan University",
];

export const CITIES = [
  "Астана",
  "Алматы",
  "Шымкент",
  "Караганда",
  "Актобе",
  "Атырау",
  "Актау",
  "Павлодар",
  "Усть-Каменогорск",
  "Семей",
  "Костанай",
  "Кызылорда",
  "Тараз",
  "Уральск",
  "Петропавловск",
  "Туркестан",
];

/** Spelling variants → canonical city name (ru). */
const CITY_ALIASES: Record<string, string> = {
  astana: "Астана",
  "нур-султан": "Астана",
  "nur-sultan": "Астана",
  астане: "Астана",
  almaty: "Алматы",
  алма: "Алматы",
  shymkent: "Шымкент",
  шымкенте: "Шымкент",
  karaganda: "Караганда",
  qaraghandy: "Караганда",
  караганде: "Караганда",
  aktobe: "Актобе",
  atyrau: "Атырау",
  aktau: "Актау",
  pavlodar: "Павлодар",
  "ust-kamenogorsk": "Усть-Каменогорск",
  oskemen: "Усть-Каменогорск",
  semey: "Семей",
  kostanay: "Костанай",
  kyzylorda: "Кызылорда",
  taraz: "Тараз",
  uralsk: "Уральск",
  petropavl: "Петропавловск",
  turkistan: "Туркестан",
};

export function canonicalCity(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (!t) return null;
  const lower = t.toLowerCase();
  const exact = CITIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  if (CITY_ALIASES[lower]) return CITY_ALIASES[lower];
  return t;
}

/** Find a known Kazakhstan city mentioned in free text. */
export function findCityInText(text: string): string | null {
  const lower = text.toLowerCase();
  let best: { city: string; index: number } | null = null;
  const consider = (needle: string, city: string) => {
    const re = new RegExp(`(?<![\\p{L}])${needle}[\\p{L}]{0,2}(?![\\p{L}])`, "iu");
    const m = re.exec(lower);
    if (m && (!best || m.index < best.index)) best = { city, index: m.index };
  };
  for (const c of CITIES) consider(c.toLowerCase().replace(/ы$|а$|е$/, ""), c);
  for (const [alias, c] of Object.entries(CITY_ALIASES)) consider(alias, c);
  return (best as { city: string } | null)?.city ?? null;
}

/* ---------------- Major families ---------------- */

const FAMILY_KEYWORDS: Record<MajorFamily, string[]> = {
  it: ["computer", "software", "информат", "программ", "информацион", "it", "вычисл", "кибер", "cyber", "data science", "компьютер", "ақпарат", "бағдарлам"],
  math: ["математ", "math", "statist", "статист", "data", "данн", "applied"],
  economics: ["эконом", "econom", "финанс", "financ", "учет", "учёт", "account", "аудит", "банк", "қаржы"],
  marketing: ["маркет", "market", "журнал", "media", "медиа", "pr", "реклам", "коммуникац"],
  design: ["дизайн", "design", "архитект", "art", "искусств"],
  management: ["менедж", "manage", "бизнес", "business", "администр", "hr", "кадр"],
  engineering: ["инженер", "engineer", "энерг", "нефт", "petrol", "механ", "электр", "автоматиз", "робот"],
  law: ["право", "юрис", "law", "legal", "құқық"],
};

export function majorFamilies(major: string | null | undefined): MajorFamily[] {
  if (!major) return [];
  const m = ` ${major.toLowerCase()} `;
  const out: MajorFamily[] = [];
  for (const [fam, kws] of Object.entries(FAMILY_KEYWORDS) as [MajorFamily, string[]][]) {
    if (kws.some((k) => (k === "it" || k === "pr" ? new RegExp(`(?<![\\p{L}])${k}(?![\\p{L}])`, "iu").test(m) : m.includes(k)))) out.push(fam);
  }
  return out;
}

export const MAJOR_FAMILY_IDS: MajorFamily[] = ["it", "math", "economics", "marketing", "design", "management", "engineering", "law"];

/** Categories suggested by keywords in career interests text. */
export function categoriesFromInterests(interests: readonly string[]): string[] {
  const out = new Set<string>();
  for (const i of interests) {
    const g = guessCategory(i);
    if (g) out.add(g);
    const direct = CATEGORIES.find((c) => c.id === i);
    if (direct) out.add(direct.id);
  }
  return [...out];
}
