/** Shared helpers for parsing internship announcements. */

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>()"'«»\]\[]+/gi;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;

export function findUrls(text: string): string[] {
  return [...text.matchAll(URL_RE)].map((m) => {
    let url = m[0].replace(/[.,;:!?)»"']+$/, "");
    if (/^www\./i.test(url)) url = `https://${url}`;
    return url;
  });
}

export function findEmails(text: string): string[] {
  return [...text.matchAll(EMAIL_RE)].map((m) => m[0].replace(/[.,;:]+$/, ""));
}

export function isTelegramUrl(url: string): boolean {
  return /^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me|telegram\.org)\//i.test(url);
}

/** Lowercase, drop URLs/emoji/punctuation, collapse whitespace. */
export function normalizeContent(text: string): string {
  return text
    .toLowerCase()
    .replace(URL_RE, " ")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** cyrb53 — fast deterministic 53-bit hash, works in browser and Node. */
export function hashString(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

export function contentHash(text: string): string {
  return hashString(normalizeContent(text));
}

export function normalizeSourceUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let u = url.trim().toLowerCase();
  if (!u) return null;
  u = u.replace(/^https?:\/\//, "").replace(/^www\./, "");
  u = u.split("#")[0].split("?")[0].replace(/\/+$/, "");
  u = u.replace(/^telegram\.me\//, "t.me/").replace(/^t\.me\/s\//, "t.me/");
  return u;
}

export function shingles(text: string, size = 3): Set<string> {
  const words = normalizeContent(text).split(" ").filter(Boolean);
  const out = new Set<string>();
  if (words.length < size) {
    if (words.length) out.add(words.join(" "));
    return out;
  }
  for (let i = 0; i <= words.length - size; i++) out.add(words.slice(i, i + size).join(" "));
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
