import { describe, expect, it, vi } from "vitest";
import type { AiDeps } from "@/lib/ai/services";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { evaluateInterviewAnswer, generateLessonAi, interviewPlanAi, noUrl, tutorReply } from "@/lib/learning/ai";
import { curatedLesson, lessonsForSkill, outlineLesson } from "@/lib/learning/content";
import { DOCKER_LESSON_IDS } from "@/lib/learning/content/docker";
import { buildInterviewPlan, evaluateAnswerDeterministic, nextInterviewQuestion, summarizeInterview } from "@/lib/learning/interview";
import { generateLearningPath } from "@/lib/learning/path";
import { feedbackRequestSchema, interviewRequestSchema, tutorRequestSchema } from "@/lib/learning/schemas";
import { needsReview, nextRecommendedLesson, skillEvidence, weakTopics } from "@/lib/learning/progress";
import { criteriaMet, gradeQuiz, questionIssues, validateQuiz } from "@/lib/learning/quiz";
import { whatIf } from "@/lib/learning/simulator";
import { canRevealSolution, checkExercise, scriptedTutorReply } from "@/lib/learning/tutor";
import { EMPTY_LEARNING, type InterviewSession, type LearningState, type QuizAttempt, type QuizQuestion } from "@/lib/learning/types";
import { matchInternship } from "@/lib/matching/engine";

const NOW = new Date("2026-11-18T12:00:00Z");
const [aidana] = DEMO_STUDENTS;
const pythonIntern = DEMO_INTERNSHIPS.find((i) => i.id === "demo-01")!;
const sanitize = (s: string) => s;
const deps = (over: Partial<AiDeps>): AiDeps => ({
  enabled: true,
  sanitize,
  generateJson: vi.fn(async () => null) as unknown as AiDeps["generateJson"],
  generateText: vi.fn(async () => null),
  ...over,
});
const docker1 = curatedLesson("docker-1", "ru")!;

const state = (over: Partial<LearningState> = {}): LearningState => ({ ...EMPTY_LEARNING, ...over });
const attempt = (lessonId: string, correct: number, total: number, over: Partial<QuizAttempt> = {}, topicResults?: [string, boolean][]): QuizAttempt => ({
  id: `a-${Math.random()}`,
  lessonId,
  skill: "Docker",
  createdAt: new Date().toISOString(),
  answers: (topicResults ?? Array.from({ length: total }, (_, i) => [`t${i}`, i < correct] as [string, boolean])).map(([topic, ok], i) => ({ questionId: `q${i}`, topic, type: "mcq", given: 0, correct: ok })),
  objective: { correct, total },
  engine: "demo",
  ...over,
});

describe("demo scenario: Python Developer Intern → missing Docker", () => {
  it("the matching engine reports Docker as the missing required skill", () => {
    const m = matchInternship(aidana, pythonIntern, { now: NOW });
    expect(m.missingRequired).toEqual(["Docker"]);
  });

  it("builds a 4-week path with the three curated Docker lessons and an interview week", () => {
    const path = generateLearningPath({ id: "p1", internshipId: "demo-01", targetTitle: "Python Developer Intern", missingRequired: ["Docker"], missingPreferred: [], levels: {}, hoursPerWeek: 6, locale: "ru" });
    expect(path.weeks).toHaveLength(4);
    expect(path.lessons.map((l) => l.id)).toEqual(["docker-1", "docker-2", "docker-3"]);
    expect(path.lessons.every((l) => l.required)).toBe(true);
    expect(path.weeks[3].milestone).toBe("review_interview");
    expect(path.deferred).toEqual([]);
    // spread over weeks instead of cramming everything into week 1
    expect(path.weeks.map((w) => w.lessonIds.length)).toEqual([1, 1, 1, 0]);
  });
});

