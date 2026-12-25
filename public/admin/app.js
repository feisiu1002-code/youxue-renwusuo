import { api, escapeHtml, formatTime, logout, LEVEL_LABEL } from "/js/api.js";

const root = document.getElementById("app");
let state = null;
let currentView = "overview";
let selectedRouteCode = "";
const SHENZHEN_SERIES = "shenzhen-economy-history";
const SHENZHEN_NAME = "深圳經濟與歷史文化探索之旅 (2026/27)";
function tonggenRoutes() { return (state.routes || []).filter((r) => r.seriesSlug !== SHENZHEN_SERIES); }
function shenzhenRoutes() { return (state.routes || []).filter((r) => r.seriesSlug === SHENZHEN_SERIES); }
function routeSeriesView(code) { const r = (state.routes || []).find((x) => x.code === code); return r && r.seriesSlug === SHENZHEN_SERIES ? "shenzhen" : "routes"; }
const HK_VIEWS = ["hk", "module", "roles", "kit", "groups", "submissions", "feedback"];
const views = {
  overview: renderOverview,
  routes: renderRouteDirectory,
  shenzhen: renderShenzhenDirectory,
  route: renderSelectedRoute,
  hk: renderHkOverview,
  module: renderModule,
  roles: renderRoles,
  kit: renderKit,
  groups: renderGroups,
  submissions: renderSubmissions,
  feedback: renderFeedback,
  account: renderAccount,
  photos: renderPhotos,
};

init();

async function init() {
  try {
    const me = await api("/api/me");
    if (me.user?.portal !== "admin") {
      await api("/api/auth/logout", { method: "POST", body: {} });
      renderLogin();
      return;
    }
    document.title = "後台｜百利國際文化交流中心 - 遊學小任務";
    await reload();
    renderShell();
  } catch {
    renderLogin();
  }
}

function renderLogin() {
  document.title = "工作人員登入｜百利國際文化交流中心 - 遊學小任務";
  root.innerHTML = `
    <header class="quiet-header">
      <a class="brand" href="/">
        <img src="/img/brand-mark.svg" width="28" height="28" alt="">
        <span class="brand-text"><span class="brand-name">百利國際文化交流中心 - <br>遊學小任務</span><span class="brand-en">Fieldwork Learning Club</span></span>
      </a>
      <a href="/">返回首頁</a>
    </header>
    <div class="login-stage">
      <form class="login-card" id="login-form">
        <p class="index">百利國際文化交流中心 - 遊學小任務 · 職員入口</p>
        <p style="font-size:28px;margin:8px 0 0;color:var(--moss)">⛨</p>
        <h1>工作人員登入</h1>
        <p class="lede" style="max-width:none">這是本站的職員後台，用來管理同根同心交流線路入口，以及香港本地考察示範模組。請使用獲授權的職員帳號登入。</p>
        <div class="field"><label for="username">登入名稱</label><input id="username" name="username" type="text" autocomplete="username" required></div>
        <div class="field"><label for="password">密碼</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
        <button class="btn full-btn" type="submit">進入後台</button>
        <p class="error" id="error" hidden></p>
        <p style="margin:16px 0 0"><a class="link-plain" href="/">返回網站</a></p>
      </form>
    </div>`;
  document.getElementById("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = document.getElementById("error");
    error.hidden = true;
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: {
          portal: "admin",
          username: document.getElementById("username").value.trim(),
          password: document.getElementById("password").value,
        },
      });
      document.title = "後台｜百利國際文化交流中心 - 遊學小任務";
      await reload();
      renderShell();
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message;
    }
  });
}

async function reload() {
  state = await api("/api/admin/home");
}

function renderShell() {
  root.innerHTML = `
    <header class="quiet-header">
      <a class="brand" href="/">
        <img src="/img/brand-mark.svg" width="28" height="28" alt="">
        <span class="brand-text"><span class="brand-name">百利國際文化交流中心 - <br>遊學小任務</span><span class="brand-en">Staff desk</span></span>
      </a>
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <a href="/">返回首頁</a>
        <button class="btn ghost small" type="button" id="account-btn">帳戶設定</button>
        <span id="staff-display-name">${escapeHtml(state.user.displayName)}</span>
        <button class="btn ghost small" type="button" id="logout-btn">登出</button>
      </div>
    </header>
    <main class="wrap app-shell" style="padding-top:28px">
      <p class="lede" style="margin:0 0 16px;max-width:62ch">這是「百利國際文化交流中心 - 遊學小任務」的職員後台。先選系列，再用按鈕進入單一線路或示範模組；亦可進入照片管理上載與還原網站圖片。同根同心與香港本地考察的資料不要混用。</p>
      <nav class="app-nav" aria-label="後台系列">
        <button type="button" data-view="overview">後台總覽</button>
        <button type="button" data-view="routes">同根同心線路</button>
        <button type="button" data-view="shenzhen">深圳經濟與歷史文化探索之旅</button>
        <button type="button" data-view="hk">香港本地考察</button>
        <button type="button" data-view="photos">照片管理</button>
      </nav>
      <div id="panel"></div>
    </main>`;
  document.getElementById("account-btn").addEventListener("click", () => showView("account"));
  document.getElementById("logout-btn").addEventListener("click", async () => { await api("/api/auth/logout", { method: "POST", body: {} }); location.href = "/admin"; });
  document.querySelector(".app-shell").addEventListener("click", (event) => {
    const routeBtn = event.target.closest("[data-open-route]");
    if (routeBtn) {
      event.preventDefault();
      showView("route", routeBtn.dataset.openRoute);
      return;
    }
    const button = event.target.closest("[data-view]");
    if (!button) return;
    event.preventDefault();
    showView(button.dataset.view);
  });
  applyHash();
  window.addEventListener("hashchange", () => {
    applyHash();
    paintNav();
    views[currentView]();
  });
  paintNav();
  views[currentView]();
}

