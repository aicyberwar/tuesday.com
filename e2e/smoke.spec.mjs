import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const SHARED_PLAYWRIGHT = "/home/fusion/.local/share/fusion-qa/node_modules/playwright/index.mjs";
const { chromium } = await import(fs.existsSync(SHARED_PLAYWRIGHT) ? SHARED_PLAYWRIGHT : "playwright");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const distDir = path.resolve("dist");
assert.ok(fs.existsSync(path.join(distDir, "index.html")), "dist/index.html missing; run pnpm build first");

const server = http.createServer((req, res) => {
  const rawPath = (req.url || "/").split("?")[0];
  const rel = path.posix.normalize(decodeURIComponent(rawPath)).replace(/^\/+/, "");
  let filePath = path.join(distDir, rel || "index.html");
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, "index.html");
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/`;

const TASK_TITLE = "Ship the launch checklist";
const TASK_DATE = "2030-06-15";
const DEMO_GROUPS = ["This Week", "Next Sprint", "Backlog"];

/** Board rows carry no stable id across a page load, so match on the title. */
function rowTitled(page, title) {
  return page.locator('[data-testid="task-row"]').filter({ hasText: title });
}

let browser;
try {
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("requestfailed", (request) => {
    consoleErrors.push(`request failed: ${request.url()}`);
  });

  // (1) The workspace boots on the demo board.
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const heading = page.locator("h1").first();
  await heading.waitFor({ state: "visible", timeout: 5000 });
  const initialHeading = (await heading.innerText()).trim();
  assert.equal(initialHeading, "Tuesday.com", `Unexpected <h1>: ${initialHeading}`);

  const groupNames = async () =>
    (await page.locator('[data-testid="group-name"]').allTextContents()).map((name) => name.trim());
  assert.deepEqual(await groupNames(), DEMO_GROUPS);
  assert.equal(await page.locator('[data-testid="task-row"]').count(), 11);

  // (2) Create a task inline in "This Week".
  const thisWeek = page.locator('[data-testid="group-section"][data-group-id="g-this-week"]');
  await thisWeek.locator('[data-testid="add-task-button"]').click();
  const newTaskInput = thisWeek.locator('[data-testid="add-task-input"]');
  await newTaskInput.fill(TASK_TITLE);
  await newTaskInput.press("Enter");

  const row = rowTitled(page, TASK_TITLE);
  await row.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await page.locator('[data-testid="task-row"]').count(), 12);

  // (3) Cycle the status pill: working -> done, with the celebration glow.
  const statusPill = row.locator('[data-testid="status-pill"]');
  assert.equal(await statusPill.getAttribute("data-status"), "working");

  const celebrating = row
    .locator('[data-testid="status-pill"][data-celebrating="true"]')
    .waitFor({ state: "attached", timeout: 4000 });
  await statusPill.click();
  await celebrating;
  assert.equal(await statusPill.getAttribute("data-status"), "done");

  // (4) Schedule it with the native date input.
  const dateInput = row.locator('[data-testid="date-input"]');
  assert.equal(await dateInput.inputValue(), "");
  await dateInput.fill(TASK_DATE);
  assert.equal(await dateInput.inputValue(), TASK_DATE);

  // (5) The Kanban view shows the card inside the Done column.
  await page.locator('[data-testid="view-kanban"]').click();
  const doneColumn = page.locator('[data-testid="kanban-column"][data-status="done"]');
  await doneColumn.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(
    await doneColumn.locator('[data-testid="kanban-card"]').filter({ hasText: TASK_TITLE }).count(),
    1,
    "expected the new task in the Done kanban column"
  );

  // (6) The Schedule view plots it in the 2030-06-15 bucket.
  await page.locator('[data-testid="view-schedule"]').click();
  const bucket = page.locator(`[data-testid="schedule-bucket"][data-date="${TASK_DATE}"]`);
  await bucket.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(
    await bucket.locator('[data-testid="schedule-item"]').filter({ hasText: TASK_TITLE }).count(),
    1,
    "expected the new task in the 2030-06-15 schedule bucket"
  );

  // (7) Back to the table, then reload: everything survives localStorage.
  await page.locator('[data-testid="view-table"]').click();
  await page.reload({ waitUntil: "networkidle" });

  const persisted = rowTitled(page, TASK_TITLE);
  await persisted.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await page.locator('[data-testid="task-row"]').count(), 12);
  assert.equal(await persisted.locator('[data-testid="status-pill"]').getAttribute("data-status"), "done");
  assert.equal(await persisted.locator('[data-testid="date-input"]').inputValue(), TASK_DATE);

  // (8) Reset Demo Data restores the pristine board.
  await page.locator('[data-testid="reset-demo"]').click();
  await rowTitled(page, TASK_TITLE).waitFor({ state: "detached", timeout: 5000 });

  assert.equal(await page.locator('[data-testid="task-row"]').count(), 11);
  assert.deepEqual(await groupNames(), DEMO_GROUPS);

  await page.reload({ waitUntil: "networkidle" });
  await heading.waitFor({ state: "visible", timeout: 5000 });
  assert.equal((await heading.innerText()).trim(), initialHeading);
  assert.equal(await page.locator('[data-testid="task-row"]').count(), 11);

  // (9) Nothing blew up along the way.
  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join("; ")}`);

  console.log("E2E_SMOKE_OK:", {
    baseUrl,
    initialHeading,
    scenario: "create -> cycle status -> set date -> reload -> persist -> reset",
  });
} finally {
  if (browser) await browser.close();
  server.close();
}
