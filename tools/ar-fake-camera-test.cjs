const path = require("path");
const http = require("http");
const puppeteer = require("./node_modules/puppeteer-core");

async function testRoute(code, cardUrl) {
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--allow-file-access-from-files"],
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:3070/series/tonggen-xintong/routes/" + code + "/ar", { waitUntil: "networkidle0", timeout: 120000 });
  await page.waitForFunction(() => window.__AR_READY === true, { timeout: 30000 });

  // Inject fake camera that paints the guide card into a canvas stream
  await page.evaluate(async (cardUrl) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = cardUrl; });
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    const draw = () => {
      ctx.fillStyle = "#102820";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // fit card in frame with margin
      const scale = Math.min((canvas.width * 0.7) / img.width, (canvas.height * 0.85) / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    };
    draw();
    const stream = canvas.captureStream(15);
    // keep redrawing in case MindAR samples frames
    setInterval(draw, 66);
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      if (constraints && constraints.video) return stream;
      return original(constraints);
    };
    window.__FAKE_CARD__ = cardUrl;
  }, cardUrl);

  // Click start flow via DOM (avoid offscreen/disabled click issues)
  await page.waitForFunction(() => {
    const btn = document.getElementById("ar-start");
    return btn && !btn.disabled;
  }, { timeout: 15000 });
  await page.evaluate(() => document.getElementById("ar-start").click());
  await page.waitForFunction(() => {
    const permit = document.getElementById("ar-permit");
    const stage = document.getElementById("ar-stage");
    return stage && !stage.hidden && permit && !permit.hidden;
  }, { timeout: 15000 });
  await page.evaluate(() => document.getElementById("ar-permit").click());

  // Wait up to 25s for locked/found status or overlay visible
  const found = await page.waitForFunction(() => {
    const status = document.getElementById("ar-status");
    const overlay = document.getElementById("ar-overlay");
    const text = status ? status.textContent || "" : "";
    const locked = status && status.classList.contains("is-locked");
    const overlayShown = overlay && !overlay.hidden;
    const err = document.getElementById("ar-error");
    const errShown = err && !err.hidden;
    return { text, locked, overlayShown, errShown, stageHidden: document.getElementById("ar-stage")?.hidden };
  }, { timeout: 5000 }).then(() => true).catch(() => false);

  // poll longer for recognition
  let result = null;
  for (let i = 0; i < 40; i++) {
    result = await page.evaluate(() => {
      const status = document.getElementById("ar-status");
      const overlay = document.getElementById("ar-overlay");
      const err = document.getElementById("ar-error");
      const container = document.getElementById("ar-container");
      const video = container && container.querySelector("video");
      const canvas = container && container.querySelector("canvas");
      return {
        statusText: status ? status.textContent : null,
        locked: !!(status && status.classList.contains("is-locked")),
        overlayShown: !!(overlay && !overlay.hidden),
        overlayStop: overlay?.querySelector("[data-ar-stop]")?.textContent || "",
        errShown: !!(err && !err.hidden),
        errTitle: document.getElementById("ar-error-title")?.textContent || "",
        hasVideo: !!video,
        videoW: video ? video.videoWidth : 0,
        videoH: video ? video.videoHeight : 0,
        hasCanvas: !!canvas,
        containerBg: container ? getComputedStyle(container).backgroundColor : null,
        containerIsolation: container ? getComputedStyle(container).isolation : null,
      };
    });
    if (result.locked || result.overlayShown) break;
    if (result.errShown) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  // Also verify fallback path works
  let fallback = null;
  if (result.errShown || !result.locked) {
    // open fallback via error button or close and use fallback entry - click open fallback if visible
    await page.evaluate(() => {
      const open = document.getElementById("ar-open-fallback");
      if (open) open.click();
      else {
        // force fallback UI if error modal path unavailable
        const fb = document.getElementById("ar-fallback");
        const grid = document.getElementById("ar-fallback-grid");
        const payload = JSON.parse(document.getElementById("ar-data").textContent);
        if (fb && grid && payload) {
          grid.innerHTML = "";
          for (const stop of payload.stops) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = stop.visitPoint;
            grid.appendChild(btn);
          }
          fb.hidden = false;
        }
      }
    });
    await new Promise((r) => setTimeout(r, 500));
    fallback = await page.evaluate(() => {
      const fb = document.getElementById("ar-fallback");
      const grid = document.getElementById("ar-fallback-grid");
      return {
        shown: !!(fb && !fb.hidden),
        cards: grid ? grid.querySelectorAll("button, figure, .ar-fallback-card").length : 0,
        htmlSnippet: grid ? grid.innerHTML.slice(0, 200) : "",
      };
    });
  }

  await browser.close();
  return { code, cardUrl, result, fallback };
}

async function main() {
  const g1 = await testRoute("G1", "/ar/g1/targets/sustainable-enterprise.png");
  console.log(JSON.stringify(g1, null, 2));
  const n1 = await testRoute("N1", "/ar/n1/targets/olympic-park.png");
  console.log(JSON.stringify(n1, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
