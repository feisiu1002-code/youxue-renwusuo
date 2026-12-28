(function () {
  const dataEl = document.getElementById("clear-data");
  const app = document.getElementById("clear-app");
  if (!dataEl || !app) return;

  const data = JSON.parse(dataEl.textContent || "{}");
  const roles = Array.isArray(data.roles) ? data.roles : [];
  const levels = Array.isArray(data.levels) ? data.levels : [];
  const live = document.getElementById("clear-live");
  const lede = document.getElementById("clear-lede");
  const panels = {
    start: document.getElementById("screen-start"),
    role: document.getElementById("screen-role"),
    level: document.getElementById("screen-level"),
    done: document.getElementById("screen-done"),
  };

  const state = {
    screen: "start",
    roleKey: "",
    cleared: 0,
    level: 1,
    arrived: false,
    solved: {},
  };

  function roleByKey(key) {
    return roles.find((role) => role.key === key) || null;
  }

  function say(text) {
    if (live) live.textContent = text || "";
  }

  function show(screen) {
    state.screen = screen;
    app.dataset.screen = screen;
    Object.keys(panels).forEach((key) => {
      if (panels[key]) panels[key].hidden = key !== screen;
    });
  }

  function unlockedThrough() {
    return Math.min(3, state.cleared + 1);
  }

  function renderTrail() {
    levels.forEach((level) => {
      const item = app.querySelector('[data-stop="' + level.index + '"]');
      const btn = app.querySelector('[data-stop-btn="' + level.index + '"]');
      const lock = app.querySelector('[data-lock="' + level.index + '"]');
      const stamp = app.querySelector('[data-stamp="' + level.index + '"]');
      const label = app.querySelector('[data-state="' + level.index + '"]');
      if (!item || !btn) return;
      const cleared = level.index <= state.cleared;
      const open = level.index <= unlockedThrough();
      const current = state.screen === "level" && state.level === level.index;
      item.classList.toggle("is-locked", !open);
      item.classList.toggle("is-cleared", cleared);
      item.classList.toggle("is-current", current);
      item.classList.toggle("is-ready", open && !cleared);
      btn.disabled = !open || state.screen === "start" || state.screen === "role" || state.screen === "done";
      if (state.screen === "level" && open) btn.disabled = false;
      if (lock) lock.hidden = open;
      if (stamp) stamp.hidden = !cleared;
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
    const role = roleByKey(state.roleKey);
    if (!level) return;
    document.getElementById("clear-level-kicker").textContent = level.levelLabel;
    document.getElementById("clear-level-title").textContent = level.visitPoint;
    document.getElementById("clear-role-now").textContent = role ? "你的角色：" + role.name : "";
    const img = document.getElementById("clear-photo-img");
    img.src = level.photo;
    img.alt = level.alt || level.visitPoint;
    document.getElementById("clear-photo-credit").textContent = level.credit || "";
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

  function phoneWorld() {
    return window.SzeClear3D ? window.SzeClear3D.get("phone") : null;
  }

  function photosByStop() {
    const photos = {};
    levels.forEach((level) => { photos[level.index] = level.photo; });
    return photos;
  }

  function syncPhoneWorld() {
    const world = phoneWorld();
    if (!world) return;
    world.setProgress({
      current: state.level,
      unlocked: unlockedThrough(),
      cleared: state.cleared,
      opened: [false, false, false],
      roleKey: state.roleKey,
    });
    world.setActive(state.screen === "level");
    world.resize();
  }

  function setPhoneArrived(arrived) {
    state.arrived = Boolean(arrived);
    syncQuiz();
    const objective = document.getElementById("phone-objective");
    const level = levels.find((item) => item.index === state.level);
    if (objective && level) {
      objective.textContent = state.arrived
        ? "已到達" + level.visitPoint + "。可以在下面回答本關問題。"
        : "點按地面，移動角色前往" + level.visitPoint + "。";
    }
  }

  function syncQuiz() {
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const qs = levelQuestions(level);
    const solved = solvedList(level);
    const count = solved.filter(Boolean).length;
    const ready = qs.length > 0 && count === qs.length;
    document.getElementById("clear-pass").disabled = !ready;
    const hint = document.getElementById("clear-hint");
    if (hint) {
      hint.textContent = ready
        ? "可以過關。"
        : "已答對 " + count + " / " + qs.length;
    }
    const world = phoneWorld();
    if (world) world.setProgress({ opened: [false, false, false], current: state.level, unlocked: unlockedThrough(), cleared: state.cleared, roleKey: state.roleKey });
  }

  function enterLevel(index) {
    if (index > unlockedThrough()) {
      say("這一關還未打開。先完成上一關。");
      return;
    }
    state.level = index;
    state.arrived = false;
    show("level");
    renderLevel();
    renderTrail();
    ensureWorlds();
    syncPhoneWorld();
    const world = phoneWorld();
    if (world) setPhoneArrived(world.debug().arrived);
    say("進入" + (levels.find((item) => item.index === index) || {}).levelLabel + "。");
    const panel = panels.level;
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function passLevel() {
    if (state.screen !== "level") return;
    const level = levels.find((item) => item.index === state.level) || levels[0];
    const qs = levelQuestions(level);
    if (!qs.length || solvedList(level).filter(Boolean).length < qs.length) return;
    state.cleared = Math.max(state.cleared, state.level);
    if (state.level >= 3) {
      showDone();
      return;
    }
    say(levels.find((item) => item.index === state.level).levelLabel + "已過關。下一關已打開。");
    enterLevel(state.level + 1);
  }

  function showDone() {
    show("done");
    const role = roleByKey(state.roleKey);
    document.getElementById("clear-done-role").textContent = role
      ? "你以「" + role.name + "」完成三關。"
      : "三個參訪點都已過關。";
    const list = document.getElementById("clear-done-list");
    list.innerHTML = levels
      .map((level) => {
        return (
          '<li><img src="' +
          level.photo +
          '" alt="' +
          (level.alt || level.visitPoint) +
          '"><span><strong>' +
          level.levelLabel +
          "</strong> " +
          level.visitPoint +
          '</span><em>已過關</em></li>'
        );
      })
      .join("");
    renderTrail();
    say("三個參訪點都已過關。");
  }

  function resetRoles() {
    state.roleKey = "";
    app.querySelectorAll(".clear-role").forEach((card) => {
      card.classList.remove("is-flipped", "is-picked");
      card.setAttribute("aria-pressed", "false");
    });
    document.getElementById("clear-role-picked").textContent = "尚未翻開角色卡。";
    document.getElementById("clear-enter-level").disabled = true;
  }

  function shuffleRoles() {
    const grid = document.getElementById("clear-role-grid");
    const cards = Array.from(grid.querySelectorAll(".clear-role"));
    for (let i = cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = cards[i];
      cards[i] = cards[j];
      cards[j] = tmp;
    }
    cards.forEach((card) => grid.appendChild(card));
    grid.classList.remove("is-shuffling");
    void grid.offsetWidth;
    grid.classList.add("is-shuffling");
    resetRoles();
    say("角色卡已洗牌。請點一張翻開。");
  }

  function pickRole(card) {
    const key = card.dataset.roleKey;
    const role = roleByKey(key);
    if (!role) return;
    state.roleKey = key;
    app.querySelectorAll(".clear-role").forEach((item) => {
      const picked = item === card;
      item.classList.toggle("is-picked", picked);
      item.classList.toggle("is-flipped", picked);
      item.setAttribute("aria-pressed", picked ? "true" : "false");
    });
    document.getElementById("clear-role-picked").textContent = "已翻開：" + role.name;
    document.getElementById("clear-enter-level").disabled = false;
    say("已翻開角色卡：" + role.name + "。");
  }

  function restart() {
    const world = phoneWorld();
    if (world) world.resetPlayer();
    state.arrived = false;
    state.cleared = 0;
    state.level = 1;
    state.roleKey = "";
    state.solved = {};
    resetRoles();
    show("start");
    renderTrail();
    say("已回到開局。");
  }

  document.getElementById("clear-start").addEventListener("click", () => {
    show("role");
    renderTrail();
    say("請抽一張角色卡。");
  });

  document.getElementById("clear-shuffle").addEventListener("click", shuffleRoles);

  document.getElementById("clear-role-grid").addEventListener("click", (event) => {
    const card = event.target.closest(".clear-role");
    if (card) pickRole(card);
  });

  document.getElementById("clear-enter-level").addEventListener("click", () => {
    if (!state.roleKey) return;
    state.cleared = 0;
    enterLevel(1);
  });

  document.getElementById("clear-quiz").addEventListener("click", (event) => {
    const btn = event.target.closest(".quiz-choice");
    if (btn && !btn.disabled) answerQuestion(Number(btn.dataset.q), Number(btn.dataset.choice));
  });

  document.getElementById("clear-pass").addEventListener("click", passLevel);
  document.getElementById("clear-again").addEventListener("click", restart);

  app.querySelector("#clear-trail").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-stop-btn]");
    if (!btn || btn.disabled) return;
    enterLevel(Number(btn.dataset.stopBtn));
  });

  show("start");
  renderTrail();

  let worldsBound = false;
  function ensureWorlds() {
    if (!window.SzeClear3D) return;
    const phone = window.SzeClear3D.ensure("phone", photosByStop());
    if (!worldsBound && phone) {
      worldsBound = true;
      phone.onArrive((index) => {
        if (state.screen !== "level") return;
        setPhoneArrived(index === state.level);
        if (index === state.level) say("已到達" + (levels.find((item) => item.index === state.level) || {}).visitPoint + "。");
      });
          }
    if (phone) phone.setActive(state.screen === "level");
  }

  window.addEventListener("sze-clear-3d-ready", () => {
    ensureWorlds();
    if (state.screen === "level") syncPhoneWorld();
  });
  window.addEventListener("resize", () => {
    const phone = phoneWorld();
    if (phone) phone.resize();
  });

  document.getElementById("phone-walk").addEventListener("click", () => {
    const world = phoneWorld();
    if (world) world.walkToStop(state.level);
  });
  document.querySelectorAll("[data-nudge]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const world = phoneWorld();
      if (!world) return;
      world.nudge(Number(btn.dataset.dx), Number(btn.dataset.dz));
    });
  });

  ensureWorlds();

})();
