const fs = require("node:fs");
const { openDatabase, DB_PATH } = require("./db");
const { hashPassword } = require("./auth");
const { EXCHANGE_ROUTES, SHENZHEN_ROUTES } = require("./routes-data");
const { ROUTE_LEARNING_TASKS } = require("./route-tasks-data");
const { ROUTE_ROLE_CARDS } = require("./route-roles-data");
const { techElementForTask, techElementForRole } = require("./route-tech-data");
const { mediaForTask } = require("./route-media-data");

const DEMO_PASSWORD = "xuexi2026";

const MODULE = {
  slug: "heritage-demo",
  title: "古建築／文化考察",
  subtitle: "示範模組。日後可按目的地更換關鍵字、量度對象與討論題；角色分工與論壇流程可沿用。",
  intro:
    "本模組供遊學團導遊及帶隊老師導領學生完成任務式學習。學生在現場按角色收集證據，晚上以成果分享會匯報，而不是只跟隨導遊聽講，或各自填寫工作紙。全程使用角色卡與實體工具，網站只作簡報、引導、記錄與晚間匯報，並不取代現場實體任務，亦無需另外下載手機 App。",
  concept_text:
    "改變傳統「導遊講、學生聽」的被動模式，將學習目標轉化為實體遊戲任務。學生須在現場動手觀察、量度、抄錄與速寫，把實體素材帶回晚間研學論壇。",
  day_flow: [
    {
      title: "出發前簡報（15至20分鐘，在集合點或車上進行）",
      detail:
        "用一兩句說明今天不是「聽導遊講完就算」，而是每人有任務。四人一組、一人一角，派發角色卡及工具，並示範捲尺量度與碑文抄錄各一次。交代集合時間、禁區、禮儀與安全項目。",
    },
    {
      title: "現場任務（建議連續考察不少於45至60分鐘）",
      detail:
        "到達後導遊的背景說明不超過8分鐘，只講建造年代、原用途與今日功能的大綱，隨即讓各組按角色分頭考察。導遊巡視時提示，避免變回單向講解。中段用3分鐘召集，檢查每組是否已開始收集指定素材。離開前5分鐘核對各角色是否帶齊晚間所需成果。",
    },
    {
      title: "晚間研學論壇（建議60分鐘，以四組為基準）",
      detail:
        "各組用白天收集的實體素材作五分鐘匯報，由導遊引導討論並給予回饋。詳細時間表與匯報結構見研學論壇。",
    },
  ],
  field_rules: [
    "任務本身不依賴手機 App。如學生自行拍照作事後核對，可以，但晚間匯報必須使用當日手寫、手繪或量度得來的實體素材。",
    "不攀爬、不觸摸易損表面、不移動供品或文物。",
    "量度、抄錄或提問前，先確認該處可以停留，且不會阻礙其他參觀者或信眾。",
    "訪談須簡短有禮，先說明自己正在做考察記錄，對方有權拒絕。",
    "離開現場前，組長與導遊一併核對四類成果是否齊全。",
  ],
  packing: [
    "捲尺一把、色卡一套、放大鏡一至兩個。",
    "速寫板四塊，或兩塊加足夠夾紙；鉛筆、擦膠及空白紀錄紙。",
    "四張角色卡，以及一個透明袋或文件夾。",
    "導遊備份：額外角色卡、捲尺、放大鏡，以及一份論壇流程與提問提綱。",
  ],
};

