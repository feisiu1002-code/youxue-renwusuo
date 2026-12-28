(function () {
  const dataEl = document.getElementById("clear-data");
  const app = document.getElementById("clear-app");
  if (!dataEl || !app) return;

  const data = JSON.parse(dataEl.textContent || "{}");
  const levels = Array.isArray(data.levels) ? data.levels : [];
  const live = document.getElementById("clear-live");

  const state = {
    screen: "level",
    cleared: 0,
    level: 1,
    solved: {},
  };

  function say(text) {
    if (live) live.textContent = text || "";
  }

  function unlockedThrough() {
    return Math.min(3, state.cleared + 1);
  }

  function renderTrail() {
    levels.forEach((level) => {
      const item = app.querySelector('[data-stop="' + level.index + '"]');
      const label = app.querySelector('[data-state="' + level.index + '"]');
      if (!item) return;
      const cleared = level.index <= state.cleared;
      const open = level.index <= unlockedThrough();
      const current = state.screen === "level" && state.level === level.index;
      item.classList.toggle("is-locked", !open);
      item.classList.toggle("is-cleared", cleared);
      item.classList.toggle("is-current", current);
      item.classList.toggle("is-ready", open && !cleared);
      if (current) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      if (label) {
        if (cleared) label.textContent = "已過關";
        else if (!open) label.textContent = "未解鎖";
        else if (current) label.textContent = "進行中";
        else label.textContent = "可以進入";
      }
    });
  }

  function renderLevel() {
    const level = levels.find((item) => item.index === state.level) || levels[0];
    if (!level) return;
    document.getElementById("clear-level-kicker").textContent = level.levelLabel;
    document.getElementById("clear-level-place").textContent = level.visitPoint;
    renderQuiz(level);
    syncQuiz();
  }

  const NUMS = ["一", "二", "三", "四", "五", "六"];

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function levelQuestions(level) {
    return level && Array.isArray(level.questions) ? level.questions : [];
  }

  function solvedList(level) {
    const qs = levelQuestions(level);
    if (!state.solved[level.index]) state.solved[level.index] = qs.map(() => false);
    return state.solved[level.index];
  }

  function renderQuiz(level) {
    const box = document.getElementById("clear-quiz");
    const qs = levelQuestions(level);
    const solved = solvedList(level);
    box.innerHTML = qs.map((item, qi) => {
      const choices = (item.choices || []).map((choice, ci) =>
        '<button type="button" class="quiz-choice" data-q="' + qi + '" data-choice="' + ci + '"><span class="quiz-choice-no">' + String.fromCharCode(65 + ci) + '</span><span>' + esc(choice) + '</span></button>'
      ).join("");
      return '<article class="quiz-card" data-quiz="' + qi + '">' +
        '<p class="quiz-no">問題' + NUMS[qi] + '</p>' +
        '<h3 class="quiz-question">' + esc(item.q) + '</h3>' +
        '<div class="quiz-choices" role="group" aria-label="問題' + NUMS[qi] + '的答案">' + choices + '</div>' +
        '<p class="quiz-feedback" data-feedback="' + qi + '" aria-live="polite"></p>' +
        '</article>';
    }).join("");
    solved.forEach((done, qi) => { if (done) markSolved(qi); });
  }

  function markSolved(qi) {
    const card = document.querySelector('#clear-quiz [data-quiz="' + qi + '"]');
    if (!card) return;
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const answer = levelQuestions(level)[qi].answer;
    card.classList.add("is-solved");
    card.querySelectorAll(".quiz-choice").forEach((btn) => {
      btn.disabled = true;
      btn.classList.toggle("is-correct", Number(btn.dataset.choice) === answer);
      btn.classList.remove("is-wrong");
    });
    const fb = card.querySelector(".quiz-feedback");
    fb.textContent = "答對";
    fb.className = "quiz-feedback is-correct";
  }

  function answerQuestion(qi, ci) {
    if (state.screen !== "level") return;
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const qs = levelQuestions(level);
    if (qi < 0 || qi >= qs.length) return;
    const solved = solvedList(level);
    if (solved[qi]) return;
    const card = document.querySelector('#clear-quiz [data-quiz="' + qi + '"]');
    const fb = card.querySelector(".quiz-feedback");
    if (ci === qs[qi].answer) {
      solved[qi] = true;
      markSolved(qi);
      say("問題" + NUMS[qi] + "：答對。");
    } else {
      card.querySelectorAll(".quiz-choice").forEach((btn) => {
        btn.classList.toggle("is-wrong", Number(btn.dataset.choice) === ci);
      });
      fb.textContent = "再試一次";
      fb.className = "quiz-feedback is-wrong";
      say("問題" + NUMS[qi] + "：再試一次。");
    }
    syncQuiz();
  }

  function syncQuiz() {
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const qs = levelQuestions(level);
    const solved = solvedList(level);
    const count = solved.filter(Boolean).length;
    const ready = qs.length > 0 && count === qs.length;
    document.getElementById("clear-pass").disabled = !ready;
    document.getElementById("clear-hint").textContent = ready
      ? "可以過關。"
      : "已答對 " + count + " / " + qs.length;
  }

  function backToTop() {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }

  function enterLevel(index) {
    if (index > unlockedThrough()) {
      say("這一關還未打開。先完成上一關。");
      return;
    }
    state.level = index;
    state.screen = "level";
    app.dataset.screen = "level";
    document.getElementById("clear-level-head").hidden = false;
    document.getElementById("clear-questions").hidden = false;
    document.getElementById("screen-done").hidden = true;
    renderLevel();
    renderTrail();
    say("進入" + (levels.find((item) => item.index === index) || {}).levelLabel + "。");
  }

  function passLevel() {
    if (state.screen !== "level") return;
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const qs = levelQuestions(level);
    if (!qs.length || solvedList(level).filter(Boolean).length < qs.length) return;
    state.cleared = Math.max(state.cleared, state.level);
    if (state.level >= 3) {
      state.screen = "done";
      app.dataset.screen = "done";
      document.getElementById("clear-level-head").hidden = true;
      document.getElementById("clear-questions").hidden = true;
      document.getElementById("screen-done").hidden = false;
      renderTrail();
      say("三個參訪點都已過關。");
    } else {
      enterLevel(state.level + 1);
    }
    backToTop();
  }

  function restart() {
    state.cleared = 0;
    state.level = 1;
    state.solved = {};
    enterLevel(1);
    backToTop();
  }

  document.getElementById("clear-quiz").addEventListener("click", (event) => {
    const btn = event.target.closest(".quiz-choice");
    if (btn && !btn.disabled) answerQuestion(Number(btn.dataset.q), Number(btn.dataset.choice));
  });

  document.getElementById("clear-pass").addEventListener("click", passLevel);
  document.getElementById("clear-again").addEventListener("click", restart);

  renderLevel();
  renderTrail();
})();
