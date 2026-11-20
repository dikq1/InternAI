/**
 * Groups of professional fields shared by the career-interest picker
 * (`CATEGORIES` in ../reference.ts) and the study-programme list (`MAJORS`).
 * Edit labels here; add programmes to `MAJORS` below.
 */
import type { Locale, MajorFamily } from "../types";

export type FieldGroupId =
  | "it"
  | "business"
  | "finance"
  | "marketing_media"
  | "design_arts"
  | "education"
  | "medicine"
  | "law"
  | "engineering"
  | "construction"
  | "science"
  | "humanities"
  | "agriculture"
  | "logistics"
  | "government"
  | "service"
  | "other";

export const FIELD_GROUPS: { id: FieldGroupId; label: Record<Locale, string> }[] = [
  { id: "it", label: { ru: "IT и цифровые технологии", kk: "IT және цифрлық технологиялар", en: "IT & digital" } },
  { id: "business", label: { ru: "Бизнес и менеджмент", kk: "Бизнес және менеджмент", en: "Business & management" } },
  { id: "finance", label: { ru: "Экономика и финансы", kk: "Экономика және қаржы", en: "Economics & finance" } },
  { id: "marketing_media", label: { ru: "Маркетинг, медиа и коммуникации", kk: "Маркетинг, медиа және коммуникация", en: "Marketing, media & communications" } },
  { id: "design_arts", label: { ru: "Дизайн и искусство", kk: "Дизайн және өнер", en: "Design & arts" } },
  { id: "education", label: { ru: "Образование", kk: "Білім беру", en: "Education" } },
  { id: "medicine", label: { ru: "Медицина и здоровье", kk: "Медицина және денсаулық", en: "Healthcare & medicine" } },
  { id: "law", label: { ru: "Право", kk: "Құқық", en: "Law" } },
  { id: "engineering", label: { ru: "Инженерия и производство", kk: "Инженерия және өндіріс", en: "Engineering & manufacturing" } },
  { id: "construction", label: { ru: "Строительство и архитектура", kk: "Құрылыс және сәулет", en: "Construction & architecture" } },
  { id: "science", label: { ru: "Естественные науки", kk: "Жаратылыстану ғылымдары", en: "Natural sciences" } },
  { id: "humanities", label: { ru: "Гуманитарные и социальные науки", kk: "Гуманитарлық және әлеуметтік ғылымдар", en: "Humanities & social sciences" } },
  { id: "agriculture", label: { ru: "Сельское хозяйство и экология", kk: "Ауыл шаруашылығы және экология", en: "Agriculture & ecology" } },
  { id: "logistics", label: { ru: "Логистика и транспорт", kk: "Логистика және көлік", en: "Logistics & transport" } },
  { id: "government", label: { ru: "Госуправление и НКО", kk: "Мемлекеттік басқару және ҮЕҰ", en: "Public sector & NGOs" } },
  { id: "service", label: { ru: "Сервис, туризм и спорт", kk: "Сервис, туризм және спорт", en: "Service, tourism & sport" } },
  { id: "other", label: { ru: "Другое", kk: "Басқа", en: "Other" } },
];

export function fieldGroupLabel(id: FieldGroupId, locale: Locale): string {
  return FIELD_GROUPS.find((g) => g.id === id)?.label[locale] ?? id;
}

/* ---------------- Study programmes ---------------- */

export interface MajorDef {
  label: Record<Locale, string>;
  group: FieldGroupId;
  /** Used by eligibility checks (internship `majorFamilies`). */
  families: MajorFamily[];
}

const m = (group: FieldGroupId, ru: string, kk: string, en: string, families: MajorFamily[] = []): MajorDef => ({ label: { ru, kk, en }, group, families });

