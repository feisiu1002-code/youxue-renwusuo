const quests = [
  {
    tab: "上環・荷李活道",
    pin: "上環荷李活道 124–130 號一帶",
    en: "Man Mo Temple Compound",
    title: "文武廟建築群",
    fact: "古物古蹟辦事處記錄，建築群由文武廟、列聖宮、公所三幢建築組成，於 1847–1862 年間先後落成。公所曾是早期華人社區議事及調解糾紛的地方。",
    sources: [
      { label: "古物古蹟辦事處｜荷李活道文武廟", href: "https://www.amo.gov.hk/tc/historic-buildings/monuments/hong-kong-island/monuments_96/index.html" },
    ],
    roles: {
      detective: "在官方介紹或獲准閱讀的牌匾資料中，找出公所的一項歷史用途；抄錄資料來源，再說明這項線索如何改變你對建築群的理解。",
      surveyor: "以紙本場地圖或導師提供的圖像比較三幢建築的位置和相對大小，畫出簡單配置圖。只在獲准的非文物參考物或模型量度；不要把捲尺貼上建築。",
      food: "在廟外獲准停留的公共街區觀察一項日常飲食線索。記錄食物名稱與一項感官描述；訪問商戶前先徵求同意，不拍攝或錄音，除非對方明確同意。",
      recorder: "畫下「信仰、社區議事、教育」三種功能如何與不同建築相連，並以不同線條標記哪些是現場觀察、哪些來自官方資料。",
    },
    bring: "一項有來源的歷史線索、一張位置圖，以及一個仍待查證的問題。",
    question: "「一座廟宇除了宗教功能，還可能回應社區哪些需要？哪項資料支持你的想法？」",
  },
  {
    tab: "中環・荷李活道",
    pin: "中環荷李活道 10 號",
    en: "Tai Kwun – Central Police Station Compound",
    title: "大館（中區警署建築群）",
    fact: "大館由舊中區警署、中央裁判司署及域多利監獄等法定古蹟組成，反映不同時期的治安、司法與監禁功能。場址經保育活化後，開放為藝術及文化遺產空間。",
    sources: [
      { label: "大館｜歷史及保育", href: "https://www.taikwun.hk/zh-hant" },
      { label: "古物古蹟辦事處", href: "https://www.amo.gov.hk/tc/index.html" },
    ],
    roles: {
      detective: "從官方導覽或場內介紹找出一項與警署、司法或監獄有關的歷史根據；寫下來源，並說明這項資料如何幫助你理解香港城市史。",
      surveyor: "用場地圖或紙本建築圖比較警署、裁判司署、監獄的相對位置與比例。只在導師批准的非文物參考物上量度；不可把捲尺貼上建築或跨越欄繩。",
      food: "在獲准停留的公共休息或飲食空間，記錄大館作為今天文化場地的一項日常使用線索。訪問前先徵求同意，避免在用餐區聚集擾人。",
      recorder: "以速寫記下「從前」可見的建築特徵，以及「今天」開放的公共用途，再提出一個關於保育或新用途的問題。",
    },
    bring: "一項可核實的歷史根據、一張空間／用途草圖，以及一個保育問題。",
    question: "「活化如何讓歷史建築延續使用？保留與改變分別帶來什麼取捨？」",
  },
  {
    tab: "元朗・屏山",
    pin: "坑尾村、坑頭村、上璋圍一帶",
    en: "Ping Shan Heritage Trail",
    title: "屏山文物徑",
    fact: "古物古蹟辦事處介紹，屏山文物徑於 1993 年開幕，全長約 1.6 公里，是香港首條文物徑，串連屏山鄧族的傳統中式建築，讓訪客認識新界鄉村生活。並非所有沿線建築都開放參觀。",
    sources: [
      { label: "古物古蹟辦事處｜屏山文物徑", href: "https://www.amo.gov.hk/tc/heritage-trails/ping-shan-heritage-trail/index.html" },
    ],
    roles: {
      detective: "以官方文物徑資料找出一項與屏山鄧族、村落或建築有關的事實，寫下來源；不要把傳說、推想和官方資料混為一談。",
      surveyor: "沿公眾路徑在紙上畫簡圖，標出可見建築、路口與公共空間的相對位置；不要進入未開放建築，亦不要量度歷史構件本身。",
      food: "在文物徑外的公共商店觀察一項食物或地方生活線索。若找不到可核實資料，記下「我可以從哪裏查」；不要推測商戶背景。",
      recorder: "選一處公共空間，畫下它與步道如何相連；只記錄公共現場，不拍攝居民、家居內部或未開放建築。",
    },
    bring: "一項有來源的時間／文化線索、一張步道簡圖，以及一項社區尊重承諾。",
    question: "「沿路哪些地方仍是居民生活空間？訪客怎樣才能一邊學習，一邊尊重社區？」",
  },
];

const care = "帶隊前請查核場地當日開放情況、拍攝規範與臨時封閉資訊。文物徑並非所有建築均對外開放；對不確定是否可進入或記錄的範圍，一律不進入、不拍攝。";