function applyHash() {
  const hash = String(location.hash || "").replace(/^#/, "");
  if (hash.startsWith("route/")) {
    currentView = "route";
    selectedRouteCode = decodeURIComponent(hash.slice(6));
    return;
  }
  if (hash === "shenzhen") {
    currentView = "shenzhen";
    selectedRouteCode = "";
    return;
  }
  if (hash === "routes") {
    currentView = "routes";
    selectedRouteCode = "";
    return;
  }
  if (hash === "account") {
    currentView = "account";
    return;
  }
  if (hash === "photos") {
    currentView = "photos";
    return;
  }
  if (HK_VIEWS.includes(hash)) {
    currentView = hash;
    return;
  }
  currentView = "overview";
  selectedRouteCode = "";
}

function showView(view, routeCode) {
  currentView = view;
  if (view === "route") selectedRouteCode = routeCode || selectedRouteCode;
  else if (view !== "route") selectedRouteCode = routeCode ? routeCode : selectedRouteCode;
  if (view === "route" && selectedRouteCode) {
    history.replaceState(null, "", `#route/${encodeURIComponent(selectedRouteCode)}`);
  } else {
    history.replaceState(null, "", `#${view}`);
  }
  paintNav();
  views[currentView]();
}

function paintNav() {
  const seriesView = currentView === "route" ? routeSeriesView(selectedRouteCode) : currentView === "overview" ? "overview" : currentView === "account" ? "" : currentView === "photos" ? "photos" : HK_VIEWS.includes(currentView) ? "hk" : currentView;
  document.querySelectorAll(".app-nav button").forEach((button) => {
    button.setAttribute("aria-current", button.dataset.view === seriesView ? "page" : "false");
  });
}

function staffCrumbs(items) {
  const parts = (items || []).map((item, index) => {
    const last = index === items.length - 1;
    if (last || !item.view) {
      return `<li><span aria-current="page">${escapeHtml(item.label)}</span></li>`;
    }
    const routeAttr = item.route ? ` data-open-route="${escapeHtml(item.route)}"` : "";
    const viewAttr = item.view ? ` data-view="${escapeHtml(item.view)}"` : "";
    return `<li><button type="button" class="crumb-link"${viewAttr}${routeAttr}>${escapeHtml(item.label)}</button></li>`;
  });
  return `<nav class="breadcrumbs" aria-label="麵包屑"><ol>${parts.join('<li class="breadcrumbs-sep" aria-hidden="true">＞</li>')}</ol></nav>`;
}

function routeListHtml(routes) {
  if (!routes.length) return "<p>尚未載入線路。</p>";
  return `<div class="staff-route-list">${routes
    .map(
      (route) => `
      <article class="staff-route-card">
        <span class="route-card-code">${escapeHtml(route.code)}</span>
        <strong>${escapeHtml(route.title)}</strong>
        <span class="footer-note">${escapeHtml(route.badge || [route.codeLabel || route.code, route.place, route.duration].filter(Boolean).join(" · "))}　·　對象：${escapeHtml(route.audience || "")}</span>
        <button class="btn small" type="button" data-open-route="${escapeHtml(route.code)}">進入本線路 <span aria-hidden="true">→</span></button>
      </article>`
    )
    .join("")}</div>`;
}


function renderAccount() {
  const user = state.user;
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { label: "帳戶設定" }])}
    <p class="kicker">帳戶設定</p>
    <h2>更改登入名稱或密碼。</h2>
    <p class="lede">可只更改登入名稱、只更改密碼，或一次過更改兩項。任何更改均須輸入目前的密碼。登入名稱須為 3 至 32 個字元，不可包含空格。新密碼至少須有 8 個字元；如不更改密碼，請將新密碼欄位留空。</p>
    <form class="card route-edit-card" id="account-form" style="max-width:32rem">
      <div class="field">
        <label for="account-username">登入名稱</label>
        <input id="account-username" name="username" type="text" autocomplete="username" required minlength="3" maxlength="32" value="${escapeHtml(user.username || "")}">
      </div>
      <div class="field">
        <label for="account-current-password">目前密碼</label>
        <input id="account-current-password" name="currentPassword" type="password" autocomplete="current-password" required>
      </div>
      <div class="field">
        <label for="account-new-password">新密碼（如不更改請留空）</label>
        <input id="account-new-password" name="newPassword" type="password" autocomplete="new-password" minlength="8">
      </div>
      <div class="field">
        <label for="account-confirm-password">確認新密碼</label>
        <input id="account-confirm-password" name="confirmPassword" type="password" autocomplete="new-password" minlength="8">
      </div>
      <button class="btn" type="submit">儲存變更</button>
      <p class="okmsg" id="account-success" hidden></p>
      <p class="error" id="account-error" hidden></p>
    </form>`;
  document.getElementById("account-form").addEventListener("submit", submitAccountForm);
}

async function submitAccountForm(event) {
  event.preventDefault();
  const success = document.getElementById("account-success");
  const error = document.getElementById("account-error");
  const usernameInput = document.getElementById("account-username");
  const currentInput = document.getElementById("account-current-password");
  const newInput = document.getElementById("account-new-password");
  const confirmInput = document.getElementById("account-confirm-password");
  success.hidden = true;
  error.hidden = true;

  const username = usernameInput.value.trim();
  const currentPassword = currentInput.value;
  const newPassword = newInput.value;
  const confirmPassword = confirmInput.value;

  if (!currentPassword) {
    error.hidden = false;
    error.textContent = "請輸入目前的密碼。";
    return;
  }
  if (!username) {
    error.hidden = false;
    error.textContent = "請填寫登入名稱。";
    return;
  }
  if (username.length < 3 || username.length > 32) {
    error.hidden = false;
    error.textContent = "登入名稱須為 3 至 32 個字元。";
    return;
  }
  if (/\s/.test(username)) {
    error.hidden = false;
    error.textContent = "登入名稱不可包含空格。";
    return;
  }
  if (newPassword || confirmPassword) {
    if (!newPassword) {
      error.hidden = false;
      error.textContent = "請輸入新密碼。";
      return;
    }
    if (newPassword.length < 8) {
      error.hidden = false;
      error.textContent = "新密碼至少須有 8 個字元。";
      return;
    }
    if (newPassword !== confirmPassword) {
      error.hidden = false;
      error.textContent = "兩次輸入的新密碼不一致。";
      return;
    }
  }
  const usernameUnchanged = username === (state.user.username || "");
  if (usernameUnchanged && !newPassword) {
    error.hidden = false;
    error.textContent = "請填寫新的登入名稱或新密碼。";
    return;
  }

  const body = { currentPassword, username };
  if (newPassword) body.newPassword = newPassword;

  try {
    const result = await api("/api/admin/account", { method: "PUT", body });
    if (result.user) state.user = result.user;
    currentInput.value = "";
    newInput.value = "";
    confirmInput.value = "";
    usernameInput.value = state.user.username || username;
    const nameEl = document.getElementById("staff-display-name");
    if (nameEl) nameEl.textContent = state.user.displayName || "";
    success.hidden = false;
    success.textContent = result.message || "帳戶資料已更新。";
  } catch (err) {
    error.hidden = false;
    error.textContent = err.message || "帳戶未能更新，請再試一次。";
  }
}

function renderOverview() {
  const routes = tonggenRoutes();
  const szRoutes = shenzhenRoutes();
  panel().innerHTML = `
    ${staffCrumbs([{ label: "後台總覽" }])}
    <p class="kicker">職員後台</p>
    <h2>選擇系列，再進入線路。</h2>
    <p class="lede">下面先列出系列，再列出同根同心的線路。按「進入本線路」只開啟該線路的編輯頁，不會在同一頁展開全部線路內容。</p>
    <section class="staff-series-block">
      <p class="kicker">同根同心─香港初中及高小學生內地交流計劃</p>
      <p class="footer-note">共 ${routes.length} 條線路。</p>
      ${routeListHtml(routes)}
    </section>
    <section class="staff-series-block">
      <p class="kicker">「薪火相傳」平台系列：${escapeHtml(SHENZHEN_NAME)}</p>
      <p class="footer-note">共 ${szRoutes.length} 個行程。</p>
      ${routeListHtml(szRoutes)}
    </section>
    <section class="staff-series-block">
      <p class="kicker">香港本地考察</p>
      <p class="lede">示範模組、角色卡、工具、隊伍代碼與提交屬於此系列，不是同根同心的十三條線路。</p>
      <p><button class="btn" type="button" data-view="hk">進入香港考察示範模組 <span aria-hidden="true">→</span></button></p>
    </section>
    <section class="staff-series-block">
      <p class="kicker">照片管理</p>
      <p class="lede">可上載新照片，替換首頁主視覺、系列頁圖，以及各線路學習頁／遊戲頁的參訪點圖。可預覽與還原原本圖片。</p>
      <p><button class="btn" type="button" data-view="photos">前往照片管理 <span aria-hidden="true">→</span></button></p>
    </section>
    <section class="staff-series-block">
      <p class="kicker">帳戶設定</p>
      <p class="lede">登入後可更改本職員帳號的登入名稱與密碼。任何更改均須輸入目前的密碼。</p>
      <p><button class="btn" type="button" data-view="account">前往帳戶設定 <span aria-hidden="true">→</span></button></p>
    </section>`;
}

function renderShenzhenDirectory() {
  const routes = shenzhenRoutes();
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { label: "深圳經濟與歷史文化探索之旅" }])}
    <p class="series-chip">所屬系列：${escapeHtml(SHENZHEN_NAME)}</p>
    <p class="kicker">「薪火相傳」平台系列</p>
    <h2>選擇要編輯的行程。</h2>
    <p class="lede">按「進入本線路」只開啟該行程的編輯頁。此系列與同根同心線路分開。</p>
    ${routeListHtml(routes)}
    <p class="footer-note">共 ${routes.length} 個行程。</p>`;
}

