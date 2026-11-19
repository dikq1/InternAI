"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORIES, CITIES, UNIVERSITIES } from "@/lib/reference";
import { profileSchema, type ProfileInput } from "@/lib/schemas";
import { SKILL_SUGGESTIONS, SOFT_SKILL_SUGGESTIONS } from "@/lib/skills/taxonomy";
import type { CefrLevel, StudentProfile, WorkFormat } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SkillInput } from "./skill-input";

export type ProfileForm = UseFormReturn<ProfileInput>;

export function toProfileInput(p: StudentProfile): ProfileInput {
  return {
    fullName: p.fullName,
    email: p.email,
    university: p.university,
    degree: p.degree,
    major: p.major,
    studyYear: p.studyYear,
    graduationYear: p.graduationYear,
    city: p.city,
    technicalSkills: p.technicalSkills,
    softSkills: p.softSkills,
    languages: p.languages,
    careerInterests: p.careerInterests,
    preferredCategories: p.preferredCategories,
    preferredFormats: p.preferredFormats,
    weeklyStudyHours: p.weeklyStudyHours,
    experienceLevel: p.experienceLevel,
  };
}

export function useProfileForm(p: StudentProfile): ProfileForm {
  return useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: toProfileInput(p), mode: "onBlur" });
}

const numOrNull = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v));
const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2", "native"];

function Toggle({ active, onClick, children, testId }: { active: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      data-testid={testId}
      className={cn(
        "rounded-[10px] border px-3 py-1.5 text-[13px] font-medium transition-colors",
        active ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function PersonalSection({ form }: { form: ProfileForm }) {
  const { t } = useI18n();
  const { register, formState } = form;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.profile.fullName} htmlFor="fullName" error={formState.errors.fullName ? t.common.required : undefined}>
        <Input id="fullName" {...register("fullName")} aria-invalid={!!formState.errors.fullName} data-testid="field-fullName" />
      </Field>
      <Field label={t.profile.email} htmlFor="email" error={formState.errors.email?.message}>
        <Input id="email" type="email" {...register("email")} />
      </Field>
      <Field label={t.profile.city} htmlFor="city">
        <Input id="city" list="cities" {...register("city")} data-testid="field-city" />
        <datalist id="cities">
          {CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>
    </div>
  );
}

export function EducationSection({ form }: { form: ProfileForm }) {
  const { t } = useI18n();
  const { register } = form;
  const year = new Date().getFullYear();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.profile.university} htmlFor="university" hint={t.profile.universityPlaceholder} className="sm:col-span-2">
        <Input id="university" list="universities" {...register("university")} data-testid="field-university" />
        <datalist id="universities">
          {UNIVERSITIES.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </Field>
      <Field label={t.profile.degree} htmlFor="degree">
        <Select id="degree" {...register("degree")}>
          {(["", "bachelor", "master", "phd", "college"] as const).map((d) => (
            <option key={d} value={d}>
              {t.profile.degrees[d]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.profile.major} htmlFor="major">
        <Input id="major" {...register("major")} placeholder="Computer Science" data-testid="field-major" />
      </Field>
      <Field label={t.profile.studyYear} htmlFor="studyYear">
        <Select id="studyYear" {...register("studyYear", { setValueAs: numOrNull })} data-testid="field-studyYear">
          <option value="">—</option>
          {[1, 2, 3, 4, 5, 6].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.profile.graduationYear} htmlFor="graduationYear">
        <Select id="graduationYear" {...register("graduationYear", { setValueAs: numOrNull })}>
          <option value="">—</option>
          {Array.from({ length: 9 }, (_, i) => year - 2 + i).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

export function SkillsSection({ form }: { form: ProfileForm }) {
  const { t } = useI18n();
  const { control, register } = form;
  const langs = useFieldArray({ control, name: "languages" });
  return (
    <div className="space-y-5">
      <Field label={t.profile.technicalSkills}>
        <Controller
          control={control}
          name="technicalSkills"
          render={({ field }) => <SkillInput value={field.value} onChange={field.onChange} suggestions={SKILL_SUGGESTIONS} placeholder={t.common.addSkill} testId="tech-skill-input" ariaLabel={t.profile.technicalSkills} />}
        />
      </Field>
      <Field label={t.profile.softSkills}>
        <Controller control={control} name="softSkills" render={({ field }) => <SkillInput value={field.value} onChange={field.onChange} suggestions={SOFT_SKILL_SUGGESTIONS} placeholder={t.common.addSkill} ariaLabel={t.profile.softSkills} />} />
      </Field>
      <div className="space-y-2">
        <p className="text-[13px] font-medium">{t.profile.languages}</p>
        {langs.fields.map((f, idx) => (
          <div key={f.id} className="flex gap-2">
            <Input {...register(`languages.${idx}.language`)} placeholder="English" aria-label={t.profile.language} className="flex-1" />
            <div className="w-32">
              <Select {...register(`languages.${idx}.level`)} aria-label={t.profile.level}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={t.common.remove} onClick={() => langs.remove(idx)}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => langs.append({ language: "", level: "B1" })}>
          <Plus />
          {t.profile.addLanguage}
        </Button>
      </div>
      <Field label={t.profile.experience} htmlFor="experienceLevel">
        <Select id="experienceLevel" {...register("experienceLevel")}>
          {(["none", "projects", "some"] as const).map((e) => (
            <option key={e} value={e}>
              {t.profile.experienceLevels[e]}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

export function PreferencesSection({ form, customCategories = [] }: { form: ProfileForm; customCategories?: { id: string; label: string }[] }) {
  const { t, locale } = useI18n();
  const { control, register } = form;
  const cats = [...CATEGORIES.filter((c) => c.id !== "other").map((c) => ({ id: c.id, label: c.label[locale] })), ...customCategories];
  return (
    <div className="space-y-5">
      <Field label={t.profile.categories}>
        <Controller
          control={control}
          name="preferredCategories"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => (
                <Toggle key={c.id} testId={`cat-${c.id}`} active={field.value.includes(c.id)} onClick={() => field.onChange(field.value.includes(c.id) ? field.value.filter((x) => x !== c.id) : [...field.value, c.id])}>
                  {c.label}
                </Toggle>
              ))}
            </div>
          )}
        />
      </Field>
      <Field label={t.profile.formats}>
        <Controller
          control={control}
          name="preferredFormats"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {(["onsite", "hybrid", "remote"] as WorkFormat[]).map((f) => (
                <Toggle key={f} testId={`fmt-${f}`} active={field.value.includes(f)} onClick={() => field.onChange(field.value.includes(f) ? field.value.filter((x) => x !== f) : [...field.value, f])}>
                  {t.format[f]}
                </Toggle>
              ))}
            </div>
          )}
        />
      </Field>
      <Field label={t.profile.careerInterests}>
        <Controller control={control} name="careerInterests" render={({ field }) => <SkillInput value={field.value} onChange={field.onChange} canonicalize={false} placeholder={t.profile.interestsPlaceholder} />} />
      </Field>
      <Field label={t.profile.hours} htmlFor="weeklyStudyHours">
        <Input id="weeklyStudyHours" type="number" min={1} max={60} {...register("weeklyStudyHours", { valueAsNumber: true })} className="w-32" />
      </Field>
    </div>
  );
}
