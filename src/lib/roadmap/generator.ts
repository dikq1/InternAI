/**
 * Deterministic learning-roadmap generator.
 * Input: prioritised missing skills + target internship + available time.
 * Output: N weekly blocks with goal, topics, assignments, checklist, outcome.
 */
import { getSkill, type LocalizedList } from "../skills/taxonomy";
import type { Locale, Roadmap, RoadmapWeek, StudentProfile } from "../types";
import { resourcesFor } from "./resources";

export interface RoadmapInput {
  id: string;
  skills: string[];
  targetTitle: string;
  internshipId: string | null;
  weeks?: number;
  hoursPerWeek?: number;
  experienceLevel?: StudentProfile["experienceLevel"];
  locale: Locale;
  createdAt?: string;
}

type L = "ru" | "kk" | "en";

const TXT = {
  goalBasics: { ru: (s: string) => `Освоить основы ${s}`, kk: (s: string) => `${s} негіздерін меңгеру`, en: (s: string) => `Learn ${s} fundamentals` },
  goalPractice: { ru: (s: string) => `Закрепить ${s} на практике`, kk: (s: string) => `${s} дағдысын тәжірибеде бекіту`, en: (s: string) => `Practice ${s} hands-on` },
  goalCombo: { ru: (s: string) => `Изучить: ${s}`, kk: (s: string) => `Үйрену: ${s}`, en: (s: string) => `Study: ${s}` },
  goalCapstone: { ru: (t: string) => `Применить навыки в проекте под «${t}»`, kk: (t: string) => `«${t}» үшін жобада дағдыларды қолдану`, en: (t: string) => `Apply your skills in a project for “${t}”` },
  goalPolish: { ru: "Подготовить портфолио и отклик", kk: "Портфолио мен өтінімді дайындау", en: "Prepare portfolio and application" },
  genericTopics: {
    ru: (s: string) => [`Ключевые понятия ${s}`, `Установка и первые шаги в ${s}`, `Типовые задачи и лучшие практики ${s}`, `Мини-проект с ${s}`],
    kk: (s: string) => [`${s} негізгі ұғымдары`, `${s} орнату және алғашқы қадамдар`, `${s} типтік тапсырмалары мен үздік тәжірибелері`, `${s} көмегімен шағын жоба`],
    en: (s: string) => [`${s} core concepts`, `Setting up ${s} and first steps`, `Typical ${s} tasks and best practices`, `Mini project with ${s}`],
  },
  fundamentals: { ru: "Повторить базу: как устроен проект, терминал, Git", kk: "Негіздерді қайталау: жоба құрылымы, терминал, Git", en: "Refresh the basics: project layout, terminal, Git" },
  exercise: { ru: (t: string) => `Практика по теме «${t}»: 3–5 небольших упражнений`, kk: (t: string) => `«${t}» тақырыбы бойынша тәжірибе: 3–5 шағын жаттығу`, en: (t: string) => `Practice “${t}”: 3–5 small exercises` },
  notes: { ru: (s: string) => `Сделать конспект-шпаргалку по ${s}`, kk: (s: string) => `${s} бойынша қысқаша конспект жасау`, en: (s: string) => `Write a one-page cheat sheet for ${s}` },
  study: { ru: (t: string) => `Разобрать: ${t}`, kk: (t: string) => `Талдау: ${t}`, en: (t: string) => `Study: ${t}` },
  outcomeBasics: { ru: (s: string) => `Вы понимаете ключевые идеи ${s} и можете выполнить базовые задачи.`, kk: (s: string) => `Сіз ${s} негізгі идеяларын түсінесіз және базалық тапсырмаларды орындай аласыз.`, en: (s: string) => `You understand the core ideas of ${s} and can complete basic tasks.` },
  outcomePractice: { ru: (s: string) => `Вы уверенно применяете ${s} в небольших задачах.`, kk: (s: string) => `Сіз ${s} шағын тапсырмаларда сенімді қолданасыз.`, en: (s: string) => `You can confidently apply ${s} to small tasks.` },
  capTopics: {
    ru: ["Постановка задачи и структура проекта", "Объединение изученных навыков", "README и инструкция по запуску", "Подготовка к рассказу о проекте на собеседовании"],
    kk: ["Мәселені қою және жоба құрылымы", "Үйренген дағдыларды біріктіру", "README және іске қосу нұсқаулығы", "Сұхбатта жоба туралы айтуға дайындық"],
    en: ["Problem statement and project structure", "Combining the skills you learned", "README and run instructions", "Preparing to present the project in an interview"],
  },
  capAssign: { ru: (s: string) => `Сделать проект: ${s}`, kk: (s: string) => `Жоба жасау: ${s}`, en: (s: string) => `Build a project: ${s}` },
  capGeneric: { ru: (s: string) => `небольшое приложение, использующее ${s}`, kk: (s: string) => `${s} қолданатын шағын қосымша`, en: (s: string) => `a small app that uses ${s}` },
  capChecklist: {
    ru: ["Опубликовать код в репозитории", "Написать README с описанием и скриншотами", "Добавить проект и новые навыки в резюме", "Обновить навыки в профиле InternAI"],
    kk: ["Кодты репозиторийге жариялау", "Сипаттамасы мен скриншоттары бар README жазу", "Жоба мен жаңа дағдыларды түйіндемеге қосу", "InternAI профиліндегі дағдыларды жаңарту"],
    en: ["Publish the code to a repository", "Write a README with description and screenshots", "Add the project and new skills to your CV", "Update your skills in your InternAI profile"],
  },
  capOutcome: { ru: (t: string) => `У вас есть проект в портфолио, который показывает готовность к стажировке «${t}».`, kk: (t: string) => `Сізде «${t}» тағылымдамасына дайындығыңызды көрсететін портфолио жобасы бар.`, en: (t: string) => `You have a portfolio project that demonstrates readiness for “${t}”.` },
  polishTopics: {
    ru: ["Резюме под конкретную стажировку", "Портфолио и GitHub", "Типичные вопросы на собеседовании", "Сопроводительное письмо"],
    kk: ["Нақты тағылымдамаға арналған түйіндеме", "Портфолио және GitHub", "Сұхбаттағы типтік сұрақтар", "Ілеспе хат"],
    en: ["CV tailored to the internship", "Portfolio and GitHub", "Common interview questions", "Cover letter"],
  },
  polishOutcome: { ru: "Ваш отклик готов к отправке.", kk: "Өтініміңіз жіберуге дайын.", en: "Your application is ready to send." },
} as const;

