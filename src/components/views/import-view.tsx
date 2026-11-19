"use client";
import { Copy, Info, Send, Sparkles, Wand2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AdminGuard } from "@/components/admin/admin-guard";
import { InternshipEditor, fromExtracted } from "@/components/admin/internship-editor";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, PageHeader, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { SAMPLE_ANNOUNCEMENT } from "@/lib/demo/samples";
import type { DuplicateMatch } from "@/lib/extraction/dedupe";
import { useI18n } from "@/lib/i18n/provider";
import { internshipInputSchema, type InternshipInput } from "@/lib/schemas";
import { useStore } from "@/lib/store/store";
import type { ExtractedInternship } from "@/lib/types";

interface Extraction {
  extracted: ExtractedInternship;
  engine: "gemini" | "heuristic";
  fallbackReason?: string;
}

export function ImportView() {
  const { t } = useI18n();
  const { data, actions, status } = useStore();
  const router = useRouter();
  const [raw, setRaw] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Extraction | null>(null);
  const [value, setValue] = useState<InternshipInput | null>(null);
  const [publishStatus, setPublishStatus] = useState<"active" | "unverified">("active");
  const [duplicate, setDuplicate] = useState<DuplicateMatch | null>(null);
  const [saving, setSaving] = useState(false);

  const extract = async () => {
    setBusy(true);
    setDuplicate(null);
    try {
      const res = await fetch("/api/ai/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: raw, sourceUrl: sourceUrl || null, publishedAt: publishedAt || null }),
      });
      const body = await res.json();
      if (!res.ok) {
        toast.error(body.error === "invalid_input" ? t.import.tooShort : t.common.error);
        return;
      }
      setResult(body);
      setValue(fromExtracted(body.extracted, raw, publishedAt || null));
    } catch {
      toast.error(t.common.error);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setResult(null);
    setValue(null);
    setDuplicate(null);
  };

  const save = async (mode: "draft" | "publish", force = false) => {
    if (!value || !result) return;
    const parsed = internshipInputSchema.safeParse(value);
    if (!parsed.success) {
      toast.error(t.import.validation);
      return;
    }
    setSaving(true);
    const res = await actions.createInternship({
      input: parsed.data,
      status: mode === "draft" ? "draft" : publishStatus,
      import: { rawText: raw, engine: result.engine, extracted: result.extracted },
      force,
    });
    setSaving(false);
    if (!res.ok) {
      if (res.duplicate) setDuplicate(res.duplicate);
      else toast.error(t.common.error);
      return;
    }
    toast.success(mode === "draft" ? t.import.draftSaved : t.import.published);
    router.push(mode === "draft" ? "/admin" : `/internships/${res.internship.id}`);
  };

  return (
    <AdminGuard>
      <div className="mx-auto max-w-7xl">
        <PageHeader title={t.import.title} subtitle={t.import.subtitle} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* LEFT: original announcement */}
          <Card className="h-fit min-w-0 lg:sticky lg:top-20">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle>{t.import.original}</CardTitle>
              {!result ? (
                <Button variant="ghost" size="sm" onClick={() => setRaw(SAMPLE_ANNOUNCEMENT)} data-testid="insert-sample">
                  <Copy />
                  {t.import.sample}
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {result ? (
                <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-xl bg-surface p-4 font-sans text-sm leading-relaxed" data-testid="original-text">
                  {raw}
                </pre>
              ) : (
                <>
                  <Field label={t.import.rawText} htmlFor="raw">
                    <Textarea id="raw" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={t.import.rawPlaceholder} className="min-h-64 font-mono text-[13px]" data-testid="raw-text" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t.import.sourceUrl} htmlFor="src">
                      <Input id="src" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://t.me/channel/123" data-testid="source-url" />
                    </Field>
                    <Field label={t.import.publishedAt} htmlFor="pub">
                      <Input id="pub" type="date" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} />
                    </Field>
                  </div>
                  <Button variant="ai" onClick={extract} disabled={busy || raw.trim().length < 20} data-testid="extract">
                    <Wand2 />
                    {busy ? t.import.extracting : t.import.extract}
                  </Button>
                  <p className="flex gap-2 text-xs text-subtle">
                    <Info className="size-3.5 shrink-0" />
                    {t.import.adapterNote}
                  </p>
                </>
              )}
              {result ? (
                <div className="space-y-2 text-xs text-muted">
                  {sourceUrl ? <p className="truncate">{sourceUrl}</p> : null}
                  {publishedAt ? <p>{publishedAt}</p> : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* RIGHT: extracted structured internship */}
          <div className="min-w-0 space-y-4">
            {busy ? (
              <Skeleton className="h-[520px]" />
            ) : !result || !value ? (
              <EmptyState icon={<Sparkles />} title={t.import.extracted} text={t.import.subtitle} className="h-full min-h-80" />
            ) : (
              <Card>
                <CardHeader className="gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{t.import.extracted}</CardTitle>
                    <Badge tone={result.engine === "gemini" ? "violet" : "neutral"} data-testid="extract-engine">
                      <Sparkles />
                      {t.import.engine(result.engine)}
                    </Badge>
                    <Badge tone={result.extracted.confidence >= 0.7 ? "green" : "amber"}>{t.import.confidence(Math.round(result.extracted.confidence * 100))}</Badge>
                  </div>
                  {result.engine === "heuristic" && status.gemini ? <p className="text-xs text-warning">{t.import.fallback}</p> : null}
                  {result.extracted.missing_information.length ? (
                    <p className="text-xs text-muted">
                      {t.import.missingList}: {result.extracted.missing_information.map((k) => (t.import.fields as Record<string, string>)[k] ?? k).join(", ")}
                    </p>
                  ) : null}
                </CardHeader>
                <CardContent className="space-y-6">
                  <InternshipEditor value={value} onChange={setValue} uncertain={result.extracted.uncertain_fields} missing={result.extracted.missing_information} customCategories={data.customCategories} />

                  {duplicate ? (
                    <div className="space-y-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm" data-testid="duplicate-warning">
                      <p className="font-medium text-warning">
                        {t.import.duplicate} ({t.import.duplicateReason[duplicate.reason]})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" asChild>
                          <Link href={`/internships/${duplicate.id}`}>{t.import.openDuplicate}</Link>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => save("publish", true)}>
                          {t.import.publishAnyway}
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-4 border-t border-border pt-5">
                    <label className="flex items-center gap-3 text-sm">
                      <span className="text-muted">{t.import.fields.status}</span>
                      <span className="w-44">
                        <Select className="h-9" value={publishStatus} onChange={(e) => setPublishStatus(e.target.value as "active" | "unverified")}>
                          <option value="active">{t.status.active}</option>
                          <option value="unverified">{t.status.unverified}</option>
                        </Select>
                      </span>
                    </label>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button variant="ghost" onClick={reset} data-testid="cancel-import">
                        <X />
                        {t.import.cancel}
                      </Button>
                      <Button variant="secondary" onClick={() => save("draft")} disabled={saving} data-testid="save-draft">
                        {t.import.saveDraft}
                      </Button>
                      <Button onClick={() => save("publish")} disabled={saving} data-testid="publish">
                        <Send />
                        {t.import.publish}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminGuard>
  );
}
