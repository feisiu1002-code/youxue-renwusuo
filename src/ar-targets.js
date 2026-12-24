"use strict";

/**
 * Image-target id order for each 同根同心 route's WebAR sample.
 * Ids are stable slugs only; visit names and tasks come from game-data
 * and route-field-guides. Do not invent stops here.
 */

const AR_TARGET_ORDERS = {
  N1: [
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
  ],
  G1: [
    "sustainable-enterprise",
    "haizhu-wetland",
    "other-guangzhou-wetland",
    "local-primary-school",
    "yunxi-botanical",
    "organic-farm",
  ],
  G2: [
    "green-agri-enterprise",
    "huitung-turtle-reserve",
    "huizhou-west-lake",
    "huizhou-science-museum",
  ],
  G3: [
    "dapeng-geology-museum",
    "dapeng-ancient-city",
  ],
  G4: [
    "nanfeng-kiln",
    "foshan-ancestral-temple",
  ],
  G5: [
    "yueju-art-museum",
    "hung-sin-nui-centre",
    "guangdong-museum",
    "shiwan-ceramics",
    "foshan-ancestral-temple",
  ],
  G6: [
    "whampoa-ancient-port",
    "thirteen-hongs-museum",
    "nanyue-king-museum",
    "nanhan-tombs-museum",
    "xianxian-mosque",
    "huaisheng-mosque",
  ],
  G7: [
    "whampoa-military-academy",
    "xinhai-revolution-museum",
    "sun-yat-sen-marshal-mansion",
    "sun-yat-sen-memorial-hall",
    "yellow-flower-mound",
    "guangzhou-cultural-centre",
  ],
  G8: [
    "sun-yat-sen-memorial-hall",
    "shamian",
    "modern-history-museum",
    "chen-clan-academy",
    "lingnan-impression",
    "chenghuang-temple",
    "guangzhou-museum",
    "dafo-temple",
    "xiguan-mansion",
  ],
  G10: [
    "weiyuan-fort",
    "lin-zexu-memorial",
    "naval-battle-museum",
    "local-school",
    "zhan-garden",
    "cuiheng-sun-yat-sen",
  ],
  G11: [
    "dafen-art-museum",
    "dafen-oil-painting-village",
    "ocact-planning",
    "guan-shanyue-museum",
  ],
  G13: [
    "danfu-courtyard",
    "chen-cihong-residence",
    "han-yu-temple",
    "dawu-clay-museum",
    "baishi-creative",
    "guangji-bridge",
    "paifang-street",
    "local-school",
  ],
  G14: [
    "yangyuan-tiansheng",
    "wumazhai-agritech",
    "wolonggang-forest",
    "geology-museum",
    "local-secondary",
    "eco-institute",
    "jinshiyan",
  ],
  SZE: [
    "three-express-museum",
    "nantou-ancient-city",
    "large-bookstore",
  ],
};

function arAssetBase(code) {
  return `/ar/${String(code || "").toLowerCase()}`;
}

function hasArTargets(code) {
  return Object.prototype.hasOwnProperty.call(AR_TARGET_ORDERS, String(code || "").toUpperCase());
}

function getArTargetOrder(code) {
  const key = String(code || "").toUpperCase();
  return AR_TARGET_ORDERS[key] ? [...AR_TARGET_ORDERS[key]] : null;
}

module.exports = {
  AR_TARGET_ORDERS,
  arAssetBase,
  hasArTargets,
  getArTargetOrder,
};
