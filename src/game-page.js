"use strict";

const { mediaForTask } = require("./route-media-data");
const { escapeHtml, siteHead, siteHeader, siteFooter, seriesCrumbs, programmeLine, isShenzhenRoute, isOneDayRoute } = require("./public-pages");
const { getGame, groupGameLevels } = require("./game-data");

function alternativeCountLabel(count) {
  if (count === 3) return "由學校從以下三項選一";
  if (count === 2) return "由學校從以下兩項選一";
  return `由學校從以下${count}項選一`;
}

function rolesJson(roles) {
  return JSON.stringify(
    (roles || []).map((role) => ({
      key: role.key,
      name: role.name,
      brief: role.brief,
      briefHtml: role.briefHtml || "",
      tools: role.tools,
      art: role.art || "",
      artPosition: role.artPosition || "center",
      tone: role.tone || 1,
    }))
  ).replace(/</g, "\\u003c");
}

function renderGamePage(route) {
  const game = getGame(route.code);
  if (!game) return null;
  const oneDay = isOneDayRoute(route);

  const title = `${route.code} 現場任務遊戲｜百利國際文化交流中心 - 遊學小任務`;
  const description = `${route.title}的現場任務遊戲。到了參訪點才玩，不是在網頁上作答。`;

  const roleChips = game.roles.map(
    (role) => `<article class="game-role-chip game-tone-${escapeHtml(String(role.tone || 1))}" data-role-key="${escapeHtml(role.key)}">
            <p class="game-role-name">${escapeHtml(role.name)}</p>
            <p class="game-role-brief">${escapeHtml(role.brief)}</p>
            <p class="game-role-tools">工具：${escapeHtml(role.tools)}</p>
          </article>`
  ).join("");

  const toc = game.levels.map((level) => {
    const opt = level.alternativeLabel ? `（${escapeHtml(level.alternativeLabel)}）` : "";
    return `<li><a href="#level-${level.index}">${escapeHtml(level.levelLabel)}${opt}　${escapeHtml(level.visitPoint)}</a></li>`;
  }).join("");

  const levelCards = groupGameLevels(game.levels)
    .map((group) => {
      const cards = group.items.map((level) => renderLevelCard(level, route.code, game.roles, route)).join("");
      if (group.type === "alternatives" && group.items.length > 1) {
        const banner = `${alternativeCountLabel(group.items.length)}　此組關卡不會當成全部都去`;
        return `<div class="game-alt-group">
          <p class="game-alt-banner">${escapeHtml(banner)}</p>
          <div class="game-alt-grid">${cards}</div>
        </div>`;
      }
      return cards;
    })
    .join("\n");

  const marks = game.levels.map((item) => item.visitPoint || "").join("");
  const notes = [
    "以上日程如有變動，以承辦機構安排為準。",
    "如以上參訪點因閉館或其他合理原因，以致未能按計劃參訪，將改為到訪其他類近的參訪點。",
  ];
  if (marks.includes("*")) notes.push("行程涵蓋相關「紅色資源」╱建國歷史體驗以「*」標示。");
  if (marks.includes("#")) notes.push("與國家地理相關的行程以「#」標示。");
  const noteHtml = notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("");

  return `${siteHead({ title, description })}
<body class="game-page">
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "現場任務遊戲")}
  <main id="main">
    <section class="game-open" id="game-open">
      <div class="wrap">
        <p class="route-kicker"><a href="${escapeHtml(route.learnPath)}">← ${escapeHtml(route.code)} 任務學習</a></p>
        <p class="route-code-badge">${escapeHtml(route.code)}</p>
        <p class="game-kicker">現場任務遊戲</p>
        <h1>${escapeHtml(route.title)}</h1>
        <p class="programme-name">${escapeHtml(programmeLine(route))}</p>
        <p class="lede game-lede">這是一局現場遊戲，不是網上答題。請先在下面抽角色，再到了參訪點才按關卡去看、去比較，再和隊友說。</p>

        <ol class="game-how">
          <li><strong>分組抽角色。</strong>在下面的牌桌上洗牌、收牌，再憑直覺抽一張。每人一張本線路角色卡。</li>
          <li><strong>一點一關。</strong>每個參訪點是一關。到了現場，按自己的角色行動去做，不用在螢幕上填寫。</li>
          <li><strong>帶上工具。</strong>使用角色卡已寫的任務線索卡、速寫板或觀察卡。如現場用得上捲尺、色卡或放大鏡，亦可帶上。</li>
${oneDay || isShenzhenRoute(route) ? "" : `          <li><strong>晚上分享。</strong>研學論壇上，各組把白天和隊友說過的發現作短分享，不必交文字紀錄。</li>
`}        </ol>
        ${route.arPath ? `<p class="game-ar-entry"><a href="${escapeHtml(route.arPath)}">現場 AR 導覽試樣</a><span>到了參訪點先用；出發前先載入；對準導覽卡開鏡頭。</span></p>` : ""}
      </div>
    </section>

    <section class="game-draw" id="game-draw" aria-labelledby="draw-heading">
      <div class="wrap">
        <p class="game-kicker game-draw-kicker">開局</p>
        <h2 id="draw-heading">分組抽角色</h2>
        <p class="game-draw-lede">請先按住牌堆中心拖動洗牌，再收牌。發牌之後，憑直覺抽一張。已抽出的角色不會再出現，直到四張都抽齊。</p>

        <div class="draw-table" id="draw-table">
          <p class="draw-hint" id="draw-hint" aria-live="polite">請按住牌堆中心，拖動洗牌。</p>
          <div class="draw-stage" id="draw-stage">
            <div class="draw-slot" id="draw-slot" aria-hidden="true">
              <span class="draw-slot-label">抽出的牌</span>
            </div>
          </div>
          <div class="draw-toolbar">
            <button type="button" class="draw-btn" id="draw-action">洗好了，收牌</button>
          </div>
          <p class="draw-status" id="draw-status" aria-live="polite"></p>
        </div>

        <div class="game-role-row game-role-row-light" aria-label="本線路四張角色卡">
          ${roleChips}
        </div>

        <nav class="game-map game-map-light" aria-label="關卡一覽">
          <p class="game-map-title">關卡一覽</p>
          <ol>${toc}</ol>
        </nav>
      </div>
    </section>

    <section class="game-levels" id="game-levels">
      <div class="wrap">
        ${levelCards}
        <ul class="game-footnotes">
          ${noteHtml}
        </ul>
      </div>
    </section>

${oneDay || isShenzhenRoute(route) ? "" : `    <section class="game-forum" id="game-forum">
      <div class="wrap game-forum-grid">
        <div>
          <p class="game-kicker">收局</p>
          <h2>晚上研學論壇</h2>
          <p class="lede">白天的關卡到這裏結束。晚上，各組用白天和隊友說過的發現，作一次短分享。把不同角色看到的、比較過的說在一起即可，不必交文字紀錄。</p>
        </div>
        <aside class="game-forum-card">
          <p class="game-forum-label">研學論壇</p>
          <ul>
            <li>各組作短分享</li>
            <li>把四個角色的發現說在一起</li>
            <li>不必交文字紀錄</li>
          </ul>
        </aside>
      </div>
    </section>
`}  </main>
  <script type="application/json" id="game-draw-roles">${rolesJson(game.roles)}</script>
  <script src="/js/game-draw.js" defer></script>
  ${siteFooter()}`;
}

