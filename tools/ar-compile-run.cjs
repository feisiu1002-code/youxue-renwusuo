#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const http = require("http");

async function loadPuppeteer() {
  return require("./node_modules/puppeteer-core");
}

function waitReady(port, tries = 40) {
  return new Promise(async (resolve, reject) => {
    for (let i = 0; i < tries; i++) {
      try {
        await new Promise((res, rej) => {
          const req = http.get({ host: "127.0.0.1", port, path: "/" }, (r) => { r.resume(); res(); });
          req.on("error", rej);
        });
        return resolve();
      } catch (_err) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    reject(new Error("server not ready on " + port));
  });
}

async function compileOne(browser, port, code) {
  const page = await browser.newPage();
  page.setDefaultTimeout(600000);
  // 編譯頁只放喺 tools/，唔公開；測試時由 puppeteer 攔截同一個網址，回傳 tools/ar-compile.html。
  const compileHtml = fs.readFileSync(path.join(__dirname, "ar-compile.html"), "utf8");
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/tools-compile/ar-compile.html") {
      req.respond({ status: 200, contentType: "text/html; charset=utf-8", body: compileHtml });
    } else {
      req.continue();
    }
  });
  const url = "http://127.0.0.1:" + port + "/tools-compile/ar-compile.html?code=" + encodeURIComponent(code);
  console.log("compile", code, url);
  await page.goto(url, { waitUntil: "networkidle0", timeout: 120000 });
  await page.waitForFunction(
    () => window.__AR_COMPILE__ && (window.__AR_COMPILE__.status === "done" || window.__AR_COMPILE__.status === "error"),
    { timeout: 600000 }
  );
  const data = await page.evaluate(() => window.__AR_COMPILE__);
  await page.close();
  if (data.status !== "done") {
    throw new Error(code + " compile failed: " + (data.message || JSON.stringify(data)));
  }
  const outDir = path.join(__dirname, "..", "public", "ar", code.toLowerCase());
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "targets.mind");
  fs.writeFileSync(out, Buffer.from(data.b64, "base64"));
  console.log("wrote", out, data.byteLength, "bytes");
  console.log("summary", JSON.stringify(data.summary));
  return data;
}

async function main() {
  const port = Number(process.env.PORT || 3070);
  const codes = process.argv.slice(2);
  if (!codes.length) throw new Error("usage: node ar-compile-run.cjs G1 G2 ...");
  await waitReady(port);
  const puppeteer = await loadPuppeteer();
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });
  try {
    for (const code of codes) {
      await compileOne(browser, port, code.toUpperCase());
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
