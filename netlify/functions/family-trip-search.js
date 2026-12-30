const https = require('https');

const SOURCE_DOCS = {
  rakuten: 'https://webservice.rakuten.co.jp/documentation/simple-hotel-search',
  rakutenKeyword: 'https://webservice.rakuten.co.jp/documentation/keyword-hotel-search',
  rakutenVacant: 'https://webservice.rakuten.co.jp/documentation/vacant-hotel-search',
  hotpepper: 'https://webservice.recruit.co.jp/doc/hotpepper/reference.html',
  googlePlaces: 'https://developers.google.com/maps/documentation/places/web-service/text-search'
};

const FUNCTION_VERSION = '2026-12-31-stay-links';
const SEARCH_TRANSPORT = 'json-post-v1';
const MAX_SEARCH_BYTES = 16 * 1024;

const GEO_POINTS = [
  {tokens: ['東京ディズニー', '舞浜', '浦安'], lat: 35.6329, lng: 139.8804},
  {tokens: ['札幌', '大通', 'すすきの', '札幌駅'], lat: 43.0618, lng: 141.3545},
  {tokens: ['定山渓'], lat: 42.9661, lng: 141.1628},
  {tokens: ['小樽', '余市'], lat: 43.1907, lng: 140.9947},
  {tokens: ['函館', '湯の川'], lat: 41.7687, lng: 140.7288},
  {tokens: ['富良野'], lat: 43.3422, lng: 142.3832},
  {tokens: ['美瑛'], lat: 43.5883, lng: 142.4671},
  {tokens: ['旭川'], lat: 43.7706, lng: 142.3650},
  {tokens: ['ニセコ'], lat: 42.8047, lng: 140.6874},
  {tokens: ['洞爺湖'], lat: 42.5656, lng: 140.8171},
  {tokens: ['登別'], lat: 42.4521, lng: 141.1791},
  {tokens: ['帯広', '十勝'], lat: 42.9239, lng: 143.1961},
  {tokens: ['釧路', '阿寒'], lat: 42.9849, lng: 144.3818},
  {tokens: ['知床', '斜里', '羅臼'], lat: 44.0761, lng: 145.1245},
  {tokens: ['網走', '北見'], lat: 44.0206, lng: 144.2735},
  {tokens: ['那覇'], lat: 26.2124, lng: 127.6792},
  {tokens: ['恩納村'], lat: 26.4975, lng: 127.8532},
  {tokens: ['名護', '本部'], lat: 26.5915, lng: 127.9773},
  {tokens: ['石垣島'], lat: 24.3407, lng: 124.1556},
  {tokens: ['宮古島'], lat: 24.8056, lng: 125.2811},
  {tokens: ['東京', '銀座', '新宿', '渋谷', '品川', '上野', '浅草'], lat: 35.6812, lng: 139.7671},
  {tokens: ['横浜', 'みなとみらい'], lat: 35.4662, lng: 139.6227},
  {tokens: ['箱根'], lat: 35.2324, lng: 139.1069},
  {tokens: ['千葉', '幕張'], lat: 35.6074, lng: 140.1065},
  {tokens: ['大宮', 'さいたま'], lat: 35.9060, lng: 139.6239},
  {tokens: ['軽井沢'], lat: 36.3483, lng: 138.6355},
  {tokens: ['長野'], lat: 36.6486, lng: 138.1948},
  {tokens: ['松本'], lat: 36.2380, lng: 137.9720},
  {tokens: ['白馬'], lat: 36.6982, lng: 137.8619},
  {tokens: ['河口湖'], lat: 35.4980, lng: 138.7680},
  {tokens: ['金沢'], lat: 36.5613, lng: 136.6562},
  {tokens: ['富山'], lat: 36.6953, lng: 137.2113},
  {tokens: ['福井'], lat: 36.0641, lng: 136.2195},
  {tokens: ['名古屋'], lat: 35.1709, lng: 136.8815},
  {tokens: ['伊勢', '志摩'], lat: 34.4875, lng: 136.7093},
  {tokens: ['静岡', '浜松'], lat: 34.9756, lng: 138.3828},
  {tokens: ['熱海', '伊豆'], lat: 35.0958, lng: 139.0718},
  {tokens: ['高山', '下呂'], lat: 36.1408, lng: 137.2522},
  {tokens: ['大阪'], lat: 34.7025, lng: 135.4959},
  {tokens: ['京都'], lat: 35.0116, lng: 135.7681},
  {tokens: ['神戸'], lat: 34.6901, lng: 135.1955},
  {tokens: ['奈良'], lat: 34.6851, lng: 135.8048},
  {tokens: ['白浜'], lat: 33.6782, lng: 135.3481},
  {tokens: ['淡路島'], lat: 34.3428, lng: 134.8950},
  {tokens: ['広島', '宮島'], lat: 34.3853, lng: 132.4553},
  {tokens: ['岡山', '倉敷'], lat: 34.6618, lng: 133.9350},
  {tokens: ['松江', '出雲'], lat: 35.4644, lng: 133.0639},
  {tokens: ['高松', '小豆島'], lat: 34.3428, lng: 134.0466},
  {tokens: ['松山', '道後'], lat: 33.8392, lng: 132.7657},
  {tokens: ['高知'], lat: 33.5597, lng: 133.5311},
  {tokens: ['福岡', '博多'], lat: 33.5902, lng: 130.4207},
  {tokens: ['長崎'], lat: 32.7503, lng: 129.8779},
  {tokens: ['熊本', '阿蘇'], lat: 32.8031, lng: 130.7079},
  {tokens: ['別府', '湯布院'], lat: 33.2796, lng: 131.5004},
  {tokens: ['鹿児島'], lat: 31.5966, lng: 130.5571},
  {tokens: ['北海道'], lat: 43.0642, lng: 141.3469},
  {tokens: ['東北'], lat: 38.2600, lng: 140.8820},
  {tokens: ['関東'], lat: 35.6812, lng: 139.7671},
  {tokens: ['甲信越'], lat: 36.6486, lng: 138.1948},
  {tokens: ['北陸'], lat: 36.5613, lng: 136.6562},
  {tokens: ['東海'], lat: 35.1709, lng: 136.8815},
  {tokens: ['関西'], lat: 34.7025, lng: 135.4959},
  {tokens: ['中国地方'], lat: 34.3853, lng: 132.4553},
  {tokens: ['四国'], lat: 34.3428, lng: 134.0466},
  {tokens: ['九州'], lat: 33.5902, lng: 130.4207},
  {tokens: ['沖縄'], lat: 26.2124, lng: 127.6792}
];

const privacyHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Search-Transport': SEARCH_TRANSPORT,
  'Access-Control-Expose-Headers': 'X-Search-Transport'
};

const json = (statusCode, body, origin) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    ...privacyHeaders,
    ...corsHeaders(origin)
  },
  body: JSON.stringify(body)
});

const corsHeaders = origin => {
  const extra = (process.env.FAMILY_API_ALLOWED_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean);
  const allowed = new Set([
    'https://kaz-mio.com',
    'https://bespoke-twilight-56d54d.netlify.app',
    'https://regal-platypus-193128.netlify.app',
    'http://localhost:8888',
    'http://localhost:3000',
    ...extra
  ]);
  return allowed.has(origin)
    ? {'Access-Control-Allow-Origin': origin, 'Vary': 'Origin'}
    : {'Vary': 'Origin'};
};

// Cloudflare supplies a stream. Netlify supplies a string, sometimes base64 encoded.
async function readSearchBody(event) {
  if (event.body?.getReader) {
    const reader = event.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let body = '';
    try {
      while (true) {
        const {value, done} = await reader.read();
        if (done) return body + decoder.decode();
        size += value.byteLength;
        if (size > MAX_SEARCH_BYTES) {
          await reader.cancel();
          return null;
        }
        body += decoder.decode(value, {stream: true});
      }
    } finally {
      reader.releaseLock();
    }
  }
  const raw = event.body || '';
  const encoding = event.isBase64Encoded ? 'base64' : 'utf8';
  if (Buffer.byteLength(raw, encoding) > MAX_SEARCH_BYTES) return null;
  return event.isBase64Encoded ? Buffer.from(raw, encoding).toString('utf8') : raw;
}

