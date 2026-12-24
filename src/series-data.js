"use strict";

const TONGGEN_SLUG = "tonggen-xintong";
const HK_FIELDWORK_SLUG = "hong-kong-fieldwork";
const SHENZHEN_SLUG = "shenzhen-economy-history";

const SERIES = {
  [TONGGEN_SLUG]: {
    slug: TONGGEN_SLUG,
    shortName: "同根同心",
    name: "同根同心─香港初中及高小學生內地交流計劃",
    theme: "內地交流",
    path: `/series/${TONGGEN_SLUG}`,
    studentOpen: true,
    teacherResourceNote: "各線路的角色卡、現場任務與課程扣連在該線路的任務學習頁。",
  },
  [SHENZHEN_SLUG]: {
    slug: SHENZHEN_SLUG,
    shortName: "深圳經濟與歷史文化探索之旅",
    name: "深圳經濟與歷史文化探索之旅 (2026/27)",
    programme: "「薪火相傳」平台系列",
    theme: "中小學生主題式內地交流計劃",
    path: "/series/" + SHENZHEN_SLUG,
    studentOpen: true,
  },
  [HK_FIELDWORK_SLUG]: {
    slug: HK_FIELDWORK_SLUG,
    shortName: "香港本地考察",
    name: "香港本地考察",
    theme: "香港古蹟與歷史文化考察",
    path: `/series/${HK_FIELDWORK_SLUG}`,
    studentOpen: false,
    teacherResourcePath: "/guide",
    teacherResourceLabel: "香港考察教師資源",
  },
};

function seriesPath(slug, suffix = "") {
  return `/series/${slug}${suffix}`;
}

function tonggenRoutePath(code, suffix = "") {
  const safe = String(code || "").trim();
  return `/series/${TONGGEN_SLUG}/routes/${safe}${suffix}`;
}

function shenzhenRoutePath(code, suffix = "") {
  const safe = String(code || "").trim();
  return "/series/" + SHENZHEN_SLUG + "/routes/" + safe + suffix;
}

function legacyRoutePath(code, suffix = "") {
  const safe = String(code || "").trim();
  return `/routes/${safe}${suffix}`;
}

module.exports = {
  TONGGEN_SLUG,
  HK_FIELDWORK_SLUG,
  SHENZHEN_SLUG,
  SERIES,
  seriesPath,
  tonggenRoutePath,
  shenzhenRoutePath,
  legacyRoutePath,
};
