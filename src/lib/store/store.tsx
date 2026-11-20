"use client";
/**
 * App-wide client store. Picks the repository (demo / Supabase / public),
 * exposes data + actions, and derives match results with the matching engine.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addApplication, patchApplication, type ApplicationPatch } from "../applications";
import { DEMO_INTERNSHIPS } from "../demo/internships";
import { activeRecommendations, isActiveListing, isPubliclyVisible } from "../filters";
import { canMatch, rankInternships } from "../matching/engine";
import type { InternshipInput } from "../schemas";
import { getBrowserSupabase } from "../supabase/browser";
import { isSupabaseConfigured } from "../supabase/config";
import type { ApplicationRecord, InternshipStatus, MatchResult, ResumeAnalysis, Roadmap, StudentProfile } from "../types";
import { DemoRepository, activeDemoStudent, endDemoSession, startDemoSession } from "./demo-repository";
import { SupabaseRepository } from "./supabase-repository";
import { EMPTY_SNAPSHOT, type CreateInternshipArgs, type CreateResult, type Mode, type Repository, type Snapshot } from "./types";

export interface IntegrationStatus {
  gemini: boolean;
  supabase: boolean;
  demo: boolean;
  model: string | null;
}

interface StoreValue {
  ready: boolean;
  mode: Mode;
  data: Snapshot;
  status: IntegrationStatus;
  isAdmin: boolean;
  /** Match results for every visible internship (empty without a profile). */
  matches: Record<string, MatchResult>;
  /** Ranked recommendations: active listings only (expired ones are never recommended). */
  recommendations: MatchResult[];
  semanticActive: boolean;
  actions: {
    refresh: () => Promise<void>;
    enterDemo: (studentId: string) => Promise<void>;
    exitDemo: () => Promise<void>;
    signOut: () => Promise<void>;
    saveProfile: (p: StudentProfile) => Promise<void>;
    toggleSaved: (id: string) => Promise<void>;
    /** Student confirms they applied externally (idempotent). */
    markApplied: (internshipId: string) => Promise<ApplicationRecord | null>;
    updateApplication: (internshipId: string, patch: ApplicationPatch) => Promise<void>;
    removeApplication: (internshipId: string) => Promise<void>;
    saveRoadmap: (r: Roadmap) => Promise<void>;
    toggleTask: (roadmapId: string, taskId: string) => Promise<void>;
    deleteRoadmap: (id: string) => Promise<void>;
    saveResume: (a: ResumeAnalysis, file: File | null) => Promise<void>;
    deleteResume: () => Promise<void>;
    setFeedback: (id: string, v: "up" | "down") => Promise<void>;
    createInternship: (args: CreateInternshipArgs) => Promise<CreateResult>;
    updateInternship: (id: string, patch: Partial<InternshipInput>) => Promise<void>;
    setInternshipStatus: (id: string, s: InternshipStatus) => Promise<void>;
    deleteInternship: (id: string) => Promise<void>;
    addCategory: (label: string) => Promise<void>;
    removeCategory: (id: string) => Promise<void>;
    deleteAllData: () => Promise<void>;
  };
}

const Ctx = createContext<StoreValue | null>(null);

/** Read-only repository for anonymous visitors without Supabase: demo listings. */
class PublicDemoRepository extends DemoRepository {
  constructor() {
    super("anonymous", "public");
  }
  async load(): Promise<Snapshot> {
    const s = await super.load();
    return { ...EMPTY_SNAPSHOT, internships: s.internships.length ? s.internships : DEMO_INTERNSHIPS };
  }
}

