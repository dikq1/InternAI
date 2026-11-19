"use client";
import { ArrowRight, Bookmark, Briefcase, Map as MapIcon, Send, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { ApplicationSelect, MatchRing, SkillChip } from "@/components/internships/bits";
import { InternshipCard } from "@/components/internships/internship-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { skillDemand } from "@/lib/matching/engine";
import { profileCompletion } from "@/lib/profile";
import { roadmapProgress } from "@/lib/roadmap/generator";
import { useStore } from "@/lib/store/store";

export function DashboardView() {
  const { t } = useI18n();
  const { ready, data, recommendations, matches } = useStore();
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
  const top = recommendations.slice(0, 3);
  const demand = skillDemand(recommendations, 10).slice(0, 5);
  const saved = data.saved.map((id) => byId.get(id)).filter((i): i is NonNullable<typeof i> => !!i);
  const roadmap = data.roadmaps[0];
  const progress = roadmap ? roadmapProgress(roadmap) : null;
  const goodMatches = recommendations.filter((m) => m.score >= 60 && m.eligibility.status !== "ineligible").length;
  const applied = Object.values(data.applications).filter((a) => a.status !== "interested").length;
  const firstName = p.fullName.split(/\s+/)[0] || "👋";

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
            { label: t.dashboard.stats.applied, value: applied, icon: Send },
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

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{t.dashboard.topMatches}</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/internships">
              {t.dashboard.seeAll}
              <ArrowRight />
            </Link>
          </Button>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bookmark className="size-4 text-primary" />
              {t.dashboard.saved} · {t.dashboard.applications}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {saved.length ? (
              <ul className="divide-y divide-border" data-testid="saved-list">
                {saved.map((i) => (
                  <li key={i.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                    {matches[i.id] ? <MatchRing score={matches[i.id].score} size={44} /> : <Briefcase className="size-5 text-subtle" />}
                    <div className="min-w-0 flex-1">
                      <Link href={`/internships/${i.id}`} className="block truncate font-medium hover:text-primary">
                        {i.position}
                      </Link>
                      <p className="truncate text-xs text-muted">{i.companyName}</p>
                    </div>
                    <ApplicationSelect id={i.id} className="sm:w-44" />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Bookmark />} title={t.dashboard.savedEmpty} className="py-8" />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapIcon className="size-4 text-violet" />
                {t.dashboard.roadmap}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {roadmap && progress ? (
                <Link href="/roadmap" className="block space-y-2 rounded-xl border border-border p-3 hover:border-border-strong" data-testid="dashboard-roadmap">
                  <p className="truncate text-sm font-medium">{roadmap.targetTitle}</p>
                  <div className="flex flex-wrap gap-1">
                    {roadmap.skills.map((s) => (
                      <SkillChip key={s} name={s} />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={progress.percent} tone="violet" />
                    <span className="text-xs tabular-nums text-muted">{progress.percent}%</span>
                  </div>
                </Link>
              ) : (
                <p className="text-sm text-muted">{t.dashboard.roadmapEmpty}</p>
              )}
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
