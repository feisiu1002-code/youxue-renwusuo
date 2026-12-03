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
        <span>${escapeHtml(state.user.displayName)}</span>
        <button class="btn ghost small" type="button" id="logout-btn">登出</button>
      </div>
    </header>
    <main class="wrap app-shell" style="padding-top:28px">
      <p class="lede" style="margin:0 0 16px;max-width:62ch">這是「百利國際文化交流中心 - 遊學小任務」的職員後台。交流線路入口屬於同根同心內地交流計劃；示範模組、角色卡與隊伍代碼屬於香港本地考察示範，不要把兩套資料混用。</p>
      <nav class="app-nav" aria-label="後台">
        <button type="button" data-view="routes">同根同心線路入口</button>
        <button type="button" data-view="groups">組別／隊伍代碼</button>
        <button type="button" data-view="module">香港考察示範模組</button>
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

function renderRoutes() {
  const routes = state.routes || [];
  const forms = routes
    .map((route) => {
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
    })
    .join("");
  panel().innerHTML = `
    <p class="kicker">後台</p>
    <h2>交流線路入口</h2>
    <p class="lede">每條交流線路都有自己的專屬入口。學生由該網址進入本線路任務學習，不必輸入共用隊伍代碼。你可以在此修改線路名稱、顯示編號、地點、行程日數、對象、備註、學習目標，以及各線路的學習任務、角色卡與「創新科技元素」。入口路徑（例如 <code>/routes/N1</code>）不能更改，以免公開網址失效。</p>
    <div class="stack">${forms || "<p>尚未載入線路。</p>"}</div>
    <p class="footer-note" style="margin-top:16px">共 ${routes.length} 條線路。修改儲存後，首頁目錄、線路入口與任務學習頁會同步更新。</p>`;
  panel().querySelectorAll("form[data-code]").forEach((form) => {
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
