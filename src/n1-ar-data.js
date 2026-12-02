"use strict";

/**
 * Beijing N1 WebAR guide content.
 * Stop names, role cues and field-guide steps are taken only from
 * existing game-data and route-field-guides. Nothing is invented here.
 */

const { getGame } = require("./game-data");
const { ROUTE_FIELD_GUIDES } = require("./route-field-guides");

const N1_TARGET_ORDER = [
  "olympic-park",
  "qianmen-wangfujing",
  "juyongguan",
  "local-primary-school",
  "confucius-guozijian",
  "palace-museum",
  "zhoukoudian",
  "archaeology-museum",
  "natural-history",
  "botanical-garden",
];

const PRECACHE_ASSETS = [
  "/routes/N1/ar",
  "/routes/N1/ar/cards",
  "/ar/n1/",
  "/ar/n1/cards",
  "/css/app.css",
  "/css/n1-ar.css",
  "/img/brand-mark.svg",
  "/n1-ar-sw.js",
  "/ar/n1/n1-ar.js",
  "/ar/n1/targets.mind",
  "/ar/n1/vendor/mindar-image-three.prod.js",
  "/ar/n1/vendor/controller-mGt1s8dJ.js",
  "/ar/n1/vendor/ui-fBadYuor.js",
  "/ar/n1/vendor/three/three.module.js",
  "/ar/n1/vendor/three/addons/renderers/CSS3DRenderer.js",
];

function getN1ArPayload() {
  const game = getGame("N1");
  if (!game) return null;
  const guides = ROUTE_FIELD_GUIDES.N1 || {};
  if (game.levels.length !== N1_TARGET_ORDER.length) {
    throw new Error("N1 AR targets must stay in lockstep with N1 game levels");
  }
  const stops = game.levels.map((level, index) => {
    const id = N1_TARGET_ORDER[index];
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
      cardImage: `/ar/n1/targets/${id}.png`,
    };
  });
  const roles = game.roles.map((role) => ({
    key: role.key,
    name: role.name,
    brief: role.brief,
    tone: role.tone || 1,
  }));
  const assets = [
    ...PRECACHE_ASSETS,
    ...stops.map((stop) => stop.cardImage),
  ];
  return { routeCode: "N1", stops, roles, assets };
}

module.exports = { N1_TARGET_ORDER, getN1ArPayload };