exports.handler = async event => {
  const origin = event.headers?.origin || event.headers?.Origin || '';
  const method = event.httpMethod || 'GET';
  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        ...privacyHeaders,
        ...corsHeaders(origin),
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Accept'
      },
      body: ''
    };
  }

  let params = event.queryStringParameters || {};
  if (method === 'POST') {
    const contentType = event.headers?.['content-type'] || event.headers?.['Content-Type'] || '';
    if (contentType.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json(415, {ok: false, message: 'Expected JSON.'}, origin);
    }
    try {
      const raw = await readSearchBody(event);
      if (raw === null) return json(413, {ok: false, message: 'Search request too large.'}, origin);
      params = JSON.parse(raw);
    } catch {
      return json(400, {ok: false, message: 'Invalid JSON.'}, origin);
    }
    if (!['food', 'stay'].includes(params?.type) ||
        Object.values(params).some(value => !['string', 'number'].includes(typeof value))) {
      return json(400, {ok: false, message: 'Invalid search parameters.'}, origin);
    }
  } else if (method !== 'GET') {
    return json(405, {ok: false, message: 'Method not allowed.'}, origin);
  }

  try {
    const type = params.type === 'food' ? 'food' : 'stay';
    const q = cleanText(params.q, 140);
    const destination = cleanText(params.destination, 80);
    const conditions = cleanText(params.conditions, 180).split(',').map(v => v.trim()).filter(Boolean).slice(0, 12);
    const context = {type, q, destination, conditions, params};
    const providers = type === 'food'
      ? await Promise.all([searchHotpepper(context), searchGooglePlaces(context)])
      : await Promise.all([searchRakuten(context), searchGooglePlaces(context)]);
    const items = providers
      .flatMap(provider => provider.items || [])
      .sort((a, b) => Number(b.score || 0) - Number(a.score || 0))
      .slice(0, type === 'food' ? 8 : 10);

    return json(200, {
      ok: true,
      type,
      generatedAt: new Date().toISOString(),
      functionVersion: FUNCTION_VERSION,
      searchTransport: method === 'POST' ? SEARCH_TRANSPORT : 'get',
      configured: providers.some(provider => provider.configured),
      providers,
      items,
      sourceDocs: SOURCE_DOCS
    }, origin);
  } catch {
    return json(500, {ok: false, message: 'family-trip-search failed'}, origin);
  }
};

