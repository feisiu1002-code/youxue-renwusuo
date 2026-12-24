"use strict";

const { escapeHtml, siteHeader, seriesCrumbs, isShenzhenRoute } = require("./public-pages");
const { getArPayload } = require("./ar-data");

function arHead({ title, description, extra = "" }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant-HK">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="icon" href="/img/brand-mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;800;900&family=Noto+Serif+TC:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/app.css">
  <link rel="stylesheet" href="/css/poster.css">
  <link rel="stylesheet" href="/css/n1-ar.css">
  ${extra}
</head>`;
}

function payloadJson(payload) {
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}

function stopCountLabel(n) {
  const map = {
    2: "兩",
    3: "三",
    4: "四",
    5: "五",
    6: "六",
    7: "七",
    8: "八",
    9: "九",
    10: "十",
  };
  return map[n] || String(n);
}

function renderArPage(route) {
  const payload = getArPayload(route.code);
  if (!payload) return null;
  const code = payload.routeCode;
  const arPath = route.arPath || `/series/tonggen-xintong/routes/${code}/ar`;
  const gamePath = route.gamePath || `/series/tonggen-xintong/routes/${code}/game`;
  const title = `${code} 現場 AR 導覽試樣｜百利國際文化交流中心 - 遊學小任務`;
  const description = `${route.title}的網頁 AR 現場導覽試樣。到了參訪點先用；出發前先載入；對準導覽卡開鏡頭。`;
  const extra = `
  <script type="importmap">
  {
    "imports": {
      "three": "${payload.paths.three}",
      "three/addons/renderers/CSS3DRenderer.js": "${payload.paths.css3d}"
    }
  }
  </script>`;

  const stopList = payload.stops
    .map((stop) => {
      const opt = stop.alternativeLabel
        ? `<span class="ar-opt">${escapeHtml(stop.alternativeLabel)}</span>`
        : "";
      return `<li>${opt}<span>${escapeHtml(stop.visitPoint)}</span></li>`;
    })
    .join("");

  const nStops = payload.stops.length;
  const countWord = stopCountLabel(nStops);

  return `${arHead({ title, description, extra })}
<body class="ar-page">
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "現場 AR 導覽試樣")}
  <main id="main" class="ar-landing" data-ar-landing>
    <section class="ar-hero">
      <div class="wrap">
        <p class="route-kicker"><a href="${escapeHtml(gamePath)}">← ${escapeHtml(code)} 現場任務遊戲</a></p>
        <p class="route-code-badge">${escapeHtml(code)}</p>
        <p class="game-kicker">現場 AR 導覽試樣</p>
        <h1>${escapeHtml(route.title)}</h1>
        <p class="lede ar-lede">到了參訪點先用；出發前先載入；對準導覽卡開鏡頭。這是現場引導，不是網上答題，也不用另外下載 App。</p>

        <ol class="ar-how">
          <li><strong>出發前載入。</strong>用較穩定的網絡把本頁、程式庫、導覽卡和疊圖一次下載好，到了現場即使網絡不穩也可以開。</li>
          <li><strong>帶上導覽卡。</strong>可列印，或在另一部裝置顯示。每一張卡對應一個參訪點；${isShenzhenRoute(route) ? "" : "標了選項一、選項二或選項三的，由學校選一，不會當成全部都去。"}</li>
          <li><strong>到了現場再開鏡頭。</strong>瀏覽器會問你是否允許使用鏡頭。我們只用鏡頭對準導覽卡，不會拍照存檔。</li>
        </ol>

        <div class="ar-actions">
          <button type="button" class="btn ar-btn" id="ar-preload">出發前載入 ${escapeHtml(code)} AR</button>
          <button type="button" class="btn ar-btn ar-btn-start" id="ar-start" disabled>請先載入，再開鏡頭</button>
          <a class="btn ghost ar-btn" href="${escapeHtml(arPath)}/cards">查看／列印導覽卡</a>
        </div>
        <p class="ar-preload-note">載入約需數至十多 MB，視導覽卡數量而定。未載入也可以嘗試開鏡頭，但現場網絡不穩時，疊圖或程式庫可能開不到。</p>
        <div class="ar-progress" id="ar-progress" hidden>
          <div class="ar-progress-bar" aria-hidden="true"><span id="ar-progress-fill"></span></div>
          <p class="ar-progress-text" id="ar-progress-text" aria-live="polite"></p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <p class="kicker">本線路${escapeHtml(countWord)}張導覽卡</p>
        <h2>對準哪一張，就引導哪一站。</h2>
        <ul class="ar-stop-list">${stopList}</ul>
        ${!isShenzhenRoute(route) ? `<p class="ar-footnote">標有選項一／選項二／選項三的參訪點，由學校從該組選一，不會當成全部都去。</p>` : ""}
      </div>
    </section>
  </main>

  <div id="ar-stage" class="ar-stage" hidden>
    <div id="ar-container" class="ar-container" aria-label="現場 AR 鏡頭"></div>
    <div id="ar-hud" class="ar-hud">
      <header class="ar-hud-top">
        <button type="button" class="ar-hud-close" id="ar-close">關閉鏡頭</button>
        <p class="ar-hud-status" id="ar-status" aria-live="polite">請對準這一站的導覽卡</p>
      </header>
      <div class="ar-hud-roles" id="ar-roles" role="tablist" aria-label="選擇角色"></div>
    </div>
    <div id="ar-permission" class="ar-modal" hidden>
      <div class="ar-modal-card">
        <h2>需要使用鏡頭</h2>
        <p>請允許瀏覽器使用鏡頭，然後把鏡頭對準這一站的導覽卡。我們不會拍照存檔。</p>
        <div class="ar-modal-actions">
          <button type="button" class="btn ar-btn ar-btn-start" id="ar-permit">允許使用鏡頭並開始</button>
          <button type="button" class="btn ghost ar-btn" id="ar-permit-cancel">返回</button>
        </div>
      </div>
    </div>
    <div id="ar-error" class="ar-modal" hidden>
      <div class="ar-modal-card">
        <h2 id="ar-error-title">未能開啟鏡頭</h2>
        <p id="ar-error-body"></p>
        <div class="ar-modal-actions">
          <button type="button" class="btn ar-btn" id="ar-open-fallback">點選導覽卡查看引導</button>
          <button type="button" class="btn ghost ar-btn" id="ar-error-close">返回</button>
        </div>
      </div>
    </div>
    <div id="ar-fallback" class="ar-fallback" hidden>
      <header class="ar-fallback-head">
        <button type="button" class="ar-hud-close" id="ar-fallback-close">返回</button>
        <h2>沒有鏡頭時的同一份引導</h2>
        <p>這不是疊在鏡頭上的 AR，內容與對準導覽卡時看到的現場引導相同。</p>
      </header>
      <div class="ar-fallback-grid" id="ar-fallback-grid"></div>
      <article class="ar-fallback-guide" id="ar-fallback-guide" hidden></article>
    </div>
  </div>

  <div id="ar-overlay" class="ar-sign" hidden>
    <p class="ar-sign-kicker" data-ar-option></p>
    <h2 data-ar-stop></h2>
    <p class="ar-sign-role" data-ar-role></p>
    <p class="ar-sign-action" data-ar-action></p>
    <p class="ar-sign-together"><strong>和隊友講</strong><span data-ar-together></span></p>
    <ol class="ar-sign-steps" data-ar-steps></ol>
    <p class="ar-sign-companion" data-ar-companion></p>
  </div>

  <script type="application/json" id="ar-data">${payloadJson(payload)}</script>
  <script>
    window.addEventListener("DOMContentLoaded", function () {
      setTimeout(function () {
        if (window.__AR_READY) return;
        var box = document.getElementById("ar-progress");
        var text = document.getElementById("ar-progress-text");
        if (box) box.hidden = false;
        if (text) {
          text.textContent = "這個瀏覽器未能載入 AR 模組。請用較新的 Safari（建議 iOS 16.4 或以上）或 Android Chrome，也可先打開導覽卡查看同一份現場引導。";
        }
      }, 2500);
    });
  </script>
  <script type="module" src="/ar/ar-client.js"></script>
