const COMMENT_MAX_LEN = 80;
const COMMENT_NAME_MAX_LEN = 50;
const FAQ_QUESTION_MAX = 200;
const FAQ_ANSWER_MAX = 2000;
const FAQ_CATEGORY_MAX = 20;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders
    }
  });
}

function getEnv(env, key, fallback = '') {
  const value = env?.[key];
  return value == null || value === '' ? fallback : String(value);
}

function requireAdmin(request, env) {
  const token = getEnv(env, 'ADMIN_TOKEN', 'secret-admin-token-123');
  const auth = request.headers.get('Authorization') || '';
  return auth === `Bearer ${token}`;
}

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function baseSignatures(env) {
  return Number(getEnv(env, 'BASE_SIGNATURES', '50')) || 50;
}

function isMissingNewsColumn(error) {
  return /no such column:\s*news_consent/i.test(String(error && (error.message || error)));
}

async function readSignatures(env) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, name, email, agreed, news_consent, created_at FROM signatures ORDER BY datetime(created_at) DESC'
    ).all();
    return results || [];
  } catch (error) {
    if (!isMissingNewsColumn(error)) throw error;
    const { results } = await env.DB.prepare(
      'SELECT id, name, email, agreed, created_at FROM signatures ORDER BY datetime(created_at) DESC'
    ).all();
    return (results || []).map((row) => ({ ...row, news_consent: null }));
  }
}

async function insertSignature(env, name, email, agreed, newsConsent) {
  try {
    await env.DB.prepare(
      'INSERT INTO signatures (name, email, agreed, news_consent) VALUES (?, ?, ?, ?)'
    ).bind(name, email, agreed, newsConsent).run();
  } catch (error) {
    if (!isMissingNewsColumn(error)) throw error;
    await env.DB.prepare(
      'INSERT INTO signatures (name, email, agreed) VALUES (?, ?, ?)'
    ).bind(name, email, agreed).run();
  }
}

// ---------- Media (press / video / etc) ----------
const MEDIA_TYPES = ['article', 'video', 'etc'];
const MEDIA_LIMITS = { outlet: 50, title: 200, summary: 500, reporter: 50, url: 1000, image: 1000 };

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function toMedia(row) {
  return {
    id: row.id,
    type: row.type,
    outlet: row.outlet,
    title: row.title,
    summary: row.summary || '',
    url: row.url,
    image: row.image || '',
    reporter: row.reporter || '',
    date: row.published_at,
    featured: !!row.featured
  };
}

// Merge `body` over `base` and validate. Returns { error } or { value }.
function parseMediaInput(body, base) {
  const pick = (key) => (Object.prototype.hasOwnProperty.call(body, key) ? body[key] : base[key]);
  const str = (key) => {
    const v = pick(key);
    return typeof v === 'string' ? v.trim() : '';
  };

  const type = str('type') || 'article';
  const outlet = str('outlet');
  const title = str('title');
  const summary = str('summary');
  const url = str('url');
  const image = str('image');
  const reporter = str('reporter');
  const date = str('date');
  const featuredRaw = pick('featured');
  const featured = featuredRaw === true || featuredRaw === 1 || featuredRaw === '1';

  if (!MEDIA_TYPES.includes(type)) return { error: '유형이 올바르지 않습니다.' };
  if (!outlet) return { error: '매체명을 입력해주세요.' };
  if (!title) return { error: '제목을 입력해주세요.' };
  if (!url) return { error: '원문 주소를 입력해주세요.' };
  if (!isHttpUrl(url)) return { error: '원문 주소는 http(s):// 로 시작해야 합니다.' };
  if (image && !isHttpUrl(image)) return { error: '썸네일 주소는 http(s):// 로 시작해야 합니다.' };
  if (!isValidDate(date)) return { error: '발행일을 YYYY-MM-DD 형식으로 입력해주세요.' };

  const labels = { outlet: '매체명', title: '제목', summary: '요약', reporter: '기자명', url: '원문 주소', image: '썸네일 주소' };
  const lengths = { outlet, title, summary, reporter, url, image };
  for (const [key, max] of Object.entries(MEDIA_LIMITS)) {
    if (lengths[key].length > max) return { error: `${labels[key]}은(는) ${max}자 이내로 입력해주세요.` };
  }

  return { value: { type, outlet, title, summary, url, image, reporter, date, featured: featured ? 1 : 0 } };
}