const ROLES = [
  {
    key: "detective",
    name: "歷史偵探",
    mission:
      "從碑文、牌匾、紀年與口述線索，還原這座建築或這個地方的歷史脈絡，回答「何時興建、為誰而建、經歷過甚麼轉變」。",
    focus:
      "碑文與牌匾上的關鍵字、紀年款識、重修記錄、捐建或題名人名，以及這些文字與現場解說是否相符。",
    collect:
      "至少三個碑文或牌匾關鍵字，須原文抄錄並註明位置；一項紀年、重修年份或年號；一條與現場解說相符或相異的觀察。",
    deliverable: "一條簡明時間線（興建、重修或改用），以及一個供全團討論的歷史問題。",
    tools: "放大鏡，用來細讀碑文、款識與漫漶字跡；速寫板，用來原文抄錄，避免只靠記憶改寫。",
    tip: "不要觸摸易損的碑面或鎏金文字。字跡不清時用放大鏡多角度觀察，再把所見與未能確定的字一併記下。若場所正在舉行祭祀或儀式，改在儀式結束後，或於允許接近的碑刻處工作。",
  },
  {
    key: "surveyor",
    name: "建築測量師",
    mission: "用可量度的數據記錄建築物的形態、物料與尺度，讓全組能用數字而非印象描述現場。",
    focus: "磚塊或石材尺寸、階高或柱距、門框或窗洞比例、牆身或構件色澤，以及明顯的後期改動。",
    collect:
      "至少三組磚塊或構件的長、寬、厚，註明單位與量度位置，建議量三處取平均值；一項色卡對照記錄，包括位置、最接近色號或色名、當日光線；一張立面或構件速寫，並註明大約比例。",
    deliverable: "一張簡單測量表，並解釋這些尺寸如何反映建造技術、物料選擇或時代風格。",
    tools:
      "捲尺，用來量度磚塊、石階、柱距或門框；色卡，用來對照牆身、屋脊或樑枋色澤；速寫板，用來繪製構件並記下讀數。",
    tip: "量度前先觀察是否准許觸及該構件。不可攀爬、撬動或拆除任何物料。量度磚塊時避開已風化鬆脫的邊緣，並記錄磚縫是否整齊。若該處為木構或油漆表面，改量石階、地磚或門框等較適宜的部位，並在記錄上註明改量原因。",
  },
  {
    key: "food",
    name: "美食記者",
    mission:
      "記錄與考察地點相關的飲食文化，包括祭祀供品、節慶食物、附近傳統食肆或街頭小食，以及食物如何反映地方生活與信仰。",
    focus:
      "供品種類與擺放方式、菜單或價目中的地方特色、製作方法或食材來源的口述說明，以及食物與節日、祭祀或宗族活動的關係。",
    collect:
      "至少兩款與當地相關的食物或供品記錄，包括名稱、外形、材料或用途；一段向檔主、工作人員或當地人詢問得來的說明，須先禮貌徵求同意，並記下對方身份類別，例如檔主或義工，無需追問私人姓名；一項食物與建築、節日或儀式相關的觀察。",
    deliverable:
      "一則約一百五十字的短報道，說明「這個地方的人吃甚麼、為甚麼這樣吃」，並附一項現場觀察作為證據。",
    tools:
      "速寫板，用來速寫食物或供品外形，並記錄訪談要點；色卡，用來記錄食物、包裝或供桌佈置的色澤，便於晚間對照。",
    tip: "本示範模組以古建築或文化考察為主。若行程已包含市集、茶樓或節慶飲食，優先在該處完成任務。若考察點沒有食肆，改記錄殿內或院內供品、廟祝或管理人說明的祭祀食品，或在導遊安排下於附近傳統食檔作短暫停駐。不要在未經允許時拍攝他人，亦不要阻礙祭拜或店務。",
  },
  {
    key: "recorder",
    name: "文化記錄員",
    mission:
      "觀察人們如何使用這座建築或這個地方，包括儀式、日常活動、參觀動線、禁忌與禮儀，把空間寫成正在使用中的文化。",
    focus: "進場或進香動線、告示與規則、在場者的行為、裝飾與象徵含義，以及可接近與應迴避的界限。",
    collect:
      "一張場地使用觀察表，記錄誰在哪個位置做甚麼；至少兩項禮儀、規則或禁忌；一段關於符號、對聯、裝飾或擺設含義的記錄。",
    deliverable:
      "一幅簡單的「此地如何被使用」說明，可用動線草圖加文字，並提出一項值得全團討論的文化現象。",
    tools: "速寫板，用來繪製動線並記錄觀察；放大鏡，用來細看紋飾、對聯或裝飾細節。",
    tip: "先觀察，後靠近。遇到正在進行的儀式，應在一旁記錄，不要插入行列或高聲討論。尊重「不准進入」「請勿拍照」等告示。記錄他人行為時只寫活動類別，不寫可辨認的個人資料。",
  },
];

