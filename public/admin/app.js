import { api, escapeHtml, formatTime, logout, LEVEL_LABEL } from "/js/api.js";

const root = document.getElementById("app");
let state = null;
let currentView = "routes";
const views = {
  routes: renderRoutes,
  module: renderModule,
  roles: renderRoles,
  kit: renderKit,
  groups: renderGroups,
  submissions: renderSubmissions,
  feedback: renderFeedback,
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
    document.title = "後台｜遊學任務所";
    await reload();
    renderShell();
  } catch {
    renderLogin();
  }
}

function renderLogin() {
  document.title = "工作人員登入｜遊學任務所";
  root.innerHTML = `
    <div class="login-stage">
      <form class="login-card" id="login-form">
        <p class="index">Staff access · Demo account</p>
        <p style="font-size:28px;margin:8px 0 0;color:var(--moss)">⛨</p>
        <h1>工作人員登入</h1>
        <p class="lede" style="max-width:none">請使用獲授權的示範帳號登入。此為本機演示入口，並不是 Manus 登入。</p>
        <div class="field"><label for="username">登入名稱</label><input id="username" name="username" type="text" autocomplete="username" required></div>
        <div class="field"><label for="password">密碼</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
        <button class="btn full-btn" type="submit">進入後台</button>
        <p class="error" id="error" hidden></p>
        <p style="margin:16px 0 0"><a class="link-plain" href="/">返回網站</a></p>
        <p class="hint-box">示範帳號：daoyou　密碼：xuexi2026。僅供預覽，並非真實出團管理系統。</p>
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
      document.title = "後台｜遊學任務所";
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
        <span class="brand-text"><span class="brand-name">遊學任務所</span><span class="brand-en">Staff desk</span></span>
      </a>
      <div style="display:flex;gap:16px;align-items:center">
        <span>${escapeHtml(state.user.displayName)}</span>
        <button class="btn ghost small" type="button" id="logout-btn">登出</button>
      </div>
    </header>
    <main class="wrap app-shell" style="padding-top:28px">
      <nav class="app-nav" aria-label="後台">
        <button type="button" data-view="routes">交流線路入口</button>
        <button type="button" data-view="groups">組別／隊伍代碼</button>
        <button type="button" data-view="module">示範模組</button>
        <button type="button" data-view="roles">角色卡</button>
        <button type="button" data-view="kit">任務與工具</button>
        <button type="button" data-view="submissions">隊伍提交</button>
        <button type="button" data-view="feedback">論壇回饋</button>
      </nav>
      <div id="panel"></div>
    </main>`;
  document.getElementById("logout-btn").addEventListener("click", async () => { await api("/api/auth/logout", { method: "POST", body: {} }); location.href = "/admin"; });
  document.querySelector(".app-nav").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button) return;
    currentView = button.dataset.view;
    paintNav();
    views[currentView]();
  });
  paintNav();
  views[currentView]();
}

function paintNav() {
  document.querySelectorAll(".app-nav button").forEach((button) => {
    button.setAttribute("aria-current", button.dataset.view === currentView ? "page" : "false");
  });
}

function panel() { return document.getElementById("panel"); }


function renderRoutes() {
  const routes = state.routes || [];
  const forms = routes
    .map(
      (route) => `
      <form class="card route-edit-card" data-code="${escapeHtml(route.code)}">
        <h3>${escapeHtml(route.code)}　${escapeHtml(route.title)}</h3>
        <p class="footer-note">入口路徑（不能更改）：<code>${escapeHtml(route.path)}</code>　<a href="${escapeHtml(route.path)}" target="_blank" rel="noopener">開啟入口</a></p>
        <div class="field"><label>線路名稱</label><input type="text" name="title" value="${escapeHtml(route.title)}" required></div>
        <div class="route-edit-grid">
          <div class="field"><label>顯示編號</label><input type="text" name="codeLabel" value="${escapeHtml(route.codeLabel || route.code)}" placeholder="例如：G1A / G1B"></div>
          <div class="field"><label>地點</label><input type="text" name="place" value="${escapeHtml(route.place)}"></div>
          <div class="field"><label>行程日數</label><input type="text" name="duration" value="${escapeHtml(route.duration)}"></div>
          <div class="field"><label>對象</label><input type="text" name="audience" value="${escapeHtml(route.audience)}"></div>
        </div>
        <div class="field"><label>備註</label><textarea name="note">${escapeHtml(route.note || "")}</textarea></div>
        <div class="field"><label>學習目標（一行一項）</label><textarea name="objectives" style="min-height:140px">${escapeHtml((route.objectives || []).join("\n"))}</textarea></div>
        <button class="btn small" type="submit">儲存</button>
        <p class="okmsg" hidden></p><p class="error" hidden></p>
      </form>`
    )
    .join("");
  panel().innerHTML = `
    <p class="kicker">後台</p>
    <h2>交流線路入口</h2>
    <p class="lede">每條交流線路都有自己的專屬入口。學生由該網址進入本線路任務學習，不必輸入共用隊伍代碼。你可以在此修改線路名稱、顯示編號、地點、行程日數、對象、備註與學習目標。入口路徑（例如 <code>/routes/N1</code>）不能更改，以免公開網址失效。</p>
    <div class="stack">${forms || "<p>尚未載入線路。</p>"}</div>
    <p class="footer-note" style="margin-top:16px">共 ${routes.length} 條線路。修改儲存後，首頁目錄、線路入口與任務學習頁會同步更新。</p>`;
  panel().querySelectorAll("form[data-code]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const ok = form.querySelector(".okmsg");
      const err = form.querySelector(".error");
      ok.hidden = true;
      err.hidden = true;
      const body = Object.fromEntries(new FormData(form).entries());
      body.objectives = String(body.objectives || "")
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);
      try {
        const result = await api(`/api/admin/routes/${encodeURIComponent(form.dataset.code)}`, {
          method: "PUT",
          body,
        });
        const list = state.routes || [];
        const i = list.findIndex((row) => row.code === result.route.code);
        if (i >= 0) list[i] = result.route;
        else list.push(result.route);
        state.routes = list;
        ok.hidden = false;
        ok.textContent = "已儲存。";
      } catch (error) {
        err.hidden = false;
        err.textContent = error.message;
      }
    });
  });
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
  panel().innerHTML = `<p class="kicker">後台</p><h2>編輯角色卡</h2><div class="stack">${state.module.roles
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
  panel().innerHTML = `<p class="kicker">後台</p><h2>工具包與任務</h2><h3>工具</h3><div class="stack">${toolForms}</div><h3 style="margin-top:24px">任務</h3><div class="stack">${taskForms}</div>`;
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
  panel().innerHTML = `<p class="kicker">後台</p><h2>論壇回饋</h2><p class="lede">儲存後，該隊在隊伍入口重新載入即可看見。</p><div class="stack">${blocks}</div>`;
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
