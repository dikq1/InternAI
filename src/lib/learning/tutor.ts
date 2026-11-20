/**
 * Tutor logic shared by the AI and the scripted fallback.
 *
 * - Hints are revealed one at a time; the full solution is only available
 *   after every hint has been shown (`canRevealSolution`).
 * - The scripted tutor answers only from the lesson's own text and says so
 *   when the lesson does not cover a question.
 */
import type { Locale } from "../types";
import { criteriaMet } from "./quiz";
import type { Lesson } from "./types";

export type TutorMode = "ask" | "hint" | "check" | "simpler" | "harder" | "example" | "solution";

type Lang = "ru" | "en";
const lang = (l: Locale): Lang => (l === "en" ? "en" : "ru");

export function canRevealSolution(lesson: Pick<Lesson, "exercise">, hintsUsed: number): boolean {
  return !!lesson.exercise && hintsUsed >= lesson.exercise.hints.length;
}

/** Rubric check of an exercise answer (also used as grounding for AI feedback). */
export function checkExercise(lesson: Pick<Lesson, "exercise">, answer: string): { met: string[]; missing: string[]; complete: boolean } {
  const criteria = lesson.exercise?.criteria ?? [];
  const met = criteriaMet(answer, criteria);
  const missing = criteria.map((c) => c.label).filter((l) => !met.includes(l));
  return { met, missing, complete: criteria.length > 0 && missing.length === 0 };
}

const STOP = new Set(
  "и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтобы без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им более всегда конечно всю между это the a an is are to of in on for and or what why how does do can i you it with be this that".split(" "),
);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[^\p{L}\p{N}_-]+/u)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => w.slice(0, 6)); // crude stemming for Russian endings
}

/** Lesson passages ranked by word overlap with the question. */
export function retrievePassages(lesson: Lesson, question: string, limit = 2): string[] {
  const q = new Set(tokens(question));
  if (!q.size) return [];
  const passages = [
    ...lesson.explanation,
    ...lesson.takeaways,
    ...lesson.codeExamples.map((c) => `${c.title}. ${c.explanation}\n${c.code}`),
    ...lesson.quiz.map((x) => x.explanation),
  ];
  return passages
    .map((p) => ({ p, score: tokens(p).filter((t) => q.has(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Scripted tutor reply. Always grounded in the lesson; never presented as AI. */
export function scriptedTutorReply(lesson: Lesson, mode: TutorMode, input: { message?: string; hintIndex?: number; locale: Locale }): string {
  const l = lang(input.locale);
  const x = (ru: string, en: string) => (l === "en" ? en : ru);
  const ex = lesson.exercise;
  switch (mode) {
    case "hint": {
      if (!ex || !ex.hints.length) return x("Для этого урока нет подсказок к заданию.", "This lesson has no hints for the exercise.");
      const i = Math.min(input.hintIndex ?? 0, ex.hints.length - 1);
      const tail = i === ex.hints.length - 1 ? x(" Это последняя подсказка — после неё можно открыть решение.", " This is the last hint — after it you can reveal the solution.") : "";
      return `${x("Подсказка", "Hint")} ${i + 1}/${ex.hints.length}: ${ex.hints[i]}${tail}`;
    }
    case "solution":
      if (!ex) return x("У этого урока нет практического задания.", "This lesson has no exercise.");
      if (!canRevealSolution(lesson, input.hintIndex ?? 0)) return x("Сначала попробуйте подсказки — решение откроется после последней подсказки.", "Try the hints first — the solution unlocks after the last hint.");
      return `${x("Решение", "Solution")}:\n${ex.solution}`;
    case "check": {
      if (!ex) return x("У этого урока нет практического задания.", "This lesson has no exercise.");
      const answer = input.message ?? "";
      if (!ex.criteria.length) return x("У этого задания нет автоматических критериев. Сверьте результат с официальной документацией.", "This exercise has no automatic criteria. Compare your result with the official documentation.");
      const r = checkExercise(lesson, answer);
      const met = r.met.length ? `${x("Выполнено", "Done")}: ${r.met.join("; ")}.` : "";
      const missing = r.missing.length ? `${x("Не хватает", "Missing")}: ${r.missing.join("; ")}.` : "";
      const verdict = r.complete
        ? x("Все критерии задания выполнены — отличная работа!", "All exercise criteria are met — great work!")
        : x("Решение пока неполное. Проверьте пункты ниже и попробуйте ещё раз; если застряли — попросите подсказку.", "The solution is not complete yet. Check the points below and try again; ask for a hint if you are stuck.");
      return [verdict, met, missing].filter(Boolean).join("\n");
    }
    case "simpler":
      return `${x("Проще", "In simpler terms")}: ${lesson.simpler}`;
    case "harder":
      return [x("Подробнее — ключевые выводы урока:", "In more depth — the lesson's key points:"), ...lesson.takeaways.map((t) => `• ${t}`), lesson.explanation[lesson.explanation.length - 1] ?? ""].filter(Boolean).join("\n");
    case "example": {
      const ce = lesson.codeExamples[(input.hintIndex ?? 0) % Math.max(1, lesson.codeExamples.length)];
      if (!ce) return x("В этом уроке нет примеров кода.", "This lesson has no code examples.");
      return `${ce.title}:\n${ce.code}\n${ce.explanation}`;
    }
    case "ask":
    default: {
      const found = retrievePassages(lesson, input.message ?? "");
      if (!found.length)
        return x(
          `В материалах урока «${lesson.title}» нет ответа на этот вопрос. Я отвечаю только по теме урока — попробуйте переформулировать вопрос или попросите объяснить проще.`,
          `The materials of “${lesson.title}” do not cover this question. I only answer about the lesson topic — try rephrasing or ask for a simpler explanation.`,
        );
      return `${x("Из материалов урока", "From the lesson materials")}:\n${found.join("\n\n")}`;
    }
  }
}