describe("learning path generator", () => {
  const base = { id: "p", internshipId: "x", targetTitle: "T", locale: "ru" as const };

  it("prioritizes required skills and skips intro lessons for students who know the basics", () => {
    const path = generateLearningPath({ ...base, missingRequired: ["docker"], missingPreferred: ["React"], levels: { Docker: "basic" }, hoursPerWeek: 10 });
    expect(path.skills.map((s) => [s.skill, s.required])).toEqual([
      ["Docker", true],
      ["React", false],
    ]);
    expect(path.lessons.filter((l) => l.skill === "Docker").map((l) => l.id)).toEqual(["docker-2", "docker-3"]);
    expect(path.lessons.findIndex((l) => l.skill === "React")).toBeGreaterThan(path.lessons.findIndex((l) => l.skill === "Docker"));
  });

  it("respects weekly capacity and defers skills that do not fit instead of overloading", () => {
    const path = generateLearningPath({ ...base, missingRequired: ["Docker", "SQL", "React"], missingPreferred: ["Kubernetes"], levels: {}, hoursPerWeek: 2 });
    // 2 h/week → 1 lesson in weeks 1–3, none in week 4 (review + interview)
    expect(path.lessons).toHaveLength(3);
    for (const w of path.weeks.slice(0, 3)) expect(w.lessonIds).toHaveLength(1);
    expect(path.weeks[3].lessonIds).toHaveLength(0);
    expect(path.deferred).toEqual(["SQL", "React", "Kubernetes"]);
  });

  it("creates deterministic lesson ids for non-curated skills", () => {
    const refs = lessonsForSkill("postgres", "none", "en");
    expect(refs.map((r) => r.id)).toEqual(["postgresql-1", "postgresql-2", "postgresql-3"]);
    expect(refs[0].title).toMatch(/^PostgreSQL:/);
  });
});

describe("curated Docker lessons", () => {
  for (const id of DOCKER_LESSON_IDS) {
    for (const locale of ["ru", "en"] as const) {
      it(`${id} (${locale}) is complete and its quiz is valid`, () => {
        const l = curatedLesson(id, locale)!;
        expect(l.engine).toBe("demo");
        expect(l.objectives.length).toBeGreaterThanOrEqual(3);
        expect(l.explanation.length).toBeGreaterThanOrEqual(3);
        expect(l.codeExamples.length).toBeGreaterThan(0);
        expect(l.exercise?.hints.length).toBeGreaterThanOrEqual(2);
        expect(l.takeaways.length).toBeGreaterThanOrEqual(3);
        expect(validateQuiz(l.quiz)).toEqual({ ok: true });
        for (const q of l.extraPractice) expect(questionIssues(q)).toEqual([]);
        // only verified resources, no URLs in teaching prose
        expect(l.resources).toEqual([{ title: "Docker Docs (official)", url: "https://docs.docker.com/" }]);
        for (const p of [...l.explanation, ...l.objectives, ...l.takeaways, l.simpler]) expect(noUrl(p)).toBe(p.replace(/\s{2,}/g, " ").trim());
      });
    }
  }

  it("every curated lesson is accepted by the tutor and feedback APIs", () => {
    for (const id of DOCKER_LESSON_IDS)
      for (const locale of ["ru", "en"] as const) {
        const lesson = curatedLesson(id, locale)!;
        const tutor = tutorRequestSchema.safeParse({ lesson, mode: "ask", message: "?", hintIndex: 0, history: [], locale });
        expect(tutor.success, JSON.stringify(tutor.error?.issues)).toBe(true);
        for (const question of lesson.quiz.filter((q) => q.type === "short")) expect(feedbackRequestSchema.safeParse({ question, answer: "x", locale }).success).toBe(true);
      }
  });

  it("the reference solution satisfies every exercise criterion", () => {
    for (const id of DOCKER_LESSON_IDS) {
      const l = curatedLesson(id, "en")!;
      expect(checkExercise(l, l.exercise!.solution).complete).toBe(true);
    }
  });

  it("the sample answer of each short question meets its own rubric", () => {
    for (const id of DOCKER_LESSON_IDS)
      for (const locale of ["ru", "en"] as const) {
        const q = curatedLesson(id, locale)!.quiz.find((x) => x.type === "short")!;
        if (q.type !== "short") throw new Error("expected short");
        expect(criteriaMet(q.sampleAnswer, q.criteria).length).toBeGreaterThanOrEqual(q.minCriteria);
      }
  });
});

