"use client";
import { ArrowRight, Brain, Check, ChevronDown, FileSearch, Inbox, Map as MapIcon, Search, Sparkles, Target, Wand2, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { MatchRing } from "@/components/internships/bits";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { extractHeuristic } from "@/lib/extraction/heuristic";
import { useI18n } from "@/lib/i18n/provider";
import { rankInternships } from "@/lib/matching/engine";
import { useStore } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { SAMPLE_ANNOUNCEMENT } from "@/lib/demo/samples";

const fade = { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.45, ease: "easeOut" as const } };

function Nav() {
  const { t } = useI18n();
  const { mode } = useStore();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/internships", label: t.nav.internships },
    { href: "#how", label: t.nav.how },
    { href: "#ai", label: t.nav.ai },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeSwitcher />
          <LanguageSwitcher />
          {mode === "public" ? (
            <>
              <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                <Link href="/login">{t.nav.login}</Link>
              </Button>
              <Button size="sm" asChild className="hidden sm:inline-flex">
                <Link href="/register">{t.nav.start}</Link>
              </Button>
            </>
          ) : (
            <Button size="sm" asChild>
              <Link href="/dashboard">{t.nav.dashboard}</Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="md:hidden" aria-label={t.nav.menu} onClick={() => setOpen((o) => !o)}>
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
          </Button>
        </div>
      </div>
      {open ? (
        <div className="border-t border-border px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2 text-sm">
              {l.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2">
            <Button variant="secondary" size="sm" asChild className="flex-1">
              <Link href="/login">{t.nav.login}</Link>
            </Button>
            <Button size="sm" asChild className="flex-1">
              <Link href="/register">{t.nav.start}</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function ProductPreview() {
  const { t } = useI18n();
  const student = DEMO_STUDENTS[0];
  const ranked = useMemo(() => rankInternships(student, DEMO_INTERNSHIPS, { now: new Date("2026-11-18") }).slice(0, 3), [student]);
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[32px] bg-[radial-gradient(60%_60%_at_70%_30%,rgba(37,99,255,0.12),transparent),radial-gradient(50%_50%_at_20%_80%,rgba(122,90,248,0.10),transparent)]" />
      <Card className="overflow-hidden shadow-lift" data-testid="hero-preview">
        <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 truncate text-xs text-subtle">internai.kz/dashboard</span>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">{t.landing.previewTitle}</p>
            <Badge tone="violet">
              <Sparkles />
              AI
            </Badge>
          </div>
          <div>
            <p className="mb-1.5 text-xs text-subtle">{t.landing.previewSkills}</p>
            <div className="flex flex-wrap gap-1.5">
              {student.technicalSkills.map((s, i) => (
                <motion.span key={s} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 + i * 0.08 }} className="rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                  {s}
                </motion.span>
              ))}
            </div>
          </div>
          <div className="space-y-2.5">
            {ranked.map((m, idx) => {
              const i = DEMO_INTERNSHIPS.find((x) => x.id === m.internshipId)!;
              return (
                <motion.div key={m.internshipId} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + idx * 0.15 }} className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <MatchRing score={m.score} size={46} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.position}</p>
                    <p className="truncate text-xs text-muted">
                      {i.companyName} · {i.city ?? t.format.remote}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.matchedSkills.slice(0, 3).map((s) => (
                        <span key={s} className="inline-flex items-center gap-0.5 rounded bg-success-soft px-1.5 text-[11px] font-medium text-success">
                          <Check className="size-2.5" strokeWidth={3} />
                          {s}
                        </span>
                      ))}
                      {m.missingRequired.slice(0, 2).map((s) => (
                        <span key={s} className="inline-flex items-center gap-0.5 rounded bg-danger-soft px-1.5 text-[11px] font-medium text-danger">
                          <X className="size-2.5" strokeWidth={3} />
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
          <p className="text-center text-[11px] text-subtle">{t.landing.previewNote}</p>
        </div>
      </Card>
    </motion.div>
  );
}

function ImportVisual() {
  const { t } = useI18n();
  const ex = useMemo(() => extractHeuristic(SAMPLE_ANNOUNCEMENT, { sourceUrl: null, now: new Date("2026-11-18") }), []);
  const rows: [string, string][] = [
    [t.import.fields.company_name, ex.company_name ?? "—"],
    [t.import.fields.position, ex.position ?? "—"],
    [t.import.fields.city, ex.city ?? "—"],
    [t.import.fields.work_format, ex.work_format ? t.format[ex.work_format] : "—"],
    [t.import.fields.required_skills, ex.required_skills.join(", ")],
    [t.import.fields.salary, t.salaryUnknown],
    [t.import.fields.deadline, t.deadlineUnknown],
  ];
  return (
    <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-subtle">
          <Inbox className="size-3.5" />
          Telegram
        </p>
        <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-foreground">{SAMPLE_ANNOUNCEMENT}</pre>
      </Card>
      <div className="flex justify-center">
        <span className="grid size-10 place-items-center rounded-full bg-violet text-primary-foreground shadow-lift md:rotate-0">
          <Wand2 className="size-4" />
        </span>
      </div>
      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-subtle">
          <Sparkles className="size-3.5 text-violet" />
          {t.import.extracted}
        </p>
        <dl className="divide-y divide-border text-[13px]">
          {rows.map(([k, v], i) => (
            <motion.div key={k} {...fade} transition={{ delay: i * 0.06, duration: 0.3 }} className="flex justify-between gap-3 py-1.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </motion.div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

function Faq() {
  const { t } = useI18n();
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-background">
      {t.landing.faq.map((f) => (
        <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
            {f.q}
            <ChevronDown className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function LandingView() {
  const { t } = useI18n();
  const featureIcons = [Brain, Search, FileSearch, Target, MapIcon, Inbox];
  const weights = [
    { k: t.detail.components.skills, w: 40 },
    { k: t.detail.components.semantic, w: 25 },
    { k: t.detail.components.category, w: 15 },
    { k: t.detail.components.location, w: 10 },
    { k: t.detail.components.format, w: 10 },
  ];

  return (
    <div className="bg-background">
      <Nav />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div className="min-w-0 space-y-6">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Badge tone="blue" className="whitespace-normal px-3 py-1 text-[13px]">
                <Sparkles />
                {t.landing.badge}
              </Badge>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[56px]" data-testid="hero-title">
              {t.landing.heroTitle}
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="max-w-xl text-lg leading-relaxed text-muted">
              {t.landing.heroSubtitle}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/internships" data-testid="cta-find">
                  <Search />
                  {t.landing.ctaFind}
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link href="/demo" data-testid="cta-demo">
                  {t.landing.ctaDemo}
                  <ArrowRight />
                </Link>
              </Button>
            </motion.div>
            <p className="text-sm text-subtle">{t.common.tagline}</p>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* PROBLEM */}
      <section className="border-y border-border bg-surface">
        <motion.div {...fade} className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{t.landing.problemTitle}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.landing.problemText}</p>
        </motion.div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <motion.div {...fade} className="mb-10 max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight">{t.landing.howTitle}</h2>
          <p className="mt-2 text-muted">{t.landing.howSubtitle}</p>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-4">
          {t.landing.how.map((s, i) => (
            <motion.div key={s.title} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }}>
              <Card className="h-full p-5">
                <span className="mb-4 grid size-8 place-items-center rounded-lg bg-inverse text-sm font-semibold text-inverse-foreground">{i + 1}</span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </Card>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade} className="mt-10">
          <ImportVisual />
        </motion.div>
      </section>

      {/* AI FEATURES */}
      <section id="ai" className="scroll-mt-20 border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <motion.div {...fade} className="mb-10 max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight">{t.landing.aiTitle}</h2>
            <p className="mt-2 text-muted">{t.landing.aiSubtitle}</p>
          </motion.div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.landing.features.map((f, i) => {
              const Icon = featureIcons[i];
              return (
                <motion.div key={f.title} {...fade} transition={{ ...fade.transition, delay: (i % 3) * 0.07 }}>
                  <Card className="h-full p-5 transition-shadow hover:shadow-lift">
                    <span className={cn("mb-4 grid size-10 place-items-center rounded-xl", i % 2 ? "bg-violet-soft text-violet" : "bg-primary-soft text-primary")}>
                      <Icon className="size-5" />
                    </span>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.text}</p>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          <motion.div {...fade} className="mt-12">
            <Card className="grid gap-8 p-6 md:grid-cols-2 md:p-8">
              <div className="space-y-3">
                <h3 className="text-xl font-semibold tracking-tight">{t.landing.matchingTitle}</h3>
                <p className="text-sm leading-relaxed text-muted">{t.landing.matchingText}</p>
                <p className="text-xs text-subtle">{t.landing.matchingNote}</p>
              </div>
              <div className="space-y-3">
                {weights.map((w, i) => (
                  <div key={w.k} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{w.k}</span>
                      <span className="tabular-nums text-muted">{w.w}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <motion.div initial={{ width: 0 }} whileInView={{ width: `${w.w * 2.5}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.08 }} className={cn("h-full rounded-full", i === 1 ? "bg-violet" : "bg-primary")} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight">{t.landing.faqTitle}</h2>
        <Faq />
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <motion.div {...fade} className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-inverse px-6 py-14 text-center text-inverse-foreground ring-1 ring-border sm:px-12">
          <h2 className="text-balance text-3xl font-semibold tracking-tight">{t.landing.ctaTitle}</h2>
          <p className="mt-3 text-white/70">{t.landing.ctaText}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/demo">
                {t.landing.ctaDemo}
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild className="border-white/15 bg-white/10 text-white hover:bg-white/15">
              <Link href="/internships">{t.landing.ctaFind}</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <Logo />
            <p className="max-w-md text-xs leading-relaxed">{t.landing.footerNote}</p>
            <p className="max-w-md text-xs leading-relaxed">{t.landing.footerPartners}</p>
          </div>
          <div className="flex gap-6">
            <Link href="/internships" className="hover:text-foreground">
              {t.nav.internships}
            </Link>
            <Link href="/demo" className="hover:text-foreground">
              {t.landing.ctaDemo}
            </Link>
            <Link href="/login" className="hover:text-foreground">
              {t.nav.login}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