const TOOLS = [
  {
    name: "捲尺",
    users: "建築測量師",
    usage:
      "量度磚塊、石階、柱距或門框，以厘米記錄，並註明量度位置。同一構件建議量三處，再計算平均值。",
  },
  {
    name: "色卡",
    users: "建築測量師、美食記者",
    usage:
      "對照牆身、屋脊、樑枋，或食物、包裝、供桌的色澤，記下最接近的色號或色名，並註明當日光線（向陽或陰位）。避免只寫「紅色」或「灰色」。",
  },
  {
    name: "放大鏡",
    users: "歷史偵探、文化記錄員",
    usage:
      "細讀碑文、款識、漫漶字跡，以及紋飾、對聯或裝飾細節。確認後把原文或紋樣特徵抄在速寫板。",
  },
  {
    name: "速寫板",
    users: "四個角色皆用",
    usage:
      "建築測量師繪構件並記讀數；歷史偵探原文抄錄碑文；美食記者速寫外形並記訪談；文化記錄員繪動線並寫觀察。須配鉛筆、擦膠及足夠白紙。",
  },
];

const TASKS = [
  {
    role_key: "surveyor",
    title: "量度磚塊尺寸（建築測量師）",
    detail:
      "在考察古建築時，建築測量師用捲尺量度外牆青磚、石塊或同等構件。選三塊完整、位置明確的磚或石，例如前檐牆距地約一米處，避開風化缺角；分別量長、寬、厚，以厘米記錄，計算平均值，並觀察磚縫寬度是否整齊、物料是否與鄰近後期修補部分不同。把讀數、量度位置與簡圖寫在速寫板上，供晚間展示。",
  },
  {
    role_key: "detective",
    title: "在碑文中尋找關鍵字（歷史偵探）",
    detail:
      "在考察古建築時，歷史偵探在碑文、牌匾或樑上款識中尋找特定關鍵字，例如年號或紀年（如光緒、民國、重建、重修）、地名、職銜、捐建或題名人名。用放大鏡確認漫漶或細小的字，再把原文抄在速寫板，註明碑刻所在位置，不要憑記憶改寫。若找到重修記錄，須一併抄下年份與重修原因（若碑文有載）。晚間用這些關鍵字排出時間線，並指出與導覽說明相符或相異之處。",
  },
  {
    role_key: "surveyor",
    title: "色澤與構件速寫（建築測量師，可與文化記錄員對照）",
    detail:
      "在正門、屋脊或樑枋、內院牆身各選一處，用色卡對照並記錄最接近的色名或色號，註明光線條件。同時在速寫板畫一項有特色的構件，例如斗拱、門簪、屋脊裝飾或窗花，標示大約比例。晚間解釋色澤或構件是否顯示原建、重修或後來加建的痕跡。",
  },
  {
    role_key: "food",
    title: "供品或地方食物記錄（美食記者）",
    detail:
      "記錄至少兩款與當地相關的供品或食物：寫下名稱、外形、可見材料或用途，並用色卡記下主色。在徵得同意後，向檔主、廟祝、管理人或當地人詢問一項製作、擺放或節慶相關的說明，寫在速寫板。再觀察這項食物或供品與建築用途（例如祭祀、宗族聚會、節慶）有何關係。晚間以此寫成約一百五十字短報道。",
  },
  {
    role_key: "recorder",
    title: "場地如何被使用（文化記錄員）",
    detail:
      "用十五分鐘靜觀進出路徑：人們從哪裏進入、在哪裏停留、何處不可進入。在速寫板畫簡單動線，並寫下至少兩項禮儀或規則，來自告示、現場觀察或工作人員提醒。再用放大鏡細看一項裝飾、對聯或象徵物，記錄其位置與你理解的含義；若不確定，寫下問題而非臆測。晚間提出一個文化現象供討論，例如「這裏最重要的活動是參觀、祭祀，還是社區聚會」。",
  },
];

const FORUM_SCHEDULE = [
  { time_range: "19:00–19:05", duration: "5分鐘", content: "開場：說明規則、計時方法、匯報次序，以及回饋會怎樣進行。" },
  { time_range: "19:05–19:25", duration: "20分鐘", content: "四組輪流匯報，每組剛好五分鐘，時間一到即停，餘下內容可在討論時補充。" },
  { time_range: "19:25–19:45", duration: "20分鐘", content: "導遊主持交叉提問與全體討論，連結各組證據。" },
  { time_range: "19:45–19:55", duration: "10分鐘", content: "按回饋建議給予具體意見，並歸納當日學習重點。" },
  { time_range: "19:55–20:00", duration: "5分鐘", content: "總結。若行程尚有翌日考察，可預告明日任務重點；若為單日行程，則收拾工具並結束。" },
];

