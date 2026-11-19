/**
 * Duplicate detection for imported announcements.
 * 1. Same normalised source URL (t.me/channel/123 == https://t.me/s/channel/123?single)
 * 2. Same normalised content hash (whitespace / emoji / links ignored)
 * 3. Near-duplicate content (Jaccard similarity of word 3-shingles ≥ threshold)
 */
import { contentHash, jaccard, normalizeSourceUrl, shingles } from "./text-utils";

export interface DedupeCandidate {
  id: string;
  rawText?: string | null;
  sourceUrl?: string | null;
  contentHash?: string | null;
}

export interface DuplicateMatch {
  id: string;
  reason: "source_url" | "content_hash" | "similar_content";
  similarity: number;
}

export const SIMILARITY_THRESHOLD = 0.8;

export function findDuplicate(input: { text: string; sourceUrl?: string | null }, existing: readonly DedupeCandidate[]): DuplicateMatch | null {
  const src = normalizeSourceUrl(input.sourceUrl);
  if (src) {
    const hit = existing.find((e) => normalizeSourceUrl(e.sourceUrl) === src);
    if (hit) return { id: hit.id, reason: "source_url", similarity: 1 };
  }
  const hash = contentHash(input.text);
  const byHash = existing.find((e) => (e.contentHash ?? (e.rawText ? contentHash(e.rawText) : null)) === hash);
  if (byHash) return { id: byHash.id, reason: "content_hash", similarity: 1 };

  const sh = shingles(input.text);
  let best: DuplicateMatch | null = null;
  for (const e of existing) {
    if (!e.rawText) continue;
    const sim = jaccard(sh, shingles(e.rawText));
    if (sim >= SIMILARITY_THRESHOLD && (!best || sim > best.similarity)) best = { id: e.id, reason: "similar_content", similarity: Math.round(sim * 100) / 100 };
  }
  return best;
}

/** Group existing items into duplicate clusters (for the admin "remove duplicates" tool). */
export function findDuplicateGroups(items: readonly DedupeCandidate[]): string[][] {
  const groups: string[][] = [];
  const assigned = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    if (assigned.has(items[i].id)) continue;
    const group = [items[i].id];
    for (let j = i + 1; j < items.length; j++) {
      if (assigned.has(items[j].id) || !items[i].rawText) continue;
      const dup = findDuplicate({ text: items[i].rawText!, sourceUrl: items[i].sourceUrl }, [items[j]]);
      if (dup) {
        group.push(items[j].id);
        assigned.add(items[j].id);
      }
    }
    if (group.length > 1) {
      assigned.add(items[i].id);
      groups.push(group);
    }
  }
  return groups;
}