function renderRouteDirectory() {
  const routes = tonggenRoutes();
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { label: "同根同心" }])}
    <p class="series-chip">所屬系列：同根同心內地交流計劃</p>
    <p class="kicker">同根同心線路</p>
    <h2>選擇要編輯的線路。</h2>
    <p class="lede">按「進入本線路」只開啟該線路的編輯頁。</p>
    ${routeListHtml(routes)}
    <p class="footer-note">共 ${routes.length} 條線路。</p>`;
}

function renderHkOverview() {
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { label: "香港本地考察" }])}
    <p class="series-chip">所屬系列：香港本地考察（示範模組）</p>
    <p class="kicker">香港本地考察</p>
    <h2>進入示範模組的各項工具。</h2>
    <p class="lede">此系列與同根同心線路分開。隊伍代碼與示範角色不能用在十三條內地交流線路上。</p>
    <div class="staff-route-list">
      <article class="staff-route-card"><strong>示範模組</strong><span class="footer-note">名稱、說明與一日流程</span><button class="btn small" type="button" data-view="module">進入 <span aria-hidden="true">→</span></button></article>
      <article class="staff-route-card"><strong>角色卡</strong><span class="footer-note">示範模組角色</span><button class="btn small" type="button" data-view="roles">進入 <span aria-hidden="true">→</span></button></article>
      <article class="staff-route-card"><strong>任務與工具</strong><span class="footer-note">示範模組工具包與任務</span><button class="btn small" type="button" data-view="kit">進入 <span aria-hidden="true">→</span></button></article>
      <article class="staff-route-card"><strong>組別／隊伍代碼</strong><span class="footer-note">示範隊伍代碼</span><button class="btn small" type="button" data-view="groups">進入 <span aria-hidden="true">→</span></button></article>
      <article class="staff-route-card"><strong>隊伍提交</strong><span class="footer-note">示範隊伍成果</span><button class="btn small" type="button" data-view="submissions">進入 <span aria-hidden="true">→</span></button></article>
      <article class="staff-route-card"><strong>論壇回饋</strong><span class="footer-note">示範論壇回饋</span><button class="btn small" type="button" data-view="feedback">進入 <span aria-hidden="true">→</span></button></article>
    </div>`;
}

function hkChrome(title) {
  return `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { view: "hk", label: "香港本地考察" }, { label: title }])}
    <p class="series-chip">所屬系列：香港本地考察（示範模組）</p>
    <p><button class="link-plain" type="button" data-view="hk">← 返回香港本地考察</button></p>`;
}

function panel() { return document.getElementById("panel"); }


const METHOD_TECH_ELEMENT = "請以數碼方式（相片或文字筆記）記錄觀察。";

function formatShareTime(iso) {
  return formatTime(iso);
}

function answerListHtml(answers) {
  const items = answers || [];
  if (!items.length) {
    return `<p class="footer-note">尚未有隊伍在此線路提交分享。</p>`;
  }
  return items
    .map(
      (item) => `
        <article class="route-answer-item" data-answer-id="${escapeHtml(item.id)}">
          <p><strong>${escapeHtml(item.displayName)}</strong>　<span class="footer-note">${escapeHtml(item.visitPoint || "本線路觀察")}　${escapeHtml(formatShareTime(item.createdAt))}</span></p>
          <p>${escapeHtml(item.body)}</p>
          <button class="btn ghost small" type="button" data-delete-answer>刪除這則分享</button>
        </article>`
    )
    .join("");
}

function taskEditorHtml(task = {}) {
  return `
        <div class="task-edit">
          <div class="route-edit-grid">
            <div class="field"><label>參訪點</label><input type="text" name="visitPoint" value="${escapeHtml(task.visitPoint || "")}" required placeholder="參訪點名稱"></div>
          </div>
          <div class="field"><label>任務指示</label><textarea name="taskText" style="min-height:90px">${escapeHtml(task.taskText || "")}</textarea></div>
          <div class="field"><label>建議學習重點（一行一項）</label><textarea name="learningPoints" style="min-height:90px">${escapeHtml((task.learningPoints || []).join("\n"))}</textarea></div>
          <div class="field"><label>創新科技元素</label><textarea name="techElement" style="min-height:70px">${escapeHtml(task.techElement || "")}</textarea></div>
          <div class="route-edit-grid">
            <div class="field"><label>圖片路徑</label><input type="text" name="photoSrc" value="${escapeHtml(task.photoSrc || "")}" placeholder="例如：/img/routes/n1-gugong.jpg"></div>
            <div class="field"><label>出處說明</label><input type="text" name="photoCredit" value="${escapeHtml(task.photoCredit || "")}" placeholder="顯示在圖片下方的出處"></div>
          </div>
          <div class="media-inline" data-task-media="${escapeHtml(String(task.id || ""))}">
            ${task.photoSrc ? `<img class="media-inline-thumb" src="${escapeHtml(task.photoSrc)}" alt="">` : '<div class="media-inline-thumb media-inline-empty">未有圖</div>'}
            <div class="media-inline-actions">
              <label class="btn ghost small media-file-label">上載新圖<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-task-upload="${escapeHtml(String(task.id || ""))}"></label>
              <button class="btn ghost small" type="button" data-task-restore="${escapeHtml(String(task.id || ""))}" ${String(task.photoSrc || "").startsWith("/media/u/") ? "" : "hidden"}>還原原本圖</button>
              <span class="footer-note">JPEG／PNG／WebP，上限 5MB。可先換圖再儲存線路文案。</span>
            </div>
            <p class="okmsg" hidden data-task-media-ok></p>
            <p class="error" hidden data-task-media-err></p>
          </div>
          <input type="hidden" name="photoAlt" value="${escapeHtml(task.photoAlt || "")}">
          <input type="hidden" name="photoKind" value="${escapeHtml(task.photoKind || "")}">
          <input type="hidden" name="photoSourceUrl" value="${escapeHtml(task.photoSourceUrl || "")}">
          <input type="hidden" name="photoLicenseUrl" value="${escapeHtml(task.photoLicenseUrl || "")}">
          <div class="route-edit-grid">
            <div class="field"><label>選項組別（同一組即為「選一」）</label><input type="text" name="alternativeGroup" value="${escapeHtml(task.alternativeGroup || "")}" placeholder="例如：G1-D1-PM"></div>
            <div class="field"><label>選項標籤</label><input type="text" name="alternativeLabel" value="${escapeHtml(task.alternativeLabel || "")}" placeholder="例如：選項一"></div>
          </div>
          <button class="btn ghost small" type="button" data-remove-task>移除此任務</button>
        </div>`;
}

function collectRouteTasks(form) {
  return [...form.querySelectorAll(".task-edit")].map((block, index) => ({
    dayLabel: "",
    visitPoint: block.querySelector('[name="visitPoint"]').value.trim(),
    taskText: block.querySelector('[name="taskText"]').value,
    learningPoints: String(block.querySelector('[name="learningPoints"]').value || "")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
    alternativeGroup: block.querySelector('[name="alternativeGroup"]').value.trim(),
    alternativeLabel: block.querySelector('[name="alternativeLabel"]').value.trim(),
    techElement: block.querySelector('[name="techElement"]').value,
    photoSrc: block.querySelector('[name="photoSrc"]').value.trim(),
    photoCredit: block.querySelector('[name="photoCredit"]').value,
    photoAlt: block.querySelector('[name="photoAlt"]').value,
    photoKind: block.querySelector('[name="photoKind"]').value.trim(),
    photoSourceUrl: block.querySelector('[name="photoSourceUrl"]').value.trim(),
    photoLicenseUrl: block.querySelector('[name="photoLicenseUrl"]').value.trim(),
    sortOrder: index + 1,
  }));
}

