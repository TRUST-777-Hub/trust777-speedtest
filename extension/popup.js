// popup.js: the small window that opens when you click the TRUST777 icon.
// The test itself runs in background.js, so it keeps going if this window closes.
// This file only draws what the background reports, using the website's own
// rating rules from insights.js, so the extension and the site always agree.
import { rate, activities } from '../src/insights.js'

const TOTAL_RUNS = 2

// The activities that matter most to people, shown in the small popup.
// The full list of 8 is on the website.
const SHOWN = ['HD streaming', '4K streaming', 'Video calls', 'Online gaming']
const PHASES = { latency: 'Checking ping', download: 'Download', upload: 'Upload' }

const $ = (id) => document.getElementById(id)
const startBtn = $('start-btn')
const status = $('status')
const hint = $('hint')

// Friendly rounding: 3.46 -> "3.5", 187.2 -> "187"
const nice = (n) => (n >= 100 ? Math.round(n) : n.toFixed(1))

// ----- The gauge -----
// Log scale, same as the website: 10, 100 and 1000 Mbps are spread evenly.
// The number chases its target smoothly instead of jumping.
let target = 0
let shown = 0
function drawGauge() {
  shown += (target - shown) * 0.25
  const fraction = Math.min(Math.log10(1 + shown) / Math.log10(1001), 1)
  $('gauge-fill').style.strokeDashoffset = 252 * (1 - fraction)
  $('live-speed').textContent = nice(shown)
  requestAnimationFrame(drawGauge)
}
requestAnimationFrame(drawGauge)

// ----- Filling in the page -----
function showNumbers(r = {}) {
  $('m-download').textContent = r.download ? nice(r.download) : '-'
  $('m-upload').textContent = r.upload ? nice(r.upload) : '-'
  $('m-ping').textContent = r.ping ? Math.round(r.ping) : '-'
  $('m-jitter').textContent = r.jitter ? nice(r.jitter) : '-'
}

function showVerdict(final) {
  const rating = rate(final.download)
  $('rating').textContent = rating.label
  $('rating').className = rating.tone
  $('activities').innerHTML = activities(final)
    .filter((a) => SHOWN.includes(a.name))
    .map((a) => {
      const bars = [0, 1, 2, 3, 4].map((i) => `<i class="${i <= a.level ? 'on' : ''}"></i>`).join('')
      return `<li><span>${a.name}</span><span class="bars">${bars}</span><span class="level ${a.level === 0 ? 'poor' : ''}">${a.label}</span></li>`
    })
    .join('')
  $('verdict').hidden = false
}

function timeAgo(at) {
  const minutes = Math.round((Date.now() - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`
  return `${Math.round(minutes / 60 / 24)} days ago`
}

// Draws the whole popup from what background.js saved.
// "live" is the test in progress, "last" is the most recent finished result.
function render({ live, last }) {
  // A test that hasn't reported for 15 seconds is not really running any more.
  const running = live?.running && Date.now() - live.at < 15000

  if (running) {
    startBtn.disabled = true
    startBtn.textContent = 'Testing...'
    status.textContent = `Run ${live.run} of ${TOTAL_RUNS} · ${PHASES[live.phase] || 'Starting'}`
    target = live.speed || 0
    showNumbers(live.numbers)
    $('verdict').hidden = true
    hint.hidden = false
    hint.className = 'hint'
    hint.textContent = 'You can close this window. The result will show on the icon.'
    return
  }

  startBtn.disabled = false
  startBtn.textContent = last ? 'Test again' : 'Start test'
  target = last ? last.download : 0

  if (live?.error && (!last || live.at > last.at)) {
    status.textContent = 'The test could not finish.'
    hint.hidden = false
    hint.className = 'hint error'
    hint.textContent = 'Check that you are online, then try again.'
  } else if (last) {
    status.textContent =
      live?.done && Date.now() - last.at < 60000
        ? last.stable ? 'Both runs agreed. Your result is reliable.' : 'Your speed changed a lot between runs.'
        : `Last test: ${timeAgo(last.at)}`
    hint.hidden = true
  }

  if (last) {
    showNumbers(last)
    showVerdict(last)
  }
}

const refresh = () => chrome.storage.local.get(['live', 'last']).then(render).then(() => syncPinTip())

// Redraw whenever background.js saves new numbers.
chrome.storage.onChanged.addListener(refresh)

startBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage('start')
  startBtn.disabled = true
  startBtn.textContent = 'Starting...'
})

// ----- Pin reminder -----
// Shown until TRUST777 is pinned to the toolbar, or until it's closed.
// It appears before and during a test (a good moment, you're waiting anyway)
// and makes room for the results when they arrive.
let wantsPinTip = false
const syncPinTip = () => { $('pin-tip').hidden = !wantsPinTip || !$('verdict').hidden }

async function checkPin() {
  try {
    const { isOnToolbar } = await chrome.action.getUserSettings()
    const { pinTipClosed } = await chrome.storage.local.get('pinTipClosed')
    wantsPinTip = !isOnToolbar && !pinTipClosed
  } catch {
    wantsPinTip = false   // older Chrome versions can't tell us, so we don't show the tip
  }
  syncPinTip()
}
$('pin-close').addEventListener('click', () => {
  wantsPinTip = false
  syncPinTip()
  chrome.storage.local.set({ pinTipClosed: true })
})

refresh()
checkPin()