function topicsFor(skill: string, locale: L): string[] {
  const def = getSkill(skill);
  const list: LocalizedList | undefined = def?.topics;
  if (list) return locale === "en" ? list.en : list.ru;
  return [...TXT.genericTopics[locale](skill)];
}

function projectFor(skills: string[], locale: L): string {
  for (const s of skills) {
    const p = getSkill(s)?.project;
    if (p) return locale === "en" ? p.en : p.ru;
  }
  return TXT.capGeneric[locale](skills.join(", "));
}

/** Split array into n nearly equal consecutive chunks. */
function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  const size = Math.ceil(arr.length / n);
  for (let i = 0; i < n; i++) out.push(arr.slice(i * size, (i + 1) * size));
  return out.filter((c) => c.length);
}

export function generateRoadmap(input: RoadmapInput): Roadmap {
  const locale = input.locale as L;
  const totalWeeks = Math.min(12, Math.max(1, input.weeks ?? 4));
  const hours = input.hoursPerWeek ?? 6;
  const skills = input.skills.slice(0, 6);
  const weeks: RoadmapWeek[] = [];
  let taskN = 0;
  const task = (title: string) => ({ id: `${input.id}-t${++taskN}`, title, done: false });
  const exercisesPerWeek = hours >= 10 ? 3 : hours >= 5 ? 2 : 1;

  if (skills.length === 0) {
    weeks.push({
      week: 1,
      goal: TXT.goalPolish[locale],
      skills: [],
      topics: [...TXT.polishTopics[locale]],
      assignments: TXT.polishTopics[locale].slice(0, 2).map((t) => TXT.study[locale](t)),
      checklist: TXT.polishTopics[locale].map((t) => task(TXT.study[locale](t))),
      outcome: TXT.polishOutcome[locale],
      resources: [],
    });
  } else {
    const capstone = totalWeeks >= 3;
    const learningWeeks = capstone ? totalWeeks - 1 : totalWeeks;
    // slots: which skills are studied in each learning week
    let slots: string[][];
    if (skills.length >= learningWeeks) {
      slots = chunk(skills, learningWeeks);
    } else {
      slots = [];
      const perSkill = Math.floor(learningWeeks / skills.length);
      let extra = learningWeeks % skills.length;
      for (const s of skills) {
        const n = perSkill + (extra-- > 0 ? 1 : 0);
        for (let i = 0; i < n; i++) slots.push([s]);
      }
    }

    const seen = new Map<string, number>();
    slots.forEach((weekSkills, idx) => {
      const topics: string[] = [];
      const assignments: string[] = [];
      let goal: string;
      let outcome: string;
      if (weekSkills.length === 1) {
        const s = weekSkills[0];
        const occurrence = seen.get(s) ?? 0;
        const totalForSkill = slots.filter((w) => w.length === 1 && w[0] === s).length;
        seen.set(s, occurrence + 1);
        const all = topicsFor(s, locale);
        const part = chunk(all, totalForSkill)[occurrence] ?? all;
        topics.push(...part);
        goal = occurrence === 0 ? TXT.goalBasics[locale](s) : TXT.goalPractice[locale](s);
        outcome = occurrence === 0 ? TXT.outcomeBasics[locale](s) : TXT.outcomePractice[locale](s);
      } else {
        for (const s of weekSkills) topics.push(...topicsFor(s, locale).slice(0, 2));
        goal = TXT.goalCombo[locale](weekSkills.join(", "));
        outcome = TXT.outcomeBasics[locale](weekSkills.join(", "));
      }
      if (idx === 0 && input.experienceLevel === "none") topics.unshift(TXT.fundamentals[locale]);
      for (const t of topics.slice(0, exercisesPerWeek)) assignments.push(TXT.exercise[locale](t));
      assignments.push(TXT.notes[locale](weekSkills.join(", ")));
      weeks.push({
        week: idx + 1,
        goal,
        skills: weekSkills,
        topics,
        assignments,
        checklist: [...topics.map((t) => task(TXT.study[locale](t))), ...assignments.map((a) => task(a))],
        outcome,
        resources: weekSkills.flatMap(resourcesFor),
      });
    });

    if (capstone) {
      const project = projectFor(skills, locale);
      weeks.push({
        week: weeks.length + 1,
        goal: TXT.goalCapstone[locale](input.targetTitle),
        skills,
        topics: [...TXT.capTopics[locale]],
        assignments: [TXT.capAssign[locale](project)],
        checklist: [task(TXT.capAssign[locale](project)), ...TXT.capChecklist[locale].map((c) => task(c))],
        outcome: TXT.capOutcome[locale](input.targetTitle),
        resources: [],
      });
    }
  }

  return {
    id: input.id,
    internshipId: input.internshipId,
    targetTitle: input.targetTitle,
    skills,
    weeks,
    hoursPerWeek: hours,
    engine: "deterministic",
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function roadmapProgress(r: Roadmap): { done: number; total: number; percent: number } {
  const all = r.weeks.flatMap((w) => w.checklist);
  const done = all.filter((t) => t.done).length;
  return { done, total: all.length, percent: all.length ? Math.round((done / all.length) * 100) : 0 };
}
