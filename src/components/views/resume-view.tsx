"use client";
import { FileUp, GraduationCap, Lightbulb, ListChecks, ShieldCheck, Sparkles, Trash2, TriangleAlert, UserPlus, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/interactive";
import { Badge, Card, CardContent, CardHeader, CardTitle, PageHeader, Skeleton, Textarea } from "@/components/ui/primitives";
import { DEMO_RESUME_TEXT } from "@/lib/demo/students";
import { useI18n } from "@/lib/i18n/provider";
import { categoryLabel } from "@/lib/reference";
import { normalizeSkills } from "@/lib/skills/taxonomy";
import { useStore } from "@/lib/store/store";
import type { ResumeAnalysis } from "@/lib/types";

function ListBlock({ title, items, icon, empty }: { title: string; items: string[]; icon: React.ReactNode; empty: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-primary">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length ? (
          <ul className="space-y-1.5 text-sm">
            {items.map((x) => (
              <li key={x} className="flex gap-2">
                <span className="mt-2 size-1 shrink-0 rounded-full bg-subtle" />
                {x}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-subtle">{empty}</p>
        )}
      </CardContent>
    </Card>
  );
}

function Results({ analysis }: { analysis: ResumeAnalysis }) {
  const { t, locale } = useI18n();
  const { data, actions } = useStore();
  const existing = new Set((data.profile?.technicalSkills ?? []).map((s) => s.toLowerCase()));
  const [selected, setSelected] = useState<string[]>(() => analysis.detectedSkills.filter((s) => !existing.has(s.toLowerCase())));

  const apply = async () => {
    if (!data.profile) return;
    await actions.saveProfile({ ...data.profile, technicalSkills: normalizeSkills([...data.profile.technicalSkills, ...selected]) });
    toast.success(t.resume.applied);
  };

  return (
    <div className="space-y-6" data-testid="resume-results">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t.resume.results}</h2>
        <Badge tone={analysis.engine === "gemini" ? "violet" : "neutral"}>
          <Sparkles />
          {t.resume.engine(analysis.engine)}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.resume.detectedSkills}</CardTitle>
          <p className="text-sm text-muted">{t.resume.selectToAdd}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {analysis.detectedSkills.map((s) => {
              const inProfile = existing.has(s.toLowerCase());
              return (
                <label key={s} className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-border px-3 py-1.5 text-sm has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary-soft">
                  <Checkbox checked={inProfile || selected.includes(s)} disabled={inProfile} onCheckedChange={(v) => setSelected((cur) => (v === true ? [...cur, s] : cur.filter((x) => x !== s)))} data-testid={`resume-skill-${s}`} />
                  {s}
                </label>
              );
            })}
            {!analysis.detectedSkills.length ? <p className="text-sm text-subtle">{t.resume.notFound}</p> : null}
          </div>
          <Button onClick={apply} disabled={!selected.length} data-testid="apply-resume-skills">
            <UserPlus />
            {t.resume.applyToProfile}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <ListBlock title={t.resume.education} items={analysis.education} icon={<GraduationCap />} empty={t.resume.notFound} />
        <ListBlock title={t.resume.experience} items={analysis.experience} icon={<Wrench />} empty={t.resume.notFound} />
        <ListBlock title={t.resume.projects} items={analysis.projects} icon={<ListChecks />} empty={t.resume.notFound} />
        <ListBlock title={t.resume.strengths} items={analysis.strengths} icon={<Sparkles />} empty="—" />
        <ListBlock title={t.resume.missingInfo} items={analysis.missingInformation} icon={<TriangleAlert />} empty="—" />
        <ListBlock title={t.resume.suggestions} items={analysis.suggestions} icon={<Lightbulb />} empty="—" />
      </div>

      {analysis.relevantCategories.length ? (
        <Card className="p-5">
          <p className="mb-2 text-sm font-medium text-muted">{t.resume.fields}</p>
          <div className="flex flex-wrap gap-2">
            {analysis.relevantCategories.map((c) => (
              <Badge key={c} tone="blue">
                {categoryLabel(c, locale, data.customCategories)}
              </Badge>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export function ResumeView() {
  const { t, locale } = useI18n();
  const { ready, data, status, actions } = useStore();
  const [consent, setConsent] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the stored analysis once loaded
    if (ready) setAnalysis(data.resumeAnalysis);
  }, [ready, data.resumeAnalysis]);

  const analyze = async () => {
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("consent", String(consent));
      fd.set("useAi", String(aiConsent && status.gemini));
      fd.set("locale", locale);
      if (file) fd.set("file", file);
      else fd.set("text", text);
      const res = await fetch("/api/resume/analyze", { method: "POST", body: fd });
      const body = await res.json();
      if (!res.ok) {
        const key = body.error as keyof typeof t.resume.errors;
        setError(t.resume.errors[key] ?? t.common.error);
        return;
      }
      setAnalysis(body.analysis);
      await actions.saveResume(body.analysis, file);
    } catch {
      setError(t.common.error);
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Skeleton className="mx-auto h-96 max-w-4xl" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t.resume.title} subtitle={t.resume.subtitle} />

      <Card>
        <CardContent className="space-y-5 pt-5">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4 text-sm">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" data-testid="resume-consent" />
            <span>
              <ShieldCheck className="mr-1 inline size-4 text-success" />
              {t.resume.consent}
            </span>
          </label>
          {status.gemini ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-violet/20 bg-violet-soft/40 p-4 text-sm">
              <Checkbox checked={aiConsent} onCheckedChange={(v) => setAiConsent(v === true)} className="mt-0.5" />
              <span>{t.resume.aiConsent}</span>
            </label>
          ) : (
            <p className="text-xs text-subtle">{t.resume.aiNotConfigured}</p>
          )}

          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                data-testid="resume-file"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setText("");
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-full min-h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-background p-4 text-center text-sm text-muted transition-colors hover:border-primary hover:text-primary"
              >
                <FileUp className="size-6" />
                <span className="font-medium">{file ? file.name : t.resume.upload}</span>
                <span className="text-xs text-subtle">{t.resume.uploadHint}</span>
              </button>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-subtle">{t.resume.orPaste}</p>
              <Textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setFile(null);
                }}
                placeholder={t.resume.pastePlaceholder}
                className="min-h-36"
                data-testid="resume-text"
              />
              <Button
                variant="link"
                size="sm"
                onClick={() => {
                  setText(DEMO_RESUME_TEXT);
                  setFile(null);
                }}
              >
                {t.resume.useDemo}
              </Button>
            </div>
          </div>

          {error ? <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-subtle">{t.resume.privacy}</p>
            <div className="flex gap-2">
              {analysis || data.profile?.resumeFileName ? (
                <Button
                  variant="danger"
                  onClick={async () => {
                    await actions.deleteResume();
                    setAnalysis(null);
                    setFile(null);
                    setText("");
                    toast.success(t.resume.deleted);
                  }}
                >
                  <Trash2 />
                  {t.resume.deleteAll}
                </Button>
              ) : null}
              <Button onClick={analyze} disabled={!consent || busy || (!file && text.trim().length < 50)} data-testid="analyze-resume">
                <Sparkles />
                {busy ? t.resume.analyzing : t.resume.analyze}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {busy ? <Skeleton className="h-64" /> : analysis ? <Results key={analysis.id} analysis={analysis} /> : null}
    </div>
  );
}
