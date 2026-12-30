// Parsetool API proxy for api.snapwc.com (visitor cookie + encrypted parse relay).
const API = 'https://api.snapwc.com'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

let session = { jar: '', at: 0 }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } })
}

function baseHeaders(locale, jar) {
  const h = {
    'Content-Type': 'application/json',
    'User-Agent': UA,
    'Origin': 'https://snapwc.com',
    'Referer': 'https://snapwc.com/',
    'X-Locale': locale || 'zh-CN',
  }
  if (jar) h.Cookie = jar
  return h
}

function mergeCookies(jar, res) {
  const map = new Map()
  for (const part of String(jar || '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0) map.set(part.slice(0, i).trim(), part.slice(i + 1).trim())
  }
  let list = []
  try {
    if (typeof res.headers.getSetCookie === 'function') list = res.headers.getSetCookie()
  } catch {}
  if (!list.length) {
    const one = res.headers.get('set-cookie')
    if (one) list = [one]
  }
  for (const c of list) {
    const kv = String(c).split(';')[0]
    const i = kv.indexOf('=')
    if (i > 0) map.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim())
  }
  return [...map].map(([k, v]) => k + '=' + v).join('; ')
}

async function initSession(locale) {
  const res = await fetch(API + '/api.visitor/init', { method: 'POST', headers: baseHeaders(locale, ''), body: '{}' })
  const jar = mergeCookies('', res)
  await res.text()
  if (jar) session = { jar, at: Date.now() }
  return jar
}

export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

    if (request.method === 'POST' && url.pathname === '/api/parse') {
      let body
      try { body = await request.json() } catch { return json({ error: 'bad_request' }, 400) }
      const target = typeof body.url === 'string' ? body.url : ''
      const payload = body.payload
      const locale = typeof body.locale === 'string' ? body.locale : 'zh-CN'
      if (!target || !payload || typeof payload !== 'object') return json({ error: 'bad_request' }, 400)
      try {
        let jar = session.jar
        if (!jar || Date.now() - session.at > 20 * 60 * 1000) jar = await initSession(locale)
        let res = await fetch(API + '/api.parser/parse', {
          method: 'POST', headers: baseHeaders(locale, jar), body: JSON.stringify(payload),
        })
        if (res.status === 401 || res.status === 403) {
          jar = await initSession(locale)
          res = await fetch(API + '/api.parser/parse', { method: 'POST', headers: baseHeaders(locale, jar), body: JSON.stringify(payload) })
        }
        const text = await res.text()
        return new Response(text, { status: res.status, headers: { 'Content-Type': res.headers.get('content-type') || 'application/json', ...CORS } })
      } catch (error) {
        return json({ error: 'proxy_failed', message: String(error) }, 502)
      }
    }
    if (url.pathname === '/api/health') return json({ ok: true })
    return json({ error: 'not_found' }, 404)
  },
}
