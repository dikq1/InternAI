/**
 * Mock interview engine (deterministic part).
 *
 * The plan is built from the internship's required skills with progressive
 * difficulty, framed by behavioral questions. Answers are evaluated against
 * visible concept rubrics. Gemini (see ./ai.ts) can replace the questions and
 * evaluations; this module is the clearly-labelled scripted fallback.
 *
 * Nothing here predicts hiring outcomes.
 */
import { canonicalSkill } from "../skills/taxonomy";
import type { Internship, Locale } from "../types";
import { lessonsForSkill } from "./content";
import { criteriaMet } from "./quiz";
import type { AnswerEvaluation, Criterion, InterviewQuestion, InterviewSession, InterviewSummary, InterviewTurn, LearningState } from "./types";

type Lang = "ru" | "en";
const lang = (l: Locale): Lang => (l === "en" ? "en" : "ru");

interface BankItem {
  topic: string;
  difficulty: 1 | 2 | 3;
  text: Record<Lang, string>;
  followUp: Record<Lang, string>;
  concepts: { label: Record<Lang, string>; keywords: string[] }[];
}

const c = (ru: string, en: string, keywords: string[]) => ({ label: { ru, en }, keywords });

const BANK: Record<string, BankItem[]> = {
  Docker: [
    {
      topic: "containers-images",
      difficulty: 1,
      text: { ru: "Чем образ Docker отличается от контейнера?", en: "How does a Docker image differ from a container?" },
      followUp: { ru: "Сколько контейнеров можно запустить из одного образа и что у них общего?", en: "How many containers can you start from one image, and what do they share?" },
      concepts: [
        c("Образ — неизменяемый шаблон", "An image is an immutable template", ["шаблон", "template", "неизмен", "immutable", "read-only", "только для чтения", "рецепт", "blueprint"]),
        c("Контейнер — запущенный экземпляр образа", "A container is a running instance", ["экземпляр", "instance", "запущен", "running", "процесс", "process"]),
        c("Из одного образа можно запустить много контейнеров", "Many containers from one image", ["много", "несколько", "many", "multiple", "любое количество"]),
      ],
    },
    {
      topic: "dockerfile",
      difficulty: 2,
      text: { ru: "Как бы вы написали Dockerfile для Python-API и почему важен порядок инструкций?", en: "How would you write a Dockerfile for a Python API, and why does instruction order matter?" },
      followUp: { ru: "Что произойдёт с кэшем сборки, если скопировать весь код до установки зависимостей?", en: "What happens to the build cache if you copy all code before installing dependencies?" },
      concepts: [
        c("Базовый образ (FROM python)", "Base image (FROM python)", ["from python", "from node", "базов", "base image"]),
        c("Зависимости ставятся до копирования кода", "Dependencies before code", ["requirements", "зависимост", "dependenc", "pip install"]),
        c("Кэш слоёв ускоряет пересборку", "Layer cache speeds up rebuilds", ["кэш", "кеш", "cache", "слой", "layer"]),
        c("Команда запуска (CMD)", "Start command (CMD)", ["cmd", "entrypoint"]),
      ],
    },
    {
      topic: "compose",
      difficulty: 3,
      text: { ru: "API в Docker Compose не может подключиться к PostgreSQL в соседнем контейнере. Как будете искать причину?", en: "An API in Docker Compose cannot connect to PostgreSQL in another container. How do you troubleshoot it?" },
      followUp: { ru: "Почему строка подключения с localhost не работает между контейнерами?", en: "Why does a connection string with localhost fail between containers?" },
      concepts: [
        c("Хост — имя сервиса, а не localhost", "Host is the service name, not localhost", ["имя сервиса", "service name", "localhost", "db"]),
        c("Проверка логов (docker compose logs)", "Check logs (docker compose logs)", ["лог", "log"]),
        c("Готовность базы: healthcheck / depends_on", "Database readiness: healthcheck / depends_on", ["healthcheck", "depends_on", "готов", "ready"]),
        c("Сеть и порты", "Network and ports", ["сеть", "network", "порт", "port", "5432"]),
      ],
    },
  ],
  Python: [
    {
      topic: "python-collections",
      difficulty: 1,
      text: { ru: "Чем список (list) отличается от кортежа (tuple) в Python?", en: "How does a list differ from a tuple in Python?" },
      followUp: { ru: "Когда кортеж удобнее списка?", en: "When is a tuple more convenient than a list?" },
      concepts: [
        c("list изменяемый, tuple — нет", "list is mutable, tuple is not", ["изменя", "mutable", "immutable", "неизменя"]),
        c("tuple можно использовать как ключ словаря", "tuple can be a dict key", ["ключ", "key", "хеш", "hash"]),
        c("Синтаксис: [] и ()", "Syntax: [] and ()", ["[]", "()", "скобк", "bracket", "parenthes"]),
      ],
    },
    {
      topic: "python-errors",
      difficulty: 2,
      text: { ru: "Как в Python обрабатывать ошибки при чтении файла или обращении к API?", en: "How do you handle errors in Python when reading a file or calling an API?" },
      followUp: { ru: "Почему плохо писать голый except: без типа исключения?", en: "Why is a bare except: without an exception type a bad idea?" },
      concepts: [
        c("try / except", "try / except", ["try", "except"]),
        c("Конкретные типы исключений", "Specific exception types", ["filenotfounderror", "valueerror", "конкретн", "specific", "тип исключ", "exception type", "keyerror", "timeout"]),
        c("finally или with для освобождения ресурсов", "finally or with to release resources", ["finally", "with "]),
      ],
    },
    {
      topic: "python-api",
      difficulty: 3,
      text: { ru: "Как бы вы спроектировали простой REST-эндпоинт на Python для получения списка задач?", en: "How would you design a simple Python REST endpoint that returns a list of tasks?" },
      followUp: { ru: "Какие HTTP-коды ответа вы бы вернули при успехе и при ошибке?", en: "Which HTTP status codes would you return on success and on error?" },
      concepts: [
        c("Фреймворк (FastAPI / Flask / Django)", "Framework (FastAPI / Flask / Django)", ["fastapi", "flask", "django"]),
        c("HTTP-метод GET и путь", "GET method and route", [" get ", "get /", "get-", "/tasks", "маршрут", "route", "путь", "endpoint"]),
        c("Ответ в JSON", "JSON response", ["json"]),
        c("Коды ответа (200, 404, 500)", "Status codes (200, 404, 500)", ["200", "404", "400", "500", "статус", "status"]),
      ],
    },
  ],
  SQL: [
    {
      topic: "sql-joins",
      difficulty: 1,
      text: { ru: "Чем INNER JOIN отличается от LEFT JOIN?", en: "How does INNER JOIN differ from LEFT JOIN?" },
      followUp: { ru: "Что будет в столбцах правой таблицы для строк без пары при LEFT JOIN?", en: "With LEFT JOIN, what is in the right table's columns for rows without a match?" },
      concepts: [
        c("INNER — только совпадающие строки", "INNER returns only matching rows", ["совпад", "match", "обеих", "both", "пересеч"]),
        c("LEFT — все строки левой таблицы", "LEFT keeps all rows of the left table", ["все строки лев", "всех строк лев", "левой", "left table", "all rows"]),
        c("NULL для строк без пары", "NULL for rows without a match", ["null"]),
      ],
    },
    {
      topic: "sql-aggregation",
      difficulty: 2,
      text: { ru: "Как посчитать количество заказов по каждому клиенту и оставить только тех, у кого больше 5 заказов?", en: "How do you count orders per customer and keep only customers with more than 5 orders?" },
      followUp: { ru: "Почему здесь нужен HAVING, а не WHERE?", en: "Why do you need HAVING here rather than WHERE?" },
      concepts: [
        c("COUNT", "COUNT", ["count"]),
        c("GROUP BY клиенту", "GROUP BY customer", ["group by"]),
        c("HAVING для условия на агрегат", "HAVING filters aggregates", ["having"]),
      ],
    },
    {
      topic: "sql-performance",
      difficulty: 3,
      text: { ru: "Запрос к большой таблице стал работать медленно. Что вы проверите?", en: "A query on a large table became slow. What would you check?" },
      followUp: { ru: "Как понять, использует ли запрос индекс?", en: "How do you tell whether a query uses an index?" },
      concepts: [
        c("Индексы", "Indexes", ["индекс", "index"]),
        c("План запроса (EXPLAIN)", "Query plan (EXPLAIN)", ["explain", "план"]),
        c("Выбирать только нужные столбцы и строки", "Select only needed columns and rows", ["select *", "нужные", "лимит", "limit", "where", "фильтр"]),
      ],
    },
  ],
  Git: [
    {
      topic: "git-basics",
      difficulty: 1,
      text: { ru: "Чем git commit отличается от git push?", en: "How does git commit differ from git push?" },
      followUp: { ru: "Где хранятся коммиты, пока вы не сделали push?", en: "Where do commits live before you push?" },
      concepts: [
        c("commit сохраняет изменения локально", "commit saves changes locally", ["локальн", "local", "у себя", "на компьютер"]),
        c("push отправляет коммиты в удалённый репозиторий", "push sends commits to the remote", ["удалён", "remote", "github", "сервер", "origin"]),
      ],
    },
    {
      topic: "git-branches",
      difficulty: 2,
      text: { ru: "Как вы работаете с ветками, когда над проектом трудится несколько человек?", en: "How do you work with branches when several people work on a project?" },
      followUp: { ru: "Что вы делаете, если при слиянии возник конфликт?", en: "What do you do when a merge conflict happens?" },
      concepts: [
        c("Отдельная ветка на задачу", "One branch per task", ["ветк", "branch", "feature"]),
        c("Pull request и ревью", "Pull request and review", ["pull request", " pr ", " pr,", "пулл-реквест", "ревью", "review", "merge request"]),
        c("Регулярно подтягивать main (pull / rebase)", "Regularly update from main (pull / rebase)", ["pull", "rebase", "fetch", "обнов"]),
        c("Разрешение конфликтов", "Resolving conflicts", ["конфликт", "conflict"]),
      ],
    },
  ],
};

