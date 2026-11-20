import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { extractHeuristic } from "@/lib/extraction/heuristic";
import { internshipInputSchema } from "@/lib/schemas";

const state = vi.hoisted(() => ({
  admin: true,
  fail: false,
  rows: [] as { id: string; raw_text: string; source_url: string; content_hash: string }[],
  eq: vi.fn(),
  insert: vi.fn(),
}));
vi.mock("@/lib/api/guard", () => ({
  accessInput: async () => ({
    user: { id: "admin", role: state.admin ? "admin" : "student" },
    demoCookie: false,
    demoEnabled: true,
    supabase: {
      from: () => {
        let recent = false;
        return {
          select() { return this; },
          eq(field: string, value: unknown) { state.eq(field, value); return this; },
          order() { recent = true; return this; },
          limit() { return this; },
          insert: state.insert,
          then(resolve: (value: unknown) => unknown) {
            return Promise.resolve({ data: recent ? state.rows : [], error: state.fail ? { message: "unavailable" } : null }).then(resolve);
          },
        };
      },
    },
  }),
  deny: (d: { status: number; reason: string }) => Response.json({ error: d.reason }, { status: d.status }),
  badRequest: (details: unknown) => Response.json({ error: "invalid_input", details }, { status: 400 }),
}));
import { POST } from "@/app/api/admin/internships/route";

const original = "Компания Alpha приглашает студентов на стажировку Python Developer. Требования: Python SQL Git Docker. Город Астана. Формат офис. Оплата обсуждается. Подать заявку можно на сайте компании. Мы предлагаем работу над реальными проектами в команде опытных разработчиков.";
function request() {
  return new Request("http://localhost/api/admin/internships", {
    method: "POST",
    body: JSON.stringify({
      internship: { ...internshipInputSchema.parse(DEMO_INTERNSHIPS[0]), sourceUrl: "https://t.me/new/7" },
      status: "active",
      import: { rawText: original + " Подробности позже.", engine: "heuristic", extracted: extractHeuristic(original) },
    }),
  });
}

describe("shared import duplicate checks", () => {
  beforeEach(() => { state.admin = true; state.fail = false; state.rows = []; vi.clearAllMocks(); });
  it("rejects a similar post even with a different URL and hash", async () => {
    state.rows = [{ id: "existing", raw_text: original, source_url: "https://t.me/old/1", content_hash: "different" }];
    const response = await POST(request());
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: "duplicate", duplicate: { id: "existing", reason: "similar_content" } });
    expect(state.insert).not.toHaveBeenCalled();
    expect(state.eq).toHaveBeenCalledWith("source_url_normalized", "t.me/new/7");
  });
  it("does not publish if duplicate lookup fails", async () => {
    state.fail = true;
    expect((await POST(request())).status).toBe(500);
    expect(state.insert).not.toHaveBeenCalled();
  });
  it("never allows a student to publish a shared listing", async () => {
    state.admin = false;
    expect((await POST(request())).status).toBe(403);
    expect(state.eq).not.toHaveBeenCalled();
    expect(state.insert).not.toHaveBeenCalled();
  });
});
