import { beforeEach, describe, expect, it, vi } from "vitest";
import { readBoundedBody, readJsonInput, BodyTooLarge } from "@/lib/api/body";

const access = vi.hoisted(() => ({
  input: { user: null as { id: string; role: "student" | "admin" } | null, demoCookie: true, demoEnabled: true },
}));
vi.mock("@/lib/api/guard", () => ({
  accessInput: async () => access.input,
  limited: () => null,
  aiDeps: () => ({ enabled: false, sanitize: (s: string) => s }),
  deny: (d: { status: number; reason: string }) => Response.json({ error: d.reason }, { status: d.status }),
  badRequest: (details: unknown) => Response.json({ error: "invalid_input", details }, { status: 400 }),
}));

import { POST as extract } from "@/app/api/ai/extract/route";
import { POST as resume } from "@/app/api/resume/analyze/route";

function formRequest(form: FormData) {
  return new Request("http://localhost/api/resume/analyze", { method: "POST", body: form });
}

/** Minimal text PDF fixture; exercises the actual unpdf parser, not a mock. */
function resumePdf(): File {
  const content = "BT /F1 12 Tf 50 750 Td (Skills: Python, SQL, Git. Built a Python analytics project using SQL.) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([pdf], "resume.pdf", { type: "application/pdf" });
}

describe("bounded input", () => {
  it("measures bytes rather than string length", async () => {
    const req = new Request("http://localhost", { method: "POST", body: "қазақ" });
    await expect(readBoundedBody(req, 5)).rejects.toBeInstanceOf(BodyTooLarge);
  });
  it("rejects a declared oversized body", async () => {
    const req = new Request("http://localhost", { method: "POST", body: "x", headers: { "content-length": "1000" } });
    expect((await readJsonInput(req, 10)).tooLarge).toBe(true);
  });
  it("rejects streamed bytes even with a false Content-Length", async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream({ start(c) { c.enqueue(new Uint8Array(11)); }, cancel });
    const req = new Request("http://localhost", { method: "POST", body: stream, headers: { "content-length": "1" }, duplex: "half" } as RequestInit);
    expect((await readJsonInput(req, 10)).tooLarge).toBe(true);
    expect(cancel).toHaveBeenCalled();
  });
  it("handles invalid JSON without throwing", async () => {
    expect(await readJsonInput(new Request("http://localhost", { method: "POST", body: "{" }))).toEqual({ data: null, tooLarge: false });
  });
});

describe("AI route boundaries", () => {
  beforeEach(() => { access.input = { user: null, demoCookie: true, demoEnabled: true }; });
  it("denies student access to extraction", async () => {
    access.input.user = { id: "student", role: "student" };
    expect((await extract(new Request("http://localhost", { method: "POST", body: "{}" }))).status).toBe(403);
  });
  it("returns 413 for oversized extraction input", async () => {
    expect((await extract(new Request("http://localhost", { method: "POST", body: "x".repeat(100_000) }))).status).toBe(413);
  });
  it("validates requests and returns a schema-checked fallback with source preserved", async () => {
    const response = await extract(new Request("http://localhost", { method: "POST", body: JSON.stringify({ text: "Компания: Alpha\nПозиция: Python Intern\nТребования: Python", sourceUrl: "https://t.me/university/42" }) }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ engine: "heuristic", extracted: { source_url: "https://t.me/university/42", salary: null, deadline: null } });
    expect((await extract(new Request("http://localhost", { method: "POST", body: "{" }))).status).toBe(400);
  });
  it("requires consent before resume analysis", async () => {
    const form = new FormData();
    form.set("text", "Python ".repeat(20));
    expect((await resume(formRequest(form))).status).toBe(400);
  });
  it("checks PDF signature rather than filename or supplied MIME type", async () => {
    const form = new FormData();
    form.set("consent", "true");
    form.set("file", new File(["not a PDF"], "resume.pdf", { type: "application/pdf" }));
    expect((await resume(formRequest(form))).status).toBe(415);
  });
  it("rejects an oversized multipart body before parsing", async () => {
    const req = new Request("http://localhost", { method: "POST", body: "x", headers: { "content-length": "6000000" } });
    expect((await resume(req)).status).toBe(413);
  });
  it("analyzes text without Gemini when consent is given", async () => {
    const form = new FormData();
    form.set("consent", "true");
    form.set("text", "Skills\nPython, SQL, Git\nProjects\nBuilt an analytics dashboard with Python and SQL.");
    const response = await resume(formRequest(form));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ analysis: { engine: "deterministic", detectedSkills: ["Python", "SQL", "Git"] } });
  });
  it("extracts text from an actual PDF and cleans up its document", async () => {
    const form = new FormData();
    form.set("consent", "true");
    form.set("file", resumePdf());
    const response = await resume(formRequest(form));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ analysis: { fileName: "resume.pdf", detectedSkills: ["Python", "SQL", "Git"] } });
  });
  it("handles a corrupt PDF with the correct signature", async () => {
    const form = new FormData();
    form.set("consent", "true");
    form.set("file", new File(["%PDF-1.4\ncorrupt"], "resume.pdf"));
    expect((await resume(formRequest(form))).status).toBe(422);
  });
});
