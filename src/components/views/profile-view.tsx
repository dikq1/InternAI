"use client";
import { FileText, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EducationSection, PersonalSection, PreferencesSection, SkillsSection, useProfileForm } from "@/components/forms/profile-sections";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/interactive";
import { Card, CardContent, CardHeader, CardTitle, PageHeader, Progress, Skeleton } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { useLearning } from "@/lib/learning/store";
import { profileCompletion } from "@/lib/profile";
import { useStore } from "@/lib/store/store";
import type { StudentProfile } from "@/lib/types";

function ProfileForm({ profile }: { profile: StudentProfile }) {
  const { t } = useI18n();
  const { actions, data, mode } = useStore();
  const learning = useLearning();
  const router = useRouter();
  const form = useProfileForm(profile);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const completion = profileCompletion(profile);

  const onSubmit = form.handleSubmit(async (values) => {
    setSaving(true);
    try {
      await actions.saveProfile({ ...profile, ...values, onboardingCompleted: true });
      toast.success(t.profile.saved);
    } catch {
      toast.error(t.common.error);
    } finally {
      setSaving(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6" data-testid="profile-form">
      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{t.dashboard.completion}</span>
            <span className="font-semibold tabular-nums text-primary" data-testid="completion">
              {completion.percent}%
            </span>
          </div>
          <Progress value={completion.percent} label={t.dashboard.completion} />
        </div>
        <Button type="submit" disabled={saving} data-testid="save-profile">
          <Save />
          {t.common.save}
        </Button>
      </Card>

      {[
        { title: t.profile.personal, body: <PersonalSection form={form} /> },
        { title: t.profile.education, body: <EducationSection form={form} /> },
        { title: t.profile.skills, body: <SkillsSection form={form} /> },
        { title: t.profile.preferences, body: <PreferencesSection form={form} customCategories={data.customCategories} /> },
      ].map((s) => (
        <Card key={s.title}>
          <CardHeader>
            <CardTitle>{s.title}</CardTitle>
          </CardHeader>
          <CardContent>{s.body}</CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>{t.profile.resume}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-muted">
            <FileText className="size-4" />
            {profile.resumeFileName ? t.profile.resumeUploaded(profile.resumeFileName) : t.profile.resumeNone}
          </p>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/resume-analysis">{t.nav.resume}</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-danger/20">
        <CardHeader>
          <CardTitle>{t.profile.dangerZone}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="danger" onClick={() => setConfirm(true)}>
            <Trash2 />
            {t.profile.deleteData}
          </Button>
        </CardContent>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" size="lg" disabled={saving} className="shadow-lift">
          <Save />
          {t.common.save}
        </Button>
      </div>

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.profile.deleteData}
        description={t.profile.deleteConfirm}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await actions.deleteAllData();
                learning.actions.reset();
                setConfirm(false);
                toast.success(t.profile.dataDeleted);
                if (mode === "supabase") router.push("/");
              }}
            >
              {t.common.delete}
            </Button>
          </>
        }
      />
    </form>
  );
}

export function ProfileView() {
  const { t } = useI18n();
  const { ready, data } = useStore();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.profile.title} subtitle={t.profile.subtitle} />
      {!ready || !data.profile ? <Skeleton className="h-96" /> : <ProfileForm key={`${data.profile.id}-${data.profile.updatedAt}`} profile={data.profile} />}
    </div>
  );
}
