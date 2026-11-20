"use client";
import { ArrowLeft, Check, CheckCircle2, ListChecks, RotateCcw, X, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EngineBadge, LearningGate, useLessonContent } from "@/components/learning/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Progress, Skeleton, Textarea } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { gradeQuiz, isQuizComplete, type QuizResponse } from "@/lib/learning/quiz";
import { needsReview } from "@/lib/learning/progress";
import { useLearning } from "@/lib/learning/store";
import type { Lesson, QuizAnswerRecord, QuizAttempt, QuizQuestion, ShortQuestion } from "@/lib/learning/types";
import { cn, newId } from "@/lib/utils";

function ChoiceList({ q, value, onChange, result }: { q: Exclude<QuizQuestion, ShortQuestion>; value: QuizResponse; onChange: (i: number) => void; result: QuizAnswerRecord | null }) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label={q.prompt}>
      {q.options.map((o, i) => {
        const chosen = value === i;
        const tone = !result ? (chosen ? "chosen" : "idle") : i === q.correctIndex ? "right" : chosen ? "wrong" : "idle";
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={!!result}
            onClick={() => onChange(i)}
            data-testid={`option-${q.id}-${i}`}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-default",
              tone === "chosen" && "border-primary bg-primary-soft",
              tone === "right" && "border-success/40 bg-success-soft",
              tone === "wrong" && "border-danger/40 bg-danger-soft",
              tone === "idle" && "border-border hover:border-border-strong",
            )}
          >
            <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border", chosen ? "border-primary bg-primary" : "border-border-strong")}>{chosen ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}</span>
            <span className="flex-1">{o}</span>
            {tone === "right" ? <Check className="size-4 shrink-0 text-success" /> : tone === "wrong" ? <X className="size-4 shrink-0 text-danger" /> : null}
          </button>
        );
      })}
    </div>
  );
}

