"use strict";

const { fieldGuideForTask, ROUTE_FIELD_GUIDES } = require("./route-field-guides");
const { curriculumLinksForRoute } = require("./route-curriculum-data");

const { mediaForTask } = require("./route-media-data");
const { SERIES, TONGGEN_SLUG, HK_FIELDWORK_SLUG, SHENZHEN_SLUG, tonggenRoutePath } = require("./series-data");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function siteHead({ title, description }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant-HK">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="icon" href="/img/brand-mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;800;900&family=Noto+Serif+TC:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/app.css">
  <link rel="stylesheet" href="/css/poster.css">
  <script src="/js/site-chrome.js" defer></script>
</head>`;
}

function siteHeader({ current } = {}) {
  const mark = (href, label) =>
    `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${label}</a>`;
  return `
  <a class="skip" href="#main">跳到主要內容</a>
  <header class="site-header">
    <div class="wrap">
      <a class="brand" href="/" aria-label="百利國際文化交流中心 - 遊學小任務">
        <img src="/img/brand-mark.svg" width="36" height="36" alt="">
        <span class="brand-text">
          <span class="brand-name">百利國際文化交流中心<span class="brand-rest">遊學小任務</span></span>
          <span class="brand-en">Fieldwork Learning Club</span>
        </span>
      </a>
      <nav class="nav-row" aria-label="主要">
        ${mark("/", "遊學系列")}
        <a href="/admin" class="staff-link">工作人員登入</a>
        ${mark("/team", "隊伍任務入口")}
      </nav>
      <details class="mobile-nav">
        <summary class="btn ghost small">選單</summary>
        <nav class="mobile-nav-panel" aria-label="主要">
          ${mark("/", "遊學系列")}
          <a href="/admin">工作人員登入</a>
          ${mark("/team", "隊伍任務入口")}
        </nav>
      </details>
    </div>
  </header>`;
}


const SHENZHEN_PROGRAMME_LINE = "「薪火相傳」平台系列：深圳經濟與歷史文化探索之旅 (2026/27)";

function isShenzhenRoute(route) {
  return Boolean(route && route.seriesSlug === SHENZHEN_SLUG);
}

function seriesCrumbs(route, currentLabel) {
  if (!isShenzhenRoute(route)) return tonggenCrumbs(route, currentLabel);
  const series = SERIES[SHENZHEN_SLUG];
  const items = [
    { href: "/", label: "主頁" },
    { href: series.path, label: series.name },
  ];
  if (route) items.push({ href: route.path, label: route.place + " " + route.code });
  if (currentLabel) items.push({ label: currentLabel });
  return breadcrumbs(items);
}

function programmeLine(route) {
  return isShenzhenRoute(route)
    ? SHENZHEN_PROGRAMME_LINE
    : "同根同心─香港初中及高小學生內地交流計劃";
}

function breadcrumbs(items) {
  const parts = (items || []).map((item, index) => {
    const last = index === items.length - 1;
    if (last || !item.href) {
      return `<li><span aria-current="page">${escapeHtml(item.label)}</span></li>`;
    }
    return `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`;
  });
  return `
  <nav class="breadcrumbs" aria-label="麵包屑">
    <div class="wrap">
      <ol>${parts.join(`<li class="breadcrumbs-sep" aria-hidden="true">＞</li>`)}</ol>
    </div>
  </nav>`;
}

function tonggenCrumbs(route, currentLabel) {
  const items = [
    { href: "/", label: "主頁" },
    { href: SERIES[TONGGEN_SLUG].path, label: "同根同心" },
  ];
  if (route) {
    items.push({ href: route.path, label: `${route.place} ${route.code}` });
  }
  if (currentLabel) {
    items.push({ label: currentLabel });
  }
  return breadcrumbs(items);
}

function siteFooter() {
  return `
  <footer class="site-footer">
    <div class="wrap">
      <a class="brand" href="/" aria-label="百利國際文化交流中心 - 遊學小任務">
        <img src="/img/brand-mark.svg" width="32" height="32" alt="">
        <span class="brand-text">
          <span class="brand-name">百利國際文化交流中心<span class="brand-rest">遊學小任務</span></span>
          <span class="brand-en">Fieldwork Learning Club</span>
        </span>
      </a>
      <p class="programme-name">遊學系列包括同根同心內地交流計劃、香港本地考察等。</p>
      <p class="provider">由百利國際文化交流中心有限公司（Bestlink Cultural Exchange Limited）提供。</p>
      <p class="footer-note">不只到此一遊，還帶著發現回來。</p>
    </div>
  </footer>
</body>
</html>`;
}

function objectivesList(route) {
  const items = (route.objectives || [])
    .map((item, index) => `<li><span class="obj-num">${index + 1}.</span> ${escapeHtml(item)}</li>`)
    .join("");
  const note = route.note
    ? `<p class="route-note">${escapeHtml(route.note)}</p>`
    : "";
  return `<ol class="objective-list">${items}</ol>${note}`;
}

function routeMeta(route) {
  return `
    <p class="programme-name">${escapeHtml(programmeLine(route))}</p>
    <p class="route-kicker">交流線路入口</p>
    <p class="route-code-badge">${escapeHtml(route.code)}</p>
    <h1>${escapeHtml(route.title)}</h1>
    <ul class="route-facts">
      <li><span>線路編號</span><strong>${escapeHtml(route.codeLabel)}</strong></li>
      <li><span>地點</span><strong>${escapeHtml(route.place)}</strong></li>
      <li><span>行程日數</span><strong>${escapeHtml(route.duration)}</strong></li>
      <li><span>對象</span><strong>${escapeHtml(route.audience)}</strong></li>
    </ul>`;
}


function alternativeCountLabel(count) {
  if (count === 3) return "由學校從以下三項選一";
  if (count === 2) return "由學校從以下兩項選一";
  return `由學校從以下${count}項選一`;
}

function groupRouteTasks(tasks) {
  const groups = [];
  const seen = new Map();
  for (const item of tasks || []) {
    const key = item.alternativeGroup || "";
    if (key) {
      if (!seen.has(key)) {
        const group = { type: "alternatives", key, dayLabel: item.dayLabel || "", items: [] };
        seen.set(key, group);
        groups.push(group);
      }
      seen.get(key).items.push(item);
    } else {
      groups.push({ type: "single", dayLabel: item.dayLabel || "", items: [item] });
    }
  }
  return groups;
}

function placeTokens(place) {
  return String(place || "")
    .split(/[・、／/]/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function routeCardTags(route) {
  const tags = [];
  if (route.isBranched) {
    tags.push(`<span class="route-tag is-branch">分支行程：${escapeHtml(route.codeLabel)}</span>`);
  }
  return tags.length ? `<span class="route-card-tags">${tags.join("")}</span>` : "";
}

function visitAnchor(routeCode, task, index) {
  const key = task?.alternativeGroup
    ? `${task.alternativeGroup}-${task.alternativeLabel || index}`
    : task?.visitPoint || `stop-${index}`;
  const slug = String(key)
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff\-]+/g, "")
    .slice(0, 80);
  return `stop-${routeCode}-${slug || index}`;
}

function altGroupId(routeCode, key) {
  const slug = String(key || "alt")
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff\-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
  return `alt-${routeCode}-${slug || "group"}`;
}

function renderLearnDirectory(route) {
  const groups = groupRouteTasks(route.tasks || []);
  const visitLinks = groups.map((group, index) => {
    if (group.type === "alternatives" && group.items.length > 1) {
      const names = group.items.map((item) => item.visitPoint).join("／");
      const id = altGroupId(route.code, group.key);
      return `<li><a href="#${escapeHtml(id)}">${escapeHtml(alternativeCountLabel(group.items.length))}：${escapeHtml(names)}</a></li>`;
    }
    const item = group.items[0];
    const id = visitAnchor(route.code, item, index);
    return `<li><a href="#${escapeHtml(id)}">${escapeHtml(item.visitPoint)}</a></li>`;
  });
  const curriculum = curriculumLinksForRoute(route.code).length
    ? `<li><a href="#curriculum">與課程內容扣連的部分</a></li>`
    : "";
  return `
        <nav class="learn-toc" aria-label="本頁目錄">
          <p class="learn-toc-title">本頁目錄</p>
          <p class="learn-toc-lead">先看現場要做什麼，再按參訪點跳轉。學習目標與課程扣連在頁面下段。</p>
          <ul class="learn-toc-list">
            <li><a href="#tasks">到了現場要做什麼</a></li>
            ${visitLinks.join("\n            ")}
            <li><a href="#objectives">學習目標</a></li>
            ${curriculum}
            <li><a href="#roles">本線路角色卡</a></li>
          </ul>
        </nav>`;
}

function renderTechElement(text) {
  const value = String(text || "").trim();
  if (!value) return "";
  return `<div class="tech-element">
        <img class="tech-element-art" src="/img/routes/accent-tech.jpg" alt="" width="280" height="160">
        <div><strong>創新科技元素</strong><p>${escapeHtml(value)}</p></div>
      </div>`;
}

function renderTaskMedia(task, routeCode) {
  const fallback = mediaForTask(routeCode, task?.visitPoint) || {};
  const src = String(task?.photoSrc || fallback.src || "").trim();
  if (!src) return "";
  const kind = String(task?.photoKind || fallback.kind || "illustration");
  const alt = String(task?.photoAlt || fallback.alt || task?.visitPoint || "");
  const credit = String(task?.photoCredit || fallback.credit || "").trim();
  const caption = credit ? `<figcaption class="photo-credit">${escapeHtml(credit)}</figcaption>` : "";
  return `<figure class="task-media${kind === "illustration" ? " is-illustration" : ""}">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">
        ${caption}
      </figure>`;
}


function renderFieldGuide(guide) {
  if (!guide || !guide.steps || !guide.steps.length) return "";
  const steps = guide.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("");
  const companion = guide.companion
    ? `<p class="field-guide-companion">${escapeHtml(guide.companion)}</p>`
    : "";
  const curriculum = (guide.curriculum || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  const curriculumHtml = curriculum
    ? `<div class="field-guide-curriculum"><strong>扣連課程</strong><ul>${curriculum}</ul></div>`
    : "";
  return `
      <div class="field-guide">
        <strong>現場引導</strong>
        <ol>${steps}</ol>
        ${companion}
        ${curriculumHtml}
      </div>`;
}

function renderCurriculumLinks(code) {
  const groups = curriculumLinksForRoute(code);
  if (!groups.length) return "";
  const body = groups
    .map((group) => {
      const items = (group.items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
      return `<div class="curriculum-group">
          <p class="curriculum-source">${escapeHtml(group.source)}</p>
          <p class="curriculum-strand">${escapeHtml(group.strand)}</p>
          <ul>${items}</ul>
        </div>`;
    })
    .join("");
  return `
        <div class="route-curriculum card" id="curriculum">
          <p class="kicker">與課程內容扣連的部分（舉隅）</p>
          ${body}
        </div>`;
}

function renderTaskCard(task, { optionLabel, routeCode, anchorId, optionState } = {}) {
  const points = (task.learningPoints || [])
    .map((point) => `<li>${escapeHtml(point)}</li>`)
    .join("");
  const option = optionLabel
    ? `<p class="task-option-label">${escapeHtml(optionLabel)}${optionState ? ` · ${escapeHtml(optionState)}` : ""}</p>`
    : "";
  const day = "";
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : "";
  return `
    <article class="learn-task"${idAttr}>
      ${option}
      ${day}
      <h3>${escapeHtml(task.visitPoint)}</h3>
      ${renderTaskMedia(task, routeCode)}
      ${fieldGuideForTask(routeCode, task.visitPoint) ? "" : `<div class="scene-box"><strong>任務指示</strong><p>${escapeHtml(task.taskText)}</p></div>`}
      ${renderFieldGuide(fieldGuideForTask(routeCode, task.visitPoint))}
      ${points ? `<div class="task-points"><strong>建議學習重點</strong><ul>${points}</ul></div>` : ""}
      ${renderTechElement(task.techElement)}
    </article>`;
}

function renderRouteTaskList(tasks, routeCode) {
  if (!tasks || !tasks.length) {
    return `<p class="lede">本線路的學習任務尚未載入。</p>`;
  }
  const groups = groupRouteTasks(tasks);
  const html = groups
    .map((group, index) => {
      if (group.type === "alternatives" && group.items.length > 1) {
        const groupId = altGroupId(routeCode, group.key);
        const choiceLabel = alternativeCountLabel(group.items.length);
        const tabs = group.items
          .map((item, optionIndex) => {
            const selected = optionIndex === 0;
            const tabId = `${groupId}-tab-${optionIndex}`;
            const panelId = `${groupId}-panel-${optionIndex}`;
            const state = selected ? "目前查看" : "備選";
            return `<button type="button" class="learn-alt-tab${selected ? " is-active" : ""}" role="tab" id="${escapeHtml(tabId)}" aria-selected="${selected ? "true" : "false"}" aria-controls="${escapeHtml(panelId)}" data-alt-tab>
            <span class="learn-alt-tab-label">${escapeHtml(item.alternativeLabel || `選項${optionIndex + 1}`)}</span>
            <span class="learn-alt-tab-place">${escapeHtml(item.visitPoint)}</span>
            <span class="learn-alt-tab-state">${state}</span>
          </button>`;
          })
          .join("");
        const panels = group.items
          .map((item, optionIndex) => {
            const selected = optionIndex === 0;
            const panelId = `${groupId}-panel-${optionIndex}`;
            const tabId = `${groupId}-tab-${optionIndex}`;
            const state = selected ? "目前查看" : "備選";
            const card = renderTaskCard(item, {
              optionLabel: item.alternativeLabel || "選項",
              routeCode,
              anchorId: visitAnchor(routeCode, item, optionIndex),
              optionState: state,
            });
            return `<div class="learn-alt-panel${selected ? " is-active" : ""}" role="tabpanel" id="${escapeHtml(panelId)}" aria-labelledby="${escapeHtml(tabId)}"${selected ? "" : " hidden"}>
            ${card}
          </div>`;
          })
          .join("");
        return `
        <div class="learn-alt-group" id="${escapeHtml(groupId)}" data-alt-group>
          <p class="task-alt-banner">${escapeHtml(choiceLabel)}。下面只顯示你正在查看的一項；其他為備選，並非表示全部都會去。</p>
          <div class="learn-alt-tabs" role="tablist" aria-label="${escapeHtml(choiceLabel)}">${tabs}</div>
          <div class="learn-alt-panels">${panels}</div>
        </div>`;
      }
      return group.items
        .map((item) => renderTaskCard(item, { routeCode, anchorId: visitAnchor(routeCode, item, index) }))
        .join("");
    })
    .join("\n");
  const marks = (tasks || []).map((item) => item.visitPoint || "").join("");
  const notes = [
    "以上日程如有變動，以承辦機構安排為準。",
    "如以上參訪點因閉館或其他合理原因，以致未能按計劃參訪，將改為到訪其他類近的參訪點。",
  ];
  if (marks.includes("*")) notes.push("行程涵蓋相關「紅色資源」╱建國歷史體驗以「*」標示。");
  if (marks.includes("#")) notes.push("與國家地理相關的行程以「#」標示。");
  const noteHtml = `<ul class="task-footnotes">${notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul>`;
  return `<div class="learn-task-list">${html}${noteHtml}</div>`;
}

function renderRouteEntrance(route) {
  const title = `${route.code} ${route.title}｜百利國際文化交流中心 - 遊學小任務`;
  const description = `${route.badge}。對象：${route.audience}。由百利國際文化交流中心 - 遊學小任務提供的線路任務學習入口。`;
  return `${siteHead({ title, description })}
<body>
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route)}
  <main id="main">
    <section class="route-hero">
      <div class="wrap route-hero-grid">
        <div>
          ${routeMeta(route)}
          <p class="lede">這是本線路的專屬入口。無需輸入共用隊伍代碼，即可進入本線路的任務學習區。</p>
          <div class="hero-actions">
            <a class="btn" href="${escapeHtml(route.learnPath)}">進入本線路任務學習 <span aria-hidden="true">→</span></a>
            <a class="link-plain" href="${escapeHtml(isShenzhenRoute(route) ? SERIES[SHENZHEN_SLUG].path : SERIES[TONGGEN_SLUG].path)}">返回${isShenzhenRoute(route) ? "本系列" : "同根同心"}線路目錄</a>
          </div>
        </div>
        <aside class="route-objectives card">
          <p class="kicker">學習目標</p>
          ${objectivesList(route)}
          ${renderCurriculumLinks(route.code)}
        </aside>
      </div>
    </section>
  </main>
  ${siteFooter()}`;
}

// 一天團（duration「1天」）不設晚上分享：公開頁不顯示晚間論壇，角色任務亦不帶「供隊伍晚上分享」的尾巴。
function isOneDayRoute(route) {
  return String((route && route.duration) || "").replace(/\s+/g, "") === "1天";
}

function withoutEveningShareTail(text) {
  return String(text || "").replace(/，\s*供隊伍晚上分享(?=。|$)/g, "");
}

function serializeRouteRoles(roles, route) {
  const oneDay = isOneDayRoute(route);
  const payload = (roles || []).map((role, index) => ({
    key: role.key || `role-${index + 1}`,
    no: role.no || String(index + 1).padStart(2, "0"),
    name: role.name || "",
    brief: role.brief || "",
    tools: role.tools || "",
    mission: oneDay ? withoutEveningShareTail(role.mission) : role.mission || "",
    bring: role.bring || "",
    techElement: role.techElement || "",
    tone: role.tone || `r${(index % 4) + 1}`,
    icon: role.icon || ["⌕", "▭", "◎", "◉"][index % 4],
  }));
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}


function renderRouteEntryActions(route) {
  const gameHref = escapeHtml(route.gamePath || tonggenRoutePath(route.code, "/game"));
  const parts = [
    `<div class="route-entry-action">
      <a class="btn route-entry-btn" href="${gameHref}">本線路現場任務遊戲</a>
      <p class="route-entry-hint">到了參訪點才玩，不是在網頁上作答。</p>
    </div>`,
  ];
  if (route.arPath) {
    parts.push(`<div class="route-entry-action">
      <a class="btn ghost route-entry-btn" href="${escapeHtml(route.arPath)}">現場 AR 導覽試樣</a>
      <p class="route-entry-hint">到了參訪點先用；出發前先載入；對準導覽卡開鏡頭。</p>
    </div>`);
  }
  return `<div class="route-entry-actions">${parts.join("")}</div>`;
}

function renderRouteLearn(route) {
  const oneDay = isOneDayRoute(route);
  const title = `${route.code} 任務學習｜百利國際文化交流中心 - 遊學小任務`;
  const description = `${route.title}的任務式學習區。現場任務按本線路的學習活動及學習重點編排。`;
  return `${siteHead({ title, description })}
