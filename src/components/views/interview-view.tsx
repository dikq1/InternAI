"use client";
import { ArrowRight, Bot, CheckCircle2, Flag, History, Info, MessagesSquare, Play, Send, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { EngineBadge, LearningGate } from "@/components/learning/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, Skeleton, Textarea } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { buildInterviewPlan, evaluateAnswerDeterministic, nextInterviewQuestion, summarizeInterview } from "@/lib/learning/interview";
import { useLearning } from "@/lib/learning/store";
import type { AnswerEvaluation, ContentEngine, InterviewQuestion, InterviewSession } from "@/lib/learning/types";
import { useStore } from "@/lib/store/store";
import { cn, formatDate, newId } from "@/lib/utils";
import { InternshipPicker } from "./internship-picker";

async function post<T>(body: unknown): Promise<T | null> {
  try {
    const r = await fetch("/api/ai/interview", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

function ScoreDots({ score }: { score: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${score}/3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("size-2 rounded-full", i <= score ? (score >= 2 ? "bg-success" : "bg-warning") : "bg-surface-2")} />
      ))}
    </span>
  );
}

function Summary({ session }: { session: InterviewSession }) {
  const { t } = useI18n();
  const s = session.summary;
  if (!s) return null;
  return (
    <Card className="space-y-4 p-5" data-testid="interview-summary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t.interview.summaryTitle}</h2>
        <span className="text-sm text-muted">{t.interview.avg(s.averageScore)}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-success/20 bg-success-soft/40 p-3">
          <p className="mb-1.5 text-sm font-medium">{t.interview.strong}</p>
          {s.strong.length ? (
            <ul className="space-y-1 text-sm">
              {s.strong.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">—</p>
          )}
        </div>
        <div className="rounded-xl border border-warning/25 bg-warning-soft/40 p-3" data-testid="interview-improve">
          <p className="mb-1.5 text-sm font-medium">{t.interview.improve}</p>
          {s.improve.length ? (
            <ul className="space-y-1 text-sm">
              {s.improve.map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">—</p>
          )}
        </div>
      </div>
      {s.missingConcepts.length ? (
        <div>
          <p className="mb-1.5 text-sm font-medium">{t.interview.missingConcepts}</p>
          <div className="flex flex-wrap gap-1.5">
            {s.missingConcepts.map((m) => (
              <Badge key={m} tone="red">
                {m}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
      {s.recommendedLessons.length ? (
        <div>
          <p className="mb-1.5 text-sm font-medium">{t.interview.recommended}</p>
          <div className="flex flex-col gap-1.5" data-testid="interview-lessons">
            {s.recommendedLessons.map((l) => (
              <Link key={l.id} href={`/learn/${encodeURIComponent(l.id)}`} className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
                <ArrowRight className="size-3.5" />
                {l.title}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <div className="rounded-xl bg-surface p-3 text-sm">
        <p className="font-medium">{t.interview.nextPractice}</p>
        <p className="text-muted">{s.nextPractice}</p>
      </div>
      <p className="flex items-start gap-2 text-xs text-subtle">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        {t.interview.disclaimer}
      </p>
    </Card>
  );
}

function Transcript({ session }: { session: InterviewSession }) {
  const { t } = useI18n();
  return (
    <div className="space-y-4" data-testid="interview-transcript">
      {session.turns.map((turn, i) => (
        <div key={i} className="space-y-2">
          <div className="flex gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-violet-soft text-violet">
              <Bot className="size-3.5" />
            </span>
            <div className="max-w-[85%] space-y-1 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
              <div className="flex flex-wrap gap-1">
                <Badge tone="neutral">{turn.question.kind === "technical" ? (turn.question.skill ?? t.interview.technical) : t.interview.behavioral}</Badge>
                <Badge tone="neutral">{t.interview.difficulty(turn.question.difficulty)}</Badge>
                {turn.isFollowUp ? <Badge tone="violet">{t.interview.followUp}</Badge> : null}
              </div>
              <p>{turn.question.text}</p>
            </div>
          </div>
          <div className="flex flex-row-reverse gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <User className="size-3.5" />
            </span>
            <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-primary-soft px-3 py-2 text-sm">{turn.answer || "—"}</p>
          </div>
          <div className="ml-9 space-y-1 rounded-xl border border-border bg-background p-3 text-sm" data-testid="turn-feedback">
            <div className="flex flex-wrap items-center gap-2">
              <ScoreDots score={turn.evaluation.score} />
              <span className="text-xs text-muted">{t.interview.scoreLabel(turn.evaluation.score)}</span>
              <EngineBadge engine={turn.engine} />
            </div>
            <p>{turn.evaluation.feedback}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ActiveInterview({ session, onUpdate }: { session: InterviewSession; onUpdate: (s: InterviewSession) => void }) {
  const { t, locale } = useI18n();
  const { state } = useLearning();
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const current = nextInterviewQuestion(session);

  const finish = (s: InterviewSession) => onUpdate({ ...s, finishedAt: new Date().toISOString(), summary: summarizeInterview(s.turns, state, locale) });

  const submit = async () => {
    if (!current) return;
    setBusy(true);
    const text = answer.trim();
    const res = await post<{ evaluation: AnswerEvaluation; engine: ContentEngine }>({ action: "evaluate", locale, question: current.question, answer: text });
    const evaluation = res?.evaluation ?? evaluateAnswerDeterministic(current.question, text, locale);
    const engine: ContentEngine = res?.engine ?? "demo";
    const next: InterviewSession = { ...session, turns: [...session.turns, { question: current.question, isFollowUp: current.isFollowUp, answer: text, evaluation, engine }] };
    setAnswer("");
    setBusy(false);
    if (!nextInterviewQuestion(next)) finish(next);
    else onUpdate(next);
  };

  return (
    <div className="space-y-6">
      <Transcript session={session} />
      {current && !session.finishedAt ? (
        <Card className="space-y-3 p-5" data-testid="interview-question">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-semibold text-foreground">{t.interview.questionN(session.turns.length + 1)}</span>
            <Badge tone="neutral">{current.question.kind === "technical" ? (current.question.skill ?? t.interview.technical) : t.interview.behavioral}</Badge>
            <Badge tone="neutral">{t.interview.difficulty(current.question.difficulty)}</Badge>
            {current.isFollowUp ? <Badge tone="violet">{t.interview.followUp}</Badge> : null}
          </div>
          <p className="flex gap-2 text-[15px] font-medium">
            <Bot className="mt-0.5 size-4 shrink-0 text-violet" />
            {current.question.text}
          </p>
          <label className="sr-only" htmlFor="interview-answer">
            {t.interview.answerPlaceholder}
          </label>
          <Textarea id="interview-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={t.interview.answerPlaceholder} className="min-h-32" maxLength={4000} data-testid="interview-answer" />
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => finish(session)} disabled={busy || !session.turns.length}>
              <Flag />
              {t.interview.finishEarly}
            </Button>
            <Button onClick={submit} disabled={busy || !answer.trim()} data-testid="interview-submit">
              <Send />
              {busy ? t.interview.evaluating : t.interview.submit}
            </Button>
          </div>
        </Card>
      ) : null}
      <Summary session={session} />
    </div>
  );
}

export function InterviewView() {
  const { t, locale } = useI18n();
  const { ready: storeReady, data, matches, recommendations, status } = useStore();
  const { ready, enabled, state, actions } = useLearning();
  const params = useSearchParams();
  const router = useRouter();
  const selected = params.get("internship") ?? recommendations[0]?.internshipId ?? "";
  const [activeId, setActiveId] = useState<string | null>(params.get("session"));
  const [starting, setStarting] = useState(false);

  if (!storeReady || (enabled && !ready)) return <Skeleton className="mx-auto h-96 max-w-4xl" />;
  if (!enabled) return <LearningGate />;

  const internship = data.internships.find((i) => i.id === selected);
  const active = state.interviews.find((s) => s.id === activeId) ?? null;

  const start = async () => {
    if (!internship) return;
    setStarting(true);
    const focus = matches[internship.id]?.missingRequired ?? [];
    let plan: InterviewQuestion[] | null = null;
    let engine: ContentEngine = "demo";
    if (status.gemini) {
      const res = await post<{ questions: InterviewQuestion[] | null }>({
        action: "plan",
        locale,
        position: internship.position,
        requiredSkills: internship.requiredSkills,
        preferredSkills: internship.preferredSkills,
        focusSkills: focus,
        responsibilities: internship.responsibilities,
      });
      if (res?.questions) {
        plan = res.questions;
        engine = "gemini";
      }
    }
    plan ??= buildInterviewPlan(internship, focus, locale);
    const session: InterviewSession = { id: newId("iv"), internshipId: internship.id, targetTitle: `${internship.position} — ${internship.companyName}`, startedAt: new Date().toISOString(), finishedAt: null, engine, plan, turns: [], summary: null };
    actions.saveInterview(session);
    setActiveId(session.id);
    setStarting(false);
  };

  const history = state.interviews.filter((s) => s.id !== active?.id);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.interview.title} subtitle={t.interview.subtitle} />

      {active ? (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium">{active.targetTitle}</p>
              <EngineBadge engine={active.engine} />
            </div>
            <Button variant="secondary" size="sm" onClick={() => setActiveId(null)}>
              <MessagesSquare />
              {t.interview.newSession}
            </Button>
          </div>
          {active.engine === "demo" ? <p className="mb-4 rounded-xl bg-warning-soft px-3 py-2 text-xs text-warning">{t.interview.demoNote}</p> : null}
          <ActiveInterview session={active} onUpdate={(s) => actions.saveInterview(s)} />
        </>
      ) : (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t.interview.setupTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InternshipPicker value={selected} onChange={(id) => router.replace(`/interview?internship=${encodeURIComponent(id)}`)} testId="interview-select" />
            {internship ? (
              <div className="space-y-2 text-sm text-muted">
                <p>{t.interview.setupText}</p>
                <div className="flex flex-wrap gap-1.5">
                  {internship.requiredSkills.map((s) => (
                    <Badge key={s} tone={matches[internship.id]?.missingRequired.includes(s) ? "red" : "neutral"}>
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            <Button onClick={start} disabled={!internship || starting} data-testid="start-interview">
              <Play />
              {starting ? t.interview.preparing : t.interview.start}
            </Button>
            <p className="flex items-start gap-2 text-xs text-subtle">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {t.interview.disclaimer}
            </p>
          </CardContent>
        </Card>
      )}

      {history.length ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4" />
              {t.interview.history}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveId(s.id)}
                className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-left text-sm hover:bg-surface"
              >
                {s.finishedAt ? <CheckCircle2 className="size-4 text-success" /> : <Play className="size-4 text-primary" />}
                <span className="min-w-0 flex-1 truncate font-medium">{s.targetTitle}</span>
                <span className="text-xs text-muted">{formatDate(s.startedAt, locale)}</span>
                {s.summary ? <span className="text-xs text-muted">{t.interview.avg(s.summary.averageScore)}</span> : <Badge tone="blue">{t.interview.inProgress}</Badge>}
              </button>
            ))}
          </CardContent>
        </Card>
      ) : !active ? (
        <EmptyState icon={<MessagesSquare />} title={t.interview.noHistory} className="mt-6" />
      ) : null}
    </div>
  );
}
