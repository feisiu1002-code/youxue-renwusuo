"use strict";

const { tonggenRoutePath, shenzhenRoutePath, TONGGEN_SLUG, SHENZHEN_SLUG } = require("./series-data");
const { hasArTargets } = require("./ar-targets");

/**
 * Official exchange-route catalogue, copied from the company route pages.
 * URLs use the company codes under the series path
 * (e.g. /series/tonggen-xintong/routes/N1). Legacy /routes/N1 URLs redirect.
 * Do not invent itineraries, field tasks, or extra learning objectives here.
 */
const EXCHANGE_ROUTES = [
  {
    code: "N1",
    title: "北京歷史文化及自然科學探索之旅",
    place: "北京",
    duration: "4天",
    audience: "小四至小六",
    codeLabel: "N1",
    note: "",
    objectives: [
      "了解北京的歷史和文化，欣賞源遠流長的中華文化，明白愛護及傳承中華文化是國民應有的責任",
      "認識國家的發展與國家安全的關係，以及國家發展對當地人民生活的影響",
      "認識生物與環境的關係",
    ],
  },
  {
    code: "G1",
    title: "廣州自然保育及可持續發展探索之旅",
    place: "廣州",
    duration: "2天",
    audience: "小四至小六",
    codeLabel: "G1A / G1B",
    note: "",
    objectives: [
      "認識濕地的生態系統及對自然保育的重要性",
      "了解企業的可持續發展概念， 認識有機耕種的生產過程及對環境的影響",
      "喚起學生對環境及可持續發展生活的關注， 明白資源安全的重要，並願意承擔環境保育的責任",
    ],
  },
  {
    code: "G2",
    title: "惠州自然保育及科技探索之旅",
    place: "惠州",
    duration: "2天",
    audience: "小四至小六",
    codeLabel: "G2",
    note: "",
    objectives: [
      "培養保護環境的意識，以及明白資源安全的重要",
      "認識惠州在粵港澳大灣區發展的角色，以及保護自然物種的措施，了解設立自然保護區對當地經濟及民生的影響",
      "認識科技發展對人民生活的影響",
    ],
  },
  {
    code: "G3",
    title: "深圳自然環境及歷史文化探索之旅",
    place: "深圳",
    duration: "1天",
    audience: "小四至中三",
    codeLabel: "G3",
    note: "",
    objectives: [
      "認識深圳的古火山地貌及各地的岩石和礦物晶石，並了解環境保育的重要",
      "認識深圳大鵬古城的歷史，了解文物保育的重要，以及明白保家衛國的信念和國土安全的重要性",
    ],
  },
  {
    code: "G4",
    title: "佛山嶺南文化探索之旅",
    place: "佛山",
    duration: "1天",
    audience: "小四至中三",
    codeLabel: "G4",
    note: "",
    objectives: [
      "了解嶺南的古建築風格和特色",
      "認識和欣賞嶺南的傳統藝術（如古字畫、古陶瓷、潮州木雕等），以及了解其所反映的嶺南及國家優秀的文化，明白愛護及傳承中華文化是國民應有的責任",
    ],
  },
  {
    code: "G5",
    title: "佛山及廣州嶺南文化探索之旅",
    place: "佛山・廣州",
    duration: "2天",
    audience: "小四至中三",
    codeLabel: "G5A / G5B",
    note: "",
    objectives: [
      "了解嶺南的古建築風格和特色",
      "認識和欣賞嶺南的傳統藝術（如古字畫、古陶瓷、端硯、潮州木雕等），以及了解所反映的嶺南及國家優秀的文化，明白愛護及傳承中華文化是國民應有的責任",
      "了解粵劇的歷史、文化特色和發展",
    ],
  },
  {
    code: "G6",
    title: "廣州海上絲綢之路的發祥地探索之旅",
    place: "廣州",
    duration: "2天",
    audience: "小四至中三",
    codeLabel: "G6A / G6B",
    note: "",
    objectives: [
      "認識廣州作為海上絲綢之路發祥地的歷史和文化",
      "了解廣州在古今（海上絲綢之路及「一帶一路」）對外貿易及文化交流扮演的角色，思考國家發展帶來的機遇和挑戰",
    ],
  },
  {
    code: "G7",
    title: "廣州孫中山事蹟及辛亥革命歷程探索之旅",
    place: "廣州",
    duration: "2天",
    audience: "小四至中三",
    codeLabel: "G7A / G7B",
    note: "",
    objectives: [
      "認識孫中山先生的生平事蹟",
      "認識辛亥革命及孫中山先生的生平事蹟，培養堅毅和不屈不撓的精神",
      "通過認識中國近代的重要歷史人物和歷史事件，了解保家衛國的信念和維護國土安全的重要性，培養國家觀念",
    ],
  },
  {
    code: "G8",
    title: "廣州近代建築及其歷史文化探索之旅",
    place: "廣州",
    duration: "2天",
    audience: "小四至中三",
    codeLabel: "G8A / G8B",
    note: "",
    objectives: [
      "了解廣州的建築及其歷史文化背景",
      "了解廣州文物保育工作，關注可持續發展",
      "認識中國近代的重要歷史人物和歷史事件，了解粵港兩地與國家發展的關係",
    ],
  },
  {
    code: "G10",
    title: "東莞及中山歷史人物及事件探索之旅",
    place: "東莞・中山",
    duration: "2天",
    audience: "小四至中三",
    codeLabel: "G10",
    note: "",
    objectives: [
      "認識孫中山先生的生平事蹟、影響和貢獻，探索他的奮鬥歷程，培養堅毅和不屈不撓的精神",
      "認識辛亥革命的重要歷史事件及對國家發展的影響，培養國家觀念",
      "通過「虎門銷煙」歷史事件，正確認識鴉片戰爭史實，了解《基本法》的由來及《基本法》與《憲法》的關係，並了解保家衛國的信念，以及明白維護國土安全的重要性",
    ],
  },
  {
    code: "G11",
    title: "深圳藝術文化探索之旅",
    place: "深圳",
    duration: "1天",
    audience: "中一至中三",
    codeLabel: "G11",
    note: "",
    objectives: [
      "親身感受深圳的文化氛圍，了解國家在藝術文化的發展及成就",
      "拓闊藝術視野，擴展學生以視覺為主的藝術經驗",
      "培養學生藝術欣賞的興趣及能力",
    ],
  },
  {
    code: "G13",
    title: "潮州歷史文化探索之旅",
    place: "潮州",
    duration: "3天",
    audience: "小四至中三",
    codeLabel: "G13",
    note: "",
    objectives: [
      "認識潮州的歷史和文物古蹟保育，以及認識華僑對當地經濟及民生的影響",
      "了解潮州的文化特色，探究潮州的人文精神",
      "加深對中華文化的認識，並明白愛護及傳承中華文化是國民應有的責任",
    ],
  },
  {
    code: "G14",
    title: "韶關丹霞山地質地貌及生態保育探索之旅",
    place: "韶關",
    duration: "3天",
    audience: "中一至中三",
    codeLabel: "G14A / G14B",
    note: "註：此行程對參加者體力要求較大，參加者宜考慮健康狀況才決定是否參加此行程",
    objectives: [
      "認識韶關丹霞山世界地質公園的地質地貌",
      "了解韶關丹霞山作為世界自然遺產對當地環境、經濟及民生的機遇和挑戰，認同生態安全的必要性",
      "探討韶關丹霞山自然保護區的保育工作及成效",
    ],
  },
];

