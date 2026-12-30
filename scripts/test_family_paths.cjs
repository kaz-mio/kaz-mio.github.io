'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const home = read('index.html');
const opts = [...home.matchAll(/data-topic="(\w+)" aria-pressed="(true|false)" aria-controls="([^"]+)"/g)];
assert.deepEqual(opts.map(m => m[1]), ['quick', 'school', 'trip', 'house']);
for (const [, topic, pressed, panels] of opts) {
  assert.equal(pressed === 'true', topic === 'quick');
  for (const id of panels.split(' ')) {
    const tag = home.match(new RegExp('<[^>]+id="' + id + '"[^>]*>'))?.[0];
    assert.ok(tag?.includes('data-path="' + topic + '"'), id);
    assert.equal(tag.includes(' hidden'), topic !== 'quick', id);
  }
}
const shortcuts = home.match(/<nav class="film-shortcuts"[\s\S]*?<\/nav>/)[0];
assert.match(shortcuts, /school_prep_checklist\.html#prep-start/);
assert.equal((shortcuts.match(/href=/g) || []).length, 3);
const paths = [...home.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-placement="(?:film_shortcut|path_\w+)"[^>]*>/g)];
assert.equal(paths.length, 15);
for (const [, dest] of paths) {
  const [file, id] = dest.split('#');
  assert.match(file, /^[\w-]+\.html$/);
  const page = read(file);
  if (id) assert.ok(page.includes('id="' + id + '"'), dest);
}
for (const [file, offer, host, pixel] of [
  ['kids_size_check.html','bebe_online_store','px.a8.net','www18.a8.net'],
  ['family_trip_meal_guide.html','tabirai_rental','af.moshimo.com','i.moshimo.com']
]) {
  const source = read(file);
  const i = source.indexOf('data-affiliate-offer="' + offer + '"');
  assert.ok(i > 0, file);
  assert.match(source.slice(0, i), /PR｜[^<]+アフィリエイト広告/);
  const block = source.slice(i).split(/<\/(?:aside|section)>/)[0];
  const link = block.match(/<a href="([^"]+)" rel="nofollow"[^>]*>/);
  const img = block.match(/<img [^>]*src="([^"]+)"/);
  assert.ok(link && img && block.indexOf('PR') >= 0 && block.indexOf('PR') < link.index, offer);
  const toUrl = value => new URL(value, 'https://kaz-mio.com/');
  assert.equal(toUrl(link[1]).hostname, host);
  assert.equal(toUrl(img[1]).hostname, pixel);
  assert.ok(toUrl(link[1]).search);
  assert.equal(toUrl(link[1]).search, toUrl(img[1]).search);
}
assert.match(read('family_stay_search.html'), /family_trip_meal_guide\.html#stay-transport/);
assert.match(read('family_trip_meal_guide.html'), /id="stay-transport"/);
console.log('PASS: 4 topic groups, 15 destinations, affiliate disclosures & tracking pairs (offline).');
