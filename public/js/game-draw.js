"use strict";

(function () {
  const DECK_SIZE = 20;
  const GATHER_MS = 620;
  const DEAL_STAGGER = 32;
  const DEAL_MS = 560;
  const FLY_MS = 680;
  const FLIP_MS = 720;
  const PARK_MS = 520;

  const HINT = {
    scatter: "請按住牌堆中心，拖動洗牌。",
    fan: "請憑直覺抽一張。",
    next: "下一位隊友，請憑直覺抽一張。",
    slotted: "點開牌面，查看你的角色。",
    complete: "四張角色已抽齊。下面是各關的現場行動。",
  };

  const rootRoles = readRoles();
  if (!rootRoles.length) return;

  const table = document.getElementById("draw-table");
  const stage = document.getElementById("draw-stage");
  const slotEl = document.getElementById("draw-slot");
  const hintEl = document.getElementById("draw-hint");
  const statusEl = document.getElementById("draw-status");
  const actionBtn = document.getElementById("draw-action");
  if (!table || !stage || !slotEl || !hintEl || !statusEl || !actionBtn) return;

  const state = {
    phase: "scatter",
    cards: [],
    remaining: shuffleList(rootRoles.slice()),
    drawn: [],
    selected: null,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    lastT: 0,
    inertiaId: 0,
    busy: false,
  };

  init();

  function readRoles() {
    const node = document.getElementById("game-draw-roles");
    if (!node) return [];
    try {
      const data = JSON.parse(node.textContent || "[]");
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("無法讀取角色資料", err);
      return [];
    }
  }

  function init() {
    for (let i = 0; i < DECK_SIZE; i += 1) {
      const card = createCard(i);
      state.cards.push(card);
      stage.appendChild(card.el);
    }
    scatterCards(false);
    setPhase("scatter");
    bind();
    window.addEventListener("resize", onResize);
  }

  function createCard(index) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "draw-card";
    el.dataset.index = String(index);
    el.setAttribute("aria-label", "牌背");
    el.innerHTML = `
      <span class="draw-card-3d">
        <span class="draw-card-face draw-card-back" aria-hidden="true"></span>
        <span class="draw-card-face draw-card-front"></span>
      </span>
    `;
    const follow = 0.58 + (index % 7) * 0.08;
    const spin = 0.1 + ((index * 13) % 9) * 0.02;
    const tumble = ((index % 5) - 2) * 0.2;
    return {
      el,
      index,
      x: 0,
      y: 0,
      rot: 0,
      scale: 1,
      z: index + 1,
      follow,
      spin,
      tumble,
      fanIndex: index,
      role: null,
      place: "pile",
    };
  }

  function bind() {
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    stage.addEventListener("lostpointercapture", onPointerUp);
    actionBtn.addEventListener("click", onAction);
    state.cards.forEach((card) => {
      card.el.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        onCardClick(card);
      });
    });
  }

  function setPhase(phase) {
    state.phase = phase;
    stage.classList.remove("is-shuffling", "is-fan", "is-slotted", "is-flipped", "is-complete", "is-scatter");
    const map = {
      scatter: "is-scatter",
      shuffling: "is-shuffling",
      gathered: "is-scatter",
      dealing: "is-fan",
      fan: "is-fan",
      flying: "is-fan",
      slotted: "is-slotted",
      flipped: "is-flipped",
      complete: "is-complete",
    };
    stage.classList.add(map[phase] || "");
    const slotVisible =
      phase === "fan" ||
      phase === "flying" ||
      phase === "slotted" ||
      phase === "flipped" ||
      phase === "dealing";
    const hasCurrent = Boolean(state.selected);
    slotEl.classList.toggle("is-ready", slotVisible);
    slotEl.classList.toggle("has-card", hasCurrent && (phase === "slotted" || phase === "flipped" || phase === "flying" || phase === "complete"));
    table.classList.toggle("is-complete", phase === "complete");

    if (phase === "scatter" || phase === "shuffling") {
      hintEl.textContent = HINT.scatter;
      actionBtn.hidden = false;
      actionBtn.textContent = "洗好了，收牌";
      actionBtn.disabled = phase === "shuffling";
      statusEl.textContent = "";
      syncSlotEl(null, false);
    } else if (phase === "fan") {
      hintEl.textContent = state.drawn.length ? HINT.next : HINT.fan;
      actionBtn.hidden = true;
      actionBtn.disabled = false;
      syncSlotEl(incomingSlotPos(), true);
    } else if (phase === "slotted") {
      hintEl.textContent = HINT.slotted;
      actionBtn.hidden = true;
      syncSlotEl(incomingSlotPos(), true);
    } else if (phase === "flipped") {
      const role = state.selected && state.selected.role;
      hintEl.textContent = role ? `你抽到：${role.name}` : HINT.slotted;
      statusEl.textContent = "";
      actionBtn.hidden = false;
      actionBtn.disabled = false;
      actionBtn.textContent = state.remaining.length === 0 ? "重新開始" : "再抽一張，給下一位隊友";
      syncSlotEl(incomingSlotPos(), true);
    } else if (phase === "complete") {
      hintEl.textContent = HINT.complete;
      actionBtn.hidden = false;
      actionBtn.disabled = false;
      actionBtn.textContent = "重新開始";
      syncSlotEl(null, false);
    } else {
      actionBtn.disabled = true;
    }
    refreshLiveCards();
  }

  function refreshLiveCards() {
    state.cards.forEach((card) => {
      const live =
        (state.phase === "fan" && card.place === "fan") ||
        (state.phase === "slotted" && card === state.selected);
      card.el.classList.toggle("is-live", live);
      card.el.tabIndex = live ? 0 : -1;
      if (card.place === "fan" && state.phase === "fan") {
        card.el.setAttribute("aria-label", "面向下的角色卡，點選抽出");
      } else if (card === state.selected && state.phase === "slotted") {
        card.el.setAttribute("aria-label", "點開牌面，查看你的角色");
      } else if (card.role && (card.place === "drawn" || card.place === "slot")) {
        card.el.setAttribute("aria-label", card.role.name);
      } else {
        card.el.setAttribute("aria-label", "牌背");
      }
    });
  }

  function scatterCards(animate) {
    resetResultSize();
    state.cards.forEach((card, i) => {
      const { width: w, height: h } = size();
      const radiusX = Math.min(86, w * 0.16);
      const radiusY = Math.min(70, h * 0.12);
      const angle = (i / DECK_SIZE) * Math.PI * 2 + (hash(i, 3) - 0.5) * 0.8;
      const r = 0.25 + hash(i, 1);
      card.x = Math.cos(angle) * radiusX * r + (hash(i, 5) - 0.5) * 28;
      card.y = Math.sin(angle) * radiusY * r + 20 + (hash(i, 7) - 0.5) * 22;
      card.rot = hash(i, 9) * 100 - 50;
      card.scale = 1;
      card.z = i + 1;
      card.place = "pile";
      card.role = null;
      card.el.classList.remove("is-flipped", "is-flipping", "is-result", "is-parked");
      fillFront(card, null);
      setTransition(card, animate ? 450 : 0, "cubic-bezier(0.22, 0.8, 0.28, 1)");
      apply(card);
    });
    recenterPile(1);
    state.cards.forEach((card) => apply(card));
  }

  function onPointerDown(event) {
    if (state.busy) return;
    if (state.phase !== "scatter" && state.phase !== "shuffling") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest && event.target.closest(".draw-toolbar, .draw-btn")) return;
    event.preventDefault();
    stopInertia();
    state.pointerId = event.pointerId;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.velX = 0;
    state.velY = 0;
    state.lastT = performance.now();
    state.phase = "shuffling";
    stage.classList.add("is-shuffling");
    actionBtn.disabled = true;
    try {
      stage.setPointerCapture(event.pointerId);
    } catch (err) {
      /* ignore */
    }
    state.cards.forEach((card) => setTransition(card, 0));
  }

  function onPointerMove(event) {
    if (state.pointerId !== event.pointerId) return;
    if (state.phase !== "shuffling") return;
    event.preventDefault();
    const now = performance.now();
    const dt = Math.max(8, now - state.lastT);
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.velX = state.velX * 0.45 + (dx / dt) * 16 * 0.55;
    state.velY = state.velY * 0.45 + (dy / dt) * 16 * 0.55;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.lastT = now;
    nudgeDeck(dx, dy);
  }

  function onPointerUp(event) {
    if (state.pointerId == null) return;
    if (event && state.pointerId !== event.pointerId && event.type !== "pointercancel") return;
    try {
      if (state.pointerId != null) stage.releasePointerCapture(state.pointerId);
    } catch (err) {
      /* ignore */
    }
    state.pointerId = null;
    if (state.phase === "shuffling") {
      stage.classList.remove("is-shuffling");
      state.phase = "scatter";
      actionBtn.disabled = false;
      startInertia();
    }
  }

  function nudgeDeck(dx, dy) {
    const bounds = deckBounds();
    state.cards.forEach((card) => {
      if (card.place !== "pile") return;
      card.x += dx * card.follow * 0.32 + -dy * card.tumble * 0.55;
      card.y += dy * card.follow * 0.32 + dx * card.tumble * 0.55;
      card.rot += (dx * 0.3 + dy * 0.16) * card.spin * 4.2;
      card.z = 10 + Math.round((card.x + card.y + card.rot) % 40) + card.index;
    });
    recenterPile(0.88);
    state.cards.forEach((card) => {
      if (card.place !== "pile") return;
      clamp(card, bounds);
      apply(card);
    });
  }

  function pileHome() {
    return { x: 0, y: 20 };
  }

  function recenterPile(strength) {
    const pile = state.cards.filter((card) => card.place === "pile");
    if (!pile.length) return;
    const cx = pile.reduce((sum, card) => sum + card.x, 0) / pile.length;
    const cy = pile.reduce((sum, card) => sum + card.y, 0) / pile.length;
    const home = pileHome();
    const ox = (home.x - cx) * strength;
    const oy = (home.y - cy) * strength;
    pile.forEach((card) => {
      card.x += ox;
      card.y += oy;
    });
  }

  function startInertia() {
    stopInertia();
    let vx = state.velX * 0.45;
    let vy = state.velY * 0.45;
    const max = 14;
    vx = Math.max(-max, Math.min(max, vx));
    vy = Math.max(-max, Math.min(max, vy));
    const tick = () => {
      vx *= 0.82;
      vy *= 0.82;
      if (Math.hypot(vx, vy) < 0.2) {
        recenterPile(1);
        state.cards.forEach((card) => {
          if (card.place === "pile") {
            clamp(card);
            apply(card);
          }
        });
        state.inertiaId = 0;
        return;
      }
      nudgeDeck(vx, vy);
      state.inertiaId = requestAnimationFrame(tick);
    };
    state.inertiaId = requestAnimationFrame(tick);
  }

  function stopInertia() {
    if (state.inertiaId) {
      cancelAnimationFrame(state.inertiaId);
      state.inertiaId = 0;
    }
  }

  function onAction() {
    if (state.busy) return;
    if (state.phase === "scatter" || state.phase === "shuffling") {
      gatherThenDeal();
      return;
    }
    if (state.phase === "flipped" && state.remaining.length > 0) {
      parkSelectedThenContinue();
      return;
    }
    if (state.phase === "flipped" || state.phase === "complete") {
      restart();
    }
  }

  function gatherThenDeal() {
    stopInertia();
    if (state.pointerId != null) {
      try {
        stage.releasePointerCapture(state.pointerId);
      } catch (err) {
        /* ignore */
      }
      state.pointerId = null;
    }
    state.busy = true;
    setPhase("gathered");
    hintEl.textContent = "正在收牌。";
    const pile = state.cards.filter((card) => card.place !== "drawn");
    pile.forEach((card, i) => {
      card.x = (i % 2 === 0 ? -0.55 : 0.55) * i * 0.45;
      card.y = 18 - i * 0.42;
      card.rot = (i % 2 === 0 ? -0.2 : 0.2) * i * 0.25;
      card.scale = 1;
      card.z = i + 2;
      card.place = "pile";
      setTransition(card, GATHER_MS, "cubic-bezier(0.22, 0.9, 0.2, 1)");
      apply(card);
    });
    window.setTimeout(() => {
      dealFan();
    }, GATHER_MS + 80);
  }

  function dealFan() {
    setPhase("dealing");
    hintEl.textContent = "正在發牌。";
    const waiting = state.cards.filter((card) => card.place !== "drawn");
    waiting.forEach((card, i) => {
      card.fanIndex = i;
    });
    const layout = fanPositions(waiting.length);
    waiting.forEach((card, i) => {
      const pos = layout[i];
      window.setTimeout(() => {
        card.x = pos.x;
        card.y = pos.y;
        card.rot = pos.rot;
        card.scale = 1;
        card.z = i + 2;
        card.place = "fan";
        setTransition(card, DEAL_MS, "cubic-bezier(0.2, 0.85, 0.22, 1)");
        apply(card);
      }, i * DEAL_STAGGER);
    });
    const total = DEAL_MS + Math.max(0, waiting.length - 1) * DEAL_STAGGER + 40;
    window.setTimeout(() => {
      state.busy = false;
      setPhase("fan");
      prepareIncomingLayout(false);
    }, total);
  }

  function onCardClick(card) {
    if (state.busy) return;
    if (state.phase === "fan" && card.place === "fan") {
      pickCard(card);
      return;
    }
    if (state.phase === "slotted" && card === state.selected) {
      flipSelected();
    }
  }

  function pickCard(card) {
    if (!state.remaining.length) return;
    state.busy = true;
    setPhase("flying");
    const role = state.remaining.shift();
    card.role = role;
    fillFront(card, role);
    state.selected = card;
    const { cardW, resultW } = size();
    const dest = incomingSlotPos();
    applyResultSize(dest.w, dest.h);
    const fromScale = cardW / dest.w;
    setTransition(card, 0);
    card.place = "slot";
    card.scale = fromScale;
    apply(card);
    syncSlotEl(dest, true);
    slotEl.classList.add("has-card");
    requestAnimationFrame(() => {
      card.x = dest.x;
      card.y = dest.y;
      card.rot = 0;
      card.scale = 1;
      card.z = 80;
      setTransition(card, FLY_MS, "cubic-bezier(0.22, 0.82, 0.18, 1)");
      apply(card);
    });
    window.setTimeout(() => {
      state.busy = false;
      setPhase("slotted");
    }, FLY_MS + 30);
  }

  function flipSelected() {
    const card = state.selected;
    if (!card || state.busy) return;
    state.busy = true;
    card.el.classList.remove("is-flipped");
    card.el.classList.add("is-flipping");
    window.setTimeout(() => {
      card.el.classList.remove("is-flipping");
      card.el.classList.add("is-flipped");
      state.drawn.push(card.role);
      markLegend(card.role.key, true);
      state.busy = false;
      if (state.remaining.length === 0) {
        layoutAllRevealed(true);
        const role = card.role;
        statusEl.textContent = "";
        setPhase("complete");
      } else {
        setPhase("flipped");
      }
    }, FLIP_MS);
  }

  function parkSelectedThenContinue() {
    const card = state.selected;
    if (!card) {
      setPhase("fan");
      return;
    }
    state.busy = true;
    card.place = "drawn";
    state.selected = null;
    slotEl.classList.remove("has-card");
    const parked = revealedCards();
    const pack = packLayout(parked.length);
    applyResultSize(pack.w, pack.h);
    parked.forEach((item, i) => {
      const dest = pack.positions[i];
      item.x = dest.x;
      item.y = dest.y;
      item.rot = 0;
      item.scale = 1;
      item.z = 24 + i;
      setTransition(item, PARK_MS, "cubic-bezier(0.22, 0.8, 0.22, 1)");
      apply(item);
    });
    window.setTimeout(() => {
      state.busy = false;
      statusEl.textContent = "";
      setPhase("fan");
      prepareIncomingLayout(true);
      layoutFanOnly();
    }, PARK_MS + 20);
  }

  function layoutAllRevealed(animate) {
    const all = revealedCards();
    if (state.selected && !all.includes(state.selected)) all.push(state.selected);
    const pack = packLayout(all.length);
    applyResultSize(pack.w, pack.h);
    all.forEach((card, i) => {
      const dest = pack.positions[i];
      card.place = "drawn";
      card.x = dest.x;
      card.y = dest.y;
      card.rot = 0;
      card.scale = 1;
      card.z = 30 + i;
      setTransition(card, animate ? PARK_MS : 240, "cubic-bezier(0.22, 0.8, 0.22, 1)");
      apply(card);
    });
    state.selected = null;
    fadeFan(true);
  }

  function layoutFanOnly() {
    const waiting = state.cards.filter((card) => card.place === "fan");
    const layout = fanPositions(DECK_SIZE);
    waiting.forEach((card) => {
      const pos = layout[card.fanIndex] || layout[0];
      card.x = pos.x;
      card.y = pos.y;
      card.rot = pos.rot;
      setTransition(card, 280, "ease-out");
      apply(card);
    });
  }

  function fadeFan(hide) {
    state.cards
      .filter((card) => card.place === "fan")
      .forEach((card) => {
        card.el.style.opacity = hide ? "0" : "";
        card.el.style.visibility = hide ? "hidden" : "";
        card.el.style.pointerEvents = "none";
        if (hide) {
          card.z = 1;
          apply(card);
        }
      });
  }

  function restart() {
    stopInertia();
    state.busy = false;
    state.selected = null;
    state.drawn = [];
    state.remaining = shuffleList(rootRoles.slice());
    rootRoles.forEach((role) => markLegend(role.key, false));
    slotEl.classList.remove("has-card");
    state.cards.forEach((card) => {
      card.el.style.opacity = "";
    });
    scatterCards(true);
    setPhase("scatter");
  }

  function fillFront(card, role) {
    const front = card.el.querySelector(".draw-card-front");
    if (!front) return;
    if (!role) {
      front.innerHTML = "";
      return;
    }
    const img = role.art
      ? `<span class="draw-card-art"><img src="${escapeAttr(role.art)}" alt="" style="object-position:${escapeAttr(role.artPosition || "center")}"></span>`
      : `<span class="draw-card-art"></span>`;
    front.innerHTML = `
      ${img}
      <span class="draw-card-copy">
        <span class="draw-card-title${role.name.length >= 10 ? " is-long" : ""}">${escapeHtml(role.name)}</span>
        <span class="draw-card-brief">${roleBriefHtml(role)}</span>
      </span>
    `;
  }

  function markLegend(key, drawn) {
    const chip = document.querySelector(`.game-role-chip[data-role-key="${cssEscape(key)}"]`);
    if (chip) chip.classList.toggle("is-drawn", drawn);
  }

  function onResize() {
    if (state.busy || state.pointerId != null) return;
    if (state.phase === "fan" || state.phase === "complete" || state.phase === "flipped" || state.phase === "slotted") {
      relayoutSettled();
    }
  }

  function relayoutSettled() {
    if (state.phase === "complete") {
      layoutAllRevealed(false);
      return;
    }
    const parked = revealedCards().filter((card) => card !== state.selected);
    if (parked.length) {
      const pack = packLayout(parked.length);
      applyResultSize(pack.w, pack.h);
      parked.forEach((card, i) => {
        const dest = pack.positions[i];
        card.x = dest.x;
        card.y = dest.y;
        card.rot = 0;
        card.scale = 1;
        setTransition(card, 240, "ease-out");
        apply(card);
      });
    } else {
      resetResultSize();
    }
    if (state.selected && state.selected.place === "slot") {
      const dest = incomingSlotPos();
      applyResultSize(dest.w, dest.h);
      state.selected.x = dest.x;
      state.selected.y = dest.y;
      state.selected.rot = 0;
      state.selected.scale = 1;
      setTransition(state.selected, 240, "ease-out");
      apply(state.selected);
      syncSlotEl(dest, true);
    } else if (state.phase === "fan") {
      syncSlotEl(incomingSlotPos(), true);
    }
    layoutFanOnly();
  }

  function revealedCards() {
    const order = [];
    state.drawn.forEach((role) => {
      const card = state.cards.find((item) => item.role && item.role.key === role.key && (item.place === "drawn" || item.place === "slot"));
      if (card && !order.includes(card)) order.push(card);
    });
    return order;
  }

  function packLayout(count) {
    const { width, height, resultW, resultH } = size();
    const n = Math.max(count, 1);
    const mobile = width < 720;
    const gap = mobile ? 10 : 16;
    const inset = mobile ? 16 : 28;

    if (mobile && n >= 2) {
      const cols = 2;
      const w = Math.min(resultW, Math.floor((width - inset * 2 - gap) / cols));
      const maxH = Math.floor((height - 36) / 2) - gap;
      const h = Math.min(Math.round(w * (resultH / resultW)), maxH);
      const rows = Math.ceil(n / cols);
      const gridW = cols * w + gap;
      const originX = -gridW / 2 + w / 2;
      const originY = -height / 2 + 14 + h / 2;
      const positions = [];
      for (let i = 0; i < n; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        positions.push({
          x: originX + col * (w + gap),
          y: originY + row * (h + gap),
        });
      }
      return { w, h, positions, bottom: originY + (rows - 1) * (h + gap) + h / 2 };
    }

    const w = n === 1 ? resultW : Math.min(resultW, Math.floor((width - inset * 2 - gap * (n - 1)) / n));
    const h = Math.round(w * (resultH / resultW));
    const rowW = n * w + (n - 1) * gap;
    const originX = -rowW / 2 + w / 2;
    const originY = -height / 2 + 16 + h / 2;
    const positions = [];
    for (let i = 0; i < n; i += 1) {
      positions.push({ x: originX + i * (w + gap), y: originY });
    }
    return { w, h, positions, bottom: originY + h / 2 };
  }

  function prepareIncomingLayout(animate) {
    const parked = revealedCards().filter((card) => card.place === "drawn");
    const pack = packLayout(parked.length + 1);
    applyResultSize(pack.w, pack.h);
    parked.forEach((card, i) => {
      const dest = pack.positions[i];
      card.x = dest.x;
      card.y = dest.y;
      card.rot = 0;
      card.scale = 1;
      setTransition(card, animate ? 280 : 0, "ease-out");
      apply(card);
    });
    const pos = pack.positions[parked.length];
    const dest = { x: pos.x, y: pos.y, w: pack.w, h: pack.h, bottom: pack.bottom };
    syncSlotEl(dest, true);
    return dest;
  }

  function incomingSlotPos() {
    const nextIndex = state.drawn.length;
    const pack = packLayout(nextIndex + 1);
    const pos = pack.positions[nextIndex];
    return { x: pos.x, y: pos.y, w: pack.w, h: pack.h, bottom: pack.bottom };
  }

  function syncSlotEl(pos, visible) {
    if (!pos || !visible) {
      slotEl.classList.remove("is-ready");
      return;
    }
    slotEl.style.width = `${pos.w}px`;
    slotEl.style.height = `${pos.h}px`;
    slotEl.style.left = `calc(50% + ${pos.x}px)`;
    slotEl.style.top = `calc(50% + ${pos.y}px)`;
    slotEl.style.transform = "translate(-50%, -50%)";
    slotEl.classList.add("is-ready");
  }

  function applyResultSize(w, h) {
    if (!w || !h) return;
    table.style.setProperty("--draw-result-w", `${Math.round(w)}px`);
    table.style.setProperty("--draw-result-h", `${Math.round(h)}px`);
  }

  function resetResultSize() {
    table.style.removeProperty("--draw-result-w");
    table.style.removeProperty("--draw-result-h");
  }

  function fanPositions(count) {
    const { width: w, height: h, cardW, cardH } = size();
    const n = Math.max(count, 1);
    const spread = Math.min(70, 24 + n * 2);
    const maxAngle = ((spread / 2) * Math.PI) / 180;
    const gap = w < 720 ? 32 : 40;
    const rotPad = 20;
    const slotActive = ["fan", "dealing", "flying", "slotted", "flipped"].includes(state.phase);
    let slotBottom = -h / 2 + 8;
    if (slotActive) {
      slotBottom = incomingSlotPos().bottom;
    } else {
      const revealed = revealedCards().filter((card) => card.place === "drawn").length;
      if (revealed > 0) slotBottom = packLayout(revealed).bottom;
    }
    const fanHighest = slotBottom + gap;
    const fanCenterY = fanHighest + cardH / 2 + rotPad;
    const maxLowest = h / 2 - 16;
    const rise = Math.max(0.12, 1 - Math.cos(maxAngle));
    const radiusBudget = (maxLowest - fanCenterY - cardH / 2 - rotPad) / rise;
    const radius = Math.max(120, Math.min(w * 0.5, 320, radiusBudget));
    const originY = fanCenterY + radius;
    const positions = [];
    for (let i = 0; i < n; i += 1) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      const angle = t * spread;
      const rad = (angle * Math.PI) / 180;
      positions.push({
        x: Math.sin(rad) * radius,
        y: originY - Math.cos(rad) * radius,
        rot: angle,
      });
    }
    return positions;
  }

  function size() {
    const box = stage.getBoundingClientRect();
    const styles = getComputedStyle(table);
    const cardW = parseFloat(styles.getPropertyValue("--draw-card-w")) || (box.width < 720 ? 84 : 110);
    const cardH = parseFloat(styles.getPropertyValue("--draw-card-h")) || (box.width < 720 ? 120 : 158);
    const mobile = box.width < 720;
    const resultW = mobile ? 200 : 224;
    const resultH = mobile ? 288 : 322;
    return { width: box.width, height: box.height, cardW, cardH, resultW, resultH };
  }

  function deckBounds() {
    const { width, height, cardW, cardH } = size();
    return {
      maxX: width / 2 - cardW * 0.74,
      maxY: height / 2 - cardH * 0.74,
    };
  }

  function clamp(card, bounds) {
    const b = bounds || deckBounds();
    card.x = Math.max(-b.maxX, Math.min(b.maxX, card.x));
    card.y = Math.max(-b.maxY, Math.min(b.maxY, card.y));
  }

  function setTransition(card, ms, easing) {
    card.el.style.transition = ms
      ? `transform ${ms}ms ${easing || "cubic-bezier(0.22, 0.8, 0.22, 1)"}`
      : "none";
  }

  function apply(card) {
    const isResult = card.place === "slot" || card.place === "drawn";
    card.el.classList.toggle("is-result", isResult);
    card.el.classList.toggle("is-parked", card.place === "drawn");
    card.el.style.transform = `translate(-50%, -50%) translate(${card.x}px, ${card.y}px) rotate(${card.rot}deg) scale(${card.scale})`;
    card.el.style.zIndex = String(Math.round(card.z));
  }

  function shuffleList(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function hash(i, salt) {
    const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function roleBriefHtml(role) {
    if (role && role.briefHtml) return role.briefHtml;
    const brief = role && role.brief ? role.brief : role;
    const map = {
      "從國家大事讀懂歷史與身份": "從國家大事讀懂<br>歷史與身份",
      "從長城與宮殿讀建築與保育": "從長城與宮殿<br>讀建築與保育",
      "感受新舊融合的北京生活": "感受新舊融合的<br>北京生活",
      "從標本、遺跡或植物認識人與環境": "從標本、遺跡或植物<br>認識人與環境",
    };
    return map[brief] || escapeHtml(brief);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === "function") {
      return window.CSS.escape(value);
    }
    return String(value).replace(/"/g, '\\"');
  }
})();
