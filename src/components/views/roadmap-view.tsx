"use client";
import { BookOpen, CheckCircle2, ExternalLink, Flag, Map as MapIcon, RefreshCw, Sparkles, Trash2, Wand2 } from "lucide-react";
import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SkillInput } from "@/components/forms/skill-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/interactive";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, PageHeader, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { generateRoadmap, roadmapProgress } from "@/lib/roadmap/generator";
import { SKILL_SUGGESTIONS } from "@/lib/skills/taxonomy";
import { useStore } from "@/lib/store/store";
import type { Roadmap, RoadmapWeek } from "@/lib/types";
import { cn, newId } from "@/lib/utils";
import { InternshipPicker } from "./internship-picker";

function Generator({ internshipId }: { internshipId: string }) {
  const { t, locale } = useI18n();
  const { data, matches, status, actions } = useStore();
  const internship = data.internships.find((i) => i.id === internshipId);
  const match = matches[internshipId];
  const [skills, setSkills] = useState<string[]>(() => (match ? [...match.missingRequired, ...match.missingPreferred].slice(0, 4) : []));
  const [weeks, setWeeks] = useState(4);
  const [hours, setHours] = useState(data.profile?.weeklyStudyHours ?? 6);
  const [busy, setBusy] = useState<"det" | "ai" | null>(null);

  const build = async (useAi: boolean) => {
    if (!internship) return;
    setBusy(useAi ? "ai" : "det");
    const id = newId("rm");
    const base = generateRoadmap({ id, skills, targetTitle: `${internship.position} — ${internship.companyName}`, internshipId: internship.id, weeks, hoursPerWeek: hours, experienceLevel: data.profile?.experienceLevel, locale });
    let roadmap: Roadmap = base;
    if (useAi && skills.length) {
      try {
        const res = await fetch("/api/ai/roadmap", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ locale, targetTitle: internship.position, skills, weeks, hoursPerWeek: hours, experienceLevel: data.profile?.experienceLevel ?? "none" }),
        });
        const body = (await res.json()) as { weeks: RoadmapWeek[] | null };
        if (res.ok && body.weeks) roadmap = { ...base, weeks: body.weeks, engine: "gemini" };
        else toast.message(t.roadmap.aiUnavailable);
      } catch {
        toast.message(t.roadmap.aiUnavailable);
      }
    }
    await actions.saveRoadmap(roadmap);
    setBusy(null);
  };

  return (
    <Card className="mb-6">
      <CardContent className="grid gap-4 pt-5 md:grid-cols-[1fr_auto_auto] md:items-end">
        <Field label={t.roadmap.skills} hint={skills.length ? undefined : t.roadmap.noMissing}>
          <SkillInput value={skills} onChange={setSkills} suggestions={SKILL_SUGGESTIONS} placeholder={t.common.addSkill} testId="roadmap-skill-input" />
        </Field>
        <Field label={t.roadmap.weeks} htmlFor="weeks">
          <Input id="weeks" type="number" min={1} max={12} value={weeks} onChange={(e) => setWeeks(Math.min(12, Math.max(1, Number(e.target.value) || 4)))} className="w-24" />
        </Field>
        <Field label={t.roadmap.hours} htmlFor="hours">
          <Input id="hours" type="number" min={1} max={60} value={hours} onChange={(e) => setHours(Math.min(60, Math.max(1, Number(e.target.value) || 6)))} className="w-24" />
        </Field>
        <div className="flex flex-wrap gap-2 md:col-span-3">
          <Button onClick={() => build(false)} disabled={!!busy || !internship} data-testid="generate-roadmap">
            <Wand2 />
            {busy === "det" ? t.roadmap.generating : data.roadmaps.some((r) => r.internshipId === internshipId) ? t.roadmap.regenerate : t.roadmap.generate}
          </Button>
          {status.gemini ? (
            <Button variant="ai" onClick={() => build(true)} disabled={!!busy || !internship || !skills.length}>
              <Sparkles />
              {busy === "ai" ? t.roadmap.generating : t.roadmap.aiGenerate}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function RoadmapDisplay({ roadmap }: { roadmap: Roadmap }) {
  const { t } = useI18n();
  const { actions } = useStore();
  const progress = roadmapProgress(roadmap);
  return (
    <div className="space-y-5" data-testid="roadmap">
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{roadmap.targetTitle}</p>
            <Badge tone={roadmap.engine === "gemini" ? "violet" : "neutral"}>{t.roadmap.engine(roadmap.engine)}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Progress value={progress.percent} tone="violet" label={t.roadmap.progress} />
            <span className="whitespace-nowrap text-sm tabular-nums text-muted" data-testid="roadmap-progress">
              {progress.done}/{progress.total} · {progress.percent}%
            </span>
          </div>
        </div>
        <Button variant="danger" size="sm" onClick={() => void actions.deleteRoadmap(roadmap.id)}>
          <Trash2 />
          {t.roadmap.delete}
        </Button>
      </Card>

      <ol className="relative space-y-5 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-px before:bg-border">
        {roadmap.weeks.map((w, idx) => {
          const done = w.checklist.every((c) => c.done);
          return (
            <motion.li key={w.week} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }} className="relative pl-12">
              <span className={cn("absolute left-0 top-4 grid size-10 place-items-center rounded-full border-4 border-surface text-sm font-semibold", done ? "bg-success text-primary-foreground" : "bg-violet-soft text-violet")}>
                {done ? <CheckCircle2 className="size-5" /> : w.week}
              </span>
              <Card>
                <CardHeader>
                  <p className="text-xs font-medium uppercase tracking-wider text-violet">{t.roadmap.week(w.week)}</p>
                  <CardTitle className="text-base">{w.goal}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 font-medium text-muted">
                        <BookOpen className="size-3.5" />
                        {t.roadmap.topics}
                      </p>
                      <ul className="list-disc space-y-1 pl-5">
                        {w.topics.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1.5 font-medium text-muted">{t.roadmap.assignments}</p>
                      <ul className="list-disc space-y-1 pl-5">
                        {w.assignments.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </div>
                    {w.resources.length ? (
                      <div>
                        <p className="mb-1.5 font-medium text-muted">{t.roadmap.resources}</p>
                        <ul className="space-y-1">
                          {w.resources.map((r) => (
                            <li key={r.url}>
                              <a className="inline-flex items-center gap-1 text-primary hover:underline" href={r.url} target="_blank" rel="noopener noreferrer">
                                {r.title}
                                <ExternalLink className="size-3" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-xl bg-surface p-3">
                      <p className="mb-2 text-sm font-medium text-muted">{t.roadmap.checklist}</p>
                      <ul className="space-y-2">
                        {w.checklist.map((c) => (
                          <li key={c.id}>
                            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                              <Checkbox checked={c.done} onCheckedChange={() => void actions.toggleTask(roadmap.id, c.id)} className="mt-0.5" data-testid="roadmap-task" />
                              <span className={cn(c.done && "text-subtle line-through")}>{c.title}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="flex gap-2 text-sm">
                      <Flag className="mt-0.5 size-4 shrink-0 text-success" />
                      <span>
                        <span className="font-medium">{t.roadmap.outcome}: </span>
                        <span className="text-muted">{w.outcome}</span>
                      </span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

export function RoadmapView() {
  const { t } = useI18n();
  const { ready, data, recommendations } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const selected = params.get("internship") ?? data.roadmaps[0]?.internshipId ?? recommendations[0]?.internshipId ?? "";
  const current = data.roadmaps.find((r) => r.internshipId === selected);
  const others = data.roadmaps.filter((r) => r.id !== current?.id);

  if (!ready) return <Skeleton className="mx-auto h-96 max-w-5xl" />;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.roadmap.title} subtitle={t.roadmap.subtitle} />
      <div className="mb-4 max-w-xl">
        <Field label={t.roadmap.target}>
          <InternshipPicker value={selected} onChange={(id) => router.replace(`/roadmap?internship=${encodeURIComponent(id)}`)} testId="roadmap-select" />
        </Field>
      </div>
      {selected ? <Generator key={selected} internshipId={selected} /> : null}
      {current ? (
        <RoadmapDisplay roadmap={current} />
      ) : (
        <EmptyState icon={<MapIcon />} title={t.roadmap.empty} text={t.roadmap.emptyHint} />
      )}
      {others.length ? (
        <div className="mt-8 space-y-2">
          <p className="text-sm font-medium text-muted">{t.roadmap.history}</p>
          <div className="flex flex-wrap gap-2">
            {others.map((r) => (
              <Button key={r.id} variant="secondary" size="sm" onClick={() => r.internshipId && router.replace(`/roadmap?internship=${encodeURIComponent(r.internshipId)}`)}>
                <RefreshCw />
                {r.targetTitle} · {roadmapProgress(r).percent}%
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
