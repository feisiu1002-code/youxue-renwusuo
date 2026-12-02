import * as THREE from "three";
import { CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";
import { MindARThree } from "/ar/n1/vendor/mindar-image-three.prod.js";

const payload = JSON.parse(document.getElementById("n1-ar-data")?.textContent || "null");

const els = {
  landing: document.querySelector("[data-ar-landing]"),
  preloadBtn: document.getElementById("ar-preload"),
  startBtn: document.getElementById("ar-start"),
  progress: document.getElementById("ar-progress"),
  progressFill: document.getElementById("ar-progress-fill"),
  progressText: document.getElementById("ar-progress-text"),
  stage: document.getElementById("ar-stage"),
  container: document.getElementById("ar-container"),
  hud: document.getElementById("ar-hud"),
  status: document.getElementById("ar-status"),
  roles: document.getElementById("ar-roles"),
  close: document.getElementById("ar-close"),
  overlay: document.getElementById("ar-overlay"),
  permission: document.getElementById("ar-permission"),
  permit: document.getElementById("ar-permit"),
  permitCancel: document.getElementById("ar-permit-cancel"),
  error: document.getElementById("ar-error"),
  errorTitle: document.getElementById("ar-error-title"),
  errorBody: document.getElementById("ar-error-body"),
  errorClose: document.getElementById("ar-error-close"),
  openFallback: document.getElementById("ar-open-fallback"),
  fallback: document.getElementById("ar-fallback"),
  fallbackGrid: document.getElementById("ar-fallback-grid"),
  fallbackGuide: document.getElementById("ar-fallback-guide"),
  fallbackClose: document.getElementById("ar-fallback-close"),
};

const state = {
  roleKey: payload?.roles?.[0]?.key || "historian",
  currentStop: null,
  lastStop: null,
  mindar: null,
  cssObject: null,
  started: false,
  preloaded: false,
};

function setProgress(done, total, message) {
  els.progress.hidden = false;
  const pct = total ? Math.round((done / total) * 100) : 0;
  els.progressFill.style.width = `${pct}%`;
  els.progressText.textContent = message || `已載入 ${done}／${total}（${pct}%）`;
}

function markStartReady(preloaded) {
  state.preloaded = preloaded;
  els.startBtn.disabled = false;
  els.startBtn.textContent = preloaded ? "開鏡頭開始導覽" : "未完成載入，仍可嘗試開鏡頭";
}

async function registerWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register("/n1-ar-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return reg;
  } catch (err) {
    console.warn("N1 AR service worker failed", err);
    return null;
  }
}

async function preload() {
  if (!payload) return;
  els.preloadBtn.disabled = true;
  const urls = Array.from(new Set(payload.assets || []));
  setProgress(0, urls.length, "正在登記離線載入…");
  const reg = await registerWorker();
  let done = 0;
  let failed = 0;
  const cache = "caches" in window ? await caches.open("n1-ar-v1") : null;
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "reload" });
      if (!res.ok) throw new Error(String(res.status));
      if (cache) await cache.put(url, res.clone());
    } catch (_err) {
      failed += 1;
    }
    done += 1;
    setProgress(done, urls.length, failed ? `已載入 ${done}／${urls.length}，其中 ${failed} 項未成功` : `已載入 ${done}／${urls.length}`);
  }
  if (reg?.active) {
    reg.active.postMessage({ type: "PRECACHE", urls });
  }
  if (failed === 0) {
    setProgress(urls.length, urls.length, "已載入。即使現場網絡不穩，也可以開鏡頭。");
    markStartReady(true);
  } else {
    setProgress(done, urls.length, `載入未完全成功（${failed} 項）。網絡較穩時可再按一次「出發前載入 N1 AR」。`);
    markStartReady(false);
  }
  els.preloadBtn.disabled = false;
}

function roleByKey(key) {
  return (payload.roles || []).find((role) => role.key === key) || payload.roles[0];
}

function fillOverlay(stop, roleKey, root = els.overlay) {
  if (!stop || !root) return;
  const role = roleByKey(roleKey);
  const option = root.querySelector("[data-ar-option]");
  const title = root.querySelector("[data-ar-stop]");
  const roleEl = root.querySelector("[data-ar-role]");
  const action = root.querySelector("[data-ar-action]");
  const together = root.querySelector("[data-ar-together]");
  const steps = root.querySelector("[data-ar-steps]");
  const companion = root.querySelector("[data-ar-companion]");
  if (option) option.textContent = stop.alternativeLabel || "現場引導";
  if (title) title.textContent = stop.visitPoint;
  if (roleEl) roleEl.textContent = role?.name || "";
  if (action) action.textContent = (stop.actions && role && stop.actions[role.key]) || "";
  if (together) together.textContent = stop.together || "";
  if (steps) {
    steps.innerHTML = "";
    for (const step of stop.guideSteps || []) {
      const li = document.createElement("li");
      li.textContent = step;
      steps.appendChild(li);
    }
  }
  if (companion) companion.textContent = stop.companion || "";
}

