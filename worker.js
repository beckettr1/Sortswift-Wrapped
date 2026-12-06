// Cloudflare Worker: serves TCGplayer card images with CORS so SortSwift Wrapped
// can draw them into the share image. Only product images are allowed.
// Use: https://YOUR-WORKER.workers.dev/123456  (123456 = TCGplayer product id)

const ALLOWED_ORIGINS = [
  'https://beckettr1.github.io',
  // 'https://wrapped.brassandboard.com',
];

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    const cors = { 'Access-Control-Allow-Origin': allow, 'Vary': 'Origin' };

    if (request.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET' } });
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors });

    const id = new URL(request.url).pathname.slice(1);
    if (!/^\d{1,9}$/.test(id)) return new Response('Not found', { status: 404, headers: cors });

    const cache = caches.default;
    const key = new Request(`https://cache.local/${id}`);
    let res = await cache.match(key);
    if (!res) {
      const up = await fetch(`https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`, { cf: { cacheTtl: 604800 } });
      if (!up.ok) return new Response('Not found', { status: 404, headers: cors });
      res = new Response(up.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800' } });
      ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  },
};
