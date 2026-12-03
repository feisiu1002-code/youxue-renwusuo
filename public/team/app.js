import { api, escapeHtml, formatTime, LEVEL_LABEL } from "/js/api.js";

const root = document.getElementById("app");
let state = null;
let view = "tasks";
let roleKey = "detective";
const saveTimers = new Map();

init();

async function init() {
  try {
    state = await api("/api/team/home");
    roleKey = state.module.roles[0]?.key || "detective";
    renderWorkspace();
  } catch (err) {
    if (err.status === 401) renderEnter();
    else root.innerHTML = `<p class="error" style="padding:40px">${escapeHtml(err.message)}</p>`;
  }
}

function renderEnter() {
  document.title = "隊伍任務入口｜百利國際文化交流中心 - 遊學小任務";
  root.innerHTML = `
    <header class="quiet-header">
      <div>
        <a class="brand" href="/" style="display:inline-flex">
          <span class="brand-text">
            <span class="brand-name">百利國際文化交流中心 - <br>遊學小任務</span>
            <span class="brand-en">Fieldwork Learning Club</span>
          </span>
        </a>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <a href="/">返回首頁</a>
        <a href="/resources">教師資源</a>
      </div>
    </header>
    <nav class="breadcrumbs" aria-label="麵包屑">
      <div class="wrap">
        <ol>
          <li><a href="/">主頁</a></li>
          <li class="breadcrumbs-sep" aria-hidden="true">＞</li>
          <li><span aria-current="page">隊伍任務入口</span></li>
        </ol>
      </div>
    </nav>
    <div class="login-stage">
      <form class="login-card" id="enter-form">
        <p class="index">百利國際文化交流中心 - 遊學小任務 · 隊伍任務入口</p>
        <p class="series-chip">所屬系列：香港本地考察（示範模組）</p>
        <p style="font-size:28px;margin:8px 0 0;color:var(--moss)">⚿</p>
        <h1>輸入隊伍代碼</h1>
        <p class="lede" style="max-width:none">使用導遊／老師提供的專屬代碼，記錄本隊在示範模組裡的任務與成果。此入口屬於香港本地考察的示範，不是同根同心十三條內地交流線路的入口，隊伍代碼也不能用在那些線路的任務頁。</p>
        <div class="field"><label for="code">隊伍代碼</label><input id="code" name="code" type="text" placeholder="輸入專屬代碼" autocomplete="off" required></div>
        <button class="btn full-btn" type="submit">進入本隊任務 →</button>
        <p class="error" id="error" hidden></p>
        <p class="hint-box">代碼只授權存取本隊資料；不要在公開場合分享。</p>
      </form>
      <p class="footer-note" style="margin-top:24px;max-width:440px;text-align:center">示範代碼：<strong>BL-DEMO</strong>（第一組）。第二組可用 <strong>BL-DEMO-2</strong>。此為示範代碼，並非真實出團編號。隊伍入口只提供本隊任務與成果；請勿輸入可識別個人的資料。</p>
    </div>`;
  document.getElementById("enter-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = document.getElementById("error");
    error.hidden = true;
    try {
      await api("/api/team/enter", { method: "POST", body: { code: document.getElementById("code").value } });
      state = await api("/api/team/home");
      roleKey = state.module.roles[0]?.key || "detective";
      renderWorkspace();
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message;
    }
  });
}

