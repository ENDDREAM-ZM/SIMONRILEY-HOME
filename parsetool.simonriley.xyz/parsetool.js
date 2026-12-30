// Parsetool — 多平台链接解析下载（SnapWC 解析接口）。
import { encryptRequest, decryptResponse } from './parsetool-crypto.js'

const API_BASE = 'https://parsetool-api.simonriley.xyz'

const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]

// ---------------------------------------------------------------------------
// platforms

const PLATFORMS = [
  { key: 'youtube', name: 'YouTube', zh: 'YouTube 油管视频与字幕下载器', en: 'YouTube Video & Subtitle Downloader' },
  { key: 'tiktok', name: 'TikTok', zh: 'TikTok/抖音无水印视频下载器', en: 'TikTok Downloader (No Watermark)' },
  { key: 'twitter', name: 'X (Twitter)', zh: 'X（Twitter）视频下载器', en: 'X (Twitter) Video Downloader' },
  { key: 'instagram', name: 'Instagram', zh: 'Instagram 下载器', en: 'Instagram Downloader' },
  { key: 'facebook', name: 'Facebook', zh: 'Facebook 视频下载器', en: 'Facebook Video Downloader' },
  { key: 'dailymotion', name: 'Dailymotion', zh: 'Dailymotion 视频下载器', en: 'Dailymotion Downloader' },
  { key: 'reddit', name: 'Reddit', zh: 'Reddit 视频下载器', en: 'Reddit Video Downloader' },
  { key: 'pinterest', name: 'Pinterest', zh: 'Pinterest 视频图片下载器', en: 'Pinterest Downloader' },
  { key: 'threads', name: 'Threads', zh: 'Threads 视频下载器', en: 'Threads Video Downloader' },
  { key: 'soundcloud', name: 'SoundCloud', zh: 'SoundCloud 音频下载器', en: 'SoundCloud Downloader' },
  { key: 'vk', name: 'VK', zh: 'VK 视频音乐下载器', en: 'VK Video & Music Downloader' },
  { key: 'okru', name: 'OK.ru', zh: 'OK.ru 视频下载器', en: 'OK.ru Video Downloader' },
  { key: 'bilibili', name: 'Bilibili', zh: '哔哩哔哩视频下载器', en: 'Bilibili Video Downloader' },
  { key: 'xiaohongshu', name: 'Xiaohongshu', zh: '小红书无水印下载器', en: 'Xiaohongshu Downloader' },
  { key: 'suno', name: 'Suno', zh: 'Suno AI 音乐下载器', en: 'Suno AI Music Downloader' },
  { key: 'sites', name: '', zh: '粘贴链接下载其它网站', en: 'Paste a Link for Other Sites' },
]

const PATTERNS = [
  [/youtu\.be|youtube\.com|youtube-nocookie\.com/i, 'youtube'],
  [/tiktok\.com|douyin\.com|iesdouyin\.com/i, 'tiktok'],
  [/twitter\.com|x\.com|t\.co/i, 'twitter'],
  [/instagram\.com|instagr\.am/i, 'instagram'],
  [/facebook\.com|fb\.watch|fb\.com/i, 'facebook'],
  [/dailymotion\.com|dai\.ly/i, 'dailymotion'],
  [/reddit\.com|redd\.it/i, 'reddit'],
  [/pinterest\.|pin\.it/i, 'pinterest'],
  [/threads\.com|threads\.net/i, 'threads'],
  [/soundcloud\.com/i, 'soundcloud'],
  [/vk\.com|vk\.ru|vkontakte/i, 'vk'],
  [/ok\.ru|odnoklassniki/i, 'okru'],
  [/bilibili\.com|b23\.tv|bili2233/i, 'bilibili'],
  [/xiaohongshu\.com|xhslink\.com/i, 'xiaohongshu'],
  [/suno\.com|suno\.ai/i, 'suno'],
]

function detectPlatform(url) {
  for (const [re, key] of PATTERNS) if (re.test(url)) return key
  return 'sites'
}

function platformOf(key) { return PLATFORMS.find(p => p.key === key) || null }

function currentPlatformKey() {
  const seg = decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || '')
  return platformOf(seg) ? seg : ''
}

// ---------------------------------------------------------------------------
// i18n