function roleEditorHtml(role = {}) {
  return `
        <div class="task-edit" data-role-edit>
          <input type="hidden" name="roleKey" value="${escapeHtml(role.key || "")}">
          <input type="hidden" name="roleTone" value="${escapeHtml(role.tone || "")}">
          <input type="hidden" name="roleIcon" value="${escapeHtml(role.icon || "")}">
          <div class="route-edit-grid">
            <div class="field"><label>角色名稱</label><input type="text" name="roleName" value="${escapeHtml(role.name || "")}" required placeholder="例如：濕地生態觀察員"></div>
            <div class="field"><label>簡短說明</label><input type="text" name="roleBrief" value="${escapeHtml(role.brief || "")}" placeholder="一句話說明這個角色"></div>
          </div>
          <div class="field"><label>工具行</label><input type="text" name="roleTools" value="${escapeHtml(role.tools || "")}" placeholder="例如：觀察卡 × 筆記本"></div>
          <div class="field"><label>你的任務</label><textarea name="roleMission" style="min-height:90px">${escapeHtml(role.mission || "")}</textarea></div>
          <div class="field"><label>帶回隊上的發現</label><textarea name="roleBring" style="min-height:70px">${escapeHtml(role.bring || "")}</textarea></div>
          <div class="field"><label>創新科技元素</label><textarea name="roleTechElement" style="min-height:70px">${escapeHtml(role.techElement || "")}</textarea></div>
          <button class="btn ghost small" type="button" data-remove-role>移除此角色卡</button>
        </div>`;
}

function collectRouteRoles(form) {
  return [...form.querySelectorAll("[data-role-edit]")].map((block, index) => ({
    key: block.querySelector('[name="roleKey"]').value.trim(),
    name: block.querySelector('[name="roleName"]').value.trim(),
    brief: block.querySelector('[name="roleBrief"]').value,
    tools: block.querySelector('[name="roleTools"]').value,
    mission: block.querySelector('[name="roleMission"]').value,
    bring: block.querySelector('[name="roleBring"]').value,
    techElement: block.querySelector('[name="roleTechElement"]').value,
    tone: block.querySelector('[name="roleTone"]').value.trim(),
    icon: block.querySelector('[name="roleIcon"]').value.trim(),
    sortOrder: index + 1,
  }));
}

function routeEditorForm(route) {
  const tasks = (route.tasks || []).map((item) => taskEditorHtml(item)).join("");
  const roles = (route.roles || []).map((item) => roleEditorHtml(item)).join("");
  return `
      <form class="card route-edit-card" data-code="${escapeHtml(route.code)}">
        <h3>${escapeHtml(route.code)}　${escapeHtml(route.title)}</h3>
        <p class="footer-note">入口路徑（不能更改）：<code>${escapeHtml(route.path)}</code>　<a href="${escapeHtml(route.path)}" target="_blank" rel="noopener">開啟入口</a>　·　<a href="${escapeHtml(route.learnPath)}" target="_blank" rel="noopener">開啟任務學習頁</a></p>
        <div class="field"><label>線路名稱</label><input type="text" name="title" value="${escapeHtml(route.title)}" required></div>
        <div class="route-edit-grid">
          <div class="field"><label>顯示編號</label><input type="text" name="codeLabel" value="${escapeHtml(route.codeLabel || route.code)}" placeholder="例如：G1A / G1B"></div>
          <div class="field"><label>地點</label><input type="text" name="place" value="${escapeHtml(route.place)}"></div>
          <div class="field"><label>行程日數</label><input type="text" name="duration" value="${escapeHtml(route.duration)}"></div>
          <div class="field"><label>對象</label><input type="text" name="audience" value="${escapeHtml(route.audience)}"></div>
        </div>
        <div class="field"><label>備註</label><textarea name="note">${escapeHtml(route.note || "")}</textarea></div>
        <div class="field"><label>學習目標（一行一項）</label><textarea name="objectives" style="min-height:140px">${escapeHtml((route.objectives || []).join("\n"))}</textarea></div>
        <div class="route-task-editor">
          <h4>本線路學習任務</h4>
          <p class="footer-note">可修改參訪點、任務指示、學習重點、「創新科技元素」，以及任務圖片路徑與出處說明。同一選項組別的任務會在學習頁顯示為「由學校選一」。儲存後，該線路的任務學習頁會同步更新。重新啟動服務時，不會覆蓋已儲存的文案或已填寫的圖片路徑。</p>
          <div class="task-edit-list">${tasks}</div>
          <button class="btn ghost small" type="button" data-add-task>新增任務</button>
        </div>
        <div class="route-task-editor route-role-editor">
          <h4>本線路角色卡</h4>
          <p class="footer-note">可修改角色名稱、簡短說明、工具行、任務指示、「帶回隊上的發現」與「創新科技元素」。儲存後，該線路的任務學習頁角色卡會同步更新。角色任務應只使用本線路的參訪點與建議學習重點；由學校選一的地點請以選項方式寫出。重新啟動服務時，不會覆蓋已儲存的文案。</p>
          <div class="role-edit-list">${roles}</div>
          <button class="btn ghost small" type="button" data-add-role>新增角色卡</button>
        </div>
        <button class="btn small" type="submit">儲存</button>
        <p class="okmsg" hidden></p><p class="error" hidden></p>
      </form>`;
}

function bindRouteEditor(form) {
  bindTaskMediaControls(form);
  form.addEventListener("click", (event) => {
    if (event.target.closest("[data-add-task]")) {
      event.preventDefault();
      form.querySelector(".task-edit-list").insertAdjacentHTML("beforeend", taskEditorHtml({ techElement: METHOD_TECH_ELEMENT }));
    }
    if (event.target.closest("[data-add-role]")) {
      event.preventDefault();
      form.querySelector(".role-edit-list").insertAdjacentHTML("beforeend", roleEditorHtml({ techElement: METHOD_TECH_ELEMENT }));
    }
    const removeTask = event.target.closest("[data-remove-task]");
    if (removeTask) {
      event.preventDefault();
      removeTask.closest(".task-edit")?.remove();
    }
    const removeRole = event.target.closest("[data-remove-role]");
    if (removeRole) {
      event.preventDefault();
      removeRole.closest("[data-role-edit]")?.remove();
    }
    const deleteAnswer = event.target.closest("[data-delete-answer]");
    if (deleteAnswer) {
      event.preventDefault();
      const card = deleteAnswer.closest("[data-answer-id]");
      const id = card?.dataset.answerId;
      if (!id) return;
      deleteAnswer.disabled = true;
      api(`/api/admin/route-answers/${encodeURIComponent(id)}`, { method: "DELETE" })
        .then(() => {
          const list = state.routes || [];
          const route = list.find((row) => row.code === form.dataset.code);
          if (route) {
            route.answers = (route.answers || []).filter((item) => String(item.id) !== String(id));
            const holder = form.querySelector("[data-answer-list]");
            if (holder) holder.innerHTML = answerListHtml(route.answers);
          } else {
            card.remove();
          }
        })
        .catch((error) => {
          deleteAnswer.disabled = false;
          const err = form.querySelector(".error");
          err.hidden = false;
          err.textContent = error.message;
        });
    }
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ok = form.querySelector(".okmsg");
    const err = form.querySelector(".error");
    ok.hidden = true;
    err.hidden = true;
    const body = {
      title: form.querySelector('[name="title"]').value,
      codeLabel: form.querySelector('[name="codeLabel"]').value,
      place: form.querySelector('[name="place"]').value,
      duration: form.querySelector('[name="duration"]').value,
      audience: form.querySelector('[name="audience"]').value,
      note: form.querySelector('[name="note"]').value,
      objectives: String(form.querySelector('[name="objectives"]').value || "")
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      tasks: collectRouteTasks(form),
      roles: collectRouteRoles(form),
    };
    try {
      const result = await api(`/api/admin/routes/${encodeURIComponent(form.dataset.code)}`, {
        method: "PUT",
        body,
      });
      const list = state.routes || [];
      const i = list.findIndex((row) => row.code === result.route.code);
      const previousAnswers = i >= 0 ? list[i].answers : [];
      const saved = { ...result.route, answers: previousAnswers };
      if (i >= 0) list[i] = saved;
      else list.push(saved);
      state.routes = list;
      ok.hidden = false;
      ok.textContent = "已儲存。";
    } catch (error) {
      err.hidden = false;
      err.textContent = error.message;
    }
  });
}

