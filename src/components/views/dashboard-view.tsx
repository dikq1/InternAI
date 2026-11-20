"use client";
import { ArrowRight, Bookmark, Briefcase, CalendarClock, GraduationCap, Map as MapIcon, Send, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DeadlineBadge, MatchRing, SkillChip, StatusBadge } from "@/components/internships/bits";
import { InternshipCard } from "@/components/internships/internship-card";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, Select, Skeleton } from "@/components/ui/primitives";
import { sortApplications } from "@/lib/applications";
import { compareByDeadline, daysUntilDeadline } from "@/lib/deadlines";
import { effectiveStatus, type InternshipSort } from "@/lib/filters";
import { useI18n } from "@/lib/i18n/provider";
import { nextRecommendedLesson, pathProgress } from "@/lib/learning/progress";
import { useLearning } from "@/lib/learning/store";
import { skillDemand } from "@/lib/matching/engine";
import { profileCompletion } from "@/lib/profile";
import { roadmapProgress } from "@/lib/roadmap/generator";
import { useStore } from "@/lib/store/store";
import type { Internship, MatchResult } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { ApplicationCard } from "./applications-view";

/** Recommendations relevant enough to sort by deadline (never surface weak matches just because they close soon). */
const MIN_RELEVANT_SCORE = 50;
const SHOWN = 3;

function relevantPool(recs: MatchResult[]): MatchResult[] {
  const good = recs.filter((m) => m.eligibility.status !== "ineligible" && m.score >= MIN_RELEVANT_SCORE);
  return good.length >= SHOWN ? good : recs.slice(0, SHOWN * 2);
}

function sortRecommendations(pool: MatchResult[], byId: Map<string, Internship>, sort: InternshipSort): MatchResult[] {
  const list = [...pool];
  const newest = (a: MatchResult, b: MatchResult) => {
    const ia = byId.get(a.internshipId)!;
    const ib = byId.get(b.internshipId)!;
    return (ib.publishedAt ?? ib.createdAt).localeCompare(ia.publishedAt ?? ia.createdAt);
  };
  if (sort === "match") return list; // already ranked by the matching engine
  if (sort === "newest") return list.sort(newest);
  const withDeadline = (m: MatchResult) => ({ m, deadline: byId.get(m.internshipId)!.deadline });
  return list
    .map(withDeadline)
    .sort((a, b) => compareByDeadline(a, b, new Date(), (x, y) => y.m.score - x.m.score))
    .map((x) => x.m);
}