</body>
</html>`;
}

function renderArCardsPage(route) {
  const payload = getArPayload(route.code);
  if (!payload) return null;
  const code = payload.routeCode;
  const arPath = route.arPath || `/series/tonggen-xintong/routes/${code}/ar`;
  const title = `${code} 現場 AR 導覽卡｜百利國際文化交流中心 - 遊學小任務`;
  const description = `${route.title}的現場 AR 導覽卡。可列印，或在另一部裝置顯示，再用電話鏡頭對準。`;

  const cards = payload.stops
    .map((stop) => {
      const opt = stop.alternativeLabel
        ? `<span class="ar-opt">${escapeHtml(stop.alternativeLabel)}</span>`
        : "";
      return `<figure class="ar-card-print">
        ${opt}
        <img src="${escapeHtml(stop.cardImage)}" alt="${escapeHtml(stop.visitPoint)}導覽卡" width="1024" height="1360">
        <figcaption>${escapeHtml(stop.visitPoint)}</figcaption>
      </figure>`;
    })
    .join("");

  return `${arHead({ title, description })}
<body class="ar-page ar-cards-page">
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "AR 導覽卡")}
  <main id="main">
    <section class="ar-hero compact">
      <div class="wrap">
        <p class="route-kicker"><a href="${escapeHtml(arPath)}">← ${escapeHtml(code)} 現場 AR 導覽試樣</a></p>
        <p class="route-code-badge">${escapeHtml(code)}</p>
        <p class="game-kicker">導覽卡</p>
        <h1>把卡片帶到現場，或顯示在另一個螢幕上。</h1>
        <p class="lede ar-lede">可列印，也可在第二部電話或平板電腦打開本頁。用已載入的電話鏡頭對準卡片，就會疊上該站的現場引導。${isShenzhenRoute(route) ? "" : "標了選項一、選項二或選項三的，由學校選一，不會當成全部都去。"}</p>
        <p class="ar-print-actions no-print"><button type="button" class="btn ar-btn" id="ar-print">列印導覽卡</button> <a class="btn ghost ar-btn" href="${escapeHtml(arPath)}">返回 AR 導覽</a></p>
      </div>
    </section>
    <section class="ar-card-sheet">
      <div class="wrap ar-card-grid">
        ${cards}
      </div>
    </section>
  </main>
  <script>
    document.getElementById("ar-print")?.addEventListener("click", function () { window.print(); });
  </script>
</body>
</html>`;
}

function renderN1ArPage(route) {
  return renderArPage(route);
}

function renderN1ArCardsPage(route) {
  return renderArCardsPage(route);
}

module.exports = {
  renderArPage,
  renderArCardsPage,
  renderN1ArPage,
  renderN1ArCardsPage,
};
