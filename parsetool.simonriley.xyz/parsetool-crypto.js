// Parsetool 请求/响应加密：
// 请求 = AES-256-CBC 密文 + 用服务器 RSA 公钥加密的 AES 密钥（PKCS#1 v1.5）。
// 响应 = 用本站 RSA 公钥加密的 AES 密钥 + AES-CBC 密文。
// RSA 用 BigInt 实现（PKCS#1 v1.5 填充），AES/SHA-256 用 WebCrypto。
const SERVER_N = 0xbc353e751d9b49ec2ce79d7bdb1e0bb3f8daf83c6df55899723fe7634628758a3b9788c42ad12208d576f25a458f70a43f81ca4428cbfe362440d2863f0560814086aff8c11751690cbb2a6b4920f9db5f926e579bd400c8c05e1bf8cf765e4110f395877dc0d5490f3bf5f0ea4487adf821394c01333441b57798b89898b39b0aadff96cb9b2fef4f1323a1b88403c91bfebd5b834d1498bf8a904dc67b46740a141e9132e2262cbc182271c13b5343010e74874aa041b4874c3054470119ffb5cfa35da69d4b46b8626853ca088d780254e10baa004db90acbe4cc86085449a545755c0b469fc3be977300e92813154796c43f3777b4c11f03e477e0bd437dn
const SERVER_E = 0x10001n
const CLIENT_N = 0x9866c415fd12c0e7eb02f1c39e353bf024cade045d150049a60cbb848cea03f24524e3124aecd164ad8fcab3af7fb0b2954b2c0e6fb55dd6b19670497090be23n
const CLIENT_D = 0x1489c4e331b7d5476be479b06321c9721383436853230166eb79cbcb9131f855f8bbdfa642170f56f9bfb92c646ccb5f8a746d566604265f94ee49fd95680401n
const CLIENT_PUBLIC_KEY = '-----BEGIN PUBLIC KEY-----\nMFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAJhmxBX9EsDn6wLxw541O/Akyt4EXRUA\nSaYMu4SM6gPyRSTjEkrs0WStj8qzr3+wspVLLA5vtV3WsZZwSXCQviMCAwEAAQ==\n-----END PUBLIC KEY-----\n'

const enc = new TextEncoder()
const dec = new TextDecoder()

function bytesToBigInt(bytes) {
  let x = 0n
  for (const b of bytes) x = (x << 8n) | BigInt(b)
  return x
}
function bigIntToBytes(x, len) {
  const out = new Uint8Array(len)
  for (let i = len - 1; i >= 0; i--) { out[i] = Number(x & 255n); x >>= 8n }
  return out
}
function modPow(b, e, m) {
  let r = 1n
  b %= m
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m
    e >>= 1n
    b = (b * b) % m
  }
  return r
}
function randomBytes(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return a }
const toHex = a => Array.from(a, b => b.toString(16).padStart(2, '0')).join('')
function b64encode(u8) {
  let s = ''
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i])
  return btoa(s)
}
function b64decode(str) {
  const bin = atob(str)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function rsaEncrypt(message) {
  const k = 256
  const m = enc.encode(message)
  const psLen = k - 3 - m.length
  if (psLen < 8) throw new Error('RSA message too long')
  const ps = new Uint8Array(psLen)
  let i = 0
  while (i < psLen) {
    for (const b of randomBytes(psLen - i)) {
      if (b !== 0) { ps[i++] = b; if (i >= psLen) break }
    }
  }
  const em = new Uint8Array(k)
  em[0] = 0; em[1] = 2
  em.set(ps, 2)
  em[2 + psLen] = 0
  em.set(m, 3 + psLen)
  return bigIntToBytes(modPow(bytesToBigInt(em), SERVER_E, SERVER_N), k)
}

function rsaDecrypt(cipher) {
  const k = 64
  const em = bigIntToBytes(modPow(bytesToBigInt(cipher), CLIENT_D, CLIENT_N), k)
  if (em[0] !== 0 || (em[1] !== 1 && em[1] !== 2)) throw new Error('RSA padding')
  let i = 2
  while (i < k && em[i] !== 0) i++
  return dec.decode(em.subarray(i + 1))
}

async function sha256(bytes) { return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)) }

export async function encryptRequest(obj) {
  const o = toHex(randomBytes(16))
  const keyBytes = await sha256(enc.encode(o))
  const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-CBC', false, ['encrypt'])
  const iv = randomBytes(16)
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, enc.encode(JSON.stringify(obj))))
  const data = new Uint8Array(iv.length + ct.length)
  data.set(iv); data.set(ct, iv.length)
  return { encrypted_key: b64encode(rsaEncrypt(o)), encrypted_data: b64encode(data), client_public_key: CLIENT_PUBLIC_KEY }
}

export async function decryptResponse(resp) {
  const o = rsaDecrypt(b64decode(resp.encrypted_key))
  const keyBytes = await sha256(enc.encode(o))
  const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-CBC', false, ['decrypt'])
  const raw = b64decode(resp.encrypted_data)
  const pt = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: raw.subarray(0, 16) }, key, raw.subarray(16))
  return JSON.parse(dec.decode(pt))
}
