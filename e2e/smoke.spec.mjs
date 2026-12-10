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

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const heading = page.locator("h1").first();
  await heading.waitFor({ state: "visible", timeout: 5000 });
  const initialHeading = (await heading.innerText()).trim();
  assert.ok(initialHeading.length > 0, "Expected non-empty visible <h1>");

  await page.reload({ waitUntil: "networkidle" });
  await heading.waitFor({ state: "visible", timeout: 5000 });
  assert.equal((await heading.innerText()).trim(), initialHeading);

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join("; ")}`);
  console.log("E2E_SMOKE_OK:", { baseUrl, initialHeading });
} finally {
  if (browser) await browser.close();
  server.close();
}