async function searchRakuten(context) {
  const appId = process.env.RAKUTEN_APP_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  if (!appId || !accessKey) return providerNotice('楽天トラベル', false, 'RAKUTEN_APP_ID and RAKUTEN_ACCESS_KEY are not configured.');

  const geo = findGeo(context);
  if (!geo) return providerNotice('楽天トラベル', true, 'No supported destination coordinate was found.');

  const rakutenReferer = rakutenRequestReferer();
  const rakutenHeaders = {
    accessKey,
    Referer: rakutenReferer,
    Origin: rakutenReferer.replace(/\/$/, '')
  };
  const stayDates = rakutenStayDates(context);
  let preface = '';
  if (stayDates) {
    try {
      const vacantItems = await searchRakutenVacant(context, appId, rakutenHeaders, geo, stayDates);
      if (vacantItems.length) {
        return {
          name: '楽天トラベル',
          configured: true,
          items: vacantItems,
          message: `楽天トラベル空室検索から${vacantItems.length}件取得しました。`,
          source: SOURCE_DOCS.rakutenVacant
        };
      }
      preface = '楽天トラベル空室検索は0件でした。施設検索に切り替えました。';
    } catch (error) {
      preface = `楽天トラベル空室検索は取得できませんでした。施設検索に切り替えました。(${safeError(error)})`;
    }
  }
  const params = new URLSearchParams({
    applicationId: appId,
    format: 'json',
    formatVersion: '2',
    latitude: String(geo.lat),
    longitude: String(geo.lng),
    datumType: '1',
    searchRadius: '3',
    hits: '6',
    responseType: 'middle',
    hotelThumbnailSize: '2'
  });
  if (process.env.RAKUTEN_AFFILIATE_ID) params.set('affiliateId', process.env.RAKUTEN_AFFILIATE_ID);
  applyRakutenSqueeze(params, context);

  try {
    const data = await fetchJsonWithHttps(`https://openapi.rakuten.co.jp/engine/api/Travel/SimpleHotelSearch/20170426?${params.toString()}`, {
      headers: rakutenHeaders
    });
    const apiError = rakutenApiError(data);
    if (apiError) return providerNotice('楽天トラベル', true, apiError);
    const hotels = Array.isArray(data.hotels) ? data.hotels : [];
    let items = hotels.map(entry => normalizeRakuten(entry, context)).filter(Boolean);
    let keywordCount = 0;
    if (!items.length) {
      const keywordItems = await searchRakutenByKeyword(context, appId, rakutenHeaders);
      keywordCount = keywordItems.rawCount;
      if (keywordItems.message) return providerNotice('楽天トラベル', true, keywordItems.message);
      if (!keywordItems.items.length && keywordCount) {
        return providerNotice('楽天トラベル', true, `楽天から${keywordCount}件取得しましたが、表示用データに変換できませんでした。`);
      }
      if (!keywordItems.items.length) {
        return providerNotice('楽天トラベル', true, '楽天検索は0件でした。');
      }
      items = keywordItems.items;
    }
    const message = hotels.length || keywordCount
      ? compact([preface, `楽天から${items.length}件取得しました。`]).join(' ')
      : '';
    return {name: '楽天トラベル', configured: true, items, message, source: SOURCE_DOCS.rakuten};
  } catch (error) {
    return providerNotice('楽天トラベル', true, safeError(error));
  }
}

async function searchRakutenVacant(context, appId, headers, geo, stayDates) {
  const params = new URLSearchParams({
    applicationId: appId,
    format: 'json',
    formatVersion: '2',
    latitude: String(geo.lat),
    longitude: String(geo.lng),
    datumType: '1',
    searchRadius: '3',
    hits: '8',
    page: '1',
    searchPattern: '0',
    responseType: 'middle',
    hotelThumbnailSize: '2',
    sort: 'standard',
    checkinDate: stayDates.checkin,
    checkoutDate: stayDates.checkout,
    adultNum: String(stayDates.adults),
    roomNum: '1'
  });
  applyRakutenChildParams(params, context, stayDates.children);
  applyRakutenSqueeze(params, context);
  if (process.env.RAKUTEN_AFFILIATE_ID) params.set('affiliateId', process.env.RAKUTEN_AFFILIATE_ID);
  const data = await fetchJsonWithHttps(`https://openapi.rakuten.co.jp/engine/api/Travel/VacantHotelSearch/20170426?${params.toString()}`, {
    headers
  });
  const apiError = rakutenApiError(data);
  if (apiError) throw new Error(apiError);
  const hotels = Array.isArray(data.hotels) ? data.hotels : [];
  return hotels.map(entry => normalizeRakuten(entry, context, {available: true})).filter(Boolean);
}

async function searchRakutenByKeyword(context, appId, headers) {
  const params = new URLSearchParams({
    applicationId: appId,
    format: 'json',
    formatVersion: '2',
    keyword: rakutenKeyword(context),
    hits: '6',
    responseType: 'middle',
    hotelThumbnailSize: '2'
  });
  if (process.env.RAKUTEN_AFFILIATE_ID) params.set('affiliateId', process.env.RAKUTEN_AFFILIATE_ID);
  const data = await fetchJsonWithHttps(`https://openapi.rakuten.co.jp/engine/api/Travel/KeywordHotelSearch/20170426?${params.toString()}`, {
    headers
  });
  const apiError = rakutenApiError(data);
  if (apiError) return {items: [], rawCount: 0, message: apiError};
  const hotels = Array.isArray(data.hotels) ? data.hotels : [];
  return {
    items: hotels.map(entry => normalizeRakuten(entry, context)).filter(Boolean),
    rawCount: hotels.length,
    message: ''
  };
}