function renderWorkspace() {
  document.title = `${state.team.name}｜隊伍任務入口`;
  const role = state.module.roles.find((r) => r.key === roleKey) || state.module.roles[0];
  root.innerHTML = `
    <header class="quiet-header">
      <div>
        <a class="brand" href="/">
          <span class="brand-text">
            <span class="brand-name">百利國際文化交流中心 - <br>遊學小任務</span>
            <span class="brand-en">Fieldwork Learning Club</span>
          </span>
        </a>
        <span style="margin-left:10px;color:var(--ink-soft)">${escapeHtml(state.team.name)} · ${escapeHtml(state.team.teamCode)}</span>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <a href="/">返回首頁</a>
        <a href="/series/hong-kong-fieldwork">香港本地考察系列</a>
        <button class="btn ghost small" type="button" id="leave-btn">離開本隊</button>
      </div>
    </header>
    <nav class="breadcrumbs" aria-label="麵包屑">
      <div class="wrap">
        <ol>
          <li><a href="/">主頁</a></li>
          <li class="breadcrumbs-sep" aria-hidden="true">＞</li>
          <li><a href="/series/hong-kong-fieldwork">香港本地考察</a></li>
          <li class="breadcrumbs-sep" aria-hidden="true">＞</li>
          <li><span aria-current="page">隊伍任務入口</span></li>
        </ol>
      </div>
    </nav>
    <main class="wrap" style="padding:28px 0 72px">
      <p class="series-chip">所屬系列：香港本地考察（示範模組）</p>
      <p class="kicker">${escapeHtml(state.module.title)}（示範模組）</p>
      <p class="lede" style="max-width:54ch">本隊正在使用香港本地考察的示範模組。此處的角色與任務不是同根同心內地交流線路的專屬內容，隊伍代碼也不能用在那些線路。</p>
      <h2>本隊任務</h2>
      <p class="lede">${escapeHtml(state.tour.note || "把白天的觀察寫下來，晚上帶回論壇。")}</p>
      <nav class="app-nav">
        <button type="button" data-view="tasks" ${view === "tasks" ? 'aria-current="page"' : ""}>現場任務</button>
        <button type="button" data-view="roles" ${view === "roles" ? 'aria-current="page"' : ""}>角色卡</button>
        <button type="button" data-view="notes" ${view === "notes" ? 'aria-current="page"' : ""}>成果記錄</button>
        <button type="button" data-view="forum" ${view === "forum" ? 'aria-current="page"' : ""}>研學論壇</button>
      </nav>
      <div id="panel"></div>
    </main>`;
  document.getElementById("leave-btn").addEventListener("click", async () => {
    await api("/api/team/leave", { method: "POST", body: {} });
    renderEnter();
  });
  document.querySelector(".app-nav").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button) return;
    view = button.dataset.view;
    renderWorkspace();
  });
  if (view === "tasks") renderTasks();
  if (view === "roles") renderRoles();
  if (view === "notes") renderNotes();
  if (view === "forum") renderForum();
}

function roleName(key) {
  return state.module.roles.find((r) => r.key === key)?.name || key;
}

function renderTasks() {
  const tools = state.module.tools
    .map((t) => `<tr><th>${escapeHtml(t.name)}</th><td>${escapeHtml(t.users)}</td><td>${escapeHtml(t.usage)}</td></tr>`)
    .join("");
  const tasks = state.module.tasks
    .map((task) => `<article class="card"><p class="kicker">${escapeHtml(roleName(task.roleKey))}</p><h3>${escapeHtml(task.title)}</h3><p>${escapeHtml(task.detail)}</p></article>`)
    .join("");
  document.getElementById("panel").innerHTML = `
    <div class="card" style="overflow:auto;margin-bottom:20px">
      <h3>帶上的工具</h3>
      <table class="data"><thead><tr><th>工具</th><th>誰用</th><th>用法</th></tr></thead><tbody>${tools}</tbody></table>
    </div>
    <div class="stack">${tasks}</div>`;
}

