"use client";
/**
 * Editable form for every internship field. Used for reviewing AI
 * extraction results and for editing existing listings.
 * Uncertain / missing fields from extraction are highlighted.
 */
import { AlertTriangle, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { SkillInput } from "@/components/forms/skill-input";
import { Switch } from "@/components/ui/interactive";
import { Badge, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES } from "@/lib/reference";
import type { InternshipInput } from "@/lib/schemas";
import { SKILL_SUGGESTIONS } from "@/lib/skills/taxonomy";
import type { ExtractedInternship, PaidStatus, WorkFormat } from "@/lib/types";
import { cn } from "@/lib/utils";

export function emptyInput(): InternshipInput {
  return {
    companyName: "",
    position: "",
    description: "",
    city: null,
    workFormat: null,
    paidStatus: "unknown",
    salary: null,
    category: null,
    requiredSkills: [],
    preferredSkills: [],
    responsibilities: [],
    requirements: [],
    eligibility: {},
    beginnerFriendly: false,
    deadline: null,
    applicationUrl: null,
    sourceUrl: null,
    publishedAt: null,
  };
}

export function fromExtracted(e: ExtractedInternship, rawText: string, publishedAt: string | null): InternshipInput {
  return {
    companyName: e.company_name ?? "",
    position: e.position ?? "",
    description: e.description ?? "",
    city: e.city,
    workFormat: e.work_format,
    paidStatus: e.paid_status,
    salary: e.salary,
    category: e.category,
    requiredSkills: e.required_skills,
    preferredSkills: e.preferred_skills,
    responsibilities: e.responsibilities,
    requirements: e.requirements,
    eligibility: {},
    beginnerFriendly: /без опыта|начинающ|no experience|beginner|1[–-]2 курс|тәжірибесіз/i.test(rawText),
    deadline: e.deadline,
    applicationUrl: e.application_url,
    sourceUrl: e.source_url,
    publishedAt,
  };
}

const nul = (v: string) => (v.trim() === "" ? null : v.trim());
const lines = (v: string) => v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

export function InternshipEditor({
  value,
  onChange,
  uncertain = [],
  missing = [],
  customCategories = [],
}: {
  value: InternshipInput;
  onChange: (v: InternshipInput) => void;
  uncertain?: string[];
  missing?: string[];
  customCategories?: { id: string; label: string }[];
}) {
  const { t, locale } = useI18n();
  const f = t.import.fields;
  const set = <K extends keyof InternshipInput>(k: K, v: InternshipInput[K]) => onChange({ ...value, [k]: v });

  const label = (key: string, text: string): ReactNode => (
    <span className="flex items-center gap-1.5">
      {text}
      {uncertain.includes(key) ? (
        <Badge tone="amber" data-testid={`uncertain-${key}`}>
          <CircleHelp />
          {t.import.uncertain}
        </Badge>
      ) : missing.includes(key) ? (
        <Badge tone="neutral">
          <AlertTriangle />
          {t.import.missing}
        </Badge>
      ) : null}
    </span>
  );
  const hl = (key: string) => cn(uncertain.includes(key) && "border-warning/60 bg-warning-soft/30");

  return (
    <div className="grid gap-4 sm:grid-cols-2" data-testid="internship-editor">
      <Field label={label("company_name", f.company_name)} htmlFor="ed-company">
        <Input id="ed-company" className={hl("company_name")} value={value.companyName} onChange={(e) => set("companyName", e.target.value)} data-testid="ed-company" />
      </Field>
      <Field label={label("position", f.position)} htmlFor="ed-position">
        <Input id="ed-position" className={hl("position")} value={value.position} onChange={(e) => set("position", e.target.value)} data-testid="ed-position" />
      </Field>
      <Field label={label("description", f.description)} className="sm:col-span-2" htmlFor="ed-desc">
        <Textarea id="ed-desc" value={value.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <Field label={label("city", f.city)} htmlFor="ed-city">
        <Input id="ed-city" className={hl("city")} value={value.city ?? ""} onChange={(e) => set("city", nul(e.target.value))} data-testid="ed-city" />
      </Field>
      <Field label={label("work_format", f.work_format)} htmlFor="ed-format">
        <Select id="ed-format" className={hl("work_format")} value={value.workFormat ?? ""} onChange={(e) => set("workFormat", (e.target.value || null) as WorkFormat | null)}>
          <option value="">{t.format.unknown}</option>
          <option value="onsite">{t.format.onsite}</option>
          <option value="hybrid">{t.format.hybrid}</option>
          <option value="remote">{t.format.remote}</option>
        </Select>
      </Field>
      <Field label={label("paid_status", f.paid_status)} htmlFor="ed-paid">
        <Select id="ed-paid" className={hl("paid_status")} value={value.paidStatus} onChange={(e) => set("paidStatus", e.target.value as PaidStatus)}>
          <option value="unknown">{t.paid.unknown}</option>
          <option value="paid">{t.paid.paid}</option>
          <option value="unpaid">{t.paid.unpaid}</option>
        </Select>
      </Field>
      <Field label={label("salary", f.salary)} htmlFor="ed-salary">
        <Input id="ed-salary" className={hl("salary")} value={value.salary ?? ""} placeholder={t.salaryUnknown} onChange={(e) => set("salary", nul(e.target.value))} />
      </Field>
      <Field label={label("category", f.category)} htmlFor="ed-cat">
        <Select id="ed-cat" className={hl("category")} value={value.category ?? ""} onChange={(e) => set("category", e.target.value || null)} data-testid="ed-category">
          <option value="">—</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label[locale]}
            </option>
          ))}
          {customCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={label("deadline", f.deadline)} htmlFor="ed-deadline">
        <Input id="ed-deadline" type="date" className={hl("deadline")} value={value.deadline ?? ""} onChange={(e) => set("deadline", nul(e.target.value))} />
      </Field>
      <Field label={label("required_skills", f.required_skills)} className="sm:col-span-2">
        <SkillInput value={value.requiredSkills} onChange={(v) => set("requiredSkills", v)} suggestions={SKILL_SUGGESTIONS} placeholder={t.common.addSkill} />
      </Field>
      <Field label={label("preferred_skills", f.preferred_skills)} className="sm:col-span-2">
        <SkillInput value={value.preferredSkills} onChange={(v) => set("preferredSkills", v)} suggestions={SKILL_SUGGESTIONS} placeholder={t.common.addSkill} />
      </Field>
      <Field label={f.responsibilities} htmlFor="ed-resp">
        <Textarea id="ed-resp" defaultValue={value.responsibilities.join("\n")} onBlur={(e) => set("responsibilities", lines(e.target.value))} />
      </Field>
      <Field label={f.requirements} htmlFor="ed-req">
        <Textarea id="ed-req" defaultValue={value.requirements.join("\n")} onBlur={(e) => set("requirements", lines(e.target.value))} />
      </Field>
      <Field label={label("application_url", f.application_url)} htmlFor="ed-apply">
        <Input id="ed-apply" className={hl("application_url")} value={value.applicationUrl ?? ""} placeholder="https://" onChange={(e) => set("applicationUrl", nul(e.target.value))} data-testid="ed-apply" />
      </Field>
      <Field label={f.source_url} htmlFor="ed-src">
        <Input id="ed-src" value={value.sourceUrl ?? ""} placeholder="https://t.me/..." onChange={(e) => set("sourceUrl", nul(e.target.value))} />
      </Field>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-4 sm:col-span-2">
        <p className="text-[13px] font-medium">{f.eligibility}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <label className="flex items-center gap-2">
            <Switch checked={value.beginnerFriendly} onCheckedChange={(v) => set("beginnerFriendly", v)} />
            {f.beginner}
          </label>
          <label className="flex items-center gap-2">
            <Switch checked={!!value.eligibility.requiresEnrollment} onCheckedChange={(v) => set("eligibility", { ...value.eligibility, requiresEnrollment: v })} />
            {f.requiresEnrollment}
          </label>
          <label className="flex items-center gap-2">
            {f.minStudyYear}
            <Select className="h-8 w-20" value={value.eligibility.minStudyYear ?? ""} onChange={(e) => set("eligibility", { ...value.eligibility, minStudyYear: e.target.value ? Number(e.target.value) : null })}>
              <option value="">—</option>
              {[1, 2, 3, 4, 5].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>
    </div>
  );
}