const FORUM_STRUCTURE = [
  { title: "開場（約30秒）", detail: "報告考察地點，以及本組今天最想回答的一個問題。" },
  {
    title: "出示證據（約3分鐘）",
    detail:
      "四個角色各用約40至45秒交出指定成果，展示測量表、碑文抄錄、速寫或短報道，而不是輪流朗讀工作紙。建議發言次序為：建築測量師、歷史偵探、文化記錄員、美食記者，先給實物證據，再解釋意義。",
  },
  { title: "結論（約1分鐘）", detail: "用一至兩句說明本組學會了甚麼，以及仍未解答的問題。" },
  { title: "逾時處理", detail: "五分鐘一到即停止。未完成的證據可在隨後討論中由導遊點名補充。" },
];

const FORUM_QUESTIONS = [
  "歷史偵探的紀年或重修記錄，與建築測量師量到的物料、尺寸或色澤是否互相支持？若不一致，可能是甚麼原因？",
  "這個地方今天如何被使用？與興建原意有何相同或不同？文化記錄員的動線觀察能否說明這一點？",
  "供品或地方食物如何幫助我們理解當地人的生活、節日或信仰？",
  "各組有沒有互相矛盾的數據或觀察？矛盾本身可以告訴我們甚麼？",
  "如果只能選一項證據，向同學說明為甚麼這個地方值得被記住或被保存，你會選哪一項？為甚麼？",
  "今天哪一項發現是你來之前沒有想到的？它怎樣改變了你對古蹟或文化的看法？",
];

const GROUPS = ["第一組", "第二組"];

const STUDENTS = [
  { username: "chi.lokman", display_name: "陳樂文", group: "第一組", role: "detective" },
  { username: "wong.wingshi", display_name: "黃詠詩", group: "第一組", role: "surveyor" },
  { username: "lam.chunhin", display_name: "林俊軒", group: "第一組", role: "food" },
  { username: "cheung.hoilam", display_name: "張凱琳", group: "第一組", role: "recorder" },
  { username: "chau.kayan", display_name: "周嘉欣", group: "第二組", role: "detective" },
  { username: "lee.hoyin", display_name: "李浩然", group: "第二組", role: "surveyor" },
  { username: "ng.chiching", display_name: "吳芷晴", group: "第二組", role: "food" },
  { username: "ma.tinlong", display_name: "馬天朗", group: "第二組", role: "recorder" },
];

function clearAll(db) {
  const tables = [
    "feedback",
    "reports",
    "notes",
    "team_notes",
    "team_sessions",
    "sessions",
    "users",
    "groups",
    "forum_questions",
    "forum_structure",
    "forum_schedule",
    "tasks",
    "tools",
    "roles",
    "tours",
    "modules",
    "route_tasks",
    "route_roles",
    "exchange_routes",
  ];
  db.exec("PRAGMA foreign_keys = OFF;");
  for (const table of tables) db.exec(`DELETE FROM ${table};`);
  db.exec("PRAGMA foreign_keys = ON;");
}

