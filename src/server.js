const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const { openDatabase } = require("./db");
const { seed, seedExchangeRoutes, seedRouteTasks, seedRouteRoles, fillRouteTechElements, fillRouteTaskMedia } = require("./seed");
const { hashPassword, verifyPassword, createToken, parseCookies } = require("./auth");
const { normalizeRouteCode, publicRoute, seriesSlugForCode } = require("./routes-data");
const { isOneDayRoute, renderRouteEntrance, renderRouteLearn, renderRouteMissing, fillHomepageRouteGrid, renderHongKongSeries, renderShenzhenSeries } = require("./public-pages");
const { TONGGEN_SLUG, HK_FIELDWORK_SLUG, SHENZHEN_SLUG, SERIES, tonggenRoutePath, shenzhenRoutePath } = require("./series-data");
const { renderGamePage } = require("./game-page");
const { renderClearPage } = require("./clear-page");
const { renderArPage, renderArCardsPage } = require("./ar-pages");
const { hasArTargets } = require("./ar-targets");
const {
  ensureMediaTable,
  ensureUploadDir,
  buildCatalog,
  saveUpload,
  restoreMedia,
  getOverrideByPublicPath,
  absoluteUploadPath,
  isSafeStoredName,
  UPLOAD_DIR,
  MAX_BYTES,
} = require("./media-store");

const PORT = Number(process.env.PORT || 3050);
const HOST = process.env.HOST || "0.0.0.0";
const COOKIE = "bl_session";
const cookieFlags = () => {
  const secure = process.env.RENDER === "true" || process.env.COOKIE_SECURE === "1";
  return `Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
};

const SESSION_DAYS = 7;
const PUBLIC_DIR = path.join(__dirname, "..", "public");

const db = openDatabase();
seed(db);
seedExchangeRoutes(db);
seedRouteTasks(db);
seedRouteRoles(db);
fillRouteTechElements(db);
fillRouteTaskMedia(db);
ensureTeamCodes(db);
ensureMediaTable(db);
ensureStaffAccountFei(db);
ensureUploadDir();

function ensureTeamCodes(database) {
  const defaults = { "第一組": "BL-DEMO", "第二組": "BL-DEMO-2" };
  const groups = database.prepare("SELECT id, name, team_code FROM groups").all();
  for (const group of groups) {
    if (!group.team_code) {
      const code = defaults[group.name] || `TEAM-${group.id}`;
      database.prepare("UPDATE groups SET team_code = ? WHERE id = ?").run(code, group.id);
    }
  }
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
app.get(["/", "/index.html"], (req, res) => sendHomepage(req, res));
app.get(["/ar-sw.js", "/n1-ar-sw.js"], (_req, res) => {
  res.set("Service-Worker-Allowed", "/");
  res.set("Cache-Control", "no-cache");
  res.type("application/javascript");
  res.sendFile(path.join(PUBLIC_DIR, "ar-sw.js"));
});

app.get("/media/u/:name", (req, res) => {
  const name = String(req.params.name || "");
  if (!isSafeStoredName(name)) return res.status(400).send("無效的檔案名稱。");
  const file = absoluteUploadPath(name);
  if (!fs.existsSync(file)) return res.status(404).send("找不到圖片。");
  return res.sendFile(file);
});

app.use((req, res, next) => {
  if (!req.path.startsWith("/img/")) return next();
  const override = getOverrideByPublicPath(db, req.path);
  if (!override?.stored_name) return next();
  const file = absoluteUploadPath(override.stored_name);
  if (!fs.existsSync(file)) return next();
  return res.sendFile(file);
});

app.use(express.static(PUBLIC_DIR, { index: false, redirect: false }));

function nowIso() {
  return new Date().toISOString();
}

function addDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function setSessionCookie(res, token) {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${encodeURIComponent(token)}; ${cookieFlags()}; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`
  );
}

function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; ${cookieFlags()}; Max-Age=0`);
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    portal: row.portal,
    tourId: row.tour_id,
    tourCode: row.tour_code || null,
    tourName: row.tour_name || null,
    groupId: row.group_id,
    groupName: row.group_name || null,
    roleId: row.role_id,
    roleKey: row.role_key || null,
    roleName: row.role_name || null,
  };
}

const USER_SELECT = `
  SELECT u.id, u.username, u.display_name, u.portal, u.tour_id, u.group_id, u.role_id,
         t.code AS tour_code, t.name AS tour_name, t.module_id,
         g.name AS group_name,
         r.key AS role_key, r.name AS role_name
    FROM users u
    LEFT JOIN tours t ON t.id = u.tour_id
    LEFT JOIN groups g ON g.id = u.group_id
    LEFT JOIN roles r ON r.id = u.role_id
