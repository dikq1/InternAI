"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { Field, Input, Select } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { CITIES } from "@/lib/reference";
import { profileSchema, type ProfileInput } from "@/lib/schemas";
import { SKILL_SUGGESTIONS, SOFT_SKILL_SUGGESTIONS } from "@/lib/skills/taxonomy";
import type { StudentProfile, WorkFormat } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CategoryPicker, LanguagesField, MajorField, UniversityField } from "./pickers";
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
  const { register, control } = form;
  const year = new Date().getFullYear();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.profile.university} htmlFor="university" hint={<span id="university-hint">{t.profile.universityHint}</span>} className="sm:col-span-2">
        <Controller control={control} name="university" render={({ field }) => <UniversityField id="university" value={field.value} onChange={field.onChange} describedBy="university-hint" />} />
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
      <Field label={t.profile.major} htmlFor="major" hint={<span id="major-hint">{t.profile.majorHint}</span>} className="sm:col-span-2">
        <Controller control={control} name="major" render={({ field }) => <MajorField id="major" value={field.value} onChange={field.onChange} describedBy="major-hint" />} />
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
  const { control, register, formState } = form;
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
      <div className="space-y-1.5">
        <p className="text-[13px] font-medium" id="languages-label">
          {t.profile.languages}
        </p>
        <p className="text-xs text-subtle">{t.profile.languagesHint}</p>
        <Controller control={control} name="languages" render={({ field }) => <LanguagesField value={field.value} onChange={field.onChange} labelId="languages-label" />} />
        {formState.errors.languages ? <p className="text-xs text-danger">{t.common.error}</p> : null}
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
  const { t } = useI18n();
  const { control, register } = form;
  return (
    <div className="space-y-5">
      <Field label={t.profile.categories} hint={t.profile.categoriesHint}>
        <Controller
          control={control}
          name="preferredCategories"
          render={({ field }) => (
            <Controller
              control={control}
              name="careerInterests"
              render={({ field: interests }) => (
                <CategoryPicker value={field.value} onChange={field.onChange} custom={interests.value} onCustomChange={interests.onChange} customCategories={customCategories} />
              )}
            />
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
      <Field label={t.profile.hours} htmlFor="weeklyStudyHours">
        <Input id="weeklyStudyHours" type="number" min={1} max={60} {...register("weeklyStudyHours", { valueAsNumber: true })} className="w-32" />
      </Field>
    </div>
  );
}
