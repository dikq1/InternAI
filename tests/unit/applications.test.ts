import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addApplication, applicationDetails, migrateApplications, patchApplication, sortApplications } from "@/lib/applications";
import { compareByDeadline, daysUntilDeadline, deadlineUrgency, isDeadlinePassed, todayInKz } from "@/lib/deadlines";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { DEFAULT_FILTERS, activeRecommendations, effectiveStatus, filterInternships, isActiveListing } from "@/lib/filters";
import { rankInternships } from "@/lib/matching/engine";
import { DemoRepository } from "@/lib/store/demo-repository";
import type { Internship } from "@/lib/types";

const base = DEMO_INTERNSHIPS.find((i) => i.id === "demo-01")!;
const listing = (id: string, deadline: string | null, extra: Partial<Internship> = {}): Internship => ({ ...base, id, deadline, ...extra });

describe("deadlines in Asia/Almaty", () => {
  it("uses the Almaty calendar date, not the server's", () => {
    // 20:00 UTC = 01:00 next day in Almaty (UTC+5)
    expect(todayInKz(new Date("2026-11-20T20:00:00Z"))).toBe("2026-11-21");
    expect(todayInKz(new Date("2026-11-20T18:30:00Z"))).toBe("2026-11-20");
  });

  it("keeps the whole deadline day open and expires the next Almaty day", () => {
    expect(isDeadlinePassed("2026-11-20", new Date("2026-11-20T18:59:00Z"))).toBe(false); // 23:59 in Almaty
    expect(isDeadlinePassed("2026-11-20", new Date("2026-11-20T19:00:00Z"))).toBe(true); // 00:00 next day
    expect(daysUntilDeadline("2026-11-20", new Date("2026-11-20T05:00:00Z"))).toBe(0);
  });

  it("never treats a missing deadline as expired", () => {
    expect(isDeadlinePassed(null)).toBe(false);
    expect(daysUntilDeadline(undefined)).toBeNull();
    expect(effectiveStatus(listing("x", null), new Date("2030-01-01"))).not.toBe("expired");
    expect(isActiveListing(listing("x", null), new Date("2030-01-01"))).toBe(true);
  });

  it("classifies urgency: 0–2 high, 3–7 medium, 8+ low", () => {
    const now = new Date("2026-11-20T06:00:00Z");
    expect(deadlineUrgency("2026-11-20", now)).toBe("high");
    expect(deadlineUrgency("2026-11-22", now)).toBe("high");
    expect(deadlineUrgency("2026-11-23", now)).toBe("medium");
    expect(deadlineUrgency("2026-11-27", now)).toBe("medium");
    expect(deadlineUrgency("2026-11-28", now)).toBe("low");
    expect(deadlineUrgency("2026-11-19", now)).toBe("passed");
    expect(deadlineUrgency(null, now)).toBe("unknown");
  });

  it("orders the nearest deadline first and unknown deadlines last", () => {
    const now = new Date("2026-11-20T06:00:00Z");
    const list = [listing("c", "2026-12-05"), listing("none", null), listing("a", "2026-11-23"), listing("b", "2026-11-27")];
    expect(list.sort((x, y) => compareByDeadline(x, y, now)).map((i) => i.id)).toEqual(["a", "b", "c", "none"]);
  });
});

describe("expired listings", () => {
  const NOW = new Date("2026-11-18T12:00:00Z");

  it("are hidden from search results and sorted lists", () => {
    const list = [listing("past", "2026-11-17"), listing("today", "2026-11-18"), listing("soon", "2026-11-25"), listing("open", null)];
    for (const sort of ["deadline", "match", "newest"] as const) {
      const ids = filterInternships(list, { ...DEFAULT_FILTERS, sort }, {}, NOW).map((i) => i.id);
      expect(ids).not.toContain("past");
      expect(ids).toEqual(expect.arrayContaining(["today", "soon", "open"]));
    }
    expect(filterInternships(list, { ...DEFAULT_FILTERS, sort: "deadline" }, {}, NOW).map((i) => i.id)).toEqual(["today", "soon", "open"]);
  });

  it("are excluded from recommendations even when they match well", () => {
    const expired = DEMO_INTERNSHIPS.filter((i) => !isActiveListing(i, NOW)).map((i) => i.id);
    expect(expired.length).toBeGreaterThan(0);
    const ranked = rankInternships(DEMO_STUDENTS[0], DEMO_INTERNSHIPS, { now: NOW });
    expect(ranked.some((m) => expired.includes(m.internshipId))).toBe(true); // the engine scores them…
    const recs = activeRecommendations(ranked, DEMO_INTERNSHIPS, NOW);
    expect(recs.some((m) => expired.includes(m.internshipId))).toBe(false); // …but they are not recommended
    expect(recs.length).toBe(ranked.length - expired.length);
  });

  it("admin-marked expired listings stay expired regardless of deadline", () => {
    expect(isActiveListing(listing("x", "2099-01-01", { status: "expired" }), NOW)).toBe(false);
  });
});

