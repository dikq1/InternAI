"use client";
import { ArrowRight, GraduationCap, MapPin, RotateCcw, Shield, UserPlus } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { BackButton } from "@/components/layout/back-button";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { useI18n } from "@/lib/i18n/provider";
import { CUSTOM_STUDENT_ID, resetDemoData } from "@/lib/store/demo-repository";
import { useStore } from "@/lib/store/store";

export function DemoView() {
  const { t } = useI18n();
  const { actions } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  const enter = async (id: string, to: string) => {
    setBusy(id);
    await actions.enterDemo(id);
    router.push(to);
  };

  return (
    <div className="min-h-dvh bg-surface">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <BackButton />
          <Logo />
        </div>
        <div className="flex items-center gap-1">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-8 max-w-2xl space-y-2">
          <Badge tone="violet">{t.common.demoMode}</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">{t.demo.title}</h1>
          <p className="text-muted">{t.demo.subtitle}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {DEMO_STUDENTS.map((s, idx) => (
            <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }}>
              <Card className="flex h-full flex-col gap-4 p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                    {s.fullName
                      .split(" ")
                      .map((p) => p[0])
                      .join("")}
                  </span>
                  <div>
                    <p className="font-semibold">{s.fullName}</p>
                    <p className="text-xs text-subtle">{t.demo.fictional}</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm text-muted">
                  <p className="flex items-center gap-2">
                    <GraduationCap className="size-4 text-subtle" />
                    {s.major}, {s.studyYear} · {s.university.replace(/\s*\(.*\)/, "")}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4 text-subtle" />
                    {s.city}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.technicalSkills.map((k) => (
                    <span key={k} className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium">
                      {k}
                    </span>
                  ))}
                </div>
                <Button className="mt-auto" onClick={() => enter(s.id, "/dashboard")} disabled={!!busy} data-testid={`demo-student-${s.id}`}>
                  {t.demo.choose}
                  <ArrowRight />
                </Button>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <UserPlus className="size-6 shrink-0 text-primary" />
            <div className="flex-1">
              <p className="font-semibold">{t.demo.custom}</p>
              <p className="text-sm text-muted">{t.demo.customText}</p>
            </div>
            <Button variant="secondary" onClick={() => enter(CUSTOM_STUDENT_ID, "/onboarding")} disabled={!!busy} data-testid="demo-custom">
              {t.demo.custom}
            </Button>
          </Card>
          <Card className="flex flex-col gap-3 border-violet/20 p-5 sm:flex-row sm:items-center">
            <Shield className="size-6 shrink-0 text-violet" />
            <div className="flex-1">
              <p className="font-semibold">{t.demo.admin}</p>
              <p className="text-sm text-muted">{t.demo.adminText}</p>
            </div>
            <Button variant="ai" onClick={() => enter(DEMO_STUDENTS[0].id, "/admin/internships/import")} disabled={!!busy} data-testid="demo-admin">
              {t.demo.admin}
            </Button>
          </Card>
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetDemoData();
              void actions.refresh();
              toast.success(t.demo.resetDone);
            }}
          >
            <RotateCcw />
            {t.demo.reset}
          </Button>
        </div>
      </main>
    </div>
  );
}
