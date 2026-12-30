// Parsetool API proxy for api.snapwc.com (visitor cookie + encrypted parse relay).
const API = 'https://api.snapwc.com'

// 下载代理：把解析返回的外链（googlevideo / tiktokcdn / …）改为经 Cloudflare 边缘转发，
// 解决国内直连被墙 + 链接绑定解析出口 IP 的问题。
const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i

function isPrivateHost(host) {
  const h = String(host || '').toLowerCase()
  if (!h) return true
  if (PRIVATE_HOST.test(h)) return true
  if (h.startsWith('[') || h.includes(':')) return true // IPv6 literal：直接拒绝
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m) {
    const p = m.slice(1).map(Number)
    if (p.some(n => n > 255)) return true
    if (p[0] === 0 || p[0] === 10 || p[0] === 127) return true
    if (p[0] === 169 && p[1] === 254) return true
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true
    if (p[0] === 192 && p[1] === 168) return true
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true
  }
  return false
}

function dlHeaders(upstreamRes, name) {
  const h = new Headers({ ...CORS, 'Cache-Control': 'no-store' })
  const keep = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']
  for (const k of keep) {
    const v = upstreamRes.headers.get(k)
    if (v) h.set(k, v)
  }
  const safeName = String(name || '').replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 120) || 'file'
  h.set('Content-Disposition', `attachment; filename="${safeName.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(safeName)}`)
  return h
}

async function handleDownload(request, url) {
  const target = url.searchParams.get('url') || ''
  let u
  try { u = new URL(target) } catch { return json({ error: 'bad_url' }, 400) }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return json({ error: 'bad_url' }, 400)
  if (isPrivateHost(u.hostname)) return json({ error: 'bad_url' }, 400)

  const headers = { 'User-Agent': UA, 'Accept': '*/*' }
  const range = request.headers.get('range')
  if (range) headers.Range = range
  const ref = url.searchParams.get('ref')
  if (ref) { try { headers.Referer = new URL(ref).origin + '/' } catch {} }
  const name = url.searchParams.get('name') || decodeURIComponent((u.pathname.split('/').pop() || 'file'))

  let upstream
  try {
    upstream = await fetch(u.toString(), { method: 'GET', headers, redirect: 'follow' })
  } catch (error) {
    return json({ error: 'download_failed', message: String(error) }, 502)
  }
  if (upstream.status >= 400) {
    return json({ error: 'upstream_' + upstream.status, message: 'Upstream responded ' + upstream.status }, 502)
  }
  return new Response(upstream.body, { status: upstream.status, headers: dlHeaders(upstream, name) })
}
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
        let res
        for (let attempt = 0; ; attempt++) {
          try {
            res = await fetch(API + '/api.parser/parse', {
              method: 'POST', headers: baseHeaders(locale, jar), body: JSON.stringify(payload),
            })
            break
          } catch (err) {
            if (attempt >= 1) throw err
            await new Promise(r => setTimeout(r, 400))
          }
        }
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
    if (request.method === 'GET' && url.pathname === '/api/dl') return handleDownload(request, url)
    if (url.pathname === '/api/health') return json({ ok: true })
    return json({ error: 'not_found' }, 404)
  },
}
