"use strict";

const {
  escapeHtml,
  siteHead,
  siteHeader,
  siteFooter,
  seriesCrumbs,
} = require("./public-pages");
const { getGame } = require("./game-data");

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

  const levels = game.levels.map((level) => ({
    index: level.index,
    levelLabel: level.levelLabel,
    visitPoint: level.visitPoint,
    questions: QUIZ[level.index] || [],
  }));

  const trail = levels.map((level) => {
    const locked = level.index > 1;
    return `<li class="clear-stop${locked ? " is-locked" : " is-ready is-current"}" data-stop="${level.index}">
      <span class="clear-stop-no">${escapeHtml(level.levelLabel)}</span>
      <span class="clear-stop-state" data-state="${level.index}">${locked ? "未解鎖" : "進行中"}</span>
    </li>`;
  }).join("");

  const nums = ["一", "二", "三", "四", "五", "六"];
  const first = levels[0];
  const initialQuiz = first.questions.map((item, qi) => `<article class="quiz-card" data-quiz="${qi}">
    <p class="quiz-no">問題${nums[qi]}</p>
    <h3 class="quiz-question">${escapeHtml(item.q)}</h3>
    <div class="quiz-choices" role="group" aria-label="問題${nums[qi]}的答案">
      ${item.choices.map((choice, ci) => `<button type="button" class="quiz-choice" data-q="${qi}" data-choice="${ci}"><span class="quiz-choice-no">${String.fromCharCode(65 + ci)}</span><span>${escapeHtml(choice)}</span></button>`).join("")}
    </div>
    <p class="quiz-feedback" data-feedback="${qi}" aria-live="polite"></p>
  </article>`).join("");

  const title = "SZE 網頁互動通關遊戲｜百利國際文化交流中心 - 遊學小任務";
  const description = "深圳經濟與歷史文化探索之旅 (2026/27) 的網頁互動通關遊戲。逐關在手機上回答選擇題並過關。";
  const head = siteHead({ title, description }).replace(
    "</head>",
    '  <link rel="stylesheet" href="/css/sze-clear.css">\n</head>'
  );

  return `${head}
<body class="clear-page">
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "網頁互動通關遊戲")}
  <main id="main">
    <section class="clear-stage wrap" id="clear-app" data-screen="level">
      <h1>深圳通關問答</h1>
      <ol class="clear-trail" id="clear-trail" aria-label="三關進度">
        ${trail}
      </ol>
      <p class="clear-live" id="clear-live" aria-live="polite"></p>

      <div class="clear-panel" id="screen-level" data-panel="level">
        <div class="clear-level-head" id="clear-level-head">
          <h2 id="clear-level-title"><span id="clear-level-kicker">${escapeHtml(first.levelLabel)}</span> · <span id="clear-level-place">${escapeHtml(first.visitPoint)}</span></h2>
        </div>
        <div id="clear-questions">
          <div class="clear-play">
            <div class="clear-quiz" id="clear-quiz" aria-label="本關問題">${initialQuiz}</div>
          </div>
          <p class="clear-hint" id="clear-hint">已答對 0 / ${first.questions.length}</p>
          <button type="button" class="clear-btn" id="clear-pass" disabled>過關</button>
        </div>
        <div class="clear-done" id="screen-done" hidden>
          <h2>三個參訪點都已過關</h2>
          <button type="button" class="clear-btn" id="clear-again">再玩一次</button>
        </div>
      </div>
    </section>
  </main>
  <script type="application/json" id="clear-data">${payloadJson({ levels })}</script>
  <script src="/js/sze-clear.js" defer></script>
  ${siteFooter()}`;
}

module.exports = { renderClearPage };
