// history.js: remembers your past results ON THIS DEVICE ONLY (nothing is sent anywhere).
// It shows a small trend chart and tells you how today's test compares to the last one.
// The data lives in "localStorage": a tiny notebook every browser keeps per website.
const KEY = 'trust777-history'
const MAX = 500   // keeps your last 500 tests (about 40 KB, tiny)
const CHART = 30  // the trend chart shows the last 30
const SHOWN = 3   // newest rows in the table; older ones fold away

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))) } catch { /* private window: just skip */ }
}

// Our section goes after "Your speed in real life" (or after the rating).
const section = document.createElement('section')
section.id = 'history'
section.className = 'section'
section.hidden = true
const anchor = document.querySelector('#real-life') || document.querySelector('#verdict')
anchor?.after(section)

const fmt = (n) => (n >= 100 ? Math.round(n) : n.toFixed(1))
const when = (t) => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

// A simple line chart drawn with SVG (shapes described in text, sharp at any size).
// Dots are zero-length lines with round ends, so they stay round when the chart stretches.
function trendChart(list) {
  if (list.length < 2) return '<p class="hist-empty">Run another test later and your trend line appears here.</p>'
  const W = 600, H = 160, pad = 8
  const top = Math.max(...list.flatMap((e) => [e.d, e.u])) * 1.1 || 1
  const x = (i) => pad + (i / (list.length - 1)) * (W - pad * 2)
  const y = (v) => H - pad - (v / top) * (H - pad * 2)
  const line = (k) => list.map((e, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(e[k]).toFixed(1)}`).join(' ')
  const area = `${line('d')} L${x(list.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`
  const dots = (k) => list.map((e, i) => `<path d="M${x(i).toFixed(1)},${y(e[k]).toFixed(1)}h0"><title>${when(e.t)}: ${fmt(e[k])} Mbps</title></path>`).join('')
  return `
    <svg class="hist-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Your download and upload speed over your last ${list.length} tests">
      <path class="hist-area" d="${area}"/>
      <path class="hist-line dl" d="${line('d')}"/>
      <path class="hist-line ul" d="${line('u')}"/>
      <g class="hist-dots dl">${dots('d')}</g>
      <g class="hist-dots ul">${dots('u')}</g>
    </svg>`
}

// "Up 12% since last time" style comparison.
function change(now, before, higherIsBetter = true) {
  if (!before) return ''
  const pct = before ? ((now - before) / before) * 100 : 0
  if (Math.abs(pct) < 3) return '<span class="chg same">about the same</span>'
  const better = higherIsBetter ? pct > 0 : pct < 0
  return `<span class="chg ${better ? 'up' : 'down'}">${pct > 0 ? '+' : ''}${Math.round(pct)}%</span>`
}

function render(list) {
  if (!list.length) { section.hidden = true; return }
  const last = list[list.length - 1]
  const prev = list[list.length - 2]
  const newestFirst = list.slice().reverse()
  const recent = newestFirst.slice(0, SHOWN)
  const older = newestFirst.slice(SHOWN)
  const charted = list.slice(-CHART)
  const row = (e) => `<tr><td>${when(e.t)}</td><td>${fmt(e.d)}</td><td>${fmt(e.u)}</td><td>${Math.round(e.p)} ms</td></tr>`
  const head = '<thead><tr><th>When</th><th>Download</th><th>Upload</th><th>Ping</th></tr></thead>'
  const best = Math.max(...list.map((e) => e.d))
  const avg = list.reduce((s, e) => s + e.d, 0) / list.length

  section.innerHTML = `
    <div class="hist-head">
      <div>
        <p class="verdict-label">Your speed history</p>
        <h2>${prev ? 'Compared with your last test' : 'Your first saved test'}</h2>
      </div>
      <button type="button" class="hist-clear" id="hist-clear">Clear history</button>
    </div>
    <div class="hist-stats">
      <div><span>Download</span><strong>${fmt(last.d)} <small>Mbps</small></strong>${change(last.d, prev?.d)}</div>
      <div><span>Upload</span><strong>${fmt(last.u)} <small>Mbps</small></strong>${change(last.u, prev?.u)}</div>
      <div><span>Ping</span><strong>${Math.round(last.p)} <small>ms</small></strong>${change(last.p, prev?.p, false)}</div>
      <div><span>Best ever</span><strong>${fmt(best)} <small>Mbps</small></strong><span class="chg same">avg ${fmt(avg)}</span></div>
    </div>
    <div class="hist-chart-box">
      <div class="chart-legend dark"><i class="dl"></i>Download <i class="ul"></i>Upload <em>Last ${charted.length} test${charted.length > 1 ? 's' : ''}</em></div>
      ${trendChart(charted)}
    </div>
    <table class="hist-table">
      ${head}
      <tbody>${recent.map(row).join('')}</tbody>
    </table>
    ${
      older.length
        ? `<details class="hist-older">
             <summary>Show ${older.length} older test${older.length > 1 ? 's' : ''}</summary>
             <table class="hist-table"><tbody>${older.map(row).join('')}</tbody></table>
           </details>`
        : ''
    }
    <p class="hist-note">Saved only on this device.</p>`
  section.hidden = false

  section.querySelector('#hist-clear').addEventListener('click', () => {
    save([])
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    section.hidden = true
  })
}

window.addEventListener('trust777:result', ({ detail }) => {
  if (!(detail.download > 0)) return
  const list = load()
  list.push({
    t: Date.now(),
    d: +detail.download.toFixed(2),
    u: +(detail.upload || 0).toFixed(2),
    p: +(detail.ping || 0).toFixed(1),
    j: +(detail.jitter || 0).toFixed(1),
  })
  save(list)
  render(load().length ? load() : list)
})
