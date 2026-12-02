const defaultRoles = [
  {
    key: "detective",
    no: "01",
    name: "歷史偵探",
    brief: "沿著線索，讀懂一段過去",
    tools: "放大鏡 × 任務線索卡",
    mission: "在碑文與建築細節中找出指定關鍵字，記下線索出現的位置，再猜猜它和這座地方有什麼關係。",
    bring: "帶回一個關鍵字、一張細節速寫，還有一個想追問的問題。",
    tone: "r1",
    icon: "⌕",
  },
  {
    key: "surveyor",
    no: "02",
    name: "建築測量師",
    brief: "用尺寸與形狀讀一棟建築",
    tools: "捲尺 × 速寫板",
    mission: "量一量古建築的磚塊尺寸，觀察排列、比例和形狀，畫下最特別的一個角落。",
    bring: "帶回一組測量紀錄、一張建築草圖和一個現場發現。",
    tone: "r2",
    icon: "▭",
  },
  {
    key: "food",
    no: "03",
    name: "美食記者",
    brief: "從味道開始，認識地方生活",
    tools: "五感觀察卡 × 簡易訪問卡",
    mission: "從一種在地食物出發，觀察它的顏色、氣味與口感，聽聽店家分享食材或做法的故事。",
    bring: "帶回一段味覺描述、一則店家故事和一道推薦給同學的理由。",
    tone: "r3",
    icon: "🍴",
  },
  {
    key: "recorder",
    no: "04",
    name: "文化記錄員",
    brief: "把人與地方的故事好好記下來",
    tools: "速寫板 × 文化觀察卡",
    mission: "留意街區裡的日常習慣、圖案和聲音；先徵求同意，再記下居民分享的生活故事。",
    bring: "帶回一則故事、一項文化觀察和一個值得珍惜的細節。",
    tone: "r4",
    icon: " rec",
  },
];
defaultRoles[3].icon = "◉";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const roles = (Array.isArray(window.ROUTE_ROLES) && window.ROUTE_ROLES.length
  ? window.ROUTE_ROLES.map((role, index) => ({
      key: role.key || `role-${index + 1}`,
      no: role.no || String(index + 1).padStart(2, "0"),
      name: role.name || "",
      brief: role.brief || "",
      tools: role.tools || "",
      mission: role.mission || "",
      bring: role.bring || "",
      tone: role.tone || `r${(index % 4) + 1}`,
      icon: role.icon || ["⌕", "▭", "◎", "◉"][index % 4],
      techElement: role.techElement || "",
    }))
  : defaultRoles);

const scenes = [
  {
    no: "01",
    tab: "古建築考察",
    kicker: "一面牆，也藏著好幾種答案。",
    title: "古建築考察",
    task: "找一塊有特色的磚，量下長與寬，再從碑文找出一個指定關鍵字。",
    tools: "捲尺、放大鏡、任務卡",
    clue: "磚塊尺寸＋碑文線索",
    tip: "不只找答案，也留意你是怎樣發現它的。",
    image: "/img/scene-heritage.svg",
    alt: "學生在古建築前量度磚塊並閱讀碑文",
  },
  {
    no: "02",
    tab: "老街走讀",
    kicker: "牆上衣色，也會把地方生活留下來。",
    title: "老街走讀",
    task: "找出街上牆面出現的顏色或圖案，畫下它，再問它為何出現在這裏。",
    tools: "色卡、速寫板、觀察卡",
    clue: "一張畫面速寫＋一段街坊故事",
    tip: "先觀察，後提問；不要阻擋行人與店務。",
    image: "/img/scene-street.svg",
    alt: "學生在老街觀察招牌顏色並速寫",
  },
  {
    no: "03",
    tab: "市場採訪",
    kicker: "用味道靠近，也用耳朵傾聽。",
    title: "市場採訪",
    task: "選一種當季食材，記錄它的顏色、氣味與價格，再請店家分享一段產地或做法的故事。",
    tools: "五感觀察卡、色卡、筆記本",
    clue: "一段感官記錄＋一則地方故事",
    tip: "訪問前先徵求同意，對方有權拒絕。",
    image: "/img/scene-market.svg",
    alt: "學生在市場攤檔記錄食物並訪問",
  },
];

let currentRole = 0;
let currentScene = 0;