const BEHAVIORAL: BankItem[] = [
  {
    topic: "motivation",
    difficulty: 1,
    text: { ru: "Расскажите о себе и почему вам интересна эта стажировка.", en: "Tell me about yourself and why this internship interests you." },
    followUp: { ru: "Какой навык вы больше всего хотите развить на этой стажировке?", en: "Which skill do you most want to develop during this internship?" },
    concepts: [
      c("Учёба или опыт", "Studies or experience", ["учусь", "студент", "курс", "университет", "student", "study", "university", "опыт", "experience"]),
      c("Связь с требованиями стажировки", "Link to the internship requirements", ["стажировк", "internship", "команд", "team", "компани", "company", "задач"]),
      c("Конкретный пример или проект", "A concrete example or project", ["проект", "project", "сделал", "сделала", "built", "made", "разработал", "developed"]),
    ],
  },
  {
    topic: "challenge",
    difficulty: 2,
    text: { ru: "Расскажите о сложной задаче, которую вы решили. Что было сложным и что вы сделали?", en: "Tell me about a difficult problem you solved. What was hard and what did you do?" },
    followUp: { ru: "Чему вы научились на этой задаче и что бы сделали иначе?", en: "What did you learn from it, and what would you do differently?" },
    concepts: [
      c("Ситуация и задача", "Situation and task", ["задач", "ситуац", "проблем", "task", "problem", "situation"]),
      c("Ваши конкретные действия", "Your concrete actions", ["я сделал", "я сделала", "я нашёл", "я нашел", "я решил", "я решила", "i did", "i found", "i decided", "i built"]),
      c("Результат", "Result", ["результат", "в итоге", "получилось", "result", "outcome", "as a result"]),
      c("Вывод / чему научились", "Lesson learned", ["научил", "понял", "поняла", "learned", "learnt", "вывод"]),
    ],
  },
];

