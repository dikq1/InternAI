"use client";
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Info, ListChecks, MessagesSquare, Plus, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import { EvidenceBadges, LearningGate } from "@/components/learning/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { findLessonRef, isLessonCompleted, nextRecommendedLesson, pathProgress, skillEvidence, trackedSkills, weakTopics } from "@/lib/learning/progress";
import { useLearning } from "@/lib/learning/store";
import { useStore } from "@/lib/store/store";
import { formatDate } from "@/lib/utils";

export function MyLearningView() {
  const { t, locale } = useI18n();
  const { ready: storeReady, data } = useStore();
  const { ready, enabled, state } = useLearning();

  if (!storeReady || (enabled && !ready)) return <Skeleton className="mx-auto h-96 max-w-5xl" />;
  if (!enabled) return <LearningGate />;

  const active = state.paths.filter((p) => p.status === "active");
  const next = nextRecommendedLesson(state);
  const completed = Object.values(state.progress)
    .filter(isLessonCompleted)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const titleOf = (id: string) => findLessonRef(state, id)?.ref.title ?? state.lessons[`${id}:${locale}`]?.title ?? id;
  const skills = trackedSkills(state, data.profile).map((s) => skillEvidence(s, state, data.profile));
  const weak = weakTopics(state.quizAttempts);
  const attempts = [...state.quizAttempts].reverse().slice(0, 10);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={t.myLearning.title}
        subtitle={t.myLearning.subtitle}
        actions={
          <Button asChild>
            <Link href="/learn">
              <Plus />
              {t.myLearning.newPath}
            </Link>
          </Button>
        }
      />

      {next ? (
        <Card className="flex flex-col gap-4 border-primary/20 bg-primary-soft/40 p-5 sm:flex-row sm:items-center" data-testid="next-lesson-card">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background text-primary shadow-card">{next.reason === "review" ? <RotateCcw className="size-5" /> : <BookOpen className="size-5" />}</span>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-subtle">{next.reason === "review" ? t.myLearning.reviewNext : t.myLearning.nextLesson}</p>
            <p className="font-medium">{next.lesson.title}</p>
            <p className="text-xs text-muted">{next.path.targetTitle}</p>
          </div>
          <Button asChild>
            <Link href={`/learn/${encodeURIComponent(next.lesson.id)}`}>
              {t.myLearning.continue}
              <ArrowRight />
            </Link>
          </Button>
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t.myLearning.activePaths}</h2>
        {active.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((p) => {
              const prog = pathProgress(p, state);
              return (
                <Card key={p.id} className="space-y-3 p-5" data-testid="active-path">
                  <div>
                    <p className="font-medium">{p.targetTitle}</p>
                    <p className="text-xs text-muted">{p.skills.map((s) => s.skill).join(", ")}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted">
                      <span>{t.learn.progress}</span>
                      <span className="tabular-nums">
                        {prog.done}/{prog.total}
                      </span>
                    </div>
                    <Progress value={prog.percent} tone="violet" />
                  </div>
                  <Button variant="secondary" size="sm" asChild>
                    <Link href={`/learn?internship=${encodeURIComponent(p.internshipId)}`}>
                      {t.myLearning.openPath}
                      <ArrowRight />
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<GraduationCap />}
            title={t.myLearning.noPaths}
            text={t.myLearning.noPathsText}
            action={
              <Button asChild>
                <Link href="/learn">{t.myLearning.newPath}</Link>
              </Button>
            }
          />
        )}
      </section>

      <Card data-testid="skills-evidence">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="size-4 text-primary" />
            {t.myLearning.skills}
          </CardTitle>
          <CardDescription>{t.myLearning.skillsText}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {skills.length ? (
            <ul className="divide-y divide-border">
              {skills.map((s) => (
                <li key={s.skill} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between" data-testid={`skill-row-${s.skill}`}>
                  <span className="text-sm font-medium">{s.skill}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <EvidenceBadges levels={s.levels} />
                    {s.completedLessons ? <span className="text-xs text-muted">{t.learn.lessonsDone(s.completedLessons)}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t.myLearning.noSkills}</p>
          )}
          <div className="grid gap-2 rounded-xl bg-surface p-3 text-xs text-muted sm:grid-cols-3">
            <p>
              <span className="font-medium text-foreground">{t.learn.evidence.self_reported}</span> — {t.myLearning.legendSelf}
            </p>
            <p>
              <span className="font-medium text-foreground">{t.learn.evidence.practiced}</span> — {t.myLearning.legendPracticed}
            </p>
            <p>
              <span className="font-medium text-foreground">{t.learn.evidence.demonstrated}</span> — {t.myLearning.legendDemonstrated}
            </p>
          </div>
          <p className="flex items-start gap-2 text-xs text-subtle">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {t.myLearning.noMastery}
          </p>
        </CardContent>
      </Card>

      {weak.length ? (
        <Card className="border-warning/30" data-testid="weak-topics">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RotateCcw className="size-4 text-warning" />
              {t.myLearning.weakTopics}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {weak.map((w) => (
              <Badge key={`${w.skill}-${w.topic}`} tone="amber">
                {w.skill}: {w.topic} · {t.myLearning.mistakes(w.incorrect)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-success" />
              {t.myLearning.completed}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {completed.length ? (
              <ul className="space-y-1.5 text-sm" data-testid="completed-lessons">
                {completed.map((p) => (
                  <li key={p.lessonId} className="flex items-center justify-between gap-2">
                    <Link href={`/learn/${encodeURIComponent(p.lessonId)}`} className="truncate hover:text-primary">
                      {titleOf(p.lessonId)}
                    </Link>
                    <span className="shrink-0 text-xs text-muted">{formatDate(p.completedAt, locale)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t.myLearning.noCompleted}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="size-4 text-primary" />
              {t.myLearning.quizResults}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attempts.length ? (
              <ul className="space-y-1.5 text-sm" data-testid="quiz-history">
                {attempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{titleOf(a.lessonId)}</span>
                    <span className="shrink-0 tabular-nums text-xs text-muted">
                      {a.objective.correct}/{a.objective.total} · {formatDate(a.createdAt, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t.myLearning.noQuizzes}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessagesSquare className="size-4 text-violet" />
            {t.myLearning.interviews}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {state.interviews.length ? (
            state.interviews.map((s) => (
              <Link key={s.id} href={`/interview?session=${encodeURIComponent(s.id)}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm hover:bg-surface" data-testid="interview-history-item">
                <span className="min-w-0 flex-1 truncate font-medium">{s.targetTitle}</span>
                <span className="text-xs text-muted">{formatDate(s.startedAt, locale)}</span>
                {s.summary ? <span className="text-xs text-muted">{t.interview.avg(s.summary.averageScore)}</span> : <Badge tone="blue">{t.interview.inProgress}</Badge>}
              </Link>
            ))
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">{t.interview.noHistory}</p>
              <Button variant="ai" size="sm" asChild>
                <Link href="/interview">
                  <MessagesSquare />
                  {t.learn.startInterview}
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
