const textEncoder = new TextEncoder()

const base64UrlToBytes = (value) => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4)
  const decoded = atob(normalized + padding)
  const bytes = new Uint8Array(decoded.length)
  for (let i = 0; i < decoded.length; i += 1) {
    bytes[i] = decoded.charCodeAt(i)
  }
  return bytes
}

const decodeJwtPart = (value) => {
  const bytes = base64UrlToBytes(value)
  const json = new TextDecoder().decode(bytes)
  return JSON.parse(json)
}

export async function verifyJwtHS256Edge(token, secret) {
  if (!token || !secret) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [headerPart, payloadPart, signaturePart] = parts
  const data = textEncoder.encode(`${headerPart}.${payloadPart}`)
  const signature = base64UrlToBytes(signaturePart)

  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  )

  const valid = await crypto.subtle.verify('HMAC', key, signature, data)
  if (!valid) return null

  const header = decodeJwtPart(headerPart)
  if (header.alg !== 'HS256') return null

  const payload = decodeJwtPart(payloadPart)
  if (typeof payload.exp === 'number') {
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp <= now) return null
  }

  return payload
}