const roleNames = { detective: "歷史偵探", surveyor: "建築測量師", food: "美食記者", recorder: "文化記錄員" };
let currentQuest = 0;

function renderQuest() {
  const nav = document.getElementById("quest-nav");
  nav.innerHTML = quests
    .map(
      (quest, index) =>
        `<button type="button" aria-selected="${index === currentQuest}" data-i="${index}"><span class="field-note">0${index + 1}</span>　${quest.tab}${index === currentQuest ? " →" : ""}</button>`
    )
    .join("");
  nav.querySelectorAll("button").forEach((btn) =>
    btn.addEventListener("click", () => {
      currentQuest = Number(btn.dataset.i);
      renderQuest();
    })
  );
  const q = quests[currentQuest];
  const sources = q.sources
    .map((s) => `<a href="${s.href}" target="_blank" rel="noopener">${s.label}</a>`)
    .join("　｜　");
  document.getElementById("quest-body").innerHTML = `
    <p class="field-note">📍 ${q.pin}<span style="float:right;letter-spacing:.12em">${q.en}</span></p>
    <h3 style="font-size:32px">${q.title}</h3>
    <div class="fact-box"><strong>先知道一件事</strong><p>${q.fact}</p></div>
    <p>查閱官方資料：${sources}</p>
    ${Object.entries(q.roles)
      .map(([key, text]) => `<p><strong>${roleNames[key]}</strong><br>${text}</p>`)
      .join("")}
    <p class="return-box">✓ 本隊帶回　${q.bring}</p>
    <p class="kicker" style="margin-top:22px">夜間論壇的開放問題</p>
    <p>${q.question}</p>
    <p class="footer-note">${care}</p>
  `;
}

const criteria = [
  {
    name: "現場證據及來源",
    weight: 30,
    levels: [
      "無可核實的現場證據。",
      "有內容，但來源不清或把推想當事實。",
      "有一項具體證據及來源，說明略簡。",
      "兩項以上可追溯證據，來源清楚並分辨觀察與資料。",
    ],
  },
  {
    name: "觀察、推論與提問",
    weight: 25,
    levels: [
      "未呈現觀察或後續問題。",
      "多為描述，未連結線索與想法。",
      "有推論和問題，但理由未完全清楚。",
      "說明如何由線索推得想法，並提出可查證問題。",
    ],
  },
  {
    name: "角色合作與參與",
    weight: 15,
    levels: [
      "未說明分工，主要由單一成員主導。",
      "少數成員提供線索，合作脈絡不明。",
      "大部分角色參與，分工可見。",
      "多個角色的不同線索被整合，人人有參與機會。",
    ],
  },
  {
    name: "表達結構與時間",
    weight: 15,
    levels: [
      "未能呈現主旨或完成分享。",
      "資料較散，超時或明顯過短。",
      "主旨大致清楚，時間略有偏差。",
      "4–5 分鐘內依序分享發現、證據和解讀。",
    ],
  },
  {
    name: "尊重場地與反思",
    weight: 15,
    levels: [
      "未提場地尊重或記錄方式不妥。",
      "反思偏口號或沒有例子。",
      "有遵守規範和一項反思。",
      "清楚說明尊重場地的做法，提出具體保育／社區反思。",
    ],
  },
];

function renderRubric() {
  const head = `<tr><th>評分準則</th><th>權重</th><th>1 · 起步</th><th>2 · 發展中</th><th>3 · 清楚</th><th>4 · 有根據</th></tr>`;
  const rows = criteria
    .map(
      (item) =>
        `<tr><th>${item.name}</th><td>${item.weight}%</td>${item.levels.map((t) => `<td>${t}</td>`).join("")}</tr>`
    )
    .join("");
  document.getElementById("rubric-table").innerHTML = `<thead>${head}</thead><tbody>${rows}</tbody>`;
  const labels = ["未評分", "1 · 起步", "2 · 發展中", "3 · 清楚", "4 · 有根據"];
  document.getElementById("score-fields").innerHTML = criteria
    .map(
      (item, index) => `
      <div class="field">
        <label for="c${index}">${item.name}（${item.weight}%）</label>
        <select id="c${index}" data-i="${index}">
          ${labels.map((label, value) => `<option value="${value}">${label}</option>`).join("")}
        </select>
      </div>`
    )
    .join("");
  document.getElementById("score-fields").addEventListener("change", updateScore);
  document.getElementById("score-clear").addEventListener("click", () => {
    document.querySelectorAll("#score-fields select").forEach((el) => {
      el.value = "0";
    });
    updateScore();
  });
  updateScore();
}

function updateScore() {
  let total = 0;
  let any = false;
  document.querySelectorAll("#score-fields select").forEach((el) => {
    const level = Number(el.value);
    if (!level) return;
    any = true;
    const weight = criteria[Number(el.dataset.i)].weight;
    total += (weight * level) / 4;
  });
  document.getElementById("score-total").innerHTML = any
    ? `${total.toFixed(total % 1 ? 1 : 0)} <span style="font-size:16px;color:var(--ink-soft)">/ 100</span>`
    : `— <span style="font-size:16px;color:var(--ink-soft)">/ 100</span>`;
}

renderQuest();
renderRubric();