function seed(db, { reset = false } = {}) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (count > 0 && !reset) {
    seedExchangeRoutes(db);
    seedRouteTasks(db);
    seedRouteRoles(db);
    fillRouteTaskMedia(db);
    return { seeded: false, reason: "already-populated" };
  }
  if (reset) clearAll(db);

  const insertModule = db.prepare(`
    INSERT INTO modules (slug, title, subtitle, intro, concept_text, day_flow_json, field_rules_json, packing_json, is_demo)
    VALUES (@slug, @title, @subtitle, @intro, @concept_text, @day_flow_json, @field_rules_json, @packing_json, 1)
  `);
  insertModule.run({
    slug: MODULE.slug,
    title: MODULE.title,
    subtitle: MODULE.subtitle,
    intro: MODULE.intro,
    concept_text: MODULE.concept_text,
    day_flow_json: JSON.stringify(MODULE.day_flow),
    field_rules_json: JSON.stringify(MODULE.field_rules),
    packing_json: JSON.stringify(MODULE.packing),
  });
  const moduleId = db.prepare("SELECT id FROM modules WHERE slug = ?").get(MODULE.slug).id;

  db.prepare(
    "INSERT INTO tours (code, name, module_id, note) VALUES (?, ?, ?, ?)"
  ).run(
    "BL-DEMO",
    "任務式學習示範團（非真實出團）",
    moduleId,
    "此為平台示範資料，並不對應真實學校或真實出團編號。"
  );
  const tourId = db.prepare("SELECT id FROM tours WHERE code = ?").get("BL-DEMO").id;

  const insertRole = db.prepare(`
    INSERT INTO roles (module_id, key, name, mission, focus, collect, deliverable, tools, tip, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  ROLES.forEach((role, index) => {
    insertRole.run(
      moduleId,
      role.key,
      role.name,
      role.mission,
      role.focus,
      role.collect,
      role.deliverable,
      role.tools,
      role.tip,
      index + 1
    );
  });

  const insertTool = db.prepare(
    "INSERT INTO tools (module_id, name, users, usage, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  TOOLS.forEach((tool, index) => {
    insertTool.run(moduleId, tool.name, tool.users, tool.usage, index + 1);
  });

  const insertTask = db.prepare(
    "INSERT INTO tasks (module_id, title, role_key, detail, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  TASKS.forEach((task, index) => {
    insertTask.run(moduleId, task.title, task.role_key, task.detail, index + 1);
  });

  const insertSchedule = db.prepare(
    "INSERT INTO forum_schedule (module_id, time_range, duration, content, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  FORUM_SCHEDULE.forEach((row, index) => {
    insertSchedule.run(moduleId, row.time_range, row.duration, row.content, index + 1);
  });

  const insertStructure = db.prepare(
    "INSERT INTO forum_structure (module_id, title, detail, sort_order) VALUES (?, ?, ?, ?)"
  );
  FORUM_STRUCTURE.forEach((row, index) => {
    insertStructure.run(moduleId, row.title, row.detail, index + 1);
  });

  const insertQuestion = db.prepare(
    "INSERT INTO forum_questions (module_id, content, sort_order) VALUES (?, ?, ?)"
  );
  FORUM_QUESTIONS.forEach((content, index) => {
    insertQuestion.run(moduleId, content, index + 1);
  });

  const TEAM_CODES = ["BL-DEMO", "BL-DEMO-2"];
  const insertGroup = db.prepare(
    "INSERT INTO groups (tour_id, name, team_code, sort_order) VALUES (?, ?, ?, ?)"
  );
  GROUPS.forEach((name, index) => insertGroup.run(tourId, name, TEAM_CODES[index], index + 1));

  const roleByKey = Object.fromEntries(
    db.prepare("SELECT id, key FROM roles WHERE module_id = ?").all(moduleId).map((row) => [row.key, row.id])
  );
  const groupByName = Object.fromEntries(
    db.prepare("SELECT id, name FROM groups WHERE tour_id = ?").all(tourId).map((row) => [row.name, row.id])
  );

  const passwordHash = hashPassword(DEMO_PASSWORD);
  db.prepare(
    "INSERT INTO users (username, password_hash, display_name, portal, tour_id, group_id, role_id) VALUES (?, ?, ?, 'admin', ?, NULL, NULL)"
  ).run("daoyou", passwordHash, "示範導遊", tourId);

  const insertStudent = db.prepare(
    "INSERT INTO users (username, password_hash, display_name, portal, tour_id, group_id, role_id) VALUES (?, ?, ?, 'student', ?, ?, ?)"
  );
  for (const student of STUDENTS) {
    insertStudent.run(
      student.username,
      passwordHash,
      student.display_name,
      tourId,
      groupByName[student.group],
      roleByKey[student.role]
    );
  }

  seedExchangeRoutes(db);
  seedRouteTasks(db);
  seedRouteRoles(db);
  fillRouteTaskMedia(db);
  return { seeded: true, reset };
}

function seedExchangeRoutes(db) {
  const insertMissing = db.prepare(`
    INSERT INTO exchange_routes (
      code, title, place, duration, audience, code_label, note, objectives_json, sort_order
    ) VALUES (
      @code, @title, @place, @duration, @audience, @code_label, @note, @objectives_json, @sort_order
    )
    ON CONFLICT(code) DO NOTHING
  `);
  for (const [index, route] of [...EXCHANGE_ROUTES, ...SHENZHEN_ROUTES].entries()) {
    insertMissing.run({
      code: route.code,
      title: route.title,
      place: route.place,
      duration: route.duration,
      audience: route.audience,
      code_label: route.codeLabel,
      note: route.note || "",
      objectives_json: JSON.stringify(route.objectives),
      sort_order: index + 1,
    });
  }
  return { count: EXCHANGE_ROUTES.length };
}


function seedRouteTasks(db) {
  const existing = new Set(
    db.prepare("SELECT DISTINCT route_code FROM route_tasks").all().map((row) => row.route_code)
  );
  const insert = db.prepare(`
    INSERT INTO route_tasks (
      route_code, day_label, visit_point, task_text, learning_points_json,
      alternative_group, alternative_label, tech_element, sort_order,
      photo_src, photo_alt, photo_kind, photo_credit, photo_source_url, photo_license_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    for (const [code, tasks] of Object.entries(ROUTE_LEARNING_TASKS)) {
      if (existing.has(code)) continue;
      tasks.forEach((item, index) => {
        const media = mediaForTask(code, item.visitPoint) || {};
        insert.run(
          code,
          item.dayLabel || "",
          item.visitPoint,
          item.taskText || "",
          JSON.stringify(item.learningPoints || []),
          item.alternativeGroup || "",
          item.alternativeLabel || "",
          item.techElement || techElementForTask(code, item.visitPoint),
          index + 1,
          media.src || "",
          media.alt || "",
          media.kind || "",
          media.credit || "",
          media.sourceUrl || "",
          media.licenseUrl || ""
        );
      });
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const ROLE_TONES = ["r1", "r2", "r3", "r4"];
const ROLE_ICONS = ["⌕", "▭", "◎", "◉"];

function seedRouteRoles(db) {
  const existing = new Set(
    db.prepare("SELECT DISTINCT route_code FROM route_roles").all().map((row) => row.route_code)
  );
  const insert = db.prepare(`
    INSERT INTO route_roles (
      route_code, key, name, brief, tools, mission, bring, tone, icon, tech_element, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    for (const [code, roles] of Object.entries(ROUTE_ROLE_CARDS)) {
      if (existing.has(code)) continue;
      roles.forEach((item, index) => {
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
          item.techElement || techElementForRole(code, item.key),
          index + 1
        );
      });
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function fillRouteTechElements(db) {
  const disclaimer = "此為學習方法，並不表示本行程另設科技場館。";
  db.prepare(
    `UPDATE route_tasks
        SET tech_element = TRIM(REPLACE(tech_element, ?, ''))
      WHERE instr(tech_element, ?) > 0`
  ).run(disclaimer, disclaimer);
  db.prepare(
    `UPDATE route_roles
        SET tech_element = TRIM(REPLACE(tech_element, ?, ''))
      WHERE instr(tech_element, ?) > 0`
  ).run(disclaimer, disclaimer);

  const updateTask = db.prepare(
    `UPDATE route_tasks
        SET tech_element = ?
      WHERE route_code = ? AND visit_point = ? AND tech_element IS NULL`
  );
  const updateRole = db.prepare(
    `UPDATE route_roles
        SET tech_element = ?
      WHERE route_code = ? AND key = ? AND tech_element IS NULL`
  );
  db.exec("BEGIN");
  try {
    for (const [code, tasks] of Object.entries(ROUTE_LEARNING_TASKS)) {
      for (const item of tasks) {
        updateTask.run(techElementForTask(code, item.visitPoint), code, item.visitPoint);
      }
    }
    for (const [code, roles] of Object.entries(ROUTE_ROLE_CARDS)) {
      for (const item of roles) {
        updateRole.run(techElementForRole(code, item.key), code, item.key);
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const PREVIOUS_TASK_MEDIA_SRC = {
  N1: {
    "奧林匹克公園*（外觀鳥巢及水立方）": "/img/routes/n1-olympic-park.jpg",
    "前門大街／王府井": "/img/routes/n1-qianmen.jpg",
    "居庸關長城": "/img/routes/n1-juyongguan.jpg",
    "當地一間小學": "/img/routes/illust-school.svg",
    "孔廟和國子監博物館": "/img/routes/n1-guozijian.jpg",
    "北京故宮博物院": "/img/routes/n1-gugong.jpg",
    "周口店遺址博物館": "/img/routes/n1-zhoukoudian.jpg",
    "中國考古博物館": "/img/routes/n1-archaeology.jpg",
    "北京自然博物館": "/img/routes/n1-natural-history.jpg",
    "北京植物園": "/img/routes/n1-botanical.jpg"
  },
  G1: {
    "可持續發展企業（如垃圾焚燒發電廠或太陽能技術應用企業等）": "/img/routes/illust-enterprise.svg",
    "廣州市海珠濕地公園#": "/img/routes/g1-haizhu.jpg",
    "其他位於廣州的濕地公園#": "/img/routes/illust-wetland.svg",
    "當地一間小學": "/img/routes/illust-school.svg",
    "雲溪植物園": "/img/routes/g1-yunxi.jpg",
    "有機種植農場（如東升有機農場）／農業企業": "/img/routes/illust-farm.svg"
  },
  G2: {
    "綠色農產品企業": "/img/routes/illust-agri-tech.svg",
    "惠東海龜國家級自然保護區#": "/img/routes/g2-turtle.jpg",
    "惠州西湖#": "/img/routes/g2-westlake.jpg",
    "惠州科技館": "/img/routes/g2-science-museum.jpg"
  },
  G3: {
    "大鵬半島國家地質公園博物館#": "/img/routes/g3-geopark-museum.jpg",
    "大鵬古城及大鵬古城博物館": "/img/routes/g3-dapeng-fortress.jpg"
  },
  G4: {
    "南風古灶及製陶廳（參與製作陶藝）": "/img/routes/g4-nanfeng.jpg",
    "佛山祖廟": "/img/routes/g4-zumiao.jpg"
  },
  G5: {
    "粵劇藝術博物館（位於廣州市荔灣區新館）": "/img/routes/g5-opera-museum.jpg",
    "粵劇活動中心（紅線女藝術中心）": "/img/routes/illust-art-center.svg",
    "廣東省博物館（新館）": "/img/routes/g5-gd-museum.jpg",
    "南風古灶、廣東石灣陶瓷博物館及石灣公仔街": "/img/routes/g4-nanfeng.jpg",
    "佛山祖廟": "/img/routes/g4-zumiao.jpg"
  },
  G6: {
    "黃埔古港、黃埔及歷史陳列館": "/img/routes/g6-huangpu-port.jpg",
    "廣州十三行博物館": "/img/routes/g6-thirteen-hongs.jpg",
    "南越王博物院": "/img/routes/g6-nanyue.jpg",
    "南漢二陵博物館": "/img/routes/g6-nanhan.jpg",
    "先賢寺": "/img/routes/g6-xianxian.jpg",
    "懷聖寺": "/img/routes/g6-huaisheng.jpg"
  },
  G7: {
    "黃埔軍校舊址*": "/img/routes/g7-whampoa.jpg",
    "辛亥革命紀念館*": "/img/routes/g7-xinhai.jpg",
    "孫中山大元帥府紀念館*": "/img/routes/g7-marshal.jpg",
    "中山紀念堂*": "/img/routes/g7-memorial-hall.jpg",
    "黃花崗七十二烈士陵園*": "/img/routes/g7-huanghuagang.jpg",
    "廣州市文化館": "/img/routes/g7-cultural-center.jpg"
  },
  G8: {
    "中山紀念堂*": "/img/routes/g7-memorial-hall.jpg",
    "沙面建築群": "/img/routes/g8-shamian.jpg",
    "廣州近代史博物館*": "/img/routes/g8-modern-history.jpg",
    "陳家祠": "/img/routes/g8-chen-clan.jpg",
    "嶺南印象園": "/img/routes/g8-lingnan.jpg",
    "城隍廟": "/img/routes/g8-chenghuang.jpg",
    "廣州博物館": "/img/routes/g8-zhenhai.jpg",
    "廣州大佛寺": "/img/routes/g8-dafo.jpg",
    "西關大屋": "/img/routes/g8-xiguan.jpg"
  },
  G10: {
    "威遠炮台*": "/img/routes/g10-weiyuan.jpg",
    "虎門林則徐紀念館*及銷煙池": "/img/routes/g10-linzexu.jpg",
    "海戰博物館": "/img/routes/g10-seabattle.jpg",
    "當地一間小學／中學": "/img/routes/illust-school.svg",
    "詹園": "/img/routes/illust-garden.svg",
    "中山故居紀念館（翠亨村）*": "/img/routes/g10-cuiheng.jpg"
  },
  G11: {
    "大芬美術館": "/img/routes/g11-dafen-museum.jpg",
    "大芬油畫村": "/img/routes/g11-dafen-village.jpg",
    "深圳當代藝術館與城市規劃館*": "/img/routes/g11-mocape.jpg",
    "關山月美術館": "/img/routes/g11-guan.jpg"
  },
  G13: {
    "澹浮院": "/img/routes/illust-garden.svg",
    "陳慈黌故居": "/img/routes/g13-chen-cihong.jpg",
    "韓文公祠": "/img/routes/g13-hanyu.jpg",
    "大吳泥塑博物館": "/img/routes/illust-workshop.svg",
    "百師園創意館及陶瓷工作坊": "/img/routes/illust-workshop.svg",
    "廣濟橋": "/img/routes/g13-guangji.jpg",
    "牌坊街及古城": "/img/routes/g13-paifang.jpg",
    "當地一間小學／中學": "/img/routes/illust-school.svg"
  },
  G14: {
    "陽元山及天生橋#（全程需步行約2小時）": "/img/routes/g14-yangyuan.jpg",
    "韶關市五馬寨農業科技推廣中心": "/img/routes/illust-agri-tech.svg",
    "臥龍崗原始森林景區#（全程需步行約2.5小時）": "/img/routes/illust-forest.svg",
    "地質博物館": "/img/routes/illust-museum.svg",
    "當地一間中學": "/img/routes/illust-school.svg",
    "生態保育機構／企業（如南嶺生態系統與生物多樣性研究院（韶關）、粵北生態環境研究院或生態循環工廠等）": "/img/routes/illust-eco.svg",
    "錦石岩（全程需步行約2小時）": "/img/routes/g14-jinshi.jpg"
  },
  SZE: {
    "三趟快車博物館": "/img/routes/sze-train-museum.svg",
    "南頭古城*": "/img/routes/sze-nantou-city.svg",
    "大型書店": "/img/routes/sze-bookstore.svg"
  }
};

function fillRouteTaskMedia(db) {
  // Keep user-visible illustration credits in step with the current site name.
  // Only rewrite the old house-brand string; leave any other staff credit intact.
  db.prepare(
    `UPDATE route_tasks
        SET photo_credit = REPLACE(photo_credit, '遊學任務所', '百利國際文化交流中心 - 遊學小任務')
      WHERE photo_credit LIKE '%遊學任務所%'`
  ).run();
  const update = db.prepare(
    `UPDATE route_tasks
        SET photo_src = ?, photo_alt = ?, photo_kind = ?, photo_credit = ?,
            photo_source_url = ?, photo_license_url = ?
      WHERE route_code = ? AND visit_point = ?
        AND (photo_src IS NULL OR photo_src = '' OR photo_src = ?)`
  );
  db.exec("BEGIN");
  try {
    for (const [code, tasks] of Object.entries(ROUTE_LEARNING_TASKS)) {
      for (const item of tasks) {
        const media = mediaForTask(code, item.visitPoint);
        if (!media?.src) continue;
        const previousSrc = (PREVIOUS_TASK_MEDIA_SRC[code] || {})[item.visitPoint] || "";
        update.run(
          media.src,
          media.alt || "",
          media.kind || "",
          media.credit || "",
          media.sourceUrl || "",
          media.licenseUrl || "",
          code,
          item.visitPoint,
          previousSrc
        );
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function runCli() {
  const reset = process.argv.includes("--reset");
  if (reset && fs.existsSync(DB_PATH)) {
    try {
      fs.unlinkSync(DB_PATH);
    } catch {
      // Fall through to SQL clear if the file is locked.
    }
    for (const suffix of ["-wal", "-shm"]) {
      const extra = DB_PATH + suffix;
      if (fs.existsSync(extra)) fs.unlinkSync(extra);
    }
  }
  const db = openDatabase();
  const result = seed(db, { reset: reset && fs.existsSync(DB_PATH) ? true : reset });
  // If the file was deleted, openDatabase created a fresh empty db, seed with reset=false still works because empty.
  if (reset && !result.seeded) {
    seed(db, { reset: true });
  }
  const users = db.prepare("SELECT username, display_name, portal FROM users ORDER BY id").all();
  console.log(`示範資料已載入，共 ${users.length} 個帳號。資料庫：${DB_PATH}`);
  db.close();
}

module.exports = { seed, seedExchangeRoutes, seedRouteTasks, seedRouteRoles, fillRouteTechElements, fillRouteTaskMedia, DEMO_PASSWORD };

if (require.main === module) {
  runCli();
}
