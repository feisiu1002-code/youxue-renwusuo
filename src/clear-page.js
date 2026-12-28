"use strict";

const { mediaForTask } = require("./route-media-data");
const {
  escapeHtml,
  siteHead,
  siteHeader,
  siteFooter,
  seriesCrumbs,
  programmeLine,
} = require("./public-pages");
const { getGame } = require("./game-data");

function routeTaskPhoto(route, visitPoint) {
  const tasks = Array.isArray(route?.tasks) ? route.tasks : [];
  const hit = tasks.find((task) => String(task.visitPoint || "") === String(visitPoint || ""));
  if (!hit || !hit.photoSrc) return null;
  return {
    src: hit.photoSrc,
    alt: hit.photoAlt || visitPoint || "",
    credit: hit.photoCredit || "",
  };
}

function photoFor(route, visitPoint) {
  const fromDb = routeTaskPhoto(route, visitPoint);
  const media = fromDb || mediaForTask(route.code, visitPoint) || {};
  return {
    src: String(media.src || "").trim(),
    alt: String(media.alt || visitPoint || ""),
    credit: String(media.credit || "").trim(),
  };
}

function payloadJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

const QUIZ = {
  "1": [
    {
      "q": "三趟快車於哪段時間運送鮮活商品到港？",
      "choices": [
        "60年代至2010年",
        "2000年至2010年",
        "60年代至1990年"
      ],
      "answer": 0
    },
    {
      "q": "三趟快車運送甚麼商品到港？",
      "choices": [
        "鮮活商品",
        "書籍",
        "建築材料"
      ],
      "answer": 0
    },
    {
      "q": "在三趟快車博物館，了解哪方面的歷史發展？",
      "choices": [
        "嶺南傳統文化與廣府建築風格",
        "香港與內地經濟融合的歷史發展",
        "深圳閱讀文化的歷史發展"
      ],
      "answer": 1
    },
    {
      "q": "這一站還要了解甚麼的重要性？",
      "choices": [
        "多元化產業對經濟的重要性",
        "國家保育文化遺產的重要性",
        "內地對香港糧食供應的重要性"
      ],
      "answer": 2
    }
  ],
  "2": [
    {
      "q": "在南頭古城，認識哪種傳統文化與建築風格？",
      "choices": [
        "嶺南傳統文化與廣府建築風格",
        "香港與內地經濟融合",
        "深圳文化地標"
      ],
      "answer": 0
    },
    {
      "q": "在南頭古城，可以親身體驗國家對歷史建築做甚麼？",
      "choices": [
        "運送鮮活商品",
        "活化歷史建築",
        "跨課程閱讀"
      ],
      "answer": 1
    },
    {
      "q": "在南頭古城，了解國家哪方面的工作？",
      "choices": [
        "內地對香港糧食供應",
        "多元化產業的發展",
        "保育及傳承文化遺產的工作"
      ],
      "answer": 2
    },
    {
      "q": "在南頭古城，還要了解當地甚麼？",
      "choices": [
        "經濟及民生活動",
        "鮮活商品到港的歷史",
        "文化安全"
      ],
      "answer": 0
    }
  ],
  "3": [
    {
      "q": "大型書店是深圳的甚麼？",
      "choices": [
        "歷史建築",
        "文化地標",
        "糧食供應點"
      ],
      "answer": 1
    },
    {
      "q": "到訪大型書店，感受當地甚麼？",
      "choices": [
        "廣府建築風格",
        "鮮活商品",
        "濃厚的文化氣息"
      ],
      "answer": 2
    },
    {
      "q": "在大型書店，探索甚麼在當地的發展情況及對經濟的重要性？",
      "choices": [
        "多元化產業",
        "三趟快車",
        "嶺南傳統文化"
      ],
      "answer": 0
    },
    {
      "q": "在大型書店，培養哪方面的國家安全意識？",
      "choices": [
        "資源安全",
        "文化安全",
        "經濟安全"
      ],
      "answer": 1
    }
  ]
};

