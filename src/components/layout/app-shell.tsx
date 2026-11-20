"use client";
import { Briefcase, ChevronDown, FileText, FlaskConical, Gauge, GraduationCap, MessagesSquare, Inbox, LayoutDashboard, LogOut, Map as MapIcon, Menu, Shield, Sparkles, Target, User, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/interactive";
import { Badge } from "@/components/ui/primitives";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { useI18n } from "@/lib/i18n/provider";
import { CUSTOM_STUDENT_ID } from "@/lib/store/demo-repository";
import { useStore } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { BackButton } from "./back-button";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeSwitcher } from "./theme-switcher";

function useNav() {
  const { t } = useI18n();
  const { isAdmin, mode } = useStore();
  const student = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/internships", label: t.nav.internships, icon: Briefcase },
    { href: "/skill-gap", label: t.nav.skillGap, icon: Target },
    { href: "/roadmap", label: t.nav.roadmap, icon: MapIcon },
    { href: "/my-learning", label: t.nav.myLearning, icon: GraduationCap },
    { href: "/interview", label: t.nav.interview, icon: MessagesSquare },
    { href: "/resume-analysis", label: t.nav.resume, icon: FileText },
    { href: "/profile", label: t.nav.profile, icon: User },
  ];
  const admin = isAdmin
    ? [
        { href: "/admin", label: t.nav.admin, icon: Shield },
        { href: "/admin/internships/import", label: t.nav.import, icon: Inbox },
      ]
    : [];
  return { student: mode === "public" ? student.slice(1, 2) : student, admin };
}

/** Pathname is request data under Cache Components, so it is read behind Suspense. */
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavLinksInner pathname="" onNavigate={onNavigate} />}>
      <NavLinksWithPath onNavigate={onNavigate} />
    </Suspense>
  );
}

function NavLinksWithPath({ onNavigate }: { onNavigate?: () => void }) {
  return <NavLinksInner pathname={usePathname()} onNavigate={onNavigate} />;
}

function CloseOnNavigate({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}

function NavLinksInner({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { student, admin } = useNav();
  const { t } = useI18n();
  const item = (n: { href: string; label: string; icon: typeof Gauge }) => {
    const active =
      n.href === "/admin" ? pathname === "/admin" : pathname === n.href || pathname.startsWith(`${n.href}/`) || (n.href === "/my-learning" && (pathname === "/learn" || pathname.startsWith("/learn/")));
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] font-medium transition-colors",
          active ? "bg-background text-foreground shadow-card ring-1 ring-border" : "text-muted hover:bg-surface-2 hover:text-foreground",
        )}
      >
        <n.icon className={cn("size-[18px]", active ? "text-primary" : "text-subtle")} />
        {n.label}
      </Link>
    );
  };
  return (
    <nav className="flex flex-col gap-1">
      {student.map(item)}
      {admin.length ? (
        <>
          <p className="mt-5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">{t.nav.admin}</p>
          {admin.map(item)}
        </>
      ) : null}
    </nav>
  );
}

function AiStatus() {
  const { status, semanticActive } = useStore();
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 rounded-[10px] border border-border bg-background px-3 py-2 text-xs text-muted">
      <Sparkles className={cn("size-3.5", status.gemini ? "text-violet" : "text-subtle")} />
      <span>
        AI: <span className="font-medium text-foreground">{status.gemini ? t.common.aiGemini : t.common.aiDeterministic}</span>
        {semanticActive ? " · embeddings" : ""}
      </span>
    </div>
  );
}

function UserMenu() {
  const { mode, data, actions } = useStore();
  const { t } = useI18n();
  const router = useRouter();
  if (mode === "public")
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/login">{t.nav.login}</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href="/demo">{t.landing.ctaDemo}</Link>
        </Button>
      </div>
    );
  const name = data.profile?.fullName || data.user?.email || "—";
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-[10px] py-1 pl-1 pr-2 text-sm hover:bg-surface-2" data-testid="user-menu">
        <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{initials || "?"}</span>
        <span className="hidden max-w-36 truncate font-medium sm:block">{name}</span>
        <ChevronDown className="size-4 text-subtle" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        {mode === "demo" ? (
          <>
            <DropdownMenuLabel>{t.nav.switchStudent}</DropdownMenuLabel>
            {[...DEMO_STUDENTS.map((s) => ({ id: s.id, name: s.fullName })), { id: CUSTOM_STUDENT_ID, name: t.demo.custom }].map((s) => (
              <DropdownMenuItem
                key={s.id}
                onSelect={async () => {
                  await actions.enterDemo(s.id);
                  if (s.id === CUSTOM_STUDENT_ID) router.push("/onboarding");
                }}
              >
                <Users />
                <span className="truncate">{s.name}</span>
                {data.user?.id === s.id ? <span className="ml-auto size-1.5 rounded-full bg-primary" /> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              data-testid="exit-demo"
              onSelect={async () => {
                await actions.exitDemo();
                router.push("/");
              }}
            >
              <LogOut />
              {t.nav.exitDemo}
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem
            onSelect={async () => {
              await actions.signOut();
              router.push("/");
            }}
          >
            <LogOut />
            {t.nav.logout}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { mode } = useStore();
  const { t } = useI18n();

  return (
    <div className="min-h-dvh bg-surface">
      <Suspense fallback={null}>
        <CloseOnNavigate onChange={() => setOpen(false)} />
      </Suspense>
      {mode === "demo" ? (
        <div className="flex items-center justify-center gap-2 border-b border-violet/15 bg-violet-soft px-4 py-1.5 text-center text-xs text-violet" data-testid="demo-banner">
          <FlaskConical className="size-3.5 shrink-0" />
          <span>
            <span className="font-semibold">{t.common.demoMode}.</span> {t.common.demoNote}
          </span>
        </div>
      ) : null}
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-border px-4 py-5 lg:flex">
          <Logo href={mode === "public" ? "/" : "/dashboard"} className="px-2" />
          <NavLinks />
          <div className="mt-auto space-y-2">
            <AiStatus />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6">
            <BackButton home={mode === "public" ? "/" : "/dashboard"} />
            <Button variant="ghost" size="icon" className={cn("lg:hidden", mode === "public" && "hidden")} aria-label={t.nav.menu} onClick={() => setOpen(true)}>
              <Menu />
            </Button>
            <Logo href={mode === "public" ? "/" : "/dashboard"} className="lg:hidden max-sm:[&>span]:hidden" />
            <div className="ml-auto flex items-center gap-1.5">
              {mode === "demo" ? (
                <Badge tone="violet" className="hidden sm:inline-flex">
                  <FlaskConical />
                  {t.common.demoMode}
                </Badge>
              ) : null}
              <ThemeSwitcher />
              <LanguageSwitcher />
              <UserMenu />
            </div>
          </header>
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {/* app pages depend on client data & the current time: render them at request time */}
            <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse rounded-2xl bg-surface-2" />}>{children}</Suspense>
          </main>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-overlay" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-6 bg-surface px-4 py-5 shadow-lift">
            <div className="flex items-center justify-between">
              <Logo />
              <Button variant="ghost" size="icon" aria-label={t.common.close} onClick={() => setOpen(false)}>
                <X />
              </Button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <div className="mt-auto">
              <AiStatus />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
