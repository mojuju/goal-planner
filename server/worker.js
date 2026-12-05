// Goal Planner — AI server (Cloudflare Worker)
// Keeps your Anthropic API key secret, searches for product photos, and proxies images
// so the app can save them as the goal photo.
//
// Endpoints
//   POST /ai        { messages, max_tokens }      -> Anthropic Messages API response
//   GET  /images?q= laptop lenovo legion 5        -> { images: [{ url, thumb, source }] }
//   GET  /fetch?url=https://...jpg                -> the image bytes (images only)
//
// Pick the AI company with the AI_PROVIDER var in wrangler.toml: "anthropic" (Claude), "openai" (ChatGPT) or "gemini" (Google).
// The app never knows which one you use — every answer comes back in the same shape.
//
// Secrets (set with `npx wrangler secret put NAME`) — only the one for your provider is needed:
//   ANTHROPIC_API_KEY  or  OPENAI_API_KEY  or  GEMINI_API_KEY
//   GOOGLE_API_KEY + GOOGLE_CX   optional, exact product photos (Google Programmable Search, image search on)
//   PEXELS_KEY         optional, fallback stock photos
// Vars (wrangler.toml): ALLOWED_ORIGINS, AI_PROVIDER, MODEL

const MAX_BODY = 6_000_000;      // ~6 MB (a receipt photo is well under this)
const MAX_IMAGE = 8_000_000;     // 8 MB

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes('*') || allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': okOrigin ? origin || '*' : 'null',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    if (!okOrigin) return json({ error: 'origin not allowed' }, 403, cors);

    try {
      if (url.pathname === '/ai' && req.method === 'POST') {
        const len = +req.headers.get('content-length') || 0;
        if (len > MAX_BODY) return json({ error: 'too large' }, 413, cors);
        const text = await req.text();
        if (text.length > MAX_BODY) return json({ error: 'too large' }, 413, cors);
        let body; try { body = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400, cors); }
        const messages = Array.isArray(body.messages) ? body.messages.slice(-4) : null;
        if (!messages || !messages.length) return json({ error: 'bad request' }, 400, cors);
        const maxTokens = Math.min(+body.max_tokens || 900, 1200);
        const out = await askAI(env, messages, maxTokens);
        return json(out.body, out.status, cors);
      }

      if (url.pathname === '/images' && req.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
        if (!q) return json({ images: [] }, 200, cors);
        let images = [];
        if (env.GOOGLE_API_KEY && env.GOOGLE_CX) {
          const g = await fetch('https://www.googleapis.com/customsearch/v1?searchType=image&num=6&safe=active&imgSize=large&key=' +
            encodeURIComponent(env.GOOGLE_API_KEY) + '&cx=' + encodeURIComponent(env.GOOGLE_CX) + '&q=' + encodeURIComponent(q));
          if (g.ok) { const j = await g.json(); images = (j.items || []).filter(i => /^https:\/\//.test(i.link)).map(i => ({ url: i.link, thumb: (i.image && i.image.thumbnailLink) || i.link, source: i.displayLink || '' })); }
        }
        if (!images.length && env.PEXELS_KEY) {
          const p = await fetch('https://api.pexels.com/v1/search?per_page=6&query=' + encodeURIComponent(q), { headers: { Authorization: env.PEXELS_KEY } });
          if (p.ok) { const j = await p.json(); images = (j.photos || []).map(x => ({ url: x.src.large, thumb: x.src.medium, source: 'Pexels' })); }
        }
        return json({ images }, 200, { ...cors, 'cache-control': 'public, max-age=3600' });
      }

      if (url.pathname === '/fetch' && req.method === 'GET') {
        const target = url.searchParams.get('url') || '';
        let t; try { t = new URL(target); } catch { return json({ error: 'bad url' }, 400, cors); }
        if (t.protocol !== 'https:') return json({ error: 'https only' }, 400, cors);
        const r = await fetch(t.toString(), { headers: { 'User-Agent': 'Mozilla/5.0 (GoalPlanner image fetch)', 'Accept': 'image/*' }, redirect: 'follow', cf: { cacheTtl: 86400, cacheEverything: true } });
        const type = (r.headers.get('content-type') || '').split(';')[0].trim();
        if (!r.ok || !/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return json({ error: 'not an image' }, 415, cors);
        if ((+r.headers.get('content-length') || 0) > MAX_IMAGE) return json({ error: 'too large' }, 413, cors);
        const buf = await r.arrayBuffer();
        if (buf.byteLength > MAX_IMAGE) return json({ error: 'too large' }, 413, cors);
        return new Response(buf, { headers: { ...cors, 'content-type': type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
      }

      return json({ ok: true, service: 'goal-planner-ai' }, 200, cors);
    } catch (e) {
      return json({ error: 'server error' }, 500, cors);
    }
  },
};

// ---- AI providers: input is Anthropic-style messages, output is always { content: [{ type: 'text', text }] } ----
const PARTS = m => typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : (Array.isArray(m.content) ? m.content : []);

async function askAI(env, messages, maxTokens) {
  const provider = (env.AI_PROVIDER || 'anthropic').toLowerCase();
  const fail = (status, error) => ({ status, body: { error } });
  const ok = text => ({ status: 200, body: { content: [{ type: 'text', text: text || '' }] } });

  if (provider === 'anthropic') {
    if (!env.ANTHROPIC_API_KEY) return fail(500, 'server has no ANTHROPIC_API_KEY');
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.MODEL || 'claude-haiku-5-5', max_tokens: maxTokens, messages }),
    });
    if (!r.ok) return fail(r.status, 'ai error');
    const j = await r.json();
    return ok((j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''));
  }

  if (provider === 'openai') {
    if (!env.OPENAI_API_KEY) return fail(500, 'server has no OPENAI_API_KEY');
    const msgs = messages.map(m => ({ role: m.role, content: PARTS(m).map(p => p.type === 'image'
      ? { type: 'image_url', image_url: { url: 'data:' + p.source.media_type + ';base64,' + p.source.data } }
      : { type: 'text', text: p.text || '' }) }));
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'authorization': 'Bearer ' + env.OPENAI_API_KEY },
      body: JSON.stringify({ model: env.MODEL || 'gpt-4o-mini', max_completion_tokens: maxTokens, messages: msgs }),
    });
    if (!r.ok) return fail(r.status, 'ai error');
    const j = await r.json();
    return ok(j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '');
  }

  if (provider === 'gemini') {
    if (!env.GEMINI_API_KEY) return fail(500, 'server has no GEMINI_API_KEY');
    const contents = messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: PARTS(m).map(p => p.type === 'image'
      ? { inline_data: { mime_type: p.source.media_type, data: p.source.data } }
      : { text: p.text || '' }) }));
    const model = env.MODEL || 'gemini-2.5-flash';
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: maxTokens } }),
    });
    if (!r.ok) return fail(r.status, 'ai error');
    const j = await r.json();
    const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    return ok(parts.map(p => p.text || '').join(''));
  }

  return fail(500, 'unknown AI_PROVIDER');
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'content-type': 'application/json' } });
}
