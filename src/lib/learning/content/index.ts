/**
 * Lesson library: curated demo lessons + outline lessons for any skill.
 * Lesson ids are deterministic (`<skill-slug>-<n>`) so progress is shared
 * between learning paths that include the same lesson.
 */
import { resourcesFor } from "../../roadmap/resources";
import { canonicalSkill, getSkill } from "../../skills/taxonomy";
import type { Locale } from "../../types";
import type { KnowledgeLevel, Lesson, PathLessonRef } from "../types";
import { DOCKER_OUTLINE, curatedDockerLesson } from "./docker";

type Lang = "ru" | "en";
const lang = (l: Locale): Lang => (l === "en" ? "en" : "ru");

export function skillSlug(skill: string): string {
  return (
    canonicalSkill(skill)
      .toLowerCase()
      .replace(/\+/g, "p")
      .replace(/#/g, "sharp")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "skill"
  );
}

/** Curated, team-written lesson for this id (demo content), if any. */
export function curatedLesson(id: string, locale: Locale): Lesson | null {
  return curatedDockerLesson(id, lang(locale));
}

export function hasCuratedContent(skill: string): boolean {
  return canonicalSkill(skill) === "Docker";
}

const GENERIC_TOPICS: Record<Lang, (s: string) => string[]> = {
  ru: (s) => [`${s}: ключевые понятия`, `${s}: первые практические шаги`, `${s}: типовые задачи и лучшие практики`],
  en: (s) => [`${s}: core concepts`, `${s}: first practical steps`, `${s}: common tasks and best practices`],
};

/** How many lessons a skill gets for a given starting level. */
export function lessonCountFor(level: KnowledgeLevel): number {
  return level === "none" ? 3 : level === "basic" ? 2 : 1;
}

/**
 * Lessons for a skill. Students who already know the basics skip the
 * introductory lessons (they start later in the sequence).
 */
export function lessonsForSkill(skill: string, level: KnowledgeLevel, locale: Locale): Omit<PathLessonRef, "week" | "required">[] {
  const name = canonicalSkill(skill);
  const count = lessonCountFor(level);
  if (name === "Docker") {
    return DOCKER_OUTLINE.slice(DOCKER_OUTLINE.length - count).map((d) => ({ id: d.id, skill: name, topic: d.topic, title: d.title[lang(locale)] }));
  }
  const def = getSkill(name);
  const topics = def?.topics ? (lang(locale) === "en" ? def.topics.en : def.topics.ru) : GENERIC_TOPICS[lang(locale)](name);
  // group taxonomy topics into exactly 3 lessons, then keep the last `count`
  const groups: string[][] = [[], [], []];
  topics.forEach((t, i) => groups[Math.min(2, Math.floor((i * 3) / topics.length))].push(t));
  const slug = skillSlug(name);
  return groups
    .map((g, i) => ({ id: `${slug}-${i + 1}`, skill: name, topic: `${slug}-${i + 1}`, title: `${name}: ${g.join(", ") || GENERIC_TOPICS[lang(locale)](name)[i]}` }))
    .slice(3 - count);
}

/**
 * Template lesson used when there is no curated content and Gemini is not
 * available. It structures self-study around verified resources, but has no
 * teaching text or quiz — the UI labels it as an outline.
 */
export function outlineLesson(ref: Pick<PathLessonRef, "id" | "skill" | "topic" | "title">, locale: Locale, next: Lesson["next"] = null): Lesson {
  const x = (ru: string, en: string) => (lang(locale) === "en" ? en : ru);
  const subject = ref.title.includes(":") ? ref.title.split(":").slice(1).join(":").trim() : ref.title;
  return {
    id: ref.id,
    skill: ref.skill,
    topic: ref.topic,
    title: ref.title,
    locale,
    level: "basic",
    objectives: subject.split(/,\s*/).slice(0, 4).map((t) => x(`Разобраться: ${t}`, `Understand: ${t}`)),
    explanation: [
      x(
        `Для этого урока ещё нет проверенного учебного текста, а ИИ сейчас недоступен. Это план самостоятельного изучения темы «${subject}».`,
        `There is no verified lesson text for this topic yet and AI is unavailable right now. This is a self-study plan for “${subject}”.`,
      ),
      x(
        "Изучите каждую цель по официальной документации, запишите своими словами главное и выполните практическое задание ниже.",
        "Study each objective in the official documentation, write down the key points in your own words and complete the practice task below.",
      ),
    ],
    simpler: x(
      `Начните с самого простого примера по теме «${subject}» из официальной документации и повторите его у себя шаг за шагом.`,
      `Start with the simplest example about “${subject}” in the official documentation and reproduce it step by step.`,
    ),
    codeExamples: [],
    exercise: {
      prompt: x(
        `Сделайте небольшой пример, который показывает тему «${subject}», и опишите своими словами: что вы сделали, какой получили результат и что было непонятно.`,
        `Build a small example that demonstrates “${subject}” and describe in your own words what you did, what result you got and what was unclear.`,
      ),
      hints: [
        x("Сформулируйте, какую задачу решает эта тема.", "State which problem this topic solves."),
        x("Найдите минимальный пример в официальной документации.", "Find a minimal example in the official documentation."),
      ],
      solution: x("У этого задания нет единственного решения — сверьтесь с официальной документацией.", "This task has no single solution — check it against the official documentation."),
      criteria: [],
    },
    takeaways: [],
    quiz: [],
    extraPractice: [],
    next,
    resources: resourcesFor(ref.skill),
    engine: "outline",
  };
}

export function lessonCacheKey(id: string, locale: Locale): string {
  return `${id}:${locale}`;
}