<body>
  ${siteHeader({ current: "/" })}
  ${seriesCrumbs(route, "任務學習")}
  <main id="main">
    <section class="route-hero compact">
      <div class="wrap">
        <p class="route-kicker"><a href="${escapeHtml(route.path)}">← ${escapeHtml(route.code)} 線路入口</a></p>
        <p class="route-code-badge">${escapeHtml(route.code)}</p>
        <h1>${escapeHtml(route.title)}</h1>
        <p class="route-badge-line">${escapeHtml(route.badge)}　·　對象：${escapeHtml(route.audience)}</p>
        <p class="programme-name">${escapeHtml(programmeLine(route))}</p>
        ${renderRouteEntryActions(route)}
        ${renderLearnDirectory(route)}
      </div>
    </section>

    <section class="section moss-block" id="tasks">
      <div class="wrap">
        <div class="section-head">
          <p class="section-index"><span class="index-ring">01</span> Field tasks</p>
          <p class="aside">本線路專屬現場任務</p>
        </div>
        <div class="section-head">
          <div>
            <p class="kicker">本線路學習任務</p>
            <h2>按這條線路的參訪點，<br><span class="gold">一步一步展開。</span></h2>
          </div>
          <figure class="section-illust">
            <img src="/img/routes/header-tasks.jpg" alt="學生在參訪點觀察與記錄">
          </figure>
        </div>
        <p class="section-copy" style="max-width:62ch;margin-bottom:22px">${Object.keys(ROUTE_FIELD_GUIDES[route.code] || {}).length ? "到了參訪點，按下面的現場引導去看、去比較，再和隊友說。以下內容根據教育局交流計劃該線路的「學習活動及學習重點」編成。若行程註明由學校選一，請用選項卡查看適用的一項；其他標為備選，並非表示全部都會去。" : "以下任務根據教育局交流計劃該線路的「學習活動及學習重點」編成。請在各參訪點觀察，並參考建議學習重點。若行程註明由學校選一，請用選項卡查看適用的一項；其他標為備選，並非表示全部都會去。"}</p>
        ${renderRouteTaskList(route.tasks, route.code)}
      </div>
    </section>

    <section class="section" id="objectives">
      <div class="wrap">
        <div class="section-head">
          <p class="section-index"><span class="index-ring">—</span> Learning aims</p>
          <p class="aside">本線路學習目標與課程扣連</p>
        </div>
        <div class="route-objectives card">
          <p class="kicker">學習目標</p>
          ${objectivesList(route)}
        </div>
        ${renderCurriculumLinks(route.code)}
      </div>
    </section>

    ${isShenzhenRoute(route) ? `<section class="section" id="method">
      <div class="wrap">
        <div class="method-banner">
          <p class="kicker">可沿用的任務式學習方法</p>
          <h2>按本行程領取角色，再用工具在現場完成發現。</h2>
          <p class="lede" style="max-width:58ch">上方是本行程的專屬現場任務。以下角色卡按本行程的參訪點與建議學習重點編成，方便隊伍分工觀察。</p>
        </div>
        <div class="steps">
          <article class="step"><div class="step-num">01</div><h3>領取角色</h3><p>每個人都是隊上的專家</p></article>
          <article class="step"><div class="step-num">02</div><h3>帶上工具</h3><p>把觀察變成看得見的發現</p></article>
          <article class="step"><div class="step-num">03</div><h3>現場探索</h3><p>在真實地方解開任務</p></article>
          <article class="step"><div class="step-num">04</div><h3>分享發現</h3><p>和隊友說說各自的線索</p></article>
        </div>
      </div>
    </section>` : `<section class="section" id="method">
      <div class="wrap">
        <div class="method-banner">
          <p class="kicker">可沿用的任務式學習方法</p>
          <h2>按本線路領取角色，再用工具與論壇完成發現。</h2>
          <p class="lede" style="max-width:58ch">上方是本線路的專屬現場任務。以下角色卡按本線路的參訪點與建議學習重點編成。${oneDay ? "工具包是可沿用的學習方法" : "工具包與晚間論壇是可沿用的學習方法"}，方便隊伍分工觀察、記錄與分享。</p>
        </div>
        <div class="steps">
          <article class="step"><div class="step-num">01</div><h3>領取角色</h3><p>每個人都是隊上的專家</p></article>
          <article class="step"><div class="step-num">02</div><h3>帶上工具</h3><p>把觀察變成看得見的記錄</p></article>
          <article class="step"><div class="step-num">03</div><h3>現場探索</h3><p>在真實地方解開任務</p></article>
          <article class="step"><div class="step-num">04</div><h3>分享發現</h3><p>讓線索成為大家的故事</p></article>
        </div>
      </div>
    </section>`}

    <section class="section tight" id="roles">
      <div class="wrap">
        <div class="section-head">
          <p class="section-index"><span class="index-ring">02</span> Pick your role</p>
          <p class="aside">本線路專屬角色卡</p>
        </div>
        <div class="section-head">
          <div>
            <p class="kicker">把好奇心，分成不同專長。</p>
            <h2>每個角色，<br>都是重要線索。</h2>
          </div>
          <figure class="section-illust on-paper">
            <img src="/img/routes/header-roles.jpg" alt="同學按角色分工觀察">
          </figure>
        </div>
        <p class="section-copy" style="max-width:62ch;margin:0 0 8px">以下角色卡按本線路的參訪點與建議學習重點編成。${isShenzhenRoute(route) ? "分組後抽一張角色卡，按你的任務在現場觀察。" : "分組後抽一張角色卡，按你的任務在現場觀察與記錄。"}若行程註明由學校選一，角色卡會以選項方式列出，不會當成全部都去。</p>
      </div>
      <div class="wrap roles-layout">
        <div class="role-list" role="tablist" aria-label="角色卡" id="role-tabs"></div>
        <article class="role-panel" id="role-panel"></article>
      </div>
    </section>

    <section class="section" id="toolkit">
      <div class="wrap">
        <div class="kit-top">
          <div>
            <p class="section-index"><span class="index-ring">03</span> The field kit</p>
            <p class="kicker" style="margin-top:28px">簡單、實在，交到學生手上就能出發。</p>
            <h2>把好奇心，<br>裝進任務包。</h2>
            <p class="lede">${isShenzhenRoute(route) ? "不用螢幕，也能細心觀察現場。" : "不用螢幕，也能留下真實觀察。"}每件工具都有一個用處，每個用處都連著一個學習任務。</p>