`;

function findUserById(id) {
  return db.prepare(`${USER_SELECT} WHERE u.id = ?`).get(id);
}

function loadSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const session = db
    .prepare("SELECT token, user_id, expires_at FROM sessions WHERE token = ?")
    .get(token);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  const user = findUserById(session.user_id);
  if (!user) return null;
  return { token, user };
}

function requireAuth(portal) {
  return (req, res, next) => {
    const session = loadSession(req);
    if (!session) {
      return res.status(401).json({ error: "請先登入。" });
    }
    if (portal && session.user.portal !== portal) {
      return res.status(403).json({ error: "此帳號不能使用這個入口。" });
    }
    req.session = session;
    req.user = session.user;
    next();
  };
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value || "");
  } catch {
    return fallback;
  }
}

function loadModuleBundle(moduleId) {
  const moduleRow = db.prepare("SELECT * FROM modules WHERE id = ?").get(moduleId);
  if (!moduleRow) return null;
  const roles = db
    .prepare("SELECT * FROM roles WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  const tools = db
    .prepare("SELECT * FROM tools WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  const tasks = db
    .prepare("SELECT * FROM tasks WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  const schedule = db
    .prepare("SELECT * FROM forum_schedule WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  const structure = db
    .prepare("SELECT * FROM forum_structure WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  const questions = db
    .prepare("SELECT * FROM forum_questions WHERE module_id = ? ORDER BY sort_order, id")
    .all(moduleId);
  return {
    id: moduleRow.id,
    slug: moduleRow.slug,
    title: moduleRow.title,
    subtitle: moduleRow.subtitle,
    intro: moduleRow.intro,
    conceptText: moduleRow.concept_text,
    isDemo: Boolean(moduleRow.is_demo),
    dayFlow: parseJson(moduleRow.day_flow_json, []),
    fieldRules: parseJson(moduleRow.field_rules_json, []),
    packing: parseJson(moduleRow.packing_json, []),
    roles: roles.map(mapRole),
    tools: tools.map(mapTool),
    tasks: tasks.map(mapTask),
    forum: {
      schedule: schedule.map(mapSchedule),
      structure: structure.map(mapStructure),
      questions: questions.map(mapQuestion),
    },
  };
}

function mapRole(row) {
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    mission: row.mission,
    focus: row.focus,
    collect: row.collect,
    deliverable: row.deliverable,
    tools: row.tools,
    tip: row.tip,
    sortOrder: row.sort_order,
  };
}

function mapTool(row) {
  return {
    id: row.id,
    name: row.name,
    users: row.users,
    usage: row.usage,
    sortOrder: row.sort_order,
  };
}

function mapTask(row) {
  return {
    id: row.id,
    title: row.title,
    roleKey: row.role_key,
    detail: row.detail,
    sortOrder: row.sort_order,
  };
}

function mapSchedule(row) {
  return {
    id: row.id,
    timeRange: row.time_range,
    duration: row.duration,
    content: row.content,
    sortOrder: row.sort_order,
  };
}

function mapStructure(row) {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    sortOrder: row.sort_order,
  };
}

function mapQuestion(row) {
  return { id: row.id, content: row.content, sortOrder: row.sort_order };
}

function currentModuleId(user) {
  const tour = db.prepare("SELECT module_id FROM tours WHERE id = ?").get(user.tour_id);
  return tour ? tour.module_id : null;
}

function ensureReport(groupId, userId) {
  const existing = db.prepare("SELECT * FROM reports WHERE group_id = ?").get(groupId);
  if (existing) return existing;
  const now = nowIso();
  db.prepare(
    "INSERT INTO reports (group_id, opening, evidence_json, conclusion, submitted_at, updated_at, updated_by) VALUES (?, '', '{}', '', NULL, ?, ?)"
  ).run(groupId, now, userId || null);
  return db.prepare("SELECT * FROM reports WHERE group_id = ?").get(groupId);
}

function mapReport(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    opening: row.opening,
    evidence: parseJson(row.evidence_json, {}),
    conclusion: row.conclusion,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, name: "bestlink-learning-web" });
});

app.get("/api/demo-info", (_req, res) => {
  res.json({
    tourCode: "BL-DEMO",
    tourName: "任務式學習示範團（非真實出團）",
    teams: db
      .prepare("SELECT name, team_code FROM groups ORDER BY sort_order, id")
      .all()
      .map((row) => ({ name: row.name, teamCode: row.team_code })),
    routes: listPublicRoutes(),
  });
});

function listAllRoutes() {
  return db
    .prepare("SELECT * FROM exchange_routes ORDER BY sort_order, code")
    .all()
    .map(publicRoute);
}

// 同根同心的 13 條線路；其他遊學系列（例如深圳經濟與歷史文化探索之旅）不列入。
function listPublicRoutes() {
  return listAllRoutes().filter((route) => route.seriesSlug === TONGGEN_SLUG);
}

function listShenzhenRoutes() {
  return listAllRoutes().filter((route) => route.seriesSlug === SHENZHEN_SLUG);
}

function listPublicRoutesForCatalog() {
  const choiceCodes = new Set(
    db
      .prepare(
        `SELECT DISTINCT route_code
           FROM route_tasks
          WHERE alternative_group IS NOT NULL AND TRIM(alternative_group) != ''`
      )
      .all()
      .map((row) => row.route_code)
  );
  return listPublicRoutes().map((route) => ({
    ...route,
    hasSchoolChoice: choiceCodes.has(route.code),
    isBranched: /A\s*\/\s*\S*B/i.test(String(route.codeLabel || "")),
  }));
}

function mapRouteTask(row) {
  return {
    id: row.id,
    dayLabel: row.day_label,
    visitPoint: row.visit_point,
    taskText: row.task_text,
    learningPoints: parseJson(row.learning_points_json, []),
    alternativeGroup: row.alternative_group || "",
    alternativeLabel: row.alternative_label || "",
    techElement: row.tech_element || "",
    photoSrc: row.photo_src || "",
    photoAlt: row.photo_alt || "",
    photoKind: row.photo_kind || "",
    photoCredit: row.photo_credit || "",
    photoSourceUrl: row.photo_source_url || "",
    photoLicenseUrl: row.photo_license_url || "",
    sortOrder: row.sort_order,
  };
}

function loadRouteTasks(code) {
  return db
    .prepare("SELECT * FROM route_tasks WHERE route_code = ? ORDER BY sort_order, id")
    .all(code)
    .map(mapRouteTask);
}

function mapRouteRole(row) {
  const sortOrder = row.sort_order;
  const index = Number.isFinite(Number(sortOrder)) ? Math.max(0, Number(sortOrder) - 1) : 0;
  return {
    id: row.id,
    key: row.key,
    no: String(index + 1).padStart(2, "0"),
    name: row.name,
    brief: row.brief || "",
    tools: row.tools || "",
    mission: row.mission || "",
    bring: row.bring || "",
    tone: row.tone || `r${(index % 4) + 1}`,
    icon: row.icon || ["⌕", "▭", "◎", "◉"][index % 4],
    techElement: row.tech_element || "",
    sortOrder,
  };
}

function loadRouteRoles(code) {
  return db
    .prepare("SELECT * FROM route_roles WHERE route_code = ? ORDER BY sort_order, id")
    .all(code)
    .map(mapRouteRole);
}

function findRouteByCode(code) {
  const normalized = normalizeRouteCode(code);
  if (!normalized) return null;
  const row = db.prepare("SELECT * FROM exchange_routes WHERE code = ?").get(normalized);
  if (!row) return null;
  const route = publicRoute(row);
  route.tasks = loadRouteTasks(row.code);
  route.roles = loadRouteRoles(row.code);
  if (isOneDayRoute(route)) {
    // 一天團公開頁不顯示「，供隊伍晚上分享」；資料庫內容不改。
    route.roles = route.roles.map((role) => ({
      ...role,
      mission: String(role.mission || "").replace(/，\s*供隊伍晚上分享(?=。|$)/g, ""),
    }));
  }
  return route;
}

app.get("/api/routes", (_req, res) => {
  res.json({ routes: listPublicRoutes() });
});

app.get("/api/routes/:code", (req, res) => {
  const route = findRouteByCode(req.params.code);
  if (!route) return res.status(404).json({ error: "找不到這條交流線路。" });
  res.json({ route });
});

function mapRouteAnswer(row) {
  return {
    id: row.id,
    routeCode: row.route_code,
    taskId: row.task_id,
    visitPoint: row.visit_point || "",
    displayName: row.display_name,
    body: row.body,
    createdAt: row.created_at,
  };
}

function loadRouteAnswers(code) {
  return db
    .prepare(
      `SELECT * FROM route_answers
        WHERE route_code = ?
        ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all(code)
    .map(mapRouteAnswer);
}

app.get("/api/routes/:code/answers", (req, res) => {
  const route = findRouteByCode(req.params.code);
  if (!route) return res.status(404).json({ error: "找不到這條交流線路。" });
  res.json({ answers: loadRouteAnswers(route.code) });
});

