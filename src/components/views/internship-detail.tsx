"use client";
import { AlertTriangle, ArrowLeft, ArrowUpRight, CheckCircle2, CircleHelp, ExternalLink, Map as MapIcon, Sparkles, Target, ThumbsDown, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ApplicationStatusSelect, ApplyButton, DeadlineBadge, MatchRing, SaveButton, SkillChip, StatusBadge } from "@/components/internships/bits";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, Skeleton } from "@/components/ui/primitives";
import { effectiveStatus } from "@/lib/filters";
import { useI18n } from "@/lib/i18n/provider";
import { buildExplanation } from "@/lib/matching/explain";
import { categoryLabel } from "@/lib/reference";
import { useStore } from "@/lib/store/store";
import type { EligibilityIssue, MatchResult, ScoreComponents } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const COMPONENT_KEYS: (keyof ScoreComponents)[] = ["skills", "semantic", "category", "location", "format"];

function IssueText({ issue }: { issue: EligibilityIssue }) {
  const { t } = useI18n();
  const entry = t.detail.issues[issue.code];
  return <>{typeof entry === "function" ? entry(issue.params ?? {}) : entry}</>;
}

function Breakdown({ match }: { match: MatchResult }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3" data-testid="score-breakdown">
      {COMPONENT_KEYS.map((k) => {
        const v = match.components[k];
        const w = Math.round(match.weights[k] * 100);
        return (
          <div key={k} className="space-y-1">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-foreground">{t.detail.components[k]}</span>
              <span className="text-subtle">{v === null ? t.detail.semanticOff : `${Math.round(v * 100)}% · ${t.detail.weight(w)}`}</span>
            </div>
            <Progress value={v === null ? 0 : v * 100} tone={k === "semantic" ? "violet" : "blue"} label={t.detail.components[k]} />
          </div>
        );
      })}
    </div>
  );
}

