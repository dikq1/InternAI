"use client";
import { ArrowRight, Bot, BookOpen, Check, CheckCircle2, ExternalLink, Lightbulb, ListChecks, MessagesSquare, RotateCcw, Send, Target, User, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { EngineBadge, LearningGate, useLessonContent } from "@/components/learning/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton, Textarea } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { isLessonCompleted, needsReview } from "@/lib/learning/progress";
import { useLearning } from "@/lib/learning/store";
import { canRevealSolution, scriptedTutorReply, type TutorMode } from "@/lib/learning/tutor";
import type { ChatMessage, Lesson, McqQuestion, ScenarioQuestion } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

/* ---------------- tutor ---------------- */

function useTutor(lesson: Lesson) {
  const { locale } = useI18n();
  const { state, actions } = useLearning();
  const [busy, setBusy] = useState(false);
  const messages = state.chats[lesson.id] ?? [];
  const hintsUsed = messages.filter((m) => m.role === "tutor" && m.kind === "hint").length;

  const send = async (mode: TutorMode, text: string, userText?: string) => {
    if (busy) return;
    setBusy(true);
    const now = new Date().toISOString();
    const userMsg: ChatMessage | null = userText ? { role: "user", text: userText, kind: mode, at: now } : null;
    const hintIndex = mode === "example" ? messages.filter((m) => m.kind === "example").length : hintsUsed;
    let reply: { text: string; engine: "gemini" | "demo" };
    try {
      const res = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lesson, mode, message: text, hintIndex, history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })), locale }),
      });
      if (!res.ok) throw new Error(String(res.status));
      reply = await res.json();
    } catch {
      // offline or API error: the scripted tutor still works from lesson content
      reply = { text: scriptedTutorReply(lesson, mode, { message: text, hintIndex, locale }), engine: "demo" };
    }
    actions.appendChat(lesson.id, [...(userMsg ? [userMsg] : []), { role: "tutor", text: reply.text, engine: reply.engine, kind: mode, at: new Date().toISOString() }]);
    setBusy(false);
  };
  return { messages, hintsUsed, busy, send };
}

function TutorPanel({ lesson, tutor }: { lesson: Lesson; tutor: ReturnType<typeof useTutor> }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { messages, hintsUsed, busy, send } = tutor;
  const hints = lesson.exercise?.hints.length ?? 0;
  const solutionOpen = canRevealSolution(lesson, hintsUsed);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    void send("ask", text, text);
  };

  return (
    <Card className="flex h-[min(640px,80dvh)] flex-col lg:sticky lg:top-20" data-testid="tutor">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="flex items-center gap-2">
          <Bot className="size-4 text-violet" />
          {t.learn.tutorTitle}
        </CardTitle>
        <p className="text-xs text-muted">{t.learn.tutorText}</p>
      </CardHeader>
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite" data-testid="tutor-messages">
        {!messages.length ? <p className="text-sm text-subtle">{t.learn.tutorEmpty}</p> : null}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-primary-soft text-primary" : "bg-violet-soft text-violet")}>{m.role === "user" ? <User className="size-3.5" /> : <Bot className="size-3.5" />}</span>
            <div className={cn("max-w-[85%] space-y-1 rounded-2xl px-3 py-2 text-sm", m.role === "user" ? "bg-primary-soft text-foreground" : "bg-surface-2 text-foreground")} data-testid={m.role === "tutor" ? "tutor-reply" : undefined}>
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
              {m.role === "tutor" && m.engine ? <EngineBadge engine={m.engine} className="mt-1" /> : null}
            </div>
          </div>
        ))}
        {busy ? <p className="text-xs text-muted">{t.learn.tutorThinking}</p> : null}
      </div>
      <div className="space-y-2 border-t border-border p-3">
        <div className="flex flex-wrap gap-1.5">
          {hints ? (
            <Button type="button" size="sm" variant="secondary" disabled={busy || hintsUsed >= hints} onClick={() => send("hint", "")} data-testid="tutor-hint">
              <Lightbulb />
              {t.learn.hint(Math.min(hintsUsed + 1, hints), hints)}
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => send("simpler", "")} data-testid="tutor-simpler">
            {t.learn.simpler}
          </Button>
          <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => send("harder", "")}>
            {t.learn.deeper}
          </Button>
          {lesson.codeExamples.length ? (
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => send("example", "")}>
              {t.learn.example}
            </Button>
          ) : null}
          {lesson.exercise ? (
            <Button type="button" size="sm" variant="ghost" disabled={busy || !solutionOpen} onClick={() => send("solution", "")} title={solutionOpen ? undefined : t.learn.solutionLocked} data-testid="tutor-solution">
              {t.learn.showSolution}
            </Button>
          ) : null}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <label className="sr-only" htmlFor="tutor-input">
            {t.learn.askPlaceholder}
          </label>
          <input
            id="tutor-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.learn.askPlaceholder}
            maxLength={2000}
            className="h-10 min-w-0 flex-1 rounded-[10px] border border-border bg-background px-3 text-sm outline-none placeholder:text-subtle focus:border-primary focus:ring-4 focus:ring-ring"
            data-testid="tutor-input"
          />
          <Button type="submit" size="icon" disabled={busy || !draft.trim()} aria-label={t.learn.send} data-testid="tutor-send">
            <Send />
          </Button>
        </form>
      </div>
    </Card>
  );
}