${oneDay || isShenzhenRoute(route) ? "" : `            <p style="margin-top:16px"><a class="link-plain" href="#forum">白天的發現，晚上繼續 <span aria-hidden="true">↓</span></a></p>
`}          </div>
          <figure class="kit-art">
            <img src="/img/toolkit.svg" alt="捲尺、色卡、放大鏡與速寫板放在桌上">
            <figcaption class="kit-art-caption">✳ 每一件工具，都是發現的開始。</figcaption>
          </figure>
        </div>
        <div class="kit-list">
          <article class="kit-item"><span class="step-num">01</span><span class="role-ico" style="background:#e9efe8">⊕</span><div><h3 style="font-size:18px">捲尺</h3><p>量出建築細節。磚塊、窗框、門楣，都可以量一量</p></div></article>
          <article class="kit-item"><span class="step-num">02</span><span class="role-ico" style="background:#f3e7df">▣</span><div><h3 style="font-size:18px">色卡</h3><p>留住現場顏色。在老街裡找到重複出現的顏色</p></div></article>
          <article class="kit-item"><span class="step-num">03</span><span class="role-ico" style="background:#e9efe8">◎</span><div><h3 style="font-size:18px">放大鏡</h3><p>發現小小線索。看清碑文刻痕與不易察覺的紋理</p></div></article>
          <article class="kit-item"><span class="step-num">04</span><span class="role-ico" style="background:#f3edd8">✎</span><div><h3 style="font-size:18px">速寫板</h3><p>把觀察畫下來。不用畫得完美，畫出值得記住的細節</p></div></article>
        </div>
        <p class="kit-foot">✳ 少一點螢幕，多一點現場。以上為可沿用的工具包，並非本線路專屬裝備清單。</p>
      </div>
    </section>

