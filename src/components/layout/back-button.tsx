"use client";
/**
 * "Back" button for the top-left corner of inner pages.
 *
 * `router.back()` is only used when the previous history entry belongs to
 * this site. The site's own trail is kept in sessionStorage by
 * `NavigationTracker`; when the page was opened directly (shared link, new
 * tab, refresh after landing) the button navigates to a sensible parent page
 * instead of leaving the site.
 */
import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const TRAIL_KEY = "internai:nav-trail";
const MAX_TRAIL = 50;
/** Pages that are a "home" — no back button there. */
const HOME_PATHS = new Set(["/", "/dashboard"]);

function readTrail(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(TRAIL_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeTrail(trail: string[]) {
  try {
    sessionStorage.setItem(TRAIL_KEY, JSON.stringify(trail.slice(-MAX_TRAIL)));
  } catch {
    /* storage unavailable: the button falls back to parent pages */
  }
}

/** Records in-app navigations. Browser "back" to the previous entry pops it. */
export function NavigationTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    const trail = readTrail();
    if (trail[trail.length - 1] === pathname) return; // refresh
    if (trail[trail.length - 2] === pathname) trail.pop(); // went back
    else trail.push(pathname);
    writeTrail(trail);
  }, [pathname]);
  return null;
}

/** Where "back" leads when there is no in-app history to return to. */
export function parentPath(pathname: string, home: string): string {
  if (pathname.startsWith("/admin/")) return "/admin";
  if (pathname === "/admin") return home;
  if (pathname.startsWith("/internships/")) return "/internships";
  if (pathname.startsWith("/learn/")) return pathname.endsWith("/quiz") ? pathname.slice(0, -"/quiz".length) : "/my-learning";
  if (pathname === "/learn") return "/my-learning";
  if (["/login", "/register", "/demo"].includes(pathname)) return "/";
  return home;
}

function BackButtonInner({ home, className }: { home: string; className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  if (!pathname || HOME_PATHS.has(pathname)) return null;

  const goBack = () => {
    const trail = readTrail();
    const prev = trail[trail.length - 2];
    if (prev && prev !== pathname && window.history.length > 1) router.back();
    else router.push(parentPath(pathname, home));
  };

  return (
    <Button variant="ghost" size="sm" onClick={goBack} aria-label={t.nav.back} data-testid="back-button" className={cn("-ml-1.5 h-9 gap-1.5 px-2 text-muted hover:text-foreground sm:px-2.5", className)}>
      <ArrowLeft />
      <span className="hidden sm:inline">{t.nav.back}</span>
    </Button>
  );
}

/** Pathname is request data under Cache Components, so it is read behind Suspense. */
export function BackButton({ home = "/", className }: { home?: string; className?: string }) {
  return (
    <Suspense fallback={null}>
      <BackButtonInner home={home} className={className} />
    </Suspense>
  );
}