function ShortFeedback({ q, record, aiText }: { q: ShortQuestion; record: QuizAnswerRecord; aiText: string | null | undefined }) {
  const { t } = useI18n();
  const met = record.criteriaMet ?? [];
  return (
    <div className="space-y-2 rounded-xl bg-surface p-3 text-sm" data-testid={`short-feedback-${q.id}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-subtle">{t.learn.rubric}</p>
      <ul className="space-y-1">
        {q.criteria.map((c) => (
          <li key={c.label} className="flex items-start gap-2">
            {met.includes(c.label) ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-subtle" />}
            <span className={met.includes(c.label) ? "" : "text-muted"}>{c.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">{t.learn.rubricNote(met.length, q.minCriteria)}</p>
      <p>
        <span className="font-medium">{t.learn.sampleAnswer}: </span>
        {q.sampleAnswer}
      </p>
      {aiText === undefined ? <p className="text-xs text-subtle">{t.learn.aiFeedbackLoading}</p> : null}
      {aiText ? (
        <div className="space-y-1 rounded-lg border border-violet/20 bg-violet-soft/40 p-2.5">
          <EngineBadge engine="gemini" />
          <p>{aiText}</p>
        </div>
      ) : null}
      <p className="text-xs text-subtle">{t.learn.formativeNote}</p>
    </div>
  );
}

function QuizBody({ lesson }: { lesson: Lesson }) {
  const { t, locale } = useI18n();
  const { state, actions } = useLearning();
  const [responses, setResponses] = useState<Record<string, QuizResponse>>({});
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [aiFeedback, setAiFeedback] = useState<Record<string, string | null | undefined>>({});
  const questions = lesson.quiz;
  const complete = isQuizComplete(questions, responses);

  const submit = () => {
    const { answers, objective } = gradeQuiz(questions, responses);
    const a: QuizAttempt = { id: newId("qa"), lessonId: lesson.id, skill: lesson.skill, createdAt: new Date().toISOString(), answers, objective, engine: lesson.engine };
    actions.addQuizAttempt(a, !!lesson.exercise);
    setAttempt(a);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // optional formative AI feedback for open answers
    for (const q of questions) {
      if (q.type !== "short") continue;
      setAiFeedback((f) => ({ ...f, [q.id]: undefined }));
      fetch("/api/ai/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, answer: String(responses[q.id] ?? ""), locale }) })
        .then((r) => (r.ok ? r.json() : { feedback: null }))
        .then((b: { feedback: string | null }) => setAiFeedback((f) => ({ ...f, [q.id]: b.feedback })))
        .catch(() => setAiFeedback((f) => ({ ...f, [q.id]: null })));
    }
  };

  const retry = () => {
    setResponses({});
    setAttempt(null);
    setAiFeedback({});
  };

  // adaptive review is computed over all attempts, including this one
  const review = attempt ? needsReview(state, lesson.id) : null;
  const pct = attempt && attempt.objective.total ? Math.round((attempt.objective.correct / attempt.objective.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{lesson.skill}</Badge>
          <EngineBadge engine={lesson.engine} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{t.learn.quizTitle(lesson.title)}</h1>
        <p className="text-sm text-muted">{t.learn.quizIntro}</p>
      </div>

      {attempt ? (
        <Card className="space-y-3 p-5" data-testid="quiz-result">
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-semibold" data-testid="quiz-score">
              {t.learn.score(attempt.objective.correct, attempt.objective.total)}
            </p>
            <span className="text-sm tabular-nums text-muted">{pct}%</span>
          </div>
          <Progress value={pct} tone={pct >= 80 ? "green" : "blue"} />
          <p className="text-xs text-muted">{t.learn.scoreNote}</p>
          {review?.review ? (
            <div className="rounded-xl bg-warning-soft p-3 text-sm text-warning" data-testid="quiz-review">
              <p className="font-medium">{t.learn.reviewTitle}</p>
              <p>{review.topics.length ? t.learn.reviewTopics(review.topics.join(", ")) : t.learn.reviewLow}</p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={retry}>
              <RotateCcw />
              {t.learn.retakeQuiz}
            </Button>
            <Button asChild variant={review?.review ? "primary" : "secondary"}>
              <Link href={`/learn/${encodeURIComponent(lesson.id)}`} data-testid="back-to-lesson">
                <ArrowLeft />
                {review?.review ? t.learn.goReview : t.learn.backToLesson}
              </Link>
            </Button>
          </div>
        </Card>
      ) : null}

      <ol className="space-y-4">
        {questions.map((q, idx) => {
          const record = attempt?.answers.find((a) => a.questionId === q.id) ?? null;
          return (
            <li key={q.id}>
              <Card className="space-y-3 p-5" data-testid={`question-${q.id}`}>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-semibold text-foreground">{t.learn.questionN(idx + 1, questions.length)}</span>
                  <Badge tone="neutral">{t.learn.qtype[q.type]}</Badge>
                  {record && record.correct !== null ? record.correct ? <Badge tone="green">{t.learn.correct}</Badge> : <Badge tone="red">{t.learn.incorrect}</Badge> : null}
                </div>
                {q.type === "scenario" ? <p className="rounded-xl border-l-4 border-violet/40 bg-violet-soft/30 px-3 py-2 text-sm">{q.scenario}</p> : null}
                <p className="font-medium">{q.prompt}</p>
                {q.type === "short" ? (
                  <>
                    <label className="sr-only" htmlFor={`ans-${q.id}`}>
                      {t.learn.yourAnswer}
                    </label>
                    <Textarea
                      id={`ans-${q.id}`}
                      value={typeof responses[q.id] === "string" ? (responses[q.id] as string) : ""}
                      disabled={!!attempt}
                      maxLength={2000}
                      onChange={(e) => setResponses((r) => ({ ...r, [q.id]: e.target.value }))}
                      placeholder={t.learn.yourAnswer}
                      data-testid={`answer-${q.id}`}
                    />
                  </>
                ) : (
                  <ChoiceList q={q} value={responses[q.id]} onChange={(i) => setResponses((r) => ({ ...r, [q.id]: i }))} result={record} />
                )}
                {record ? (
                  q.type === "short" ? (
                    <ShortFeedback q={q} record={record} aiText={aiFeedback[q.id]} />
                  ) : (
                    <div className="space-y-1 rounded-xl bg-surface p-3 text-sm">
                      {!record.correct ? (
                        <p>
                          <span className="font-medium">{t.learn.correctAnswer}: </span>
                          {q.options[q.correctIndex]}
                        </p>
                      ) : null}
                      <p className="text-muted">{q.explanation}</p>
                    </div>
                  )
                ) : null}
              </Card>
            </li>
          );
        })}
      </ol>

      {!attempt ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {!complete ? <span className="text-xs text-muted">{t.learn.answerAll}</span> : null}
          <Button onClick={submit} disabled={!complete} data-testid="submit-quiz">
            <ListChecks />
            {t.learn.submitQuiz}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function QuizView({ lessonId }: { lessonId: string }) {
  const { t } = useI18n();
  const { enabled, ready } = useLearning();
  const load = useLessonContent(lessonId);
  if (ready && !enabled) return <LearningGate />;
  if (load.status === "loading") return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  if (load.status === "missing" || !load.lesson.quiz.length)
    return (
      <EmptyState
        icon={<ListChecks />}
        title={load.status === "missing" ? t.learn.lessonMissing : t.learn.noQuiz}
        action={
          <Button asChild variant="secondary">
            <Link href={`/learn/${encodeURIComponent(lessonId)}`}>{t.learn.backToLesson}</Link>
          </Button>
        }
      />
    );
  return <QuizBody key={`${load.lesson.id}:${load.lesson.locale}`} lesson={load.lesson} />;
}
