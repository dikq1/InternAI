import { expect, test, type Page } from "@playwright/test";

/**
 * Application tracker, expired listings and deadline sorting.
 * The browser clock is pinned (Asia/Almaty dates) so results do not depend
 * on the day the suite runs.
 */
const KZ = (iso: string) => new Date(`${iso}+05:00`);

async function enterDemo(page: Page, student = "demo-aidana") {
  await page.goto("/demo");
  await page.getByTestId(`demo-student-${student}`).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByTestId("welcome")).toBeVisible();
}

test("expired listings are hidden and the 'show expired' control is gone", async ({ page }) => {
  await page.clock.setFixedTime(KZ("2026-11-18T10:00:00"));
  await enterDemo(page);
  await page.goto("/internships");
  await expect(page.getByTestId("results-count")).toHaveText("Найдено: 24"); // demo-23 (deadline 2026-11-10) is hidden
  await expect(page.getByText(/истекш|истёкш/i)).toHaveCount(0);
  // the expired listing still exists: its page opens directly
  await page.goto("/internships/demo-23");
  await expect(page.getByTestId("status-expired")).toBeVisible();
});

test("dashboard recommendations: nearest deadline first, sort options, urgency labels", async ({ page }) => {
  await page.clock.setFixedTime(KZ("2026-11-30T10:00:00"));
  await enterDemo(page);
  const sort = page.getByTestId("dashboard-sort");
  await expect(sort).toHaveValue("deadline");
  const cards = page.getByTestId("top-matches").getByTestId("internship-card");
  await expect(cards).toHaveCount(3);
  const deadlines = await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-deadline") ?? ""));
  const known = deadlines.filter(Boolean);
  expect(known).toEqual([...known].sort());
  // unknown deadlines (if any) come after known ones
  expect(deadlines.indexOf("") === -1 || deadlines.slice(deadlines.indexOf("")).every((d) => !d)).toBe(true);

  await sort.selectOption("match");
  await expect(sort).toHaveValue("match");
  await sort.selectOption("newest");
  await expect(sort).toHaveValue("newest");

  // urgency: demo-08 closes 2026-12-01 → "Осталось 1 день" on its page
  await page.goto("/internships/demo-08");
  await expect(page.getByTestId("deadline-badge").first()).toHaveText("Осталось 1 день");
  await expect(page.getByTestId("deadline-badge").first()).toHaveAttribute("data-urgency", "high");
  // no deadline → labelled, never invented
  await page.goto("/internships/demo-06");
  await expect(page.getByText("Дедлайн не указан")).toBeVisible();
});

test("'Я откликнулся' → Мои отклики: status, notes, persistence, no duplicates", async ({ page }) => {
  await page.clock.setFixedTime(KZ("2026-11-20T10:00:00"));
  await enterDemo(page);
  await page.goto("/internships/demo-01");
  await expect(page.getByTestId("mark-applied-demo-01")).toBeVisible();
  await page.getByTestId("mark-applied-demo-01").click();
  // button turns into the marked state immediately — a second application is impossible
  await expect(page.getByTestId("applied-demo-01")).toContainText("Отклик отправлен");
  await expect(page.getByTestId("mark-applied-demo-01")).toHaveCount(0);
  await expect(page.getByTestId("detail-application")).toContainText("Отклик отмечен");

  // dashboard updates immediately
  await page.goto("/dashboard");
  await expect(page.getByTestId("dashboard-applications")).toContainText("Python Developer Intern");
  await expect(page.getByTestId("all-applications")).toHaveAttribute("href", "/dashboard/applications");
  await page.goto("/dashboard/applications");

  // scoped: the dashboard stays mounted (hidden) after client-side navigation
  const card = page.getByTestId("applications-list").getByTestId("application-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("DemoTech");
  await expect(card).toContainText("Дата отклика");
  await expect(card).toContainText("Дедлайн");
  await expect(card.getByRole("link", { name: "Ссылка на вакансию" })).toBeVisible();

  // status
  await page.getByTestId("app-status-demo-01").selectOption("reviewing");
  // notes: add, then edit
  await page.getByTestId("notes-demo-01").fill("Отправил резюме через сайт");
  await page.getByTestId("save-notes-demo-01").click();
  await expect(page.getByText("Заметка сохранена")).toBeVisible();
  await page.getByTestId("notes-demo-01").fill("Отправил резюме; HR ответит до пятницы");
  await page.getByTestId("save-notes-demo-01").click();

  // persists after refresh
  await page.reload();
  await expect(page.getByTestId("app-status-demo-01")).toHaveValue("reviewing");
  await expect(page.getByTestId("notes-demo-01")).toHaveValue("Отправил резюме; HR ответит до пятницы");

  // revisiting the internship does not create a duplicate
  await page.goto("/internships/demo-01");
  await expect(page.getByTestId("applied-demo-01")).toContainText("На рассмотрении");
  await page.goto("/dashboard/applications");
  await expect(page.getByTestId("application-card")).toHaveCount(1);
});

test("applications stay visible after the internship deadline passes", async ({ page }) => {
  await page.clock.setFixedTime(KZ("2026-12-14T10:00:00"));
  await enterDemo(page);
  await page.goto("/internships/demo-01"); // deadline 2026-12-15
  await page.getByTestId("mark-applied-demo-01").click();
  await expect(page.getByTestId("applied-demo-01")).toBeVisible();

  // two days later, in Almaty: the listing has expired
  await page.clock.setFixedTime(KZ("2026-12-16T09:00:00"));
  await page.goto("/internships");
  await page.getByTestId("search-input").fill("Python Developer Intern");
  await expect(page.locator('[data-internship-id="demo-01"]')).toHaveCount(0);

  await page.goto("/dashboard/applications");
  const card = page.getByTestId("application-card");
  await expect(card).toContainText("Python Developer Intern");
  await expect(card).toContainText("Дедлайн прошёл");
  await expect(card).toContainText("Срок подачи прошёл, но отклик остаётся в списке");
});

test("demo students cannot see each other's applications", async ({ page }) => {
  await enterDemo(page, "demo-aidana");
  await page.goto("/internships/demo-01");
  await page.getByTestId("mark-applied-demo-01").click();
  await expect(page.getByTestId("applied-demo-01")).toBeVisible();

  await enterDemo(page, "demo-arman");
  await page.goto("/dashboard/applications");
  await expect(page.getByText("Вы ещё не отмечали отклики")).toBeVisible();
  await expect(page.getByTestId("application-card")).toHaveCount(0);
});

test("my applications page requires a session", async ({ page }) => {
  await page.goto("/dashboard/applications");
  await expect(page).toHaveURL(/\/demo$/);
});