function refreshOverlay() {
  if (state.currentStop) fillOverlay(state.currentStop, state.roleKey);
  if (!els.fallbackGuide.hidden && state.lastStop) {
    renderFallbackGuide(state.lastStop);
  }
  if (els.roles) {
    for (const btn of els.roles.querySelectorAll("button")) {
      btn.setAttribute("aria-selected", btn.dataset.roleKey === state.roleKey ? "true" : "false");
    }
  }
}

function buildRoleSwitcher() {
  els.roles.innerHTML = "";
  for (const role of payload.roles) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.roleKey = role.key;
    btn.textContent = role.name;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", role.key === state.roleKey ? "true" : "false");
    btn.addEventListener("click", () => {
      state.roleKey = role.key;
      refreshOverlay();
    });
    els.roles.appendChild(btn);
  }
}

function setStatus(text, mode) {
  els.status.textContent = text;
  els.status.classList.toggle("is-locked", mode === "locked");
  els.status.classList.toggle("is-lost", mode === "lost");
}

function makeCompass(aspect) {
  const group = new THREE.Group();
  const framePts = [
    new THREE.Vector3(-0.5, aspect / 2, 0.01),
    new THREE.Vector3(0.5, aspect / 2, 0.01),
    new THREE.Vector3(0.5, -aspect / 2, 0.01),
    new THREE.Vector3(-0.5, -aspect / 2, 0.01),
  ];
  const frame = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(framePts),
    new THREE.LineBasicMaterial({ color: 0xb7cdc8 })
  );
  group.add(frame);

  const rose = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.008, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x9eb8b8 })
  );
  ring.rotation.x = Math.PI / 2;
  rose.add(ring);
  const needle = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.07, 8),
    new THREE.MeshBasicMaterial({ color: 0xd7e6e6 })
  );
  needle.position.y = 0.04;
  rose.add(needle);
  rose.position.set(0, aspect / 2 + 0.14, 0.04);
  group.add(rose);
  return group;
}

function webglOk() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch (_err) {
    return false;
  }
}

function showError(title, body) {
  els.error.hidden = false;
  els.errorTitle.textContent = title;
  els.errorBody.textContent = body;
}

function hideError() {
  els.error.hidden = true;
}

function renderFallbackGuide(stop) {
  els.fallbackGuide.hidden = false;
  els.fallbackGuide.innerHTML = `
    <p class="ar-sign-kicker">${stop.alternativeLabel || "現場引導"}</p>
    <h2></h2>
    <p class="ar-sign-role" data-ar-role></p>
    <p class="ar-sign-action" data-ar-action></p>
    <p class="ar-sign-together"><strong>和隊友講</strong><span data-ar-together></span></p>
    <ol class="ar-sign-steps" data-ar-steps></ol>
    <p class="ar-sign-companion" data-ar-companion></p>
  `;
  els.fallbackGuide.querySelector("h2").textContent = stop.visitPoint;
  fillOverlay(stop, state.roleKey, els.fallbackGuide);
  state.lastStop = stop;
  els.fallbackGuide.scrollIntoView({ block: "nearest" });
}

function openFallback(reason) {
  els.fallback.hidden = false;
  els.hud.hidden = true;
  els.permission.hidden = true;
  if (reason) setStatus(reason, "lost");
  if (!els.fallbackGrid.dataset.ready) {
    els.fallbackGrid.innerHTML = "";
    for (const stop of payload.stops) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = `<img src="${stop.cardImage}" alt=""><span>${stop.alternativeLabel ? stop.alternativeLabel + "　" : ""}${stop.visitPoint}</span>`;
      btn.addEventListener("click", () => {
        state.currentStop = stop;
        renderFallbackGuide(stop);
      });
      els.fallbackGrid.appendChild(btn);
    }
    els.fallbackGrid.dataset.ready = "1";
  }
}