function decodeEntities(text) {
  return String(text)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function isBlockedHost(hostname) {
  const h = hostname.toLowerCase();
  return (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h === '[::1]'
  );
}

// Read Open Graph metadata from a page so the admin can auto-fill the form.
async function fetchMediaPreview(pageUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DarumsaekBot/1.0)',
        Accept: 'text/html,application/xhtml+xml'
      }
    });
    if (!res.ok) return { error: `원문 페이지를 불러오지 못했습니다. (HTTP ${res.status})` };
    const html = (await res.text()).slice(0, 300000);

    const meta = {};
    for (const tag of html.match(/<meta\s[^>]*>/gi) || []) {
      const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag);
      const content = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      if (!key || !content) continue;
      const k = key[1].toLowerCase();
      if (!(k in meta)) meta[k] = decodeEntities(content[1] ?? content[2] ?? '').trim();
    }

    const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const title = meta['og:title'] || meta['twitter:title'] || (titleTag ? decodeEntities(titleTag[1]).trim() : '');

    let image = meta['og:image'] || meta['twitter:image'] || '';
    if (image) {
      try { image = new URL(image, res.url || pageUrl).toString(); } catch { image = ''; }
    }

    const published = meta['article:published_time'] || meta['og:article:published_time'] || meta['pubdate'] || '';
    const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(published);
    const author = meta['article:author'] || meta['author'] || '';

    const host = new URL(pageUrl).hostname;
    const isVideo = /^video/i.test(meta['og:type'] || '') || /(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/.test(host);

    return {
      preview: {
        title,
        outlet: meta['og:site_name'] || host.replace(/^www\./, ''),
        image,
        reporter: isHttpUrl(author) ? '' : author,
        date: dateMatch ? dateMatch[1] : '',
        type: isVideo ? 'video' : 'article'
      }
    };
  } catch (error) {
    return { error: error?.name === 'AbortError' ? '원문 페이지 응답이 늦어 불러오지 못했습니다.' : '원문 페이지를 불러오지 못했습니다.' };
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const parts = []
    .concat(params.path || [])
    .filter(Boolean)
    .map(String);
  const route = parts.join('/');

  try {
    if (!env.DB) {
      return json({ error: 'D1 database binding missing' }, 500);
    }

    // GET /api/health
    if (route === 'health' && method === 'GET') {
      await env.DB.prepare('SELECT 1 AS ok').first();
      return json({ ok: true, db: 'd1', time: new Date().toISOString() });
    }

    // POST /api/admin/login
    if (route === 'admin/login' && method === 'POST') {
      const body = await readBody(request);
      const adminId = getEnv(env, 'ADMIN_ID', 'admin');
      const adminPw = getEnv(env, 'ADMIN_PW', 'smartsave!');
      const adminToken = getEnv(env, 'ADMIN_TOKEN', 'secret-admin-token-123');
      if (body.id === adminId && body.password === adminPw) {
        return json({ success: true, token: adminToken });
      }
      return json({ success: false, error: '아이디 또는 비밀번호가 일치하지 않습니다.' }, 401);
    }

    // GET /api/signatures/count
    if (route === 'signatures/count' && method === 'GET') {
      const row = await env.DB.prepare('SELECT COUNT(*) AS count FROM signatures').first();
      return json({ count: baseSignatures(env) + (Number(row?.count) || 0) });
    }

    // GET /api/signatures (admin)
    if (route === 'signatures' && method === 'GET') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      return json(await readSignatures(env));
    }

    // POST /api/signatures
    if (route === 'signatures' && method === 'POST') {
      const body = await readBody(request);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim() : null;
      const agreed = body.agreed === true ? 1 : 0;
      const newsConsent = body.newsConsent === true ? 1 : 0;
      if (!name) return json({ error: '성함을 입력해주세요.' }, 400);
      if (!agreed) return json({ error: '개인정보 수집·이용 동의가 필요합니다.' }, 400);

      if (email) {
        const existing = await env.DB.prepare('SELECT id FROM signatures WHERE email = ?').bind(email).first();
        if (existing) return json({ error: '이미 서명에 참여한 이메일입니다.' }, 409);
      }

      await insertSignature(env, name, email, agreed, newsConsent);

      const row = await env.DB.prepare('SELECT COUNT(*) AS count FROM signatures').first();
      return json(
        { message: 'Signature recorded successfully', count: baseSignatures(env) + (Number(row?.count) || 0) },
        201
      );
    }

    // DELETE /api/signatures/:id
    if (parts[0] === 'signatures' && parts.length === 2 && method === 'DELETE') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const id = Number(parts[1]);
      const result = await env.DB.prepare('DELETE FROM signatures WHERE id = ?').bind(id).run();
      if (!result.meta?.changes) return json({ error: 'Signature not found' }, 404);
      return json({ success: true });
    }

    // GET /api/faq  &  GET /api/admin/faq
    if ((route === 'faq' || route === 'admin/faq') && method === 'GET') {
      if (route === 'admin/faq' && !requireAdmin(request, env)) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const { results } = await env.DB.prepare(
        'SELECT id, category, question, answer, sources FROM faq ORDER BY id ASC'
      ).all();
      const items = (results || []).map((row) => ({
        ...row,
        sources: (() => {
          try { return JSON.parse(row.sources || '[]'); } catch { return []; }
        })()
      }));
      return json(items);
    }

    // POST /api/admin/faq
    if (route === 'admin/faq' && method === 'POST') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const body = await readBody(request);
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
      if (!category) return json({ error: '카테고리를 입력해주세요.' }, 400);
      if (!question) return json({ error: '질문을 입력해주세요.' }, 400);
      if (!answer) return json({ error: '답변을 입력해주세요.' }, 400);
      if (category.length > FAQ_CATEGORY_MAX) {
        return json({ error: `카테고리는 ${FAQ_CATEGORY_MAX}자 이내로 입력해주세요.` }, 400);
      }
      if (question.length > FAQ_QUESTION_MAX) {
        return json({ error: `질문은 ${FAQ_QUESTION_MAX}자 이내로 입력해주세요.` }, 400);
      }
      if (answer.length > FAQ_ANSWER_MAX) {
        return json({ error: `답변은 ${FAQ_ANSWER_MAX}자 이내로 입력해주세요.` }, 400);
      }

      const result = await env.DB.prepare(
        'INSERT INTO faq (category, question, answer, sources) VALUES (?, ?, ?, ?)'
      ).bind(category, question, answer, '[]').run();

      return json({
        id: result.meta.last_row_id,
        category,
        question,
        answer,
        sources: []
      }, 201);
    }

    // DELETE /api/admin/faq/:id
    if (parts[0] === 'admin' && parts[1] === 'faq' && parts.length === 3 && method === 'DELETE') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const id = Number(parts[2]);
      const result = await env.DB.prepare('DELETE FROM faq WHERE id = ?').bind(id).run();
      if (!result.meta?.changes) return json({ error: 'FAQ not found' }, 404);
      return json({ success: true });
    }

    // GET /api/comments
    if (route === 'comments' && method === 'GET') {
      const url = new URL(request.url);
      const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10) || 50, 100);
      const { results } = await env.DB.prepare(
        'SELECT id, name, message, likes, created_at FROM support_comments ORDER BY datetime(created_at) DESC LIMIT ?'
      ).bind(limit).all();
      return json(results || []);
    }

    // POST /api/comments
    if (route === 'comments' && method === 'POST') {
      const body = await readBody(request);
      let name = typeof body.name === 'string' ? body.name.trim() : '';
      let message = typeof body.message === 'string' ? body.message.trim().replace(/\s+/g, ' ') : '';
      if (!name) return json({ error: '닉네임을 입력해주세요.' }, 400);
      if (!message) return json({ error: '지지 한마디를 입력해주세요.' }, 400);
      if (name.length > COMMENT_NAME_MAX_LEN) {
        return json({ error: `닉네임은 ${COMMENT_NAME_MAX_LEN}자 이내로 입력해주세요.` }, 400);
      }
      if (message.length > COMMENT_MAX_LEN) {
        return json({ error: `지지 한마디는 ${COMMENT_MAX_LEN}자 이내로 입력해주세요.` }, 400);
      }
      if (message.includes('\n') || message.includes('\r')) {
        return json({ error: '한 줄로만 작성해주세요.' }, 400);
      }

      const result = await env.DB.prepare(
        'INSERT INTO support_comments (name, message, likes) VALUES (?, ?, 0)'
      ).bind(name, message).run();

      return json({
        id: result.meta.last_row_id,
        name,
        message,
        likes: 0,
        created_at: new Date().toISOString()
      }, 201);
    }

    // POST /api/comments/:id/like
    if (parts[0] === 'comments' && parts.length === 3 && parts[2] === 'like' && method === 'POST') {
      const id = Number(parts[1]);
      const result = await env.DB.prepare(
        'UPDATE support_comments SET likes = likes + 1 WHERE id = ?'
      ).bind(id).run();
      if (!result.meta?.changes) return json({ error: 'Comment not found' }, 404);
      const row = await env.DB.prepare('SELECT id, likes FROM support_comments WHERE id = ?').bind(id).first();
      return json(row);
    }

    // DELETE /api/comments/:id
    if (parts[0] === 'comments' && parts.length === 2 && method === 'DELETE') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const id = Number(parts[1]);
      const result = await env.DB.prepare('DELETE FROM support_comments WHERE id = ?').bind(id).run();
      if (!result.meta?.changes) return json({ error: 'Comment not found' }, 404);
      return json({ success: true });
    }

    // GET /api/media  (public; ?featured=1 → home page items only)
    if (route === 'media' && method === 'GET') {
      const url = new URL(request.url);
      const onlyFeatured = url.searchParams.get('featured') === '1';
      const { results } = await env.DB.prepare(
        `SELECT id, type, outlet, title, summary, url, image, reporter, published_at, featured
         FROM media ${onlyFeatured ? 'WHERE featured = 1' : ''}
         ORDER BY published_at DESC, id DESC`
      ).all();
      return json((results || []).map(toMedia));
    }

    // POST /api/admin/media/preview  { url }
    if (route === 'admin/media/preview' && method === 'POST') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const body = await readBody(request);
      const target = typeof body.url === 'string' ? body.url.trim() : '';
      if (!isHttpUrl(target) || isBlockedHost(new URL(target).hostname)) {
        return json({ error: '올바른 http(s) 주소를 입력해주세요.' }, 400);
      }
      const result = await fetchMediaPreview(target);
      if (result.error) return json({ error: result.error }, 502);
      return json(result.preview);
    }

    // POST /api/admin/media
    if (route === 'admin/media' && method === 'POST') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const body = await readBody(request);
      const parsed = parseMediaInput(body, { type: 'article', date: new Date().toISOString().slice(0, 10) });
      if (parsed.error) return json({ error: parsed.error }, 400);
      const v = parsed.value;

      const dup = await env.DB.prepare('SELECT id FROM media WHERE url = ?').bind(v.url).first();
      if (dup) return json({ error: '이미 등록된 원문 주소입니다.' }, 409);

      const result = await env.DB.prepare(
        `INSERT INTO media (type, outlet, title, summary, url, image, reporter, published_at, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(v.type, v.outlet, v.title, v.summary, v.url, v.image, v.reporter, v.date, v.featured).run();

      return json(toMedia({ id: result.meta.last_row_id, ...v, published_at: v.date }), 201);
    }

    // PUT|PATCH /api/admin/media/:id  (partial update allowed, e.g. { featured: true })
    if (parts[0] === 'admin' && parts[1] === 'media' && parts.length === 3 && (method === 'PUT' || method === 'PATCH')) {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const id = Number(parts[2]);
      const current = await env.DB.prepare(
        'SELECT id, type, outlet, title, summary, url, image, reporter, published_at, featured FROM media WHERE id = ?'
      ).bind(id).first();
      if (!current) return json({ error: 'Media not found' }, 404);

      const body = await readBody(request);
      const parsed = parseMediaInput(body, toMedia(current));
      if (parsed.error) return json({ error: parsed.error }, 400);
      const v = parsed.value;

      const dup = await env.DB.prepare('SELECT id FROM media WHERE url = ? AND id != ?').bind(v.url, id).first();
      if (dup) return json({ error: '이미 등록된 원문 주소입니다.' }, 409);

      await env.DB.prepare(
        `UPDATE media SET type = ?, outlet = ?, title = ?, summary = ?, url = ?, image = ?,
                reporter = ?, published_at = ?, featured = ? WHERE id = ?`
      ).bind(v.type, v.outlet, v.title, v.summary, v.url, v.image, v.reporter, v.date, v.featured, id).run();

      return json(toMedia({ id, ...v, published_at: v.date }));
    }

    // DELETE /api/admin/media/:id
    if (parts[0] === 'admin' && parts[1] === 'media' && parts.length === 3 && method === 'DELETE') {
      if (!requireAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
      const id = Number(parts[2]);
      const result = await env.DB.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
      if (!result.meta?.changes) return json({ error: 'Media not found' }, 404);
      return json({ success: true });
    }

    return json({ error: 'Not found', route }, 404);
  } catch (error) {
    console.error('API error:', error);
    return json({ error: 'Internal server error', detail: String(error?.message || error) }, 500);
  }
}