describe("quiz engine", () => {
  const mcq: QuizQuestion = { id: "a", type: "mcq", topic: "t", prompt: "P?", options: ["x", "y", "z"], correctIndex: 1, explanation: "E" };

  it("scores only objective questions; open answers are formative", () => {
    const r = gradeQuiz(docker1.quiz, { d1q1: 1, d1q2: 0, d1q3: 0, d1q4: 1, d1q5: "Данные удалятся, нужен volume" });
    expect(r.objective).toEqual({ correct: 3, total: 4 });
    const short = r.answers.find((a) => a.questionId === "d1q5")!;
    expect(short.correct).toBeNull();
    expect(short.criteriaMet).toHaveLength(2);
  });

  it("rejects malformed generated questions", () => {
    expect(questionIssues({ ...mcq, correctIndex: 3 })).toContain("bad_answer_index");
    expect(questionIssues({ ...mcq, options: ["x", "X", "z"] })).toContain("duplicate_options");
    expect(questionIssues({ ...mcq, explanation: "see https://example.com" })).toContain("contains_url");
    expect(questionIssues({ ...mcq, options: ["x", "y"] })).toContain("too_few_options");
    expect(validateQuiz([mcq, { ...mcq, id: "b" }, { ...mcq, id: "c" }, { ...mcq, id: "d" }, { ...mcq, id: "e" }])).toEqual({ ok: false, reason: "missing_type" });
    expect(validateQuiz(docker1.quiz.slice(0, 4)).ok).toBe(false);
  });
});

describe("progress, evidence and adaptive review", () => {
  it("one passed quiz is practice, not demonstrated proficiency", () => {
    const s = state({ progress: { "docker-1": { lessonId: "docker-1", skill: "Docker", startedAt: "", exerciseSubmitted: true, completedAt: "2026-11-01" } }, quizAttempts: [attempt("docker-1", 4, 4)] });
    const ev = skillEvidence("docker", s, aidana);
    expect(ev.levels).toEqual(["practiced"]);
  });

  it("passed quizzes in two different lessons count as demonstrated", () => {
    const s = state({ quizAttempts: [attempt("docker-1", 4, 4), attempt("docker-2", 4, 4)] });
    expect(skillEvidence("Docker", s, null).levels).toContain("demonstrated");
  });

  it("repeating the same lesson's quiz does not count twice", () => {
    const s = state({ quizAttempts: [attempt("docker-1", 4, 4), attempt("docker-1", 4, 4)] });
    expect(skillEvidence("Docker", s, null).levels).not.toContain("demonstrated");
  });

  it("self-reported skills come only from the profile", () => {
    expect(skillEvidence("Python", state(), aidana).levels).toEqual(["self_reported"]);
  });

  it("flags a topic after repeated mistakes and recovers after a correct answer", () => {
    const wrong = (d: string) => attempt("docker-1", 3, 4, { createdAt: d }, [["port-mapping", false], ["a", true], ["b", true], ["c", true]]);
    const once = state({ quizAttempts: [wrong("2026-11-01")] });
    expect(weakTopics(once.quizAttempts)).toHaveLength(0);
    const twice = state({ quizAttempts: [wrong("2026-11-01"), wrong("2026-11-02")] });
    expect(weakTopics(twice.quizAttempts).map((t) => t.topic)).toEqual(["port-mapping"]);
    expect(needsReview(twice, "docker-1")).toEqual({ review: true, topics: ["port-mapping"] });
    const fixed = state({ quizAttempts: [...twice.quizAttempts, attempt("docker-1", 4, 4, { createdAt: "2026-11-03" }, [["port-mapping", true], ["a", true], ["b", true], ["c", true]])] });
    expect(needsReview(fixed, "docker-1").review).toBe(false);
  });

  it("recommends review before the next lesson", () => {
    const path = generateLearningPath({ id: "p1", internshipId: "demo-01", targetTitle: "T", missingRequired: ["Docker"], missingPreferred: [], levels: {}, hoursPerWeek: 6, locale: "ru" });
    const done = { lessonId: "docker-1", skill: "Docker", startedAt: "", exerciseSubmitted: true, completedAt: "2026-11-01" };
    expect(nextRecommendedLesson(state({ paths: [path], progress: { "docker-1": done } }))?.lesson.id).toBe("docker-2");
    const low = state({ paths: [path], progress: { "docker-1": done }, quizAttempts: [attempt("docker-1", 1, 4)] });
    expect(nextRecommendedLesson(low)).toMatchObject({ reason: "review", lesson: { id: "docker-1" } });
  });
});

describe("What-If simulator", () => {
  it("separates a hypothetical score from actual learning and never changes the profile", () => {
    const before = [...aidana.technicalSkills];
    const r = whatIf(aidana, pythonIntern, state(), NOW);
    expect(r.rows.map((x) => x.skill)).toEqual(["Docker"]);
    expect(r.rows[0].hypotheticalScore).toBeGreaterThan(r.currentScore);
    expect(r.rows[0].completedLessons).toBe(0);
    expect(r.rows[0].evidence).not.toContain("demonstrated");
    expect(aidana.technicalSkills).toEqual(before);
  });
});

