// worker/index.js: the tiny "back end" of TRUST777.
// Cloudflare runs this on its servers. It does two jobs:
// 1. Answers /api/... requests to count visits and tests
// 2. Serves the website files (from the dist folder) for everything else,
//    with security headers, an HTTPS redirect and smart caching

import { DurableObject } from 'cloudflare:workers'

// The one official address of the website...
const MAIN_HOST = 'trust777speedtester.com'
// ...and the other addresses that also reach this worker.
// Pages opened there are forwarded to the official address (see forwardOldAddress).
const OLD_HOSTS = ['trust777-speedtest.trust7.workers.dev', 'www.trust777speedtester.com']

// A Durable Object is a small, always-correct storage box on Cloudflare.
// Even if 100 people click at the same second, every click is counted once.
export class Counter extends DurableObject {
  async read() {
    return {
      visits: (await this.ctx.storage.get('visits')) ?? 0,
      tests: (await this.ctx.storage.get('tests')) ?? 0,
    }
  }

  async add(name) {
    const total = ((await this.ctx.storage.get(name)) ?? 0) + 1
    await this.ctx.storage.put(name, total)
    return this.read()
  }
}

// Lets the Windows app and the browser extension talk to this counter too.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...CORS },
  })

// ---------- Security and speed headers for every page and file ----------
// These are instructions for the visitor's browser. They block common attacks
// (clickjacking, content sniffing, injected scripts) and force HTTPS.
const SECURITY_HEADERS = {
  // Always use HTTPS for the next 2 years, on this address
  'Strict-Transport-Security': 'max-age=63072000',
  // Only run code and load files from places we trust
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://speed.cloudflare.com https://trust777speedtester.com",
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; '),
  // Nobody may show our site inside a frame on their site (clickjacking)
  'X-Frame-Options': 'DENY',
  // Browsers must trust the file type we send, not guess it
  'X-Content-Type-Options': 'nosniff',
  // Other sites only see our domain, never the full page address
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // We never need the camera, microphone, location and so on
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// How long browsers may keep each kind of file.
function cacheRule(path) {
  // Vite gives built files a unique name (like main-3f9a1c.js), so they never change: keep 1 year
  if (path.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  // The service worker must always be checked for updates
  if (path === '/sw.js') return 'no-cache'
  // Icons, images and fonts: keep 1 week
  if (/\.(png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(path)) return 'public, max-age=604800'
  // Pages and everything else: always check for a newer version
  return null
}

async function serveSite(request, env, url) {
  let response = await env.ASSETS.fetch(request)

  // Cloudflare adds a slash to folder addresses with a temporary (307) redirect.
  // Search engines prefer a permanent one (301), so we upgrade it.
  if (response.status === 307 || response.status === 308) {
    return new Response(null, { status: 301, headers: { Location: response.headers.get('Location'), ...SECURITY_HEADERS } })
  }

  response = new Response(response.body, response) // makes the headers editable
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value)
  const cache = cacheRule(url.pathname)
  if (cache) response.headers.set('Cache-Control', cache)
  return response
}

// Someone opened an old address (a bookmark, a shared link, a Google result)?
// Send them to the same page on the official address. 301 means "moved for good",
// so search engines move our ranking to the new address as well.
function forwardOldAddress(request, url) {
  if (!OLD_HOSTS.includes(url.hostname)) return null
  // Apps and extensions people already installed still count tests on the old address
  if (url.pathname.startsWith('/api/')) return null
  // Google re-checks that we own the old address by reading a tag on its home page.
  // Search Console needs that to accept the move, so only that checker still sees the page.
  if (url.pathname === '/' && /Google-Site-Verification/i.test(request.headers.get('User-Agent') || '')) return null

  return new Response(null, {
    status: 301,
    headers: {
      Location: `https://${MAIN_HOST}${url.pathname}${url.search}`,
      // Browsers may remember this for 1 hour, so a mistake is never stuck for long
      'Cache-Control': 'public, max-age=3600',
      ...SECURITY_HEADERS,
    },
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    // Old address? Forward to the official one.
    const forward = forwardOldAddress(request, url)
    if (forward) return forward

    // Someone typed http:// ? Send them to the secure https:// address, permanently.
    if (url.protocol === 'http:') {
      url.protocol = 'https:'
      return Response.redirect(url.toString(), 301)
    }

    // Anything that isn't /api/... is a normal page or file: serve the website.
    if (!url.pathname.startsWith('/api/')) return serveSite(request, env, url)

    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })

    // One shared counter for the whole site, called "global".
    const counter = env.COUNTER.get(env.COUNTER.idFromName('global'))

    // GET /api/stats -> just read the numbers
    if (url.pathname === '/api/stats' && request.method === 'GET') {
      return json(await counter.read())
    }

    // POST /api/count?type=visits or ?type=tests -> add 1, return the new numbers
    if (url.pathname === '/api/count' && request.method === 'POST') {
      const type = url.searchParams.get('type')
      if (type !== 'visits' && type !== 'tests') return json({ error: 'unknown type' }, 400)
      return json(await counter.add(type))
    }

    return json({ error: 'not found' }, 404)
  },
}
