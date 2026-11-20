"use client";
/**
 * Light / dark / system theme.
 *
 * - The preference is stored in localStorage (`internai:theme`).
 * - `THEME_SCRIPT` runs inline in <head> before first paint and sets
 *   `<html data-theme="light|dark">` (the *resolved* theme), so there is no flash.
 * - In "system" mode the page follows `prefers-color-scheme` live.
 */
import { useCallback, useLayoutEffect, useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "internai:theme";
export const THEME_OPTIONS: ThemePreference[] = ["light", "dark", "system"];
const MEDIA = "(prefers-color-scheme: dark)";
const CHANGE_EVENT = "internai:themechange";

/** Inline, dependency-free copy of `applyTheme` for <head>. Keep in sync. */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("${MEDIA}").matches);var e=document.documentElement;e.setAttribute("data-theme",d?"dark":"light");e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;

function readPreference(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(MEDIA).matches;
}

function resolve(p: ThemePreference): ResolvedTheme {
  return p === "dark" || (p === "system" && systemPrefersDark()) ? "dark" : "light";
}

function applyTheme(p: ThemePreference) {
  const r = resolve(p);
  const el = document.documentElement;
  el.setAttribute("data-theme", r);
  el.style.colorScheme = r;
}

function subscribe(cb: () => void) {
  const mq = window.matchMedia?.(MEDIA);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) cb();
  };
  mq?.addEventListener("change", cb);
  window.addEventListener("storage", onStorage); // other tabs
  window.addEventListener(CHANGE_EVENT, cb);
  return () => {
    mq?.removeEventListener("change", cb);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, cb);
  };
}

// snapshot encodes preference + system state so a single string is compared
const getSnapshot = () => `${readPreference()}:${systemPrefersDark() ? "dark" : "light"}`;
const getServerSnapshot = () => "system:light";

export function useTheme() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [preference, system] = snap.split(":") as [ThemePreference, ResolvedTheme];
  const resolved: ResolvedTheme = preference === "system" ? system : preference;

  const setTheme = useCallback((p: ThemePreference) => {
    try {
      if (p === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, p);
    } catch {
      /* storage unavailable: still apply for this session */
    }
    applyTheme(p);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { preference, resolved, setTheme };
}

/**
 * Keeps <html data-theme> in sync: follows OS changes in "system" mode and
 * re-applies after React's dev-mode remount clears attributes on <html>.
 */
export function ThemeSync() {
  const { preference, resolved } = useTheme();
  useLayoutEffect(() => {
    applyTheme(preference);
  }, [preference, resolved]);
  return null;
}