describe("AI tutor", () => {
  it("reveals hints one by one and the solution only after all hints", () => {
    expect(scriptedTutorReply(docker1, "hint", { hintIndex: 0, locale: "ru" })).toMatch(/^Подсказка 1\/3/);
    expect(canRevealSolution(docker1, 2)).toBe(false);
    expect(scriptedTutorReply(docker1, "solution", { hintIndex: 1, locale: "ru" })).not.toContain("docker rm web");
    expect(scriptedTutorReply(docker1, "solution", { hintIndex: 3, locale: "ru" })).toContain("docker rm web");
  });

  it("answers from lesson content and admits when the lesson does not cover a question", () => {
    expect(scriptedTutorReply(docker1, "ask", { message: "Чем контейнер отличается от виртуальной машины?", locale: "ru" })).toMatch(/Из материалов урока[\s\S]*ядро/);
    expect(scriptedTutorReply(docker1, "ask", { message: "Какая погода в Астане?", locale: "ru" })).toMatch(/нет ответа/);
  });

  it("checks an exercise answer against visible criteria and explains what is missing", () => {
    const reply = scriptedTutorReply(docker1, "check", { message: "docker run nginx", locale: "en" });
    expect(reply).toMatch(/not complete/);
    expect(reply).toMatch(/Missing: .*8080 → 80/);
  });

  it("falls back to the scripted tutor when Gemini fails, and blocks solution leaks", async () => {
    const failing = deps({ generateText: vi.fn(async () => null) });
    expect(await tutorReply({ lesson: docker1, mode: "ask", message: "Что такое образ?", hintIndex: 0, history: [], locale: "ru" }, failing)).toMatchObject({ engine: "demo" });
    const leaky = deps({ generateText: vi.fn(async () => `Here you go:\n${docker1.exercise!.solution}`) });
    const r = await tutorReply({ lesson: docker1, mode: "check", message: "docker run nginx", hintIndex: 0, history: [], locale: "en" }, leaky);
    expect(r.engine).toBe("demo");
    const ok = deps({ generateText: vi.fn(async () => "Good start! Think about which flag publishes a port. See https://example.com") });
    const r2 = await tutorReply({ lesson: docker1, mode: "ask", message: "?", hintIndex: 0, history: [], locale: "en" }, ok);
    expect(r2).toEqual({ engine: "gemini", text: "Good start! Think about which flag publishes a port. See" });
  });

  it("outline lessons are clearly marked and have no quiz", () => {
    const l = outlineLesson({ id: "react-1", skill: "React", topic: "react-1", title: "React: JSX, components" }, "en");
    expect(l.engine).toBe("outline");
    expect(l.quiz).toEqual([]);
    expect(l.resources[0].url).toBe("https://react.dev/learn");
  });
});

