/**
 * Skill taxonomy: canonical names, aliases, relations and learning topics.
 * Owned by Developer 3 (AI / matching). Add skills here — every module
 * (matching, extraction, resume analysis, roadmap) picks them up automatically.
 */

export type SkillGroup =
  | "language"
  | "frontend"
  | "backend"
  | "data"
  | "ml"
  | "devops"
  | "mobile"
  | "qa"
  | "security"
  | "design"
  | "business"
  | "marketing"
  | "tool"
  | "soft";

export interface LocalizedList {
  ru: string[];
  en: string[];
}

export interface SkillDef {
  name: string;
  aliases?: string[];
  /** Aliases that must match case-sensitively (e.g. "Go", "R"). */
  strictAliases?: string[];
  group: SkillGroup;
  /** Knowing this skill fully satisfies these skills (React → JavaScript). */
  implies?: string[];
  /** Knowing this skill gives partial credit for these (MySQL ~ PostgreSQL). */
  related?: string[];
  /** 1 = beginner friendly, 3 = advanced. */
  difficulty: 1 | 2 | 3;
  topics?: LocalizedList;
  project?: { ru: string; en: string };
}

export const SKILLS: SkillDef[] = [
  // ---- Programming languages
  {
    name: "Python",
    aliases: ["python3", "питон", "пайтон"],
    group: "language",
    difficulty: 1,
    related: ["Java", "JavaScript"],
    topics: {
      ru: ["Синтаксис, типы данных, функции", "Коллекции и comprehensions", "Модули, виртуальные окружения, pip", "Работа с файлами и исключениями", "ООП в Python"],
      en: ["Syntax, data types, functions", "Collections and comprehensions", "Modules, virtual environments, pip", "Files and exceptions", "OOP in Python"],
    },
    project: { ru: "CLI-утилита для обработки CSV-файла", en: "CLI tool that processes a CSV file" },
  },
  {
    name: "Java",
    group: "language",
    difficulty: 2,
    related: ["Kotlin", "C#"],
    topics: {
      ru: ["Синтаксис и типы", "ООП: классы, интерфейсы, наследование", "Коллекции и Stream API", "Maven/Gradle и структура проекта"],
      en: ["Syntax and types", "OOP: classes, interfaces, inheritance", "Collections and Stream API", "Maven/Gradle and project layout"],
    },
    project: { ru: "Консольное приложение для учёта задач", en: "Console task-tracker application" },
  },
  {
    name: "JavaScript",
    aliases: ["js", "ecmascript", "es6", "джаваскрипт"],
    group: "language",
    difficulty: 1,
    related: ["TypeScript"],
    topics: {
      ru: ["Переменные, функции, замыкания", "Массивы и объекты, деструктуризация", "Асинхронность: Promise, async/await", "DOM и события", "Модули ES"],
      en: ["Variables, functions, closures", "Arrays and objects, destructuring", "Async: Promise, async/await", "DOM and events", "ES modules"],
    },
    project: { ru: "Интерактивная страница со списком задач", en: "Interactive to-do page" },
  },
  {
    name: "TypeScript",
    aliases: ["ts"],
    group: "language",
    difficulty: 2,
    implies: ["JavaScript"],
    topics: {
      ru: ["Базовые типы и интерфейсы", "Union, generics, narrowing", "Настройка tsconfig и strict-режим", "Типизация React-компонентов"],
      en: ["Basic types and interfaces", "Unions, generics, narrowing", "tsconfig and strict mode", "Typing React components"],
    },
    project: { ru: "Переписать JS-проект на TypeScript в strict-режиме", en: "Migrate a JS project to strict TypeScript" },
  },
  { name: "C++", aliases: ["cpp", "с++"], group: "language", difficulty: 3, related: ["C", "C#"] },
  { name: "C", strictAliases: ["C"], group: "language", difficulty: 2, related: ["C++"] },
  { name: "C#", aliases: ["csharp", "c sharp", "с#"], group: "language", difficulty: 2, related: ["Java", ".NET"] },
  { name: "Go", aliases: ["golang"], strictAliases: ["Go"], group: "language", difficulty: 2, related: ["Python"] },
  { name: "Kotlin", group: "language", difficulty: 2, related: ["Java"] },
  { name: "Swift", group: "language", difficulty: 2 },
  { name: "PHP", group: "language", difficulty: 1 },
  { name: "R", strictAliases: ["R"], group: "data", difficulty: 2, related: ["Python"] },

  // ---- Frontend
  { name: "HTML", aliases: ["html5"], group: "frontend", difficulty: 1 },
  { name: "CSS", aliases: ["css3", "scss", "sass"], group: "frontend", difficulty: 1, related: ["Tailwind CSS"] },
  {
    name: "React",
    aliases: ["react.js", "reactjs"],
    group: "frontend",
    difficulty: 2,
    implies: ["JavaScript", "HTML"],
    related: ["Vue.js", "Next.js"],
    topics: {
      ru: ["JSX и компоненты", "Props, state, хуки useState/useEffect", "Списки, формы, условный рендер", "Работа с API и загрузка данных", "Роутинг и структура приложения"],
      en: ["JSX and components", "Props, state, useState/useEffect hooks", "Lists, forms, conditional rendering", "Fetching data from APIs", "Routing and app structure"],
    },
    project: { ru: "SPA-каталог с поиском и фильтрами", en: "SPA catalog with search and filters" },
  },
  { name: "Next.js", aliases: ["nextjs", "next"], group: "frontend", difficulty: 2, implies: ["React", "JavaScript"] },
  { name: "Vue.js", aliases: ["vue", "vuejs"], group: "frontend", difficulty: 2, implies: ["JavaScript"], related: ["React"] },
  { name: "Angular", group: "frontend", difficulty: 3, implies: ["TypeScript"], related: ["React"] },
  { name: "Tailwind CSS", aliases: ["tailwind"], group: "frontend", difficulty: 1, implies: ["CSS"] },

  // ---- Backend
  { name: "Node.js", aliases: ["nodejs", "node"], group: "backend", difficulty: 2, implies: ["JavaScript"] },
  { name: "Express", aliases: ["express.js"], group: "backend", difficulty: 2, implies: ["Node.js"] },
  {
    name: "Django",
    group: "backend",
    difficulty: 2,
    implies: ["Python"],
    related: ["FastAPI", "Flask"],
    topics: {
      ru: ["Проект и приложения Django", "Модели и ORM, миграции", "Представления, URL, шаблоны", "Django REST Framework"],
      en: ["Django project and apps", "Models, ORM, migrations", "Views, URLs, templates", "Django REST Framework"],
    },
  },
  {
    name: "FastAPI",
    group: "backend",
    difficulty: 2,
    implies: ["Python"],
    related: ["Django", "Flask"],
    topics: {
      ru: ["Маршруты и Pydantic-модели", "Валидация и обработка ошибок", "Подключение к базе данных", "Автодокументация OpenAPI"],
      en: ["Routes and Pydantic models", "Validation and error handling", "Database access", "OpenAPI docs"],
    },
  },
  { name: "Flask", group: "backend", difficulty: 1, implies: ["Python"], related: ["FastAPI", "Django"] },
  { name: "Spring", aliases: ["spring boot", "springboot"], group: "backend", difficulty: 3, implies: ["Java"] },
  { name: ".NET", aliases: ["dotnet", "asp.net"], group: "backend", difficulty: 3, implies: ["C#"] },
  {
    name: "REST API",
    aliases: ["rest", "restful", "rest api", "api"],
    group: "backend",
    difficulty: 1,
    topics: {
      ru: ["HTTP-методы и коды ответов", "Проектирование ресурсов и URL", "JSON, валидация, ошибки", "Тестирование API в Postman"],
      en: ["HTTP methods and status codes", "Resource and URL design", "JSON, validation, errors", "Testing APIs with Postman"],
    },
  },
  { name: "GraphQL", group: "backend", difficulty: 2, related: ["REST API"] },

  // ---- Data
  {
    name: "SQL",
    aliases: ["sql-запросы", "sql запросы"],
    group: "data",
    difficulty: 1,
    topics: {
      ru: ["SELECT, WHERE, ORDER BY", "JOIN и связи между таблицами", "GROUP BY и агрегатные функции", "Подзапросы и оконные функции"],
      en: ["SELECT, WHERE, ORDER BY", "JOINs and table relations", "GROUP BY and aggregates", "Subqueries and window functions"],
    },
    project: { ru: "Аналитические запросы к учебной базе данных магазина", en: "Analytical queries over a sample shop database" },
  },
  { name: "PostgreSQL", aliases: ["postgres", "postgre", "psql"], group: "data", difficulty: 2, implies: ["SQL"], related: ["MySQL"] },
  { name: "MySQL", group: "data", difficulty: 1, implies: ["SQL"], related: ["PostgreSQL"] },
  { name: "MongoDB", aliases: ["mongo"], group: "data", difficulty: 2 },
  { name: "Redis", group: "data", difficulty: 2 },
  {
    name: "Pandas",
    group: "data",
    difficulty: 2,
    implies: ["Python"],
    topics: {
      ru: ["DataFrame и Series", "Очистка и фильтрация данных", "Группировки и сводные таблицы", "Визуализация результатов"],
      en: ["DataFrame and Series", "Cleaning and filtering data", "Grouping and pivot tables", "Visualising results"],
    },
  },
  { name: "NumPy", group: "data", difficulty: 2, implies: ["Python"] },
  {
    name: "Excel",
    aliases: ["ms excel", "microsoft excel", "эксель"],
    group: "business",
    difficulty: 1,
    related: ["Google Sheets"],
    topics: {
      ru: ["Формулы и ссылки", "ВПР/XLOOKUP и условные функции", "Сводные таблицы", "Диаграммы и оформление отчёта"],
      en: ["Formulas and references", "VLOOKUP/XLOOKUP and conditionals", "Pivot tables", "Charts and report layout"],
    },
  },
  { name: "Google Sheets", aliases: ["гугл таблицы"], group: "business", difficulty: 1, related: ["Excel"] },
  {
    name: "Power BI",
    aliases: ["powerbi"],
    group: "data",
    difficulty: 2,
    related: ["Tableau"],
    topics: {
      ru: ["Подключение и загрузка данных", "Power Query: очистка", "Модель данных и связи", "DAX-меры и дашборд"],
      en: ["Connecting and loading data", "Power Query cleaning", "Data model and relationships", "DAX measures and dashboard"],
    },
  },
  { name: "Tableau", group: "data", difficulty: 2, related: ["Power BI"] },
  { name: "Statistics", aliases: ["статистика", "математическая статистика"], group: "data", difficulty: 2 },
  { name: "Data Visualization", aliases: ["визуализация данных", "data viz"], group: "data", difficulty: 1 },

  // ---- ML / AI
  {
    name: "Machine Learning",
    aliases: ["ml", "машинное обучение"],
    group: "ml",
    difficulty: 3,
    topics: {
      ru: ["Постановка задачи: регрессия и классификация", "Подготовка признаков и разбиение выборки", "Модели scikit-learn", "Метрики качества и валидация"],
      en: ["Problem framing: regression and classification", "Feature preparation and splits", "scikit-learn models", "Metrics and validation"],
    },
  },
  { name: "scikit-learn", aliases: ["sklearn"], group: "ml", difficulty: 2, implies: ["Python"], related: ["Machine Learning"] },
  { name: "PyTorch", group: "ml", difficulty: 3, implies: ["Python"], related: ["TensorFlow", "Deep Learning"] },
  { name: "TensorFlow", group: "ml", difficulty: 3, implies: ["Python"], related: ["PyTorch", "Deep Learning"] },
  { name: "Deep Learning", aliases: ["глубокое обучение"], group: "ml", difficulty: 3, related: ["Machine Learning"] },
  { name: "NLP", aliases: ["обработка естественного языка"], group: "ml", difficulty: 3, related: ["Machine Learning"] },
  { name: "Computer Vision", aliases: ["компьютерное зрение", "cv"], group: "ml", difficulty: 3, related: ["Deep Learning"] },
  { name: "LLM", aliases: ["llms", "large language models", "prompt engineering"], group: "ml", difficulty: 2, related: ["NLP"] },

  // ---- DevOps / tools
  {
    name: "Git",
    aliases: ["github", "gitlab", "гит"],
    group: "tool",
    difficulty: 1,
    topics: {
      ru: ["Коммиты, ветки, история", "Слияние и разрешение конфликтов", "Работа с удалённым репозиторием", "Pull request и code review"],
      en: ["Commits, branches, history", "Merging and resolving conflicts", "Working with remotes", "Pull requests and code review"],
    },
  },
  {
    name: "Docker",
    aliases: ["докер", "dockerfile", "docker compose", "docker-compose"],
    group: "devops",
    difficulty: 2,
    related: ["Kubernetes"],
    topics: {
      ru: ["Контейнеры vs виртуальные машины, образы", "Dockerfile и сборка образа", "docker run, порты, переменные окружения", "Volumes и сети", "Docker Compose для нескольких сервисов"],
      en: ["Containers vs VMs, images", "Dockerfile and building images", "docker run, ports, env variables", "Volumes and networks", "Docker Compose for multi-service apps"],
    },
    project: { ru: "Контейнеризировать Python/Node-приложение с базой данных через Docker Compose", en: "Containerize a Python/Node app with a database using Docker Compose" },
  },
  { name: "Kubernetes", aliases: ["k8s"], group: "devops", difficulty: 3, related: ["Docker"] },
  {
    name: "Linux",
    aliases: ["линукс", "bash", "shell", "ubuntu"],
    group: "devops",
    difficulty: 1,
    topics: {
      ru: ["Файловая система и навигация", "Права доступа и пользователи", "Процессы, логи, пакеты", "Bash-скрипты"],
      en: ["Filesystem and navigation", "Permissions and users", "Processes, logs, packages", "Bash scripting"],
    },
  },
  { name: "CI/CD", aliases: ["ci cd", "github actions", "gitlab ci"], group: "devops", difficulty: 2, related: ["Docker", "Git"] },
  { name: "AWS", aliases: ["amazon web services"], group: "devops", difficulty: 3 },
  { name: "Networking", aliases: ["сети", "компьютерные сети", "tcp/ip"], group: "devops", difficulty: 2 },
  { name: "Postman", group: "qa", difficulty: 1, related: ["REST API"] },
  { name: "Jira", group: "tool", difficulty: 1 },

  // ---- Mobile
  { name: "Flutter", aliases: ["dart"], group: "mobile", difficulty: 2 },
  { name: "Android", group: "mobile", difficulty: 2, related: ["Kotlin"] },
  { name: "iOS", group: "mobile", difficulty: 2, related: ["Swift"] },
  { name: "React Native", group: "mobile", difficulty: 2, implies: ["React", "JavaScript"] },

  // ---- QA
  {
    name: "Manual Testing",
    aliases: ["ручное тестирование", "тестирование", "qa"],
    group: "qa",
    difficulty: 1,
    topics: {
      ru: ["Виды и уровни тестирования", "Тест-кейсы и чек-листы", "Баг-репорты и жизненный цикл дефекта", "Тест-дизайн: классы эквивалентности, граничные значения"],
      en: ["Testing types and levels", "Test cases and checklists", "Bug reports and defect lifecycle", "Test design: equivalence classes, boundaries"],
    },
  },
  { name: "Test Automation", aliases: ["автотесты", "автоматизация тестирования", "selenium", "pytest", "playwright"], group: "qa", difficulty: 2, related: ["Manual Testing"] },

  // ---- Security
  { name: "Cybersecurity", aliases: ["информационная безопасность", "кибербезопасность", "infosec"], group: "security", difficulty: 2, related: ["Networking", "Linux"] },
  { name: "OWASP", aliases: ["owasp top 10"], group: "security", difficulty: 2, related: ["Cybersecurity"] },

  // ---- Design
  {
    name: "Figma",
    aliases: ["фигма"],
    group: "design",
    difficulty: 1,
    topics: {
      ru: ["Фреймы, auto layout, компоненты", "Сетки, типографика, цвет", "Прототипирование сценариев", "Передача макетов разработчикам"],
      en: ["Frames, auto layout, components", "Grids, typography, colour", "Prototyping flows", "Developer hand-off"],
    },
  },
  { name: "UI/UX", aliases: ["ui", "ux", "ux/ui", "ui/ux design", "ux research", "пользовательский опыт"], group: "design", difficulty: 2, related: ["Figma"] },
  { name: "Adobe Photoshop", aliases: ["photoshop"], group: "design", difficulty: 1 },

  // ---- Business / product / marketing
  { name: "Business Analysis", aliases: ["бизнес-анализ", "бизнес анализ", "bpmn"], group: "business", difficulty: 2, related: ["SQL", "Excel"] },
  { name: "Financial Analysis", aliases: ["финансовый анализ", "финансовое моделирование", "financial modeling"], group: "business", difficulty: 2, related: ["Excel"] },
  { name: "Accounting", aliases: ["бухгалтерский учет", "бухучет", "1c", "1с", "мсфо", "ifrs"], group: "business", difficulty: 2 },
  { name: "Product Management", aliases: ["продакт-менеджмент", "управление продуктом"], group: "business", difficulty: 2 },
  { name: "Project Management", aliases: ["управление проектами", "agile", "scrum"], group: "business", difficulty: 2 },
  { name: "Digital Marketing", aliases: ["digital-маркетинг", "интернет-маркетинг", "smm", "таргетированная реклама", "таргет"], group: "marketing", difficulty: 1 },
  { name: "Content Writing", aliases: ["копирайтинг", "copywriting", "контент"], group: "marketing", difficulty: 1 },
  { name: "Google Analytics", aliases: ["ga4", "веб-аналитика"], group: "marketing", difficulty: 1 },
  { name: "SEO", group: "marketing", difficulty: 1 },
  { name: "HR", aliases: ["рекрутинг", "recruiting", "подбор персонала"], group: "business", difficulty: 1 },

  // ---- Soft skills
  { name: "Communication", aliases: ["коммуникабельность", "коммуникация", "коммуникативные навыки"], group: "soft", difficulty: 1 },
  { name: "Teamwork", aliases: ["работа в команде", "командная работа"], group: "soft", difficulty: 1 },
  { name: "Problem Solving", aliases: ["решение проблем", "аналитическое мышление", "analytical thinking"], group: "soft", difficulty: 1 },
  { name: "Time Management", aliases: ["тайм-менеджмент", "управление временем"], group: "soft", difficulty: 1 },
  { name: "Presentation", aliases: ["презентации", "публичные выступления", "public speaking"], group: "soft", difficulty: 1 },
];