async function startMindAR() {
  hideError();
  els.permission.hidden = true;
  if (!window.isSecureContext) {
    showError(
      "需要安全連線才能開鏡頭",
      "請用瀏覽器以本機（localhost）或 https 開啟本頁，才能使用鏡頭。"
    );
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    showError(
      "這個瀏覽器未能使用鏡頭",
      "香港同學常用 iPhone 的 Safari，或 Android 的 Chrome。若瀏覽器不支援鏡頭，可改點選導覽卡，查看同一份現場引導。"
    );
    return;
  }
  if (!webglOk()) {
    showError(
      "這個瀏覽器未能啟動擴增實境",
      "需要支援 WebGL 才能把引導疊在導覽卡上。你可以點選導覽卡，查看同一份現場引導。"
    );
    return;
  }

  try {
    try {
      const preview = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      preview.getTracks().forEach((track) => track.stop());
    } catch (permErr) {
      const denied = permErr && (permErr.name === "NotAllowedError" || permErr.name === "PermissionDeniedError" || /denied|permission/i.test(String(permErr)));
      if (denied) {
        showError(
          "未獲准使用鏡頭",
          "你可以在瀏覽器設定中允許鏡頭，然後再試。若現在不開鏡頭，也可點選導覽卡，查看同一份現場引導。"
        );
        return;
      }
      throw permErr;
    }

    if (state.mindar) {
      await state.mindar.start();
      state.started = true;
      setStatus("請對準這一站的導覽卡", "lost");
      return;
    }

    const mindarThree = new MindARThree({
      container: els.container,
      imageTargetSrc: "/ar/n1/targets.mind",
      maxTrack: 1,
      uiLoading: "no",
      uiScanning: "no",
      uiError: "no",
    });

    const { renderer, scene, camera, cssRenderer, cssScene } = mindarThree;
    if (cssRenderer?.domElement) {
      cssRenderer.domElement.style.pointerEvents = "none";
    }

    const aspect = 1360 / 1024;
    const overlay = els.overlay;
    overlay.hidden = false;
    const cssObject = new CSS3DObject(overlay);
    cssObject.position.set(0, 0, 40);
    state.cssObject = cssObject;

    for (const stop of payload.stops) {
      const glAnchor = mindarThree.addAnchor(stop.targetIndex);
      glAnchor.group.add(makeCompass(aspect));
      const cssAnchor = mindarThree.addCSSAnchor(stop.targetIndex);
      cssAnchor.onTargetFound = () => {
        state.currentStop = stop;
        state.lastStop = stop;
        fillOverlay(stop, state.roleKey);
        if (cssObject.parent) cssObject.parent.remove(cssObject);
        cssAnchor.group.add(cssObject);
        overlay.style.visibility = "visible";
        setStatus(`已對準：${stop.alternativeLabel ? stop.alternativeLabel + "　" : ""}${stop.visitPoint}`, "locked");
      };
      cssAnchor.onTargetLost = () => {
        if (state.currentStop && state.currentStop.id === stop.id) {
          state.currentStop = null;
          setStatus("找不到導覽卡。請再對準這站的導覽卡。", "lost");
        }
      };
    }

    renderer.setAnimationLoop(() => {
      renderer.render(scene, camera);
      if (cssRenderer && cssScene) cssRenderer.render(cssScene, camera);
    });

    state.mindar = mindarThree;
    await mindarThree.start();
    state.started = true;
    setStatus("請對準這一站的導覽卡", "lost");
  } catch (err) {
    console.warn("N1 AR start failed", err);
    const denied = String(err || "").toLowerCase().includes("denied") ||
      (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError"));
    if (denied) {
      showError(
        "未獲准使用鏡頭",
        "你可以在瀏覽器設定中允許鏡頭，然後再試。若現在不開鏡頭，也可點選導覽卡，查看同一份現場引導。"
      );
    } else {
      showError(
        "未能開啟鏡頭",
        "請確認已允許使用鏡頭，並以 Safari（iPhone）或 Chrome（Android）開啟。你也可以先點選導覽卡，查看同一份現場引導。"
      );
    }
  }
}

function openStage() {
  els.stage.hidden = false;
  document.body.style.overflow = "hidden";
  els.fallback.hidden = true;
  els.hud.hidden = false;
  if (!window.isSecureContext) {
    showError(
      "需要安全連線才能開鏡頭",
      "請用瀏覽器以本機（localhost）或 https 開啟本頁，才能使用鏡頭。"
    );
    return;
  }
  els.permission.hidden = false;
}

function closeStage() {
  if (state.mindar && state.started) {
    try {
      state.mindar.stop();
    } catch (_err) {}
    state.started = false;
  }
  els.stage.hidden = true;
  els.permission.hidden = true;
  hideError();
  els.fallback.hidden = true;
  document.body.style.overflow = "";
  setStatus("請對準這一站的導覽卡", "lost");
}

function bind() {
  if (!payload || !els.preloadBtn) return;
  buildRoleSwitcher();
  els.preloadBtn.addEventListener("click", () => preload());
  els.startBtn.addEventListener("click", () => openStage());
  els.startBtn.disabled = false;
  els.startBtn.textContent = "開鏡頭開始導覽";
  els.close.addEventListener("click", () => closeStage());
  els.permit.addEventListener("click", () => startMindAR());
  els.permitCancel.addEventListener("click", () => closeStage());
  els.errorClose.addEventListener("click", () => {
    hideError();
    closeStage();
  });
  els.openFallback.addEventListener("click", () => {
    hideError();
    openFallback();
  });
  els.fallbackClose.addEventListener("click", () => closeStage());

  // If the page was already preloaded in this browser, offer a ready start button.
  if ("caches" in window) {
    caches.open("n1-ar-v1").then(async (cache) => {
      const hit = await cache.match("/ar/n1/targets.mind");
      if (hit) {
        setProgress(1, 1, "此裝置已載入過 N1 AR，可以直接開鏡頭。");
        markStartReady(true);
      }
    }).catch(() => {});
  }
}

bind();
window.__N1_AR_READY = true;
