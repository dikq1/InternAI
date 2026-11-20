"use client";
/** Shared pieces of the learning UI: engine labels, evidence badges, lesson loading. */
import { BookOpen, FlaskConical, GraduationCap, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/provider";
import { curatedLesson, lessonCacheKey, outlineLesson } from "@/lib/learning/content";
import { nextInPath } from "@/lib/learning/path";
import { findLessonRef } from "@/lib/learning/progress";
import { useLearning } from "@/lib/learning/store";
import type { LearningPath, Lesson, LessonEngine, PathLessonRef, SkillEvidence } from "@/lib/learning/types";
import { useStore } from "@/lib/store/store";

/** Makes the content source explicit: scripted demo content is never shown as live AI. */
export function EngineBadge({ engine, className }: { engine: LessonEngine; className?: string }) {
  const { t } = useI18n();
  if (engine === "gemini")
    return (
      <Badge tone="violet" className={className} data-testid="engine-gemini">
        <Sparkles />
        {t.learn.engine.gemini}
      </Badge>
    );
  if (engine === "demo")
    return (
      <Badge tone="amber" className={className} data-testid="engine-demo">
        <FlaskConical />
        {t.learn.engine.demo}
      </Badge>
    );
  return (
    <Badge tone="neutral" className={className} data-testid="engine-outline">
      <BookOpen />
      {t.learn.engine.outline}
    </Badge>
  );
}

export function EvidenceBadges({ levels }: { levels: SkillEvidence[] }) {
  const { t } = useI18n();
  if (!levels.length) return <span className="text-xs text-subtle">{t.learn.evidence.none}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {levels.map((l) => (
        <Badge key={l} tone={l === "demonstrated" ? "green" : l === "practiced" ? "blue" : "neutral"}>
          {t.learn.evidence[l]}
        </Badge>
      ))}
    </span>
  );
}

/** Shown to anonymous visitors: learning progress needs a demo or an account. */
export function LearningGate() {
  const { t } = useI18n();
  return (
    <EmptyState
      icon={<GraduationCap />}
      title={t.learn.gateTitle}
      text={t.learn.gateText}
      action={
        <Button asChild>
          <Link href="/demo">{t.landing.ctaDemo}</Link>
        </Button>
      }
    />
  );
}

export type LessonLoad = { status: "loading" } | { status: "missing" } | { status: "ready"; lesson: Lesson; ref: PathLessonRef | null; path: LearningPath | null };

/**
 * Resolve lesson content in this order:
 * curated demo lesson → cached lesson → Gemini (if configured) → outline lesson.
 */
export function useLessonContent(lessonId: string): LessonLoad {
  const { locale } = useI18n();
  const { status } = useStore();
  const { ready, state, actions } = useLearning();
  const [aiFailed, setAiFailed] = useState<string | null>(null);
  const requested = useRef<string | null>(null);

  const found = findLessonRef(state, lessonId);
  const ref = found?.ref ?? null;
  const path = found?.path ?? null;
  const curated = curatedLesson(lessonId, locale);
  const cached = state.lessons[lessonCacheKey(lessonId, locale)] ?? null;
  const key = `${lessonId}:${locale}`;
  const next = path && ref ? nextInPath(path, ref.id) : null;
  const nextInfo = next ? { lessonId: next.id, title: next.title } : null;
  const wantsAi = ready && !curated && !cached && !!ref && status.gemini && aiFailed !== key;

  useEffect(() => {
    if (!wantsAi || !ref || requested.current === key) return;
    requested.current = key;
    const level = path?.skills.find((s) => s.skill === ref.skill)?.level ?? "none";
    fetch("/api/ai/lesson", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lessonId: ref.id, skill: ref.skill, topic: ref.topic, title: ref.title, level, targetTitle: path?.targetTitle ?? "", locale, next: nextInfo }),
    })
      .then((r) => (r.ok ? r.json() : { lesson: null }))
      .then((b: { lesson: Lesson | null }) => {
        if (b.lesson) actions.cacheLesson(b.lesson);
        else setAiFailed(key);
      })
      .catch(() => setAiFailed(key));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- request once per lesson+locale
  }, [wantsAi, key]);

  if (!ready) return { status: "loading" };
  if (curated) return { status: "ready", lesson: curated, ref, path };
  if (cached) return { status: "ready", lesson: cached, ref, path };
  if (!ref) return { status: "missing" };
  if (wantsAi) return { status: "loading" };
  return { status: "ready", lesson: outlineLesson(ref, locale, nextInfo), ref, path };
}