${oneDay || isShenzhenRoute(route) ? "" : `    <section class="section paper-deep" id="forum">
      <div class="wrap">
        <div class="section-head">
          <p class="section-index"><span class="index-ring">04</span> The evening forum</p>
          <p class="aside">可沿用於本線路的論壇流程</p>
        </div>
        <div class="forum-grid">
          <div>
            <p class="kicker">天黑了，探索還沒有結束。</p>
            <h2>晚上，不只寫工作紙。<br><span class="title-gold">一起把故事講出來。</span></h2>
            <p class="lede" style="max-width:46ch">各組帶著白天收集的線索、速寫和觀察，參加晚間「研學論壇」。這是可沿用的論壇流程，用來分享本線路現場任務的發現。</p>
            <ul class="check">
              <li>每組 5 分鐘成果匯報</li>
              <li>導遊引導交流討論</li>
              <li>把不同角色的線索拼在一起</li>
            </ul>
          </div>
          <div class="timer-card">
            <p class="timer-label">Tonight’s Field Forum ✳</p>
            <div class="timer-ring-wrap">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="84" fill="none" stroke="rgba(16,53,47,0.22)" stroke-width="3"></circle>
                <circle id="timer-progress" cx="100" cy="100" r="84" fill="none" stroke="#10352F" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 100 100)"></circle>
              </svg>
              <div class="timer-readout">
                <div class="timer-cap">Share your discovery</div>
                <div class="timer-time" id="timer-time">05:00</div>
                <div class="timer-cap">One team · One story</div>
              </div>
            </div>
            <p class="footer-note">每組五分鐘，把今天的發現說給大家聽。</p>
            <div class="timer-actions">
              <button class="btn" type="button" id="timer-toggle">開始分享 <span aria-hidden="true">→</span></button>
              <button class="icon-btn" type="button" id="timer-reset" title="重設" aria-label="重設計時器">↻</button>
            </div>
          </div>
        </div>
      </div>
    </section>
`}    <section class="closing">
      <div class="wrap">
        <p class="kicker">需要記下本隊成果時</p>
        <h2>老師可用隊伍代碼，<br>開啟本隊記錄。</h2>
        <p class="lede" style="margin-top:16px;max-width:48ch">隊伍代碼是內部記錄機制，不是本線路的入口。學生進入本線路不必先輸入代碼。</p>
        <p style="margin-top:24px;display:flex;gap:18px;flex-wrap:wrap;align-items:center">
          <a class="btn" href="/team">隊伍任務記錄入口 <span aria-hidden="true">→</span></a>
          <a class="link-plain" href="${escapeHtml(route.path)}">返回 ${escapeHtml(route.code)} 入口</a>
        </p>
      </div>
    </section>
  </main>
  <script>window.ROUTE_CODE = ${JSON.stringify(route.code)}; window.ROUTE_ROLES = ${serializeRouteRoles(route.roles, route)};</script>
  <script type="module" src="/js/home.js"></script>
  <script type="module" src="/js/learn.js"></script>
  ${siteFooter()}`;
}

function renderRouteMissing(code, routes) {
  const title = "找不到這條交流線路｜百利國際文化交流中心 - 遊學小任務";
  const cards = (routes || [])
    .map(
      (route) => `<a class="route-card" href="${escapeHtml(route.path)}">
        <span class="route-card-code">${escapeHtml(route.code)}</span>
        <strong>${escapeHtml(route.title)}</strong>
        <span class="route-card-meta">${escapeHtml(route.badge)}　·　對象：${escapeHtml(route.audience)}</span>
      </a>`
    )
    .join("");
  const shown = code ? `沒有編號為「${escapeHtml(code)}」的交流線路。` : "請從目錄選擇一條交流線路。";
  return `${siteHead({ title, description: "找不到這條交流線路。" })}