function toQuestion(item: BankItem, id: string, kind: "technical" | "behavioral", skill: string | null, l: Lang): InterviewQuestion {
  return {
    id,
    kind,
    skill,
    topic: item.topic,
    difficulty: item.difficulty,
    text: item.text[l],
    followUp: item.followUp[l],
    concepts: item.concepts.map((x) => ({ label: x.label[l], keywords: x.keywords })),
  };
}

function genericTechnical(skill: string, l: Lang, difficulty: 1 | 2 | 3): BankItem {
  return {
    topic: `${skill.toLowerCase()}-experience`,
    difficulty,
    text: {
      ru: `Расскажите, как вы использовали ${skill} или как бы применили его в задачах этой стажировки.`,
      en: `Tell me how you have used ${skill}, or how you would apply it to this internship's tasks.`,
    },
    followUp: { ru: `Приведите конкретный пример задачи, которую решает ${skill}.`, en: `Give a concrete example of a problem ${skill} solves.` },
    concepts: [
      c(`Упоминает ${skill}`, `Mentions ${skill}`, [skill.toLowerCase()]),
      c("Конкретный пример или проект", "A concrete example or project", ["проект", "project", "пример", "example", "задач", "task"]),
      c("Результат или вывод", "Result or takeaway", ["результат", "получил", "в итоге", "result", "outcome", "learned", "научил"]),
    ],
  };
}