export function DashboardView() {
  const { t, locale } = useI18n();
  const { ready, data, recommendations, matches } = useStore();
  const learning = useLearning();
  const [sort, setSort] = useState<InternshipSort>("deadline");
  const byId = useMemo(() => new Map(data.internships.map((i) => [i.id, i])), [data.internships]);

  if (!ready || !data.profile)
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-24" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </div>
    );

  const p = data.profile;
  const completion = profileCompletion(p);
  const pool = relevantPool(recommendations);
  const top = sortRecommendations(pool, byId, sort).slice(0, SHOWN);
  const demand = skillDemand(recommendations, 10).slice(0, 5);
  const saved = data.saved.map((id) => byId.get(id)).filter((i): i is Internship => !!i);
  const roadmap = data.roadmaps[0];
  const progress = roadmap ? roadmapProgress(roadmap) : null;
  const goodMatches = recommendations.filter((m) => m.score >= 60 && m.eligibility.status !== "ineligible").length;
  const applications = sortApplications(data.applications);
  const firstName = p.fullName.split(/\s+/)[0] || "👋";

  // saved + relevant recommendations that are still open and not yet applied to
  const upcomingIds = new Set([...data.saved, ...pool.map((m) => m.internshipId)]);
  const upcoming = [...upcomingIds]
    .map((id) => byId.get(id))
    .filter((i): i is Internship => !!i && !data.applications[i.id] && (daysUntilDeadline(i.deadline) ?? -1) >= 0)
    .sort((a, b) => compareByDeadline(a, b))
    .slice(0, 5);

  const activePaths = learning.enabled ? learning.state.paths.filter((x) => x.status === "active") : [];
  const nextLesson = learning.enabled ? nextRecommendedLesson(learning.state) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]" data-testid="welcome">
            {t.dashboard.welcome(firstName)}
          </h1>
          <p className="text-[15px] text-muted">{t.dashboard.subtitle}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { label: t.dashboard.stats.matches, value: goodMatches, icon: Sparkles },
            { label: t.dashboard.stats.saved, value: data.saved.length, icon: Bookmark },
            { label: t.dashboard.stats.applied, value: applications.length, icon: Send },
          ].map((s) => (
            <Card key={s.label} className="px-4 py-3">
              <p className="flex items-center gap-1.5 text-[11px] text-muted sm:text-xs">
                <s.icon className="size-3.5" />
                {s.label}
              </p>
              <p className="text-xl font-semibold tabular-nums">{s.value}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{t.dashboard.completion}</span>
            <span className="font-semibold tabular-nums text-primary">{completion.percent}%</span>
          </div>
          <Progress value={completion.percent} label={t.dashboard.completion} />
        </div>
        {completion.percent < 100 ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/profile">{t.dashboard.completeProfile}</Link>
          </Button>
        ) : null}
      </Card>

      {/* 1. Recommended internships */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{t.dashboard.recommended}</h2>
          <div className="flex items-center gap-2">
            <div className="w-52">
              <Select value={sort} onChange={(e) => setSort(e.target.value as InternshipSort)} aria-label={t.dashboard.sortLabel} className="h-9 text-[13px]" data-testid="dashboard-sort">
                <option value="deadline">{t.internships.sortDeadline}</option>
                <option value="match">{t.internships.sortMatch}</option>
                <option value="newest">{t.internships.sortNewest}</option>
              </Select>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/internships">
                {t.dashboard.seeAll}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        {top.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="top-matches">
            {top.map((m) => (
              <InternshipCard key={m.internshipId} internship={byId.get(m.internshipId)!} match={m} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Sparkles />} title={t.dashboard.noSkills} action={<Button asChild size="sm"><Link href="/profile">{t.dashboard.completeProfile}</Link></Button>} />
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 2. Upcoming deadlines */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-4 text-warning" />
              {t.dashboard.upcoming}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcoming.length ? (
              <ul className="divide-y divide-border" data-testid="upcoming-deadlines">
                {upcoming.map((i) => (
                  <li key={i.id} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/internships/${i.id}`} className="block truncate text-sm font-medium hover:text-primary">
                        {i.position}
                      </Link>
                      <p className="truncate text-xs text-muted">
                        {i.companyName} · {formatDate(i.deadline, locale)}
                        {data.saved.includes(i.id) ? <Bookmark className="ml-1 inline size-3 text-primary" /> : null}
                      </p>
                    </div>
                    <DeadlineBadge deadline={i.deadline} className="self-start sm:self-auto" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t.dashboard.upcomingEmpty}</p>
            )}
          </CardContent>
        </Card>

        {/* 3. My applications */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Send className="size-4 text-primary" />
                {t.dashboard.myApplications}
              </CardTitle>
              {applications.length ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard/applications" data-testid="all-applications">
                    {t.applications.seeAll}
                    <ArrowRight />
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {applications.length ? (
              <div className="space-y-3" data-testid="dashboard-applications">
                {applications.slice(0, 3).map((a) => (
                  <ApplicationCard key={a.internshipId} app={a} compact />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">{t.dashboard.applicationsEmpty}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        {/* 4. Saved internships */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bookmark className="size-4 text-primary" />
              {t.dashboard.saved}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {saved.length ? (
              <ul className="divide-y divide-border" data-testid="saved-list">
                {saved.map((i) => {
                  const status = effectiveStatus(i);
                  return (
                    <li key={i.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                      {matches[i.id] ? <MatchRing score={matches[i.id].score} size={44} /> : <Briefcase className="size-5 text-subtle" />}
                      <div className="min-w-0 flex-1">
                        <Link href={`/internships/${i.id}`} className="block truncate font-medium hover:text-primary">
                          {i.position}
                        </Link>
                        <p className="truncate text-xs text-muted">{i.companyName}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {status === "expired" ? <StatusBadge status="expired" /> : <DeadlineBadge deadline={i.deadline} />}
                        {data.applications[i.id] ? (
                          <Badge tone="green" data-testid={`saved-applied-${i.id}`}>
                            {t.appStatus[data.applications[i.id].status]}
                          </Badge>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<Bookmark />} title={t.dashboard.savedEmpty} className="py-8" />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* 5. Learning progress */}
          <Card data-testid="dashboard-learning">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="size-4 text-violet" />
                {t.dashboard.learning}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activePaths.slice(0, 2).map((path) => {
                const pr = pathProgress(path, learning.state);
                return (
                  <Link key={path.id} href={`/learn?internship=${encodeURIComponent(path.internshipId)}`} className="block space-y-2 rounded-xl border border-border p-3 hover:border-border-strong">
                    <p className="truncate text-sm font-medium">{path.targetTitle}</p>
                    <div className="flex items-center gap-2">
                      <Progress value={pr.percent} tone="violet" />
                      <span className="text-xs tabular-nums text-muted">
                        {pr.done}/{pr.total}
                      </span>
                    </div>
                  </Link>
                );
              })}
              {nextLesson ? (
                <Button variant="secondary" size="sm" asChild className="w-full justify-between">
                  <Link href={`/learn/${encodeURIComponent(nextLesson.lesson.id)}`}>
                    <span className="truncate">{nextLesson.lesson.title}</span>
                    <ArrowRight />
                  </Link>
                </Button>
              ) : null}
              {roadmap && progress ? (
                <Link href="/roadmap" className="block space-y-2 rounded-xl border border-border p-3 hover:border-border-strong" data-testid="dashboard-roadmap">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                    <MapIcon className="size-3.5 text-violet" />
                    {roadmap.targetTitle}
                  </p>
                  <div className="flex items-center gap-2">
                    <Progress value={progress.percent} tone="violet" />
                    <span className="text-xs tabular-nums text-muted">{progress.percent}%</span>
                  </div>
                </Link>
              ) : null}
              {!activePaths.length && !roadmap ? <p className="text-sm text-muted">{t.dashboard.learningEmpty}</p> : null}
              <Link href="/my-learning" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                {t.dashboard.openLearning}
                <ArrowRight className="size-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.skills}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {p.technicalSkills.map((s) => (
                  <SkillChip key={s} name={s} state="have" />
                ))}
              </div>
              {demand.length ? (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-muted">
                    <TrendingUp className="size-3.5" />
                    {t.dashboard.demand}
                  </p>
                  <ul className="space-y-1.5" data-testid="skill-demand">
                    {demand.map((d) => (
                      <li key={d.skill} className="flex items-center justify-between text-sm">
                        <SkillChip name={d.skill} state="missing" />
                        <span className="text-xs text-subtle">{t.dashboard.demandItem(d.count)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
