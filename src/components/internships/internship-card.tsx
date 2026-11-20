"use client";
import { CalendarClock, Clock, MapPin, Monitor, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";
import { effectiveStatus } from "@/lib/filters";
import { useI18n } from "@/lib/i18n/provider";
import { categoryLabel } from "@/lib/reference";
import { useStore } from "@/lib/store/store";
import type { Internship, MatchResult } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Badge, Card } from "../ui/primitives";
import { DeadlineBadge, MatchRing, SaveButton, SkillChip, StatusBadge } from "./bits";

export function InternshipCard({ internship: i, match }: { internship: Internship; match?: MatchResult }) {
  const { t, locale } = useI18n();
  const { data } = useStore();
  const status = effectiveStatus(i);
  const matched = new Set((match?.matchedSkills ?? []).map((s) => s.toLowerCase()));
  const skills = i.requiredSkills.slice(0, 5);

  return (
    <Card className="group relative flex min-w-0 flex-col gap-4 p-5 transition-shadow hover:shadow-lift" data-testid="internship-card" data-internship-id={i.id} data-deadline={i.deadline ?? ""}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[13px] font-medium text-muted">{i.companyName}</span>
            <StatusBadge status={status} />
            {i.deadline && status !== "expired" ? <DeadlineBadge deadline={i.deadline} /> : null}
            {data.applications[i.id] ? (
              <Badge tone="green" data-testid="card-applied">
                {t.applications.marked}
              </Badge>
            ) : null}
            {i.beginnerFriendly ? (
              <Badge tone="blue">
                <Sparkles />
                {t.internships.beginner}
              </Badge>
            ) : null}
          </div>
          <h3 className="text-[16px] font-semibold leading-snug tracking-tight text-foreground">
            <Link href={`/internships/${i.id}`} className="after:absolute after:inset-0 focus-visible:outline-none" data-testid="internship-link">
              {i.position}
            </Link>
          </h3>
        </div>
        {match ? <MatchRing score={match.score} /> : null}
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-muted">
        <div className="flex min-w-0 items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0 text-subtle" />
          <span className="truncate">{i.city ?? (i.workFormat === "remote" ? t.format.remote : t.cityUnknown)}</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <Monitor className="size-3.5 shrink-0 text-subtle" />
          <span className="truncate">{i.workFormat ? t.format[i.workFormat] : t.format.unknown}</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <Wallet className="size-3.5 shrink-0 text-subtle" />
          <span className="truncate">{i.salary ?? (i.paidStatus === "unknown" ? t.salaryUnknown : t.paid[i.paidStatus])}</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <CalendarClock className="size-3.5 shrink-0 text-subtle" />
          <span className="truncate">{i.deadline ? `${t.internships.deadline}: ${formatDate(i.deadline, locale)}` : t.deadline.unknown}</span>
        </div>
      </dl>

      {skills.length ? (
        <div className="flex flex-wrap gap-1.5">
          {skills.map((s) => (
            <SkillChip key={s} name={s} state={match ? (matched.has(s.toLowerCase()) ? "have" : "missing") : "neutral"} />
          ))}
          {i.requiredSkills.length > 5 ? <span className="text-xs text-subtle">+{i.requiredSkills.length - 5}</span> : null}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-subtle">
        <span className="flex min-w-0 items-center gap-1.5">
          <Clock className="size-3.5 shrink-0" />
          <span className="truncate">
            {i.publishedAt ? formatDate(i.publishedAt, locale) : "—"} · {t.detail.sourceType[i.sourceType]}
            {i.category ? ` · ${categoryLabel(i.category, locale, data.customCategories)}` : ""}
          </span>
        </span>
        <div className="relative z-10">
          <SaveButton id={i.id} compact />
        </div>
      </div>
    </Card>
  );
}
