import * as THREE from "three";
import { CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";
const payload = JSON.parse(document.getElementById("ar-data")?.textContent || document.getElementById("n1-ar-data")?.textContent || "null");
const paths = payload?.paths || {
  mind: "/ar/n1/targets.mind",
  vendorMindAr: "/ar/n1/vendor/mindar-image-three.prod.js",
  sw: "/ar-sw.js",
  cacheName: "ar-n1-v1",
};
const routeCode = payload?.routeCode || "N1";

const { MindARThree } = await import(paths.vendorMindAr);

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

let lastGumError = null;

function wrapGetUserMedia() {
  const media = navigator.mediaDevices;
  if (!media || media.__arWrapped) return;
  const originalGum = media.getUserMedia.bind(media);
  media.getUserMedia = async (constraints) => {
    try {
      return await originalGum(constraints);
    } catch (err) {
      lastGumError = err;
      throw err;
    }
  };
  media.__arWrapped = true;
}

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
    const reg = await navigator.serviceWorker.register(paths.sw || "/ar-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return reg;
  } catch (err) {
    console.warn("AR service worker failed", err);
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
  const cache = "caches" in window ? await caches.open(paths.cacheName || "ar-n1-v1") : null;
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
    reg.active.postMessage({ type: "PRECACHE", urls, cacheName: paths.cacheName });
  }
  if (failed === 0) {
    setProgress(urls.length, urls.length, "已載入。即使現場網絡不穩，也可以開鏡頭。");
    markStartReady(true);
  } else {
    setProgress(done, urls.length, `載入未完全成功（${failed} 項）。網絡較穩時可再按一次「出發前載入 ${routeCode} AR」。`);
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

function cameraErrorCopy(err, kind = "start") {
  const name = err && err.name;
  const raw = String((err && err.message) || err || "");
  const denied =
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    /denied|permission/i.test(raw);
  const notFound =
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    /not found|no device/i.test(raw);
  const inUse =
    name === "NotReadableError" ||
    name === "TrackStartError" ||
    /in use|trackstart|not readable/i.test(raw);

  if (denied) {
    return {
      title: "未獲准使用鏡頭",
      body: "請允許瀏覽器使用鏡頭，然後再試。iPhone 請在系統「設定」打開 Safari 的攝影機權限，或在網址列的「網站設定」中允許此網站使用鏡頭，再返回本頁重試。我們只用鏡頭對準導覽卡，不會拍照存檔。若現在不開鏡頭，也可點選導覽卡，查看同一份現場引導。",
    };
  }
  if (notFound) {
    return {
      title: "找不到鏡頭",
      body: "這個裝置沒有可用的鏡頭，或瀏覽器未能偵測到鏡頭。請改用設有鏡頭的電話，以 Safari（iPhone）或 Chrome（Android）開啟。你也可以點選導覽卡，查看同一份現場引導。",
    };
  }
  if (inUse) {
    return {
      title: "鏡頭正被其他程式使用",
      body: "請先關閉其他正在使用鏡頭的應用程式或分頁，然後再試。若現在不開鏡頭，也可點選導覽卡，查看同一份現場引導。",
    };
  }
  if (kind === "preview") {
    return {
      title: "未能顯示鏡頭畫面",
      body: "鏡頭未能在畫面中顯示。請確認已允許 Safari 或 Chrome 使用鏡頭：iPhone 可在系統「設定」打開 Safari 的攝影機權限，或在網址列的「網站設定」中允許此網站使用鏡頭，然後關閉本頁再開一次。我們只用鏡頭對準導覽卡，不會拍照存檔。若現在不開鏡頭，也可點選導覽卡，查看同一份現場引導。",
    };
  }
  return {
    title: "未能開啟鏡頭",
    body: "請確認已允許使用鏡頭，並以 Safari（iPhone）或 Chrome（Android）開啟。你也可以先點選導覽卡，查看同一份現場引導。",
  };
}

function showCameraError(err, kind = "start") {
  const copy = cameraErrorCopy(err, kind);
  showError(copy.title, copy.body);
}

function startWithTimeout(mindar, ms = 12000) {
  return Promise.race([
    mindar.start(),
    new Promise((_resolve, reject) => {
      window.setTimeout(() => {
        reject(new Error("鏡頭啟動逾時，畫面未能顯示。"));
      }, ms);
    }),
  ]);
}

async function prepareCameraVideo(video) {
  if (!video) return null;
  video.setAttribute("playsinline", "true");
  video.setAttribute("webkit-playsinline", "true");
  video.setAttribute("autoplay", "true");
  video.setAttribute("muted", "true");
  video.playsInline = true;
  video.muted = true;
  video.defaultMuted = true;
  video.autoplay = true;
  try {
    await video.play();
  } catch (err) {
    console.warn("AR video.play failed", err);
  }
  return video;
}

function cameraPreviewOk(video) {
  if (!video) return false;
  const stream = video.srcObject;
  const live =
    stream &&
    typeof stream.getVideoTracks === "function" &&
    stream.getVideoTracks().some((track) => track.readyState === "live");
  const hasSize = video.videoWidth > 0 && video.videoHeight > 0;
  return Boolean(live && hasSize);
}

function watchCameraPreview() {
  window.setTimeout(async () => {
    if (!state.started || els.stage.hidden || !els.error.hidden) return;
    const video = state.mindar?.video || els.container.querySelector("video");
    if (video && video.paused) {
      try {
        await video.play();
      } catch (_err) {}
    }
    if (cameraPreviewOk(video)) return;
    showCameraError(null, "preview");
  }, 1600);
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
    // Do not probe getUserMedia and then stop the tracks before MindAR
    // starts. On iOS Safari, that stop/restart pattern can leave a live
    // stream that never paints. Start MindAR directly from the user tap.
    // MindAR rejects getUserMedia failures without the original error,
    // so wrap getUserMedia and keep the real error for the message.
    lastGumError = null;
    wrapGetUserMedia();
    setStatus("正在開啟鏡頭…", "lost");

    if (state.mindar) {
      await startWithTimeout(state.mindar);
      await prepareCameraVideo(state.mindar.video);
      state.started = true;
      setStatus("請對準這一站的導覽卡", "lost");
      watchCameraPreview();
      return;
    }

    const mindarThree = new MindARThree({
      container: els.container,
      imageTargetSrc: paths.mind,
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
    await startWithTimeout(mindarThree);
    await prepareCameraVideo(mindarThree.video);
    state.started = true;
    setStatus("請對準這一站的導覽卡", "lost");
    watchCameraPreview();
  } catch (err) {
    console.warn("AR start failed", err);
    showCameraError(err || lastGumError, "start");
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
    caches.open(paths.cacheName || "ar-n1-v1").then(async (cache) => {
      const hit = await cache.match(paths.mind);
      if (hit) {
        setProgress(1, 1, `此裝置已載入過 ${routeCode} AR，可以直接開鏡頭。`);
        markStartReady(true);
      }
    }).catch(() => {});
  }
}

bind();
window.__AR_READY = true;