function renderSelectedRoute() {
  const routes = state.routes || [];
  const route = routes.find((row) => row.code === selectedRouteCode);
  const isSz = Boolean(route && route.seriesSlug === SHENZHEN_SERIES);
  const seriesView = isSz ? "shenzhen" : "routes";
  const seriesLabel = isSz ? "深圳經濟與歷史文化探索之旅" : "同根同心";
  const seriesName = isSz ? SHENZHEN_NAME : "同根同心內地交流計劃";
  if (!route) {
    panel().innerHTML = `
      ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { view: "routes", label: "同根同心" }, { label: "找不到這條線路" }])}
      <h2>找不到這條線路。</h2>
      <p><button class="btn" type="button" data-view="routes">返回同根同心線路</button></p>`;
    return;
  }
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { view: seriesView, label: seriesLabel }, { label: `${route.place || ""} ${route.code}`.trim() }])}
    <p class="series-chip">所屬系列：${escapeHtml(seriesName)}</p>
    <p><button class="link-plain" type="button" data-view="${seriesView}">← 返回${isSz ? "本系列行程" : "同根同心線路"}</button></p>
    <p class="kicker">編輯本線路</p>
    <h2>${escapeHtml(route.code)}　${escapeHtml(route.title)}</h2>
    <p class="lede">此頁只編輯這一條線路。儲存後，該線路的公開入口與任務學習頁會同步更新。入口路徑不能更改，以免公開網址失效。</p>
    <p class="staff-preview-links"><a class="btn ghost small" href="${escapeHtml(route.learnPath || route.path || "#")}" target="_blank" rel="noopener">預覽公開學習頁</a> <a class="btn ghost small" href="${escapeHtml(route.gamePath || "#")}" target="_blank" rel="noopener">預覽遊戲頁</a> <button class="btn ghost small" type="button" data-view="photos">開啟照片管理</button></p>
    ${routeEditorForm(route)}`;
  bindRouteEditor(panel().querySelector("form[data-code]"));
}

function renderGroups() {
  const rows = state.groups
    .map(
      (group) => `
      <form class="card" data-id="${group.id}">
        <div class="field"><label>組別名稱</label><input name="name" value="${escapeHtml(group.name)}" required></div>
        <div class="field"><label>隊伍代碼</label><input name="teamCode" value="${escapeHtml(group.teamCode || "")}" required></div>
        <p class="footer-note">目前 ${group.members.length} 名示範學生紀錄仍保留在資料庫，隊伍入口只憑代碼進入，不要求個人帳戶。</p>
        <button class="btn small" type="submit">儲存</button>
        <p class="okmsg" hidden></p><p class="error" hidden></p>
      </form>`
    )
    .join("");
  panel().innerHTML = `
    ${hkChrome("組別／隊伍代碼")}
    <p class="kicker">後台</p>
    <h2>組別與隊伍代碼</h2>
    <p class="lede">隊伍入口只輸入代碼。修改代碼後，學生須用新代碼進入。</p>
    <div class="stack">${rows}</div>
    <form class="card" id="new-group" style="margin-top:16px">
      <h3>新增組別</h3>
      <div class="field"><label>組別名稱</label><input name="name" required></div>
      <div class="field"><label>隊伍代碼</label><input name="teamCode" placeholder="例如：BL-NEW"></div>
      <button class="btn small" type="submit">新增</button>
      <p class="error" hidden></p>
    </form>`;
  panel().querySelectorAll("form[data-id]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(form).entries());
      try {
        const result = await api(`/api/admin/groups/${form.dataset.id}`, { method: "PUT", body });
        state.groups = result.groups;
        form.querySelector(".okmsg").hidden = false;
        form.querySelector(".okmsg").textContent = "已儲存。";
        form.querySelector(".error").hidden = true;
      } catch (err) {
        form.querySelector(".error").hidden = false;
        form.querySelector(".error").textContent = err.message;
      }
    });
  });
  document.getElementById("new-group").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const result = await api("/api/admin/groups", { method: "POST", body: Object.fromEntries(new FormData(form).entries()) });
      state.groups = result.groups;
      renderGroups();
    } catch (err) {
      form.querySelector(".error").hidden = false;
      form.querySelector(".error").textContent = err.message;
    }
  });
}

function linesValue(list) { return (list || []).join("\n"); }
function parseLines(text) { return String(text || "").split("\n").map((s) => s.trim()).filter(Boolean); }
function parseSteps(text) {
  return String(text || "").split("\n\n").map((block) => {
    const lines = block.trim().split("\n");
    return { title: lines[0] || "", detail: lines.slice(1).join("\n") };
  }).filter((s) => s.title);
}

function renderModule() {
  const m = state.module;
  const flowText = (m.dayFlow || []).map((s) => `${s.title}\n${s.detail}`).join("\n\n");
  panel().innerHTML = `
    ${hkChrome("示範模組")}
    <p class="kicker">後台</p>
    <h2>編輯示範模組</h2>
    <form class="card stack" id="module-form">
      <div class="field"><label>模組名稱</label><input id="title" value="${escapeHtml(m.title)}" required></div>
      <div class="field"><label>說明</label><textarea id="subtitle">${escapeHtml(m.subtitle)}</textarea></div>
      <div class="field"><label>核心理念</label><textarea id="concept">${escapeHtml(m.conceptText)}</textarea></div>
      <div class="field"><label>引言</label><textarea id="intro">${escapeHtml(m.intro)}</textarea></div>
      <div class="field"><label>一日流程（段與段空一行，首行為標題）</label><textarea id="dayFlow" style="min-height:180px">${escapeHtml(flowText)}</textarea></div>
      <div class="field"><label>現場守則（一行一項）</label><textarea id="rules">${escapeHtml(linesValue(m.fieldRules))}</textarea></div>
      <button class="btn" type="submit">儲存模組</button>
      <p class="okmsg" id="ok" hidden></p><p class="error" id="err" hidden></p>
    </form>`;
  document.getElementById("module-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const result = await api("/api/admin/module", {
        method: "PUT",
        body: {
          title: document.getElementById("title").value,
          subtitle: document.getElementById("subtitle").value,
          conceptText: document.getElementById("concept").value,
          intro: document.getElementById("intro").value,
          dayFlow: parseSteps(document.getElementById("dayFlow").value),
          fieldRules: parseLines(document.getElementById("rules").value),
        },
      });
      state.module = result.module;
      document.getElementById("ok").hidden = false;
      document.getElementById("ok").textContent = "已儲存。隊伍端重新載入後即會看到更新。";
    } catch (err) {
      document.getElementById("err").hidden = false;
      document.getElementById("err").textContent = err.message;
    }
  });
}

function renderRoles() {
  panel().innerHTML = `${hkChrome("角色卡")}<p class="kicker">後台</p><h2>編輯角色卡</h2><div class="stack">${state.module.roles
    .map((role) => `
      <form class="card stack" data-id="${role.id}">
        <h3>${escapeHtml(role.name)}</h3>
        <div class="field"><label>角色名稱</label><input name="name" value="${escapeHtml(role.name)}" required></div>
        <div class="field"><label>使命</label><textarea name="mission">${escapeHtml(role.mission)}</textarea></div>
        <div class="field"><label>考察重點</label><textarea name="focus">${escapeHtml(role.focus)}</textarea></div>
        <div class="field"><label>要收集的素材</label><textarea name="collect">${escapeHtml(role.collect)}</textarea></div>
        <div class="field"><label>晚間成果</label><textarea name="deliverable">${escapeHtml(role.deliverable)}</textarea></div>
        <div class="field"><label>工具</label><textarea name="tools">${escapeHtml(role.tools)}</textarea></div>
        <div class="field"><label>現場提示</label><textarea name="tip">${escapeHtml(role.tip)}</textarea></div>
        <button class="btn small" type="submit">儲存</button>
        <p class="okmsg" hidden></p><p class="error" hidden></p>
      </form>`).join("")}</div>`;
  panel().querySelectorAll("form[data-id]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const result = await api(`/api/admin/roles/${form.dataset.id}`, { method: "PUT", body: Object.fromEntries(new FormData(form).entries()) });
        const i = state.module.roles.findIndex((r) => r.id === result.role.id);
        if (i >= 0) state.module.roles[i] = result.role;
        form.querySelector(".okmsg").hidden = false;
        form.querySelector(".okmsg").textContent = "已儲存此角色卡。";
      } catch (err) {
        form.querySelector(".error").hidden = false;
        form.querySelector(".error").textContent = err.message;
      }
    });
  });
}

function renderKit() {
  const taskForms = state.module.tasks.map((task) => `
    <form class="card" data-task="${task.id}">
      <div class="field"><label>任務標題</label><input name="title" value="${escapeHtml(task.title)}" required></div>
      <div class="field"><label>對應角色鍵值</label><input name="roleKey" value="${escapeHtml(task.roleKey)}"></div>
      <div class="field"><label>說明</label><textarea name="detail">${escapeHtml(task.detail)}</textarea></div>
      <button class="btn small" type="submit">儲存</button>
      <p class="okmsg" hidden></p><p class="error" hidden></p>
    </form>`).join("");
  const toolForms = state.module.tools.map((tool) => `
    <form class="card" data-tool="${tool.id}">
      <div class="field"><label>工具</label><input name="name" value="${escapeHtml(tool.name)}" required></div>
      <div class="field"><label>使用者</label><input name="users" value="${escapeHtml(tool.users)}"></div>
      <div class="field"><label>用法</label><textarea name="usage">${escapeHtml(tool.usage)}</textarea></div>
      <button class="btn small" type="submit">儲存</button>
      <p class="okmsg" hidden></p><p class="error" hidden></p>
    </form>`).join("");
  panel().innerHTML = `${hkChrome("任務與工具")}<p class="kicker">後台</p><h2>工具包與任務</h2><h3>工具</h3><div class="stack">${toolForms}</div><h3 style="margin-top:24px">任務</h3><div class="stack">${taskForms}</div>`;
  bindSave("form[data-tool]", (id) => `/api/admin/tools/${id}`, "tool", "tools", "tool");
  bindSave("form[data-task]", (id) => `/api/admin/tasks/${id}`, "task", "tasks", "task");
}

function bindSave(sel, urlFor, key, list, dataKey) {
  panel().querySelectorAll(sel).forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const result = await api(urlFor(form.dataset[dataKey]), { method: "PUT", body: Object.fromEntries(new FormData(form).entries()) });
        const item = result[key];
        const i = state.module[list].findIndex((row) => row.id === item.id);
        if (i >= 0) state.module[list][i] = item;
        form.querySelector(".okmsg").hidden = false;
        form.querySelector(".okmsg").textContent = "已儲存。";
      } catch (err) {
        form.querySelector(".error").hidden = false;
        form.querySelector(".error").textContent = err.message;
      }
    });
  });
}

function renderSubmissions() {
  const { notes, reports } = state.submissions;
  const roleName = (key) => state.module.roles.find((r) => r.key === key)?.name || key;
  const noteRows = notes
    .filter((n) => n.body?.trim())
    .map((n) => `<tr><td>${escapeHtml(n.groupName)}／${escapeHtml(roleName(n.roleKey))}</td><td>${escapeHtml(n.taskTitle)}</td><td>${escapeHtml(n.body)}</td><td>${escapeHtml(formatTime(n.updatedAt))}</td></tr>`)
    .join("");
  const reportBlocks = (reports || [])
    .map((report) => {
      const ev = Object.entries(report.evidence || {})
        .map(([key, text]) => `<p><strong>${escapeHtml(roleName(key))}</strong><br>${escapeHtml(text || "（尚未填寫）")}</p>`)
        .join("");
      return `<article class="card"><h3>${escapeHtml(report.groupName)}</h3><p class="footer-note">${report.submittedAt ? "已提交　" + formatTime(report.submittedAt) : "尚未提交"}</p><p><strong>開場</strong><br>${escapeHtml(report.opening || "（尚未填寫）")}</p>${ev}<p><strong>結論</strong><br>${escapeHtml(report.conclusion || "（尚未填寫）")}</p></article>`;
    })
    .join("");
  panel().innerHTML = `
    ${hkChrome("隊伍提交")}
    <p class="kicker">後台</p>
    <h2>隊伍提交</h2>
    <p class="lede">資料來自隊伍入口的觀察紀錄與匯報稿。</p>
    <p><button class="btn ghost small" type="button" id="refresh">重新載入</button></p>
    <div class="card" style="overflow:auto"><table class="data"><thead><tr><th>隊伍／角色</th><th>任務</th><th>內容</th><th>更新</th></tr></thead><tbody>${noteRows || `<tr><td colspan="4">尚未有紀錄。</td></tr>`}</tbody></table></div>
    <div class="stack" style="margin-top:20px">${reportBlocks || `<p class="footer-note">尚未有匯報稿。</p>`}</div>`;
  document.getElementById("refresh").addEventListener("click", async () => {
    state.submissions = await api("/api/admin/submissions");
    renderSubmissions();
  });
}

function renderFeedback() {
  const fbMap = Object.fromEntries((state.submissions.feedback || []).map((row) => [row.groupId, row]));
  const blocks = state.groups.map((group) => {
    const fb = fbMap[group.id];
    const options = ["supplement", "met", "excellent"]
      .map((level) => `<label style="margin-right:14px"><input type="radio" name="level-${group.id}" value="${level}" ${fb?.level === level ? "checked" : ""}> ${LEVEL_LABEL[level]}</label>`)
      .join("");
    return `<form class="card" data-id="${group.id}">
      <h3>${escapeHtml(group.name)} <span class="footer-note">${escapeHtml(group.teamCode || "")}</span></h3>
      <div class="field"><label>回饋層次</label><div>${options}</div></div>
      <div class="field"><label>文字回饋</label><textarea name="comment">${escapeHtml(fb?.comment || "")}</textarea></div>
      <button class="btn small" type="submit">儲存回饋</button>
      <p class="okmsg" hidden></p><p class="error" hidden></p>
    </form>`;
  }).join("");
  panel().innerHTML = `${hkChrome("論壇回饋")}<p class="kicker">後台</p><h2>論壇回饋</h2><p class="lede">儲存後，該隊在隊伍入口重新載入即可看見。</p><div class="stack">${blocks}</div>`;
  panel().querySelectorAll("form[data-id]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const result = await api(`/api/admin/feedback/${form.dataset.id}`, {
          method: "PUT",
          body: { level: form.querySelector("input[type=radio]:checked")?.value, comment: form.querySelector("[name=comment]").value },
        });
        const list = state.submissions.feedback || [];
        const i = list.findIndex((row) => row.groupId === result.feedback.groupId);
        if (i >= 0) list[i] = { ...list[i], ...result.feedback };
        else list.push(result.feedback);
        state.submissions.feedback = list;
        form.querySelector(".okmsg").hidden = false;
        form.querySelector(".okmsg").textContent = "已儲存回饋。";
      } catch (err) {
        form.querySelector(".error").hidden = false;
        form.querySelector(".error").textContent = err.message;
      }
    });
  });
}


let mediaState = { items: [], limits: null, filter: "all", q: "" };

async function loadMediaCatalog() {
  const data = await api("/api/admin/media");
  mediaState.items = data.items || [];
  mediaState.limits = data.limits || null;
  return mediaState;
}

function mediaAccept() {
  return "image/jpeg,image/png,image/webp";
}

async function readExifOrientation(file) {
  if (!file || !String(file.type || "").includes("jpeg")) return 1;
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  if (view.byteLength < 2 || view.getUint16(0, false) !== 0xffd8) return 1;
  let offset = 2;
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffe1) {
      const size = view.getUint16(offset, false);
      if (offset + size > view.byteLength) return 1;
      if (view.getUint32(offset + 2, false) !== 0x45786966) return 1; // Exif
      const tiff = offset + 8;
      const little = view.getUint16(tiff, false) === 0x4949;
      const magic = view.getUint16(tiff, little);
      if (magic !== 0x002a) return 1;
      let dir = tiff + view.getUint32(tiff + 4, little);
      const entries = view.getUint16(dir, little);
      dir += 2;
      for (let i = 0; i < entries; i += 1) {
        const entry = dir + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, little);
        if (tag === 0x0112) {
          return view.getUint16(entry + 8, little) || 1;
        }
      }
      return 1;
    }
    if ((marker & 0xff00) !== 0xff00) break;
    if (marker === 0xffda) break;
    const size = view.getUint16(offset, false);
    offset += size;
  }
  return 1;
}

function drawOriented(img, orientation) {
  const canvas = document.createElement("canvas");
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const ctx = canvas.getContext("2d");
  if ([5, 6, 7, 8].includes(orientation)) {
    canvas.width = h;
    canvas.height = w;
  } else {
    canvas.width = w;
    canvas.height = h;
  }
  switch (orientation) {
    case 2: ctx.translate(w, 0); ctx.scale(-1, 1); break;
    case 3: ctx.translate(w, h); ctx.rotate(Math.PI); break;
    case 4: ctx.translate(0, h); ctx.scale(1, -1); break;
    case 5: ctx.rotate(0.5 * Math.PI); ctx.scale(1, -1); break;
    case 6: ctx.rotate(0.5 * Math.PI); ctx.translate(0, -h); break;
    case 7: ctx.rotate(0.5 * Math.PI); ctx.translate(w, -h); ctx.scale(-1, 1); break;
    case 8: ctx.rotate(-0.5 * Math.PI); ctx.translate(-w, 0); break;
    default: break;
  }
  ctx.drawImage(img, 0, 0);
  return canvas;
}

async function prepareImageBlob(file) {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new Error("只接受 JPEG、PNG 或 WebP 圖片。");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("圖片太大，請壓縮至 5MB 以下。");
  }
  const orientation = await readExifOrientation(file);
  if (orientation === 1 || file.type === "image/webp") {
    return { blob: file, mime: file.type, name: file.name };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("無法讀取圖片。"));
      el.src = url;
    });
    const canvas = drawOriented(img, orientation);
    const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
    if (!blob) throw new Error("無法處理圖片方向。");
    if (blob.size > 5 * 1024 * 1024) throw new Error("處理後圖片仍超過 5MB，請先壓縮。");
    return { blob, mime, name: file.name };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function uploadMediaKey(key, file) {
  const prepared = await prepareImageBlob(file);
  const res = await fetch(`/api/admin/media/${encodeURIComponent(key)}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": prepared.mime,
      "X-Original-Name": encodeURIComponent(prepared.name || "upload"),
    },
    body: prepared.blob,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "上載失敗。");
  return data;
}

