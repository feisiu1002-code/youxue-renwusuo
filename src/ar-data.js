"use strict";

/**
 * WebAR guide payloads for 同根同心 routes.
 * Stop names, role cues and field-guide steps are taken only from
 * existing game-data and route-field-guides. Nothing is invented here.
 */

const { getGame } = require("./game-data");
const { ROUTE_FIELD_GUIDES } = require("./route-field-guides");
const { tonggenRoutePath } = require("./series-data");
const { getArTargetOrder, arAssetBase, hasArTargets } = require("./ar-targets");

const SHARED_VENDOR = [
  "/ar/n1/vendor/mindar-image-three.prod.js",
  "/ar/n1/vendor/controller-mGt1s8dJ.js",
  "/ar/n1/vendor/ui-fBadYuor.js",
  "/ar/n1/vendor/three/three.module.js",
  "/ar/n1/vendor/three/addons/renderers/CSS3DRenderer.js",
];

function buildPrecacheAssets(code, stops) {
  const base = arAssetBase(code);
  const seriesAr = tonggenRoutePath(code, "/ar");
  const seriesCards = tonggenRoutePath(code, "/ar/cards");
  return [
    seriesAr,
    seriesCards,
    `${base}/`,
    "/css/app.css",
    "/css/n1-ar.css",
    "/img/brand-mark.svg",
    "/ar-sw.js",
    "/ar/ar-client.js",
    `${base}/targets.mind`,
    ...SHARED_VENDOR,
    ...stops.map((stop) => stop.cardImage),
  ];
}

function getArPayload(code) {
  const routeCode = String(code || "").toUpperCase();
  if (!hasArTargets(routeCode)) return null;
  const game = getGame(routeCode);
  if (!game) return null;
  const order = getArTargetOrder(routeCode);
  if (!order) return null;
  if (game.levels.length !== order.length) {
    throw new Error(`${routeCode} AR targets must stay in lockstep with game levels`);
  }
  const guides = ROUTE_FIELD_GUIDES[routeCode] || {};
  const base = arAssetBase(routeCode);
  const stops = game.levels.map((level, index) => {
    const id = order[index];
    const guide = guides[level.visitPoint] || {};
    return {
      index: level.index,
      targetIndex: index,
      id,
      visitPoint: level.visitPoint,
      alternativeLabel: level.alternativeLabel || "",
      alternativeGroup: level.alternativeGroup || "",
      actions: { ...level.actions },
      together: level.together,
      guideSteps: Array.isArray(guide.steps) ? [...guide.steps] : [],
      companion: guide.companion || "",
      cardImage: `${base}/targets/${id}.png`,
    };
  });
  const roles = game.roles.map((role) => ({
    key: role.key,
    name: role.name,
    brief: role.brief,
    tone: role.tone || 1,
  }));
  const assets = buildPrecacheAssets(routeCode, stops);
  return {
    routeCode,
    stops,
    roles,
    assets,
    paths: {
      mind: `${base}/targets.mind`,
      vendorMindAr: "/ar/n1/vendor/mindar-image-three.prod.js",
      three: "/ar/n1/vendor/three/three.module.js",
      css3d: "/ar/n1/vendor/three/addons/renderers/CSS3DRenderer.js",
      sw: "/ar-sw.js",
      cacheName: `ar-${routeCode.toLowerCase()}-v1`,
      client: "/ar/ar-client.js",
    },
  };
}

module.exports = { getArPayload, SHARED_VENDOR };