const I18N = {
  zh: {
    'nav.home': '首页',
    'hero.title': '在线免费视频、字幕和图片下载器，支持10000+网站',
    'hero.sub': '只需粘贴视频链接，即可获取高清视频、字幕和图片下载链接',
    'hero.placeholder': '在此处粘贴链接或分享文本',
    'hero.submit': '获取下载链接',
    'hero.supported': '支持 YouTube、TikTok、X (Twitter)、Instagram、Facebook 等全球主流网站。',
    'status.parsing': '正在解析…',
    'status.failed': '解析失败，请稍后再试。',
    'status.invalid': '请输入有效的链接或包含链接的分享文本。',
    'status.pasted': '已粘贴',
    'status.empty-clipboard': '剪贴板里没有内容。',
    'result.title': '下载链接已生成',
    'result.sub': '选择需要的文件、格式或清晰度，然后点击下载。',
    'result.images': '图片',
    'result.video': '视频',
    'result.videoOnly': '视频（无声音）',
    'result.audio': '音频',
    'result.subtitles': '字幕',
    'result.download': '下载',
    'result.unknownSize': '未知大小',
    'result.copyDescription': '复制文案',
    'result.copied': '已复制',
    'result.downloadCover': '下载封面图片',
    'result.views': '观看',
    'result.likes': '点赞',
    'result.reposts': '转发',
    'result.comments': '评论',
    'result.empty': '没有找到可下载的内容。',
    'howto.title': '如何使用',
    'howto.step1Title': '1. 复制链接',
    'howto.step1Desc': '复制您想下载的内容链接或分享文本',
    'howto.step2Title': '2. 粘贴链接',
    'howto.step2Desc': '粘贴到输入框，点击「获取下载链接」',
    'howto.step3Title': '3. 下载资源',
    'howto.step3Desc': '选择需要的格式或清晰度，点击下载',
    'faq.title': '常见问题 »',
    'faq.q1': '如何使用 Parsetool 下载各平台视频？',
    'faq.a1': '把公开内容的分享链接（或含链接的分享文本）粘贴到上面的输入框，点击「获取下载链接」，等结果出来后挑一个格式或清晰度下载。',
    'faq.q2': '为什么有时提示需要验证码？',
    'faq.a2': '短时间内解析次数较多时会触发安全验证，按提示输入图片里的验证码即可继续。',
    'faq.q3': '下载下来的视频没有声音怎么办？',
    'faq.a3': '部分平台会把视频和音频分开。请选择「视频」（含声音）那一组；如果只有「视频（无声音）」，说明来源没有提供带声音的版本。',
    'faq.q4': '这个网站是免费的吗？',
    'faq.a4': '是的，不需要注册登录，也不安装软件，打开浏览器就能用。',
    'faq.q5': '点击下载后视频直接在浏览器里播放，没保存到本地？',
    'faq.a5': '在打开的页面里长按视频（或点右上角菜单）选择「保存视频」；电脑上可以右键「链接另存为」。',
    'footer.info': '网站信息',
    'footer.note': 'Parsetool 是一个免费的在线解析工具，所有链接都来自公开页面。',
    'footer.note2': '请只下载你有权保存或使用的内容，并遵守版权与平台规则。',
    'footer.tools': '在线工具',
    'footer.rights': '保留所有权利。',
    'captcha.title': '安全验证',
    'captcha.desc': '请输入下方图片中的验证码（不区分大小写）',
    'captcha.placeholder': '输入验证码',
    'captcha.cancel': '取消',
    'captcha.confirm': '确认',
    'captcha.need': '请输入验证码',
  },
  en: {
    'nav.home': 'Home',
    'hero.title': 'Free Online Video, Subtitle & Image Downloader for 10000+ Sites',
    'hero.sub': 'Paste a video link to get HD video, subtitle and image download links',
    'hero.placeholder': 'Paste a link or share text here',
    'hero.submit': 'Get Download Links',
    'hero.supported': 'Supports YouTube, TikTok, X (Twitter), Instagram, Facebook and more.',
    'status.parsing': 'Parsing…',
    'status.failed': 'Parse failed. Please try again later.',
    'status.invalid': 'Enter a valid link or share text that contains one.',
    'status.pasted': 'Pasted',
    'status.empty-clipboard': 'Clipboard is empty.',
    'result.title': 'Download Links Generated',
    'result.sub': 'Choose the file, format or resolution you want, then click Download.',
    'result.images': 'Images',
    'result.video': 'Video',
    'result.videoOnly': 'Video (No Sound)',
    'result.audio': 'Audio',
    'result.subtitles': 'Subtitles',
    'result.download': 'Download',
    'result.unknownSize': 'Unknown size',
    'result.copyDescription': 'Copy Caption',
    'result.copied': 'Copied',
    'result.downloadCover': 'Download Cover Image',
    'result.views': 'Views',
    'result.likes': 'Likes',
    'result.reposts': 'Reposts',
    'result.comments': 'Comments',
    'result.empty': 'No downloadable content found.',
    'howto.title': 'How to Use',
    'howto.step1Title': '1. Copy Link',
    'howto.step1Desc': 'Copy the link to the content you want or the message containing it',
    'howto.step2Title': '2. Paste Link',
    'howto.step2Desc': 'Paste it in the box and click “Get Download Links”',
    'howto.step3Title': '3. Download',
    'howto.step3Desc': 'Choose a format or resolution and click Download',
    'faq.title': 'FAQ »',
    'faq.q1': 'How do I download videos from any platform with Parsetool?',
    'faq.a1': 'Paste the public share link (or the share text containing it) into the box above, click “Get Download Links”, then pick a format or resolution.',
    'faq.q2': 'Why does it sometimes ask for a captcha?',
    'faq.a2': 'Many requests in a short time trigger a security check. Type the code shown in the image to continue.',
    'faq.q3': 'The downloaded video has no sound.',
    'faq.a3': 'Some platforms provide video and audio separately. Pick the “Video” group (with sound). If only “Video (No Sound)” is listed, the source has no audio version.',
    'faq.q4': 'Is this site free?',
    'faq.a4': 'Yes. No sign-up, no software — just a browser.',
    'faq.q5': 'The video plays in the browser instead of saving.',
    'faq.a5': 'Long-press the video (or use the browser menu) and choose Save Video; on desktop, right-click the link and choose “Save link as”.',
    'footer.info': 'Site Info',
    'footer.note': 'Parsetool is a free online parsing tool; all links come from public pages.',
    'footer.note2': 'Only download content you have the right to save, and follow copyright and platform rules.',
    'footer.tools': 'Online Tools',
    'footer.rights': 'All rights reserved.',
    'captcha.title': 'Security Check',
    'captcha.desc': 'Enter the verification code shown above (case-insensitive)',
    'captcha.placeholder': 'Verification code',
    'captcha.cancel': 'Cancel',
    'captcha.confirm': 'Confirm',
    'captcha.need': 'Enter the code',
  },
}

