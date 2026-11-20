import { expect, test, type Page } from "@playwright/test";

/**
 * Demo scenario for the learning system (no Gemini key → scripted content,
 * which must be labelled as such):
 * Python Developer Intern → missing Docker → plan → Docker lesson → tutor →
 * quiz → mock interview → feedback and next steps.
 */

async function enterDemo(page: Page) {
  await page.goto("/demo");
  await page.getByTestId("demo-student-demo-aidana").click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByTestId("welcome")).toBeVisible();
}

test("learning demo scenario: plan → lesson → tutor → quiz → interview → feedback", async ({ page }) => {
  await enterDemo(page);

  // 1–2. Select Python Developer Intern and see the missing Docker skill
  await page.goto("/learn?internship=demo-01");
  await expect(page.getByTestId("missing-skills")).toContainText("Docker");

  // 3. Generate a learning plan
  await page.getByTestId("hours-input").fill("6");
  await page.getByTestId("generate-path").click();
  const path = page.getByTestId("learning-path");
  await expect(path).toBeVisible();
  await expect(path.getByText("Неделя 4")).toBeVisible();
  await expect(page.getByTestId("path-progress")).toHaveText("0/3");
  await expect(page.getByTestId("what-if")).toBeVisible();

  // 4. Open the Docker lesson — scripted content is labelled as demo, not AI
  await page.getByTestId("path-lesson-docker-1").click();
  await expect(page.getByTestId("lesson-title")).toHaveText("Docker: контейнеры и образы");
  await expect(page.getByTestId("engine-demo").first()).toBeVisible();
  await expect(page.getByTestId("lesson-explanation")).toContainText("образ");

  // 5. Ask the AI tutor a question (scripted tutor answers from lesson text)
  await page.getByTestId("tutor-input").fill("Чем контейнер отличается от виртуальной машины?");
  await page.getByTestId("tutor-send").click();
  const reply = page.getByTestId("tutor-reply").last();
  await expect(reply).toContainText("ядро");
  await expect(reply.getByTestId("engine-demo")).toBeVisible();
  // hints come before the solution
  await expect(page.getByTestId("tutor-solution")).toBeDisabled();
  await page.getByTestId("tutor-hint").click();
  await expect(page.getByTestId("tutor-reply").last()).toContainText("Подсказка 1/3");

  // practical exercise checked against visible criteria
  await page.getByTestId("exercise-answer").fill("docker run -d --name web -p 8080:80 nginx\ndocker ps\ndocker stop web\ndocker rm web");
  await page.getByTestId("exercise-check").click();
  await expect(page.getByTestId("tutor-reply").last()).toContainText("Все критерии задания выполнены");

  // 6. Complete the five-question quiz (one deliberate mistake)
  await page.goto("/learn/docker-1/quiz");
  await page.getByTestId("option-d1q1-1").click();
  await page.getByTestId("option-d1q2-0").click();
  await page.getByTestId("option-d1q3-0").click(); // wrong: docker images
  await page.getByTestId("option-d1q4-1").click();
  await page.getByTestId("answer-d1q5").fill("Файлы удалятся вместе с контейнером, поэтому данные хранят в volume.");
  await page.getByTestId("submit-quiz").click();
  await expect(page.getByTestId("quiz-score")).toHaveText("Правильно: 3 из 4");
  await expect(page.getByTestId("question-d1q3")).toContainText("Правильный ответ");
  await expect(page.getByTestId("short-feedback-d1q5")).toContainText("Выполнено критериев: 2 из 2");

  // progress persists across reloads
  await page.goto("/my-learning");
  await expect(page.getByTestId("completed-lessons")).toContainText("Docker: контейнеры и образы");
  await expect(page.getByTestId("quiz-history")).toContainText("3/4");
  // one quiz = practice, never "demonstrated"
  await expect(page.getByTestId("skill-row-Docker")).toContainText("Практиковался");
  await expect(page.getByTestId("skill-row-Docker")).not.toContainText("Показан в заданиях");
  await expect(page.getByTestId("skill-row-Python")).toContainText("Указан в профиле");
  await expect(page.getByTestId("next-lesson-card")).toContainText("Dockerfile");

  // 7. Mock technical interview
  await page.goto("/interview?internship=demo-01");
  await page.getByTestId("start-interview").click();
  await expect(page.getByTestId("engine-demo").first()).toBeVisible();
  const answers = [
    "Я студентка 3 курса, учусь на Computer Science. Мне интересна стажировка, потому что я делала проект на Python и хочу работать в команде над API.",
    "a template", // weak → triggers a follow-up
    "Из одного образа можно запустить много контейнеров, у них общий шаблон.",
  ];
  for (const a of answers) {
    await page.getByTestId("interview-answer").fill(a);
    await page.getByTestId("interview-submit").click();
    await expect(page.getByTestId("interview-answer")).toHaveValue("");
  }
  await expect(page.getByTestId("interview-transcript")).toContainText("Уточнение");
  // keep answering until the interview ends
  for (let i = 0; i < 6 && (await page.getByTestId("interview-answer").count()); i++) {
    await page.getByTestId("interview-answer").fill("Я бы разобрался в задаче, проверил логи и документацию, сделал решение и проверил результат.");
    await page.getByTestId("interview-submit").click();
    await page.waitForTimeout(150);
  }

  // 8. Feedback and next learning steps — no hiring prediction
  const summary = page.getByTestId("interview-summary");
  await expect(summary).toBeVisible();
  await expect(page.getByTestId("interview-improve")).toContainText("Docker");
  await expect(page.getByTestId("interview-lessons")).toBeVisible();
  await expect(summary).toContainText("не предсказывает решение работодателя");

  await page.goto("/my-learning");
  await expect(page.getByTestId("interview-history-item")).toHaveCount(1);
});

test("adaptive review appears after repeated mistakes", async ({ page }) => {
  await enterDemo(page);
  for (let i = 0; i < 2; i++) {
    await page.goto("/learn/docker-1/quiz");
    await page.getByTestId("option-d1q1-1").click();
    await page.getByTestId("option-d1q2-0").click();
    await page.getByTestId("option-d1q3-1").click();
    await page.getByTestId("option-d1q4-0").click(); // wrong twice: port mapping
    await page.getByTestId("answer-d1q5").fill("не знаю");
    await page.getByTestId("submit-quiz").click();
    await expect(page.getByTestId("quiz-score")).toHaveText("Правильно: 3 из 4");
  }
  await expect(page.getByTestId("quiz-review")).toContainText("port-mapping");
  await page.getByTestId("back-to-lesson").click();
  const banner = page.getByTestId("review-banner");
  await expect(banner).toBeVisible();
  await expect(banner.getByTestId("extra-practice")).toContainText("-p 3000:80");
});

test("learning pages and APIs require a demo session or sign-in", async ({ page, request }) => {
  await page.goto("/my-learning");
  await expect(page).toHaveURL(/\/demo$/);
  for (const path of ["/api/ai/tutor", "/api/ai/lesson", "/api/ai/interview", "/api/ai/feedback"]) {
    const res = await request.post(path, { data: {} });
    expect(res.status()).toBe(401);
  }
});

test("existing discovery and matching still work alongside learning", async ({ page }) => {
  await enterDemo(page);
  await page.goto("/internships/demo-01");
  await expect(page.getByTestId("match-score").first()).toHaveText("87%");
  await page.goto("/skill-gap?internship=demo-01");
  await page.getByTestId("skillgap-learn").click();
  await expect(page).toHaveURL(/\/learn\?internship=demo-01/);
  await expect(page.getByTestId("missing-skills")).toContainText("Docker");
});
