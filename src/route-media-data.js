"use strict";

/**
 * Per-route task illustrations in a unified watercolor style.
 * Keyed by exact visitPoint text from the Education Bureau circular.
 * Staff can still override paths and credits in the backend.
 */
const ROUTE_TASK_MEDIA = {
  N1: {
    "奧林匹克公園*（外觀鳥巢及水立方）": {
      kind: "illustration",
      src: "/img/routes/n1-olympic-park.jpg",
      alt: "北京奧林匹克公園內的國家體育場（鳥巢）外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "前門大街／王府井": {
      kind: "illustration",
      src: "/img/routes/n1-qianmen.jpg",
      alt: "北京前門大街街道插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "居庸關長城": {
      kind: "illustration",
      src: "/img/routes/n1-juyongguan.jpg",
      alt: "居庸關附近的長城城牆",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "當地一間小學": {
      kind: "illustration",
      src: "/img/routes/illust-school.jpg",
      alt: "校園交流插畫，並非某所指定學校的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "孔廟和國子監博物館": {
      kind: "illustration",
      src: "/img/routes/n1-guozijian.jpg",
      alt: "北京國子監辟雍殿",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "北京故宮博物院": {
      kind: "illustration",
      src: "/img/routes/n1-gugong.jpg",
      alt: "北京故宮博物院太和殿與廣場",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "周口店遺址博物館": {
      kind: "illustration",
      src: "/img/routes/n1-zhoukoudian.jpg",
      alt: "周口店遺址博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "中國考古博物館": {
      kind: "illustration",
      src: "/img/routes/n1-archaeology.jpg",
      alt: "中國考古博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "北京自然博物館": {
      kind: "illustration",
      src: "/img/routes/n1-natural-history.jpg",
      alt: "北京自然博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "北京植物園": {
      kind: "illustration",
      src: "/img/routes/n1-botanical.jpg",
      alt: "北京植物園花圃",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G1: {
    "可持續發展企業（如垃圾焚燒發電廠或太陽能技術應用企業等）": {
      kind: "illustration",
      src: "/img/routes/illust-enterprise.jpg",
      alt: "可持續發展企業插畫，並非某一指定工廠的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州市海珠濕地公園#": {
      kind: "illustration",
      src: "/img/routes/g1-haizhu.jpg",
      alt: "廣州市海珠濕地公園的亭閣與水面",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "其他位於廣州的濕地公園#": {
      kind: "illustration",
      src: "/img/routes/illust-wetland.jpg",
      alt: "濕地公園插畫，並非某一指定濕地的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "當地一間小學": {
      kind: "illustration",
      src: "/img/routes/illust-school.jpg",
      alt: "校園交流插畫，並非某所指定學校的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "雲溪植物園": {
      kind: "illustration",
      src: "/img/routes/g1-yunxi.jpg",
      alt: "廣州雲溪植物園入口牌匾",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "有機種植農場（如東升有機農場）／農業企業": {
      kind: "illustration",
      src: "/img/routes/illust-farm.jpg",
      alt: "有機農場插畫，並非某一指定農場的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G2: {
    "綠色農產品企業": {
      kind: "illustration",
      src: "/img/routes/illust-agri-tech.jpg",
      alt: "農業科技企業插畫，並非某一指定企業的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "惠東海龜國家級自然保護區#": {
      kind: "illustration",
      src: "/img/routes/g2-turtle.jpg",
      alt: "惠東海龜國家級自然保護區沿岸海灣",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "惠州西湖#": {
      kind: "illustration",
      src: "/img/routes/g2-westlake.jpg",
      alt: "惠州西湖湖景",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "惠州科技館": {
      kind: "illustration",
      src: "/img/routes/g2-science-museum.jpg",
      alt: "惠州科技館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G3: {
    "大鵬半島國家地質公園博物館#": {
      kind: "illustration",
      src: "/img/routes/g3-geopark-museum.jpg",
      alt: "深圳大鵬半島國家地質公園博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "大鵬古城及大鵬古城博物館": {
      kind: "illustration",
      src: "/img/routes/g3-dapeng-fortress.jpg",
      alt: "深圳大鵬古城城牆與城樓",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G4: {
    "南風古灶及製陶廳（參與製作陶藝）": {
      kind: "illustration",
      src: "/img/routes/g4-nanfeng.jpg",
      alt: "佛山南風古灶龍窯外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "佛山祖廟": {
      kind: "illustration",
      src: "/img/routes/g4-zumiao.jpg",
      alt: "佛山祖廟建築外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G5: {
    "粵劇藝術博物館（位於廣州市荔灣區新館）": {
      kind: "illustration",
      src: "/img/routes/g5-opera-museum.jpg",
      alt: "廣州粵劇藝術博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "粵劇活動中心（紅線女藝術中心）": {
      kind: "illustration",
      src: "/img/routes/illust-art-center.jpg",
      alt: "藝術中心插畫，並非紅線女藝術中心的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣東省博物館（新館）": {
      kind: "illustration",
      src: "/img/routes/g5-gd-museum.jpg",
      alt: "廣州珠江新城的廣東省博物館新館",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "南風古灶、廣東石灣陶瓷博物館及石灣公仔街": {
      kind: "illustration",
      src: "/img/routes/g4-nanfeng.jpg",
      alt: "佛山南風古灶龍窯外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "佛山祖廟": {
      kind: "illustration",
      src: "/img/routes/g4-zumiao.jpg",
      alt: "佛山祖廟建築外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G6: {
    "黃埔古港、黃埔及歷史陳列館": {
      kind: "illustration",
      src: "/img/routes/g6-huangpu-port.jpg",
      alt: "廣州黃埔古港遺址",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州十三行博物館": {
      kind: "illustration",
      src: "/img/routes/g6-thirteen-hongs.jpg",
      alt: "廣州十三行博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "南越王博物院": {
      kind: "illustration",
      src: "/img/routes/g6-nanyue.jpg",
      alt: "廣州南越王博物院外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "南漢二陵博物館": {
      kind: "illustration",
      src: "/img/routes/g6-nanhan.jpg",
      alt: "廣州南漢二陵博物館南入口插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "先賢寺": {
      kind: "illustration",
      src: "/img/routes/g6-xianxian.jpg",
      alt: "廣州先賢清真寺外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "懷聖寺": {
      kind: "illustration",
      src: "/img/routes/g6-huaisheng.jpg",
      alt: "廣州懷聖寺光塔與寺院",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G7: {
    "黃埔軍校舊址*": {
      kind: "illustration",
      src: "/img/routes/g7-whampoa.jpg",
      alt: "廣州黃埔軍校舊址建築",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "辛亥革命紀念館*": {
      kind: "illustration",
      src: "/img/routes/g7-xinhai.jpg",
      alt: "廣州辛亥革命紀念館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "孫中山大元帥府紀念館*": {
      kind: "illustration",
      src: "/img/routes/g7-marshal.jpg",
      alt: "廣州孫中山大元帥府紀念館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "中山紀念堂*": {
      kind: "illustration",
      src: "/img/routes/g7-memorial-hall.jpg",
      alt: "廣州中山紀念堂外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "黃花崗七十二烈士陵園*": {
      kind: "illustration",
      src: "/img/routes/g7-huanghuagang.jpg",
      alt: "廣州黃花崗七十二烈士陵園",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州市文化館": {
      kind: "illustration",
      src: "/img/routes/g7-cultural-center.jpg",
      alt: "廣州市文化館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G8: {
    "中山紀念堂*": {
      kind: "illustration",
      src: "/img/routes/g7-memorial-hall.jpg",
      alt: "廣州中山紀念堂外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "沙面建築群": {
      kind: "illustration",
      src: "/img/routes/g8-shamian.jpg",
      alt: "廣州沙面歷史建築群",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州近代史博物館*": {
      kind: "illustration",
      src: "/img/routes/g8-modern-history.jpg",
      alt: "廣州近代史博物館（廣東咨議局舊址）",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "陳家祠": {
      kind: "illustration",
      src: "/img/routes/g8-chen-clan.jpg",
      alt: "廣州陳家祠（陳氏書院）外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "嶺南印象園": {
      kind: "illustration",
      src: "/img/routes/g8-lingnan.jpg",
      alt: "廣州嶺南印象園建築",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "城隍廟": {
      kind: "illustration",
      src: "/img/routes/g8-chenghuang.jpg",
      alt: "廣州城隍廟外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州博物館": {
      kind: "illustration",
      src: "/img/routes/g8-zhenhai.jpg",
      alt: "廣州博物館鎮海樓",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣州大佛寺": {
      kind: "illustration",
      src: "/img/routes/g8-dafo.jpg",
      alt: "廣州大佛寺山門",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "西關大屋": {
      kind: "illustration",
      src: "/img/routes/g8-xiguan.jpg",
      alt: "廣州西關大屋建築",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G10: {
    "威遠炮台*": {
      kind: "illustration",
      src: "/img/routes/g10-weiyuan.jpg",
      alt: "虎門威遠炮台城牆，上方為虎門大橋",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "虎門林則徐紀念館*及銷煙池": {
      kind: "illustration",
      src: "/img/routes/g10-linzexu.jpg",
      alt: "虎門鴉片戰爭博物館／林則徐紀念館入口插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "海戰博物館": {
      kind: "illustration",
      src: "/img/routes/g10-seabattle.jpg",
      alt: "虎門海戰博物館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "當地一間小學／中學": {
      kind: "illustration",
      src: "/img/routes/illust-secondary.jpg",
      alt: "校園交流插畫，並非某所指定學校的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "詹園": {
      kind: "illustration",
      src: "/img/routes/g10-zhanyuan.jpg",
      alt: "園林庭院插畫，並非東莞詹園的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "中山故居紀念館（翠亨村）*": {
      kind: "illustration",
      src: "/img/routes/g10-cuiheng.jpg",
      alt: "中山故居紀念館（翠亨村）孫中山故居",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G11: {
    "大芬美術館": {
      kind: "illustration",
      src: "/img/routes/g11-dafen-museum.jpg",
      alt: "深圳大芬美術館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "大芬油畫村": {
      kind: "illustration",
      src: "/img/routes/g11-dafen-village.jpg",
      alt: "深圳大芬油畫村畫師在戶外作畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "深圳當代藝術館與城市規劃館*": {
      kind: "illustration",
      src: "/img/routes/g11-mocape.jpg",
      alt: "深圳當代藝術館與城市規劃館外觀插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "關山月美術館": {
      kind: "illustration",
      src: "/img/routes/g11-guan.jpg",
      alt: "深圳關山月美術館正面",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G13: {
    "澹浮院": {
      kind: "illustration",
      src: "/img/routes/g13-danfu.jpg",
      alt: "園林庭院插畫，並非潮州澹浮院的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "陳慈黌故居": {
      kind: "illustration",
      src: "/img/routes/g13-chen-cihong.jpg",
      alt: "陳慈黌故居庭院",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "韓文公祠": {
      kind: "illustration",
      src: "/img/routes/g13-hanyu.jpg",
      alt: "潮州韓文公祠建築",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "大吳泥塑博物館": {
      kind: "illustration",
      src: "/img/routes/g13-dawu.jpg",
      alt: "泥塑工作坊插畫，並非大吳泥塑博物館的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "百師園創意館及陶瓷工作坊": {
      kind: "illustration",
      src: "/img/routes/g13-baishi.jpg",
      alt: "陶瓷工作坊插畫，並非百師園創意館的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "廣濟橋": {
      kind: "illustration",
      src: "/img/routes/g13-guangji.jpg",
      alt: "潮州廣濟橋",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "牌坊街及古城": {
      kind: "illustration",
      src: "/img/routes/g13-paifang.jpg",
      alt: "潮州牌坊街",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "當地一間小學／中學": {
      kind: "illustration",
      src: "/img/routes/illust-secondary.jpg",
      alt: "校園交流插畫，並非某所指定學校的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  G14: {
    "陽元山及天生橋#（全程需步行約2小時）": {
      kind: "illustration",
      src: "/img/routes/g14-yangyuan.jpg",
      alt: "丹霞山陽元石",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "韶關市五馬寨農業科技推廣中心": {
      kind: "illustration",
      src: "/img/routes/g14-wumazhai.jpg",
      alt: "農業科技中心插畫，並非五馬寨農業科技推廣中心的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "臥龍崗原始森林景區#（全程需步行約2.5小時）": {
      kind: "illustration",
      src: "/img/routes/illust-forest.jpg",
      alt: "山林景區插畫，並非臥龍崗原始森林景區的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "地質博物館": {
      kind: "illustration",
      src: "/img/routes/illust-museum.jpg",
      alt: "博物館插畫，並非某一指定地質博物館的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "當地一間中學": {
      kind: "illustration",
      src: "/img/routes/illust-secondary.jpg",
      alt: "校園交流插畫，並非某所指定學校的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "生態保育機構／企業（如南嶺生態系統與生物多樣性研究院（韶關）、粵北生態環境研究院或生態循環工廠等）": {
      kind: "illustration",
      src: "/img/routes/illust-eco.jpg",
      alt: "生態保育機構插畫，並非某一指定機構的插畫",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "錦石岩（全程需步行約2小時）": {
      kind: "illustration",
      src: "/img/routes/g14-jinshi.jpg",
      alt: "丹霞山錦石岩寺",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  },
  SZE: {
    "三趟快車博物館": {
      kind: "illustration",
      src: "/img/routes/sze-train-museum.svg",
      alt: "三趟快車博物館線稿插圖：火車頭與鐵軌",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "南頭古城*": {
      kind: "illustration",
      src: "/img/routes/sze-nantou-city.svg",
      alt: "南頭古城線稿插圖：古城門與城樓",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
    "大型書店": {
      kind: "illustration",
      src: "/img/routes/sze-bookstore.svg",
      alt: "大型書店線稿插圖：書架與打開的書本",
      credit: "插畫：百利國際文化交流中心 - 遊學小任務繪製",
    },
  }
};

function mediaForTask(routeCode, visitPoint) {
  return (ROUTE_TASK_MEDIA[routeCode] || {})[visitPoint] || null;
}

module.exports = { ROUTE_TASK_MEDIA, mediaForTask };