app.post("/api/routes/:code/answers", (req, res) => {
  const route = findRouteByCode(req.params.code);
  if (!route) return res.status(404).json({ error: "找不到這條交流線路。" });
  const displayName = String(req.body?.displayName ?? req.body?.display_name ?? "").trim();
  const body = String(req.body?.body ?? "").trim();
  if (!displayName) return res.status(400).json({ error: "請填寫顯示名稱（隊伍或小組名稱）。" });
  if (displayName.length > 40) return res.status(400).json({ error: "顯示名稱請勿超過 40 個字。" });
  if (!body) return res.status(400).json({ error: "請填寫觀察紀錄。" });
  if (body.length > 2000) return res.status(400).json({ error: "觀察紀錄請勿超過 2000 個字。" });
  let taskId = null;
  let visitPoint = String(req.body?.visitPoint ?? req.body?.visit_point ?? "").trim();
  const rawTaskId = req.body?.taskId ?? req.body?.task_id;
  if (rawTaskId != null && rawTaskId !== "") {
    const parsedId = Number(rawTaskId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return res.status(400).json({ error: "任務編號不正確。" });
    }
    const task = db
      .prepare("SELECT id, visit_point FROM route_tasks WHERE id = ? AND route_code = ?")
      .get(parsedId, route.code);
    if (!task) return res.status(400).json({ error: "找不到這項本線路任務。" });
    taskId = task.id;
    visitPoint = task.visit_point || visitPoint;
  }
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const recent = db
    .prepare(
      `SELECT COUNT(*) AS n FROM route_answers
        WHERE route_code = ? AND display_name = ? AND created_at >= ?`
    )
    .get(route.code, displayName, since);
  if (recent.n >= 20) {
    return res.status(429).json({ error: "提交次數較多，請稍後再試。" });
  }
  const result = db
    .prepare(
      `INSERT INTO route_answers (route_code, task_id, visit_point, display_name, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(route.code, taskId, visitPoint, displayName, body, nowIso());
  const row = db.prepare("SELECT * FROM route_answers WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ answer: mapRouteAnswer(row) });
});

app.delete("/api/admin/route-answers/:id", requireAuth("admin"), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "找不到這則分享。" });
  }
  const row = db.prepare("SELECT * FROM route_answers WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "找不到這則分享。" });
  db.prepare("DELETE FROM route_answers WHERE id = ?").run(id);
  res.json({ deleted: true, id, routeCode: row.route_code });
});

app.post("/api/auth/login", (req, res) => {
  const portal = req.body?.portal === "admin" ? "admin" : "student";
  const password = String(req.body?.password || "");
  const username = String(req.body?.username || "").trim();
  const tourCode = String(req.body?.tourCode || "").trim();
  const name = String(req.body?.name || "").trim();

  if (!password) {
    return res.status(400).json({ error: "請輸入密碼。" });
  }

  let row = null;
  if (username) {
    row = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  } else if (portal === "student" && tourCode && name) {
    row = db
      .prepare(
        `SELECT u.* FROM users u
           JOIN tours t ON t.id = u.tour_id
          WHERE u.portal = 'student' AND t.code = ? AND u.display_name = ?`
      )
      .get(tourCode, name);
  } else {
    return res.status(400).json({
      error: portal === "student" ? "請輸入登入名稱，或輸入團號與姓名。" : "請輸入登入名稱。",
    });
  }

  if (!row || row.portal !== portal || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: "登入資料不正確，請再試一次。" });
  }

  const token = createToken();
  db.prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
    token,
    row.id,
    nowIso(),
    addDays(SESSION_DAYS)
  );
  setSessionCookie(res, token);
  res.json({ user: publicUser(findUserById(row.id)) });
});

app.post("/api/auth/logout", (req, res) => {
  const session = loadSession(req);
  if (session) db.prepare("DELETE FROM sessions WHERE token = ?").run(session.token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get("/api/me", requireAuth(), (req, res) => {
  res.json({ user: publicUser(req.user) });
});

const USERNAME_MIN = 3;
const USERNAME_MAX = 32;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;


app.get("/api/admin/media", requireAuth("admin"), (_req, res) => {
  res.json({
    items: buildCatalog(db),
    limits: {
      maxBytes: MAX_BYTES,
      accept: ["image/jpeg", "image/png", "image/webp"],
      persistNote:
        "上載圖片與職員改過的文字一樣，保存在伺服器資料目錄（DATA_DIR）。同一部署內重啟會保留；重新部署或免費方案換機後可能清空，除非另行掛載持久磁碟。",
    },
  });
});

function decodeOriginalName(raw) {
  const value = String(raw || "");
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded.slice(0, 180);
}

app.post(
  "/api/admin/media/:key",
  requireAuth("admin"),
  express.raw({ type: ["image/jpeg", "image/png", "image/webp", "application/octet-stream"], limit: MAX_BYTES }),
  (req, res) => {
    const key = decodeURIComponent(String(req.params.key || ""));
    const declared = String(req.headers["content-type"] || "application/octet-stream").split(";")[0].trim().toLowerCase();
    const originalName = decodeOriginalName(req.headers["x-original-name"]);
    if (!["image/jpeg", "image/png", "image/webp", "application/octet-stream"].includes(declared)) {
      return res.status(400).json({ error: "只接受 JPEG、PNG 或 WebP 圖片。" });
    }
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!buffer.length) {
      return res.status(400).json({ error: "未收到圖片內容。" });
    }
    const result = saveUpload(db, { key, buffer, mime: declared, originalName });
    if (result.error) return res.status(result.status || 400).json({ error: result.error });
    res.json({ message: "圖片已更新。", item: result.item });
  }
);

app.post("/api/admin/media/:key/restore", requireAuth("admin"), (req, res) => {
  const key = decodeURIComponent(String(req.params.key || ""));
  const result = restoreMedia(db, key);
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.json({ message: "已還原為原本圖片。", item: result.item });
});

app.put("/api/admin/account", requireAuth("admin"), (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? "");
  const usernameRaw = req.body?.username;
  const newPasswordRaw = req.body?.newPassword;

  if (!currentPassword) {
    return res.status(400).json({ error: "請輸入目前的密碼。" });
  }

  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(401).json({ error: "目前的密碼不正確。" });
  }

  let nextUsername = row.username;
  let usernameChanged = false;
  if (usernameRaw != null) {
    const username = String(usernameRaw).trim();
    if (!username) {
      return res.status(400).json({ error: "請填寫登入名稱。" });
    }
    if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      return res.status(400).json({ error: `登入名稱須為 ${USERNAME_MIN} 至 ${USERNAME_MAX} 個字元。` });
    }
    if (/\s/.test(username)) {
      return res.status(400).json({ error: "登入名稱不可包含空格。" });
    }
    if (username !== row.username) {
      const taken = db
        .prepare("SELECT id FROM users WHERE username = ? AND id != ?")
        .get(username, row.id);
      if (taken) {
        return res.status(409).json({ error: "這個登入名稱已被使用，請改用其他名稱。" });
      }
      nextUsername = username;
      usernameChanged = true;
    }
  }

  let nextHash = row.password_hash;
  let passwordChanged = false;
  if (newPasswordRaw != null && String(newPasswordRaw).length > 0) {
    const newPassword = String(newPasswordRaw);
    if (newPassword.trim() === "") {
      return res.status(400).json({ error: "新密碼不可為空白。" });
    }
    if (newPassword.length < PASSWORD_MIN) {
      return res.status(400).json({ error: `新密碼至少須有 ${PASSWORD_MIN} 個字元。` });
    }
    if (newPassword.length > PASSWORD_MAX) {
      return res.status(400).json({ error: "新密碼過長，請重新設定。" });
    }
    nextHash = hashPassword(newPassword);
    passwordChanged = true;
  }

  if (!usernameChanged && !passwordChanged) {
    return res.status(400).json({ error: "請填寫新的登入名稱或新密碼。" });
  }

  try {
    db.prepare("UPDATE users SET username = ?, password_hash = ? WHERE id = ?").run(
      nextUsername,
      nextHash,
      row.id
    );
  } catch (err) {
    if (String(err.message || "").includes("UNIQUE")) {
      return res.status(409).json({ error: "這個登入名稱已被使用，請改用其他名稱。" });
    }
    throw err;
  }

  if (passwordChanged) {
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND token != ?").run(row.id, req.session.token);
  }

  res.json({
    ok: true,
    message: "帳戶資料已更新。",
    user: publicUser(findUserById(row.id)),
  });
});

app.get("/api/student/home", requireAuth("student"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  if (!moduleId) return res.status(404).json({ error: "尚未設定考察模組。" });
  const bundle = loadModuleBundle(moduleId);
  const myRole = bundle.roles.find((role) => role.id === req.user.role_id) || null;
  const notes = db
    .prepare("SELECT task_id, body, updated_at FROM notes WHERE user_id = ?")
    .all(req.user.id)
    .map((row) => ({ taskId: row.task_id, body: row.body, updatedAt: row.updated_at }));
  let report = null;
  let feedback = null;
  if (req.user.group_id) {
    const reportRow = db.prepare("SELECT * FROM reports WHERE group_id = ?").get(req.user.group_id);
    if (reportRow) report = mapReport(reportRow);
    const fb = db.prepare("SELECT * FROM feedback WHERE group_id = ?").get(req.user.group_id);
    if (fb) {
      feedback = { level: fb.level, comment: fb.comment, updatedAt: fb.updated_at };
    }
  }
  res.json({
    user: publicUser(req.user),
    module: bundle,
    myRole,
    notes,
    report,
    feedback,
  });
});

app.put("/api/student/notes", requireAuth("student"), (req, res) => {
  const taskId = req.body?.taskId == null || req.body.taskId === "" ? null : Number(req.body.taskId);
  const body = String(req.body?.body || "");
  if (taskId != null && Number.isNaN(taskId)) {
    return res.status(400).json({ error: "任務編號不正確。" });
  }
  if (taskId != null) {
    const task = db.prepare("SELECT id FROM tasks WHERE id = ?").get(taskId);
    if (!task) return res.status(404).json({ error: "找不到此任務。" });
  }
  const now = nowIso();
  const existing = taskId == null
    ? db.prepare("SELECT id FROM notes WHERE user_id = ? AND task_id IS NULL").get(req.user.id)
    : db.prepare("SELECT id FROM notes WHERE user_id = ? AND task_id = ?").get(req.user.id, taskId);
  if (existing) {
    db.prepare("UPDATE notes SET body = ?, updated_at = ? WHERE id = ?").run(body, now, existing.id);
  } else {
    db.prepare("INSERT INTO notes (user_id, task_id, body, updated_at) VALUES (?, ?, ?, ?)").run(
      req.user.id,
      taskId,
      body,
      now
    );
  }
  const saved = taskId == null
    ? db.prepare("SELECT task_id, body, updated_at FROM notes WHERE user_id = ? AND task_id IS NULL").get(req.user.id)
    : db.prepare("SELECT task_id, body, updated_at FROM notes WHERE user_id = ? AND task_id = ?").get(req.user.id, taskId);
  res.json({ note: { taskId: saved.task_id, body: saved.body, updatedAt: saved.updated_at } });
});

app.put("/api/student/report", requireAuth("student"), (req, res) => {
  if (!req.user.group_id) return res.status(400).json({ error: "尚未分配組別。" });
  const report = ensureReport(req.user.group_id, req.user.id);
  const opening = req.body?.opening != null ? String(req.body.opening) : report.opening;
  const conclusion = req.body?.conclusion != null ? String(req.body.conclusion) : report.conclusion;
  const evidence = parseJson(report.evidence_json, {});
  const incoming = req.body?.evidence && typeof req.body.evidence === "object" ? req.body.evidence : null;
  const roleKey = req.user.role_key;
  if (incoming) {
    if (roleKey && incoming[roleKey] != null) {
      evidence[roleKey] = String(incoming[roleKey]);
    }
    // Shared fields may be edited by any group member; role-specific fields only by that role.
    for (const key of Object.keys(incoming)) {
      if (key === roleKey) continue;
      if (incoming[key] != null && evidence[key] == null) evidence[key] = String(incoming[key]);
    }
    if (roleKey) evidence[roleKey] = incoming[roleKey] != null ? String(incoming[roleKey]) : evidence[roleKey] || "";
  }
  const now = nowIso();
  const submit = Boolean(req.body?.submit);
  const submittedAt = submit ? now : report.submitted_at;
  db.prepare(
    "UPDATE reports SET opening = ?, evidence_json = ?, conclusion = ?, submitted_at = ?, updated_at = ?, updated_by = ? WHERE id = ?"
  ).run(opening, JSON.stringify(evidence), conclusion, submittedAt, now, req.user.id, report.id);
  const saved = db.prepare("SELECT * FROM reports WHERE id = ?").get(report.id);
  res.json({ report: mapReport(saved) });
});

app.get("/api/admin/home", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  if (!moduleId) return res.status(404).json({ error: "尚未設定考察模組。" });
  const bundle = loadModuleBundle(moduleId);
  const groups = loadAdminGroups(req.user.tour_id);
  const submissions = loadSubmissions(req.user.tour_id);
  res.json({
    user: publicUser(req.user),
    module: bundle,
    groups,
    submissions,
    routes: listAllRoutes().map((route) => ({
      ...route,
      tasks: loadRouteTasks(route.code),
      roles: loadRouteRoles(route.code),
      answers: loadRouteAnswers(route.code),
    })),
  });
});

function parseObjectives(value, fallback) {
  if (value == null) return fallback;
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split("\n").map((item) => item.trim()).filter(Boolean);
  }
  return fallback;
}

app.put("/api/admin/routes/:code", requireAuth("admin"), (req, res) => {
  const existing = findRouteByCode(req.params.code);
  if (!existing) return res.status(404).json({ error: "找不到這條交流線路。" });
  const title = req.body?.title != null ? String(req.body.title).trim() : existing.title;
  const place = req.body?.place != null ? String(req.body.place).trim() : existing.place;
  const duration = req.body?.duration != null ? String(req.body.duration).trim() : existing.duration;
  const audience = req.body?.audience != null ? String(req.body.audience).trim() : existing.audience;
  const codeLabel = req.body?.codeLabel != null ? String(req.body.codeLabel).trim() : existing.codeLabel;
  const note = req.body?.note != null ? String(req.body.note) : existing.note;
  const objectives = parseObjectives(req.body?.objectives, existing.objectives);
  if (!title) return res.status(400).json({ error: "請填寫線路名稱。" });
  db.prepare(
    `UPDATE exchange_routes
        SET title = ?, place = ?, duration = ?, audience = ?, code_label = ?, note = ?, objectives_json = ?
      WHERE code = ?`
  ).run(
    title,
    place,
    duration,
    audience,
    codeLabel || existing.code,
    note || "",
    JSON.stringify(objectives),
    existing.code
  );
  if (Array.isArray(req.body?.tasks)) {
    const parsed = parseRouteTasks(req.body.tasks);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    replaceRouteTasks(existing.code, parsed.tasks);
  }
  if (Array.isArray(req.body?.roles)) {
    const parsedRoles = parseRouteRoles(req.body.roles);
    if (parsedRoles.error) return res.status(400).json({ error: parsedRoles.error });
    replaceRouteRoles(existing.code, parsedRoles.roles);
  }
  res.json({ route: findRouteByCode(existing.code) });
});

function parseRouteTasks(items) {
  const tasks = [];
  for (const [index, item] of items.entries()) {
    const visitPoint = String(item?.visitPoint ?? item?.visit_point ?? "").trim();
    const dayLabel = String(item?.dayLabel ?? item?.day_label ?? "").trim();
    const taskText = String(item?.taskText ?? item?.task_text ?? "");
    const alternativeGroup = String(item?.alternativeGroup ?? item?.alternative_group ?? "").trim();
    const alternativeLabel = String(item?.alternativeLabel ?? item?.alternative_label ?? "").trim();
    const techElement = String(item?.techElement ?? item?.tech_element ?? "");
    const photoSrc = String(item?.photoSrc ?? item?.photo_src ?? "").trim();
    const photoAlt = String(item?.photoAlt ?? item?.photo_alt ?? "");
    const photoKind = String(item?.photoKind ?? item?.photo_kind ?? "").trim();
    const photoCredit = String(item?.photoCredit ?? item?.photo_credit ?? "");
    const photoSourceUrl = String(item?.photoSourceUrl ?? item?.photo_source_url ?? "").trim();
    const photoLicenseUrl = String(item?.photoLicenseUrl ?? item?.photo_license_url ?? "").trim();
    const learningPoints = parseObjectives(item?.learningPoints ?? item?.learning_points, []);
    if (!visitPoint) {
      return { error: `請填寫第 ${index + 1} 項任務的參訪點。` };
    }
    tasks.push({
      dayLabel,
      visitPoint,
      taskText,
      learningPoints,
      alternativeGroup,
      alternativeLabel,
      techElement,
      photoSrc,
      photoAlt,
      photoKind,
      photoCredit,
      photoSourceUrl,
      photoLicenseUrl,
      sortOrder: Number.isFinite(Number(item?.sortOrder)) ? Number(item.sortOrder) : index + 1,
    });
  }
  return { tasks };
}

function replaceRouteTasks(code, tasks) {
  const insert = db.prepare(`
    INSERT INTO route_tasks (
      route_code, day_label, visit_point, task_text, learning_points_json,
      alternative_group, alternative_label, tech_element, sort_order,
      photo_src, photo_alt, photo_kind, photo_credit, photo_source_url, photo_license_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM route_tasks WHERE route_code = ?").run(code);
    for (const [index, item] of tasks.entries()) {
      insert.run(
        code,
        item.dayLabel || "",
        item.visitPoint,
        item.taskText || "",
        JSON.stringify(item.learningPoints || []),
        item.alternativeGroup || "",
        item.alternativeLabel || "",
        item.techElement || "",
        item.sortOrder || index + 1,
        item.photoSrc || "",
        item.photoAlt || "",
        item.photoKind || "",
        item.photoCredit || "",
        item.photoSourceUrl || "",
        item.photoLicenseUrl || ""
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function parseRouteRoles(items) {
  const roles = [];
  const usedKeys = new Set();
  for (const [index, item] of items.entries()) {
    const name = String(item?.name ?? "").trim();
    const brief = String(item?.brief ?? "");
    const tools = String(item?.tools ?? "");
    const mission = String(item?.mission ?? "");
    const bring = String(item?.bring ?? "");
    const tone = String(item?.tone ?? "").trim();
    const icon = String(item?.icon ?? "").trim();
    const techElement = String(item?.techElement ?? item?.tech_element ?? "");
    let key = String(item?.key ?? "").trim();
    if (!name) {
      return { error: `請填寫第 ${index + 1} 張角色卡的名稱。` };
    }
    if (!key) key = `role-${index + 1}`;
    if (usedKeys.has(key)) key = `${key}-${index + 1}`;
    usedKeys.add(key);
    roles.push({
      key,
      name,
      brief,
      tools,
      mission,
      bring,
      tone,
      icon,
      techElement,
      sortOrder: Number.isFinite(Number(item?.sortOrder)) ? Number(item.sortOrder) : index + 1,
    });
  }
  return { roles };
}

const ROLE_TONES = ["r1", "r2", "r3", "r4"];
const ROLE_ICONS = ["⌕", "▭", "◎", "◉"];

function replaceRouteRoles(code, roles) {
  const insert = db.prepare(`
    INSERT INTO route_roles (
      route_code, key, name, brief, tools, mission, bring, tone, icon, tech_element, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM route_roles WHERE route_code = ?").run(code);
    for (const [index, item] of roles.entries()) {
      insert.run(
        code,
        item.key,
        item.name,
        item.brief || "",
        item.tools || "",
        item.mission || "",
        item.bring || "",
        item.tone || ROLE_TONES[index % ROLE_TONES.length],
        item.icon || ROLE_ICONS[index % ROLE_ICONS.length],
        item.techElement || "",
        item.sortOrder || index + 1
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function loadAdminGroups(tourId) {
  const groups = db
    .prepare("SELECT id, name, team_code, sort_order FROM groups WHERE tour_id = ? ORDER BY sort_order, id")
    .all(tourId);
  const students = db
    .prepare(
      `${USER_SELECT} WHERE u.portal = 'student' AND u.tour_id = ? ORDER BY g.sort_order, r.sort_order, u.id`
    )
    .all(tourId);
  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    teamCode: group.team_code,
    sortOrder: group.sort_order,
    members: students.filter((row) => row.group_id === group.id).map(publicUser),
  }));
}

function loadSubmissions(tourId) {
  const students = db
    .prepare(
      `${USER_SELECT} WHERE u.portal = 'student' AND u.tour_id = ? ORDER BY g.sort_order, r.sort_order, u.id`
    )
    .all(tourId);
  const notes = db
    .prepare(
      `SELECT n.group_id, n.role_key, n.task_id, n.body, n.updated_at,
              t.title AS task_title, g.name AS group_name
         FROM team_notes n
         JOIN groups g ON g.id = n.group_id
         LEFT JOIN tasks t ON t.id = n.task_id
        WHERE g.tour_id = ?`
    )
    .all(tourId);
  const reports = db
    .prepare(
      `SELECT r.*, g.name AS group_name
         FROM reports r
         JOIN groups g ON g.id = r.group_id
        WHERE g.tour_id = ?`
    )
    .all(tourId);
  const feedback = db
    .prepare(
      `SELECT f.*, g.name AS group_name
         FROM feedback f
         JOIN groups g ON g.id = f.group_id
        WHERE g.tour_id = ?`
    )
    .all(tourId);
  return {
    notes: notes.map((row) => ({
      groupId: row.group_id,
      groupName: row.group_name,
      roleKey: row.role_key,
      taskId: row.task_id,
      taskTitle: row.task_title || "其他觀察",
      body: row.body,
      updatedAt: row.updated_at,
    })),
    reports: reports.map((row) => ({ ...mapReport(row), groupName: row.group_name })),
    feedback: feedback.map((row) => ({
      groupId: row.group_id,
      groupName: row.group_name,
      level: row.level,
      comment: row.comment,
      updatedAt: row.updated_at,
    })),
    students: students.map(publicUser),
  };
}

app.put("/api/admin/module", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const current = db.prepare("SELECT * FROM modules WHERE id = ?").get(moduleId);
  const title = req.body?.title != null ? String(req.body.title).trim() : current.title;
  const subtitle = req.body?.subtitle != null ? String(req.body.subtitle) : current.subtitle;
  const intro = req.body?.intro != null ? String(req.body.intro) : current.intro;
  const conceptText = req.body?.conceptText != null ? String(req.body.conceptText) : current.concept_text;
  const dayFlow = req.body?.dayFlow != null ? req.body.dayFlow : parseJson(current.day_flow_json, []);
  const fieldRules = req.body?.fieldRules != null ? req.body.fieldRules : parseJson(current.field_rules_json, []);
  const packing = req.body?.packing != null ? req.body.packing : parseJson(current.packing_json, []);
  if (!title) return res.status(400).json({ error: "請填寫模組名稱。" });
  db.prepare(
    `UPDATE modules
        SET title = ?, subtitle = ?, intro = ?, concept_text = ?, day_flow_json = ?, field_rules_json = ?, packing_json = ?
      WHERE id = ?`
  ).run(
    title,
    subtitle,
    intro,
    conceptText,
    JSON.stringify(dayFlow),
    JSON.stringify(fieldRules),
    JSON.stringify(packing),
    moduleId
  );
  res.json({ module: loadModuleBundle(moduleId) });
});

app.put("/api/admin/roles/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const role = db.prepare("SELECT * FROM roles WHERE id = ? AND module_id = ?").get(Number(req.params.id), moduleId);
  if (!role) return res.status(404).json({ error: "找不到此角色卡。" });
  const fields = ["name", "mission", "focus", "collect", "deliverable", "tools", "tip"];
  const next = { ...role };
  for (const field of fields) {
    if (req.body?.[field] != null) next[field] = String(req.body[field]);
  }
  if (!next.name.trim()) return res.status(400).json({ error: "角色名稱不能空白。" });
  db.prepare(
    "UPDATE roles SET name = ?, mission = ?, focus = ?, collect = ?, deliverable = ?, tools = ?, tip = ? WHERE id = ?"
  ).run(next.name, next.mission, next.focus, next.collect, next.deliverable, next.tools, next.tip, role.id);
  res.json({ role: mapRole(db.prepare("SELECT * FROM roles WHERE id = ?").get(role.id)) });
});

app.put("/api/admin/tools/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const tool = db.prepare("SELECT * FROM tools WHERE id = ? AND module_id = ?").get(Number(req.params.id), moduleId);
  if (!tool) return res.status(404).json({ error: "找不到此工具。" });
  const name = req.body?.name != null ? String(req.body.name) : tool.name;
  const users = req.body?.users != null ? String(req.body.users) : tool.users;
  const usage = req.body?.usage != null ? String(req.body.usage) : tool.usage;
  if (!name.trim()) return res.status(400).json({ error: "工具名稱不能空白。" });
  db.prepare("UPDATE tools SET name = ?, users = ?, usage = ? WHERE id = ?").run(name, users, usage, tool.id);
  res.json({ tool: mapTool(db.prepare("SELECT * FROM tools WHERE id = ?").get(tool.id)) });
});

app.post("/api/admin/tools", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "請填寫工具名稱。" });
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM tools WHERE module_id = ?").get(moduleId).n;
  const result = db
    .prepare("INSERT INTO tools (module_id, name, users, usage, sort_order) VALUES (?, ?, ?, ?, ?)")
    .run(moduleId, name, String(req.body?.users || ""), String(req.body?.usage || ""), max + 1);
  res.status(201).json({ tool: mapTool(db.prepare("SELECT * FROM tools WHERE id = ?").get(result.lastInsertRowid)) });
});

app.delete("/api/admin/tools/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const tool = db.prepare("SELECT * FROM tools WHERE id = ? AND module_id = ?").get(Number(req.params.id), moduleId);
  if (!tool) return res.status(404).json({ error: "找不到此工具。" });
  db.prepare("DELETE FROM tools WHERE id = ?").run(tool.id);
  res.json({ ok: true });
});

app.put("/api/admin/tasks/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const task = db.prepare("SELECT * FROM tasks WHERE id = ? AND module_id = ?").get(Number(req.params.id), moduleId);
  if (!task) return res.status(404).json({ error: "找不到此任務。" });
  const title = req.body?.title != null ? String(req.body.title) : task.title;
  const detail = req.body?.detail != null ? String(req.body.detail) : task.detail;
  const roleKey = req.body?.roleKey != null ? String(req.body.roleKey) : task.role_key;
  if (!title.trim()) return res.status(400).json({ error: "任務標題不能空白。" });
  db.prepare("UPDATE tasks SET title = ?, detail = ?, role_key = ? WHERE id = ?").run(title, detail, roleKey, task.id);
  res.json({ task: mapTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(task.id)) });
});

app.post("/api/admin/tasks", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const title = String(req.body?.title || "").trim();
  if (!title) return res.status(400).json({ error: "請填寫任務標題。" });
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM tasks WHERE module_id = ?").get(moduleId).n;
  const result = db
    .prepare("INSERT INTO tasks (module_id, title, role_key, detail, sort_order) VALUES (?, ?, ?, ?, ?)")
    .run(moduleId, title, String(req.body?.roleKey || ""), String(req.body?.detail || ""), max + 1);
  res.status(201).json({ task: mapTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(result.lastInsertRowid)) });
});

app.delete("/api/admin/tasks/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const task = db.prepare("SELECT * FROM tasks WHERE id = ? AND module_id = ?").get(Number(req.params.id), moduleId);
  if (!task) return res.status(404).json({ error: "找不到此任務。" });
  db.prepare("DELETE FROM tasks WHERE id = ?").run(task.id);
  res.json({ ok: true });
});

app.put("/api/admin/forum/schedule/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const row = db
    .prepare("SELECT * FROM forum_schedule WHERE id = ? AND module_id = ?")
    .get(Number(req.params.id), moduleId);
  if (!row) return res.status(404).json({ error: "找不到此時段。" });
  const timeRange = req.body?.timeRange != null ? String(req.body.timeRange) : row.time_range;
  const duration = req.body?.duration != null ? String(req.body.duration) : row.duration;
  const content = req.body?.content != null ? String(req.body.content) : row.content;
  db.prepare("UPDATE forum_schedule SET time_range = ?, duration = ?, content = ? WHERE id = ?").run(
    timeRange,
    duration,
    content,
    row.id
  );
  res.json({ item: mapSchedule(db.prepare("SELECT * FROM forum_schedule WHERE id = ?").get(row.id)) });
});

app.post("/api/admin/forum/schedule", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM forum_schedule WHERE module_id = ?").get(moduleId).n;
  const result = db
    .prepare(
      "INSERT INTO forum_schedule (module_id, time_range, duration, content, sort_order) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      moduleId,
      String(req.body?.timeRange || ""),
      String(req.body?.duration || ""),
      String(req.body?.content || ""),
      max + 1
    );
  res.status(201).json({
    item: mapSchedule(db.prepare("SELECT * FROM forum_schedule WHERE id = ?").get(result.lastInsertRowid)),
  });
});

app.delete("/api/admin/forum/schedule/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const row = db
    .prepare("SELECT * FROM forum_schedule WHERE id = ? AND module_id = ?")
    .get(Number(req.params.id), moduleId);
  if (!row) return res.status(404).json({ error: "找不到此時段。" });
  db.prepare("DELETE FROM forum_schedule WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

app.put("/api/admin/forum/structure/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const row = db
    .prepare("SELECT * FROM forum_structure WHERE id = ? AND module_id = ?")
    .get(Number(req.params.id), moduleId);
  if (!row) return res.status(404).json({ error: "找不到此匯報步驟。" });
  const title = req.body?.title != null ? String(req.body.title) : row.title;
  const detail = req.body?.detail != null ? String(req.body.detail) : row.detail;
  db.prepare("UPDATE forum_structure SET title = ?, detail = ? WHERE id = ?").run(title, detail, row.id);
  res.json({ item: mapStructure(db.prepare("SELECT * FROM forum_structure WHERE id = ?").get(row.id)) });
});

app.put("/api/admin/forum/questions/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const row = db
    .prepare("SELECT * FROM forum_questions WHERE id = ? AND module_id = ?")
    .get(Number(req.params.id), moduleId);
  if (!row) return res.status(404).json({ error: "找不到此提問。" });
  const content = req.body?.content != null ? String(req.body.content) : row.content;
  db.prepare("UPDATE forum_questions SET content = ? WHERE id = ?").run(content, row.id);
  res.json({ item: mapQuestion(db.prepare("SELECT * FROM forum_questions WHERE id = ?").get(row.id)) });
});

app.post("/api/admin/forum/questions", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const content = String(req.body?.content || "").trim();
  if (!content) return res.status(400).json({ error: "請填寫提問內容。" });
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM forum_questions WHERE module_id = ?").get(moduleId).n;
  const result = db
    .prepare("INSERT INTO forum_questions (module_id, content, sort_order) VALUES (?, ?, ?)")
    .run(moduleId, content, max + 1);
  res.status(201).json({
    item: mapQuestion(db.prepare("SELECT * FROM forum_questions WHERE id = ?").get(result.lastInsertRowid)),
  });
});

app.delete("/api/admin/forum/questions/:id", requireAuth("admin"), (req, res) => {
  const moduleId = currentModuleId(req.user);
  const row = db
    .prepare("SELECT * FROM forum_questions WHERE id = ? AND module_id = ?")
    .get(Number(req.params.id), moduleId);
  if (!row) return res.status(404).json({ error: "找不到此提問。" });
  db.prepare("DELETE FROM forum_questions WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

app.post("/api/admin/groups", requireAuth("admin"), (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "請填寫組別名稱。" });
  let teamCode = String(req.body?.teamCode || "").trim().toUpperCase();
  if (!teamCode) teamCode = `TEAM-${Date.now().toString(36).toUpperCase()}`;
  const taken = db.prepare("SELECT id FROM groups WHERE team_code = ?").get(teamCode);
  if (taken) return res.status(400).json({ error: "這個隊伍代碼已被使用。" });
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM groups WHERE tour_id = ?").get(req.user.tour_id).n;
  const result = db.prepare("INSERT INTO groups (tour_id, name, team_code, sort_order) VALUES (?, ?, ?, ?)").run(
    req.user.tour_id,
    name,
    teamCode,
    max + 1
  );
  res.status(201).json({ groups: loadAdminGroups(req.user.tour_id), id: Number(result.lastInsertRowid) });
});

app.put("/api/admin/groups/:id", requireAuth("admin"), (req, res) => {
  const group = db
    .prepare("SELECT * FROM groups WHERE id = ? AND tour_id = ?")
    .get(Number(req.params.id), req.user.tour_id);
  if (!group) return res.status(404).json({ error: "找不到此組別。" });
  const name = req.body?.name != null ? String(req.body.name).trim() : group.name;
  if (!name) return res.status(400).json({ error: "組別名稱不能空白。" });
  let teamCode = group.team_code;
  if (req.body?.teamCode != null) {
    teamCode = String(req.body.teamCode).trim().toUpperCase();
    if (!teamCode) return res.status(400).json({ error: "隊伍代碼不能空白。" });
    const taken = db.prepare("SELECT id FROM groups WHERE team_code = ? AND id != ?").get(teamCode, group.id);
    if (taken) return res.status(400).json({ error: "這個隊伍代碼已被另一組使用。" });
  }
  db.prepare("UPDATE groups SET name = ?, team_code = ? WHERE id = ?").run(name, teamCode, group.id);
  res.json({ groups: loadAdminGroups(req.user.tour_id) });
});

app.put("/api/admin/students/:id", requireAuth("admin"), (req, res) => {
  const student = db
    .prepare("SELECT * FROM users WHERE id = ? AND portal = 'student' AND tour_id = ?")
    .get(Number(req.params.id), req.user.tour_id);
  if (!student) return res.status(404).json({ error: "找不到此學生。" });
  let groupId = student.group_id;
  let roleId = student.role_id;
  if (req.body?.groupId !== undefined) {
    if (req.body.groupId === null || req.body.groupId === "") {
      groupId = null;
    } else {
      const group = db
        .prepare("SELECT id FROM groups WHERE id = ? AND tour_id = ?")
        .get(Number(req.body.groupId), req.user.tour_id);
      if (!group) return res.status(400).json({ error: "組別不正確。" });
      groupId = group.id;
    }
  }
  if (req.body?.roleId !== undefined) {
    if (req.body.roleId === null || req.body.roleId === "") {
      roleId = null;
    } else {
      const moduleId = currentModuleId(req.user);
      const role = db
        .prepare("SELECT id FROM roles WHERE id = ? AND module_id = ?")
        .get(Number(req.body.roleId), moduleId);
      if (!role) return res.status(400).json({ error: "角色不正確。" });
      roleId = role.id;
    }
  }
  db.prepare("UPDATE users SET group_id = ?, role_id = ? WHERE id = ?").run(groupId, roleId, student.id);
  res.json({ groups: loadAdminGroups(req.user.tour_id) });
});

app.get("/api/admin/submissions", requireAuth("admin"), (req, res) => {
  res.json(loadSubmissions(req.user.tour_id));
});

app.put("/api/admin/feedback/:groupId", requireAuth("admin"), (req, res) => {
  const group = db
    .prepare("SELECT * FROM groups WHERE id = ? AND tour_id = ?")
    .get(Number(req.params.groupId), req.user.tour_id);
  if (!group) return res.status(404).json({ error: "找不到此組別。" });
  const level = String(req.body?.level || "");
  if (!["supplement", "met", "excellent"].includes(level)) {
    return res.status(400).json({ error: "請選擇回饋層次：尚待補充、已達標或表現出色。" });
  }
  const comment = String(req.body?.comment || "");
  const now = nowIso();
  const existing = db.prepare("SELECT id FROM feedback WHERE group_id = ?").get(group.id);
  if (existing) {
    db.prepare("UPDATE feedback SET level = ?, comment = ?, given_by = ?, updated_at = ? WHERE id = ?").run(
      level,
      comment,
      req.user.id,
      now,
      existing.id
    );
  } else {
    db.prepare(
      "INSERT INTO feedback (group_id, level, comment, given_by, updated_at) VALUES (?, ?, ?, ?, ?)"
    ).run(group.id, level, comment, req.user.id, now);
  }
  const saved = db.prepare("SELECT * FROM feedback WHERE group_id = ?").get(group.id);
  res.json({
    feedback: {
      groupId: saved.group_id,
      level: saved.level,
      comment: saved.comment,
      updatedAt: saved.updated_at,
    },
  });
});


const TEAM_COOKIE = "bl_team";

function setTeamCookie(res, token) {
  res.setHeader(
    "Set-Cookie",
    `${TEAM_COOKIE}=${encodeURIComponent(token)}; ${cookieFlags()}; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`
  );
}

function clearTeamCookie(res) {
  res.setHeader("Set-Cookie", `${TEAM_COOKIE}=; ${cookieFlags()}; Max-Age=0`);
}

function loadTeamSession(req) {
  const token = parseCookies(req.headers.cookie)[TEAM_COOKIE];
  if (!token) return null;
  const session = db
    .prepare(
      `SELECT s.token, s.group_id, s.expires_at, g.name AS group_name, g.team_code, g.tour_id
         FROM team_sessions s
         JOIN groups g ON g.id = s.group_id
        WHERE s.token = ?`
    )
    .get(token);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM team_sessions WHERE token = ?").run(token);
    return null;
  }
  return session;
}

function requireTeam(req, res, next) {
  const session = loadTeamSession(req);
  if (!session) return res.status(401).json({ error: "請先輸入隊伍代碼。" });
  req.team = session;
  next();
}

function mapTeamNote(row) {
  return {
    roleKey: row.role_key,
    taskId: row.task_id,
    body: row.body,
    updatedAt: row.updated_at,
  };
}

app.post("/api/team/enter", (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  if (!code) return res.status(400).json({ error: "請輸入隊伍代碼。" });
  const group = db.prepare("SELECT * FROM groups WHERE team_code = ?").get(code);
  if (!group) return res.status(401).json({ error: "找不到這個隊伍代碼，請向導遊確認。" });
  const token = createToken();
  db.prepare("INSERT INTO team_sessions (token, group_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
    token,
    group.id,
    nowIso(),
    addDays(SESSION_DAYS)
  );
  setTeamCookie(res, token);
  res.json({
    team: { id: group.id, name: group.name, teamCode: group.team_code },
  });
});

app.post("/api/team/leave", (req, res) => {
  const session = loadTeamSession(req);
  if (session) db.prepare("DELETE FROM team_sessions WHERE token = ?").run(session.token);
  clearTeamCookie(res);
  res.json({ ok: true });
});

app.get("/api/team/home", requireTeam, (req, res) => {
  const tour = db.prepare("SELECT * FROM tours WHERE id = ?").get(req.team.tour_id);
  if (!tour) return res.status(404).json({ error: "尚未設定考察模組。" });
  const bundle = loadModuleBundle(tour.module_id);
  const notes = db
    .prepare("SELECT role_key, task_id, body, updated_at FROM team_notes WHERE group_id = ?")
    .all(req.team.group_id)
    .map(mapTeamNote);
  const reportRow = db.prepare("SELECT * FROM reports WHERE group_id = ?").get(req.team.group_id);
  const fb = db.prepare("SELECT * FROM feedback WHERE group_id = ?").get(req.team.group_id);
  res.json({
    team: { id: req.team.group_id, name: req.team.group_name, teamCode: req.team.team_code },
    tour: { code: tour.code, name: tour.name, note: tour.note },
    module: bundle,
    notes,
    report: reportRow ? mapReport(reportRow) : null,
    feedback: fb ? { level: fb.level, comment: fb.comment, updatedAt: fb.updated_at } : null,
  });
});

app.put("/api/team/notes", requireTeam, (req, res) => {
  const roleKey = String(req.body?.roleKey || "").trim();
  if (!roleKey) return res.status(400).json({ error: "請選擇角色。" });
  const taskId = req.body?.taskId == null || req.body.taskId === "" ? null : Number(req.body.taskId);
  const body = String(req.body?.body || "");
  const now = nowIso();
  const existing = taskId == null
    ? db.prepare("SELECT id FROM team_notes WHERE group_id = ? AND role_key = ? AND task_id IS NULL").get(req.team.group_id, roleKey)
    : db.prepare("SELECT id FROM team_notes WHERE group_id = ? AND role_key = ? AND task_id = ?").get(req.team.group_id, roleKey, taskId);
  if (existing) {
    db.prepare("UPDATE team_notes SET body = ?, updated_at = ? WHERE id = ?").run(body, now, existing.id);
  } else {
    db.prepare("INSERT INTO team_notes (group_id, role_key, task_id, body, updated_at) VALUES (?, ?, ?, ?, ?)").run(
      req.team.group_id,
      roleKey,
      taskId,
      body,
      now
    );
  }
  const saved = taskId == null
    ? db.prepare("SELECT role_key, task_id, body, updated_at FROM team_notes WHERE group_id = ? AND role_key = ? AND task_id IS NULL").get(req.team.group_id, roleKey)
    : db.prepare("SELECT role_key, task_id, body, updated_at FROM team_notes WHERE group_id = ? AND role_key = ? AND task_id = ?").get(req.team.group_id, roleKey, taskId);
  res.json({ note: mapTeamNote(saved) });
});

app.put("/api/team/report", requireTeam, (req, res) => {
  const report = ensureReport(req.team.group_id, null);
  const opening = req.body?.opening != null ? String(req.body.opening) : report.opening;
  const conclusion = req.body?.conclusion != null ? String(req.body.conclusion) : report.conclusion;
  const evidence = parseJson(report.evidence_json, {});
  const incoming = req.body?.evidence && typeof req.body.evidence === "object" ? req.body.evidence : null;
  if (incoming) {
    for (const key of Object.keys(incoming)) {
      evidence[key] = String(incoming[key] ?? "");
    }
  }
  const now = nowIso();
  const submit = Boolean(req.body?.submit);
  const submittedAt = submit ? now : report.submitted_at;
  db.prepare(
    "UPDATE reports SET opening = ?, evidence_json = ?, conclusion = ?, submitted_at = ?, updated_at = ?, updated_by = ? WHERE id = ?"
  ).run(opening, JSON.stringify(evidence), conclusion, submittedAt, now, null, report.id);
  const saved = db.prepare("SELECT * FROM reports WHERE id = ?").get(report.id);
  res.json({ report: mapReport(saved) });
});

function sendHomepage(_req, res) {
  const template = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8");
  res.type("html").send(template);
}

function sendTonggenSeries(_req, res) {
  const template = fs.readFileSync(path.join(__dirname, "templates", "tonggen-xintong.html"), "utf8");
  res.type("html").send(fillHomepageRouteGrid(template, listPublicRoutesForCatalog()));
}

function redirectLegacyRoute(req, res, suffix = "") {
  const code = normalizeRouteCode(req.params.code);
  if (!code) {
    res.redirect(301, SERIES[TONGGEN_SLUG].path);
    return;
  }
  const target = findRouteByCode(code);
  if (target && target.seriesSlug === SHENZHEN_SLUG && !suffix) {
    res.redirect(302, target.learnPath);
    return;
  }
  res.redirect(301, target ? target.path + suffix : tonggenRoutePath(code, suffix));
}

function sendRoutePage(req, res, mode, seriesSlug = TONGGEN_SLUG) {
  const found = findRouteByCode(req.params.code);
  const route = found && found.seriesSlug === seriesSlug ? found : null;
  if (!route) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  const html = mode === "learn" ? renderRouteLearn(route) : renderRouteEntrance(route);
  res.type("html").send(html);
}

function sendGamePage(req, res, seriesSlug) {
  if (typeof seriesSlug !== "string") seriesSlug = TONGGEN_SLUG;
  const found = findRouteByCode(req.params.code);
  const route = found && found.seriesSlug === seriesSlug ? found : null;
  const html = route ? renderGamePage(route) : null;
  if (!html) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  res.type("html").send(html);
}

function sendAr(req, res, mode, seriesSlug = TONGGEN_SLUG) {
  const code = normalizeRouteCode(req.params.code);
  if (seriesSlugForCode(code) !== seriesSlug) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  if (!hasArTargets(code)) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  const route = findRouteByCode(code);
  if (!route) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  const html = mode === "cards" ? renderArCardsPage(route) : renderArPage(route);
  if (!html) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  res.type("html").send(html);
}

app.get(["/series", "/series/"], (_req, res) => {
  res.redirect(302, "/");
});
app.get([`/series/${TONGGEN_SLUG}`, `/series/${TONGGEN_SLUG}/`], sendTonggenSeries);
app.get([`/series/${HK_FIELDWORK_SLUG}`, `/series/${HK_FIELDWORK_SLUG}/`], (_req, res) => {
  res.type("html").send(renderHongKongSeries());
});
app.get([`/series/${TONGGEN_SLUG}/routes/:code/learn`, `/series/${TONGGEN_SLUG}/routes/:code/learn/`], (req, res) =>
  sendRoutePage(req, res, "learn")
);
app.get([`/series/${TONGGEN_SLUG}/routes/:code/game`, `/series/${TONGGEN_SLUG}/routes/:code/game/`], sendGamePage);
app.get([`/series/${TONGGEN_SLUG}/routes/:code/ar/cards`, `/series/${TONGGEN_SLUG}/routes/:code/ar/cards/`], (req, res) => {
  sendAr(req, res, "cards");
});
app.get([`/series/${TONGGEN_SLUG}/routes/:code/ar`, `/series/${TONGGEN_SLUG}/routes/:code/ar/`], (req, res) => {
  sendAr(req, res, "tour");
});
app.get([`/series/${TONGGEN_SLUG}/routes/:code`, `/series/${TONGGEN_SLUG}/routes/:code/`], (req, res) =>
  sendRoutePage(req, res, "entrance")
);


function redirectShenzhenToLearn(req, res) {
  const queryIndex = req.originalUrl.indexOf("?");
  const query = queryIndex === -1 ? "" : req.originalUrl.slice(queryIndex);
  res.redirect(302, shenzhenRoutePath("SZE", "/learn") + query);
}
app.get(["/series/" + SHENZHEN_SLUG, "/series/" + SHENZHEN_SLUG + "/"], redirectShenzhenToLearn);
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code/learn", "/series/" + SHENZHEN_SLUG + "/routes/:code/learn/"], (req, res) =>
  sendRoutePage(req, res, "learn", SHENZHEN_SLUG)
);
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code/game", "/series/" + SHENZHEN_SLUG + "/routes/:code/game/"], (req, res) =>
  sendGamePage(req, res, SHENZHEN_SLUG)
);
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code/clear", "/series/" + SHENZHEN_SLUG + "/routes/:code/clear/"], (req, res) => {
  const found = findRouteByCode(req.params.code);
  const route = found && found.seriesSlug === SHENZHEN_SLUG ? found : null;
  const html = route ? renderClearPage(route) : null;
  if (!html) {
    res.status(404).type("html").send(renderRouteMissing(req.params.code, listPublicRoutes()));
    return;
  }
  res.type("html").send(html);
});
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code/ar/cards", "/series/" + SHENZHEN_SLUG + "/routes/:code/ar/cards/"], (req, res) => {
  sendAr(req, res, "cards", SHENZHEN_SLUG);
});
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code/ar", "/series/" + SHENZHEN_SLUG + "/routes/:code/ar/"], (req, res) => {
  sendAr(req, res, "tour", SHENZHEN_SLUG);
});
app.get(["/series/" + SHENZHEN_SLUG + "/routes/:code", "/series/" + SHENZHEN_SLUG + "/routes/:code/"], (req, res) => {
  const found = findRouteByCode(req.params.code);
  if (found && found.seriesSlug === SHENZHEN_SLUG) {
    redirectShenzhenToLearn(req, res);
    return;
  }
  sendRoutePage(req, res, "entrance", SHENZHEN_SLUG);
});

app.get(["/routes", "/routes/"], (_req, res) => {
  res.redirect(301, SERIES[TONGGEN_SLUG].path);
});
app.get(["/routes/:code/learn", "/routes/:code/learn/"], (req, res) => redirectLegacyRoute(req, res, "/learn"));
app.get(["/routes/:code/game", "/routes/:code/game/"], (req, res) => redirectLegacyRoute(req, res, "/game"));
app.get(["/routes/:code/ar/cards", "/routes/:code/ar/cards/"], (req, res) => redirectLegacyRoute(req, res, "/ar/cards"));
app.get(["/routes/:code/ar", "/routes/:code/ar/"], (req, res) => redirectLegacyRoute(req, res, "/ar"));
app.get(["/routes/:code", "/routes/:code/"], (req, res) => redirectLegacyRoute(req, res, ""));
app.get(["/ar/n1/cards", "/ar/n1/cards/"], (_req, res) => {
  res.redirect(301, tonggenRoutePath("N1", "/ar/cards"));
});
app.get(["/ar/n1", "/ar/n1/"], (_req, res) => {
  res.redirect(301, tonggenRoutePath("N1", "/ar"));
});

app.get(["/guide", "/guide/"], (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "guide", "index.html"));
});

app.get(["/student", "/student/"], (_req, res) => {
  res.redirect("/team");
});

app.get(["/team", "/team/"], (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "team", "index.html"));
});

app.get(["/admin", "/admin/"], (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "admin", "index.html"));
});

function requirePageAuth(portal) {
  return (req, res, next) => {
    const session = loadSession(req);
    if (!session) return res.redirect(`/?portal=${portal}`);
    if (session.user.portal !== portal) {
      return res.redirect(session.user.portal === "admin" ? "/admin" : "/student");
    }
    next();
  };
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "伺服器出現問題，請稍後再試。" });
});

app.listen(PORT, HOST, () => {
  console.log(`百利任務式學習平台已啟動：http://127.0.0.1:${PORT}/`);
});


function ensureStaffAccountFei(database) {
  const existing = database.prepare("SELECT id FROM users WHERE username = ?").get("fei");
  if (existing) return;
  // Stored as scrypt hash only. Insert once; do not reset password on later starts.
  const passwordHash = "scrypt:ba37ef8dbba20c6aff4f620b99a3304c:8fc26186d7a5d6ec30ee38e1ba197cc34fe6633abdae1f09a339a90542d88634de5afa54de7858cb8ba76710dcd103b5ff315a7ffea79ee861bd43a82d4db2cf";
  const tour = database.prepare("SELECT tour_id FROM users WHERE portal = 'admin' AND tour_id IS NOT NULL ORDER BY id LIMIT 1").get();
  database
    .prepare(
      "INSERT INTO users (username, password_hash, display_name, portal, tour_id, group_id, role_id) VALUES (?, ?, ?, 'admin', ?, NULL, NULL)"
    )
    .run("fei", passwordHash, "fei", tour ? tour.tour_id : null);
}