let lang = 'zh'
try {
  const saved = localStorage.getItem('parsetool.lang')
  if (saved === 'zh' || saved === 'en') lang = saved
  else if (!String(navigator.language || '').toLowerCase().startsWith('zh')) lang = 'en'
} catch {}
const t = key => (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key

function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  for (const el of $$('[data-i18n]')) el.textContent = t(el.dataset.i18n)
  for (const el of $$('[data-i18n-ph]')) el.setAttribute('placeholder', t(el.dataset.i18nPh))
  $('#langBtn').textContent = lang === 'zh' ? 'EN' : '中文'
  renderPage()
}

// ---------------------------------------------------------------------------
// interaction snapshot (the parser API expects proof of real user interaction)

const tracker = (() => {
  const state = {
    started: Date.now(), focus_count: 0, input_count: 0, paste_count: 0,
    key_count: 0, pointer_count: 0, move_count: 0, updated: Date.now(), entry: null,
  }
  const reset = () => {
    state.started = Date.now(); state.focus_count = 0; state.input_count = 0; state.paste_count = 0
    state.key_count = 0; state.pointer_count = 0; state.move_count = 0; state.updated = Date.now()
  }
  const bump = (key) => {
    if (Date.now() - state.updated > 120000) reset()
    state[key] = Math.min(128, state[key] + 1)
    state.updated = Date.now()
  }
  const inside = e => e.target && e.target.closest && e.target.closest('[data-parse-interaction]')
  document.addEventListener('focusin', e => { if (e.isTrusted && inside(e)) bump('focus_count') }, true)
  document.addEventListener('input', e => {
    if (!e.isTrusted || !inside(e)) return
    if (e.target.value === '') reset()
    bump('input_count')
  }, true)
  document.addEventListener('paste', e => { if (e.isTrusted && inside(e)) { reset(); bump('paste_count'); state.entry = 'paste_button' } }, true)
  document.addEventListener('keydown', e => { if (e.isTrusted && inside(e)) bump('key_count') }, true)
  document.addEventListener('pointerdown', e => { if (e.isTrusted && inside(e)) bump('pointer_count') }, true)
  let lastMove = { at: 0, x: -1, y: -1 }
  document.addEventListener('pointermove', e => {
    if (!e.isTrusted || !inside(e)) return
    const now = Date.now()
    if (now - lastMove.at < 100 || (lastMove.x === e.clientX && lastMove.y === e.clientY)) return
    lastMove = { at: now, x: e.clientX, y: e.clientY }
    bump('move_count')
  }, true)
  return {
    setEntry(entry) { state.entry = entry },
    snapshot() {
      const elapsed = Math.max(0, Math.min(3600000, Date.now() - state.started))
      const snap = {
        version: 1,
        elapsed_ms: elapsed,
        focus_count: Math.max(1, state.focus_count),
        input_count: Math.max(1, state.input_count),
        paste_count: state.paste_count,
        key_count: state.key_count,
        pointer_count: Math.max(1, state.pointer_count),
        move_count: state.move_count,
        entry: state.entry || 'manual',
        submitted: 1,
      }
      reset()
      return snap
    },
  }
})()

