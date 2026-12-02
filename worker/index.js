// worker/index.js: the tiny "back end" of TRUST777.
// Cloudflare runs this on its servers. It does two jobs:
// 1. Answers /api/... requests to count visits and tests
// 2. Serves the website files (from the dist folder) for everything else

import { DurableObject } from 'cloudflare:workers'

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

// Lets the GitHub Pages copy of the site talk to this counter too.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS },
  })

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    // Anything that isn't /api/... is a normal page or file: serve the website.
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)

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
