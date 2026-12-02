import { api, escapeHtml, formatTime, logout, LEVEL_LABEL } from "/js/api.js";

const app = document.getElementById("app");
const views = {
  home: renderHome,
  role: renderRole,
  tasks: renderTasks,
  notes: renderNotes,
  forum: renderForum,
};

let state = null;
let currentView = "home";
let roleFace = "mission";
const roleFaces = [
  ["mission", "使命"],
  ["focus", "考察重點"],
  ["collect", "要收集的素材"],
  ["deliverable", "晚間須交出的成果"],
  ["tools", "配合使用的工具"],
  ["tip", "現場提示"],
];
const saveTimers = new Map();

init().catch((err) => {
  if (err.status === 401) {
    location.href = "/?portal=student";
    return;
  }
  app.innerHTML = `<p class="error">${escapeHtml(err.message)}</p>`;
});

async function init() {
  document.getElementById("logout-btn").addEventListener("click", () => logout());
  document.querySelector(".app-nav").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button) return;
    showView(button.dataset.view);
  });
  await reload();
  showView("home");
}

async function reload() {
  state = await api("/api/student/home");
  document.getElementById("tour-pill").textContent = `${state.user.tourCode} · ${state.module.title}`;
  document.getElementById("user-chip").textContent =
    `${state.user.displayName}　${state.user.groupName || "未分組"}　${state.user.roleName || "未分配角色"}`;
}

function showView(name) {
  currentView = name;
  for (const button of document.querySelectorAll(".app-nav button")) {
    button.setAttribute("aria-current", button.dataset.view === name ? "page" : "false");
  }
  views[name]();
}

function roleByKey(key) {
  return state.module.roles.find((role) => role.key === key);
}

function noteFor(taskId) {
  return state.notes.find((note) => (taskId == null ? note.taskId == null : note.taskId === taskId));
}

function renderHome() {
  const { module, myRole, user, feedback, report } = state;
  const steps = module.dayFlow
    .map(
      (step, index) =>
        `<article class="card"><p class="kicker">步驟 ${index + 1}</p><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.detail)}</p></article>`
    )
    .join("");
  app.innerHTML = `
    <p class="kicker">示範模組</p>
    <h1>${escapeHtml(module.title)}</h1>
    <p class="lede">${escapeHtml(module.subtitle)}</p>
    <div class="callout"><strong>核心理念</strong>${escapeHtml(module.conceptText)}</div>
    <div class="grid two" style="margin-top:20px">
      <article class="card">
        <h2>我的身分</h2>
        <p>組別：${escapeHtml(user.groupName || "尚未分配")}</p>
        <p>角色：${escapeHtml(user.roleName || "尚未分配")}</p>
        <p>${myRole ? escapeHtml(myRole.mission) : "請向導遊確認角色分配。"}</p>
        <button class="btn small" data-go="role" type="button">翻看角色卡</button>
      </article>
      <article class="card">
        <h2>晚間論壇狀態</h2>
        <p>${report?.submittedAt ? "本組已提交五分鐘匯報稿。" : "本組尚未提交匯報稿，可先在考察紀錄寫下觀察。"}</p>
        <p>${feedback ? `導遊回饋：<span class="level ${feedback.level}">${LEVEL_LABEL[feedback.level]}</span>` : "尚未收到導遊回饋。"}</p>
        <button class="btn secondary small" data-go="forum" type="button">前往研學論壇</button>
      </article>
    </div>
    <h2 style="margin-top:28px">一日流程</h2>
    <div class="stack">${steps}</div>
  `;
  app.querySelectorAll("[data-go]").forEach((btn) => btn.addEventListener("click", () => showView(btn.dataset.go)));
}

function renderRole() {
  const roles = state.module.roles;
  const currentKey = state.myRole?.key || roles[0]?.key;
  const selected = roles.find((role) => role.key === (window._roleKey || currentKey)) || roles[0];
  window._roleKey = selected.key;
  const isMine = selected.id === state.user.roleId;
  const face = roleFaces.find((item) => item[0] === roleFace) || roleFaces[0];
  app.innerHTML = `
    <p class="kicker">${isMine ? "這是你的角色卡" : "示範模組角色卡"}</p>
    <h1>角色扮演卡</h1>
    <p class="lede">點選角色並翻看卡面。現場仍以實體角色卡與工具為準，這裏方便出發前熟悉使命與收集項目。</p>
    <div class="role-tabs" id="role-switch" style="margin-bottom:16px">
      ${roles.map((role) => `<button type="button" data-key="${role.key}" aria-selected="${role.key === selected.key}">${escapeHtml(role.name)}${role.id === state.user.roleId ? "（我的角色）" : ""}</button>`).join("")}
    </div>
    <div class="role-stage">
      <article class="role-cover">
        <div>
          <p class="kicker" style="color:#c4a06a">任務式學習</p>
          <div class="role-name">${escapeHtml(selected.name)}</div>
          <p>${escapeHtml(selected.mission)}</p>
        </div>
        <p class="flip-hint">${isMine ? "請在現場攜帶對應工具，完成上午須收集的素材。" : "這是同伴的角色，了解後較易在晚間互相補充證據。"}</p>
      </article>
      <article class="card role-detail">
        <div class="role-tabs" id="face-switch">
          ${roleFaces.map(([key, label]) => `<button type="button" data-face="${key}" aria-selected="${key === face[0]}">${label}</button>`).join("")}
        </div>
        <dl class="prop">
          <dt>${face[1]}</dt>
          <dd>${escapeHtml(selected[face[0]])}</dd>
        </dl>
      </article>
    </div>
  `;
  document.getElementById("role-switch").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-key]");
    if (!button) return;
    window._roleKey = button.dataset.key;
    renderRole();
  });
  document.getElementById("face-switch").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-face]");
    if (!button) return;
    roleFace = button.dataset.face;
    renderRole();
  });
}