// ---------------------------------------------------------------------------
// helpers

function toast(text) {
  const el = $('#toast')
  el.textContent = text
  el.hidden = false
  clearTimeout(toast._timer)
  toast._timer = setTimeout(() => { el.hidden = true }, 1800)
}

function setStatus(text, kind = '') {
  const el = $('#status')
  if (!text) { el.hidden = true; el.textContent = ''; el.className = 'status'; return }
  el.hidden = false
  el.textContent = text
  el.className = 'status' + (kind ? ' ' + kind : '')
}

function extractUrl(text) {
  if (!text) return ''
  const s = String(text)
  let m = s.match(/https?:\/\/[^\s<>"'，。；、）)]+/i)
  if (m) return m[0].replace(/[.,;:!?)）】」]+$/g, '')
  m = s.match(/(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"'，。；、]*)?/i)
  if (m) return 'https://' + m[0]
  return ''
}

function fmtSize(n) {
  if (!n) return t('result.unknownSize')
  return (n / 1048576).toFixed(1) + 'MB'
}

function fmtCount(n) {
  if (!n) return ''
  if (lang === 'en') {
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
    return String(n)
  }
  if (n >= 1e8) return (n / 1e8).toFixed(1) + '亿'
  if (n >= 1e4) return (n / 1e4).toFixed(1) + '万'
  return String(n)
}

function qLabel(item, kind) {
  const ext = (item.ext || '').toUpperCase()
  if (kind === 'audio') return ((item.quality_note || '') + ' ' + ext).trim()
  const q = item.quality_note || (item.quality > 0 ? item.quality + 'p' : '')
  return ((q ? q + ' ' : '') + ext).trim() || 'FILE'
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function safeUrl(u) {
  return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : ''
}

// 下载/预览统一走 Worker 代理（国内直连外链会被墙，且解析链接绑定解析出口 IP）
let srcRef = ''
function dl(u) {
  const s = safeUrl(u)
  if (!s) return ''
  let p = API_BASE + '/api/dl?url=' + encodeURIComponent(s)
  if (srcRef) p += '&ref=' + encodeURIComponent(srcRef)
  return p
}

// ---------------------------------------------------------------------------
// requests

let busy = false

async function requestParse(url, captcha) {
  const body = { url, interaction: tracker.snapshot() }
  if (captcha) { body.captcha_token = captcha.token; body.captcha_code = captcha.code }
  const payload = await encryptRequest(body)
  const reqBody = JSON.stringify({ url, payload, locale: lang === 'zh' ? 'zh-CN' : 'en-US' })
  // 网络抖动（尤其国内到 Cloudflare）时自动重试一次，并给慢解析留足时间
  let res
  for (let attempt = 0; ; attempt++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 90000)
    try {
      res = await fetch(API_BASE + '/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: reqBody,
        signal: ctrl.signal,
      })
      clearTimeout(timer)
      break
    } catch (err) {
      clearTimeout(timer)
      if (attempt >= 1) throw new Error(lang === 'zh' ? '网络异常，请重试。' : 'Network error, please retry.')
      await new Promise(r => setTimeout(r, 800))
    }
  }
  const text = await res.text()
  if (!res.ok) {
    let message = text && text.length < 200 ? text : ''
    try { const j = JSON.parse(text); message = j.message || j.error || message } catch {}
    if (res.status === 429) message = lang === 'zh' ? '请求过多，请稍后再试。' : 'Too many requests. Try again later.'
    throw new Error(message || t('status.failed'))
  }
  let json
  try { json = JSON.parse(text) } catch { throw new Error(t('status.failed')) }
  if (json && json.encrypted_key) return await decryptResponse(json)
  return json
}

async function parse(url) {
  if (busy) return
  busy = true
  $('#parseBtn').disabled = true
  setStatus(t('status.parsing'))
  try {
    const data = await requestParse(url)
    if (data && data.challenge) { openCaptcha(url, data.challenge); return }
    renderResult(data, url)
    setStatus('')
  } catch (error) {
    setStatus(error?.message || t('status.failed'), 'error')
  } finally {
    busy = false
    $('#parseBtn').disabled = false
  }
}

// ---------------------------------------------------------------------------
// captcha

let captchaState = null

function openCaptcha(url, challenge) {
  captchaState = { url, token: challenge.captcha_token || '' }
  $('#captchaImg').src = challenge.captcha_image || ''
  $('#captchaMsg').textContent = challenge.message || t('captcha.desc')
  $('#captchaInput').value = ''
  const dialog = $('#captchaDialog')
  if (!dialog.open) dialog.showModal()
}

$('#captchaCancel').onclick = () => { $('#captchaDialog').close(); captchaState = null }
$('#captchaOk').onclick = async () => {
  const code = $('#captchaInput').value.trim()
  if (!code) { toast(t('captcha.need')); return }
  if (!captchaState) return
  const { url, token } = captchaState
  $('#captchaDialog').close()
  busy = true
  $('#parseBtn').disabled = true
  setStatus(t('status.parsing'))
  try {
    const data = await requestParse(url, { token, code })
    if (data && data.challenge) { openCaptcha(url, data.challenge); return }
    renderResult(data, url)
    setStatus('')
    captchaState = null
  } catch (error) {
    setStatus(error?.message || t('status.failed'), 'error')
  } finally {
    busy = false
    $('#parseBtn').disabled = false
  }
}

// ---------------------------------------------------------------------------
// result rendering

function row(item, kind) {
  const url = safeUrl(item.url)
  if (!url) return ''
  return `<div class="r-row">
    <div class="info"><div class="q">${esc(qLabel(item, kind))}</div><div class="s">${esc(fmtSize(item.size))}</div></div>
    <a class="dl" href="${esc(dl(url))}" target="_blank" rel="noopener noreferrer nofollow" download>${esc(t('result.download'))}</a>
  </div>`
}

function section(title, color, inner) {
  if (!inner) return ''
  return `<section class="r-section"><h3><span class="dot" style="background:${color}"></span>${esc(title)}</h3>${inner}</section>`
}

function renderResult(data, sourceUrl) {
  try { srcRef = new URL(sourceUrl).origin } catch { srcRef = '' }
  const result = $('#result')
  const body = $('#resultBody')
  if (!data || typeof data !== 'object') {
    result.hidden = true
    setStatus(t('status.failed'), 'error')
    return
  }
  const { title, cover, images = [], videos = [], audios = [], muxed = [], subtitles = [], meta = {} } = data
  const parts = []

  // meta card
  const stats = []
  if (meta.view_count) stats.push(`${t('result.views')} ${fmtCount(meta.view_count)}`)
  if (meta.like_count) stats.push(`${t('result.likes')} ${fmtCount(meta.like_count)}`)
  if (meta.repost_count) stats.push(`${t('result.reposts')} ${fmtCount(meta.repost_count)}`)
  if (meta.comment_count) stats.push(`${t('result.comments')} ${fmtCount(meta.comment_count)}`)
  const date = meta.timestamp ? new Date(meta.timestamp * 1000).toISOString().slice(0, 10) : ''
  const uploader = meta.uploader || meta.uploader_id || ''
  const uploaderUrl = safeUrl(meta.uploader_url)
  const desc = meta.description || ''
  const coverUrl = safeUrl(cover)
  const titleHtml = esc(title || '')
  if (title || cover || stats.length || desc) {
    parts.push(`<div class="r-card">
      <div class="r-meta">
        ${coverUrl ? `<img class="r-cover" src="${esc(dl(coverUrl))}" alt="" referrerpolicy="no-referrer" loading="lazy">` : ''}
        <div class="info">
          <p class="r-title">${titleHtml}</p>
          <div class="r-sub">
            ${uploader ? (uploaderUrl ? `<a href="${esc(uploaderUrl)}" target="_blank" rel="noopener noreferrer nofollow">${esc(uploader)}</a>` : esc(uploader)) : ''}
            ${uploader && date ? ' · ' : ''}${esc(date)}
          </div>
          ${stats.length ? `<div class="r-stats">${stats.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      ${desc ? `<p class="r-desc">${esc(desc)}</p>` : ''}
      <div class="r-actions">
        ${desc ? `<button type="button" data-copy="${esc(desc)}">${esc(t('result.copyDescription'))}</button>` : ''}
        ${coverUrl ? `<a href="${esc(dl(coverUrl))}" target="_blank" rel="noopener noreferrer nofollow" download>${esc(t('result.downloadCover'))}</a>` : ''}
      </div>
    </div>`)
  }

  if (images.length) {
    const cells = images.slice(0, 200).map(it => {
      const u = safeUrl(it.url)
      if (!u) return ''
      return `<div class="img-cell"><a href="${esc(dl(u))}" target="_blank" rel="noopener noreferrer nofollow"><img src="${esc(dl(u))}" loading="lazy" referrerpolicy="no-referrer" alt=""></a><a href="${esc(dl(u))}" target="_blank" rel="noopener noreferrer nofollow" download>${esc(t('result.download'))}</a></div>`
    }).join('')
    parts.push(section(`${t('result.images')} (${images.length})`, '#7c5cff', `<div class="r-images">${cells}</div>`))
  }

  if (muxed.length) {
    parts.push(section(`${t('result.video')} (${muxed.length})`, '#12a15c', `<div class="r-list">${muxed.map(it => row(it, 'muxed')).join('')}</div>`))
  }
  if (videos.length) {
    parts.push(section(`${t('result.videoOnly')} (${videos.length})`, '#2a6df4', `<div class="r-list">${videos.map(it => row(it, 'video')).join('')}</div>`))
  }
  if (audios.length) {
    parts.push(section(`${t('result.audio')} (${audios.length})`, '#f59e0b', `<div class="r-list">${audios.map(it => row(it, 'audio')).join('')}</div>`))
  }
  if (subtitles.length) {
    const rows = []
    for (const sub of subtitles) {
      const formats = Array.isArray(sub.formats) ? sub.formats : []
      const name = sub.name || sub.lang || 'subtitle'
      const buttons = formats.map(f => {
        const u = safeUrl(f.url)
        if (!u) return ''
        return `<a class="dl" href="${esc(dl(u))}" target="_blank" rel="noopener noreferrer nofollow" download>${esc(String(f.ext || 'FILE').toUpperCase())}</a>`
      }).join('')
      rows.push(`<div class="r-row"><div class="info"><div class="q">${esc(name)}</div><div class="s">${esc(sub.lang || '')}</div></div><div class="flags">${buttons}</div></div>`)
    }
    if (rows.length) parts.push(section(`${t('result.subtitles')} (${subtitles.length})`, '#a855f7', `<div class="r-list r-sub-list">${rows.join('')}</div>`))
  }

  if (!parts.length) parts.push(`<div class="r-card r-empty">${esc(t('result.empty'))}</div>`)

  body.innerHTML = parts.join('')
  result.hidden = false
  // scroll into view
  result.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

document.addEventListener('click', e => {
  const copyBtn = e.target.closest('[data-copy]')
  if (copyBtn) {
    const text = copyBtn.getAttribute('data-copy') || ''
    navigator.clipboard?.writeText(text).then(() => toast(t('result.copied')), () => {})
  }
})

// ---------------------------------------------------------------------------
// routing

function platformTitle(key) {
  const p = platformOf(key)
  return p ? (lang === 'zh' ? p.zh : p.en) : ''
}

function renderPage() {
  const key = currentPlatformKey()
  const heroTitle = $('#heroTitle')
  const heroSub = $('#heroSub')
  if (key && key !== 'sites') {
    const p = platformOf(key)
    heroTitle.textContent = lang === 'zh' ? p.zh : p.en
    heroSub.textContent = lang === 'zh'
      ? `免费下载 ${p.name} 视频、动图和图片`
      : `Download ${p.name} videos, GIFs and images free`
    document.title = `${heroTitle.textContent} | Parsetool`
  } else if (key === 'sites') {
    heroTitle.textContent = lang === 'zh' ? '粘贴链接下载其它网站' : 'Paste a Link for Other Sites'
    heroSub.textContent = lang === 'zh'
      ? '支持主流平台以外的网站：粘贴分享链接（或含链接的分享文本）即可解析。'
      : 'For supported platforms not listed in the menu. Paste a share link or share text that contains one.'
    document.title = `${heroTitle.textContent} | Parsetool`
  } else {
    heroTitle.textContent = t('hero.title')
    heroSub.textContent = t('hero.sub')
    document.title = lang === 'zh'
      ? '免费视频万能解析下载器 - 在线下载MP4视频、图片与字幕 | Parsetool'
      : 'Free Online Video, Subtitle & Image Downloader | Parsetool'
  }
}

function buildLinks() {
  const chips = $('#platformChips')
  const menu = $('#menuPlatforms')
  const footer = $('#footerPlatforms')
  chips.innerHTML = ''
  menu.innerHTML = ''
  footer.innerHTML = ''
  for (const p of PLATFORMS) {
    const name = p.key === 'sites'
      ? (lang === 'zh' ? p.zh : p.en)
      : (lang === 'zh' ? p.zh : `${p.name} Downloader`)
    const label = p.key === 'sites' ? name : (lang === 'zh' ? p.zh : p.name)
    const a = document.createElement('a')
    a.href = '/' + p.key
    a.dataset.link = ''
    a.textContent = label
    chips.append(a)

    const m = document.createElement('a')
    m.href = '/' + p.key
    m.dataset.link = ''
    m.textContent = name
    menu.append(m)

    const f = document.createElement('a')
    f.href = '/' + p.key
    f.dataset.link = ''
    f.textContent = name
    footer.append(f)
  }
}

function navigate(path) {
  history.pushState(null, '', path)
  renderPage()
  $('#mobileMenu').hidden = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

document.addEventListener('click', e => {
  const link = e.target.closest('a[data-link]')
  if (!link) return
  e.preventDefault()
  navigate(link.getAttribute('href'))
})

window.addEventListener('popstate', () => { renderPage() })

// ---------------------------------------------------------------------------
// events

$('#parseForm').addEventListener('submit', e => {
  e.preventDefault()
  onSubmit()
})

function onSubmit() {
  const url = extractUrl($('#urlInput').value)
  if (!url) { setStatus(t('status.invalid'), 'error'); return }
  const key = detectPlatform(url)
  if (!currentPlatformKey()) {
    history.replaceState(null, '', '/' + key)
    renderPage()
  }
  parse(url)
}

$('#pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText()
    if (!text) { toast(t('status.empty-clipboard')); return }
    $('#urlInput').value = text.trim()
    tracker.setEntry('paste_button')
    toast(t('status.pasted'))
    onSubmit()
  } catch {
    setStatus(lang === 'zh' ? '无法读取剪贴板，请手动粘贴。' : 'Can’t read the clipboard. Paste manually.', 'error')
    $('#urlInput').focus()
  }
})

$('#langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh'
  try { localStorage.setItem('parsetool.lang', lang) } catch {}
  buildLinks()
  applyLang()
})

$('#menuBtn').addEventListener('click', () => {
  const menu = $('#mobileMenu')
  const open = menu.hidden
  menu.hidden = !open
  $('#menuBtn').setAttribute('aria-expanded', String(open))
})

// ---------------------------------------------------------------------------
// boot

function boot() {
  buildLinks()
  applyLang()
  const q = new URLSearchParams(location.search)
  const url = q.get('url')
  if (url) {
    $('#urlInput').value = url
    setTimeout(() => parse(url), 0)
  }
  if (q.get('autoparse') === '1') history.replaceState(null, '', location.pathname)
}

boot()
