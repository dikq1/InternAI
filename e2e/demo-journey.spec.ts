import { expect, test, type Page } from "@playwright/test";

async function enterDemo(page: Page, studentId = "demo-aidana") {
  await page.goto("/demo");
  await page.getByTestId(`demo-student-${studentId}`).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByTestId("welcome")).toBeVisible();
}

test("1. homepage opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("hero-title")).toHaveText("Найди стажировку, которая подходит именно тебе");
  await expect(page.getByTestId("cta-demo")).toBeVisible();
  // live product preview is computed by the real engine
  await expect(page.getByTestId("hero-preview").getByTestId("match-score").first()).toBeVisible();
});

test("language switcher changes the interface language", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("lang-switcher").click();
  await page.getByTestId("lang-en").click();
  await expect(page.getByTestId("hero-title")).toHaveText("Find the internship that fits you");
  await page.getByTestId("lang-switcher").click();
  await page.getByTestId("lang-kk").click();
  await expect(page.getByTestId("hero-title")).toHaveText("Өзіңе дәл келетін тағылымдаманы тап");
});

test("2. demo mode starts and is clearly labelled", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("cta-demo").click();
  await page.getByTestId("demo-student-demo-aidana").click();
  await expect(page.getByTestId("welcome")).toContainText("Айдана");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
});

test("3. student profile can be edited and persists", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/profile");
  const input = page.getByTestId("tech-skill-input");
  await input.fill("Docker");
  await input.press("Enter");
  await page.getByTestId("save-profile").click();
  await expect(page.getByText("Профиль сохранён")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("profile-form").getByText("Docker", { exact: true })).toBeVisible();
});

test("4. internships appear (with synthetic labels)", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/internships");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 24");
  await expect(page.getByTestId("internship-card")).toHaveCount(9);
  await expect(page.getByTestId("status-demo").first()).toHaveText("Демо-вакансия");
});

test("5. search and filters work", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/internships");
  await page.getByTestId("search-input").fill("postgres");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 2");
  await page.getByTestId("search-input").fill("");
  await page.getByTestId("filter-city").selectOption("Алматы");
  const count = await page.getByTestId("internship-card").count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) await expect(page.getByTestId("internship-card").nth(i)).toContainText(/Алматы/);
  await page.getByTestId("filter-paid").selectOption("unpaid");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 0");
});

test("6. recommendations are calculated with explanations and missing skills", async ({ page }) => {
  await enterDemo(page);
  await expect(page.getByTestId("top-matches").getByTestId("match-score")).toHaveCount(3);
  await page.goto("/internships/demo-01");
  await expect(page.getByTestId("detail-title")).toHaveText("Python Developer Intern");
  await expect(page.getByTestId("match-score").first()).toHaveText("87%");
  await expect(page.getByTestId("missing-skills")).toContainText("Docker");
  await expect(page.getByTestId("matched-skills")).toContainText("Python");
  await expect(page.getByTestId("explanation")).toContainText("Совместимость: 87%");
  await expect(page.getByTestId("eligibility")).toContainText("соответствуете");
});

test("7. skill-gap page works", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/skill-gap?internship=demo-01");
  await expect(page.getByTestId("coverage")).toHaveText("3 из 4 обязательных навыков");
  await expect(page.getByTestId("gap-recommendation")).toContainText("Docker");
  await expect(page.getByTestId("priorities")).toContainText("Docker");
});

test("8. roadmap is generated and tasks can be completed", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/roadmap?internship=demo-01");
  await page.getByTestId("generate-roadmap").click();
  const roadmap = page.getByTestId("roadmap");
  await expect(roadmap).toBeVisible();
  await expect(roadmap.getByText("Неделя 4")).toBeVisible();
  await expect(roadmap).toContainText("Docker");
  const before = await page.getByTestId("roadmap-progress").textContent();
  await page.getByTestId("roadmap-task").first().click();
  await expect(page.getByTestId("roadmap-progress")).not.toHaveText(before ?? "");
  await expect(page.getByTestId("roadmap-progress")).toContainText("1/");
});

test("9. internship can be saved and application status tracked", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/internships/demo-01");
  await page.getByTestId("save-demo-01").first().click();
  await expect(page.getByTestId("save-demo-01").first()).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("mark-applied-demo-01").click();
  await page.getByTestId("app-status-demo-01").selectOption("interview");
  await page.goto("/dashboard");
  await expect(page.getByTestId("saved-list")).toContainText("Python Developer Intern");
  await expect(page.getByTestId("dashboard-applications").getByTestId("app-status-demo-01")).toHaveValue("interview");
});

test("10. admin import: paste → extract → review → publish → searchable → ranked; duplicates blocked", async ({ page }) => {
  await page.goto("/demo");
  await page.getByTestId("demo-admin").click();
  await expect(page).toHaveURL(/\/admin\/internships\/import/);

  await page.getByTestId("insert-sample").click();
  await page.getByTestId("source-url").fill("https://t.me/demo_university_channel/101");
  await page.getByTestId("extract").click();

  await expect(page.getByTestId("extract-engine")).toContainText("детерминированным");
  await expect(page.getByTestId("ed-company")).toHaveValue("DemoTech");
  await expect(page.getByTestId("ed-position")).toHaveValue("Python Developer");
  await expect(page.getByTestId("ed-city")).toHaveValue("Астана");
  await expect(page.getByTestId("ed-apply")).toHaveValue("https://example.com");
  await expect(page.getByTestId("uncertain-paid_status")).toBeVisible();

  // admin corrects a field before publishing
  await page.getByTestId("ed-position").fill("Python Developer Intern (Telegram)");
  await page.getByTestId("publish").click();
  await expect(page.getByTestId("detail-title")).toHaveText("Python Developer Intern (Telegram)");
  await expect(page.getByTestId("status-active")).toBeVisible();

  // searchable
  await page.goto("/internships");
  await page.getByTestId("search-input").fill("Telegram");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 1");
  // ranked for the active student (match score shown)
  await expect(page.getByTestId("internship-card").getByTestId("match-score")).toBeVisible();

  // recommendations updated: total visible listings grew
  await page.getByTestId("search-input").fill("");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 25");

  // duplicate import is detected
  await page.goto("/admin/internships/import");
  await page.getByTestId("insert-sample").click();
  await page.getByTestId("source-url").fill("https://t.me/s/demo_university_channel/101");
  await page.getByTestId("extract").click();
  await page.getByTestId("publish").click();
  await expect(page.getByTestId("duplicate-warning")).toBeVisible();
});

test("protected pages redirect to demo when not signed in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/demo$/);
});

test("extraction API rejects unauthenticated callers", async ({ request }) => {
  const res = await request.post("/api/ai/extract", { data: { text: "Компания X приглашает на стажировку Python Developer" } });
  expect(res.status()).toBe(401);
  const admin = await request.get("/api/admin/internships");
  expect(admin.status()).toBe(401);
});