async function pickRepository(): Promise<Repository> {
  const demoStudent = activeDemoStudent();
  if (demoStudent) return new DemoRepository(demoStudent);
  const sb = isSupabaseConfigured() ? getBrowserSupabase() : null;
  if (sb) {
    const { data } = await sb.auth.getUser();
    if (data.user) {
      const { data: p } = await sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      return new SupabaseRepository(sb, { id: data.user.id, email: data.user.email ?? null, role: p?.role === "admin" ? "admin" : "student" });
    }
    return new SupabaseRepository(sb, null);
  }
  return new PublicDemoRepository();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const repoRef = useRef<Repository | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("public");
  const [data, setData] = useState<Snapshot>(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState<IntegrationStatus>({ gemini: false, supabase: isSupabaseConfigured(), demo: true, model: null });
  const [semantic, setSemantic] = useState<Record<string, number> | null>(null);

  const init = useCallback(async () => {
    const repo = await pickRepository();
    repoRef.current = repo;
    const snap = await repo.load();
    setMode(repo.mode);
    setData(snap);
    setReady(true);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client-side load
    init().catch(() => setReady(true));
    fetch("/api/status")
      .then((r) => r.json())
      .then((s: IntegrationStatus) => setStatus(s))
      .catch(() => {});
  }, [init]);

  const refresh = useCallback(async () => {
    if (!repoRef.current) return;
    setData(await repoRef.current.load());
  }, []);

  const run = useCallback(
    async <T,>(fn: (r: Repository) => Promise<T>, reload = true): Promise<T> => {
      const repo = repoRef.current;
      if (!repo) throw new Error("not_ready");
      const res = await fn(repo);
      if (reload) await refresh();
      return res;
    },
    [refresh],
  );

  /* ---------------- derived: matches ---------------- */
  const profile = data.profile;
  const visible = useMemo(() => data.internships.filter(isPubliclyVisible), [data.internships]);
  // listings still open for applications (deadline in Asia/Almaty)
  // The clock is read only when there is data: never during prerender (Cache Components).
  const active = useMemo(() => (visible.length ? visible.filter((i) => isActiveListing(i, new Date())) : []), [visible]);

  // optional semantic similarity via embeddings (only when Gemini is configured)
  const profileKey = profile ? `${profile.major}|${profile.careerInterests.join(",")}|${profile.technicalSkills.join(",")}` : "";
  useEffect(() => {
    if (!status.gemini || !canMatch(profile) || mode === "public") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when prerequisites change
      setSemantic(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/ai/semantic", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          profileText: `Major: ${profile.major}. Interests: ${profile.careerInterests.join(", ")}. Skills: ${profile.technicalSkills.join(", ")}.`,
          internships: active.slice(0, 80).map((i) => ({ id: i.id, text: `${i.position}. ${i.description} Skills: ${i.requiredSkills.join(", ")}` })),
        }),
      })
        .then((r) => r.json())
        .then((b) => setSemantic(b.scores ?? null))
        .catch(() => {});
    }, 600);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.gemini, profileKey, active.length, mode]);

  const matchList = useMemo(() => (canMatch(profile) ? rankInternships(profile, visible, { semantic: semantic ?? undefined }) : []), [profile, visible, semantic]);
  const matches = useMemo(() => Object.fromEntries(matchList.map((m) => [m.internshipId, m])), [matchList]);
  const recommendations = useMemo(() => (matchList.length ? activeRecommendations(matchList, visible, new Date()) : []), [matchList, visible]);

  /* ---------------- actions ---------------- */
  const actions = useMemo<StoreValue["actions"]>(
    () => ({
      refresh,
      enterDemo: async (studentId) => {
        startDemoSession(studentId);
        await init();
      },
      exitDemo: async () => {
        endDemoSession();
        await init();
      },
      signOut: async () => {
        await getBrowserSupabase()?.auth.signOut();
        await init();
      },
      saveProfile: (p) => run((r) => r.saveProfile(p)).then(() => undefined),
      toggleSaved: async (id) => {
        const isSaved = data.saved.includes(id);
        setData((d) => ({ ...d, saved: isSaved ? d.saved.filter((x) => x !== id) : [id, ...d.saved] }));
        await run((r) => r.setSaved(id, !isSaved), false);
      },
      markApplied: async (id) => {
        const internship = data.internships.find((i) => i.id === id);
        if (!internship) return null;
        if (data.applications[id]) return data.applications[id]; // no duplicates
        // optimistic: dashboard and lists update immediately
        setData((d) => ({ ...d, applications: addApplication(d.applications, internship, `pending-${id}`).apps }));
        try {
          const record = await run((r) => r.markApplied(internship), false);
          setData((d) => ({ ...d, applications: { ...d.applications, [id]: record } }));
          return record;
        } catch (e) {
          setData((d) => {
            const applications = { ...d.applications };
            delete applications[id];
            return { ...d, applications };
          });
          throw e;
        }
      },
      updateApplication: async (id, patch) => {
        setData((d) => (d.applications[id] ? { ...d, applications: { ...d.applications, [id]: patchApplication(d.applications[id], patch) } } : d));
        await run((r) => r.updateApplication(id, patch), false);
      },
      removeApplication: async (id) => {
        setData((d) => {
          const applications = { ...d.applications };
          delete applications[id];
          return { ...d, applications };
        });
        await run((r) => r.removeApplication(id), false);
      },
      saveRoadmap: (rm) => run((r) => r.saveRoadmap(rm)),
      toggleTask: async (roadmapId, taskId) => {
        let next = false;
        setData((d) => ({
          ...d,
          roadmaps: d.roadmaps.map((rm) =>
            rm.id !== roadmapId
              ? rm
              : { ...rm, weeks: rm.weeks.map((w) => ({ ...w, checklist: w.checklist.map((t) => (t.id === taskId ? ((next = !t.done), { ...t, done: !t.done }) : t)) })) },
          ),
        }));
        await run((r) => r.setRoadmapTask(roadmapId, taskId, next), false);
      },
      deleteRoadmap: (id) => run((r) => r.deleteRoadmap(id)),
      saveResume: (a, f) => run((r) => r.saveResume(a, f)),
      deleteResume: () => run((r) => r.deleteResume()),
      setFeedback: async (id, v) => {
        setData((d) => ({ ...d, feedback: { ...d.feedback, [id]: v } }));
        await run((r) => r.setFeedback(id, v), false);
      },
      createInternship: (args) => run((r) => r.createInternship(args)),
      updateInternship: (id, p) => run((r) => r.updateInternship(id, p)),
      setInternshipStatus: (id, s) => run((r) => r.setInternshipStatus(id, s)),
      deleteInternship: (id) => run((r) => r.deleteInternship(id)),
      addCategory: (l) => run((r) => r.addCategory(l)),
      removeCategory: (id) => run((r) => r.removeCategory(id)),
      deleteAllData: () => run((r) => r.deleteAllData()),
    }),
    [refresh, init, run, data.saved, data.internships, data.applications],
  );

  const value: StoreValue = {
    ready,
    mode,
    data,
    status,
    isAdmin: data.user?.role === "admin",
    matches,
    recommendations,
    semanticActive: !!semantic,
    actions,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