function renderTasks() {
  const tools = state.module.tools
    .map(
      (tool) =>
        `<tr><th>${escapeHtml(tool.name)}</th><td>${escapeHtml(tool.users)}</td><td>${escapeHtml(tool.usage)}</td></tr>`
    )
    .join("");
  const myKey = state.myRole?.key;
  const tasks = state.module.tasks
    .map((task) => {
      const role = roleByKey(task.roleKey);
      const mine = task.roleKey === myKey;
      return `
        <article class="card task-card ${mine ? "mine" : ""}">
          <p class="meta">${mine ? "我的任務　" : ""}${escapeHtml(role?.name || "")}</p>
          <h3>${escapeHtml(task.title)}</h3>
          <p>${escapeHtml(task.detail)}</p>
          <button class="btn ghost small" type="button" data-note="${task.id}">寫下考察紀錄</button>
        </article>`;
    })
    .join("");
  app.innerHTML = `
    <p class="kicker">實體工具包</p>
    <h1>當日實體任務</h1>
    <p class="lede">請在現場使用實體工具完成任務。網站只作引導與記錄，不能代替捲尺、色卡、放大鏡或速寫板。</p>
    <div class="card" style="overflow:auto">
      <h2>工具誰用、點用</h2>
      <table class="data">
        <thead><tr><th>工具</th><th>主要使用者</th><th>用法</th></tr></thead>
        <tbody>${tools}</tbody>
      </table>
    </div>
    <h2 style="margin-top:28px">樣本任務</h2>
    <div class="stack">${tasks}</div>
    <div class="card" style="margin-top:20px">
      <h2>現場守則</h2>
      <ul>${state.module.fieldRules.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </div>
  `;
  app.querySelectorAll("[data-note]").forEach((button) => {
    button.addEventListener("click", () => {
      window._noteTaskId = Number(button.dataset.note);
      showView("notes");
    });
  });
}

function renderNotes() {
  const myTasks = state.module.tasks.filter((task) => !state.myRole || task.roleKey === state.myRole.key);
  const others = state.module.tasks.filter((task) => state.myRole && task.roleKey !== state.myRole.key);
  const general = noteFor(null)?.body || "";
  const blocks = [
    renderNoteEditor(null, "其他觀察與準備帶去論壇的重點", general),
    ...myTasks.map((task) => renderNoteEditor(task.id, task.title, noteFor(task.id)?.body || "")),
  ];
  if (others.length) {
    blocks.push(`<p class="muted">如需記錄與同伴任務相關的對照觀察，也可寫在「其他觀察」。</p>`);
  }
  app.innerHTML = `
    <p class="kicker">${escapeHtml(state.user.roleName || "考察紀錄")}</p>
    <h1>考察紀錄</h1>
    <p class="lede">把現場量度、抄錄、速寫重點或訪談摘要寫下來，供晚間匯報使用。建議同時保留紙本速寫，這裡作整理與備份。</p>
    <div class="stack">${blocks.join("")}</div>
  `;
  if (window._noteTaskId) {
    const el = document.getElementById(`note-${window._noteTaskId}`);
    if (el) el.focus();
    window._noteTaskId = null;
  }
  app.querySelectorAll("textarea[data-task]").forEach((area) => {
    area.addEventListener("input", () => queueNoteSave(area));
  });
}

function renderNoteEditor(taskId, title, body) {
  const note = noteFor(taskId);
  const id = taskId == null ? "none" : String(taskId);
  return `
    <article class="card">
      <div class="toolbar">
        <h3>${escapeHtml(title)}</h3>
        <span class="muted" id="status-${id}">${note?.updatedAt ? "已儲存　" + formatTime(note.updatedAt) : "尚未儲存"}</span>
      </div>
      <textarea id="note-${id}" data-task="${id}" placeholder="在此寫下觀察、讀數、原文抄錄或待匯報的重點。">${escapeHtml(body)}</textarea>
    </article>`;
}