/**
 * 另一個遊學系列：「深圳經濟與歷史文化探索之旅 (2026/27)」（行程編號 SZE）。
 * 內容依據教育局通函第137/2026號行程 SZE 的對象、學習目標、課程扣連、學習活動及學習重點。
 * 不併入同根同心的 13 條線路。
 */
const SHENZHEN_ROUTES = [
  {
    code: "SZE",
    seriesSlug: SHENZHEN_SLUG,
    title: "深圳經濟與歷史文化探索之旅 (2026/27)",
    place: "深圳",
    duration: "1天",
    audience: "小四至中三",
    codeLabel: "SZE",
    note: "",
    objectives: [
      "了解中央與香港特別行政區的經濟融合與歷史發展，並認同維護經濟安全和資源安全的重要性",
      "考察南頭古城的歷史面貌，了解國家在文物保育的成就",
      "到訪深圳大型書店，感受當地濃厚的文化氣息，培養閱讀興趣、審美的情趣和能力",
    ],
  },
];

const SHENZHEN_CODES = new Set(SHENZHEN_ROUTES.map((route) => route.code));

function seriesSlugForCode(code) {
  return SHENZHEN_CODES.has(normalizeRouteCode(code)) ? SHENZHEN_SLUG : TONGGEN_SLUG;
}

function normalizeRouteCode(value) {
  return String(value || "").trim().toUpperCase();
}

function publicRoute(route) {
  if (!route) return null;
  const objectives = Array.isArray(route.objectives)
    ? route.objectives
    : JSON.parse(route.objectives_json || "[]");
  const code = route.code;
  const seriesSlug = seriesSlugForCode(code);
  const routePath = seriesSlug === SHENZHEN_SLUG ? shenzhenRoutePath : tonggenRoutePath;
  const codeLabel = route.codeLabel || route.code_label || code;
  const place = route.place;
  const duration = route.duration;
  return {
    code,
    title: route.title,
    place,
    duration,
    audience: route.audience,
    codeLabel,
    badge: `${codeLabel} · ${place} · ${duration}`,
    note: route.note || "",
    objectives,
    seriesSlug,
    path: routePath(code),
    learnPath: routePath(code, "/learn"),
    gamePath: routePath(code, "/game"),
    arPath: hasArTargets(code) ? routePath(code, "/ar") : "",
  };
}

module.exports = { EXCHANGE_ROUTES, SHENZHEN_ROUTES, seriesSlugForCode, normalizeRouteCode, publicRoute };
