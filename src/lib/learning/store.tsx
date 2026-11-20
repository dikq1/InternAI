"use client";
/**
 * Learning progress store. Persists LearningState per student:
 *  - demo mode: localStorage (never leaves the browser),
 *  - Supabase mode: one row in public.learning_state (RLS: own row only),
 *  - public visitors: disabled (pages ask to sign in or try the demo).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getBrowserSupabase } from "../supabase/browser";
import { useStore } from "../store/store";
import { lessonCacheKey } from "./content";
import { EMPTY_LEARNING, type ChatMessage, type InterviewSession, type LearningPath, type LearningState, type Lesson, type QuizAttempt } from "./types";

const MAX_CHAT = 40;
const MAX_ATTEMPTS = 200;
const MAX_INTERVIEWS = 20;
const MAX_CACHED_LESSONS = 40;

interface Adapter {
  load(): Promise<LearningState>;
  save(s: LearningState): Promise<void>;
}

function sanitize(raw: unknown): LearningState {
  const s = raw as Partial<LearningState> | null;
  if (!s || s.v !== 1) return { ...EMPTY_LEARNING };
  return {
    v: 1,
    paths: Array.isArray(s.paths) ? s.paths : [],
    lessons: s.lessons && typeof s.lessons === "object" ? s.lessons : {},
    progress: s.progress && typeof s.progress === "object" ? s.progress : {},
    chats: s.chats && typeof s.chats === "object" ? s.chats : {},
    quizAttempts: Array.isArray(s.quizAttempts) ? s.quizAttempts : [],
    interviews: Array.isArray(s.interviews) ? s.interviews : [],
  };
}

class LocalAdapter implements Adapter {
  constructor(private key: string) {}
  async load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(this.key) ?? "null"));
    } catch {
      return { ...EMPTY_LEARNING };
    }
  }
  async save(s: LearningState) {
    try {
      localStorage.setItem(this.key, JSON.stringify(s));
    } catch {
      /* quota exceeded: progress stays in memory for this session */
    }
  }
}

class SupabaseAdapter implements Adapter {
  constructor(private uid: string) {}
  async load() {
    const sb = getBrowserSupabase();
    if (!sb) return { ...EMPTY_LEARNING };
    const { data } = await sb.from("learning_state").select("data").eq("profile_id", this.uid).maybeSingle();
    return sanitize(data?.data ?? null);
  }
  async save(s: LearningState) {
    await getBrowserSupabase()?.from("learning_state").upsert({ profile_id: this.uid, data: s });
  }
}

export const learningStorageKey = (userId: string) => `internai:learning:v1:${userId}`;

interface LearningCtx {
  ready: boolean;
  /** False for anonymous visitors. */
  enabled: boolean;
  state: LearningState;
  actions: {
    savePath: (p: LearningPath) => void;
    archivePath: (id: string) => void;
    cacheLesson: (l: Lesson) => void;
    startLesson: (lessonId: string, skill: string) => void;
    submitExercise: (lessonId: string, skill: string) => void;
    /** Complete a lesson that has no quiz (outline lessons). */
    completeLesson: (lessonId: string, skill: string) => void;
    appendChat: (lessonId: string, messages: ChatMessage[]) => void;
    addQuizAttempt: (a: QuizAttempt, hasExercise: boolean) => void;
    saveInterview: (s: InterviewSession) => void;
    reset: () => void;
  };
}

const Ctx = createContext<LearningCtx | null>(null);

/** Lesson is completed once its exercise is submitted (if any) and its quiz attempted. */
function completeIfDone(s: LearningState, lessonId: string, hasExercise: boolean, attempted: boolean): LearningState {
  const p = s.progress[lessonId];
  if (!p || p.completedAt) return s;
  if ((hasExercise && !p.exerciseSubmitted) || !attempted) return s;
  return { ...s, progress: { ...s.progress, [lessonId]: { ...p, completedAt: new Date().toISOString() } } };
}

