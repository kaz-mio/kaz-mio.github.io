(function () {
  'use strict';

  // Only add terms that a reader would use but that the headline may omit.
  const aliases = {
    change_maker: 'お釣り 釣銭 お金 現金 硬貨 小銭 財布 両替 集金 ロッカー 会計',
    last_garbage_day: 'ごみ ゴミ出し 引越 引っ越し 退去 収集日 資源ごみ 分別 ごみの日 カレンダー 旅行',
    baby_stock_manager: '買い置き 在庫 補充',
    diaper_size_check: '買い足し ストック サイズアップ',
    diaper_size_stock_guide: 'サイズアップ ストック',
    outing_checklist: '外出 お出かけ準備 忘れ物 旅行 荷物',
    baby_outing_items_guide: '外出 忘れ物',
    morning_outing_guide: '外出 お出かけ 朝の支度 ふたりの朝じたく 朝支度 きょうだい 兄弟 姉妹 お支度ボード 支度表 はみがき 洗面所',
    family_stay_search: '旅行 子連れ旅行 ホテル 旅館 宿泊 外食',
    family_trip_meal_guide: '旅行 子連れ旅行 ホテル 外食 送迎 レンタカー 空港 移動',
    kosodate_onsen_bath_bed_guide: '旅行 子連れ旅行 ホテル 旅館',
    family_life_plan_board: '家づくり 住宅',
    house_perspective_simulator: '家づくり 間取り',
    land_candidate_compare: '家づくり 土地探し',
    hokkaido_house_land_snow_storage_log: '家づくり',
    childcare_budget_memo: '家計簿 育児費 お金',
    money_tax_flow_guide: '家計 税金',
    furusato_tax_limit_check: '家計 税金 寄付 寄附 限度額',
    fuyou_side_income_check: '家計 税金',
    year_end_adjustment_forms: '税金 書類作成',
    school_prep_checklist: '入園準備 入学準備 新学期 通園 保育園 幼稚園 小学校 持ち物 買い物リスト',
    school_prep_name_guide: '保育園 幼稚園 記名 お名前 名前付け 通園',
    kids_size_check: '通園服 子供服 上履き くつ 身長 足長',
    kids_clothes_size_guide: '通園服 子供服 着替え 買い足し サイズアウト',
    toy_storage_type_check: '片付け リビング',
    toy_storage_guide: '片付け',
    myfirst_article: 'キッズカメラ Insta20 プレゼント スマートウォッチ'
  };

  function normalize(text) {
    return text.normalize('NFKC').toLowerCase()
      .replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
      .replace(/子供|こども/g, '子ども')
      .replace(/お出かけ|お出掛け/g, 'おでかけ')
      .replace(/家作り|家造り/g, '家づくり')
      .replace(/買置き/g, '買い置き')
      .replace(/片づけ|かたづけ/g, '片付け');
  }

  function index(title, href) {
    const slug = href.split(/[?#]/, 1)[0].split('/').pop().replace(/\.html$/, '');
    return normalize(title + ' ' + (aliases[slug] || ''));
  }

  function terms(query) {
    return normalize(query).split(/[\s、,]+/).filter(Boolean);
  }

  function matches(indexedText, words) {
    return words.every(word => indexedText.includes(word));
  }

  const search = {index, terms, matches};
  if (typeof module === 'object' && module.exports) module.exports = search;
  else window.KMSearch = search;
})();
