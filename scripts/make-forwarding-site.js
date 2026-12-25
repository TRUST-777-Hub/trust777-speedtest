// make-forwarding-site.js: builds the small site for our OLD address on GitHub Pages.
// GitHub Pages can't send a real "301 moved" answer, so every old page becomes a tiny
// page that sends the visitor to the same page on trust777speedtester.com.
// Run it after "npm run build": node scripts/make-forwarding-site.js
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const SITE = 'https://trust777speedtester.com'
const OLD_FOLDER = '/trust777-speedtest' // the old address was <github pages>/trust777-speedtest/
const FROM = 'dist'
const TO = 'dist-forward'

// Picks the text that matches a pattern out of a page
const find = (html, pattern) => html.match(pattern)?.[1].trim() ?? ''

function forwardPage({ title, description, target, script = '' }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${target}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${target}" />
    <meta property="og:image" content="${SITE}/og-image.png" />
    <meta name="twitter:card" content="summary_large_image" />${script}
    <meta http-equiv="refresh" content="0; url=${target}" />
  </head>
  <body style="font: 18px/1.6 'Segoe UI', system-ui, sans-serif; text-align: center; padding: 3rem 1rem">
    <p>TRUST777 Speed Test has a new address:</p>
    <p><a href="${target}" style="color: #d35f00; font-weight: 600">trust777speedtester.com</a></p>
  </body>
</html>
`
}

rmSync(TO, { recursive: true, force: true })
mkdirSync(TO)

// 1. One forwarding page for every page the website has
const pages = readdirSync(FROM, { recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.html'))
for (const file of pages) {
  const html = readFileSync(join(FROM, file), 'utf8')
  // guides/index.html -> /guides/   and   privacy.html -> /privacy
  const path = '/' + file.replace(/index\.html$/, '').replace(/\.html$/, '')
  mkdirSync(dirname(join(TO, file)), { recursive: true })
  writeFileSync(join(TO, file), forwardPage({
    title: find(html, /<title>([^<]*)<\/title>/),
    description: find(html, /<meta\s+name="description"\s+content="([^"]*)"/),
    target: SITE + path,
  }))
}

// 2. Any other old link: GitHub shows 404.html, which keeps the rest of the address
writeFileSync(join(TO, '404.html'), forwardPage({
  title: 'TRUST777 Speed Test has moved',
  description: 'TRUST777 Speed Test is now at trust777speedtester.com.',
  target: SITE + '/',
  script: `
    <script>
      const path = location.pathname.replace(/^${OLD_FOLDER.replaceAll('/', '\\/')}(?=\\/|$)/, '')
      location.replace('${SITE}' + (path || '/') + location.search + location.hash)
    </script>`,
}))

// 3. People who installed the old copy as a phone app have a saved offline copy of it.
//    This version of sw.js deletes that copy and switches itself off.
writeFileSync(join(TO, 'sw.js'), `self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('trust777-')).map((name) => caches.delete(name))))
      .then(() => self.registration.unregister())
  )
})
`)

// 4. Pictures that older shared posts may still load from here
for (const picture of ['og-image.png', 'icon-512.png', 'trust777-icon.png']) cpSync(join(FROM, picture), join(TO, picture))

console.log(`Forwarding site ready: ${pages.length} pages plus 404.html`)
