const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function getAllowedHosts(request) {
  const hosts = new Set()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  if (appUrl) {
    try { hosts.add(new URL(appUrl).host) } catch {}
  }
  try { hosts.add(new URL(request.url).host) } catch {}
  return hosts
}

export function validateOrigin(request) {
  if (SAFE_METHODS.has(request.method)) return true

  const origin = request.headers.get('origin') || ''
  const referer = request.headers.get('referer') || ''

  // Reject requests missing both origin and referer to prevent CSRF bypass
  if (!origin && !referer) return false

  const allowedHosts = getAllowedHosts(request)

  if (origin) {
    try { return allowedHosts.has(new URL(origin).host) } catch { return false }
  }
  if (referer) {
    try { return allowedHosts.has(new URL(referer).host) } catch { return false }
  }

  return false
}
