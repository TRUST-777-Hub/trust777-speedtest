// reallife.js: "Your speed in real life".
// Mbps means little to most people, so we turn your result into things you
// actually do: how long a 4K movie, a big game or a phone backup takes.
// The bars race each other when they scroll into view: a short wait fills
// almost instantly, a long one takes a few seconds, so you can feel the difference.
// Each bar ends at a length that shows its wait next to the longest one.
// Maths: seconds = size in megabytes x 8 (bits per byte) / your Mbps.

const DOWNLOADS = [
  { name: 'A song', size: 8 },
  { name: 'An app update', size: 500 },
  { name: 'HD movie', size: 4000 },
  { name: '4K movie', size: 15000 },
  { name: 'Big PC game', size: 100000 },
]
const UPLOADS = [
  { name: 'A photo', size: 5 },
  { name: '4K video, 1 min', size: 350 },
  { name: 'HD video, 1 hour', size: 2000 },
  { name: 'Full phone backup', size: 50000 },
]

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 8 MB, 500 MB, 4 GB, 100 GB
const size = (mb) => (mb >= 1000 ? `${mb / 1000} GB` : `${mb} MB`)

// 0.4 -> "under 1 s", 75 -> "1 min 15 s", 5400 -> "1 h 30 min"
function duration(seconds) {
  if (seconds < 1) return 'under 1 s'
  if (seconds < 60) return `${Math.round(seconds)} s`
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60), s = Math.round(seconds % 60)
    return s && m < 10 ? `${m} min ${s} s` : `${Math.round(seconds / 60)} min`
  }
  const h = Math.floor(seconds / 3600), m = Math.round((seconds % 3600) / 60)
  return m ? `${h} h ${m} min` : `${h} h`
}

// How long the bar takes to fill on screen: 0.3 s for instant things, up to 3.5 s.
const animTime = (seconds) => Math.min(3.5, Math.max(0.3, 0.6 + Math.log10(1 + seconds) * 0.8))

const section = document.createElement('section')
section.id = 'real-life'
section.className = 'section'
section.hidden = true
document.querySelector('#verdict')?.after(section)

let result = null
let showing = 'download'

function cards() {
  const mbps = showing === 'download' ? result.download : result.upload
  const items = showing === 'download' ? DOWNLOADS : UPLOADS
  const longest = (items[items.length - 1].size * 8) / mbps
  return items
    .map((item) => {
      const seconds = (item.size * 8) / mbps
      // Bar length: this wait compared with the longest one, on a log scale
      // (so 1 second and 1 minute still look different next to 2 hours).
      const share = Math.max(0.04, Math.log10(1 + seconds) / Math.log10(1 + longest))
      return `
        <li style="--fill-time:${animTime(seconds).toFixed(2)}s; --w:${share.toFixed(3)}">
          <div class="rl-top"><strong>${item.name}</strong><span>${size(item.size)}</span></div>
          <div class="rl-bar"><i></i></div>
          <p class="rl-time">${duration(seconds)}</p>
        </li>`
    })
    .join('')
}

function render() {
  const fourK = (DOWNLOADS[3].size * 8) / result.download
  section.innerHTML = `
    <div class="rl-head">
      <div>
        <p class="verdict-label">Your speed in real life</p>
        <h2>A 4K movie downloads in ${duration(fourK)}</h2>
      </div>
      <div class="rl-toggle" role="group" aria-label="Show download or upload times">
        <button type="button" data-show="download" aria-pressed="${showing === 'download'}">Download</button>
        <button type="button" data-show="upload" aria-pressed="${showing === 'upload'}">Upload</button>
      </div>
    </div>
    <ol class="rl-list">${cards()}</ol>`
  race()
}

// Starts the bars when the section is on screen (or straight away if motion is off).
let watcher = null
function race() {
  const list = section.querySelector('.rl-list')
  if (calm || !('IntersectionObserver' in window)) { list.classList.add('go'); return }
  watcher?.disconnect()
  watcher = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      requestAnimationFrame(() => list.classList.add('go'))
      watcher.disconnect()
    }
  }, { threshold: 0.35 })
  watcher.observe(list)
}

section.addEventListener('click', (event) => {
  const button = event.target.closest('[data-show]')
  if (!button || button.dataset.show === showing) return
  showing = button.dataset.show
  render()
})

window.addEventListener('trust777:result', ({ detail }) => {
  if (!(detail.download > 0) || !(detail.upload > 0)) { section.hidden = true; return }
  result = detail
  showing = 'download'
  section.hidden = false
  render()
})
