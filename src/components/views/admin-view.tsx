"use client";
import { Archive, CheckCircle2, Clock, Copy, FileClock, Inbox, Layers, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminGuard } from "@/components/admin/admin-guard";
import { StatusBadge } from "@/components/internships/bits";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/interactive";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, PageHeader, Select } from "@/components/ui/primitives";
import { findDuplicateGroups } from "@/lib/extraction/dedupe";
import { effectiveStatus } from "@/lib/filters";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES } from "@/lib/reference";
import { useStore } from "@/lib/store/store";
import type { InternshipStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function AdminView() {
  const { t, locale } = useI18n();
  const { data, actions, mode } = useStore();
  const [filter, setFilter] = useState<InternshipStatus | "">("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [newCat, setNewCat] = useState("");
  const list = data.internships;

  const stats = {
    total: list.length,
    published: list.filter((i) => ["active", "unverified", "demo"].includes(i.status)).length,
    drafts: list.filter((i) => i.status === "draft").length,
    unverified: list.filter((i) => i.status === "unverified").length,
  };
  const rows = list.filter((i) => !filter || effectiveStatus(i) === filter);
  const dupGroups = useMemo(() => findDuplicateGroups(list.filter((i) => i.rawText || i.sourceUrl).map((i) => ({ id: i.id, rawText: i.rawText, sourceUrl: i.sourceUrl, contentHash: i.contentHash }))), [list]);
  const byId = new Map(list.map((i) => [i.id, i]));
  const counts = new Map<string, number>();
  for (const i of list) if (i.category) counts.set(i.category, (counts.get(i.category) ?? 0) + 1);

  const act = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch {
      toast.error(t.common.error);
    }
  };

  return (
    <AdminGuard>
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title={t.admin.title}
          subtitle={t.admin.subtitle}
          actions={
            <Button asChild data-testid="go-import">
              <Link href="/admin/internships/import">
                <Inbox />
                {t.admin.importCta}
              </Link>
            </Button>
          }
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="admin-stats">
          {[
            { label: t.admin.stats.total, value: stats.total, icon: Layers },
            { label: t.admin.stats.published, value: stats.published, icon: CheckCircle2 },
            { label: t.admin.stats.drafts, value: stats.drafts, icon: FileClock },
            { label: t.admin.stats.unverified, value: stats.unverified, icon: Clock },
          ].map((s) => (
            <Card key={s.label} className="p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <s.icon className="size-3.5" />
                {s.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle>{t.nav.internships}</CardTitle>
            <div className="w-48">
              <Select value={filter} onChange={(e) => setFilter(e.target.value as InternshipStatus | "")} aria-label={t.admin.filterStatus}>
                <option value="">
                  {t.admin.filterStatus}: {t.common.all}
                </option>
                {(["draft", "active", "unverified", "expired", "archived", "demo"] as InternshipStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {t.status[s]}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {rows.length ? (
              <table className="w-full min-w-[760px] text-sm" data-testid="admin-table">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-subtle">
                    <th className="py-2 font-medium">{t.admin.table.position}</th>
                    <th className="py-2 font-medium">{t.admin.table.company}</th>
                    <th className="py-2 font-medium">{t.admin.table.status}</th>
                    <th className="py-2 font-medium">{t.admin.table.source}</th>
                    <th className="py-2 font-medium">{t.admin.table.updated}</th>
                    <th className="py-2 text-right font-medium">{t.admin.table.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((i) => (
                    <tr key={i.id} data-testid="admin-row">
                      <td className="max-w-64 py-2.5 pr-3">
                        <Link href={`/internships/${i.id}`} className="font-medium hover:text-primary">
                          {i.position}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 text-muted">{i.companyName}</td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={effectiveStatus(i)} />
                      </td>
                      <td className="py-2.5 pr-3 text-muted">{t.detail.sourceType[i.sourceType]}</td>
                      <td className="py-2.5 pr-3 text-muted">{formatDate(i.updatedAt, locale)}</td>
                      <td className="py-2.5">
                        <div className="flex justify-end gap-1">
                          {i.status === "draft" || i.status === "unverified" ? (
                            <Button size="sm" variant="soft" onClick={() => act(() => actions.setInternshipStatus(i.id, "active"))} data-testid={`publish-${i.id}`}>
                              <Send />
                              {i.status === "draft" ? t.admin.publish : t.admin.markVerified}
                            </Button>
                          ) : null}
                          <Button size="icon" variant="ghost" asChild aria-label={t.common.edit}>
                            <Link href={`/admin/internships/${i.id}`}>
                              <Pencil />
                            </Link>
                          </Button>
                          {i.status !== "expired" && i.status !== "archived" && i.status !== "draft" ? (
                            <Button size="icon" variant="ghost" aria-label={t.admin.markExpired} title={t.admin.markExpired} onClick={() => act(() => actions.setInternshipStatus(i.id, "expired"))}>
                              <Clock />
                            </Button>
                          ) : null}
                          {i.status !== "archived" ? (
                            <Button size="icon" variant="ghost" aria-label={t.admin.archive} title={t.admin.archive} onClick={() => act(() => actions.setInternshipStatus(i.id, "archived"))}>
                              <Archive />
                            </Button>
                          ) : null}
                          <Button size="icon" variant="ghost" aria-label={t.common.delete} onClick={() => setConfirmId(i.id)}>
                            <Trash2 className="text-danger" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState title={t.admin.empty} />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Copy className="size-4 text-warning" />
                {t.admin.duplicates}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dupGroups.length ? (
                <ul className="space-y-3" data-testid="duplicate-groups">
                  {dupGroups.map((g) => (
                    <li key={g.join()} className="space-y-1.5 rounded-xl border border-border p-3">
                      {g.map((id, idx) => (
                        <div key={id} className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate">
                            {byId.get(id)?.position} · <span className="text-muted">{byId.get(id)?.companyName}</span>
                          </span>
                          {idx > 0 ? (
                            <Button size="sm" variant="danger" onClick={() => act(() => actions.deleteInternship(id))}>
                              {t.admin.removeDuplicate}
                            </Button>
                          ) : (
                            <Badge tone="green">original</Badge>
                          )}
                        </div>
                      ))}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">{t.admin.duplicatesNone}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.admin.categories}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Badge key={c.id} tone="outline">
                    {c.label[locale]} <span className="text-subtle">{counts.get(c.id) ?? 0}</span>
                  </Badge>
                ))}
                {data.customCategories.map((c) => (
                  <Badge key={c.id} tone="blue">
                    {c.label} <span className="opacity-60">{counts.get(c.id) ?? 0}</span>
                    <button type="button" aria-label={t.common.remove} onClick={() => act(() => actions.removeCategory(c.id))}>
                      <X />
                    </button>
                  </Badge>
                ))}
              </div>
              {mode === "demo" ? (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(() => actions.addCategory(newCat));
                    setNewCat("");
                  }}
                >
                  <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder={t.admin.categoryPlaceholder} />
                  <Button type="submit" variant="secondary" disabled={!newCat.trim()}>
                    <Plus />
                    {t.admin.addCategory}
                  </Button>
                </form>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <Dialog
          open={!!confirmId}
          onOpenChange={(o) => !o && setConfirmId(null)}
          title={t.admin.confirmDelete}
          description={confirmId ? byId.get(confirmId)?.position : undefined}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmId(null)}>
                {t.common.cancel}
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  if (confirmId) await act(() => actions.deleteInternship(confirmId));
                  setConfirmId(null);
                }}
              >
                {t.common.delete}
              </Button>
            </>
          }
        />
      </div>
    </AdminGuard>
  );
}