async function searchHotpepper(context) {
  const key = process.env.HOTPEPPER_API_KEY;
  if (!key) return providerNotice('ホットペッパー', false, 'HOTPEPPER_API_KEY is not configured.');

  const geo = findGeo(context);
  const base = new URLSearchParams({
    key,
    format: 'json',
    count: '8',
    order: '4',
    child: '1'
  });
  if (geo) {
    base.set('lat', String(geo.lat));
    base.set('lng', String(geo.lng));
    base.set('range', '5');
  } else {
    base.set('keyword', compact([context.destination, '子連れ']).join(' ') || context.q || '子連れ');
  }
  if (hasAny(context.conditions, ['個室'])) base.set('private_room', '1');
  if (hasAny(context.conditions, ['座敷'])) base.set('tatami', '1');
  if (hasAny(context.conditions, ['禁煙'])) base.set('non_smoking', '1');
  if (hasAny(context.conditions, ['駐車場'])) base.set('parking', '1');
  if (context.q.includes('ランチ') || context.q.includes('昼')) base.set('lunch', '1');

  try {
    const data = await hotpepperRequest(base);
    let shops = data.results?.shop || [];
    if (!shops.length) {
      const loose = new URLSearchParams({key, format: 'json', count: '8', order: '4', child: '1'});
      if (geo) {
        loose.set('lat', String(geo.lat));
        loose.set('lng', String(geo.lng));
        loose.set('range', '5');
      } else {
        loose.set('keyword', context.destination || '子連れ');
      }
      shops = (await hotpepperRequest(loose)).results?.shop || [];
    }
    const items = shops.map(shop => normalizeHotpepper(shop, context)).filter(Boolean);
    return {name: 'ホットペッパー', configured: true, items, source: SOURCE_DOCS.hotpepper};
  } catch (error) {
    return providerNotice('ホットペッパー', true, safeError(error));
  }
}

function hotpepperRequest(params) {
  return fetchJson(`https://webservice.recruit.co.jp/hotpepper/gourmet/v1/?${params.toString()}`);
}

async function searchGooglePlaces(context) {
  const key = cleanText(process.env.GOOGLE_PLACES_API_KEY, 120);
  if (!key) return providerNotice('Google Places', false, '');

  const geo = findGeo(context);
  const isFood = context.type === 'food';
  const body = {
    textQuery: googlePlacesQuery(context, isFood),
    languageCode: 'ja',
    regionCode: 'JP',
    pageSize: isFood ? 6 : 5,
    includedType: isFood ? 'restaurant' : 'lodging',
    strictTypeFiltering: true,
    rankPreference: 'RELEVANCE'
  };
  if (geo) {
    body.locationBias = {
      circle: {
        center: {latitude: geo.lat, longitude: geo.lng},
        radius: isFood ? 5000 : 10000
      }
    };
  }

  try {
    const data = await fetchJson('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.googleMapsUri,places.primaryTypeDisplayName,places.rating,places.userRatingCount,places.priceLevel,places.editorialSummary,places.location'
      },
      body: JSON.stringify(body)
    });
    const items = (Array.isArray(data.places) ? data.places : [])
      .map(place => normalizeGooglePlace(place, context, isFood))
      .filter(Boolean);
    return {
      name: 'Google Places',
      configured: true,
      items,
      message: items.length ? `Google Placesから${items.length}件取得しました。` : 'Google Placesは0件でした。',
      source: SOURCE_DOCS.googlePlaces
    };
  } catch (error) {
    return providerNotice('Google Places', true, safeError(error));
  }
}