async function restoreMediaKey(key) {
  return api(`/api/admin/media/${encodeURIComponent(key)}/restore`, { method: "POST", body: {} });
}

function mediaFilterButtons() {
  const filters = [
    { id: "all", label: "全部" },
    { id: "site", label: "網站主視覺" },
    { id: "tonggen", label: "同根同心" },
    { id: "shenzhen", label: "深圳系列" },
    { id: "replaced", label: "已更換" },
    { id: "ar", label: "AR（不可換）" },
  ];
  return filters
    .map(
      (item) =>
        `<button type="button" class="btn ghost small" data-media-filter="${item.id}" aria-pressed="${mediaState.filter === item.id ? "true" : "false"}">${item.label}</button>`
    )
    .join(" ");
}

function filteredMediaItems() {
  const q = String(mediaState.q || "").trim().toLowerCase();
  return (mediaState.items || []).filter((item) => {
    // 「全部」預設不列 AR，避免清單過長；要睇請揀 AR 篩選。
    if (mediaState.filter === "all" && item.category === "ar") return false;
    if (mediaState.filter === "site" && item.category !== "site") return false;
    if (mediaState.filter === "ar" && item.category !== "ar") return false;
    if (mediaState.filter === "replaced" && !item.replaced) return false;
    if (mediaState.filter === "tonggen" && !(item.category === "route_task" && item.seriesSlug !== SHENZHEN_SERIES)) return false;
    if (mediaState.filter === "shenzhen" && !(item.category === "route_task" && item.seriesSlug === SHENZHEN_SERIES) && item.key !== "site:sze-hero") return false;
    if (!q) return true;
    const hay = [item.label, item.group, item.routeCode, item.visitPoint, item.note, item.key].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function mediaCardHtml(item) {
  const badge = item.replaced
    ? '<span class="media-badge is-changed">已更換</span>'
    : '<span class="media-badge">預設</span>';
  const warn = item.warning ? `<p class="error" style="margin:8px 0 0">${escapeHtml(item.warning)}</p>` : "";
  const preview = item.previewPath
    ? `<a class="btn ghost small" href="${escapeHtml(item.previewPath)}" target="_blank" rel="noopener">預覽公開頁</a>`
    : "";
  const actions = item.uploadEnabled
    ? `<label class="btn small media-file-label">上載新圖<input type="file" accept="${mediaAccept()}" hidden data-media-upload="${escapeHtml(item.key)}"></label>
        <button class="btn ghost small" type="button" data-media-restore="${escapeHtml(item.key)}" ${item.replaced ? "" : "hidden"}>還原原本圖</button>`
    : '<span class="footer-note">此項不可在此更換</span>';
  return `
    <article class="media-card" data-media-key="${escapeHtml(item.key)}">
      <div class="media-card-preview">
        <img src="${escapeHtml(item.currentSrc)}" alt="" loading="lazy">
      </div>
      <div class="media-card-body">
        <div class="media-card-top">${badge}<span class="footer-note">${escapeHtml(item.group || "")}</span></div>
        <strong>${escapeHtml(item.label)}</strong>
        <p class="footer-note">${escapeHtml([item.seriesLabel, item.routeCode].filter(Boolean).join(" · "))}</p>
        <p class="footer-note">現用：${escapeHtml(item.currentSrc)}</p>
        ${item.note ? `<p class="footer-note">${escapeHtml(item.note)}</p>` : ""}
        ${warn}
        <div class="media-card-actions">${actions}${preview}</div>
        <p class="okmsg" hidden data-media-ok></p>
        <p class="error" hidden data-media-err></p>
      </div>
    </article>`;
}

async function renderPhotos() {
  panel().innerHTML = `
    ${staffCrumbs([{ view: "overview", label: "後台總覽" }, { label: "照片管理" }])}
    <p class="kicker">照片管理</p>
    <h2>上載、預覽與還原網站圖片。</h2>
    <p class="lede">可更換首頁主視覺、系列頁圖，以及各線路學習／遊戲頁的參訪點圖。只接受 JPEG、PNG、WebP，上限 5MB；手機會自動處理相片方向。AR 導覽卡因需重新編譯辨識檔，暫不提供安全更換。</p>
    <p class="footer-note" id="media-persist-note">載入中…</p>
    <div class="media-toolbar">
      <div class="media-filters">${mediaFilterButtons()}</div>
      <div class="field" style="margin:0;min-width:220px;flex:1">
        <label for="media-q">搜尋</label>
        <input id="media-q" type="search" placeholder="線路編號、參訪點、檔名…" value="${escapeHtml(mediaState.q || "")}">
      </div>
    </div>
    <div id="media-grid" class="media-grid"><p>載入圖片清單…</p></div>`;

  try {
    await loadMediaCatalog();
    const note = document.getElementById("media-persist-note");
    if (note) note.textContent = mediaState.limits?.persistNote || "";
    paintMediaGrid();
  } catch (error) {
    document.getElementById("media-grid").innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }

  document.querySelector(".media-filters")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-media-filter]");
    if (!btn) return;
    mediaState.filter = btn.dataset.mediaFilter;
    document.querySelectorAll("[data-media-filter]").forEach((el) => {
      el.setAttribute("aria-pressed", el === btn ? "true" : "false");
    });
    paintMediaGrid();
  });
  document.getElementById("media-q")?.addEventListener("input", (event) => {
    mediaState.q = event.target.value;
    paintMediaGrid();
  });
  document.getElementById("media-grid")?.addEventListener("change", onMediaGridChange);
  document.getElementById("media-grid")?.addEventListener("click", onMediaGridClick);
}