<body>
  ${siteHeader({ current: "/" })}
  ${breadcrumbs([{ href: "/", label: "主頁" }, { href: SERIES[TONGGEN_SLUG].path, label: "同根同心" }, { label: "找不到這條線路" }])}
  <main id="main">
    <section class="route-hero">
      <div class="wrap">
        <p class="kicker">交流線路</p>
        <h1>找不到這條線路。</h1>
        <p class="lede">${shown}你可以從下面的目錄進入各線路的專屬入口。</p>
        <div class="route-grid" style="margin-top:36px">${cards}</div>
      </div>
    </section>
  </main>
  ${siteFooter()}`;
}

function renderHomepageRouteCards(routes) {
  return (routes || [])
    .map((route) => {
      const showNote = route.note && !String(route.note).includes("體力");
      const note = showNote
        ? `\n          <span class="route-card-note">${escapeHtml(route.note)}</span>`
        : "\n          ";
      const tokens = placeTokens(route.place).join(" ");
      return `        <a class="route-card" href="${escapeHtml(route.path)}" data-code="${escapeHtml(route.code)}" data-title="${escapeHtml(route.title)}" data-place="${escapeHtml(route.place)}" data-place-tokens="${escapeHtml(tokens)}" data-duration="${escapeHtml(route.duration)}" data-audience="${escapeHtml(route.audience)}" data-code-label="${escapeHtml(route.codeLabel || "")}" data-branch="${route.isBranched ? "1" : ""}" data-school-choice="${route.hasSchoolChoice ? "1" : ""}" data-exertion="${String(route.note || "").includes("體力") ? "1" : ""}">
          <span class="route-card-code">${escapeHtml(route.code)}</span>
          <strong>${escapeHtml(route.title)}</strong>
          <span class="route-card-meta">${escapeHtml(route.badge)}</span>
          <span class="route-card-audience">對象：${escapeHtml(route.audience)}</span>
          ${routeCardTags(route)}${note}
          <span class="route-card-go">進入本線路 <span aria-hidden="true">→</span></span>
        </a>`;
    })
    .join("\n");
}

function fillHomepageRouteGrid(html, routes) {
  const startTag = '<div class="route-grid" id="route-grid">';
  const start = html.indexOf(startTag);
  if (start === -1) return html;
  const innerStart = start + startTag.length;
  const end = html.indexOf("</div>", innerStart);
  if (end === -1) return html;
  return `${html.slice(0, innerStart)}\n${renderHomepageRouteCards(routes)}\n        ${html.slice(end)}`;
}


function renderShenzhenSeries(routes) {
  const series = SERIES[SHENZHEN_SLUG];
  const title = series.name + "｜百利國際文化交流中心 - 遊學小任務";
  const description = series.name + "的系列頁。進入行程後，可使用任務學習、現場任務遊戲和現場 AR 導覽。";
  const cards = (routes || [])
    .map((route) => `<a class="route-card" href="${escapeHtml(route.path)}">
          <span class="route-card-code">${escapeHtml(route.code)}</span>
          <strong>${escapeHtml(route.title)}</strong>
          <span class="route-card-meta">${escapeHtml(route.badge)}</span>
          <span class="route-card-audience">對象：${escapeHtml(route.audience)}</span>
          <span class="route-card-go">進入本行程 <span aria-hidden="true">→</span></span>
        </a>`)
    .join("\n");
  const first = (routes || [])[0];
  const objectives = first ? objectivesList(first) : "";
  return `${siteHead({ title, description })}