/* ---------------- adaptive review ---------------- */

function PracticeQuestion({ q }: { q: McqQuestion | ScenarioQuestion }) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="space-y-2 rounded-xl border border-border bg-background p-3" data-testid="extra-practice">
      {q.type === "scenario" ? <p className="text-sm text-muted">{q.scenario}</p> : null}
      <p className="text-sm font-medium">{q.prompt}</p>
      <div className="grid gap-1.5">
        {q.options.map((o, i) => {
          const state = picked === null ? "idle" : i === q.correctIndex ? "right" : i === picked ? "wrong" : "idle";
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null}
              onClick={() => setPicked(i)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                state === "right" ? "border-success/40 bg-success-soft text-success" : state === "wrong" ? "border-danger/40 bg-danger-soft text-danger" : "border-border hover:border-border-strong",
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null ? <p className="text-xs text-muted">{picked === q.correctIndex ? t.learn.correct : t.learn.incorrect}: {q.explanation}</p> : null}
    </div>
  );
}

function ReviewBanner({ lesson, topics }: { lesson: Lesson; topics: string[] }) {
  const { t } = useI18n();
  const extra = lesson.extraPractice.filter((q): q is McqQuestion | ScenarioQuestion => q.type !== "short" && (!topics.length || topics.includes(q.topic)));
  const practice = extra.length ? extra : lesson.extraPractice.filter((q): q is McqQuestion | ScenarioQuestion => q.type !== "short");
  return (
    <Card className="space-y-3 border-warning/30 bg-warning-soft/40 p-5" data-testid="review-banner">
      <div className="flex items-start gap-3">
        <RotateCcw className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="space-y-1">
          <p className="font-medium">{t.learn.reviewTitle}</p>
          <p className="text-sm text-muted">{topics.length ? t.learn.reviewTopics(topics.join(", ")) : t.learn.reviewLow}</p>
        </div>
      </div>
      <div className="rounded-xl bg-background p-3 text-sm">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-subtle">{t.learn.simplerTitle}</p>
        <p className="leading-relaxed">{lesson.simpler}</p>
      </div>
      {practice[0] ? <PracticeQuestion q={practice[0]} /> : null}
      <p className="text-xs text-muted">{t.learn.reviewAdvice}</p>
    </Card>
  );
}

/* ---------------- lesson ---------------- */