function paintMediaGrid() {
  const grid = document.getElementById("media-grid");
  if (!grid) return;
  const items = filteredMediaItems();
  if (!items.length) {
    grid.innerHTML = "<p>沒有符合的圖片。</p>";
    return;
  }
  const groups = new Map();
  for (const item of items) {
    const key = item.group || "其他";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  grid.innerHTML = [...groups.entries()]
    .map(
      ([group, rows]) => `
      <section class="staff-series-block">
        <p class="kicker">${escapeHtml(group)}　·　${rows.length}</p>
        <div class="media-grid-inner">${rows.map(mediaCardHtml).join("")}</div>
      </section>`
    )
    .join("");
}

async function onMediaGridChange(event) {
  const input = event.target.closest("[data-media-upload]");
  if (!input || !input.files?.length) return;
  const key = input.dataset.mediaUpload;
  const card = input.closest(".media-card");
  const ok = card?.querySelector("[data-media-ok]");
  const err = card?.querySelector("[data-media-err]");
  if (ok) ok.hidden = true;
  if (err) err.hidden = true;
  input.disabled = true;
  try {
    const data = await uploadMediaKey(key, input.files[0]);
    const idx = mediaState.items.findIndex((row) => row.key === key);
    if (idx >= 0 && data.item) mediaState.items[idx] = data.item;
    else if (data.item) mediaState.items.push(data.item);
    paintMediaGrid();
  } catch (error) {
    if (err) {
      err.hidden = false;
      err.textContent = error.message;
    }
  } finally {
    input.value = "";
    input.disabled = false;
  }
}

async function onMediaGridClick(event) {
  const btn = event.target.closest("[data-media-restore]");
  if (!btn) return;
  const key = btn.dataset.mediaRestore;
  const card = btn.closest(".media-card");
  const ok = card?.querySelector("[data-media-ok]");
  const err = card?.querySelector("[data-media-err]");
  if (ok) ok.hidden = true;
  if (err) err.hidden = true;
  btn.disabled = true;
  try {
    const data = await restoreMediaKey(key);
    const idx = mediaState.items.findIndex((row) => row.key === key);
    if (idx >= 0 && data.item) mediaState.items[idx] = data.item;
    paintMediaGrid();
  } catch (error) {
    if (err) {
      err.hidden = false;
      err.textContent = error.message;
    }
  } finally {
    btn.disabled = false;
  }
}

function bindTaskMediaControls(form) {
  form.addEventListener("change", async (event) => {
    const input = event.target.closest("[data-task-upload]");
    if (!input || !input.files?.length) return;
    const taskId = input.dataset.taskUpload;
    if (!taskId) return;
    const wrap = input.closest("[data-task-media]");
    const ok = wrap?.querySelector("[data-task-media-ok]");
    const err = wrap?.querySelector("[data-task-media-err]");
    if (ok) ok.hidden = true;
    if (err) err.hidden = true;
    input.disabled = true;
    try {
      const data = await uploadMediaKey(`task:${taskId}`, input.files[0]);
      const srcInput = wrap?.parentElement?.querySelector('[name="photoSrc"]') || form.querySelector(`[data-task-media="${taskId}"]`)?.previousElementSibling;
      const photoInput = wrap?.closest(".task-edit")?.querySelector('[name="photoSrc"]');
      if (photoInput && data.item?.currentSrc) photoInput.value = data.item.currentSrc;
      const thumb = wrap?.querySelector(".media-inline-thumb");
      if (thumb && data.item?.currentSrc) {
        if (thumb.tagName === "IMG") thumb.src = data.item.currentSrc;
        else thumb.outerHTML = `<img class="media-inline-thumb" src="${escapeHtml(data.item.currentSrc)}" alt="">`;
      }
      const restoreBtn = wrap?.querySelector("[data-task-restore]");
      if (restoreBtn) restoreBtn.hidden = false;
      if (ok) {
        ok.hidden = false;
        ok.textContent = "圖片已更新，公開頁會即時使用新圖。";
      }
      // sync route state task photoSrc
      const code = form.dataset.code;
      const route = (state.routes || []).find((row) => row.code === code);
      const task = route?.tasks?.find((row) => String(row.id) === String(taskId));
      if (task && data.item) {
        task.photoSrc = data.item.currentSrc;
      }
    } catch (error) {
      if (err) {
        err.hidden = false;
        err.textContent = error.message;
      }
    } finally {
      input.value = "";
      input.disabled = false;
    }
  });

  form.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-task-restore]");
    if (!btn) return;
    const taskId = btn.dataset.taskRestore;
    if (!taskId) return;
    const wrap = btn.closest("[data-task-media]");
    const ok = wrap?.querySelector("[data-task-media-ok]");
    const err = wrap?.querySelector("[data-task-media-err]");
    if (ok) ok.hidden = true;
    if (err) err.hidden = true;
    btn.disabled = true;
    try {
      const data = await restoreMediaKey(`task:${taskId}`);
      const photoInput = wrap?.closest(".task-edit")?.querySelector('[name="photoSrc"]');
      if (photoInput && data.item?.currentSrc) photoInput.value = data.item.currentSrc;
      const thumb = wrap?.querySelector(".media-inline-thumb");
      if (thumb && data.item?.currentSrc) {
        if (thumb.tagName === "IMG") thumb.src = data.item.currentSrc + "?t=" + Date.now();
        else thumb.outerHTML = `<img class="media-inline-thumb" src="${escapeHtml(data.item.currentSrc)}" alt="">`;
      }
      btn.hidden = !data.item?.replaced;
      if (ok) {
        ok.hidden = false;
        ok.textContent = "已還原為原本圖片。";
      }
      const code = form.dataset.code;
      const route = (state.routes || []).find((row) => row.code === code);
      const task = route?.tasks?.find((row) => String(row.id) === String(taskId));
      if (task && data.item) task.photoSrc = data.item.currentSrc;
    } catch (error) {
      if (err) {
        err.hidden = false;
        err.textContent = error.message;
      }
    } finally {
      btn.disabled = false;
    }
  });
}

