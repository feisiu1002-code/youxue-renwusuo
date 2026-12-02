import { api, escapeHtml, formatTime } from "/js/api.js";

const NAME_KEY = "youxue-share-name";
const POLL_MS = 5000;

function currentRouteCode() {
  return document.getElementById("route-share")?.dataset.routeCode || window.ROUTE_CODE || "";
}

function readSavedName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

function saveName(value) {
  try {
    localStorage.setItem(NAME_KEY, value);
  } catch {
    // Ignore private-mode storage errors.
  }
}

function fillSavedNames() {
  const saved = readSavedName();
  if (!saved) return;
  document.querySelectorAll(".task-answer [name=displayName]").forEach((input) => {
    if (!input.value) input.value = saved;
  });
}

function renderAnswerList(answers) {
  const list = document.getElementById("route-share-list");
  if (!list) return;
  if (!answers.length) {
    list.innerHTML = `<p class="share-empty">尚未有隊伍分享。完成觀察後，可在上方任務的網上作答區提交。</p>`;
    return;
  }
  list.innerHTML = answers
    .map(
      (item) => `
    <article class="share-item">
      <header>
        <strong>${escapeHtml(item.displayName)}</strong>
        <span>${escapeHtml(item.visitPoint || "本線路觀察")}</span>
        <time datetime="${escapeHtml(item.createdAt)}">${escapeHtml(formatTime(item.createdAt))}</time>
      </header>
      <p>${escapeHtml(item.body)}</p>
    </article>`
    )
    .join("");
}

async function refreshAnswers() {
  const code = currentRouteCode();
  const list = document.getElementById("route-share-list");
  if (!code || !list) return;
  try {
    const data = await api(`/api/routes/${encodeURIComponent(code)}/answers`);
    renderAnswerList(data.answers || []);
  } catch (error) {
    if (!list.dataset.loaded) {
      list.innerHTML = `<p class="share-empty">${escapeHtml(error.message || "暫時未能載入分享。")}</p>`;
    }
  }
  list.dataset.loaded = "1";
}

function startPolling() {
  const tick = () => {
    if (document.visibilityState === "hidden") return;
    refreshAnswers();
  };
  window.setInterval(tick, POLL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshAnswers();
  });
}

function bindAnswerForms() {
  document.querySelectorAll("form.task-answer").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const code = currentRouteCode();
      const ok = form.querySelector(".okmsg");
      const err = form.querySelector(".error");
      ok.hidden = true;
      err.hidden = true;
      const displayName = form.querySelector("[name=displayName]").value.trim();
      const body = form.querySelector("[name=body]").value.trim();
      if (displayName) saveName(displayName);
      fillSavedNames();
      try {
        await api(`/api/routes/${encodeURIComponent(code)}/answers`, {
          method: "POST",
          body: {
            displayName,
            body,
            taskId: Number(form.dataset.taskId) || undefined,
          },
        });
        form.querySelector("[name=body]").value = "";
        ok.hidden = false;
        ok.textContent = "已提交，分享區會顯示這則觀察。";
        await refreshAnswers();
        document.getElementById("route-share")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (error) {
        err.hidden = false;
        err.textContent = error.message;
      }
    });
    form.querySelector("[name=displayName]")?.addEventListener("change", (event) => {
      const value = event.target.value.trim();
      if (value) {
        saveName(value);
        fillSavedNames();
      }
    });
  });
}

if (document.getElementById("route-share") || document.querySelector("form.task-answer")) {
  fillSavedNames();
  bindAnswerForms();
  refreshAnswers();
  startPolling();
}
