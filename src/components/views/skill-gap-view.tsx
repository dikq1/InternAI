"use client";
import { ArrowRight, Check, Lightbulb, Target, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { MatchRing, SkillChip } from "@/components/internships/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { skillDemand } from "@/lib/matching/engine";
import { normalizeSkills } from "@/lib/skills/taxonomy";
import { useStore } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { InternshipPicker } from "./internship-picker";

export function SkillGapView() {
  const { t } = useI18n();
  const { ready, data, matches, recommendations } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const selected = params.get("internship") ?? recommendations[0]?.internshipId ?? "";
  const internship = data.internships.find((i) => i.id === selected);
  const match = matches[selected];
  const demand = useMemo(() => new Map(skillDemand(recommendations, 10).map((d) => [d.skill, d.count])), [recommendations]);

  if (!ready) return <Skeleton className="mx-auto h-96 max-w-5xl" />;

  const required = internship ? normalizeSkills(internship.requiredSkills) : [];
  const optional = internship ? normalizeSkills(internship.preferredSkills).filter((s) => !required.includes(s)) : [];
  const has = new Set([...(match?.matchedSkills ?? []), ...(match?.matchedPreferred ?? [])].map((s) => s.toLowerCase()));
  const priorities = match
    ? [
        ...match.missingRequired.map((s) => ({ skill: s, required: true })),
        ...match.missingPreferred.map((s) => ({ skill: s, required: false })),
      ].sort((a, b) => Number(b.required) - Number(a.required) || (demand.get(b.skill) ?? 0) - (demand.get(a.skill) ?? 0))
    : [];
  const recText = !match ? "" : match.missingRequired.length === 0 ? t.skillGap.recNone : match.missingRequired.length === 1 ? t.skillGap.recOne(match.missingRequired[0]) : t.skillGap.recMany(match.missingRequired.slice(0, 3).join(", "));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.skillGap.title} subtitle={t.skillGap.subtitle} />
      <div className="mb-6 max-w-xl">
        <InternshipPicker value={selected} onChange={(id) => router.replace(`/skill-gap?internship=${encodeURIComponent(id)}`)} testId="skillgap-select" />
      </div>

      {!internship || !match ? (
        <EmptyState icon={<Target />} title={t.skillGap.empty} text={!data.profile?.technicalSkills.length ? t.dashboard.noSkills : undefined} />
      ) : (
        <div className="space-y-6" data-testid="skillgap-result">
          <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
            <MatchRing score={match.score} size={72} />
            <div className="flex-1 space-y-2">
              <p className="text-sm text-muted">
                {internship.position} · {internship.companyName}
              </p>
              <p className="text-xl font-semibold tracking-tight" data-testid="coverage">
                {t.skillGap.coverage(match.requiredCoverage.matched, match.requiredCoverage.total)}
              </p>
              <Progress value={match.requiredCoverage.total ? (match.requiredCoverage.matched / match.requiredCoverage.total) * 100 : 100} tone="green" />
            </div>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t.skillGap.requiredSkills}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {required.map((s, idx) => {
                    const ok = has.has(s.toLowerCase());
                    const partial = match.partialMatches.find((p) => p.skill === s);
                    return (
                      <motion.li
                        key={s}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className={cn("flex items-center justify-between rounded-xl border px-3 py-2", ok ? "border-success/20 bg-success-soft/50" : "border-danger/20 bg-danger-soft/40")}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <span className={cn("grid size-5 place-items-center rounded-full text-primary-foreground", ok ? "bg-success" : "bg-danger")}>{ok ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}</span>
                          {s}
                        </span>
                        <span className="text-xs text-muted">{ok ? t.skillGap.have : partial ? t.detail.partial(s, partial.via) : t.skillGap.missing}</span>
                      </motion.li>
                    );
                  })}
                  {!required.length ? <li className="text-sm text-subtle">{t.common.notSpecified}</li> : null}
                </ul>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t.skillGap.optionalSkills}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {optional.length ? optional.map((s) => <SkillChip key={s} name={s} state={has.has(s.toLowerCase()) ? "have" : "missing"} />) : <span className="text-sm text-subtle">{t.skillGap.none}</span>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>{t.skillGap.have}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {data.profile?.technicalSkills.map((s) => <SkillChip key={s} name={s} state={has.has(s.toLowerCase()) ? "have" : "neutral"} />)}
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t.skillGap.priorities}</CardTitle>
            </CardHeader>
            <CardContent>
              {priorities.length ? (
                <ol className="space-y-2" data-testid="priorities">
                  {priorities.map((p, idx) => (
                    <li key={p.skill} className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                      <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-xs font-semibold">{idx + 1}</span>
                      <span className="font-medium">{p.skill}</span>
                      <Badge tone={p.required ? "red" : "amber"}>{p.required ? t.skillGap.priorityRequired : t.skillGap.priorityOptional}</Badge>
                      {demand.get(p.skill) ? <span className="text-xs text-subtle">{t.skillGap.demand(demand.get(p.skill)!)}</span> : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted">{t.skillGap.recNone}</p>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col gap-4 border-violet/20 bg-violet-soft/40 p-5 sm:flex-row sm:items-center">
            <Lightbulb className="size-5 shrink-0 text-violet" />
            <div className="flex-1">
              <p className="text-sm font-medium">{t.skillGap.recommendation}</p>
              <p className="text-sm text-muted" data-testid="gap-recommendation">
                {recText}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ai" asChild>
                <Link href={`/learn?internship=${encodeURIComponent(internship.id)}`} data-testid="skillgap-learn">
                  {t.skillGap.buildLearningPath}
                  <ArrowRight />
                </Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link href={`/roadmap?internship=${encodeURIComponent(internship.id)}`}>{t.skillGap.buildRoadmap}</Link>
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
