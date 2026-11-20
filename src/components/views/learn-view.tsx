"use client";
import { Archive, ArrowRight, CalendarDays, CheckCircle2, Circle, Clock, FlaskConical, MessagesSquare, RotateCcw, Sparkles, Target, Wand2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LearningGate } from "@/components/learning/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Field, Input, PageHeader, Progress, Select, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { hasCuratedContent } from "@/lib/learning/content";
import { generateLearningPath } from "@/lib/learning/path";
import { isLessonCompleted, needsReview, pathProgress } from "@/lib/learning/progress";
import { whatIf } from "@/lib/learning/simulator";
import { useLearning } from "@/lib/learning/store";
import type { KnowledgeLevel, LearningPath } from "@/lib/learning/types";
import { canonicalSkill } from "@/lib/skills/taxonomy";
import { useStore } from "@/lib/store/store";
import { cn, newId } from "@/lib/utils";
import { InternshipPicker } from "./internship-picker";

const LEVELS: KnowledgeLevel[] = ["none", "basic", "some"];

function Builder({ internshipId, onCreated }: { internshipId: string; onCreated: (p: LearningPath) => void }) {
  const { t, locale } = useI18n();
  const { data, matches } = useStore();
  const { state, actions } = useLearning();
  const internship = data.internships.find((i) => i.id === internshipId);
  const match = matches[internshipId];
  const required = useMemo(() => (match?.missingRequired ?? []).map(canonicalSkill), [match]);
  const preferred = useMemo(() => (match?.missingPreferred ?? []).map(canonicalSkill), [match]);
  const [hours, setHours] = useState(data.profile?.weeklyStudyHours ?? 6);
  const [levels, setLevels] = useState<Record<string, KnowledgeLevel>>({});
  const skills = [...required, ...preferred];

  if (!internship) return null;
  if (!match) return <EmptyState icon={<Target />} title={t.skillGap.empty} text={t.dashboard.noSkills} />;

  const create = () => {
    const path = generateLearningPath({
      id: newId("lp"),
      internshipId: internship.id,
      targetTitle: `${internship.position} — ${internship.companyName}`,
      missingRequired: required,
      missingPreferred: preferred,
      levels,
      hoursPerWeek: hours,
      locale,
    });
    // one active plan per internship: the previous one is archived, its progress kept
    for (const old of state.paths) if (old.status === "active" && old.internshipId === internship.id) actions.archivePath(old.id);
    actions.savePath(path);
    onCreated(path);
  };

  return (
    <Card className="mb-6" data-testid="path-builder">
      <CardHeader>
        <CardTitle>{t.learn.builderTitle}</CardTitle>
        <CardDescription>{t.learn.builderText}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="text-[13px] font-medium">{t.learn.step1}</p>
          {skills.length ? (
            <div className="flex flex-wrap gap-1.5" data-testid="missing-skills">
              {required.map((s) => (
                <Badge key={s} tone="red">
                  {s} · {t.skillGap.priorityRequired}
                </Badge>
              ))}
              {preferred.map((s) => (
                <Badge key={s} tone="amber">
                  {s} · {t.skillGap.priorityOptional}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">{t.learn.noMissing}</p>
          )}
        </div>

        {skills.length ? (
          <>
            <Field label={t.learn.step2} htmlFor="learn-hours" hint={t.learn.hoursHint}>
              <Input id="learn-hours" type="number" min={1} max={60} value={hours} onChange={(e) => setHours(Math.min(60, Math.max(1, Number(e.target.value) || 1)))} className="w-28" data-testid="hours-input" />
            </Field>
            <div className="space-y-2">
              <p className="text-[13px] font-medium">{t.learn.step3}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {skills.map((s) => (
                  <div key={s} className="flex items-center justify-between gap-3 rounded-[10px] border border-border bg-surface px-3 py-2">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      {s}
                      {hasCuratedContent(s) ? (
                        <Badge tone="amber" title={t.learn.curatedHint}>
                          <FlaskConical />
                          {t.learn.curated}
                        </Badge>
                      ) : null}
                    </span>
                    <div className="w-44">
                      <Select value={levels[s] ?? "none"} onChange={(e) => setLevels((l) => ({ ...l, [s]: e.target.value as KnowledgeLevel }))} aria-label={`${t.learn.step3}: ${s}`} data-testid={`level-${s}`}>
                        {LEVELS.map((lv) => (
                          <option key={lv} value={lv}>
                            {t.learn.levels[lv]}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <Button onClick={create} data-testid="generate-path">
              <Wand2 />
              {t.learn.generate}
            </Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

function WhatIfCard({ path }: { path: LearningPath }) {
  const { t } = useI18n();
  const { data } = useStore();
  const { state } = useLearning();
  const internship = data.internships.find((i) => i.id === path.internshipId);
  const profile = data.profile;
  if (!internship || !profile) return null;
  const r = whatIf(profile, internship, state);
  if (!r.rows.length) return null;
  return (
    <Card data-testid="what-if">
      <CardHeader>
        <CardTitle>{t.learn.whatIfTitle}</CardTitle>
        <CardDescription>{t.learn.whatIfText}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-3">
            <p className="text-xs text-muted">{t.learn.whatIfNow}</p>
            <p className="text-2xl font-semibold tabular-nums">{r.currentScore}%</p>
          </div>
          <div className="rounded-xl border border-dashed border-violet/40 bg-violet-soft/40 p-3">
            <p className="text-xs text-muted">{t.learn.whatIfAll}</p>
            <p className="text-2xl font-semibold tabular-nums text-violet">{r.allSkillsScore}%</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">{t.learn.skill}</th>
                <th className="py-2 pr-3 font-medium">{t.learn.whatIfHypothetical}</th>
                <th className="py-2 pr-3 font-medium">{t.learn.whatIfActual}</th>
                <th className="py-2 font-medium">{t.learn.whatIfDemonstrated}</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row) => (
                <tr key={row.skill} className="border-t border-border">
                  <td className="py-2 pr-3 font-medium">{row.skill}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {r.currentScore}% → <span className="font-semibold text-violet">{row.hypotheticalScore}%</span>
                  </td>
                  <td className="py-2 pr-3 text-muted">{t.learn.lessonsDone(row.completedLessons)}</td>
                  <td className="py-2">{row.evidence.includes("demonstrated") ? <Badge tone="green">{t.learn.evidence.demonstrated}</Badge> : <span className="text-xs text-subtle">{t.learn.notYet}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-subtle">{t.learn.whatIfNote}</p>
      </CardContent>
    </Card>
  );
}

export function PathView({ path }: { path: LearningPath }) {
  const { t } = useI18n();
  const { state, actions } = useLearning();
  const prog = pathProgress(path, state);
  const byId = new Map(path.lessons.map((l) => [l.id, l]));
  return (
    <div className="space-y-6" data-testid="learning-path">
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-subtle">{t.learn.pathFor}</p>
            <h2 className="text-lg font-semibold">{path.targetTitle}</h2>
            <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-4" />
                {t.learn.weeks(path.weeks.length)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" />
                {t.learn.hoursPerWeek(path.hoursPerWeek)}
              </span>
            </p>
          </div>
          <div className="w-full max-w-xs space-y-1">
            <div className="flex justify-between text-xs text-muted">
              <span>{t.learn.progress}</span>
              <span className="tabular-nums" data-testid="path-progress">
                {prog.done}/{prog.total}
              </span>
            </div>
            <Progress value={prog.percent} tone="violet" />
          </div>
        </div>
        {path.deferred.length ? <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">{t.learn.deferred(path.deferred.join(", "))}</p> : null}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {path.weeks.map((w) => (
          <Card key={w.week} className="flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{t.roadmap.week(w.week)}</CardTitle>
                <span className="text-xs text-muted">{t.learn.estHours(w.hours)}</span>
              </div>
              {w.focus.length ? <CardDescription>{w.focus.join(", ")}</CardDescription> : null}
            </CardHeader>
            <CardContent className="flex-1 space-y-2">
              {w.lessonIds.map((id) => {
                const l = byId.get(id)!;
                const done = isLessonCompleted(state.progress[id]);
                const review = done && needsReview(state, id).review;
                const started = !!state.progress[id];
                return (
                  <Link
                    key={id}
                    href={`/learn/${encodeURIComponent(id)}`}
                    data-testid={`path-lesson-${id}`}
                    className="flex items-start gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm transition-colors hover:border-border-strong hover:bg-surface"
                  >
                    {done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <Circle className={cn("mt-0.5 size-4 shrink-0", started ? "text-primary" : "text-subtle")} />}
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{l.title}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {l.required ? <Badge tone="red">{t.skillGap.priorityRequired}</Badge> : <Badge tone="amber">{t.skillGap.priorityOptional}</Badge>}
                        {review ? (
                          <Badge tone="amber">
                            <RotateCcw />
                            {t.learn.reviewBadge}
                          </Badge>
                        ) : null}
                      </span>
                    </span>
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-subtle" />
                  </Link>
                );
              })}
              {w.milestone === "review_interview" ? (
                <div className="space-y-2 rounded-xl border border-dashed border-violet/40 bg-violet-soft/30 p-3">
                  <p className="text-sm font-medium">{t.learn.week4Title}</p>
                  <p className="text-xs text-muted">{t.learn.week4Text}</p>
                  <Button variant="ai" size="sm" asChild>
                    <Link href={`/interview?internship=${encodeURIComponent(path.internshipId)}`} data-testid="path-interview">
                      <MessagesSquare />
                      {t.learn.startInterview}
                    </Link>
                  </Button>
                </div>
              ) : null}
              {!w.lessonIds.length && w.milestone !== "review_interview" ? <p className="text-sm text-subtle">{t.learn.freeWeek}</p> : null}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.learn.skillsInPath}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {path.skills.map((s) => (
            <div key={s.skill} className="rounded-xl border border-border px-3 py-2 text-sm">
              <span className="font-medium">{s.skill}</span> <span className="text-xs text-muted">· {t.learn.levels[s.level]}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <WhatIfCard path={path} />

      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => actions.archivePath(path.id)}>
          <Archive />
          {t.learn.archive}
        </Button>
      </div>
    </div>
  );
}

export function LearnView() {
  const { t } = useI18n();
  const { ready: storeReady, recommendations } = useStore();
  const { ready, enabled, state } = useLearning();
  const params = useSearchParams();
  const router = useRouter();
  const selected = params.get("internship") ?? recommendations[0]?.internshipId ?? "";
  const [showBuilder, setShowBuilder] = useState(false);

  if (!storeReady || (enabled && !ready)) return <Skeleton className="mx-auto h-96 max-w-5xl" />;
  if (!enabled) return <LearningGate />;

  const path = state.paths.find((p) => p.status === "active" && p.internshipId === selected) ?? null;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={t.learn.title}
        subtitle={t.learn.subtitle}
        actions={
          <Button variant="secondary" asChild>
            <Link href="/my-learning">
              <Sparkles />
              {t.nav.myLearning}
            </Link>
          </Button>
        }
      />
      <div className="mb-6 max-w-xl">
        <InternshipPicker value={selected} onChange={(id) => router.replace(`/learn?internship=${encodeURIComponent(id)}`)} testId="learn-internship-select" />
      </div>
      {path && !showBuilder ? (
        <>
          <div className="mb-4 flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setShowBuilder(true)}>
              <Wand2 />
              {t.learn.rebuild}
            </Button>
          </div>
          <PathView path={path} />
        </>
      ) : selected ? (
        <Builder key={selected} internshipId={selected} onCreated={() => setShowBuilder(false)} />
      ) : (
        <EmptyState icon={<Target />} title={t.skillGap.select} />
      )}
    </div>
  );
}