export function hasScriptedQuestions(skill: string): boolean {
  return !!BANK[canonicalSkill(skill)];
}

/**
 * Plan: 1 behavioral warm-up, up to 4 technical questions (missing skills
 * first, difficulty rising), 1 behavioral closing question.
 */
export function buildInterviewPlan(internship: Pick<Internship, "requiredSkills" | "preferredSkills">, focusSkills: string[], locale: Locale): InterviewQuestion[] {
  const l = lang(locale);
  const skills: string[] = [];
  for (const s of [...focusSkills, ...internship.requiredSkills, ...internship.preferredSkills]) {
    const n = canonicalSkill(s);
    if (!skills.includes(n)) skills.push(n);
  }
  const technical: InterviewQuestion[] = [];
  const used = new Map<string, number>();
  // walk difficulty levels so the interview gets harder over time
  for (const difficulty of [1, 2, 3] as const) {
    for (const s of skills) {
      if (technical.length >= 4) break;
      const bank = BANK[s];
      const item = bank ? bank.find((b) => b.difficulty === difficulty) : difficulty === 2 && (used.get(s) ?? 0) === 0 ? genericTechnical(s, l, 2) : undefined;
      if (!item) continue;
      // at most two questions per skill so more skills get covered
      if ((used.get(s) ?? 0) >= 2) continue;
      used.set(s, (used.get(s) ?? 0) + 1);
      technical.push(toQuestion(item, `q-${s}-${difficulty}`, "technical", s, l));
    }
  }
  return [toQuestion(BEHAVIORAL[0], "q-intro", "behavioral", null, l), ...technical, toQuestion(BEHAVIORAL[1], "q-challenge", "behavioral", null, l)];
}

/** Rubric evaluation used when Gemini is unavailable. */
export function evaluateAnswerDeterministic(q: Pick<InterviewQuestion, "concepts">, answer: string, locale: Locale): AnswerEvaluation {
  const l = lang(locale);
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const covered = words === 0 ? [] : criteriaMet(answer, q.concepts as Criterion[]);
  const missing = q.concepts.map((x) => x.label).filter((x) => !covered.includes(x));
  const ratio = q.concepts.length ? covered.length / q.concepts.length : 0;
  let score: AnswerEvaluation["score"] = ratio >= 0.75 ? 3 : ratio >= 0.5 ? 2 : ratio > 0 ? 1 : 0;
  // very short answers cannot be "strong" even if they hit keywords
  if (words < 12 && score > 1) score = (score - 1) as AnswerEvaluation["score"];
  const feedback =
    words === 0
      ? l === "en" ? "No answer was given." : "Ответ не дан."
      : missing.length === 0
        ? l === "en" ? "Your answer covers all the key points of the rubric." : "Ответ покрывает все ключевые пункты критериев."
        : l === "en"
          ? `Covered: ${covered.length}/${q.concepts.length} key points. To strengthen the answer, add: ${missing.join("; ")}.`
          : `Раскрыто ключевых пунктов: ${covered.length} из ${q.concepts.length}. Чтобы усилить ответ, добавьте: ${missing.join("; ")}.`;
  return { score, covered, missing, feedback: words > 0 && words < 12 ? `${feedback} ${l === "en" ? "Try to answer in more detail, with an example." : "Постарайтесь ответить подробнее, с примером."}` : feedback };
}

