"use strict";

/**
 * 十三條線路的現場任務遊戲。
 * 行動只從各線路現有現場引導、建議學習重點與角色卡改寫，
 * 不另加通函沒有的參訪點或史實，亦不是要提交的功課。
 */

const LEVEL_LABELS = [
  "第一關",
  "第二關",
  "第三關",
  "第四關",
  "第五關",
  "第六關",
  "第七關",
  "第八關",
  "第九關",
  "第十關",
];

function role(spec) {
  return {
    key: spec.key,
    name: spec.name,
    brief: spec.brief,
    briefHtml: spec.briefHtml || "",
    tools: spec.tools,
    art: spec.art || "",
    artPosition: spec.artPosition || "center",
    tone: spec.tone || 1,
  };
}

function level(index, visitPoint, actions, together, alt) {
  return {
    index,
    levelLabel: LEVEL_LABELS[index - 1],
    visitPoint,
    actions,
    together,
    alternativeGroup: alt?.group || "",
    alternativeLabel: alt?.label || "",
  };
}

const GAME_BY_CODE = {
  N1: {
    roles: [
      role({
        key: "historian",
        name: "歷史探究員",
        brief: "從國家大事讀懂歷史與身份",
        briefHtml: "從國家大事讀懂<br>歷史與身份",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/role-accent-1.jpg",
        artPosition: "center 18%",
        tone: 1,
      }),
      role({
        key: "architect",
        name: "建築與文物觀察員",
        brief: "從長城與宮殿讀建築與保育",
        briefHtml: "從長城與宮殿<br>讀建築與保育",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/n1-juyongguan.jpg",
        artPosition: "center 62%",
        tone: 2,
      }),
      role({
        key: "citylife",
        name: "首都生活記錄員",
        brief: "感受新舊融合的北京生活",
        briefHtml: "感受新舊融合的<br>北京生活",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/n1-olympic-park.jpg",
        artPosition: "center 46%",
        tone: 3,
      }),
      role({
        key: "naturalist",
        name: "自然科學觀察員",
        brief: "從標本、遺跡或植物認識人與環境",
        briefHtml: "從標本、遺跡或植物<br>認識人與環境",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/n1-natural-history.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "奧林匹克公園*（外觀鳥巢及水立方）", {
        historian: "看鳥巢及水立方的外觀，和隊友說這兩座 2008 年北京奧運會比賽場地，怎樣讓你理解國家首辦奧運會。",
        architect: "比較鳥巢及水立方的外觀，和隊友說兩座場地看起來有何不同。",
        citylife: "看眼前的體育場地，再把《基本法》賦予香港可在體育等領域以「中國香港」的名義與世界各國、地區及國際組織保持和發展關係，連起來和隊友想一想。",
        naturalist: "站在奧林匹克公園，看鳥巢及水立方的外觀，和隊友說你看到的樣子。",
      }, "和隊友說說，眼前這兩座場地，讓你怎樣理解國家首辦奧運會。"),

      level(2, "前門大街／王府井", {
        historian: "找一處較舊的街道或建築，和隊友說它怎樣讓你認識北京近年的發展。",
        architect: "找一處較舊的建築，再找一處較新的商店或建築，比較兩者，體會新舊融合的商業區特色。",
        citylife: "留意街上的人怎樣逛街、生活，感受首都的繁盛及北京居民的生活，並帶頭比較街上的舊與新。",
        naturalist: "走在街上，找一處較舊、一處較新的地方，和隊友交換你看到的一處舊、一處新。",
      }, "和隊友交換你看到的一處舊、一處新。"),

      level(3, "居庸關長城", {
        historian: "想一想這裏和外敵入侵、國土邊界防衛及維護國家領土完整的關係，和隊友說說你的體會。",
        architect: "看看城牆和周圍的形勢，體會古代建築的宏偉；可用速寫板畫下一段城牆，不用畫得完美。",
        citylife: "親身踏上居庸關長城，感受國家悠久的歷史，和隊友說說你踏上長城時的體會。",
        naturalist: "看看城牆和周圍的形勢，和隊友說你注意到的周圍樣子。",
      }, "和隊友說說，踏上長城時你體會到什麼。"),

      level(4, "當地一間小學", {
        historian: "和當地小學生交流學習心得，找出一點相同、一點不同。",
        architect: "聽聽他們的校園生活，也說說自己的校園生活。",
        citylife: "帶頭聽、帶頭問，認識當地學生的校園生活。",
        naturalist: "參與交流，找出一點相同、一點不同，了解並尊重各地的生活文化。",
      }, "和隊友說說，你找到的一點相同、一點不同。", { group: "N1-D2-PM", label: "選項一" }),

      level(5, "孔廟和國子監博物館", {
        historian: "在孔廟認識「萬世師表」孔子的生平，再到國子監，把孔子、國子監和科舉制度連起來說。",
        architect: "到元明清三代最高學府「國子監」，看現場，和隊友說哪一處讓你想到尊師、讀書或挑選人才。",
        citylife: "認識古代如何通過科舉制度挑選人才為國效忠，貢獻國家，和隊友說你的理解。",
        naturalist: "在孔廟感受儒家文化，和隊友說現場哪一處讓你想到尊師或讀書。",
      }, "和隊友說說，現場哪一處讓你想到尊師、讀書或挑選人才。", { group: "N1-D2-PM", label: "選項二" }),

      level(6, "北京故宮博物院", {
        historian: "看宮殿建築，想想這些建築反映了怎樣的歷史文化，和隊友說。",
        architect: "看你欣賞的一處宮殿建築，可用速寫板畫下來；同時留意文物怎樣被保護。",
        citylife: "和隊友分享一處你欣賞的宮殿建築，說說它怎樣讓你想到中華文化的保育與傳承。",
        naturalist: "留意文物怎樣被保護，了解文物保育的重要性，和隊友說你注意到的一處。",
      }, "和隊友分享一處你欣賞的宮殿建築，說說它怎樣讓你想到中華文化的保育與傳承。"),

      level(7, "周口店遺址博物館", {
        historian: "看不同時期的各類化石和文化遺物，想想它們怎樣成為研究人類起源的科學證據。",
        architect: "看文化遺物，並看科技復原的場景，認識北京人的生活情況，和隊友說你看到的一處。",
        citylife: "看科技復原的場景，認識距今 30 至 70 萬年前周口店地區的自然環境和北京人的生活情況。",
        naturalist: "帶頭指出場景裏的自然環境和北京人的生活情況，比較復原場景裏的自然環境和你熟悉的環境。",
      }, "和隊友說說，復原場景裏的自然環境，和你熟悉的環境有什麼不同。", { group: "N1-D3-PM", label: "選項一" }),

      level(8, "中國考古博物館", {
        historian: "看展品，學習中國歷史，並帶頭按先後把看到的內容連成中國統一多民族的發展軌跡。",
        architect: "看展品，和隊友說說哪一件展品讓你想到國家文明源起到民族復興的歷程。",
        citylife: "看展品，學習中國歷史，和隊友說你的理解。",
        naturalist: "試著按先後，把看到的內容和隊友連起來說。",
      }, "和隊友說說，哪一件展品讓你想到國家文明源起到民族復興的歷程。", { group: "N1-D3-PM", label: "選項二" }),

      level(9, "北京自然博物館", {
        historian: "觀察古生物（如恐龍、鳥龍等）的標本收藏，和隊友說你看到的一種。",
        architect: "觀察動物、植物的標本收藏，比較不同種類的動植物。",
        citylife: "想想這些生物和牠們的環境有什麼關係，和隊友說。",
        naturalist: "帶頭比較兩種不同的標本，指出一種標本，說說它和環境的關係。",
      }, "和隊友指出一種標本，說說它和環境的關係。", { group: "N1-D4-AM", label: "選項一" }),

      level(10, "北京植物園", {
        historian: "觀察不同種類的植物，欣賞大自然，和隊友說你注意到的一種。",
        architect: "看看植物生長的環境，了解生物與環境的關係。",
        citylife: "欣賞大自然，和隊友說說怎樣才算尊重大自然，並成為保護環境的負責任公民。",
        naturalist: "帶頭指出一種植物和它生長的環境。",
      }, "和隊友說說，怎樣才算尊重大自然，並成為保護環境的負責任公民。", { group: "N1-D4-AM", label: "選項二" }),
    ],
  },

  G1: {
    roles: [
      role({
        key: "sustainability",
        name: "可持續發展觀察員",
        brief: "從企業運作認識資源安全",
        briefHtml: "從企業運作<br>認識資源安全",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/illust-enterprise.jpg",
        artPosition: "center 42%",
        tone: 1,
      }),
      role({
        key: "wetland",
        name: "濕地生態觀察員",
        brief: "認識濕地功能與生態系統",
        briefHtml: "認識濕地功能<br>與生態系統",
        tools: "觀察卡 × 速寫板",
        art: "/img/routes/g1-haizhu.jpg",
        artPosition: "center 48%",
        tone: 2,
      }),
      role({
        key: "organic",
        name: "有機農耕觀察員",
        brief: "了解有機種植與環境的關係",
        briefHtml: "了解有機種植<br>與環境的關係",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/illust-farm.jpg",
        artPosition: "center 46%",
        tone: 3,
      }),
      role({
        key: "exchange",
        name: "保育與交流記錄員",
        brief: "記錄植物保育或校園交流",
        briefHtml: "記錄植物保育<br>或校園交流",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g1-yunxi.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "可持續發展企業（如垃圾焚燒發電廠或太陽能技術應用企業等）", {
        sustainability: "帶頭看生活垃圾怎樣被處理，也留意生活垃圾分類的知識，說說處理過程怎樣關係到資源安全。",
        wetland: "看生活垃圾分類的安排，和隊友說你注意到的一處。",
        organic: "把看到的處理過程，和可持續發展的概念連起來想，和隊友說。",
        exchange: "看現場的處理過程，和隊友說說，垃圾分類怎樣關係到資源安全。",
      }, "和隊友說說，垃圾分類怎樣關係到資源安全。"),

      level(2, "廣州市海珠濕地公園#", {
        sustainability: "看看濕地的水、植物和周邊環境，想想為什麼要自然保育、珍惜地球資源。",
        wetland: "帶頭指出一種生物和牠所在的環境，認識濕地及其功能。",
        organic: "找出不同種類的生物，了解濕地生態系統的多樣性及其珍貴的資源。",
        exchange: "想想生物與環境怎樣互相依存，和隊友說說為什麼要自然保育。",
      }, "和隊友說說，為什麼要自然保育、珍惜地球資源。", { group: "G1-D1-PM", label: "選項一" }),

      level(3, "其他位於廣州的濕地公園#", {
        sustainability: "看看濕地的水、植物和周邊環境，想想為什麼要自然保育、珍惜地球資源。",
        wetland: "帶頭指出一種生物和牠所在的環境，認識濕地及其功能。",
        organic: "找出不同種類的生物，了解濕地生態系統的多樣性及其珍貴的資源。",
        exchange: "想想生物與環境怎樣互相依存，和隊友說說為什麼要自然保育。",
      }, "和隊友說說，為什麼要自然保育、珍惜地球資源。", { group: "G1-D1-PM", label: "選項二" }),

      level(4, "當地一間小學", {
        sustainability: "和當地小學生交流學習心得，找出一點相同、一點不同。",
        wetland: "聽聽他們的校園生活，也說說自己的校園生活。",
        organic: "參與交流，了解、認識並尊重各地的生活文化。",
        exchange: "帶頭聽、帶頭問，認識當地學生的校園生活。",
      }, "和隊友說說，你找到的一點相同、一點不同。", { group: "G1-D2-AM", label: "選項一" }),

      level(5, "雲溪植物園", {
        sustainability: "想想這種植物遷地保護，對可持續發展及環境保育有什麼影響，和隊友說。",
        wetland: "看園裏的植物和生長環境，和隊友說你注意到的一處。",
        organic: "看這座示範區，和隊友指出一處讓你看到植物保護的地方。",
        exchange: "帶頭說出這座廣州最新建成的植物遷地保護示範區，和環境保育的關係。",
      }, "和隊友指出一處讓你看到植物保護的地方。", { group: "G1-D2-AM", label: "選項二" }),

      level(6, "有機種植農場（如東升有機農場）／農業企業", {
        sustainability: "想想有機耕種的科技應用，對環境有什麼影響，和隊友說。",
        wetland: "看農產品生長的環境，和隊友說你注意到的一處。",
        organic: "帶頭指出生產過程裏的一項科技應用，說說科技用在哪一步。",
        exchange: "看有機農產品的生產過程，和隊友說說科技用在生產過程的哪一步。",
      }, "和隊友說說，科技用在生產過程的哪一步。"),
    ],
  },

  G2: {
    roles: [
      role({
        key: "agtech",
        name: "農業科技觀察員",
        brief: "認識農業科技與大灣區機遇",
        briefHtml: "認識農業科技<br>與大灣區機遇",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/illust-agri-tech.jpg",
        artPosition: "center 45%",
        tone: 1,
      }),
      role({
        key: "turtle",
        name: "物種保育觀察員",
        brief: "了解海龜與保護區的意義",
        briefHtml: "了解海龜與<br>保護區的意義",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g2-turtle.jpg",
        artPosition: "center 48%",
        tone: 2,
      }),
      role({
        key: "water",
        name: "水質保育探究員",
        brief: "探討西湖保育與水質問題",
        briefHtml: "探討西湖保育<br>與水質問題",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g2-westlake.jpg",
        artPosition: "center 50%",
        tone: 3,
      }),
      role({
        key: "steamsci",
        name: "科技探索員",
        brief: "認識科技對能源與環境的影響",
        briefHtml: "認識科技對能源<br>與環境的影響",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g2-science-museum.jpg",
        artPosition: "center 42%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "綠色農產品企業", {
        agtech: "帶頭指出一項農業科技，看看它怎樣用在生產上，再留意粵港澳大灣區發展為惠州企業帶來的機遇。",
        turtle: "看農業科技怎樣用在生產上，和隊友說你注意到的一項。",
        water: "想想這些科技對人民生活帶來什麼影響，和隊友說。",
        steamsci: "和隊友說說一項讓你想到開拓與創新的做法。",
      }, "和隊友說說一項讓你想到開拓與創新的做法。"),

      level(2, "惠東海龜國家級自然保護區#", {
        agtech: "看看保護區的安排，想想保護區的設立對當地經濟及民生有什麼影響。",
        turtle: "帶頭說出海龜和環境的關係，想想為什麼要關注瀕危物種和保育。",
        water: "看海龜和牠所在的環境，和隊友說你看到的一處。",
        steamsci: "和隊友說說你看到的一處保育安排。",
      }, "和隊友說說你看到的一處保育安排。"),

      level(3, "惠州西湖#", {
        agtech: "看看湖水和周邊，和隊友說你注意到的樣子。",
        turtle: "想想開發西湖時所面對的挑戰，和隊友說。",
        water: "帶頭指出一項引清工程的保育工作，再把這裏的水質問題和粵港兩地採取的措施連起來。",
        steamsci: "和隊友說說一項你看到的保育工作。",
      }, "和隊友說說一項保育工作。"),

      level(4, "惠州科技館", {
        agtech: "看科技發展怎樣提升效率，和隊友說你看到的一項。",
        turtle: "看和保護環境有關的展品，和隊友說你的體會。",
        water: "看科技怎樣節約能源或保護環境，試著把看到的知識和技能連起來。",
        steamsci: "帶頭指出一項和節約能源或保護環境有關的展品，和隊友分享一項讓你對 STEAM 範疇有興趣的展品。",
      }, "和隊友分享一項讓你對 STEAM 範疇有興趣的展品。"),
    ],
  },

  G3: {
    roles: [
      role({
        key: "geology",
        name: "地質觀察員",
        brief: "認識古火山地貌與岩石礦物",
        briefHtml: "認識古火山地貌<br>與岩石礦物",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g3-geopark-museum.jpg",
        artPosition: "center 40%",
        tone: 1,
      }),
      role({
        key: "cityhistory",
        name: "古城歷史探究員",
        brief: "從大鵬古城認識國土安全",
        briefHtml: "從大鵬古城<br>認識國土安全",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/g3-dapeng-fortress.jpg",
        artPosition: "center 42%",
        tone: 2,
      }),
      role({
        key: "heritagearch",
        name: "建築與文物觀察員",
        brief: "欣賞古城建築並思考文物保育",
        briefHtml: "欣賞古城建築<br>並思考文物保育",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g3-dapeng-fortress.jpg",
        artPosition: "center 68%",
        tone: 3,
      }),
      role({
        key: "culture",
        name: "傳統文化記錄員",
        brief: "把傳統文化與保育發現記下來",
        briefHtml: "把傳統文化與<br>保育發現記下來",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/role-accent-3.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "大鵬半島國家地質公園博物館#", {
        geology: "看大鵬半島的古火山地貌，以及各地的岩石和礦物晶石；可用放大鏡細看一種岩石或礦物晶石。",
        cityhistory: "想想這些展品怎樣讓你了解地球生物的進化歷程，和隊友說。",
        heritagearch: "看各地的岩石和礦物晶石，和隊友指出一種。",
        culture: "留意自然環境的保育工作，和隊友說你注意到的一處。",
      }, "和隊友指出一種岩石或礦物晶石。"),

      level(2, "大鵬古城及大鵬古城博物館", {
        geology: "看大鵬古城的歷史及建築特色，和隊友說你注意到的一處。",
        cityhistory: "帶頭把古城和鴉片戰爭連起來說，想想保家衛國的信念和國土安全。",
        heritagearch: "看古城的建築特色，欣賞中國古代建築；可用速寫板畫下一段城牆或建築，並想想文物保育對當地經濟及民生的影響。",
        culture: "欣賞中國古代建築特色和傳統文化，和隊友說說哪一處建築讓你想到保家衛國或國土安全。",
      }, "和隊友說說哪一處建築讓你想到保家衛國的信念和國土安全。"),
    ],
  },

  G4: {
    roles: [
      role({
        key: "pottery",
        name: "陶藝體驗員",
        brief: "參與製陶，體會嶺南傳統藝術",
        briefHtml: "參與製陶，體會<br>嶺南傳統藝術",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g4-nanfeng.jpg",
        artPosition: "center 48%",
        tone: 1,
      }),
      role({
        key: "architecture",
        name: "嶺南建築觀察員",
        brief: "認識祖廟的古建築與裝飾",
        briefHtml: "認識祖廟的<br>古建築與裝飾",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g4-zumiao.jpg",
        artPosition: "center 40%",
        tone: 2,
      }),
      role({
        key: "opera",
        name: "粵劇文化探究員",
        brief: "從祖廟戲台認識粵劇",
        briefHtml: "從祖廟戲台<br>認識粵劇",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g4-zumiao.jpg",
        artPosition: "center 62%",
        tone: 3,
      }),
      role({
        key: "lingnan",
        name: "嶺南文化記錄員",
        brief: "把嶺南文化與傳統藝術記下來",
        briefHtml: "把嶺南文化與<br>傳統藝術記下來",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/role-accent-1.jpg",
        artPosition: "center 30%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "南風古灶及製陶廳（參與製作陶藝）", {
        pottery: "到製陶廳參與製作陶藝，了解陶藝創作過程，帶頭說出你注意到的一個步驟。",
        architecture: "在南風古灶，看看和嶺南文化有關的地方，和隊友說你注意到的一處。",
        opera: "了解嶺南文化及相關的歷史，和隊友說你的體會。",
        lingnan: "體會和欣賞嶺南的傳統藝術，和隊友說說你在製作時注意到的一個步驟。",
      }, "和隊友說說你在製作時注意到的一個步驟。"),

      level(2, "佛山祖廟", {
        pottery: "留意木雕、石雕等富地方色彩的藝術裝飾，和隊友指出一處裝飾。",
        architecture: "看佛山祖廟的嶺南古建築風格；可用速寫板畫下一處木雕或石雕。",
        opera: "到戲台，帶頭說說戲台和粵劇的關係，了解粵劇的歷史及文化特色。",
        lingnan: "和隊友指出一處裝飾，說說它怎樣顯出嶺南特色。",
      }, "和隊友指出一處裝飾，說說它怎樣顯出嶺南特色。"),
    ],
  },

  G5: {
    roles: [
      role({
        key: "opera",
        name: "粵劇探究員",
        brief: "了解粵劇歷史、特色與傳承",
        briefHtml: "了解粵劇歷史、<br>特色與傳承",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g5-opera-museum.jpg",
        artPosition: "center 40%",
        tone: 1,
      }),
      role({
        key: "ceramic",
        name: "陶瓷藝術觀察員",
        brief: "認識石灣陶瓷與嶺南藝術",
        briefHtml: "認識石灣陶瓷<br>與嶺南藝術",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g4-nanfeng.jpg",
        artPosition: "center 50%",
        tone: 2,
      }),
      role({
        key: "architecture",
        name: "嶺南建築觀察員",
        brief: "認識祖廟的古建築與裝飾",
        briefHtml: "認識祖廟的<br>古建築與裝飾",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g4-zumiao.jpg",
        artPosition: "center 40%",
        tone: 3,
      }),
      role({
        key: "folk",
        name: "民俗文化記錄員",
        brief: "認識廣東民俗與嶺南文化特色",
        briefHtml: "認識廣東民俗與<br>嶺南文化特色",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g5-gd-museum.jpg",
        artPosition: "center 42%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "粵劇藝術博物館（位於廣州市荔灣區新館）", {
        opera: "看展品，了解粵劇的歷史、文化特色和發展，帶頭說出一項粵劇文化傳承的工作。",
        ceramic: "看展品，想想粵劇文化傳承所面對的挑戰，和隊友說。",
        architecture: "看場地和展品的布置，和隊友說你注意到的一處。",
        folk: "和隊友說說，現場哪一處讓你想到愛護及傳承中華文化。",
      }, "和隊友說說，現場哪一處讓你想到愛護及傳承中華文化。", { group: "G5-D1-AM", label: "選項一" }),

      level(2, "粵劇活動中心（紅線女藝術中心）", {
        opera: "了解粵劇的歷史、文化特色和發展，帶頭說出一項粵劇文化傳承的工作。",
        ceramic: "想想粵劇文化傳承所面對的挑戰，和隊友說。",
        architecture: "看場地布置，和隊友說你注意到的一處。",
        folk: "和隊友說說，現場哪一處讓你想到愛護及傳承中華文化。",
      }, "和隊友說說，現場哪一處讓你想到愛護及傳承中華文化。", { group: "G5-D1-AM", label: "選項二" }),

      level(3, "廣東省博物館（新館）", {
        opera: "留意歷史文化變遷，和隊友說你看到的一件展品。",
        ceramic: "看嶺南文化及其特色，和隊友說你的體會。",
        architecture: "看展品和場地，和隊友說說哪一件展品讓你明白中華文化的優秀傳統。",
        folk: "帶頭指出一件和嶺南民俗有關的展品，看看廣東民俗文化特色。",
      }, "和隊友說說，哪一件展品讓你明白中華文化的優秀傳統。"),

      level(4, "南風古灶、廣東石灣陶瓷博物館及石灣公仔街", {
        opera: "看嶺南的陶瓷藝術及歷史，和隊友說你注意到的一處。",
        ceramic: "帶頭比較一件名家藝術珍品和一件年青藝術家的創作。",
        architecture: "看陶瓷和周圍的地方，和隊友說你的觀察。",
        folk: "和隊友說說，為什麼要維護及傳承中華文化。",
      }, "和隊友說說，為什麼要維護及傳承中華文化。"),

      level(5, "佛山祖廟", {
        opera: "到戲台，帶頭說說戲台和粵劇的關係，了解粵劇的歷史及文化特色。",
        ceramic: "留意木雕、石雕等富地方色彩的藝術裝飾，和隊友指出一處。",
        architecture: "看佛山祖廟的嶺南古建築風格；可用速寫板畫下一處木雕或石雕。",
        folk: "和隊友指出一處裝飾，說說它怎樣顯出嶺南特色。",
      }, "和隊友指出一處裝飾，說說它怎樣顯出嶺南特色。"),
    ],
  },

  G6: {
    roles: [
      role({
        key: "port",
        name: "古港貿易探究員",
        brief: "認識黃埔古港的海外貿易角色",
        briefHtml: "認識黃埔古港的<br>海外貿易角色",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/g6-huangpu-port.jpg",
        artPosition: "center 48%",
        tone: 1,
      }),
      role({
        key: "thirteenhang",
        name: "十三行歷史探究員",
        brief: "認識清代廣州的對外貿易",
        briefHtml: "認識清代廣州的<br>對外貿易",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g6-thirteen-hongs.jpg",
        artPosition: "center 42%",
        tone: 2,
      }),
      role({
        key: "overseas",
        name: "海外交流觀察員",
        brief: "從考古發現認識嶺南與海外往來",
        briefHtml: "從考古發現認識<br>嶺南與海外往來",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g6-nanyue.jpg",
        artPosition: "center 40%",
        tone: 3,
      }),
      role({
        key: "transmission",
        name: "文化東傳記錄員",
        brief: "了解伊斯蘭文化經海絲東傳",
        briefHtml: "了解伊斯蘭文化<br>經海絲東傳",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g6-huaisheng.jpg",
        artPosition: "center 30%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "黃埔古港、黃埔及歷史陳列館", {
        port: "看這裏的發展源起，帶頭說出黃埔古港和黃埔村過去在海外貿易扮演的重要角色。",
        thirteenhang: "認識古代海上絲綢之路經商的情況，和隊友說你的理解。",
        overseas: "看看和海外貿易有關的地方，和隊友指出一處。",
        transmission: "和隊友指出一處和海外貿易有關的地方。",
      }, "和隊友指出一處和海外貿易有關的地方。"),

      level(2, "廣州十三行博物館", {
        port: "認識昔日廣州作為對外貿易港口的重要性，和隊友說你的體會。",
        thirteenhang: "帶頭把清代粵海關和廣州十三行連起來說。",
        overseas: "看展品，和隊友說說現場哪一處讓你想到這個對外貿易港口。",
        transmission: "了解清代粵海關和廣州十三行的歷史，和隊友說你注意到的一處。",
      }, "和隊友說說，現場哪一處讓你想到這個對外貿易港口。"),

      level(3, "南越王博物院", {
        port: "了解嶺南地區與海外的貿易及文化交流，和隊友說。",
        thirteenhang: "認識南越國的文明，和隊友說你看到的一處。",
        overseas: "參訪目前嶺南地區所發現的規模最大的漢代彩繪石室墓，帶頭指出一處和海外貿易或文化交流有關的地方。",
        transmission: "和隊友指出一處讓你想到海外交流的地方。",
      }, "和隊友指出一處讓你想到海外交流的地方。", { group: "G6-D2-AM", label: "選項一" }),

      level(4, "南漢二陵博物館", {
        port: "了解秦漢以來廣州地區持續不斷的海外交往歷史，和隊友說。",
        thirteenhang: "認識五代十國時期南漢國的歷史和文化，和隊友說你看到的一處。",
        overseas: "通過參訪廣州考古的重大發現，帶頭把考古發現和海外交往連起來說。",
        transmission: "和隊友說說，這些發現怎樣連起海外交往。",
      }, "和隊友說說，這些發現怎樣連起海外交往。", { group: "G6-D2-AM", label: "選項二" }),

      level(5, "先賢寺", {
        port: "看這座和海上絲綢之路有關的地方，和隊友說你注意到的一處。",
        thirteenhang: "了解昔日伊斯蘭文化經海上絲綢之路東傳至中國的發展情況。",
        overseas: "和隊友說說，現場哪一處讓你想到文化東傳。",
        transmission: "帶頭說出伊斯蘭文化東傳的一點。",
      }, "和隊友說說，現場哪一處讓你想到文化東傳。", { group: "G6-D2-PM", label: "選項一" }),

      level(6, "懷聖寺", {
        port: "看這座和海上絲綢之路有關的地方，和隊友說你注意到的一處。",
        thirteenhang: "了解昔日伊斯蘭文化經海上絲綢之路東傳至中國的發展情況。",
        overseas: "和隊友說說，現場哪一處讓你想到文化東傳。",
        transmission: "帶頭說出伊斯蘭文化東傳的一點。",
      }, "和隊友說說，現場哪一處讓你想到文化東傳。", { group: "G6-D2-PM", label: "選項二" }),
    ],
  },

  G7: {
    roles: [
      role({
        key: "whampoa",
        name: "黃埔軍校探究員",
        brief: "認識軍校創辦目的與衛國信念",
        briefHtml: "認識軍校創辦目的<br>與衛國信念",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/g7-whampoa.jpg",
        artPosition: "center 42%",
        tone: 1,
      }),
      role({
        key: "revolution",
        name: "辛亥革命探究員",
        brief: "正確認識辛亥革命史實",
        briefHtml: "正確認識<br>辛亥革命史實",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g7-xinhai.jpg",
        artPosition: "center 40%",
        tone: 2,
      }),
      role({
        key: "sunyatsen",
        name: "孫中山事蹟觀察員",
        brief: "認識先生在廣州的革命工作",
        briefHtml: "認識先生在廣州的<br>革命工作",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g7-marshal.jpg",
        artPosition: "center 44%",
        tone: 3,
      }),
      role({
        key: "heritage",
        name: "文化傳承體驗員",
        brief: "記錄非遺體驗或革命史蹟",
        briefHtml: "記錄非遺體驗<br>或革命史蹟",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g7-cultural-center.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "黃埔軍校舊址*", {
        whampoa: "了解孫中山先生在廣州黃埔長洲島創辦軍校的目的，帶頭說出創辦軍校的目的。",
        revolution: "看看軍校的運作，和隊友說你注意到的一處。",
        sunyatsen: "認識軍校學生在抗日戰爭作出的貢獻，和他們保家衛國的信念。",
        heritage: "和隊友說說你看到的一處。",
      }, "和隊友說說你看到的一處。"),

      level(2, "辛亥革命紀念館*", {
        whampoa: "認識孫中山先生的生平事蹟，和隊友說你的體會。",
        revolution: "了解辛亥革命的背景及經過，正確認識史實，帶頭按先後說出來。",
        sunyatsen: "看和孫中山先生有關的內容，和隊友說你注意到的一段。",
        heritage: "和隊友說說，哪一段讓你想到不屈不撓的精神。",
      }, "和隊友說說，哪一段讓你想到不屈不撓的精神。"),

      level(3, "孫中山大元帥府紀念館*", {
        whampoa: "認識孫中山先生在廣州建立的革命政權，和隊友說。",
        revolution: "看看「中華民國陸海軍大元帥大本營」時期的工作情況，和隊友說你看到的一處。",
        sunyatsen: "帶頭指出一處和當時生活或工作有關的地方。",
        heritage: "和隊友比較這裏看到的生活和工作。",
      }, "和隊友比較這裏看到的生活和工作。"),

      level(4, "中山紀念堂*", {
        whampoa: "了解孫中山先生的生平事蹟及相關的歷史事件，和隊友說。",
        revolution: "思考這些事件對國家的影響，和隊友說你的理解。",
        sunyatsen: "帶頭把生平事蹟和對國家的影響連起來說。",
        heritage: "和隊友說說，現場哪一處讓你想到不屈不撓的精神。",
      }, "和隊友說說，現場哪一處讓你想到不屈不撓的精神。"),

      level(5, "黃花崗七十二烈士陵園*", {
        whampoa: "認識孫中山領導的同盟會在黃花崗起義的概況，和隊友說。",
        revolution: "帶頭說出黃花崗起義的概況，並留意相關歷史人物。",
        sunyatsen: "留意相關歷史人物，和隊友說說一位你在現場認識到的歷史人物。",
        heritage: "和隊友說說一位你在現場認識到的歷史人物。",
      }, "和隊友說說一位你在現場認識到的歷史人物。", { group: "G7-D2-PM", label: "選項一" }),

      level(6, "廣州市文化館", {
        whampoa: "了解中國傳統藝術及社會文化，和隊友說你的體會。",
        revolution: "欣賞中國傳統藝術文化，和隊友說你注意到的一處。",
        sunyatsen: "體驗及認識不同的中國非物質文化遺產項目，和隊友說你看到的一項。",
        heritage: "帶頭指出一個非物質文化遺產項目，和隊友說說怎樣保護國家文化與傳承。",
      }, "和隊友說說，怎樣保護國家文化與傳承。", { group: "G7-D2-PM", label: "選項二" }),
    ],
  },

  G8: {
    roles: [
      role({
        key: "memorial",
        name: "紀念堂觀察員",
        brief: "認識中山紀念堂的建築與保育",
        briefHtml: "認識中山紀念堂的<br>建築與保育",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g7-memorial-hall.jpg",
        artPosition: "center 35%",
        tone: 1,
      }),
      role({
        key: "modernhistory",
        name: "近代歷史探究員",
        brief: "從租界或近代史認識國家安全",
        briefHtml: "從租界或近代史<br>認識國家安全",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/g8-modern-history.jpg",
        artPosition: "center 42%",
        tone: 2,
      }),
      role({
        key: "traditionalarch",
        name: "傳統建築觀察員",
        brief: "欣賞嶺南建築如何體現文化",
        briefHtml: "欣賞嶺南建築<br>如何體現文化",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g8-chen-clan.jpg",
        artPosition: "center 40%",
        tone: 3,
      }),
      role({
        key: "conservation",
        name: "文物保育記錄員",
        brief: "觀察古建築、寺廟或民居的保育",
        briefHtml: "觀察古建築、寺廟<br>或民居的保育",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g8-dafo.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "中山紀念堂*", {
        memorial: "看中山紀念堂的歷史背景和建築風格；可用速寫板畫下中山紀念堂的一處建築。",
        modernhistory: "了解孫中山先生的生平事蹟及相關的歷史事件，思考相關人物及事件對國家的影響。",
        traditionalarch: "和隊友指出一處建築風格。",
        conservation: "留意政府為了保存和延續中山紀念堂所進行的保育工作，關注可持續發展。",
      }, "和隊友指出一處建築風格。"),

      level(2, "沙面建築群", {
        memorial: "看沙面建築群，和隊友說你注意到的一處建築。",
        modernhistory: "帶頭把眼前的建築和英法兩國曾在廣州建立租界的歷史連起來說。",
        traditionalarch: "比較眼前不同的建築樣子，和隊友說你的觀察。",
        conservation: "和隊友說說，這裏怎樣讓你反思國家安全和國土完整的重要性。",
      }, "和隊友說說，這裏怎樣讓你反思國家安全和國土完整的重要性。", { group: "G8-D1-PM", label: "選項一" }),

      level(3, "廣州近代史博物館*", {
        memorial: "看中國近代的重要歷史人物、歷史事件和歷史觀點，和隊友說你注意到的一處。",
        modernhistory: "帶頭把一位歷史人物和一件歷史事件連起來說，思考他們對國家的影響。",
        traditionalarch: "看場地和展品，和隊友說你的觀察。",
        conservation: "和隊友說說，哪一件展品讓你明白國家安全的重要性。",
      }, "和隊友說說，哪一件展品讓你明白國家安全的重要性。", { group: "G8-D1-PM", label: "選項二" }),

      level(4, "陳家祠", {
        memorial: "看陳家祠的建築特色，和隊友說你注意到的一處。",
        modernhistory: "想想慎宗追遠、追思感恩的美德，和隊友說你的體會。",
        traditionalarch: "看建築特色如何體現傳統文化；可用速寫板畫下一處建築特色。",
        conservation: "欣賞源遠流長的中華文化，和隊友指出一處體現傳統文化的建築特色。",
      }, "和隊友指出一處體現傳統文化的建築特色。"),

      level(5, "嶺南印象園", {
        memorial: "欣賞傳統的嶺南建築風格，和隊友說你看到的一處。",
        modernhistory: "體會嶺南的傳統文化，和隊友說你的體會。",
        traditionalarch: "帶頭比較兩處嶺南建築。",
        conservation: "和隊友指出一處讓你感到嶺南特色的建築。",
      }, "和隊友指出一處讓你感到嶺南特色的建築。", { group: "G8-D2-AM", label: "選項一" }),

      level(6, "城隍廟", {
        memorial: "看城隍廟的中國傳統廟宇建築，和隊友說你注意到的一處。",
        modernhistory: "想想粵港兩地類似的建築物，怎樣讓你了解粵港兩地密切的關係。",
        traditionalarch: "帶頭指出一處傳統廟宇建築特色。",
        conservation: "和隊友說說，這些類似的建築物怎樣讓你了解粵港兩地密切的關係。",
      }, "和隊友說說，這些類似的建築物怎樣讓你了解粵港兩地密切的關係。", { group: "G8-D2-AM", label: "選項二" }),

      level(7, "廣州博物館", {
        memorial: "觀賞稱為「五嶺以南第一樓」的廣州博物館，欣賞紅牆綠瓦的古建築風格。",
        modernhistory: "看這座古建築，和隊友說你注意到的一處。",
        traditionalarch: "欣賞廣州博物館紅牆綠瓦的古建築風格，和隊友說。",
        conservation: "帶頭說說保育這座古建築可能面對的挑戰。",
      }, "和隊友說說一項挑戰。", { group: "G8-D2-PM", label: "選項一" }),

      level(8, "廣州大佛寺", {
        memorial: "認識廣州大佛寺的寺廟建築特色，和隊友說你看到的一處。",
        modernhistory: "思考可持續發展的重要，和隊友說你的理解。",
        traditionalarch: "看寺廟建築特色，和隊友指出一處。",
        conservation: "留意政府保存大佛寺的保育工作，帶頭指出一處寺廟建築特色，說說你看到的一項保育工作。",
      }, "和隊友說說你看到的一項保育工作。", { group: "G8-D2-PM", label: "選項二" }),

      level(9, "西關大屋", {
        memorial: "看西關一帶富有嶺南特色的傳統民居，和隊友說你注意到的一處。",
        modernhistory: "留意這些民居的建築風格，和隊友說。",
        traditionalarch: "可用速寫板畫下西關大屋的一處建築，並指出一處嶺南特色。",
        conservation: "和隊友指出一處嶺南特色。",
      }, "和隊友指出一處嶺南特色。", { group: "G8-D2-PM", label: "選項三" }),
    ],
  },

  G10: {
    roles: [
      role({
        key: "linzexu",
        name: "虎門銷煙探究員",
        brief: "正確認識鴉片戰爭與禁煙史實",
        briefHtml: "正確認識鴉片戰爭<br>與禁煙史實",
        tools: "任務線索卡 × 筆記本",
        art: "/img/routes/g10-linzexu.jpg",
        artPosition: "center 30%",
        tone: 1,
      }),
      role({
        key: "defense",
        name: "衛國歷史觀察員",
        brief: "認識奮戰犧牲與保家衛國",
        briefHtml: "認識奮戰犧牲<br>與保家衛國",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g10-weiyuan.jpg",
        artPosition: "center 45%",
        tone: 2,
      }),
      role({
        key: "sunyatsen",
        name: "孫中山故居探究員",
        brief: "認識先生的生平、影響和貢獻",
        briefHtml: "認識先生的生平、<br>影響和貢獻",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g10-cuiheng.jpg",
        artPosition: "center 42%",
        tone: 3,
      }),
      role({
        key: "optionrecord",
        name: "選點學習記錄員",
        brief: "記錄學校所選場地的學習所得",
        briefHtml: "記錄學校所選場地<br>的學習所得",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g10-zhanyuan.jpg",
        artPosition: "center 40%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "威遠炮台*", {
        linzexu: "站在威遠炮台，看看炮台和周圍的形勢，和隊友說你注意到的樣子。",
        defense: "帶頭說出炮台和保家衛國的關係，想想前人英勇奮戰、為國犧牲的情操。",
        sunyatsen: "看看周圍的形勢，和隊友說說這裏怎樣讓你了解愛國為民的精神。",
        optionrecord: "和隊友說說，這裏怎樣讓你了解愛國為民的精神和保家衛國的重要性。",
      }, "和隊友說說，這裏怎樣讓你了解愛國為民的精神和保家衛國的重要性。"),

      level(2, "虎門林則徐紀念館*及銷煙池", {
        linzexu: "在紀念館了解林則徐的事蹟，再到銷煙池，帶頭把林則徐、銷煙池和鴉片戰爭連起來說，並了解毒品的禍害。",
        defense: "想想中國反抗外國侵略的重要歷史事件，和隊友說你的體會。",
        sunyatsen: "了解虎門銷煙與鴉片戰爭的歷史，和隊友說你注意到的一處。",
        optionrecord: "和隊友說說，為什麼要維護國家安全和國土安全。",
      }, "和隊友說說，為什麼要維護國家安全和國土安全。"),

      level(3, "海戰博物館", {
        linzexu: "認識前人英勇奮戰、為國犧牲的情操，和隊友說你的體會。",
        defense: "帶頭指出一處和海戰有關的展品，了解愛國為民的精神。",
        sunyatsen: "看展品，和隊友說你注意到的一處。",
        optionrecord: "和隊友說說，現場哪一處讓你明白保家衛國和維護國土安全的重要性。",
      }, "和隊友說說，現場哪一處讓你明白保家衛國和維護國土安全的重要性。", { group: "G10-D2-AM", label: "選項一" }),

      level(4, "當地一間小學／中學", {
        linzexu: "和當地學生交流，一同參與學習活動，找出一點相同、一點不同。",
        defense: "聽聽他們的學習及生活方式，也說說自己的。",
        sunyatsen: "參與交流，了解、認識並尊重各地的生活文化。",
        optionrecord: "帶頭聽、帶頭問，認識當地學生的學習及生活方式。",
      }, "和隊友說說，你找到的一點相同、一點不同。", { group: "G10-D2-AM", label: "選項二" }),

      level(5, "詹園", {
        linzexu: "了解中國傳統藝術及社會文化，和隊友說你的體會。",
        defense: "欣賞中國傳統藝術文化，和隊友說你注意到的一處。",
        sunyatsen: "體驗及認識不同的中國非物質文化遺產項目，和隊友說你看到的一項。",
        optionrecord: "帶頭指出一個非物質文化遺產項目，和隊友說說怎樣保護國家文化與傳承。",
      }, "和隊友說說，怎樣保護國家文化與傳承。", { group: "G10-D2-AM", label: "選項三" }),

      level(6, "中山故居紀念館（翠亨村）*", {
        linzexu: "留意相關的歷史事件，和隊友說你注意到的一處。",
        defense: "思考相關人物及事件對國家的影響，和隊友說。",
        sunyatsen: "了解孫中山先生的生平事蹟，帶頭把生平事蹟和對國家的影響連起來說。",
        optionrecord: "和隊友說說你看到的一處。",
      }, "和隊友說說你看到的一處。"),
    ],
  },

  G11: {
    roles: [
      role({
        key: "appreciation",
        name: "藝術欣賞員",
        brief: "欣賞原創作品，培養欣賞能力",
        briefHtml: "欣賞原創作品，<br>培養欣賞能力",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g11-dafen-museum.jpg",
        artPosition: "center 40%",
        tone: 1,
      }),
      role({
        key: "industry",
        name: "文化產業觀察員",
        brief: "認識大芬油畫村的運作與發展",
        briefHtml: "認識大芬油畫村的<br>運作與發展",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g11-dafen-village.jpg",
        artPosition: "center 48%",
        tone: 2,
      }),
      role({
        key: "artchoice",
        name: "選點藝術探究員",
        brief: "按所選場館認識當代藝術或中國繪畫",
        briefHtml: "按所選場館認識<br>當代藝術或中國繪畫",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g11-guan.jpg",
        artPosition: "center 40%",
        tone: 3,
      }),
      role({
        key: "atmosphere",
        name: "文化氛圍記錄員",
        brief: "感受深圳文化氛圍與國家藝術成就",
        briefHtml: "感受深圳文化氛圍<br>與國家藝術成就",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g11-mocape.jpg",
        artPosition: "center 42%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "大芬美術館", {
        appreciation: "欣賞館藏的原創作品，例如留意以客家文化為題的油畫，帶頭說出一件原創作品給你的感受。",
        industry: "看館藏作品，和隊友說你注意到的一件。",
        artchoice: "比較兩件作品，和隊友說它們給你的不同感受。",
        atmosphere: "和隊友說說，一件作品讓你看到什麼。",
      }, "和隊友說說，一件作品讓你看到什麼。"),

      level(2, "大芬油畫村", {
        appreciation: "看村裏的作品和氣氛，感受這裏的文化氛圍。",
        industry: "認識及觀察文化產業基地的運作，帶頭說出一處運作，並了解大芬油畫村的背景及發展。",
        artchoice: "想想它與香港及珠三角經濟與藝術貿易的關係，和隊友說。",
        atmosphere: "和隊友說說基地怎樣運作。",
      }, "和隊友說說基地怎樣運作。"),

      level(3, "深圳當代藝術館與城市規劃館*", {
        appreciation: "看中國當代藝術，和隊友說一件作品給你的感受。",
        industry: "看城市規劃的發展和前瞻，和隊友說你注意到的一處。",
        artchoice: "帶頭比較當代藝術和城市規劃。",
        atmosphere: "和隊友比較，藝術和城市規劃各自讓你看到什麼。",
      }, "和隊友比較，藝術和城市規劃各自讓你看到什麼。", { group: "G11-D1-PM", label: "選項一" }),

      level(4, "關山月美術館", {
        appreciation: "欣賞嶺南畫派大師關山月的作品及中國繪畫，帶頭說出一件關山月作品給你的感受。",
        industry: "認識中國藝術，和隊友說你注意到的一處。",
        artchoice: "看中國繪畫，和隊友說一件作品讓你看到什麼。",
        atmosphere: "和隊友說說，一件作品讓你看到什麼。",
      }, "和隊友說說，一件作品讓你看到什麼。", { group: "G11-D1-PM", label: "選項二" }),
    ],
  },

  G13: {
    roles: [
      role({
        key: "overseas",
        name: "華僑史探究員",
        brief: "認識潮州華僑與僑宅文化",
        briefHtml: "認識潮州華僑<br>與僑宅文化",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g13-danfu.jpg",
        artPosition: "center 40%",
        tone: 1,
      }),
      role({
        key: "craft",
        name: "傳統工藝體驗員",
        brief: "參與製陶，認識潮州傳統工藝",
        briefHtml: "參與製陶，認識<br>潮州傳統工藝",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g13-baishi.jpg",
        artPosition: "center 45%",
        tone: 2,
      }),
      role({
        key: "heritage",
        name: "文物建築觀察員",
        brief: "認識古橋、牌坊街與保育工作",
        briefHtml: "認識古橋、牌坊街<br>與保育工作",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/g13-guangji.jpg",
        artPosition: "center 48%",
        tone: 3,
      }),
      role({
        key: "humanities",
        name: "人文精神記錄員",
        brief: "記錄潮州人文精神或校園交流",
        briefHtml: "記錄潮州人文精神<br>或校園交流",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g13-hanyu.jpg",
        artPosition: "center 35%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "澹浮院", {
        overseas: "了解潮州華僑的歷史，想想華僑對當地的影響，帶頭說出華僑對當地的一點影響。",
        craft: "看現場和嶺南、潮州文化有關的地方，和隊友說你注意到的一處。",
        heritage: "看建築和布置，和隊友說你的觀察。",
        humanities: "和隊友說說，現場哪一處讓你想到華僑。",
      }, "和隊友說說，現場哪一處讓你想到華僑。"),

      level(2, "陳慈黌故居", {
        overseas: "考察「嶺南第一僑宅」陳慈黌故居，認識陳慈黌的事蹟。",
        craft: "探究古老的潮州風俗文化，和隊友說你的體會。",
        heritage: "看中西揉合的建築藝術；可用速寫板畫下一處中西揉合的建築。",
        humanities: "和隊友指出一處中西揉合的地方。",
      }, "和隊友指出一處中西揉合的地方。"),

      level(3, "韓文公祠", {
        overseas: "了解韓文公祠的歷史事蹟，和隊友說你注意到的一處。",
        craft: "想想它對潮州文化的貢獻，和隊友說。",
        heritage: "看祠廟建築，和隊友說你看到的一處。",
        humanities: "認識韓愈無私愛國和用心治民的精神，帶頭說出韓愈和潮州文化的關係。",
      }, "和隊友說說你看到的一處。", { group: "G13-D2-AM", label: "選項一" }),

      level(4, "大吳泥塑博物館", {
        overseas: "認識大吳泥塑在潮汕民間工藝上的獨特風格，和隊友說。",
        craft: "看大吳泥塑，帶頭指出泥塑的一處獨特風格。",
        heritage: "看展品和場地，和隊友說你注意到的一處。",
        humanities: "和隊友指出一處讓你覺得獨特的地方。",
      }, "和隊友指出一處讓你覺得獨特的地方。", { group: "G13-D2-AM", label: "選項二" }),

      level(5, "百師園創意館及陶瓷工作坊", {
        overseas: "認識潮州的骨雕、玉雕、陶塑、潮繡等傳統工藝，想想這些工藝的文化背景。",
        craft: "參與製作陶瓷，帶頭說出製作陶瓷的一個步驟。",
        heritage: "看傳統工藝的成品，和隊友說你注意到的一處。",
        humanities: "和隊友說說你在製作時注意到的一個步驟。",
      }, "和隊友說說你在製作時注意到的一個步驟。"),

      level(6, "廣濟橋", {
        overseas: "參訪中國四大古橋之一的廣濟橋，和隊友說你的體會。",
        craft: "看看橋的樣子，和隊友說你注意到的一處。",
        heritage: "可用速寫板畫下一段橋，並探究潮州政府對文物保育的政策。",
        humanities: "想想保育所面對的挑戰，和隊友說說一項挑戰。",
      }, "和隊友說說一項挑戰。"),

      level(7, "牌坊街及古城", {
        overseas: "了解當地政府如何通過保育工作，保存當地的文化，和隊友說。",
        craft: "走在牌坊街及古城，和隊友說你注意到的一處。",
        heritage: "認識古代潮州的城鎮建築及規劃，帶頭指出一處古代城鎮建築。",
        humanities: "和隊友指出一處城鎮建築或規劃。",
      }, "和隊友指出一處城鎮建築或規劃。"),

      level(8, "當地一間小學／中學", {
        overseas: "和當地學生交流學習心得，找出一點相同、一點不同。",
        craft: "聽聽他們的校園生活，也說說自己的校園生活。",
        heritage: "參與交流，了解、認識並尊重各地的生活文化。",
        humanities: "帶頭聽、帶頭問，認識當地學生的校園生活。",
      }, "和隊友說說，你找到的一點相同、一點不同。"),
    ],
  },

  G14: {
    roles: [
      role({
        key: "landform",
        name: "地質地貌觀察員",
        brief: "認識丹霞山的地質構造與規劃",
        briefHtml: "認識丹霞山的<br>地質構造與規劃",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g14-yangyuan.jpg",
        artPosition: "center 40%",
        tone: 1,
      }),
      role({
        key: "forest",
        name: "森林生態觀察員",
        brief: "了解原始森林保育與開發影響",
        briefHtml: "了解原始森林保育<br>與開發影響",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/illust-forest.jpg",
        artPosition: "center 45%",
        tone: 2,
      }),
      role({
        key: "science",
        name: "保育與農業科技探究員",
        brief: "認識智慧農業或生態保育科技",
        briefHtml: "認識智慧農業或<br>生態保育科技",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/g14-wumazhai.jpg",
        artPosition: "center 48%",
        tone: 3,
      }),
      role({
        key: "culture",
        name: "人文與交流記錄員",
        brief: "觀察地貌與人文的互動，記錄交流",
        briefHtml: "觀察地貌與人文的<br>互動，記錄交流",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/g14-jinshi.jpg",
        artPosition: "center 42%",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "陽元山及天生橋#（全程需步行約2小時）", {
        landform: "看韶關丹霞山的地質構造，留意特殊的地貌景觀，如石柱、石橋等，帶頭指出一處石柱或石橋。",
        forest: "看看周圍的自然環境，和隊友說你注意到的樣子。",
        science: "留意石柱、石橋等特殊地貌，和隊友說它怎樣顯出這裏的地質地貌。",
        culture: "和隊友指出一處石柱或石橋，說說它怎樣顯出這裏的地質地貌。",
      }, "和隊友指出一處石柱或石橋，說說它怎樣顯出這裏的地質地貌。", { group: "G14-D1-PM", label: "選項一" }),

      level(2, "韶關市五馬寨農業科技推廣中心", {
        landform: "看先進的農用設施和無土栽培，和隊友說你注意到的一處。",
        forest: "想想智慧農業對環境可能有什麼好處，和隊友說。",
        science: "了解智慧農業帶來的好處，體驗智慧農耕、採摘蔬菜，帶頭比較傳統農耕和智慧農業。",
        culture: "享用及欣賞智慧農業的產品。若有烹飪和食品製作，體會傳統文化的傳承。和隊友說說傳統農耕和智慧農業有什麼不同。",
      }, "和隊友說說傳統農耕和智慧農業有什麼不同。", { group: "G14-D1-PM", label: "選項二" }),

      level(3, "臥龍崗原始森林景區#（全程需步行約2.5小時）", {
        landform: "觀察兩旁的地貌，和隊友說你看到的一處。",
        forest: "了解這裏的生態環境及保育工作，探討保育成效，帶頭指出兩旁的一處地貌或設施。",
        science: "遊覽翔龍湖，了解韶關丹霞山的開發及保育對當地經濟、民生及環境的影響。",
        culture: "和隊友說說一處你觀察到的地貌或設施。",
      }, "和隊友說說一處你觀察到的地貌或設施。"),

      level(4, "地質博物館", {
        landform: "了解韶關丹霞山作為世界地質公園及世界自然遺產的發展，帶頭說出丹霞山作為世界地質公園的一點。",
        forest: "看看整體規劃，和隊友說你注意到的一處。",
        science: "看和地質公園發展有關的內容，和隊友說。",
        culture: "和隊友說說，現場哪一處讓你明白這項規劃。",
      }, "和隊友說說，現場哪一處讓你明白這項規劃。"),

      level(5, "當地一間中學", {
        landform: "和當地中學生交流學習心得，找出一點相同、一點不同。",
        forest: "聽聽他們的校園生活，也說說自己的校園生活。",
        science: "參與交流，了解、認識並尊重各地的生活文化。",
        culture: "帶頭聽、帶頭問，認識當地學生的校園生活。",
      }, "和隊友說說，你找到的一點相同、一點不同。", { group: "G14-D2-PM", label: "選項一" }),

      level(6, "生態保育機構／企業（如南嶺生態系統與生物多樣性研究院（韶關）、粵北生態環境研究院或生態循環工廠等）", {
        landform: "看現場的環境安排，和隊友說你注意到的一處。",
        forest: "想想這些科技應用對環境的影響，和隊友說。",
        science: "看生態保育機構／企業用了哪些科技，帶頭指出一項科技應用。",
        culture: "和隊友說說一項你看到的科技應用。",
      }, "和隊友說說一項你看到的科技應用。", { group: "G14-D2-PM", label: "選項二" }),

      level(7, "錦石岩（全程需步行約2小時）", {
        landform: "徒步登錦石岩，觀賞丹霞山的自然地貌及人文景觀，帶頭指出一處自然地貌，再說出旁邊的人文景觀。",
        forest: "觀賞自然地貌，和隊友說你注意到的樣子。",
        science: "了解自然地貌及人文景觀在空間內的互動，和隊友說。",
        culture: "和隊友說說，自然地貌和人文景觀怎樣出現在同一處。",
      }, "和隊友說說，自然地貌和人文景觀怎樣出現在同一處。"),
    ],
  },
  SZE: {
    roles: [
      role({
        key: "econhistory",
        name: "經濟融合探究員",
        brief: "從三趟快車讀懂深港經濟融合",
        briefHtml: "從三趟快車讀懂<br>深港經濟融合",
        tools: "任務線索卡 × 觀察卡",
        art: "/img/routes/sze-train-museum.jpg",
        artPosition: "center",
        tone: 1,
      }),
      role({
        key: "heritagearch",
        name: "建築與文物觀察員",
        brief: "欣賞廣府建築並了解文物保育",
        briefHtml: "欣賞廣府建築<br>並了解文物保育",
        tools: "速寫板 × 觀察卡",
        art: "/img/routes/sze-nantou-city.jpg",
        artPosition: "center",
        tone: 2,
      }),
      role({
        key: "livelihood",
        name: "經濟與民生觀察員",
        brief: "觀察當地經濟及民生活動",
        briefHtml: "觀察當地<br>經濟及民生活動",
        tools: "觀察卡 × 筆記本",
        art: "/img/routes/sze-nantou-city.jpg",
        artPosition: "center",
        tone: 3,
      }),
      role({
        key: "reading",
        name: "閱讀文化探索員",
        brief: "在大型書店感受閱讀文化",
        briefHtml: "在大型書店<br>感受閱讀文化",
        tools: "筆記本 × 觀察卡",
        art: "/img/routes/sze-bookstore.jpg",
        artPosition: "center",
        tone: 4,
      }),
    ],
    levels: [
      level(1, "三趟快車博物館", {
        econhistory: "在三趟快車博物館，了解香港與內地經濟融合的歷史發展，和隊友說出你看到的一項線索。",
        heritagearch: "看看館內怎樣展示三趟快車的歷史，留意展品和展示方式。",
        livelihood: "認識三趟快車於60年代至2010年運送鮮活商品到港的歷史，想想這些鮮活商品和市民生活的關係。",
        reading: "找出館內一段關於三趟快車的文字或圖片說明，和隊友說說它講了甚麼。",
      }, "和隊友說說，內地對香港糧食供應有甚麼重要性。"),

      level(2, "南頭古城*", {
        econhistory: "留意古城內的經濟及民生活動，和隊友指出一種。",
        heritagearch: "認識嶺南傳統文化與廣府建築風格；可用速寫板畫下一段廣府建築。",
        livelihood: "了解當地經濟及民生活動，和隊友說說你看到人們在古城裏做甚麼。",
        reading: "找找古城內的介紹牌或文字，看看它怎樣介紹南頭古城的歷史面貌。",
      }, "和隊友說說，這裏怎樣體現國家活化歷史建築，以及保育及傳承文化遺產的工作。"),

      level(3, "大型書店", {
        econhistory: "認識深圳文化地標，探索多元化產業在當地的發展情況及對經濟的重要性。",
        heritagearch: "留意書店的空間和設計，和隊友說說這裏怎樣營造閱讀的環境和氛圍。",
        livelihood: "看看書店裏有哪些不同類型的書籍和活動，想想它們和當地文化氣息的關係。",
        reading: "按小組的學習主題，自由探索及閱讀相關書籍，再和隊友討論；想想文化安全。",
      }, "和隊友分享你按學習主題找到的一本書或一個發現。"),
    ],
  },
};

function getGame(code) {
  return GAME_BY_CODE[String(code || "").trim().toUpperCase()] || null;
}

function groupGameLevels(levels) {
  const groups = [];
  const seen = new Map();
  for (const item of levels || []) {
    const key = item.alternativeGroup || "";
    if (key) {
      if (!seen.has(key)) {
        const group = { type: "alternatives", key, items: [] };
        seen.set(key, group);
        groups.push(group);
      }
      seen.get(key).items.push(item);
    } else {
      groups.push({ type: "single", items: [item] });
    }
  }
  return groups;
}

module.exports = {
  GAME_BY_CODE,
  getGame,
  groupGameLevels,
};