describe("application records", () => {
  const now = new Date("2026-11-20T10:00:00Z");

  it("creates a record with status 'applied', date and snapshot — and never a duplicate", () => {
    const first = addApplication({}, base, "app-1", now);
    expect(first.created).toBe(true);
    expect(first.record).toMatchObject({ internshipId: "demo-01", status: "applied", appliedAt: now.toISOString(), notes: "", snapshot: { companyName: base.companyName, position: base.position } });
    const later = new Date("2026-11-25T10:00:00Z");
    const second = addApplication(first.apps, base, "app-2", later);
    expect(second.created).toBe(false);
    expect(second.apps).toBe(first.apps);
    expect(second.record.appliedAt).toBe(now.toISOString());
  });

  it("updates status and notes", () => {
    const r = addApplication({}, base, "a", now).record;
    const r2 = patchApplication(r, { status: "interview", notes: "  созвон в пятницу" }, new Date("2026-11-21T00:00:00Z"));
    expect(r2).toMatchObject({ status: "interview", notes: "  созвон в пятницу", appliedAt: r.appliedAt, updatedAt: "2026-11-21T00:00:00.000Z" });
    expect(patchApplication(r2, { status: "bogus" as never }).status).toBe("interview");
    expect(patchApplication(r2, { notes: "x".repeat(3000) }).notes).toHaveLength(2000);
  });

  it("upgrades legacy demo records; 'interested' becomes a bookmark instead of being lost", () => {
    const m = migrateApplications(
      {
        "demo-01": { internshipId: "demo-01", status: "applied", updatedAt: "2026-11-01T00:00:00Z" },
        "demo-02": { internshipId: "demo-02", status: "interested", updatedAt: "2026-11-02T00:00:00Z" },
      },
      ["demo-05"],
    );
    expect(m.changed).toBe(true);
    expect(Object.keys(m.apps)).toEqual(["demo-01"]);
    expect(m.apps["demo-01"]).toMatchObject({ status: "applied", appliedAt: "2026-11-01T00:00:00Z", notes: "" });
    expect(m.saved).toEqual(["demo-05", "demo-02"]);
  });

  it("keeps cards readable from the snapshot when the listing is gone", () => {
    const r = addApplication({}, base, "a", now).record;
    expect(applicationDetails(r, undefined)).toMatchObject({ companyName: base.companyName, position: base.position, available: false });
    expect(applicationDetails(r, base).available).toBe(true);
  });

  it("sorts newest application first", () => {
    let apps = addApplication({}, listing("x", null), "1", new Date("2026-11-01")).apps;
    apps = addApplication(apps, listing("y", null), "2", new Date("2026-11-10")).apps;
    expect(sortApplications(apps).map((a) => a.internshipId)).toEqual(["y", "x"]);
  });
});

describe("demo repository (localStorage)", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: Storage }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    };
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it("persists applications, prevents duplicates and keeps expired ones", async () => {
    const repo = new DemoRepository("demo-aidana");
    const expired = DEMO_INTERNSHIPS.find((i) => i.deadline && isDeadlinePassed(i.deadline))!;
    const a = await repo.markApplied(base);
    const b = await repo.markApplied(base);
    expect(b.id).toBe(a.id);
    await repo.markApplied(expired);
    await repo.updateApplication(base.id, { status: "reviewing", notes: "HR ответит через неделю" });

    const reloaded = await new DemoRepository("demo-aidana").load(); // like a page refresh
    expect(Object.keys(reloaded.applications).sort()).toEqual([base.id, expired.id].sort());
    expect(reloaded.applications[base.id]).toMatchObject({ status: "reviewing", notes: "HR ответит через неделю" });
    expect(reloaded.applications[expired.id].status).toBe("applied");
  });

  it("never exposes one student's applications to another", async () => {
    await new DemoRepository("demo-aidana").markApplied(base);
    const other = await new DemoRepository("demo-arman").load();
    expect(other.applications).toEqual({});
    await new DemoRepository("demo-arman").removeApplication(base.id);
    expect((await new DemoRepository("demo-aidana").load()).applications[base.id]).toBeDefined();
  });

  it("removes a record on request", async () => {
    const repo = new DemoRepository("demo-aidana");
    await repo.markApplied(base);
    await repo.removeApplication(base.id);
    expect((await repo.load()).applications).toEqual({});
  });
});
