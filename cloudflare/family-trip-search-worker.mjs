import netlifyFunction from '../netlify/functions/family-trip-search.js';

const handler = netlifyFunction.handler;
const ENV_KEYS = [
  'FAMILY_API_ALLOWED_ORIGINS',
  'GOOGLE_PLACES_API_KEY',
  'HOTPEPPER_API_KEY',
  'JALAN_API_KEY',
  'RAKUTEN_ACCESS_KEY',
  'RAKUTEN_AFFILIATE_ID',
  'RAKUTEN_APP_ID',
  'RAKUTEN_REFERER',
  'URL'
];

export default {
  async fetch(request, env) {
    syncProcessEnv(env);

    const result = await handler({
      httpMethod: request.method,
      headers: {
        origin: request.headers.get('origin'),
        'content-type': request.headers.get('content-type')
      },
      body: request.method === 'POST' ? request.body : null,
      queryStringParameters: request.method === 'GET'
        ? Object.fromEntries(new URL(request.url).searchParams)
        : {}
    });

    return new Response(result.statusCode === 204 || request.method === 'HEAD' ? null : result.body, {
      status: result.statusCode || 200,
      headers: result.headers || {}
    });
  }
};

function syncProcessEnv(env) {
  if (typeof process === 'undefined' || !process.env || !env) return;
  for (const key of ENV_KEYS) {
    if (env[key] !== undefined) {
      process.env[key] = String(env[key]);
    }
  }
  process.env.URL ||= 'https://kaz-mio.com';
  process.env.RAKUTEN_REFERER ||= 'https://kaz-mio.com';
}