function renderRoles() {
  const tabs = document.getElementById("role-tabs");
  const panel = document.getElementById("role-panel");
  tabs.innerHTML = roles
    .map(
      (role, index) => `
      <button type="button" role="tab" aria-selected="${index === currentRole}" data-i="${index}">
        <span class="n">${role.no}</span>
        <span class="role-ico" style="background:${["#f3e7df","#e5eee6","#f3edd8","#e4ecec"][index]}">${role.icon}</span>
        <span><strong>${escapeHtml(role.name)}</strong><small>${escapeHtml(role.brief)}</small></span>
        <span aria-hidden="true">${index === currentRole ? "↗" : ""}</span>
      </button>`
    )
    .join("");
  tabs.querySelectorAll("button").forEach((btn) => {
    btn.className = "role-item";
    btn.addEventListener("click", () => {
      currentRole = Number(btn.dataset.i);
      renderRoles();
    });
  });
  const role = roles[currentRole];
  const accent = ((Number(currentRole) % 4) + 1);
  panel.className = `role-panel ${role.tone}`;
  panel.innerHTML = `
    <div class="role-meta"><span>Role card ${escapeHtml(role.no)}</span><span>${escapeHtml(role.tools)}</span></div>
    <figure class="role-panel-art"><img src="/img/routes/role-accent-${accent}.jpg" alt=""></figure>
    <div class="role-ico" style="background:rgba(255,255,255,.55);font-size:22px">${escapeHtml(role.icon)}</div>
    <p class="kicker">你的任務</p>
    <h3>${escapeHtml(role.name)}</h3>
    <p>${escapeHtml(role.mission)}</p>
    ${role.techElement ? `<div class="tech-element"><strong>創新科技元素</strong><p>${escapeHtml(role.techElement)}</p></div>` : ""}
    <p style="margin-top:28px;padding-top:16px;border-top:1px dashed var(--line-strong)"><strong>✓ 帶回隊上的發現</strong><br>${escapeHtml(role.bring)}</p>
  `;
}

function renderScenes() {
  const tabs = document.getElementById("scene-tabs");
  const board = document.getElementById("scene-board");
  tabs.innerHTML = scenes
    .map(
      (scene, index) =>
        `<button type="button" role="tab" aria-selected="${index === currentScene}" data-i="${index}">0${index + 1} ${scene.tab}</button>`
    )
    .join("");
  tabs.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentScene = Number(btn.dataset.i);
      renderScenes();
    });
  });
  const scene = scenes[currentScene];
  board.innerHTML = `
    <div class="scene-visual">
      <img src="${scene.image}" alt="${scene.alt}">
      <div class="scene-label">Field note / ${scene.no} / 03</div>
    </div>
    <div class="scene-copy">
      <p class="field-note">Field note ${scene.no} ——</p>
      <p class="kicker">${scene.kicker}</p>
      <h3>${scene.title}</h3>
      <div class="scene-box"><strong>任務指示</strong><p>${scene.task}</p></div>
      <div class="scene-grid">
        <div><strong>帶上工具</strong><p>${scene.tools}</p></div>
        <div><strong>帶回線索</strong><p>${scene.clue}</p></div>
      </div>
      <p class="field-tip">Field tip　${scene.tip}</p>
    </div>
  `;
}

const TOTAL = 5 * 60;
let remaining = TOTAL;
let running = false;
let lastTick = 0;
let frame = 0;

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function drawTimer() {
  document.getElementById("timer-time").textContent = formatTime(remaining);
  const circle = document.getElementById("timer-progress");
  const used = ((TOTAL - remaining) / TOTAL) * 100;
  circle.setAttribute("stroke-dashoffset", String(-used));
  const toggle = document.getElementById("timer-toggle");
  toggle.textContent = running ? "暫停分享 →" : remaining === 0 ? "已結束" : "開始分享 →";
}

function loop(ts) {
  if (!running) return;
  if (!lastTick) lastTick = ts;
  const delta = (ts - lastTick) / 1000;
  lastTick = ts;
  remaining = Math.max(0, remaining - delta);
  drawTimer();
  if (remaining <= 0) {
    running = false;
    remaining = 0;
    drawTimer();
    return;
  }
  frame = requestAnimationFrame(loop);
}

if (document.getElementById("role-tabs")) renderRoles();
if (document.getElementById("scene-tabs")) renderScenes();
if (document.getElementById("timer-toggle") && document.getElementById("timer-time")) {
  drawTimer();
  document.getElementById("timer-toggle").addEventListener("click", () => {
    if (remaining <= 0) return;
    running = !running;
    lastTick = 0;
    drawTimer();
    if (running) frame = requestAnimationFrame(loop);
  });
  document.getElementById("timer-reset").addEventListener("click", () => {
    running = false;
    remaining = TOTAL;
    lastTick = 0;
    cancelAnimationFrame(frame);
    drawTimer();
  });
}