function routeTaskPhoto(route, visitPoint) {
  const tasks = Array.isArray(route?.tasks) ? route.tasks : [];
  const hit = tasks.find((task) => String(task.visitPoint || "") === String(visitPoint || ""));
  if (!hit || !hit.photoSrc) return null;
  return {
    src: hit.photoSrc,
    alt: hit.photoAlt || visitPoint || "",
    credit: hit.photoCredit || "",
    kind: hit.photoKind || "",
  };
}

function renderLevelCard(level, routeCode, roles, route) {
  const fromDb = routeTaskPhoto(route, level.visitPoint);
  const media = fromDb || mediaForTask(routeCode, level.visitPoint) || {};
  const src = String(media.src || "").trim();
  const alt = String(media.alt || level.visitPoint || "");
  const credit = String(media.credit || "").trim();
  const figure = src
    ? `<figure class="game-level-art">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">
        ${credit ? `<figcaption>${escapeHtml(credit)}</figcaption>` : ""}
      </figure>`
    : "";
  const option = level.alternativeLabel
    ? `<p class="game-option-label">${escapeHtml(level.alternativeLabel)}</p>`
    : "";
  const actions = roles.map((role) => {
    const text = level.actions[role.key] || "";
    return `<article class="game-action game-tone-${escapeHtml(String(role.tone || 1))}">
        <p class="game-role-tag">${escapeHtml(role.name)}</p>
        <p>${escapeHtml(text)}</p>
      </article>`;
  }).join("");

  return `
      <article class="game-level" id="level-${level.index}">
        <header class="game-level-head">
          ${option}
          <p class="game-level-no">${escapeHtml(level.levelLabel)}</p>
          <h2>${escapeHtml(level.visitPoint)}</h2>
        </header>
        ${figure}
        <div class="game-action-grid">${actions}</div>
        <p class="game-together"><strong>和隊友講</strong>${escapeHtml(level.together)}</p>
      </article>`;
}

module.exports = { renderGamePage };
