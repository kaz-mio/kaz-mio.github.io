// Offline only. No live credentials, locations, or provider requests.
import assert from 'node:assert/strict';
import https from 'node:https';
import test from 'node:test';

process.env = Object.create(null);
const calls = [];
https.get = () => { throw new Error('Unexpected request'); };
globalThis.fetch = async (url, options) => {
  calls.push({url: new URL(url), options});
  if (new URL(url).hostname === 'places.googleapis.com') {
    return Response.json({places: [{displayName: {text: '架空の候補'}, location: {latitude: 34.56789, longitude: 135.12345}}]});
  }
  throw new Error('mock-search-value / mock-upstream-error');
};

const {default: worker} = await import('../cloudflare/family-trip-search-worker.mjs');
const {handler} = await import('../netlify/functions/family-trip-search.js');
const origin = 'https://kaz-mio.com';
const endpoint = 'https://api.example.test/search';
const headers = {origin, 'content-type': 'application/json; charset=utf-8'};
const fields = {type: 'food', q: 'mock-search-value', lat: '34.56789', lng: '135.12345'};
const body = JSON.stringify(fields);
const invoke = options => worker.fetch(new Request(endpoint, options), {});
const assertPrivate = response => assert.match(response.headers.get('cache-control'), /\bno-store\b/);

test('Worker preflight is bodyless and permits the JSON request from the site', async () => {
  const res = await invoke({method: 'OPTIONS', headers: {origin, 'access-control-request-method': 'POST'}});
  assert.equal(res.status, 204);
  assert.equal(res.body, null);
  assertPrivate(res);
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
  assert.match(res.headers.get('access-control-allow-methods'), /POST/);
  assert.match(res.headers.get('access-control-allow-headers'), /Content-Type/i);
});

test('GET remains usable without exposing an unrelated preview origin', async () => {
  const res = await worker.fetch(new Request(endpoint + '?type=food', {
    headers: {origin: 'https://example-unrelated.netlify.app'}
  }), {});
  assert.equal(res.status, 200);
  assertPrivate(res);
  assert.equal(res.headers.has('access-control-allow-origin'), false);
  assert.equal((await res.json()).type, 'food');
  assert.equal(calls.length, 0);
});

test('Netlify handles UTF-8 and base64 JSON and ignores URL parameters for POST', async () => {
  for (const encoded of [false, true]) {
    const requestBody = JSON.stringify({type: 'stay', destination: '北海道'});
    const res = await handler({
      httpMethod: 'POST', headers, queryStringParameters: {type: 'food'},
      body: encoded ? Buffer.from(requestBody).toString('base64') : requestBody,
      isBase64Encoded: encoded
    });
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['Cache-Control'], /no-store/);
    assert.equal(JSON.parse(res.body).type, 'stay');
    assert.equal(JSON.parse(res.body).searchTransport, 'json-post-v1');
    assert.ok(!res.body.includes('北海道'));
  }
});

test('Invalid payloads fail without echoing or forwarding the input', async () => {
  for (const [status, requestBody, type] of [
    [400, 'mock-search-value'], [400, 'null'], [400, JSON.stringify({type: 'food', q: {}})],
    [413, '大'.repeat(6000)], [415, body, 'text/plain']
  ]) {
    const res = await invoke({method: 'POST', headers: type ? {origin, 'content-type': type} : headers, body: requestBody});
    assert.equal(res.status, status);
    assertPrivate(res);
    assert.doesNotMatch(await res.text(), /mock-search-value/);
  }
  assert.equal((await invoke({method: 'PUT', headers})).status, 405);
  assert.equal(calls.length, 0);
});

test('Visitor location is rounded, markers stay precise and optional failures are private', async () => {
  const env = {HOTPEPPER_API_KEY: 'fake-provider', GOOGLE_PLACES_API_KEY: 'fake-map', JALAN_API_KEY: '1234'};
  const res = await worker.fetch(new Request(endpoint, {method: 'POST', headers, body}), env);
  assert.equal(res.status, 200);
  assertPrivate(res);
  const result = await res.json();
  assert.equal(result.searchTransport, 'json-post-v1');
  assert.equal(result.type, 'food');
  assert.equal(result.items[0].lat, 34.56789);
  assert.equal(result.items[0].lng, 135.12345);
  assert.doesNotMatch(JSON.stringify(result), /mock-search-value|mock-upstream-error|fake-provider|fake-map/);
  const restaurant = calls.find(call => call.url.hostname === 'webservice.recruit.co.jp');
  assert.equal(restaurant.url.searchParams.get('lat'), '34.57');
  assert.equal(restaurant.url.searchParams.get('lng'), '135.12');
  const places = calls.find(call => call.url.hostname === 'places.googleapis.com');
  assert.deepEqual(JSON.parse(places.options.body).locationBias.circle.center, {latitude: 34.57, longitude: 135.12});
  const stay = await invoke({method: 'POST', headers, body: JSON.stringify({type: 'stay', destination: '札幌'})});
  const stayResult = await stay.json();
  assert.equal(stayResult.items.length, 1);
  assert.doesNotMatch(JSON.stringify(stayResult), /じゃらん|jalan/i);
  assert.ok(!calls.some(call => call.url.hostname.endsWith('.jalan.net')));
  for (const call of calls) {
    assert.equal(call.url.protocol, 'https:');
    assert.equal(call.options.redirect, 'manual');
  }
});

test('An old Jalan binding cannot send searches or produce provider notices', async () => {
  for (const key of ['12345678', 'not-a-jalan-key']) {
    const before = calls.length;
    const response = await worker.fetch(new Request(endpoint, {
      method: 'POST', headers, body: JSON.stringify({type: 'stay', destination: '札幌'})
    }), {JALAN_API_KEY: key});
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.ok(result.providers.some(p => p.name === '楽天トラベル'));
    assert.doesNotMatch(JSON.stringify(result), /じゃらん|jalan/i);
    assert.ok(calls.slice(before).every(call => !call.url.hostname.endsWith('.jalan.net')));
  }
});
