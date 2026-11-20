"use client";
/** Small reusable internship UI pieces. */
import { Bookmark, BookmarkCheck, CalendarClock, Check, CheckCircle2, Minus, Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { APPLICATION_STATUSES } from "@/lib/applications";
import { daysUntilDeadline, deadlineUrgency } from "@/lib/deadlines";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store/store";
import type { ApplicationStatus, InternshipStatus } from "@/lib/types";
import { cn, formatDate, scoreTone } from "@/lib/utils";
import { Button } from "../ui/button";
import { Badge, Select } from "../ui/primitives";

export function MatchRing({ score, size = 52, className }: { score: number; size?: number; className?: string }) {
  const tone = scoreTone(score);
  const stroke = tone === "high" ? "var(--success)" : tone === "mid" ? "var(--primary)" : "var(--subtle)";
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative grid shrink-0 place-items-center", className)} style={{ width: size, height: size }} aria-label={`${score}%`} data-testid="match-score">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={5} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={5} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <span className="absolute text-[13px] font-semibold tabular-nums text-foreground">{score}%</span>
    </div>
  );
}

export function StatusBadge({ status }: { status: InternshipStatus }) {
  const { t } = useI18n();
  const tone = status === "active" ? "green" : status === "demo" ? "violet" : status === "unverified" ? "amber" : status === "expired" ? "red" : "neutral";
  return (
    <Badge tone={tone} data-testid={`status-${status}`}>
      {t.status[status]}
    </Badge>
  );
}

export function SkillChip({ name, state = "neutral", className }: { name: string; state?: "have" | "missing" | "partial" | "neutral"; className?: string }) {
  const styles = {
    have: "border-success/20 bg-success-soft text-success",
    missing: "border-danger/20 bg-danger-soft text-danger",
    partial: "border-warning/25 bg-warning-soft text-warning",
    neutral: "border-border bg-surface text-foreground",
  }[state];
  const Icon = state === "have" ? Check : state === "missing" ? X : state === "partial" ? Minus : null;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium", styles, className)}>
      {Icon ? <Icon className="size-3" strokeWidth={2.5} /> : null}
      {name}
    </span>
  );
}

export function SaveButton({ id, compact = false }: { id: string; compact?: boolean }) {
  const { data, actions, mode } = useStore();
  const { t } = useI18n();
  if (mode === "public") return null;
  const saved = data.saved.includes(id);
  return (
    <Button
      variant={saved ? "soft" : "secondary"}
      size={compact ? "icon" : "md"}
      aria-pressed={saved}
      aria-label={saved ? t.internships.saved : t.internships.save}
      data-testid={`save-${id}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void actions.toggleSaved(id);
      }}
    >
      {saved ? <BookmarkCheck /> : <Bookmark />}
      {compact ? null : saved ? t.internships.saved : t.internships.save}
    </Button>
  );
}

/** Deadline with days remaining; subtle colours: 0–2 days red, 3–7 amber, 8+ neutral. */
export function DeadlineBadge({ deadline, className, showDate = false }: { deadline: string | null; className?: string; showDate?: boolean }) {
  const { t, locale } = useI18n();
  const days = daysUntilDeadline(deadline);
  const urgency = deadlineUrgency(deadline);
  const label = days === null ? t.deadline.unknown : days < 0 ? t.deadline.passed : days === 0 ? t.deadline.today : t.deadline.daysLeft(days);
  const tone = urgency === "high" || urgency === "passed" ? "red" : urgency === "medium" ? "amber" : "neutral";
  return (
    <Badge tone={tone} className={className} data-testid="deadline-badge" data-urgency={urgency}>
      <CalendarClock />
      {showDate && deadline ? `${formatDate(deadline, locale)} · ` : ""}
      {label}
    </Badge>
  );
}

/** Status of an existing application record. */
export function ApplicationStatusSelect({ internshipId, className }: { internshipId: string; className?: string }) {
  const { data, actions } = useStore();
  const { t } = useI18n();
  const app = data.applications[internshipId];
  if (!app) return null;
  return (
    <Select
      className={cn("h-9 text-[13px]", className)}
      value={app.status}
      aria-label={t.applications.status}
      data-testid={`app-status-${internshipId}`}
      onChange={(e) => {
        const status = e.target.value as ApplicationStatus;
        actions.updateApplication(internshipId, { status }).catch(() => toast.error(t.applications.error));
      }}
    >
      {APPLICATION_STATUSES.map((s) => (
        <option key={s} value={s}>
          {t.appStatus[s]}
        </option>
      ))}
    </Select>
  );
}

/**
 * "Я откликнулся": the student confirms they applied to the employer themselves.
 * After that it shows the marked state with a link to "Мои отклики".
 */
export function ApplyButton({ internshipId }: { internshipId: string }) {
  const { data, actions, mode } = useStore();
  const { t, locale } = useI18n();
  const [busy, setBusy] = useState(false);
  if (mode === "public") return null;
  const app = data.applications[internshipId];
  if (app)
    return (
      <Button variant="soft" asChild>
        <Link href="/dashboard/applications" data-testid={`applied-${internshipId}`} title={t.applications.appliedOn(formatDate(app.appliedAt, locale))}>
          <CheckCircle2 />
          {t.applications.marked} · {t.appStatus[app.status]}
        </Link>
      </Button>
    );
  return (
    <Button
      variant="secondary"
      disabled={busy}
      title={t.applications.markHint}
      data-testid={`mark-applied-${internshipId}`}
      onClick={async () => {
        setBusy(true);
        try {
          await actions.markApplied(internshipId);
          toast.success(t.applications.toastMarked);
        } catch {
          toast.error(t.applications.error);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Send />
      {t.applications.markApplied}
    </Button>
  );
}
