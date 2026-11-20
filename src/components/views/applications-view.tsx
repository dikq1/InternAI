"use client";
import { CalendarClock, ExternalLink, Info, Send, StickyNote, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ApplicationStatusSelect, DeadlineBadge } from "@/components/internships/bits";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/interactive";
import { Card, EmptyState, PageHeader, Skeleton, Textarea } from "@/components/ui/primitives";
import { APPLICATION_STATUSES, MAX_NOTES, applicationDetails, sortApplications } from "@/lib/applications";
import { isDeadlinePassed } from "@/lib/deadlines";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store/store";
import type { ApplicationRecord, ApplicationStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

function Notes({ app }: { app: ApplicationRecord }) {
  const { t } = useI18n();
  const { actions } = useStore();
  const [draft, setDraft] = useState(app.notes);
  const [busy, setBusy] = useState(false);
  const dirty = draft !== app.notes;
  const id = `notes-${app.internshipId}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-center gap-1.5 text-[13px] font-medium">
        <StickyNote className="size-3.5 text-subtle" />
        {t.applications.notes}
      </label>
      <Textarea id={id} value={draft} maxLength={MAX_NOTES} onChange={(e) => setDraft(e.target.value)} placeholder={t.applications.notesPlaceholder} className="min-h-20" data-testid={`notes-${app.internshipId}`} />
      {dirty ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          data-testid={`save-notes-${app.internshipId}`}
          onClick={async () => {
            setBusy(true);
            try {
              await actions.updateApplication(app.internshipId, { notes: draft.trim() });
              toast.success(t.applications.notesSaved);
            } catch {
              toast.error(t.applications.error);
            } finally {
              setBusy(false);
            }
          }}
        >
          {t.applications.saveNotes}
        </Button>
      ) : null}
    </div>
  );
}

/** One application. `compact` is used on the dashboard (no notes editor). */
export function ApplicationCard({ app, compact = false }: { app: ApplicationRecord; compact?: boolean }) {
  const { t, locale } = useI18n();
  const { data, actions } = useStore();
  const [confirm, setConfirm] = useState(false);
  const live = data.internships.find((i) => i.id === app.internshipId);
  const d = applicationDetails(app, live);
  const link = d.applicationUrl ?? d.sourceUrl;
  const passed = isDeadlinePassed(d.deadline);

  return (
    <Card className={cn("flex min-w-0 flex-col gap-3", compact ? "p-4" : "p-5")} data-testid="application-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-[13px] font-medium text-muted">{d.companyName}</p>
          {d.available ? (
            <Link href={`/internships/${encodeURIComponent(app.internshipId)}`} className="block font-semibold leading-snug hover:text-primary" data-testid="application-position">
              {d.position}
            </Link>
          ) : (
            <p className="font-semibold leading-snug" data-testid="application-position">
              {d.position}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Send className="size-3.5 text-subtle" />
              {t.applications.appliedDate}: {formatDate(app.appliedAt, locale)}
            </span>
            {d.deadline ? (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="size-3.5 text-subtle" />
                {t.applications.deadline}: {formatDate(d.deadline, locale)}
              </span>
            ) : null}
            <DeadlineBadge deadline={d.deadline} />
          </div>
        </div>
        <div className="sm:w-60">
          <ApplicationStatusSelect internshipId={app.internshipId} />
        </div>
      </div>

      {passed ? <p className="text-xs text-subtle">{t.applications.expiredNote}</p> : null}
      {!d.available ? (
        <p className="flex items-start gap-1.5 text-xs text-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {t.applications.unavailable}
        </p>
      ) : null}

      {compact ? (
        app.notes ? <p className="line-clamp-2 text-sm text-muted">{app.notes}</p> : null
      ) : (
        <Notes app={app} />
      )}

      {!compact ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          {link ? (
            <Button variant="ghost" size="sm" asChild>
              <a href={link} target="_blank" rel="noopener noreferrer nofollow">
                <ExternalLink />
                {t.applications.openOriginal}
              </a>
            </Button>
          ) : (
            <span />
          )}
          <Button variant="ghost" size="sm" className="text-muted hover:text-danger" onClick={() => setConfirm(true)} data-testid={`remove-${app.internshipId}`}>
            <Trash2 />
            {t.applications.remove}
          </Button>
        </div>
      ) : null}

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.applications.removeTitle}
        description={t.applications.removeText}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              data-testid="confirm-remove"
              onClick={async () => {
                setConfirm(false);
                try {
                  await actions.removeApplication(app.internshipId);
                  toast.success(t.applications.removed);
                } catch {
                  toast.error(t.applications.error);
                }
              }}
            >
              {t.common.delete}
            </Button>
          </>
        }
      />
    </Card>
  );
}

export function ApplicationsView() {
  const { t } = useI18n();
  const { ready, data } = useStore();
  const [filter, setFilter] = useState<ApplicationStatus | "">("");
  if (!ready) return <Skeleton className="mx-auto h-96 max-w-4xl" />;

  const all = sortApplications(data.applications);
  const list = filter ? all.filter((a) => a.status === filter) : all;
  const counts = new Map<ApplicationStatus, number>();
  for (const a of all) counts.set(a.status, (counts.get(a.status) ?? 0) + 1);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.applications.title} subtitle={t.applications.subtitle} />
      {all.length ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.applications.status}>
            <FilterChip active={!filter} onClick={() => setFilter("")}>
              {t.applications.filterAll} · {all.length}
            </FilterChip>
            {APPLICATION_STATUSES.filter((s) => counts.has(s)).map((s) => (
              <FilterChip key={s} active={filter === s} onClick={() => setFilter(s)}>
                {t.appStatus[s]} · {counts.get(s)}
              </FilterChip>
            ))}
          </div>
          <div className="space-y-4" data-testid="applications-list">
            {list.map((a) => (
              <ApplicationCard key={a.internshipId} app={a} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Send />}
          title={t.applications.empty}
          text={t.applications.emptyText}
          action={
            <Button asChild>
              <Link href="/internships">{t.dashboard.seeAll}</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-[10px] border px-3 py-1.5 text-[13px] font-medium transition-colors",
        active ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