export const MAJORS: MajorDef[] = [
  // IT
  m("it", "Информатика и вычислительная техника", "Информатика және есептеуіш техника", "Computer Science", ["it"]),
  m("it", "Программная инженерия", "Бағдарламалық инженерия", "Software Engineering", ["it", "engineering"]),
  m("it", "Информационные системы", "Ақпараттық жүйелер", "Information Systems", ["it"]),
  m("it", "Кибербезопасность", "Киберқауіпсіздік", "Cybersecurity", ["it"]),
  m("it", "Анализ данных (Data Science)", "Деректерді талдау (Data Science)", "Data Science", ["it", "math"]),
  m("it", "Искусственный интеллект", "Жасанды интеллект", "Artificial Intelligence", ["it", "math"]),
  m("it", "Радиотехника, электроника и телекоммуникации", "Радиотехника, электроника және телекоммуникациялар", "Radio Engineering, Electronics & Telecommunications", ["engineering", "it"]),
  m("it", "Цифровые медиа и геймдизайн", "Цифрлық медиа және ойын дизайны", "Digital Media & Game Design", ["it", "design"]),
  // Business
  m("business", "Менеджмент", "Менеджмент", "Management", ["management"]),
  m("business", "Бизнес-администрирование", "Бизнес-әкімшілендіру", "Business Administration", ["management", "economics"]),
  m("business", "Управление проектами", "Жобаларды басқару", "Project Management", ["management"]),
  m("business", "Управление персоналом (HR)", "Персоналды басқару (HR)", "Human Resource Management", ["management"]),
  m("business", "Предпринимательство", "Кәсіпкерлік", "Entrepreneurship", ["management", "economics"]),
  // Finance
  m("finance", "Экономика", "Экономика", "Economics", ["economics"]),
  m("finance", "Финансы", "Қаржы", "Finance", ["economics"]),
  m("finance", "Учёт и аудит", "Есеп және аудит", "Accounting & Audit", ["economics"]),
  m("finance", "Банковское дело", "Банк ісі", "Banking", ["economics"]),
  m("finance", "Мировая экономика", "Әлемдік экономика", "World Economy", ["economics"]),
  m("finance", "Государственный аудит", "Мемлекеттік аудит", "Public Audit", ["economics"]),
  // Marketing & media
  m("marketing_media", "Маркетинг", "Маркетинг", "Marketing", ["marketing"]),
  m("marketing_media", "Реклама и связи с общественностью", "Жарнама және қоғаммен байланыс", "Advertising & Public Relations", ["marketing"]),
  m("marketing_media", "Журналистика", "Журналистика", "Journalism", ["marketing"]),
  m("marketing_media", "Медиакоммуникации", "Медиакоммуникациялар", "Media Communications", ["marketing"]),
  m("marketing_media", "Кино, телевидение и режиссура", "Кино, теледидар және режиссура", "Film, TV & Directing", ["marketing", "design"]),
  // Design & arts
  m("design_arts", "Графический дизайн", "Графикалық дизайн", "Graphic Design", ["design"]),
  m("design_arts", "UX/UI-дизайн", "UX/UI-дизайн", "UX/UI Design", ["design", "it"]),
  m("design_arts", "Дизайн интерьера", "Интерьер дизайны", "Interior Design", ["design"]),
  m("design_arts", "Дизайн одежды", "Киім дизайны", "Fashion Design", ["design"]),
  m("design_arts", "Изобразительное искусство", "Бейнелеу өнері", "Fine Arts", ["design"]),
  m("design_arts", "Музыкальное искусство", "Музыка өнері", "Music"),
  m("design_arts", "Актёрское искусство и хореография", "Актерлік өнер және хореография", "Performing Arts & Choreography"),
  // Education
  m("education", "Педагогика и психология", "Педагогика және психология", "Pedagogy & Psychology"),
  m("education", "Дошкольное обучение и воспитание", "Мектепке дейінгі оқыту және тәрбиелеу", "Early Childhood Education"),
  m("education", "Начальное образование", "Бастауыш білім беру", "Primary Education"),
  m("education", "Подготовка учителей математики и физики", "Математика және физика мұғалімдерін даярлау", "Mathematics & Physics Teacher Education", ["math"]),
  m("education", "Подготовка учителей информатики", "Информатика мұғалімдерін даярлау", "Computer Science Teacher Education", ["it"]),
  m("education", "Подготовка учителей иностранного языка", "Шет тілі мұғалімдерін даярлау", "Foreign Language Teacher Education"),
  m("education", "Казахский язык и литература", "Қазақ тілі мен әдебиеті", "Kazakh Language & Literature"),
  m("education", "Русский язык и литература", "Орыс тілі мен әдебиеті", "Russian Language & Literature"),
  // Medicine
  m("medicine", "Общая медицина", "Жалпы медицина", "General Medicine"),
  m("medicine", "Стоматология", "Стоматология", "Dentistry"),
  m("medicine", "Педиатрия", "Педиатрия", "Pediatrics"),
  m("medicine", "Фармация", "Фармация", "Pharmacy"),
  m("medicine", "Сестринское дело", "Мейіргер ісі", "Nursing"),
  m("medicine", "Общественное здравоохранение", "Қоғамдық денсаулық сақтау", "Public Health", ["management"]),
  m("medicine", "Психология", "Психология", "Psychology"),
  // Law
  m("law", "Юриспруденция", "Құқықтану", "Law", ["law"]),
  m("law", "Международное право", "Халықаралық құқық", "International Law", ["law"]),
  m("law", "Правоохранительная деятельность", "Құқық қорғау қызметі", "Law Enforcement", ["law"]),
  m("law", "Таможенное дело", "Кеден ісі", "Customs Affairs", ["law", "economics"]),
  // Engineering
  m("engineering", "Машиностроение", "Машина жасау", "Mechanical Engineering", ["engineering"]),
  m("engineering", "Электроэнергетика", "Электр энергетикасы", "Electrical Power Engineering", ["engineering"]),
  m("engineering", "Теплоэнергетика", "Жылу энергетикасы", "Thermal Power Engineering", ["engineering"]),
  m("engineering", "Нефтегазовое дело", "Мұнай-газ ісі", "Petroleum Engineering", ["engineering"]),
  m("engineering", "Горное дело", "Тау-кен ісі", "Mining Engineering", ["engineering"]),
  m("engineering", "Металлургия", "Металлургия", "Metallurgy", ["engineering"]),
  m("engineering", "Химическая технология", "Химиялық технология", "Chemical Engineering", ["engineering"]),
  m("engineering", "Автоматизация и управление", "Автоматтандыру және басқару", "Automation & Control", ["engineering", "it"]),
  m("engineering", "Робототехника и мехатроника", "Робототехника және мехатроника", "Robotics & Mechatronics", ["engineering", "it"]),
  m("engineering", "Технология продовольственных продуктов", "Азық-түлік өнімдерінің технологиясы", "Food Technology", ["engineering"]),
  m("engineering", "Авиационная и космическая техника", "Авиациялық және ғарыштық техника", "Aerospace Engineering", ["engineering"]),
  m("engineering", "Геология и разведка месторождений", "Геология және кен орындарын барлау", "Geology & Mineral Exploration", ["engineering"]),
  // Construction
  m("construction", "Строительство", "Құрылыс", "Civil Engineering & Construction", ["engineering"]),
  m("construction", "Архитектура", "Сәулет", "Architecture", ["design", "engineering"]),
  m("construction", "Геодезия и картография", "Геодезия және картография", "Geodesy & Cartography", ["engineering"]),
  m("construction", "Транспортное строительство", "Көлік құрылысы", "Transport Construction", ["engineering"]),
  m("construction", "Инженерные системы и сети", "Инженерлік жүйелер мен желілер", "Building Services Engineering", ["engineering"]),
  // Science
  m("science", "Математика", "Математика", "Mathematics", ["math"]),
  m("science", "Прикладная математика и статистика", "Қолданбалы математика және статистика", "Applied Mathematics & Statistics", ["math"]),
  m("science", "Физика", "Физика", "Physics", ["math"]),
  m("science", "Химия", "Химия", "Chemistry"),
  m("science", "Биология", "Биология", "Biology"),
  m("science", "Биотехнология", "Биотехнология", "Biotechnology"),
  m("science", "География", "География", "Geography"),
  // Humanities
  m("humanities", "Международные отношения", "Халықаралық қатынастар", "International Relations"),
  m("humanities", "Переводческое дело", "Аударма ісі", "Translation Studies"),
  m("humanities", "Филология", "Филология", "Philology"),
  m("humanities", "Востоковедение", "Шығыстану", "Oriental Studies"),
  m("humanities", "Политология", "Саясаттану", "Political Science"),
  m("humanities", "Социология", "Әлеуметтану", "Sociology"),
  m("humanities", "Социальная работа", "Әлеуметтік жұмыс", "Social Work"),
  m("humanities", "История", "Тарих", "History"),
  m("humanities", "Философия", "Философия", "Philosophy"),
  // Agriculture
  m("agriculture", "Агрономия", "Агрономия", "Agronomy"),
  m("agriculture", "Ветеринарная медицина", "Ветеринариялық медицина", "Veterinary Medicine"),
  m("agriculture", "Зоотехния", "Зоотехния", "Animal Science"),
  m("agriculture", "Агроинженерия", "Агроинженерия", "Agricultural Engineering", ["engineering"]),
  m("agriculture", "Лесные ресурсы и лесоводство", "Орман ресурстары және орман шаруашылығы", "Forestry"),
  m("agriculture", "Землеустройство и кадастр", "Жерге орналастыру және кадастр", "Land Management & Cadastre"),
  m("agriculture", "Экология и природопользование", "Экология және табиғатты пайдалану", "Ecology & Environmental Management"),
  // Logistics
  m("logistics", "Логистика", "Логистика", "Logistics", ["management"]),
  m("logistics", "Организация перевозок и управление на транспорте", "Тасымалдауды ұйымдастыру және көліктегі басқару", "Transport Operations Management", ["management"]),
  m("logistics", "Транспорт и транспортная техника", "Көлік және көлік техникасы", "Transport Engineering", ["engineering"]),
  m("logistics", "Лётная эксплуатация воздушных судов", "Әуе кемелерін ұшу пайдалану", "Flight Operations (Pilot)", ["engineering"]),
  // Government
  m("government", "Государственное и местное управление", "Мемлекеттік және жергілікті басқару", "Public Administration", ["management"]),
  // Service
  m("service", "Туризм", "Туризм", "Tourism", ["management"]),
  m("service", "Гостиничный бизнес", "Қонақ үй бизнесі", "Hospitality Management", ["management"]),
  m("service", "Ресторанное дело", "Мейрамхана ісі", "Restaurant Management", ["management"]),
  m("service", "Физическая культура и спорт", "Дене шынықтыру және спорт", "Physical Education & Sport"),
];

/** Recognise a stored major in any interface language. */
export function findMajor(raw: string | null | undefined): MajorDef | undefined {
  if (!raw) return undefined;
  const v = raw.trim().toLowerCase();
  return MAJORS.find((x) => Object.values(x.label).some((l) => l.toLowerCase() === v));
}
