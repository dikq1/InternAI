"use client";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { EducationSection, PersonalSection, PreferencesSection, SkillsSection, useProfileForm, type ProfileForm } from "@/components/forms/profile-sections";
import { InternshipCard } from "@/components/internships/internship-card";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { profileCompletion } from "@/lib/profile";
import type { ProfileInput } from "@/lib/schemas";
import { useStore } from "@/lib/store/store";
import type { StudentProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEP_FIELDS: (keyof ProfileInput)[][] = [["fullName", "email", "city"], ["university", "degree", "major", "studyYear", "graduationYear"], ["technicalSkills", "softSkills", "languages", "experienceLevel"], ["preferredCategories", "preferredFormats", "careerInterests", "weeklyStudyHours"]];

function Recommendations() {
  const { t } = useI18n();
  const { recommendations, data } = useStore();
  const top = recommendations.slice(0, 3);
  if (!top.length) return <EmptyState icon={<Sparkles />} title={t.onboarding.noRecommendations} />;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="onboarding-recommendations">
      {top.map((m) => {
        const i = data.internships.find((x) => x.id === m.internshipId)!;
        return <InternshipCard key={m.internshipId} internship={i} match={m} />;
      })}
    </div>
  );
}

function Wizard({ profile }: { profile: StudentProfile }) {
  const { t } = useI18n();
  const { actions, data } = useStore();
  const form: ProfileForm = useProfileForm(profile);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const steps = t.onboarding.steps;
  const live = { ...profile, ...form.watch() } as StudentProfile;

  const next = async () => {
    const ok = await form.trigger(STEP_FIELDS[step]);
    if (!ok) return;
    if (step === 3) {
      setSaving(true);
      await actions.saveProfile({ ...profile, ...form.getValues(), onboardingCompleted: true });
      setSaving(false);
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const sections = [<PersonalSection key="p" form={form} />, <EducationSection key="e" form={form} />, <SkillsSection key="s" form={form} />, <PreferencesSection key="pr" form={form} customCategories={data.customCategories} />];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">{t.onboarding.title}</h1>
          <span className="text-sm text-muted" data-testid="onboarding-step">
            {t.onboarding.stepOf(step + 1, steps.length)}
          </span>
        </div>
        <ol className="flex gap-2">
          {steps.map((s, idx) => (
            <li key={s} className="flex-1 space-y-1.5">
              <div className={cn("h-1.5 rounded-full", idx <= step ? "bg-primary" : "bg-surface-2")} />
              <p className={cn("hidden text-xs sm:block", idx === step ? "font-medium text-foreground" : "text-subtle")}>
                {idx < step ? <Check className="mr-1 inline size-3 text-primary" /> : null}
                {s}
              </p>
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span>{t.dashboard.completion}</span>
          <Progress value={profileCompletion(live).percent} className="max-w-48" />
          <span className="tabular-nums">{profileCompletion(live).percent}%</span>
        </div>
      </div>

      <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        {step < 4 ? (
          <Card className="p-6">
            <h2 className="mb-5 text-lg font-semibold">{steps[step]}</h2>
            {sections[step]}
          </Card>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">{t.onboarding.recommendationsTitle}</h2>
              <p className="text-sm text-muted">{t.onboarding.recommendationsText}</p>
            </div>
            <Recommendations />
          </div>
        )}
      </motion.div>

      <div className="mt-6 flex justify-between">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          <ArrowLeft />
          {t.common.back}
        </Button>
        {step < 4 ? (
          <Button onClick={next} disabled={saving} data-testid="onboarding-next">
            {t.common.next}
            <ArrowRight />
          </Button>
        ) : (
          <Button asChild data-testid="onboarding-finish">
            <Link href="/dashboard">{t.onboarding.finish}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

export function OnboardingView() {
  const { ready, data } = useStore();
  if (!ready || !data.profile) return <Skeleton className="mx-auto h-96 max-w-4xl" />;
  return <Wizard key={data.profile.id} profile={data.profile} />;
}
