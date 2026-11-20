import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const LOCALE_TAG: Record<Locale, string> = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" };

export function formatDate(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
  }
}

export function newId(prefix: string): string {
  const rnd = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${rnd}`;
}

export function scoreTone(score: number): "high" | "mid" | "low" {
  return score >= 75 ? "high" : score >= 50 ? "mid" : "low";
}

/** Lower-case, unify ё/е and drop punctuation — for forgiving client-side search. */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"'.,()\-–—/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