function normalizeRakuten(entry, context, options = {}) {
  const parts = Array.isArray(entry?.hotel)
    ? entry.hotel
    : Array.isArray(entry)
      ? entry
      : [entry?.hotel || entry].filter(Boolean);
  const basic = findPart(parts, 'hotelBasicInfo') || entry?.hotelBasicInfo || {};
  const rating = findPart(parts, 'hotelRatingInfo') || {};
  const reserve = findPart(parts, 'hotelReserveInfo') || {};
  const room = findPart(parts, 'roomBasicInfo') || {};
  const charge = findPart(parts, 'dailyCharge') || {};
  if (!basic.hotelName) return null;
  const price = Number(charge.total || charge.rakutenCharge || basic.hotelMinCharge || 0);
  const reserveCount = Number(reserve.reserveRecordCount || 0);
  const reserveUrl = room.reserveUrl || basic.planListUrl || basic.hotelInformationUrl || basic.reviewUrl;
  return scoreItem({
    provider: '楽天トラベル',
    title: basic.hotelName,
    url: reserveUrl,
    image: basic.hotelThumbnailUrl || basic.hotelImageUrl,
    lat: normalizeCoordinate(basic.latitude, 'lat'),
    lng: normalizeCoordinate(basic.longitude, 'lng'),
    price: price ? `${price.toLocaleString('ja-JP')}円から` : '',
    address: compact([basic.address1, basic.address2]).join(''),
    access: basic.access || '',
    tags: compact([
      options.available || reserveCount ? '空室候補あり' : '',
      reserveCount ? `予約候補 ${reserveCount}件` : '',
      basic.nearestStation ? `${basic.nearestStation}周辺` : '',
      basic.parkingInformation ? '駐車場情報あり' : '',
      room.roomName ? cleanText(room.roomName, 24) : '',
      String(room.withBreakfastFlag || '') === '1' ? '朝食あり' : '',
      String(room.withDinnerFlag || '') === '1' ? '夕食あり' : '',
      rating.reviewAverage ? `評価 ${rating.reviewAverage}` : ''
    ]).slice(0, 4),
    meta: compact([
      price ? `${price.toLocaleString('ja-JP')}円から` : '',
      room.planName,
      basic.access,
      basic.parkingInformation
    ]).join(' / ')
  }, context, '楽天トラベル');
}

function normalizeHotpepper(shop, context) {
  return scoreItem({
    provider: 'ホットペッパー',
    title: shop.name,
    url: shop.urls?.pc,
    image: shop.photo?.pc?.m || shop.photo?.pc?.l,
    lat: normalizeCoordinate(shop.lat, 'lat'),
    lng: normalizeCoordinate(shop.lng, 'lng'),
    price: shop.budget?.average || shop.budget?.name || '',
    address: shop.address,
    access: shop.access,
    meta: compact([
      shop.budget?.average || shop.budget?.name,
      shop.access,
      shop.open
    ]).join(' / '),
    tags: compact([
      shop.private_room ? `個室 ${shop.private_room}` : '',
      shop.tatami ? `座敷 ${shop.tatami}` : '',
      shop.non_smoking ? `禁煙 ${shop.non_smoking}` : '',
      shop.parking ? `駐車場 ${shop.parking}` : '',
      shop.child ? shop.child : ''
    ]).slice(0, 5)
  }, context, 'ホットペッパー');
}

function normalizeGooglePlace(place, context, isFood) {
  const name = place.displayName?.text;
  if (!name) return null;
  const rating = Number(place.rating || 0);
  const ratingCount = Number(place.userRatingCount || 0);
  const typeName = place.primaryTypeDisplayName?.text || (isFood ? '飲食店' : '宿泊施設');
  return scoreItem({
    provider: 'Google Places',
    title: name,
    url: place.googleMapsUri,
    image: '',
    lat: normalizeCoordinate(place.location?.latitude, 'lat'),
    lng: normalizeCoordinate(place.location?.longitude, 'lng'),
    price: googlePriceText(place.priceLevel),
    address: place.formattedAddress,
    access: '',
    meta: compact([
      rating ? `Google評価 ${rating}${ratingCount ? ` (${ratingCount}件)` : ''}` : '',
      googlePriceText(place.priceLevel),
      place.formattedAddress,
      place.editorialSummary?.text
    ]).join(' / '),
    tags: compact([
      typeName,
      rating ? `評価 ${rating}` : '',
      ratingCount ? `口コミ ${ratingCount}件` : '',
      isFood ? '地図で確認' : '周辺確認'
    ]).slice(0, 4)
  }, context, 'Google Places');
}