/* ------------------------------------------------------------------ */

const byKey = new Map<string, SkillDef>();
for (const s of SKILLS) {
  byKey.set(s.name.toLowerCase(), s);
  for (const a of s.aliases ?? []) byKey.set(a.toLowerCase(), s);
}

/** Clean up a raw skill string: trim, collapse whitespace, strip bullets. */
function clean(raw: string): string {
  return raw
    .replace(/^[\s•\-–—*·.,;:]+|[\s•\-–—*·,;:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Map any raw skill string to its canonical name (or a cleaned custom name). */
export function canonicalSkill(raw: string): string {
  const c = clean(raw);
  if (!c) return "";
  const def = byKey.get(c.toLowerCase());
  if (def) return def.name;
  // strict aliases (case sensitive)
  for (const s of SKILLS) if (s.strictAliases?.includes(c)) return s.name;
  return c;
}

export function getSkill(name: string): SkillDef | undefined {
  return byKey.get(canonicalSkill(name).toLowerCase());
}

/** Canonicalise and de-duplicate a list of skills, preserving order. */
export function normalizeSkills(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const c = canonicalSkill(raw);
    const k = c.toLowerCase();
    if (!c || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}

/** All skills a student effectively has, including implied ones (transitively). */
export function expandWithImplied(skills: readonly string[]): Set<string> {
  const result = new Set<string>();
  const stack = normalizeSkills(skills);
  while (stack.length) {
    const s = stack.pop()!;
    const k = s.toLowerCase();
    if (result.has(k)) continue;
    result.add(k);
    for (const imp of getSkill(s)?.implies ?? []) stack.push(imp);
  }
  return result;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface Pattern {
  re: RegExp;
  skill: string;
}

let patterns: Pattern[] | null = null;
function getPatterns(): Pattern[] {
  if (patterns) return patterns;
  const out: Pattern[] = [];
  const boundaryL = "(?<![\\p{L}\\p{N}+#.])";
  const boundaryR = "(?![\\p{L}\\p{N}+#]|\\.[\\p{L}])";
  for (const s of SKILLS) {
    const terms = [s.name, ...(s.aliases ?? [])].filter((t) => t.length > 1 || /[+#]/.test(t));
    // very short generic aliases cause false positives in free text
    const safe = terms.filter(
      (t) =>
        !s.strictAliases?.includes(t) &&
        !["api", "next", "node", "ui", "ux", "cv", "ml", "qa", "rest", "ts", "js", "контент", "тестирование", "сети", "c", "r", "go"].includes(t.toLowerCase()),
    );
    if (safe.length) {
      out.push({ re: new RegExp(`${boundaryL}(?:${safe.map(escapeRe).join("|")})${boundaryR}`, "iu"), skill: s.name });
    }
    for (const strict of s.strictAliases ?? []) {
      if (strict === s.name && strict.length <= 2) {
        // "Go"/"R"/"C" must look like a list item, e.g. "Python, Go, SQL"
        out.push({ re: new RegExp(`(?:^|[,;:/(\\s])${escapeRe(strict)}(?=\\s*(?:[,;)/]|$|\\n))`, "mu"), skill: s.name });
      }
    }
  }
  // explicit short tokens that are reliable when uppercase
  out.push({ re: /(?<![\p{L}])(?:JS)(?![\p{L}])/u, skill: "JavaScript" });
  out.push({ re: /(?<![\p{L}])(?:TS)(?![\p{L}])/u, skill: "TypeScript" });
  out.push({ re: /(?<![\p{L}])(?:ML)(?![\p{L}])/u, skill: "Machine Learning" });
  out.push({ re: /(?<![\p{L}])(?:QA)(?![\p{L}])/u, skill: "Manual Testing" });
  out.push({ re: /(?<![\p{L}])(?:UI|UX)(?![\p{L}])/u, skill: "UI/UX" });
  out.push({ re: /(?<![\p{L}])REST(?![\p{L}])/u, skill: "REST API" });
  out.push({ re: /(?<![\p{L}])API(?![\p{L}])/u, skill: "REST API" });
  out.push({ re: /(?<![\p{L}.])Node(?![\p{L}])/u, skill: "Node.js" });
  patterns = out;
  return out;
}

/**
 * Detect known skills that are literally present in text.
 * Returns canonical names in order of first appearance.
 */
export function detectSkills(text: string, opts: { includeSoft?: boolean } = {}): string[] {
  const hits: { skill: string; index: number }[] = [];
  for (const p of getPatterns()) {
    const m = p.re.exec(text);
    if (m) hits.push({ skill: p.skill, index: m.index });
  }
  hits.sort((a, b) => a.index - b.index);
  const out = normalizeSkills(hits.map((h) => h.skill));
  return opts.includeSoft ? out : out.filter((s) => getSkill(s)?.group !== "soft");
}

/** True if a canonical skill (or one of its aliases) appears in the text. */
export function skillAppearsIn(skill: string, text: string): boolean {
  const canon = canonicalSkill(skill);
  if (detectSkills(text, { includeSoft: true }).some((s) => s.toLowerCase() === canon.toLowerCase())) return true;
  // Known short aliases must obey the detector's case/boundary rules.
  if (getSkill(canon) || !canon) return false;
  return new RegExp(`(?<![\\p{L}\\p{N}+#.])${escapeRe(canon)}(?![\\p{L}\\p{N}+#]|\\.[\\p{L}])`, "iu").test(text);
}

export function isSoftSkill(name: string): boolean {
  return getSkill(name)?.group === "soft";
}

/** Popular skills for autocomplete. */
export const SKILL_SUGGESTIONS = SKILLS.filter((s) => s.group !== "soft").map((s) => s.name);
export const SOFT_SKILL_SUGGESTIONS = SKILLS.filter((s) => s.group === "soft").map((s) => s.name);