export const MAX_TURNS = 8;

/**
 * Next question: a follow-up for a weak answer (once per question), otherwise
 * the next planned question. null = interview finished.
 */
export function nextInterviewQuestion(session: Pick<InterviewSession, "plan" | "turns">): { question: InterviewQuestion; isFollowUp: boolean } | null {
  if (session.turns.length >= MAX_TURNS) return null;
  const last = session.turns[session.turns.length - 1];
  if (last && !last.isFollowUp && last.evaluation.score <= 1 && last.question.followUp && last.answer.trim()) {
    return {
      question: { ...last.question, id: `${last.question.id}-fu`, text: last.question.followUp, followUp: undefined, difficulty: Math.max(1, last.question.difficulty - 1) as 1 | 2 | 3 },
      isFollowUp: true,
    };
  }
  const asked = new Set(session.turns.filter((t) => !t.isFollowUp).map((t) => t.question.id));
  const next = session.plan.find((q) => !asked.has(q.id));
  return next ? { question: next, isFollowUp: false } : null;
}

/** Final summary; recommended lessons come from the lesson library. */
export function summarizeInterview(turns: InterviewTurn[], state: Pick<LearningState, "paths">, locale: Locale): InterviewSummary {
  const l = lang(locale);
  const byTopic = new Map<string, { label: string; skill: string | null; best: number }>();
  for (const t of turns) {
    const key = t.question.topic;
    const prev = byTopic.get(key);
    // label with the main question (not the follow-up) so students recognise the topic
    const text = t.isFollowUp && prev ? null : t.question.text;
    const short = text && text.length > 90 ? `${text.slice(0, 87).trimEnd()}…` : text;
    const label = prev?.label ?? (t.question.skill ? `${t.question.skill} — ${short}` : (short ?? key));
    byTopic.set(key, { label, skill: t.question.skill, best: Math.max(prev?.best ?? 0, t.evaluation.score) });
  }
  const strong = [...byTopic.values()].filter((x) => x.best >= 2).map((x) => x.label);
  const weak = [...byTopic.values()].filter((x) => x.best < 2);
  const improve = weak.map((x) => x.label);
  const missingConcepts = [...new Set(turns.filter((t) => t.evaluation.score < 2).flatMap((t) => t.evaluation.missing))].slice(0, 8);

  const weakSkills = [...new Set(weak.map((x) => x.skill).filter((s): s is string => !!s))];
  const recommended: { id: string; title: string }[] = [];
  for (const s of weakSkills) {
    const inPath = state.paths.flatMap((p) => p.lessons).find((x) => canonicalSkill(x.skill) === canonicalSkill(s));
    const ref = inPath ?? lessonsForSkill(s, "none", locale)[0];
    if (ref && !recommended.some((r) => r.id === ref.id)) recommended.push({ id: ref.id, title: ref.title });
  }
  const scores: number[] = turns.map((t) => t.evaluation.score);
  const averageScore = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
  const nextPractice = weakSkills.length
    ? l === "en"
      ? `Review ${weakSkills.join(", ")}, then repeat the interview focusing on these topics.`
      : `Повторите ${weakSkills.join(", ")}, затем пройдите собеседование ещё раз с фокусом на этих темах.`
    : improve.length
      ? l === "en" ? "Practise structured answers (situation → actions → result) and repeat the interview." : "Потренируйте структурированные ответы (ситуация → действия → результат) и повторите собеседование."
      : l === "en" ? "Try a harder session or another internship to keep practising." : "Попробуйте сессию посложнее или другую стажировку, чтобы продолжить практику.";
  return { strong, improve, missingConcepts, recommendedLessons: recommended.slice(0, 4), nextPractice, averageScore };
}