function scoreItem(item, context, provider) {
  const text = [
    item.title, item.meta, item.address, item.access,
    ...(item.tags || [])
  ].join(' ');
  const matches = context.conditions.filter(condition => hasToken(text, condition)).length;
  const providerBonus = provider === 'ホットペッパー' && hasToken(text, 'お子様') ? 8 : provider === 'Google Places' ? 3 : 0;
  const score = Math.min(99, 52 + matches * 8 + providerBonus + (item.image ? 5 : 0) + (item.url ? 4 : 0));
  return {
    provider,
    title: cleanText(item.title, 80),
    url: item.url || '',
    image: item.image || '',
    lat: normalizeCoordinate(item.lat, 'lat'),
    lng: normalizeCoordinate(item.lng, 'lng'),
    price: item.price || '',
    address: cleanText(item.address, 120),
    access: cleanText(item.access, 140),
    meta: cleanText(item.meta || compact([item.price, item.address, item.access]).join(' / '), 180),
    tags: (item.tags || []).map(tag => cleanText(tag, 24)).filter(Boolean).slice(0, 5),
    score,
    label: `適合 ${score}`
  };
}

function findGeo(context) {
  const requested = requestedGeo(context);
  if (requested) return requested;
  const text = `${context.destination} ${context.q}`;
  return GEO_POINTS.find(point => point.tokens.some(token => text.includes(token)));
}

function requestedGeo(context) {
  const lat = normalizeCoordinate(context.params.lat, 'lat');
  const lng = normalizeCoordinate(context.params.lng, 'lng');
  if (lat === null || lng === null) return null;
  // Only round the visitor's location. Preserve hotel and restaurant map markers.
  return {lat: Number(lat.toFixed(2)), lng: Number(lng.toFixed(2))};
}

function rakutenRequestReferer() {
  const baseUrl = process.env.RAKUTEN_REFERER || process.env.URL || 'https://bespoke-twilight-56d54d.netlify.app';
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

function rakutenKeyword(context) {
  const text = cleanText(`${context.destination} ${context.q}`, 80);
  const regionFallbacks = [
    ['北海道', '札幌'],
    ['東北', '仙台'],
    ['関東', '東京'],
    ['甲信越', '長野'],
    ['北陸', '金沢'],
    ['東海', '名古屋'],
    ['関西', '大阪'],
    ['中国地方', '広島'],
    ['四国', '高松'],
    ['九州', '福岡'],
    ['沖縄', '那覇']
  ];
  const fallback = regionFallbacks.find(([token]) => text.includes(token));
  if (fallback) return fallback[1];
  return text.split(/\s+/).filter(Boolean).slice(0, 2).join(' ') || '東京';
}

function rakutenStayDates(context) {
  const checkin = cleanText(context.params.checkin, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkin)) return null;
  const date = new Date(`${checkin}T00:00:00+09:00`);
  if (Number.isNaN(date.getTime())) return null;
  const nights = clampNumber(context.params.nights, 1, 1, 14);
  const checkout = addDateDays(checkin, nights);
  return {
    checkin,
    checkout,
    nights,
    adults: clampNumber(context.params.adults, 2, 1, 10),
    children: clampNumber(context.params.children, 0, 0, 10),
    childAge: cleanText(context.params.childAge, 40)
  };
}

function applyRakutenChildParams(params, context, children) {
  if (!children) return;
  const childAge = cleanText(context.params.childAge, 40);
  if (childAge.includes('小学生')) {
    params.set('lowClassNum', String(children));
    return;
  }
  if (childAge.includes('3歳') || childAge.includes('4歳') || childAge.includes('5歳')) {
    params.set('infantWithMBNum', String(children));
    return;
  }
  if (childAge.includes('0歳') || childAge.includes('1歳') || childAge.includes('2歳')) {
    params.set('infantWithoutMBNum', String(children));
  }
}

function applyRakutenSqueeze(params, context) {
  const squeeze = [];
  if (hasAny(context.conditions, ['禁煙'])) squeeze.push('kinen');
  if (hasAny(context.conditions, ['温泉', '貸切風呂', '家族風呂'])) squeeze.push('onsen');
  if (hasAny(context.conditions, ['大浴場', '洗い場付き風呂'])) squeeze.push('daiyoku');
  if (squeeze.length) params.set('squeezeCondition', [...new Set(squeeze)].join(','));
}

