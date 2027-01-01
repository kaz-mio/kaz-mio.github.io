'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const search = require('../assets/home-search.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const items = [...html.matchAll(/<li\b[^>]*\bdata-search-item\b[^>]*>\s*<a\b[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
  .map(([, href, label]) => ({href, title: label.replace(/<[^>]*>/g, '')}));
assert.ok(items.length >= 61, 'All original tool and article entries should be searchable');

function check(api) {
  const catalog = items.map(({title, href}) => ({href, text: api.index(title, href)}));
  const find = query => catalog.filter(item => api.matches(item.text, api.terms(query)));
  for (const {title, href} of items) {
    assert.ok(find(title).some(item => item.href === href), href);
  }
  for (const [query, slug] of [
    ['お釣り 集金', 'change_maker'], ['引越 資源ゴミ', 'last_garbage_day'],
    ['ｵﾑﾂ　買置き', 'diaper_size_check'], ['買い置き ミルク', 'baby_stock_manager'],
    ['お出かけ 持ち物', 'outing_checklist'], ['外出 赤ちゃん', 'baby_outing_items_guide'],
    ['旅行 宿', 'family_stay_search'], ['旅行 北海道', 'kosodate_onsen_bath_bed_guide'],
    ['レンタカー 送迎', 'family_trip_meal_guide'], ['空港 移動', 'family_trip_meal_guide'],
    ['保育園 持ち物', 'school_prep_checklist'], ['名前付け 幼稚園', 'school_prep_name_guide'],
    ['通園服 身長', 'kids_size_check'], ['旅行 荷物', 'outing_checklist'],
    ['ふたりの朝じたく', 'morning_outing_guide'], ['きょうだい お支度ボード', 'morning_outing_guide'],
    ['家作り 間取り', 'house_perspective_simulator'], ['家計 ふるさと', 'furusato_tax_limit_check'],
    ['子供服　靴', 'kids_size_check'], ['片づけ、おもちゃ', 'toy_storage_guide'],
    ['ＭＹＦＩＲＳＴ カメラ', 'myfirst_article'], ['Insta 20', 'myfirst_article']
  ]) {
    assert.ok(find(query).some(item => item.href.split(/[?#]/)[0] === slug + '.html'), query);
  }
  assert.equal(find(' 　').length, items.length);
  assert.equal(find('おむつ 住宅ローン').length, 0);
  assert.equal(find('.*').length, 0, 'Search terms are literal');
  assert.ok(api.matches(api.index('見守り', '/myfirst_article.html?x=1#insta20-gift'), api.terms('カメラ')));
}

check(search);
const context = {window: {}};
vm.runInNewContext(read('assets/home-search.js'), context);
check(context.window.KMSearch);
console.log('Homepage search passed: ' + items.length + ' entries, CommonJS and browser globals.');