<body>
  ${siteHeader({ current: "/" })}
  ${breadcrumbs([{ href: "/", label: "主頁" }, { label: series.name }])}
  <main id="main">
    <section class="hero series-hero">
      <div class="wrap hero-grid">
        <div>
          <p class="programme-name">${escapeHtml(SHENZHEN_PROGRAMME_LINE)}</p>
          <p class="eyebrow"><span class="dot"></span> Shenzhen study tour <span style="flex:1;height:1px;background:var(--line);max-width:64px"></span></p>
          <h1>${escapeHtml(series.name)}</h1>
          <p class="lede">這是「${escapeHtml(series.name)}」的系列頁，與同根同心內地交流計劃分開。進入行程後，可使用任務學習、現場任務遊戲和現場 AR 導覽。不必輸入共用隊伍代碼。</p>
          <div class="hero-actions">
            <a class="btn" href="#routes">查看行程 <span aria-hidden="true">→</span></a>
            <a class="link-plain" href="/">返回遊學系列 <span aria-hidden="true">←</span></a>
          </div>
          <p class="note-star">不用手機 App，讓五感帶路。</p>
        </div>
        <div class="hero-art">
          <span class="motif motif-lens" aria-hidden="true"></span>
          <span class="motif motif-board" aria-hidden="true"></span>
          <span class="sunburst" aria-hidden="true" title=""></span>
          <div class="frame"><img src="/img/routes/sze-nantou-city.jpg" alt="南頭古城城門，門樓上有「南頭古城」匾額" width="800" height="600"></div>
          <p class="art-caption">每一步，都有新發現</p>
        </div>
      </div>
    </section>

    <section class="section routes-dir paper-deep" id="routes">
      <div class="wrap">
        <div class="section-head">
          <p class="section-index"><span class="index-ring">00</span> Itinerary</p>
          <p class="aside">一日行程，三個參訪點</p>
        </div>
        <div class="section-head">
          <div>
            <p class="kicker">先選行程，再開始任務。</p>
            <h2>一個一日行程，<br><span class="mark">一個專屬入口</span>。</h2>
          </div>
        </div>
        <ul class="series-facts" style="margin:0 0 22px;max-width:48rem">
          <li><span>計劃</span><strong>「薪火相傳」平台系列</strong></li>
          <li><span>地點</span><strong>深圳</strong></li>
          <li><span>行程日數</span><strong>1天</strong></li>
          <li><span>對象</span><strong>小四至中三</strong></li>
          <li><span>參訪點</span><strong>三趟快車博物館、南頭古城、大型書店</strong></li>
        </ul>
        <div class="route-grid" id="route-grid">
