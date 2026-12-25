"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DATA_DIR } = require("./db");
const { seriesSlugForCode } = require("./routes-data");
const { TONGGEN_SLUG, SHENZHEN_SLUG } = require("./series-data");

const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const SITE_CATALOG = [
  {
    key: "site:hero",
    label: "首頁主視覺",
    category: "site",
    group: "網站主視覺",
    defaultSrc: "/img/hero.jpg",
    publicPath: "/img/hero.jpg",
    previewPath: "/",
    note: "首頁與同根同心系列頁右側大圖。",
  },
  {
    key: "site:sze-hero",
    label: "深圳系列頁主視覺",
    category: "site",
    group: "網站主視覺",
    defaultSrc: "/img/routes/sze-nantou-city.jpg",
    publicPath: "/img/routes/sze-nantou-city.jpg",
    previewPath: "/series/shenzhen-economy-history",
    note: "深圳經濟與歷史文化探索之旅系列頁主圖。若同路徑亦用於線路任務，會一併更新。",
  },
  {
    key: "site:header-tasks",
    label: "學習頁任務區塊圖",
    category: "site",
    group: "網站主視覺",
    defaultSrc: "/img/routes/header-tasks.jpg",
    publicPath: "/img/routes/header-tasks.jpg",
    previewPath: null,
    note: "各線路學習頁「任務」區塊插圖。",
  },
  {
    key: "site:header-roles",
    label: "學習頁角色區塊圖",
    category: "site",
    group: "網站主視覺",
    defaultSrc: "/img/routes/header-roles.jpg",
    publicPath: "/img/routes/header-roles.jpg",
    previewPath: null,
    note: "各線路學習頁「角色」區塊插圖。",
  },
  {
    key: "site:accent-tech",
    label: "創新科技元素配圖",
    category: "site",
    group: "網站主視覺",
    defaultSrc: "/img/routes/accent-tech.jpg",
    publicPath: "/img/routes/accent-tech.jpg",
    previewPath: null,
    note: "學習頁「創新科技元素」旁的配圖。",
  },
];

function ensureUploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function ensureMediaTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS media_overrides (
      key TEXT PRIMARY KEY,
      stored_name TEXT NOT NULL,
      original_name TEXT NOT NULL DEFAULT '',
      mime TEXT NOT NULL,
      byte_size INTEGER NOT NULL DEFAULT 0,
      default_src TEXT NOT NULL,
      public_path TEXT,
      task_id INTEGER,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS media_overrides_public_path
      ON media_overrides (public_path);
    CREATE INDEX IF NOT EXISTS media_overrides_task_id
      ON media_overrides (task_id);
  `);
  ensureUploadDir();
}

function seriesLabel(slug, code) {
  if (slug === SHENZHEN_SLUG || code === "SZE") return "深圳經濟與歷史文化探索之旅";
  return "同根同心";
}

function safeStoredName(key, mime) {
  const ext = EXT_BY_MIME[mime] || ".bin";
  const slug = String(key)
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "media";
  const stamp = Date.now().toString(36);
  const rand = crypto.randomBytes(4).toString("hex");
  return `${slug}-${stamp}-${rand}${ext}`;
}

function isSafeStoredName(name) {
  return /^[a-zA-Z0-9._-]+$/.test(String(name || "")) && !String(name).includes("..");
}

function uploadUrl(storedName) {
  return `/media/u/${encodeURIComponent(storedName)}`;
}

function absoluteUploadPath(storedName) {
  return path.join(UPLOAD_DIR, storedName);
}

function detectMime(buffer, declared) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (ALLOWED_MIME.has(declared)) return declared;
  return null;
}

function getOverride(db, key) {
  return db.prepare("SELECT * FROM media_overrides WHERE key = ?").get(key) || null;
}

function getOverrideByPublicPath(db, publicPath) {
  return (
    db.prepare("SELECT * FROM media_overrides WHERE public_path = ? AND stored_name IS NOT NULL").get(publicPath) ||
    null
  );
}

function buildCatalog(db) {
  const overrides = Object.fromEntries(
    db.prepare("SELECT * FROM media_overrides").all().map((row) => [row.key, row])
  );
  const items = [];

  for (const site of SITE_CATALOG) {
    const ov = overrides[site.key];
    const currentSrc = ov ? uploadUrl(ov.stored_name) : site.defaultSrc;
    items.push({
      key: site.key,
      label: site.label,
      category: site.category,
      group: site.group,
      routeCode: "",
      seriesSlug: "",
      seriesLabel: "",
      visitPoint: "",
      defaultSrc: site.defaultSrc,
      currentSrc,
      replaced: Boolean(ov),
      updatedAt: ov?.updated_at || "",
      previewPath: site.previewPath,
      note: site.note || "",
      warning: "",
      uploadEnabled: true,
      photoKind: "",
    });
  }

  const tasks = db
    .prepare(
      `SELECT t.id, t.route_code, t.visit_point, t.photo_src, t.photo_alt, t.photo_kind, t.sort_order,
              r.title AS route_title
       FROM route_tasks t
       LEFT JOIN exchange_routes r ON r.code = t.route_code
       WHERE t.photo_src IS NOT NULL AND t.photo_src != ''
       ORDER BY t.route_code, t.sort_order, t.id`
    )
    .all();

  for (const task of tasks) {
    const key = `task:${task.id}`;
    const ov = overrides[key];
    const slug = seriesSlugForCode(task.route_code) || TONGGEN_SLUG;
    const defaultSrc = ov?.default_src || task.photo_src;
    const currentSrc = task.photo_src || defaultSrc;
    const group =
      slug === SHENZHEN_SLUG
        ? `深圳系列 · ${task.route_code}`
        : `同根同心 · ${task.route_code}`;
    items.push({
      key,
      label: task.visit_point || `任務 #${task.id}`,
      category: "route_task",
      group,
      routeCode: task.route_code,
      seriesSlug: slug,
      seriesLabel: seriesLabel(slug, task.route_code),
      visitPoint: task.visit_point || "",
      routeTitle: task.route_title || "",
      defaultSrc,
      currentSrc,
      replaced: Boolean(ov),
      updatedAt: ov?.updated_at || "",
      previewPath: learnPathFor(task.route_code, slug),
      note:
        task.photo_kind === "illustration"
          ? "此項預設為插畫風格；更換後公開頁會即時用新圖，不會自動改標示為照片。"
          : "線路／學習頁與遊戲頁參訪點圖。",
      warning: "",
      uploadEnabled: true,
      photoKind: task.photo_kind || "",
      taskId: task.id,
    });
  }

  // AR targets: list for transparency, uploads disabled.
  const arDir = path.join(__dirname, "..", "public", "ar");
  if (fs.existsSync(arDir)) {
    const codes = fs
      .readdirSync(arDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .filter((name) => fs.existsSync(path.join(arDir, name, "targets")));
    for (const code of codes) {
      const targetsDir = path.join(arDir, code, "targets");
      if (!fs.existsSync(targetsDir)) continue;
      const files = fs.readdirSync(targetsDir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
      for (const file of files) {
        const key = `ar:${code}:${file}`;
        items.push({
          key,
          label: `${code.toUpperCase()}　${file.replace(/\.[^.]+$/, "")}`,
          category: "ar",
          group: `AR 導覽卡 · ${code.toUpperCase()}`,
          routeCode: code.toUpperCase() === "SZE" ? "SZE" : code.toUpperCase(),
          seriesSlug: code.toLowerCase() === "sze" ? SHENZHEN_SLUG : TONGGEN_SLUG,
          seriesLabel: seriesLabel(code.toLowerCase() === "sze" ? SHENZHEN_SLUG : TONGGEN_SLUG, code),
          visitPoint: "",
          defaultSrc: `/ar/${code}/targets/${file}`,
          currentSrc: `/ar/${code}/targets/${file}`,
          replaced: false,
          updatedAt: "",
          previewPath: null,
          note: "MindAR 影像辨識用線稿／目標圖。",
          warning:
            "更換此圖後須重新編譯對應的 .mind 辨識檔，否則現場掃描會失敗。本後台暫不提供安全更換。",
          uploadEnabled: false,
          photoKind: "ar-target",
        });
      }
    }
  }

  return items;
}

function learnPathFor(code, slug) {
  if (slug === SHENZHEN_SLUG) return `/series/${SHENZHEN_SLUG}/routes/${String(code).toLowerCase()}/learn`;
  return `/series/${TONGGEN_SLUG}/routes/${String(code).toLowerCase()}/learn`;
}

function saveUpload(db, { key, buffer, mime, originalName }) {
  if (!key || typeof key !== "string") {
    return { error: "缺少圖片編號。", status: 400 };
  }
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    return { error: "未收到圖片內容。", status: 400 };
  }
  if (buffer.length > MAX_BYTES) {
    return { error: "圖片太大，請壓縮至 5MB 以下。", status: 400 };
  }
  const detected = detectMime(buffer, mime);
  if (!detected || !ALLOWED_MIME.has(detected)) {
    return { error: "只接受 JPEG、PNG 或 WebP 圖片。", status: 400 };
  }

  const catalog = buildCatalog(db);
  const item = catalog.find((row) => row.key === key);
  if (!item) {
    return { error: "找不到這張可管理的圖片。", status: 404 };
  }
  if (!item.uploadEnabled) {
    return { error: item.warning || "此圖片不可在此更換。", status: 400 };
  }

  ensureUploadDir();
  const storedName = safeStoredName(key, detected);
  const dest = absoluteUploadPath(storedName);
  fs.writeFileSync(dest, buffer);

  const now = new Date().toISOString();
  const existing = getOverride(db, key);
  if (existing?.stored_name && existing.stored_name !== storedName) {
    const oldPath = absoluteUploadPath(existing.stored_name);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        /* ignore */
      }
    }
  }

  const defaultSrc = existing?.default_src || item.defaultSrc;
  let publicPath = null;
  let taskId = null;

  if (key.startsWith("site:")) {
    const site = SITE_CATALOG.find((row) => row.key === key);
    publicPath = site?.publicPath || null;
  } else if (key.startsWith("task:")) {
    taskId = Number(key.slice(5));
    const task = db.prepare("SELECT id, photo_src FROM route_tasks WHERE id = ?").get(taskId);
    if (!task) {
      try {
        fs.unlinkSync(dest);
      } catch {
        /* ignore */
      }
      return { error: "找不到對應的線路任務。", status: 404 };
    }
    const keptDefault = existing?.default_src || task.photo_src || defaultSrc;
    db.prepare("UPDATE route_tasks SET photo_src = ? WHERE id = ?").run(uploadUrl(storedName), taskId);
    db.prepare(
      `INSERT INTO media_overrides (
        key, stored_name, original_name, mime, byte_size, default_src, public_path, task_id, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        stored_name = excluded.stored_name,
        original_name = excluded.original_name,
        mime = excluded.mime,
        byte_size = excluded.byte_size,
        updated_at = excluded.updated_at`
    ).run(key, storedName, originalName || "", detected, buffer.length, keptDefault, taskId, now);

    return { ok: true, item: buildCatalog(db).find((row) => row.key === key) };
  }

  db.prepare(
    `INSERT INTO media_overrides (
      key, stored_name, original_name, mime, byte_size, default_src, public_path, task_id, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
    ON CONFLICT(key) DO UPDATE SET
      stored_name = excluded.stored_name,
      original_name = excluded.original_name,
      mime = excluded.mime,
      byte_size = excluded.byte_size,
      public_path = excluded.public_path,
      updated_at = excluded.updated_at`
  ).run(key, storedName, originalName || "", detected, buffer.length, defaultSrc, publicPath, now);

  return { ok: true, item: buildCatalog(db).find((row) => row.key === key) };
}

function restoreMedia(db, key) {
  const existing = getOverride(db, key);
  if (!existing) {
    // Task may have been pointed at /media/u without override row; try catalog default
    if (key.startsWith("task:")) {
      return { error: "此圖片未有可還原的上載紀錄，或已是預設圖。", status: 400 };
    }
    return { error: "此圖片未有可還原的上載紀錄，或已是預設圖。", status: 400 };
  }

  if (existing.task_id) {
    db.prepare("UPDATE route_tasks SET photo_src = ? WHERE id = ?").run(existing.default_src, existing.task_id);
  }

  db.prepare("DELETE FROM media_overrides WHERE key = ?").run(key);
  if (existing.stored_name) {
    const file = absoluteUploadPath(existing.stored_name);
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
      } catch {
        /* ignore */
      }
    }
  }

  return { ok: true, item: buildCatalog(db).find((row) => row.key === key) };
}

module.exports = {
  UPLOAD_DIR,
  MAX_BYTES,
  ALLOWED_MIME,
  SITE_CATALOG,
  ensureMediaTable,
  ensureUploadDir,
  buildCatalog,
  saveUpload,
  restoreMedia,
  getOverrideByPublicPath,
  absoluteUploadPath,
  isSafeStoredName,
  uploadUrl,
};