function renderClearPage(route) {
  if (!route || route.code !== "SZE") return null;
  const game = getGame("SZE");
  if (!game) return null;

  const levels = game.levels.map((level) => {
    const photo = photoFor(route, level.visitPoint);
    return {
      index: level.index,
      levelLabel: level.levelLabel,
      visitPoint: level.visitPoint,
      photo: photo.src,
      alt: photo.alt,
      credit: photo.credit,
      questions: QUIZ[level.index] || [],
    };
  });

  const roles = game.roles.map((role) => ({
    key: role.key,
    name: role.name,
    brief: role.brief,
    tools: role.tools,
    art: role.art || "",
    tone: role.tone || 1,
  }));

  const trail = levels
    .map((level) => {
      const locked = level.index > 1;
      return `<li class="clear-stop${locked ? " is-locked" : " is-ready"}" data-stop="${level.index}">
        <button type="button" class="clear-stop-btn" data-stop-btn="${level.index}" ${locked ? "disabled" : ""}>
          <span class="clear-stop-photo">
            <img src="${escapeHtml(level.photo)}" alt="${escapeHtml(level.alt)}">
            <span class="clear-lock" data-lock="${level.index}" ${locked ? "" : "hidden"}>未解鎖</span>
            <span class="clear-stamp" data-stamp="${level.index}" hidden>已過關</span>
          </span>
          <span class="clear-stop-copy">
            <span class="clear-stop-no">${escapeHtml(level.levelLabel)}</span>
            <span class="clear-stop-name">${escapeHtml(level.visitPoint)}</span>
            <span class="clear-stop-state" data-state="${level.index}">${locked ? "未解鎖" : "待開始"}</span>
          </span>
        </button>
      </li>`;
    })
    .join("");

  const roleCards = roles
    .map(
      (role, index) => `<button type="button" class="clear-role" data-role-key="${escapeHtml(role.key)}" aria-pressed="false">
        <span class="clear-role-inner">
          <span class="clear-role-back" aria-hidden="true">
            <span class="clear-role-back-mark">角色卡</span>
            <span class="clear-role-back-no">${String(index + 1).padStart(2, "0")}</span>
          </span>
          <span class="clear-role-front">
            <img src="${escapeHtml(role.art)}" alt="">
            <span class="clear-role-name">${escapeHtml(role.name)}</span>
            <span class="clear-role-brief">${escapeHtml(role.brief)}</span>
            <span class="clear-role-tools">工具：${escapeHtml(role.tools)}</span>
          </span>
        </span>
      </button>`
    )
    .join("");

  const title = "SZE 網頁互動通關遊戲｜百利國際文化交流中心 - 遊學小任務";
  const description = "深圳經濟與歷史文化探索之旅 (2026/27) 的網頁互動通關遊戲。先抽角色，再逐關在手機上回答選擇題並過關。";
  const head = siteHead({ title, description }).replace(
    "</head>",
    '  <link rel="stylesheet" href="/css/sze-clear.css">\n</head>'
  );

  return `${head}
<body class="clear-page">
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "網頁互動通關遊戲")}
  <main id="main">
    <section class="clear-hero">
      <div class="wrap">
        <p class="route-kicker"><a href="${escapeHtml(route.learnPath)}">← ${escapeHtml(route.code)} 任務學習</a></p>
        <p class="route-code-badge">${escapeHtml(route.code)}</p>
        <p class="game-kicker">網頁互動通關遊戲</p>
        <h1>${escapeHtml(route.title)}</h1>
        <p class="programme-name">${escapeHtml(programmeLine(route))}</p>
        <p class="lede clear-lede" id="clear-lede">先抽角色，再逐關答題。</p>
      </div>
    </section>

    <section class="clear-stage wrap" id="clear-app" data-screen="start">
      <ol class="clear-trail" id="clear-trail" aria-label="三關進度">
        ${trail}
      </ol>
      <p class="clear-live" id="clear-live" aria-live="polite"></p>

      <div class="clear-panel" id="screen-start" data-panel="start">
        <p class="game-kicker">開局</p>
        <h2>三關通關</h2>
        <ol class="clear-how-short">
          <li>抽角色</li>
          <li>逐關答題</li>
          <li>過關</li>
        </ol>
        <button type="button" class="clear-btn" id="clear-start">開始通關</button>
      </div>

      <div class="clear-panel" id="screen-role" data-panel="role" hidden>
        <p class="game-kicker">抽角色</p>
        <h2>翻開一張角色卡</h2>
        <p class="clear-copy">洗牌，再點一張翻開。</p>
        <div class="clear-role-toolbar">
          <button type="button" class="clear-btn ghost" id="clear-shuffle">洗牌</button>
        </div>
        <div class="clear-role-grid" id="clear-role-grid">
          ${roleCards}
        </div>
        <p class="clear-role-picked" id="clear-role-picked">尚未翻開角色卡。</p>
        <button type="button" class="clear-btn" id="clear-enter-level" disabled>進入第一關</button>
      </div>

      <div class="clear-panel" id="screen-level" data-panel="level" hidden>
        <div class="clear-level-head">
          <p class="game-kicker" id="clear-level-kicker">第一關</p>
          <h2 id="clear-level-title">三趟快車博物館</h2>
          <p class="clear-role-now" id="clear-role-now"></p>
        </div>
        <div class="world-stage" id="phone-world">
          <canvas id="phone-canvas" aria-label="三維探索場景。點按地面移動角色。"></canvas>
          <div class="world-labels" id="phone-labels" aria-hidden="true"></div>
          <p class="world-objective" id="phone-objective">點按地面，移動角色前往本關參訪點。</p>
          <div class="world-pad" aria-label="方向控制">
            <button type="button" class="world-pad-btn" data-nudge="phone" data-dx="0" data-dz="-2.4" aria-label="向上移動">上</button>
            <button type="button" class="world-pad-btn" data-nudge="phone" data-dx="-2.4" data-dz="0" aria-label="向左移動">左</button>
            <button type="button" class="world-pad-btn" data-nudge="phone" data-dx="2.4" data-dz="0" aria-label="向右移動">右</button>
            <button type="button" class="world-pad-btn" data-nudge="phone" data-dx="0" data-dz="2.4" aria-label="向下移動">下</button>
          </div>
        </div>
        <div class="world-actions">
          <button type="button" class="clear-btn ghost" id="phone-walk">走向本關參訪點</button>
        </div>
        <figure class="world-photo">
          <img id="clear-photo-img" src="${escapeHtml(levels[0].photo)}" alt="${escapeHtml(levels[0].alt)}">
          <figcaption id="clear-photo-credit">${escapeHtml(levels[0].credit)}</figcaption>
        </figure>
        <div class="clear-play">
          <div class="clear-quiz" id="clear-quiz" aria-label="本關問題"></div>
        </div>
        <p class="clear-hint" id="clear-hint">點選答案。</p>
        <button type="button" class="clear-btn" id="clear-pass" disabled>過關</button>
      </div>

      <div class="clear-panel clear-done" id="screen-done" data-panel="done" hidden>
        <p class="clear-done-stamp" aria-hidden="true">三關<br>已過關</p>
        <p class="game-kicker">通關完成</p>
        <h2>三個參訪點都已過關</h2>
        <p class="clear-copy" id="clear-done-role"></p>
        <ol class="clear-done-list" id="clear-done-list"></ol>
        <div class="clear-done-actions">
          <button type="button" class="clear-btn" id="clear-again">再玩一次</button>
          <a class="clear-btn ghost" href="${escapeHtml(route.gamePath)}">返回現場任務遊戲</a>
        </div>
      </div>
    </section>

  </main>
  <script type="application/json" id="clear-data">${payloadJson({ roles, levels })}</script>
  <script type="module" src="/js/sze-clear-3d.js"></script>
  <script src="/js/sze-clear.js" defer></script>
  ${siteFooter()}`;
}

module.exports = { renderClearPage };