function renderRoles() {
  const tabs = state.module.roles
    .map((r) => `<button type="button" class="btn ${r.key === roleKey ? "" : "ghost"} small" data-role="${r.key}">${escapeHtml(r.name)}</button>`)
    .join("");
  const role = state.module.roles.find((r) => r.key === roleKey);
  document.getElementById("panel").innerHTML = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${tabs}</div>
    <article class="card">
      <h3>${escapeHtml(role.name)}</h3>
      <p><strong>使命</strong><br>${escapeHtml(role.mission)}</p>
      <p><strong>考察重點</strong><br>${escapeHtml(role.focus)}</p>
      <p><strong>要收集的素材</strong><br>${escapeHtml(role.collect)}</p>
      <p><strong>晚間成果</strong><br>${escapeHtml(role.deliverable)}</p>
      <p><strong>配合工具</strong><br>${escapeHtml(role.tools)}</p>
      <p><strong>現場提示</strong><br>${escapeHtml(role.tip)}</p>
    </article>`;
  document.getElementById("panel").querySelectorAll("[data-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      roleKey = btn.dataset.role;
      renderWorkspace();
    });
  });
}

function noteBody(role, taskId) {
  return state.notes.find((n) => n.roleKey === role && (taskId == null ? n.taskId == null : n.taskId === taskId))?.body || "";
}

function renderNotes() {
  const role = state.module.roles.find((r) => r.key === roleKey);
  const myTasks = state.module.tasks.filter((t) => t.roleKey === roleKey);
  const tabs = state.module.roles
    .map((r) => `<button type="button" class="btn ${r.key === roleKey ? "" : "ghost"} small" data-role="${r.key}">${escapeHtml(r.name)}</button>`)
    .join("");
  const editors = [
    editor("none", "其他觀察", noteBody(roleKey, null)),
    ...myTasks.map((t) => editor(String(t.id), t.title, noteBody(roleKey, t.id))),
  ].join("");
  document.getElementById("panel").innerHTML = `
    <p class="lede">先選一個角色，把該角色在現場收集到的發現寫下來。記錄屬於整隊，不用登入個人帳戶。</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${tabs}</div>
    <div class="stack">${editors}</div>`;
  document.getElementById("panel").querySelectorAll("[data-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      roleKey = btn.dataset.role;
      renderWorkspace();
    });
  });
  document.getElementById("panel").querySelectorAll("textarea[data-task]").forEach((area) => {
    area.addEventListener("input", () => queueSave(area));
  });
}

function editor(id, title, body) {
  const note = state.notes.find((n) => n.roleKey === roleKey && (id === "none" ? n.taskId == null : String(n.taskId) === id));
  return `<article class="card">
    <div style="display:flex;justify-content:space-between;gap:12px">
      <h3>${escapeHtml(title)}</h3>
      <span class="footer-note" id="st-${id}">${note?.updatedAt ? "已儲存　" + formatTime(note.updatedAt) : "尚未儲存"}</span>
    </div>
    <textarea data-task="${id}" id="note-${id}">${escapeHtml(body)}</textarea>
  </article>`;
}

function queueSave(area) {
  const key = area.dataset.task;
  const status = document.getElementById(`st-${key}`);
  status.textContent = "儲存中……";
  clearTimeout(saveTimers.get(key));
  const timer = setTimeout(async () => {
    try {
      const taskId = key === "none" ? null : Number(key);
      const result = await api("/api/team/notes", { method: "PUT", body: { roleKey, taskId, body: area.value } });
      const i = state.notes.findIndex((n) => n.roleKey === roleKey && (taskId == null ? n.taskId == null : n.taskId === taskId));
      if (i >= 0) state.notes[i] = result.note;
      else state.notes.push(result.note);
      status.textContent = "已儲存　" + formatTime(result.note.updatedAt);
    } catch (err) {
      status.textContent = err.message;
    }
  }, 500);
  saveTimers.set(key, timer);
}

function renderForum() {
  const report = state.report;
  const ev = report?.evidence || {};
  const fields = state.module.roles
    .map((r) => `<div class="field"><label>${escapeHtml(r.name)}的證據</label><textarea data-ev="${r.key}">${escapeHtml(ev[r.key] || "")}</textarea></div>`)
    .join("");
  const fb = state.feedback
    ? `<div class="card"><strong>導遊回饋：<span class="level ${state.feedback.level}">${LEVEL_LABEL[state.feedback.level]}</span></strong><p>${escapeHtml(state.feedback.comment || "")}</p></div>`
    : "";
  const schedule = (state.module.forum.schedule || [])
    .map((row) => `<tr><td>${escapeHtml(row.timeRange)}</td><td>${escapeHtml(row.duration)}</td><td>${escapeHtml(row.content)}</td></tr>`)
    .join("");
  document.getElementById("panel").innerHTML = `
    ${fb}
    <div class="card" style="overflow:auto;margin:16px 0">
      <h3>論壇流程</h3>
      <table class="data"><thead><tr><th>時間</th><th>時長</th><th>環節</th></tr></thead><tbody>${schedule}</tbody></table>
    </div>
    <form class="card" id="report-form">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <h3>整理本隊五分鐘匯報</h3>
        <span class="footer-note" id="report-status">${report?.submittedAt ? "已提交　" + formatTime(report.submittedAt) : report ? "已有草稿" : "尚未儲存"}</span>
      </div>
      <div class="field"><label>開場</label><textarea id="opening">${escapeHtml(report?.opening || "")}</textarea></div>
      ${fields}
      <div class="field"><label>結論</label><textarea id="conclusion">${escapeHtml(report?.conclusion || "")}</textarea></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn ghost" type="button" id="save-draft">儲存草稿</button>
        <button class="btn" type="submit">提交本隊匯報稿</button>
      </div>
      <p class="error" id="report-error" hidden></p>
    </form>`;
  const save = async (submit) => {
    const evidence = {};
    document.querySelectorAll("[data-ev]").forEach((el) => {
      evidence[el.dataset.ev] = el.value;
    });
    try {
      const result = await api("/api/team/report", {
        method: "PUT",
        body: {
          opening: document.getElementById("opening").value,
          conclusion: document.getElementById("conclusion").value,
          evidence,
          submit,
        },
      });
      state.report = result.report;
      document.getElementById("report-status").textContent = submit
        ? "已提交　" + formatTime(result.report.submittedAt)
        : "已儲存　" + formatTime(result.report.updatedAt);
      document.getElementById("report-error").hidden = true;
    } catch (err) {
      document.getElementById("report-error").hidden = false;
      document.getElementById("report-error").textContent = err.message;
    }
  };
  document.getElementById("save-draft").addEventListener("click", () => save(false));
  document.getElementById("report-form").addEventListener("submit", (event) => {
    event.preventDefault();
    save(true);
  });
}