function ExerciseCard({ lesson, tutor }: { lesson: Lesson; tutor: ReturnType<typeof useTutor> }) {
  const { t } = useI18n();
  const { state, actions } = useLearning();
  const [answer, setAnswer] = useState("");
  const submitted = !!state.progress[lesson.id]?.exerciseSubmitted;
  if (!lesson.exercise) return null;
  return (
    <Card data-testid="exercise">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="size-4 text-primary" />
          {t.learn.exercise}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{lesson.exercise.prompt}</p>
        {lesson.exercise.criteria.length ? (
          <div className="text-xs text-muted">
            <p className="mb-1 font-medium text-foreground">{t.learn.criteria}</p>
            <ul className="list-inside list-disc space-y-0.5">
              {lesson.exercise.criteria.map((c) => (
                <li key={c.label}>{c.label}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <label className="sr-only" htmlFor="exercise-answer">
          {t.learn.yourAnswer}
        </label>
        <Textarea id="exercise-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={t.learn.yourAnswer} className="min-h-32 font-mono text-[13px]" maxLength={2000} data-testid="exercise-answer" />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!answer.trim() || tutor.busy}
            onClick={async () => {
              const text = answer.trim();
              await tutor.send("check", text, text);
              actions.submitExercise(lesson.id, lesson.skill);
            }}
            data-testid="exercise-check"
          >
            <ListChecks />
            {t.learn.checkAnswer}
          </Button>
          {submitted ? (
            <span className="inline-flex items-center gap-1 text-xs text-success">
              <Check className="size-3.5" />
              {t.learn.exerciseSubmitted}
            </span>
          ) : null}
        </div>
        <p className="text-xs text-subtle">{t.learn.exerciseNote}</p>
      </CardContent>
    </Card>
  );
}

function LessonBody({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const { state, actions } = useLearning();
  const tutor = useTutor(lesson);
  const review = needsReview(state, lesson.id);
  const done = isLessonCompleted(state.progress[lesson.id]);
  const attempts = state.quizAttempts.filter((a) => a.lessonId === lesson.id);

  useEffect(() => {
    actions.startLesson(lesson.id, lesson.skill);
  }, [actions, lesson.id, lesson.skill]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{lesson.skill}</Badge>
          <EngineBadge engine={lesson.engine} />
          {done ? (
            <Badge tone="green">
              <CheckCircle2 />
              {t.learn.completed}
            </Badge>
          ) : null}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]" data-testid="lesson-title">
          {lesson.title}
        </h1>
        {lesson.engine === "demo" ? <p className="text-xs text-muted">{t.learn.demoNote}</p> : null}
        {lesson.engine === "outline" ? <p className="text-xs text-muted">{t.learn.outlineNote}</p> : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {review.review ? <ReviewBanner lesson={lesson} topics={review.topics} /> : null}

          <Card>
            <CardHeader>
              <CardTitle>{t.learn.objectives}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5 text-sm">
                {lesson.objectives.map((o) => (
                  <li key={o} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    {o}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" />
                {t.learn.explanation}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[15px] leading-relaxed" data-testid="lesson-explanation">
              {lesson.explanation.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </CardContent>
          </Card>

          {lesson.codeExamples.length ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.learn.codeExamples}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {lesson.codeExamples.map((c) => (
                  <figure key={c.title} className="space-y-1.5">
                    <figcaption className="text-sm font-medium">{c.title}</figcaption>
                    <pre className="overflow-x-auto rounded-xl border border-border bg-surface-2 p-3 text-[13px] leading-relaxed">
                      <code>{c.code}</code>
                    </pre>
                    <p className="text-sm text-muted">{c.explanation}</p>
                  </figure>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <ExerciseCard lesson={lesson} tutor={tutor} />

          {lesson.takeaways.length ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.learn.takeaways}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-inside list-disc space-y-1 text-sm">
                  {lesson.takeaways.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {lesson.resources.length ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.learn.resources}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {lesson.resources.map((r) => (
                  <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                    <ExternalLink className="size-3.5" />
                    {r.title}
                  </a>
                ))}
                <p className="text-xs text-subtle">{t.learn.resourcesNote}</p>
              </CardContent>
            </Card>
          ) : null}

          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex-1 space-y-1">
              <p className="font-medium">{lesson.quiz.length ? t.learn.quizCta : t.learn.noQuiz}</p>
              {attempts.length ? <p className="text-sm text-muted">{t.learn.lastScore(attempts[attempts.length - 1].objective.correct, attempts[attempts.length - 1].objective.total)}</p> : null}
            </div>
            {lesson.quiz.length ? (
              <Button asChild>
                <Link href={`/learn/${encodeURIComponent(lesson.id)}/quiz`} data-testid="start-quiz">
                  <ListChecks />
                  {attempts.length ? t.learn.retakeQuiz : t.learn.takeQuiz}
                </Link>
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => actions.completeLesson(lesson.id, lesson.skill)} disabled={done}>
                <Check />
                {t.learn.markDone}
              </Button>
            )}
          </Card>

          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-subtle">{t.learn.nextTopic}</p>
              <p className="font-medium">{lesson.next?.title ?? t.learn.nextInterview}</p>
              {review.review ? <p className="mt-1 text-xs text-warning">{t.learn.reviewFirst}</p> : null}
            </div>
            {lesson.next?.lessonId ? (
              <Button variant={review.review ? "secondary" : "primary"} asChild>
                <Link href={`/learn/${encodeURIComponent(lesson.next.lessonId)}`} data-testid="next-lesson">
                  {t.common.next}
                  <ArrowRight />
                </Link>
              </Button>
            ) : (
              <Button variant="ai" asChild>
                <Link href="/interview">
                  <MessagesSquare />
                  {t.learn.startInterview}
                </Link>
              </Button>
            )}
          </Card>
        </div>

        <TutorPanel lesson={lesson} tutor={tutor} />
      </div>
    </div>
  );
}

export function LessonView({ lessonId }: { lessonId: string }) {
  const { t } = useI18n();
  const { enabled, ready } = useLearning();
  const load = useLessonContent(lessonId);
  if (ready && !enabled) return <LearningGate />;
  if (load.status === "loading")
    return (
      <div className="mx-auto max-w-6xl space-y-3">
        <p className="text-sm text-muted">{t.learn.generating}</p>
        <Skeleton className="h-96" />
      </div>
    );
  if (load.status === "missing")
    return (
      <EmptyState
        icon={<X />}
        title={t.learn.lessonMissing}
        action={
          <Button asChild>
            <Link href="/learn">{t.learn.title}</Link>
          </Button>
        }
      />
    );
  return <LessonBody key={`${load.lesson.id}:${load.lesson.locale}`} lesson={load.lesson} />;
}