${cards}
        </div>
        ${objectives ? `<div class="route-objectives card" style="margin-top:28px">
          <p class="kicker">學習目標</p>
          ${objectives}
        </div>` : ""}
      </div>
    </section>
  </main>
  ${siteFooter()}
</body>
</html>`;
}

function renderHongKongSeries() {
  const series = SERIES[HK_FIELDWORK_SLUG];
  const title = "香港本地考察｜百利國際文化交流中心 - 遊學小任務";
  const description = "香港本地考察系列。學生活動尚未開放；教師可使用香港考察教師資源。";
  return `${siteHead({ title, description })}
<body>
  ${siteHeader({ current: "/" })}
  ${breadcrumbs([{ href: "/", label: "主頁" }, { label: "香港本地考察" }])}
  <main id="main">
    <section class="route-hero">
      <div class="wrap" style="max-width:52rem">
        <h1>香港本地考察</h1>
        <p class="lede">這是「百利國際文化交流中心 - 遊學小任務」的香港本地考察系列頁，不是同根同心內地交流計劃。</p>
        <p class="lede">學生考察活動尚未開放，本頁沒有學生線路或參訪點，避免把尚未公布的行程當成可以參加的活動。</p>
        <div class="card" style="margin-top:28px">
          <p class="kicker">教師資源</p>
          <h2 style="font-size:1.6rem">香港考察教師資源已可使用。</h2>
          <p>現有帶團手冊是為香港古蹟與歷史文化考察編寫的，內含角色卡、工具包與論壇流程。這些角色與任務並非同根同心十三條內地線路的專屬內容。帶內地交流團的老師，請改用各線路的任務學習頁。</p>
          <p class="hero-actions" style="margin-top:20px">
            <a class="btn" href="/guide">開啟香港考察教師資源 <span aria-hidden="true">→</span></a>
            <a class="link-plain" href="/">返回遊學系列</a>
          </p>
        </div>
      </div>
    </section>
  </main>
  ${siteFooter()}`;
}

module.exports = {
  isOneDayRoute,
  escapeHtml,
  siteHead,
  siteHeader,
  siteFooter,
  breadcrumbs,
  tonggenCrumbs,
  renderHomepageRouteCards,
  fillHomepageRouteGrid,
  renderRouteEntrance,
  renderRouteLearn,
  renderRouteMissing,
  renderHongKongSeries,
  renderShenzhenSeries,
  seriesCrumbs,
  programmeLine,
  isShenzhenRoute,
};
