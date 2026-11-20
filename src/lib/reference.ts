import { findMajor, type FieldGroupId } from "./data/fields";
import type { Locale, MajorFamily } from "./types";

export { FIELD_GROUPS, fieldGroupLabel, type FieldGroupId } from "./data/fields";

export interface CategoryDef {
  id: string;
  label: Record<Locale, string>;
  /** UI grouping in the interest picker and filters. */
  group: FieldGroupId;
  /** Major families for which this category is a natural fit. */
  families: MajorFamily[];
  /**
   * Substrings used by `guessCategory` on announcement text. Keep them
   * specific: e.g. "спорт" would also match "транспорт".
   */
  keywords: string[];
}

/**
 * Internship / career-interest categories. Ids are stored in the database
 * (internships.category, profiles.preferred_categories) — never rename them.
 * The original IT-focused entries stay first so `guessCategory` ties keep
 * resolving the same way as before.
 */
export const CATEGORIES: CategoryDef[] = [
  { id: "backend", group: "it", label: { ru: "Backend-разработка", kk: "Backend-әзірлеу", en: "Backend development" }, families: ["it", "math", "engineering"], keywords: ["backend", "бэкенд", "бекенд", "python developer", "java developer", "server", "серверн", "api"] },
  { id: "frontend", group: "it", label: { ru: "Frontend-разработка", kk: "Frontend-әзірлеу", en: "Frontend development" }, families: ["it", "design"], keywords: ["frontend", "фронтенд", "react", "верстк", "web", "веб"] },
  { id: "mobile", group: "it", label: { ru: "Мобильная разработка", kk: "Мобильді әзірлеу", en: "Mobile development" }, families: ["it"], keywords: ["mobile", "мобильн", "android", "ios", "flutter"] },
  { id: "data", group: "it", label: { ru: "Аналитика данных", kk: "Деректер талдауы", en: "Data analytics" }, families: ["it", "math", "economics"], keywords: ["data analyst", "аналитик данных", "аналитика данных", "bi", "дашборд", "data", "данн"] },
  { id: "ml", group: "it", label: { ru: "ML и ИИ", kk: "ML және ЖИ", en: "ML & AI" }, families: ["it", "math"], keywords: ["machine learning", "машинн", "ml", "ai", "ии", "искусственн", "nlp", "data scien"] },
  { id: "qa", group: "it", label: { ru: "Тестирование (QA)", kk: "Тестілеу (QA)", en: "Quality assurance" }, families: ["it"], keywords: ["qa", "тестиров", "tester", "тестировщик"] },
  { id: "devops", group: "it", label: { ru: "DevOps и инфраструктура", kk: "DevOps және инфрақұрылым", en: "DevOps & infrastructure" }, families: ["it", "engineering"], keywords: ["devops", "инфраструктур", "sre", "cloud", "облак", "системный администратор"] },
  { id: "security", group: "it", label: { ru: "Кибербезопасность", kk: "Киберқауіпсіздік", en: "Cybersecurity" }, families: ["it", "engineering"], keywords: ["security", "безопасн", "soc", "pentest"] },
  { id: "design", group: "design_arts", label: { ru: "UI/UX-дизайн", kk: "UI/UX-дизайн", en: "UI/UX design" }, families: ["design", "it", "marketing"], keywords: ["design", "дизайн", "ui", "ux", "figma"] },
  { id: "product", group: "business", label: { ru: "Продукт и проекты", kk: "Өнім және жобалар", en: "Product & project management" }, families: ["management", "it", "economics"], keywords: ["product", "продукт", "project manager", "проджект", "менеджер проекта"] },
  { id: "business_analysis", group: "business", label: { ru: "Бизнес-анализ", kk: "Бизнес-талдау", en: "Business analysis" }, families: ["economics", "management", "it", "math"], keywords: ["business analyst", "бизнес-аналитик", "бизнес аналитик", "системный аналитик"] },
  { id: "finance", group: "finance", label: { ru: "Финансы и аудит", kk: "Қаржы және аудит", en: "Finance & audit" }, families: ["economics", "math"], keywords: ["finance", "финанс", "аудит", "audit", "бухгалт", "accounting", "банк"] },
  { id: "marketing", group: "marketing_media", label: { ru: "Маркетинг и SMM", kk: "Маркетинг және SMM", en: "Marketing & SMM" }, families: ["marketing", "management"], keywords: ["marketing", "маркетинг", "smm", "pr", "контент", "content"] },
  { id: "hr", group: "business", label: { ru: "HR и рекрутинг", kk: "HR және рекрутинг", en: "HR & recruiting" }, families: ["management"], keywords: ["hr", "рекрут", "кадр", "talent"] },

  /* ---- IT (extra) ---- */
  { id: "gamedev", group: "it", label: { ru: "Геймдев", kk: "Ойын әзірлеу", en: "Game development" }, families: ["it", "design"], keywords: ["gamedev", "геймдев", "game developer", "unity developer", "unity3d", "unreal engine"] },
  /* ---- Business ---- */
  { id: "sales", group: "business", label: { ru: "Продажи и развитие бизнеса", kk: "Сату және бизнесті дамыту", en: "Sales & business development" }, families: ["management", "marketing"], keywords: ["продаж", "sales", "business development"] },
  { id: "consulting", group: "business", label: { ru: "Консалтинг", kk: "Консалтинг", en: "Consulting" }, families: ["management", "economics"], keywords: ["консалтинг", "consulting", "консультант"] },
  { id: "operations", group: "business", label: { ru: "Операционное управление", kk: "Операциялық басқару", en: "Operations management" }, families: ["management"], keywords: ["операционный менеджер", "operations manager"] },
  /* ---- Economics & finance ---- */
  { id: "banking", group: "finance", label: { ru: "Банковское дело", kk: "Банк ісі", en: "Banking" }, families: ["economics"], keywords: ["банковск", "кредитн", "banking"] },
  { id: "accounting_tax", group: "finance", label: { ru: "Бухучёт и налоги", kk: "Бухгалтерлік есеп және салық", en: "Accounting & tax" }, families: ["economics"], keywords: ["налогов", "tax "] },
  { id: "economics", group: "finance", label: { ru: "Экономика и исследования рынка", kk: "Экономика және нарықты зерттеу", en: "Economics & market research" }, families: ["economics", "math"], keywords: ["экономист", "economist", "исследование рынка", "market research"] },
  { id: "insurance", group: "finance", label: { ru: "Страхование", kk: "Сақтандыру", en: "Insurance" }, families: ["economics"], keywords: ["страхов", "insurance"] },
  /* ---- Marketing & media ---- */
  { id: "pr", group: "marketing_media", label: { ru: "PR и коммуникации", kk: "PR және коммуникация", en: "PR & communications" }, families: ["marketing"], keywords: ["связи с общественност", "pr-менеджер", "pr-специалист", "pr manager", "communications manager"] },
  { id: "journalism", group: "marketing_media", label: { ru: "Журналистика и контент", kk: "Журналистика және контент", en: "Journalism & content" }, families: ["marketing"], keywords: ["журналист", "редактор", "копирайтер", "copywrit", "journalis"] },
  { id: "video", group: "marketing_media", label: { ru: "Видео и фото", kk: "Видео және фото", en: "Video & photo" }, families: ["marketing", "design"], keywords: ["видеомонтаж", "монтажер", "монтажёр", "видеограф", "фотограф"] },
  /* ---- Design & arts ---- */
  { id: "graphic_design", group: "design_arts", label: { ru: "Графический дизайн", kk: "Графикалық дизайн", en: "Graphic design" }, families: ["design", "marketing"], keywords: ["графическ", "graphic design", "иллюстрат", "моушн", "motion design"] },
  { id: "arts", group: "design_arts", label: { ru: "Искусство, музыка и театр", kk: "Өнер, музыка және театр", en: "Arts, music & theatre" }, families: ["design"], keywords: ["художник", "музыкант", "театр", "хореограф"] },
  /* ---- Education ---- */
  { id: "teaching", group: "education", label: { ru: "Преподавание", kk: "Оқытушылық", en: "Teaching" }, families: [], keywords: ["преподавател", "учител", "педагог", "репетитор", "tutor", "teacher"] },
  { id: "edtech", group: "education", label: { ru: "EdTech и методология", kk: "EdTech және әдістеме", en: "EdTech & instructional design" }, families: ["it"], keywords: ["методист", "edtech", "учебных программ"] },
  /* ---- Medicine ---- */
  { id: "medicine", group: "medicine", label: { ru: "Медицина", kk: "Медицина", en: "Medicine" }, families: [], keywords: ["врач", "медицинск", "клиник", "медсестр", "doctor", "nurse"] },
  { id: "pharmacy", group: "medicine", label: { ru: "Фармацевтика", kk: "Фармацевтика", en: "Pharmacy" }, families: [], keywords: ["фармацевт", "провизор", "pharma"] },
  { id: "psychology", group: "medicine", label: { ru: "Психология", kk: "Психология", en: "Psychology" }, families: [], keywords: ["психолог", "psycholog"] },
  { id: "public_health", group: "medicine", label: { ru: "Общественное здравоохранение", kk: "Қоғамдық денсаулық сақтау", en: "Public health" }, families: ["management"], keywords: ["здравоохранен", "public health"] },
  /* ---- Law ---- */
  { id: "law", group: "law", label: { ru: "Юриспруденция", kk: "Құқықтану", en: "Law" }, families: ["law"], keywords: ["юрист", "юридическ", "legal", "lawyer", "правов"] },
  { id: "compliance", group: "law", label: { ru: "Комплаенс и риски", kk: "Комплаенс және тәуекелдер", en: "Compliance & risk" }, families: ["law", "economics"], keywords: ["комплаенс", "compliance"] },
  /* ---- Engineering ---- */
  { id: "mechanical", group: "engineering", label: { ru: "Машиностроение и механика", kk: "Машина жасау және механика", en: "Mechanical engineering" }, families: ["engineering"], keywords: ["механик", "машиностро", "mechanical"] },
  { id: "energy", group: "engineering", label: { ru: "Энергетика", kk: "Энергетика", en: "Energy & power" }, families: ["engineering"], keywords: ["энергетик", "электроэнерг", "энергосист", "power engineer"] },
  { id: "oil_gas_mining", group: "engineering", label: { ru: "Нефтегаз, горное дело и металлургия", kk: "Мұнай-газ, тау-кен және металлургия", en: "Oil & gas, mining & metallurgy" }, families: ["engineering"], keywords: ["нефт", "oil and gas", "oil & gas", "горнодобы", "металлург", "mining"] },
  { id: "electronics", group: "engineering", label: { ru: "Электроника и автоматизация", kk: "Электроника және автоматтандыру", en: "Electronics & automation" }, families: ["engineering", "it"], keywords: ["электроник", "робототехн", "embedded", "кипиа"] },
  { id: "manufacturing", group: "engineering", label: { ru: "Производство и технологии", kk: "Өндіріс және технологиялар", en: "Manufacturing" }, families: ["engineering"], keywords: ["manufacturing", "завод", "технолог производства"] },
  /* ---- Construction & architecture ---- */
  { id: "construction", group: "construction", label: { ru: "Строительство", kk: "Құрылыс", en: "Construction" }, families: ["engineering"], keywords: ["строительн", "прораб", "сметчик", "construction"] },
  { id: "architecture", group: "construction", label: { ru: "Архитектура и интерьер", kk: "Сәулет және интерьер", en: "Architecture & interiors" }, families: ["design", "engineering"], keywords: ["архитектурн", "градостро", "интерьер", "bim"] },
  { id: "real_estate", group: "construction", label: { ru: "Недвижимость", kk: "Жылжымайтын мүлік", en: "Real estate" }, families: ["economics", "management"], keywords: ["недвижимост", "real estate"] },
  /* ---- Science ---- */
  { id: "research", group: "science", label: { ru: "Научные исследования", kk: "Ғылыми зерттеулер", en: "Research" }, families: ["math"], keywords: ["научн", "исследовател", "research assistant", "лаборатор"] },
  { id: "chem_bio", group: "science", label: { ru: "Химия и биотехнологии", kk: "Химия және биотехнология", en: "Chemistry & biotech" }, families: [], keywords: ["химик", "биолог", "биотех"] },
  /* ---- Humanities ---- */
  { id: "translation", group: "humanities", label: { ru: "Перевод и лингвистика", kk: "Аударма және лингвистика", en: "Translation & linguistics" }, families: [], keywords: ["переводчик", "translator", "лингвист"] },
  { id: "social", group: "humanities", label: { ru: "Социология и социальная работа", kk: "Әлеуметтану және әлеуметтік жұмыс", en: "Sociology & social work" }, families: [], keywords: ["социолог", "соцработ", "социальный работник"] },
  { id: "international", group: "humanities", label: { ru: "Международные отношения", kk: "Халықаралық қатынастар", en: "International relations" }, families: [], keywords: ["международные отношения", "международных отношений", "дипломат", "international relations"] },
  /* ---- Agriculture & ecology ---- */
  { id: "agro", group: "agriculture", label: { ru: "Агробизнес и агрономия", kk: "Агробизнес және агрономия", en: "Agribusiness & agronomy" }, families: [], keywords: ["агро", "сельскохоз", "фермер", "agri"] },
  { id: "veterinary", group: "agriculture", label: { ru: "Ветеринария", kk: "Ветеринария", en: "Veterinary" }, families: [], keywords: ["ветеринар", "veterinar"] },
  { id: "ecology", group: "agriculture", label: { ru: "Экология и устойчивое развитие", kk: "Экология және тұрақты даму", en: "Ecology & sustainability" }, families: [], keywords: ["эколог", "esg", "sustainab"] },
  /* ---- Logistics & transport ---- */
  { id: "logistics", group: "logistics", label: { ru: "Логистика и закупки", kk: "Логистика және сатып алу", en: "Logistics & procurement" }, families: ["management"], keywords: ["логист", "supply chain", "закуп", "procurement", "склад"] },
  { id: "transport", group: "logistics", label: { ru: "Транспорт и авиация", kk: "Көлік және авиация", en: "Transport & aviation" }, families: ["engineering", "management"], keywords: ["транспортн", "авиакомпан", "aviation", "железнодорож", "railway"] },
  /* ---- Public sector ---- */
  { id: "public_admin", group: "government", label: { ru: "Госслужба", kk: "Мемлекеттік қызмет", en: "Civil service" }, families: ["management", "law"], keywords: ["госслуж", "акимат", "государственн", "министерств", "public sector"] },
  { id: "ngo", group: "government", label: { ru: "НКО и социальные проекты", kk: "ҮЕҰ және әлеуметтік жобалар", en: "NGOs & social impact" }, families: ["management"], keywords: ["некоммерч", "non-profit", "nonprofit", "волонтер", "волонтёр", "благотвор"] },
  /* ---- Service, tourism & sport ---- */
  { id: "hospitality", group: "service", label: { ru: "Туризм и гостиничный бизнес", kk: "Туризм және қонақ үй бизнесі", en: "Tourism & hospitality" }, families: ["management"], keywords: ["гостиниц", "hotel", "hospitality", "туризм", "туристическ"] },
  { id: "restaurant", group: "service", label: { ru: "Ресторанный бизнес", kk: "Мейрамхана бизнесі", en: "Food service" }, families: ["management"], keywords: ["ресторан", "бариста", "повар"] },
  { id: "customer_service", group: "service", label: { ru: "Клиентский сервис", kk: "Клиенттік сервис", en: "Customer service" }, families: ["management"], keywords: ["колл-центр", "call-центр", "call center", "служба поддержки", "customer support", "клиентский сервис"] },
  { id: "sport", group: "service", label: { ru: "Спорт и фитнес", kk: "Спорт және фитнес", en: "Sport & fitness" }, families: [], keywords: ["спортивн", "фитнес", "тренер", "fitness"] },

  { id: "other", group: "other", label: { ru: "Другое", kk: "Басқа", en: "Other" }, families: [], keywords: [] },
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
  // programmes picked from the reference list carry explicit families
  const known = findMajor(major);
  if (known) return [...known.families];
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