function Explanation({ match, position, company }: { match: MatchResult; position: string; company: string }) {
  const { t, locale } = useI18n();
  const { status } = useStore();
  const [ai, setAi] = useState<{ text: string; engine: string; locale: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const fallback = buildExplanation(match, null, locale);
  const shown = ai && ai.locale === locale ? ai : { text: fallback, engine: "template", locale };

  const run = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale,
          position,
          companyName: company,
          score: match.score,
          matchedSkills: [...match.matchedSkills, ...match.matchedPreferred],
          missingRequired: match.missingRequired,
          missingPreferred: match.missingPreferred,
          eligibility: match.eligibility.status,
          reasons: match.reasons,
        }),
      });
      const body = await res.json();
      if (res.ok) setAi({ text: body.text, engine: body.engine, locale });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-violet/20 bg-gradient-to-b from-violet-soft/60 to-background">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-violet" />
          {t.detail.explanation}
        </CardTitle>
        {status.gemini ? (
          <Button variant="ghost" size="sm" onClick={run} disabled={loading} className="text-violet hover:bg-violet-soft hover:text-violet">
            <Sparkles />
            {loading ? t.detail.aiExplaining : t.detail.aiExplain}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-[15px] leading-relaxed text-foreground" data-testid="explanation">
          {shown.text}
        </p>
        <p className="text-xs text-subtle">{t.detail.explanationEngine(shown.engine)}</p>
        <ul className="space-y-1 text-[13px] text-muted">
          {match.reasons.map((r) => (
            <li key={r} className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-violet" />
              {t.reasons[r]}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function InternshipDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const { ready, data, matches, mode, actions } = useStore();
  const internship = data.internships.find((i) => i.id === id);
  const match = matches[id];

  if (!ready) return <Skeleton className="mx-auto h-96 max-w-5xl" />;
  if (!internship) return <EmptyState className="mx-auto max-w-xl" title={t.detail.notFound} action={<Button variant="secondary" asChild><Link href="/internships">{t.detail.back}</Link></Button>} />;

  const i = internship;
  const status = effectiveStatus(i);
  const matchedSet = new Set([...(match?.matchedSkills ?? []), ...(match?.matchedPreferred ?? [])].map((s) => s.toLowerCase()));
  const partial = new Map((match?.partialMatches ?? []).map((p) => [p.skill.toLowerCase(), p]));
  const chipState = (s: string) => (!match ? "neutral" : matchedSet.has(s.toLowerCase()) ? "have" : partial.has(s.toLowerCase()) ? "partial" : "missing");
  const hasEligibility = !!(i.eligibility.requiresEnrollment || i.eligibility.minStudyYear || i.eligibility.maxStudyYear || i.eligibility.majorFamilies?.length || i.eligibility.requiredLanguages?.length);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/internships" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" />
        {t.detail.back}
      </Link>

      <Card className="mb-6 p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-muted">{i.companyName}</span>
              <StatusBadge status={status} />
              {i.deadline && status !== "expired" ? <DeadlineBadge deadline={i.deadline} /> : null}
              {i.category ? <Badge>{categoryLabel(i.category, locale, data.customCategories)}</Badge> : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl" data-testid="detail-title">
              {i.position}
            </h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>{i.city ?? (i.workFormat === "remote" ? t.format.remote : t.cityUnknown)}</span>
              <span>{i.workFormat ? t.format[i.workFormat] : t.format.unknown}</span>
              <span>{i.salary ?? (i.paidStatus === "unknown" ? t.salaryUnknown : t.paid[i.paidStatus])}</span>
              <span>{i.deadline ? `${t.internships.deadline}: ${formatDate(i.deadline, locale)}` : t.deadline.unknown}</span>
            </div>
          </div>
          {match ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
              <MatchRing score={match.score} size={64} />
              <div className="text-sm">
                <p className="font-medium text-foreground">{t.internships.match}</p>
                <p className="max-w-40 text-xs text-subtle">{t.detail.notGuarantee}</p>
              </div>
            </div>
          ) : null}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {i.applicationUrl ? (
            <Button asChild data-testid="apply-link">
              <a href={i.applicationUrl} target="_blank" rel="noopener noreferrer nofollow">
                {t.detail.apply}
                <ArrowUpRight />
              </a>
            </Button>
          ) : (
            <span className="inline-flex items-center rounded-[10px] border border-dashed border-border-strong px-3 text-sm text-muted">{t.detail.noApplyUrl}</span>
          )}
          {i.sourceUrl ? (
            <Button variant="secondary" asChild>
              <a href={i.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                <ExternalLink />
                {t.detail.openSource}
              </a>
            </Button>
          ) : null}
          <ApplyButton internshipId={i.id} />
          <SaveButton id={i.id} />
          {mode !== "public" ? (
            <>
              <Button variant="secondary" asChild>
                <Link href={`/skill-gap?internship=${encodeURIComponent(i.id)}`}>
                  <Target />
                  {t.detail.skillGap}
                </Link>
              </Button>
              <Button variant="ai" asChild>
                <Link href={`/roadmap?internship=${encodeURIComponent(i.id)}`} data-testid="build-roadmap">
                  <MapIcon />
                  {t.detail.buildRoadmap}
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {match ? <Explanation match={match} position={i.position} company={i.companyName} /> : null}

          <Card>
            <CardHeader>
              <CardTitle>{t.detail.about}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-[15px] leading-relaxed text-foreground">
              {i.description ? <p>{i.description}</p> : null}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted">{t.detail.skillsRequired}</p>
                <div className="flex flex-wrap gap-1.5">
                  {i.requiredSkills.length ? i.requiredSkills.map((s) => <SkillChip key={s} name={s} state={chipState(s)} />) : <span className="text-sm text-subtle">{t.common.notSpecified}</span>}
                </div>
              </div>
              {i.preferredSkills.length ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted">{t.detail.skillsPreferred}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {i.preferredSkills.map((s) => (
                      <SkillChip key={s} name={s} state={chipState(s)} />
                    ))}
                  </div>
                </div>
              ) : null}
              {i.responsibilities.length ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted">{t.detail.responsibilities}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    {i.responsibilities.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {i.requirements.length ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted">{t.detail.requirements}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    {i.requirements.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {i.rawText ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.import.original}</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap rounded-xl bg-surface p-4 font-sans text-sm leading-relaxed text-foreground">{i.rawText}</pre>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          {match ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.detail.breakdown}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <Breakdown match={match} />
                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-muted">{t.detail.matched}</p>
                  <div className="flex flex-wrap gap-1.5" data-testid="matched-skills">
                    {[...match.matchedSkills, ...match.matchedPreferred].length ? [...match.matchedSkills, ...match.matchedPreferred].map((s) => <SkillChip key={s} name={s} state="have" />) : <span className="text-sm text-subtle">—</span>}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-muted">{t.detail.missing}</p>
                  <div className="flex flex-wrap gap-1.5" data-testid="missing-skills">
                    {[...match.missingRequired, ...match.missingPreferred].length ? [...match.missingRequired, ...match.missingPreferred].map((s) => <SkillChip key={s} name={s} state="missing" />) : <span className="text-sm text-subtle">—</span>}
                  </div>
                  {match.partialMatches.map((p) => (
                    <p key={p.skill} className="text-xs text-warning">
                      {t.detail.partial(p.skill, p.via)}
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>{t.detail.eligibility}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm" data-testid="eligibility">
              {!hasEligibility ? (
                <p className="text-muted">{t.detail.noEligibility}</p>
              ) : match ? (
                <>
                  <p className={cn("flex items-center gap-2 font-medium", match.eligibility.status === "eligible" ? "text-success" : match.eligibility.status === "unknown" ? "text-warning" : "text-danger")}>
                    {match.eligibility.status === "eligible" ? <CheckCircle2 className="size-4" /> : match.eligibility.status === "unknown" ? <CircleHelp className="size-4" /> : <AlertTriangle className="size-4" />}
                    {match.eligibility.status === "eligible" ? t.detail.eligible : match.eligibility.status === "unknown" ? t.detail.eligUnknown : t.detail.ineligible}
                  </p>
                  <ul className="space-y-1 text-muted">
                    {match.eligibility.issues.map((issue) => (
                      <li key={issue.code}>
                        • <IssueText issue={issue} />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ul className="space-y-1 text-muted">
                  {i.eligibility.minStudyYear ? <li>• {t.import.fields.minStudyYear}: {i.eligibility.minStudyYear}</li> : null}
                  {i.eligibility.requiresEnrollment ? <li>• {t.import.fields.requiresEnrollment}</li> : null}
                  {i.eligibility.requiredLanguages?.map((l) => <li key={l.language}>• {l.language} {l.level}</li>)}
                </ul>
              )}
            </CardContent>
          </Card>

          {mode !== "public" && data.applications[i.id] ? (
            <Card data-testid="detail-application">
              <CardHeader>
                <CardTitle>{t.applications.yourApplication}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted">{t.applications.appliedOn(formatDate(data.applications[i.id].appliedAt, locale))}</p>
                <ApplicationStatusSelect internshipId={i.id} />
                <Link href="/dashboard/applications" className="inline-block text-sm font-medium text-primary hover:underline">
                  {t.applications.seeAll}
                </Link>
                <p className="text-xs text-subtle">{t.detail.statusHint}</p>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>{t.detail.sourceInfo}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm text-muted">
              <p>{t.detail.sourceType[i.sourceType]}</p>
              {i.publishedAt ? (
                <p>
                  {t.internships.published}: {formatDate(i.publishedAt, locale)}
                </p>
              ) : null}
              {i.isSynthetic ? <Badge tone="violet">{t.internships.synthetic}</Badge> : null}
            </CardContent>
          </Card>

          {match && mode !== "public" ? (
            <Card className="flex items-center justify-between gap-3 p-4">
              <span className="text-sm text-muted">{data.feedback[i.id] ? t.detail.feedbackThanks : t.detail.feedback}</span>
              <div className="flex gap-1">
                <Button variant={data.feedback[i.id] === "up" ? "soft" : "ghost"} size="icon" aria-label="👍" onClick={() => void actions.setFeedback(i.id, "up")}>
                  <ThumbsUp />
                </Button>
                <Button variant={data.feedback[i.id] === "down" ? "soft" : "ghost"} size="icon" aria-label="👎" onClick={() => void actions.setFeedback(i.id, "down")}>
                  <ThumbsDown />
                </Button>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