describe("AI lesson generation", () => {
  const q = (type: string, extra: object) => ({ type, topic: "Ports", prompt: "Question text?", explanation: "Because it is so.", ...extra });
  const valid = {
    title: "Docker networking",
    objectives: ["Understand ports", "Use compose"],
    explanation: ["Containers talk over networks, see https://fake.example.org for more.", "Ports are published with -p HOST:CONTAINER."],
    simpler: "Think of ports like doors into a building.",
    code_examples: [{ title: "Run", language: "bash", code: "docker run -p 8080:80 nginx\ncurl http://localhost:8080\ncurl https://evil.example.com", explanation: "Publishes a port." }],
    exercise: { prompt: "Publish port 3000 for a container.", hints: ["Use -p"], solution: "docker run -p 3000:3000 app", criteria: [{ label: "Publishes 3000", keywords: ["3000:3000"] }] },
    takeaways: ["-p publishes", "localhost is the container"],
    quiz: [
      q("mcq", { options: ["a", "b", "c"], correct_index: 0 }),
      q("mcq", { options: ["a", "b", "c"], correct_index: 1 }),
      q("mcq", { options: ["a", "b", "c"], correct_index: 2 }),
      q("scenario", { scenario: "The page does not open.", options: ["a", "b", "c"], correct_index: 0 }),
      q("short", { criteria: [{ label: "Mentions port", keywords: ["Port"] }], min_criteria: 1, sample_answer: "The port must be published." }),
    ],
    extra_practice: [],
  };
  const req = { lessonId: "docker-net-1", skill: "docker", topic: "net", title: "Networking", level: "none" as const, targetTitle: "Intern", locale: "en" as const, next: null };

  it("accepts a valid lesson, strips invented URLs and attaches only verified resources", async () => {
    const l = await generateLessonAi(req, deps({ generateJson: vi.fn(async () => valid) as unknown as AiDeps["generateJson"] }));
    expect(l?.engine).toBe("gemini");
    expect(l?.explanation[0]).not.toMatch(/fake\.example/);
    expect(l?.codeExamples[0].code).toContain("http://localhost:8080");
    expect(l?.codeExamples[0].code).not.toContain("evil.example.com");
    expect(l?.quiz.map((x) => x.id)).toEqual(["docker-net-1-q1", "docker-net-1-q2", "docker-net-1-q3", "docker-net-1-q4", "docker-net-1-q5"]);
    expect(l?.resources).toEqual([{ title: "Docker Docs (official)", url: "https://docs.docker.com/" }]);
  });

  it("rejects a quiz with an invalid answer key or a missing question type", async () => {
    const badKey = { ...valid, quiz: valid.quiz.map((x, i) => (i === 0 ? { ...x, correct_index: 4 } : x)) };
    expect(await generateLessonAi(req, deps({ generateJson: vi.fn(async () => badKey) as unknown as AiDeps["generateJson"] }))).toBeNull();
    const noScenario = { ...valid, quiz: valid.quiz.map((x) => (x.type === "scenario" ? { ...x, type: "mcq" } : x)) };
    expect(await generateLessonAi(req, deps({ generateJson: vi.fn(async () => noScenario) as unknown as AiDeps["generateJson"] }))).toBeNull();
  });

  it("returns null without calling Gemini when AI is disabled", async () => {
    const generateJson = vi.fn(async () => valid) as unknown as AiDeps["generateJson"];
    expect(await generateLessonAi(req, deps({ enabled: false, generateJson }))).toBeNull();
    expect(generateJson).not.toHaveBeenCalled();
  });
});