export function LearningProvider({ children }: { children: ReactNode }) {
  const { ready: storeReady, mode, data } = useStore();
  const userId = data.user?.id ?? null;
  const [state, setState] = useState<LearningState>(EMPTY_LEARNING);
  const [ready, setReady] = useState(false);
  const adapterRef = useRef<Adapter | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enabled = mode !== "public" && !!userId;

  useEffect(() => {
    if (!storeReady) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload when the session changes
    setReady(false);
    const adapter: Adapter | null = !enabled ? null : mode === "supabase" ? new SupabaseAdapter(userId!) : new LocalAdapter(learningStorageKey(userId!));
    adapterRef.current = adapter;
    (adapter ? adapter.load() : Promise.resolve({ ...EMPTY_LEARNING }))
      .catch(() => ({ ...EMPTY_LEARNING }))
      .then((s) => {
        if (cancelled) return;
        setState(s);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [storeReady, enabled, mode, userId]);

  // localStorage writes are cheap and synchronous: save immediately so a
  // navigation or reload right after an action never loses progress.
  // Network saves are debounced and flushed when the page is hidden/closed.
  const pending = useRef<LearningState | null>(null);
  const flush = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const s = pending.current;
    pending.current = null;
    if (s) void adapterRef.current?.save(s).catch(() => {});
  }, []);

  const persist = useCallback(
    (s: LearningState) => {
      const adapter = adapterRef.current;
      if (!adapter) return;
      if (adapter instanceof LocalAdapter) {
        void adapter.save(s);
        return;
      }
      pending.current = s;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, 400);
    },
    [flush],
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [flush]);

  const update = useCallback(
    (fn: (s: LearningState) => LearningState) =>
      setState((prev) => {
        const next = fn(prev);
        if (next !== prev) persist(next);
        return next;
      }),
    [persist],
  );

  const actions = useMemo<LearningCtx["actions"]>(
    () => ({
      savePath: (p) => update((s) => ({ ...s, paths: [p, ...s.paths.filter((x) => x.id !== p.id)].slice(0, 10) })),
      archivePath: (id) => update((s) => ({ ...s, paths: s.paths.map((p) => (p.id === id ? { ...p, status: "archived" } : p)) })),
      cacheLesson: (l) =>
        update((s) => {
          const entries = Object.entries({ ...s.lessons, [lessonCacheKey(l.id, l.locale)]: l });
          return { ...s, lessons: Object.fromEntries(entries.slice(-MAX_CACHED_LESSONS)) };
        }),
      startLesson: (lessonId, skill) =>
        update((s) => (s.progress[lessonId] ? s : { ...s, progress: { ...s.progress, [lessonId]: { lessonId, skill, startedAt: new Date().toISOString(), exerciseSubmitted: false, completedAt: null } } })),
      submitExercise: (lessonId, skill) =>
        update((s) => {
          const p = s.progress[lessonId] ?? { lessonId, skill, startedAt: new Date().toISOString(), exerciseSubmitted: false, completedAt: null };
          const next = { ...s, progress: { ...s.progress, [lessonId]: { ...p, exerciseSubmitted: true } } };
          return completeIfDone(next, lessonId, true, s.quizAttempts.some((a) => a.lessonId === lessonId));
        }),
      completeLesson: (lessonId, skill) =>
        update((s) => {
          const p = s.progress[lessonId] ?? { lessonId, skill, startedAt: new Date().toISOString(), exerciseSubmitted: false, completedAt: null };
          return { ...s, progress: { ...s.progress, [lessonId]: { ...p, completedAt: p.completedAt ?? new Date().toISOString() } } };
        }),
      appendChat: (lessonId, messages) => update((s) => ({ ...s, chats: { ...s.chats, [lessonId]: [...(s.chats[lessonId] ?? []), ...messages].slice(-MAX_CHAT) } })),
      addQuizAttempt: (a, hasExercise) =>
        update((s) => {
          const p = s.progress[a.lessonId] ?? { lessonId: a.lessonId, skill: a.skill, startedAt: a.createdAt, exerciseSubmitted: false, completedAt: null };
          const next = { ...s, quizAttempts: [...s.quizAttempts, a].slice(-MAX_ATTEMPTS), progress: { ...s.progress, [a.lessonId]: p } };
          return completeIfDone(next, a.lessonId, hasExercise, true);
        }),
      saveInterview: (iv) => update((s) => ({ ...s, interviews: [iv, ...s.interviews.filter((x) => x.id !== iv.id)].slice(0, MAX_INTERVIEWS) })),
      reset: () => update(() => ({ ...EMPTY_LEARNING })),
    }),
    [update],
  );

  const value = useMemo(() => ({ ready: ready && storeReady, enabled, state, actions }), [ready, storeReady, enabled, state, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLearning(): LearningCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLearning must be used inside LearningProvider");
  return v;
}