function queueNoteSave(area) {
  const key = area.dataset.task;
  const status = document.getElementById(`status-${key}`);
  status.textContent = "儲存中……";
  clearTimeout(saveTimers.get(key));
  const timer = setTimeout(async () => {
    try {
      const taskId = key === "none" ? null : Number(key);
      const result = await api("/api/student/notes", {
        method: "PUT",
        body: { taskId, body: area.value },
      });
      const idx = state.notes.findIndex((note) =>
        taskId == null ? note.taskId == null : note.taskId === taskId
      );
      if (idx >= 0) state.notes[idx] = result.note;
      else state.notes.push(result.note);
      status.textContent = "已儲存　" + formatTime(result.note.updatedAt);
    } catch (err) {
      status.textContent = err.message;
      status.classList.add("error");
    }
  }, 500);
  saveTimers.set(key, timer);
}

function renderForum() {
  const { module, report, feedback, myRole, user } = state;
  const ev = report?.evidence || {};
  const schedule = module.forum.schedule
    .map((row) => `<tr><td>${escapeHtml(row.timeRange)}</td><td>${escapeHtml(row.duration)}</td><td>${escapeHtml(row.content)}</td></tr>`)
    .join("");
  const structure = module.forum.structure
    .map((row, index) => `<article class="card"><p class="kicker">第 ${index + 1} 步</p><h3>${escapeHtml(row.title)}</h3><p>${escapeHtml(row.detail)}</p></article>`)
    .join("");
  const questions = module.forum.questions
    .map((row, index) => `<li>${escapeHtml(row.content)}</li>`)
    .join("");
  const evidenceFields = module.roles
    .map((role) => {
      const mine = role.key === myRole?.key;
      return `
        <div class="field">
          <label for="ev-${role.key}">${escapeHtml(role.name)}的證據${mine ? "（由你填寫）" : "（由該角色同學填寫，你可預覽）"}</label>
          <textarea id="ev-${role.key}" data-role="${role.key}" ${mine ? "" : "readonly"}>${escapeHtml(ev[role.key] || "")}</textarea>
        </div>`;
    })
    .join("");
  app.innerHTML = `
    <p class="kicker">${escapeHtml(user.groupName || "研學論壇")}</p>
    <h1>晚間研學論壇</h1>
    <p class="lede">晚上不是只寫工作紙，而是舉行成果分享會。請按五分鐘結構整理本組成果，再提交給導遊查看。</p>
    ${feedback ? `<div class="callout"><strong>導遊回饋：<span class="level ${feedback.level}">${LEVEL_LABEL[feedback.level]}</span></strong>${escapeHtml(feedback.comment || "未有文字說明。")}</div>` : ""}
    <div class="card" style="overflow:auto;margin:20px 0">
      <h2>流程時間表</h2>
      <p class="muted">以下以晚上七時開始為例，導遊可按晚餐及就寢時間整體平移。</p>
      <table class="data">
        <thead><tr><th>時間</th><th>時長</th><th>環節</th></tr></thead>
        <tbody>${schedule}</tbody>
      </table>
    </div>
    <h2>五分鐘匯報結構</h2>
    <div class="stack">${structure}</div>
    <form class="card" id="report-form" style="margin-top:24px">
      <div class="toolbar">
        <h2>整理並提交本組成果</h2>
        <span class="muted" id="report-status">${report?.submittedAt ? "已提交　" + formatTime(report.submittedAt) : report ? "已有草稿　" + formatTime(report.updatedAt) : "尚未儲存"}</span>
      </div>
      <div class="field">
        <label for="opening">開場（約30秒）：考察地點與本組最想回答的問題</label>
        <textarea id="opening">${escapeHtml(report?.opening || "")}</textarea>
      </div>
      ${evidenceFields}
      <div class="field">
        <label for="conclusion">結論（約1分鐘）：本組學會了甚麼，以及仍未解答的問題</label>
        <textarea id="conclusion">${escapeHtml(report?.conclusion || "")}</textarea>
      </div>
      <div class="toolbar">
        <button class="btn ghost" type="button" id="save-draft">儲存草稿</button>
        <button class="btn" type="submit">提交本組匯報稿</button>
      </div>
      <p class="help">開場與結論可由組員共同修改。你的角色證據欄由你填寫；提交後仍可繼續修改並再次提交。</p>
      <p class="error" id="report-error" hidden></p>
    </form>
    <div class="card" style="margin-top:20px">
      <h2>導遊可能提出的討論問題</h2>
      <ol>${questions}</ol>
    </div>
  `;
  const save = async (submit) => {
    const errorEl = document.getElementById("report-error");
    errorEl.hidden = true;
    const evidence = {};
    if (myRole) evidence[myRole.key] = document.getElementById(`ev-${myRole.key}`).value;
    try {
      const result = await api("/api/student/report", {
        method: "PUT",
        body: {
          opening: document.getElementById("opening").value,
          conclusion: document.getElementById("conclusion").value,
          evidence,
          submit,
        },
      });
      state.report = result.report;
      document.getElementById("report-status").textContent = result.report.submittedAt
        ? (submit ? "已提交　" : "已儲存　") + formatTime(result.report.submittedAt || result.report.updatedAt)
        : "已儲存　" + formatTime(result.report.updatedAt);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    }
  };
  document.getElementById("save-draft").addEventListener("click", () => save(false));
  document.getElementById("report-form").addEventListener("submit", (event) => {
    event.preventDefault();
    save(true);
  });
}