function googlePlacesQuery(context, isFood) {
  return compact([
    context.destination,
    context.q,
    isFood ? '子連れ レストラン' : '子連れ ホテル 宿',
    context.conditions.slice(0, 4).join(' ')
  ]).join(' ');
}

function googlePriceText(priceLevel) {
  const labels = {
    PRICE_LEVEL_FREE: '無料',
    PRICE_LEVEL_INEXPENSIVE: '低価格',
    PRICE_LEVEL_MODERATE: '中価格帯',
    PRICE_LEVEL_EXPENSIVE: '高価格帯',
    PRICE_LEVEL_VERY_EXPENSIVE: 'かなり高価格帯'
  };
  return labels[priceLevel] || '';
}

function normalizeCoordinate(value, kind) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num)) return null;
  const limit = kind === 'lng' ? 180 : 90;
  if (Math.abs(num) <= limit) return num;
  const sign = num < 0 ? -1 : 1;
  const abs = Math.abs(num);
  const seconds = abs / 3600;
  if (seconds <= limit) return Number((sign * seconds).toFixed(6));
  const degrees = Math.floor(abs / 10000);
  const minutes = Math.floor((abs - degrees * 10000) / 100);
  const restSeconds = abs - degrees * 10000 - minutes * 100;
  const decimal = degrees + minutes / 60 + restSeconds / 3600;
  if (minutes < 60 && restSeconds < 60 && decimal <= limit) return Number((sign * decimal).toFixed(6));
  return null;
}

function addDateDays(value, days) {
  const date = new Date(`${value}T00:00:00+09:00`);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clampNumber(value, fallback, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

async function fetchJson(url, options = {}) {
  const res = await fetchWithTimeout(url, options);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return JSON.parse(text);
}

async function fetchJsonWithHttps(url, options = {}) {
  const text = await fetchTextWithHttps(url, options);
  return JSON.parse(text);
}

function fetchTextWithHttps(url, options = {}) {
  const headers = {
    'User-Agent': 'KAZ-MIO-family-trip-search/1.0',
    ...(options.headers || {})
  };
  return new Promise((resolve, reject) => {
    const req = https.get(url, {headers, timeout: 8500}, res => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', chunk => {
        text += chunk;
      });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        resolve(text);
      });
    });
    req.on('timeout', () => {
      req.destroy(new Error('request timeout'));
    });
    req.on('error', reject);
  });
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  const headers = options.headers || {};
  try {
    return await fetch(url, {
      method: options.method || 'GET',
      // Do not forward API keys on redirects. Both callers reject non-2xx results.
      redirect: 'manual',
      signal: controller.signal,
      referrer: options.referrer,
      body: options.body,
      headers: {
        'User-Agent': 'KAZ-MIO-family-trip-search/1.0',
        ...headers
      }
    });
  } finally {
    clearTimeout(timer);
  }
}

function findPart(parts, key) {
  for (const part of parts) {
    if (part && part[key]) return part[key];
  }
  return null;
}

function rakutenApiError(data) {
  if (!data || typeof data !== 'object') return '楽天APIの応答を読み取れませんでした。';
  if (data.error || data.error_description) {
    return '楽天トラベルの検索結果を取得できませんでした。';
  }
  if (data.statusCode && data.message) {
    return '楽天トラベルの検索結果を取得できませんでした。';
  }
  return '';
}

function cleanText(value, max = 100) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function compact(values) {
  return values.map(value => cleanText(value, 160)).filter(Boolean);
}

function hasAny(values, needles) {
  const text = values.join(' ');
  return needles.some(needle => text.includes(needle));
}

function hasToken(text, token) {
  const normalized = String(text || '');
  return String(token || '').split(/\s+/).filter(Boolean).some(part => normalized.includes(part));
}

function providerNotice(name, configured, message) {
  return {name, configured, items: [], message};
}

function safeError(error) {
  // Upstream error strings can include keys, coordinates, and the full query URL.
  return error?.name === 'AbortError' ? '検索がタイムアウトしました。' : '検索結果を取得できませんでした。';
}