describe("mock interview", () => {
  it("plans warm-up → technical with rising difficulty (missing skills first) → behavioral", () => {
    const plan = buildInterviewPlan(pythonIntern, ["Docker"], "ru");
    expect(plan[0].kind).toBe("behavioral");
    expect(plan[plan.length - 1].kind).toBe("behavioral");
    const tech = plan.filter((q) => q.kind === "technical");
    expect(tech.length).toBe(4);
    expect(tech[0].skill).toBe("Docker");
    const diffs = tech.map((q) => q.difficulty);
    expect(diffs).toEqual([...diffs].sort((a, b) => a - b));
    for (const s of new Set(tech.map((q) => q.skill))) expect(tech.filter((q) => q.skill === s).length).toBeLessThanOrEqual(2);
  });

  it("evaluates answers with a transparent rubric", () => {
    const q = buildInterviewPlan(pythonIntern, ["Docker"], "en").find((x) => x.skill === "Docker")!;
    const strong = evaluateAnswerDeterministic(q, "An image is an immutable template, a read-only blueprint. A container is a running instance of that image, an isolated process, and you can start many containers from one image.", "en");
    expect(strong.score).toBeGreaterThanOrEqual(2);
    expect(strong.missing).toEqual([]);
    expect(evaluateAnswerDeterministic(q, "", "en")).toMatchObject({ score: 0 });
    expect(evaluateAnswerDeterministic(q, "a template", "en").score).toBeLessThanOrEqual(1);
  });

  it("every scripted question (and its follow-up) is accepted by the interview API", () => {
    for (const internship of DEMO_INTERNSHIPS)
      for (const locale of ["ru", "en"] as const)
        for (const question of buildInterviewPlan(internship, [], locale)) {
          const fu = { ...question, id: `${question.id}-fu`, text: question.followUp ?? question.text, followUp: undefined };
          for (const q of [question, fu]) {
            const r = interviewRequestSchema.safeParse({ action: "evaluate", locale, question: JSON.parse(JSON.stringify(q)), answer: "x" });
            expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
          }
        }
  });

  it("asks a follow-up after a weak answer, once", () => {
    const plan = buildInterviewPlan(pythonIntern, ["Docker"], "en");
    const weakTurn = { question: plan[0], isFollowUp: false, answer: "hi", evaluation: { score: 1 as const, covered: [], missing: [], feedback: "" }, engine: "demo" as const };
    const n1 = nextInterviewQuestion({ plan, turns: [weakTurn] });
    expect(n1?.isFollowUp).toBe(true);
    expect(n1?.question.text).toBe(plan[0].followUp);
    const n2 = nextInterviewQuestion({ plan, turns: [weakTurn, { ...weakTurn, question: n1!.question, isFollowUp: true }] });
    expect(n2).toMatchObject({ isFollowUp: false, question: { id: plan[1].id } });
  });

  it("summarizes topics, missing concepts and recommended lessons without predicting hiring", () => {
    const plan = buildInterviewPlan(pythonIntern, ["Docker"], "ru");
    const docker = plan.find((q) => q.skill === "Docker")!;
    const python = plan.find((q) => q.skill === "Python")!;
    const turn = (question: typeof docker, score: 0 | 1 | 2 | 3, missing: string[] = []) => ({ question, isFollowUp: false, answer: "…", evaluation: { score, covered: [], missing, feedback: "" }, engine: "demo" as const });
    const s = summarizeInterview([turn(docker, 1, ["Образ — неизменяемый шаблон"]), turn(python, 3)], { paths: [] }, "ru");
    expect(s.improve).toEqual([`Docker — ${docker.text}`]);
    expect(s.strong).toEqual([`Python — ${python.text}`]);
    expect(s.missingConcepts).toEqual(["Образ — неизменяемый шаблон"]);
    expect(s.recommendedLessons[0].id).toBe("docker-1");
    expect(JSON.stringify(s)).not.toMatch(/шанс|вероятност|примут|hire|chance/i);
  });

  it("grounds AI evaluations in the given concepts and rejects off-internship AI plans", async () => {
    const q = buildInterviewPlan(pythonIntern, ["Docker"], "en").find((x) => x.skill === "Docker")!;
    const labels = q.concepts.map((c) => c.label);
    const gen = vi.fn(async () => ({ score: 2, covered: [labels[0], "Invented concept"], missing: [], feedback: "Nice. More at https://x.y" })) as unknown as AiDeps["generateJson"];
    const r = await evaluateInterviewAnswer(q, "some answer", "en", deps({ generateJson: gen }));
    expect(r.engine).toBe("gemini");
    expect(r.evaluation.covered).toEqual([labels[0]]);
    expect(r.evaluation.missing).toEqual(labels.slice(1));
    expect(r.evaluation.feedback).not.toMatch(/https?:/);

    const offTopic = vi.fn(async () => ({
      questions: [
        { kind: "behavioral", skill: null, topic: "intro", difficulty: 1, text: "Tell me about yourself", concepts: [{ label: "a", keywords: ["a"] }, { label: "b", keywords: ["b"] }] },
        ...[1, 2, 3].map((d) => ({ kind: "technical", skill: "Rust", topic: "rust", difficulty: d, text: "Explain ownership in Rust", concepts: [{ label: "a", keywords: ["a"] }, { label: "b", keywords: ["b"] }] })),
        { kind: "behavioral", skill: null, topic: "end", difficulty: 1, text: "Any questions for us?", concepts: [{ label: "a", keywords: ["a"] }, { label: "b", keywords: ["b"] }] },
      ],
    })) as unknown as AiDeps["generateJson"];
    const input = { position: "Python Developer Intern", requiredSkills: pythonIntern.requiredSkills, preferredSkills: [], focusSkills: ["Docker"], responsibilities: [], locale: "en" as const };
    expect(await interviewPlanAi(input, deps({ generateJson: offTopic }))).toBeNull();
  });

  it("a finished session can feed skill evidence (quiz + strong interview answer)", () => {
    const q = buildInterviewPlan(pythonIntern, ["Docker"], "en").find((x) => x.skill === "Docker")!;
    const session: InterviewSession = { id: "iv", internshipId: "demo-01", targetTitle: "T", startedAt: "", finishedAt: "", engine: "demo", plan: [q], turns: [{ question: q, isFollowUp: false, answer: "…", evaluation: { score: 3, covered: [], missing: [], feedback: "" }, engine: "demo" }], summary: null };
    const s = state({ quizAttempts: [attempt("docker-1", 4, 4)], interviews: [session] });
    expect(skillEvidence("Docker", s, null).levels).toContain("demonstrated");
  });
});
