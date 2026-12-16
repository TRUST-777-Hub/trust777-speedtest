// gauge.js: the racing-dashboard speedometer.
// A 240-degree dial with speed numbers around it (0, 5, 10, 50 ... 1000 Mbps),
// tick marks that light up as the needle passes, and a needle on a spring,
// so it swings and settles like the rev counter in a car.
//
// The numbers are spaced evenly (like most speed test dials), and the needle
// moves in straight lines between them. So when the needle points at "100",
// the speed really is 100 Mbps. Faster than 1000? The dial switches to a
// 0 to 5000 scale on the fly.

import './gauge.css'

const SCALES = [
  [0, 5, 10, 50, 100, 250, 500, 750, 1000],
  [0, 10, 50, 100, 250, 500, 1000, 2500, 5000],
]
const SWEEP = 240                // degrees from the first number to the last
const CX = 120, CY = 120         // centre of the dial (in SVG units)
const R_ARC = 96                 // radius of the coloured arc
const MINOR = 4                  // small ticks between two numbers

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const rad = (deg) => (deg * Math.PI) / 180
// Point on a circle. 0 degrees = straight up, positive = clockwise.
const at = (deg, r) => [CX + r * Math.sin(rad(deg)), CY - r * Math.cos(rad(deg))]
const fmt = (n) => n.toFixed(2).replace(/\.?0+$/, '')

// Rounds like the rest of the site: 1 decimal under 100, whole numbers above.
const show = (value) => (value >= 100 ? Math.round(value) : value.toFixed(1))

export function createGauge(root) {
  const svg = root.querySelector('svg')
  const readout = root.querySelector('#live-speed')
  const mode = root.querySelector('#gauge-mode')

  const start = -SWEEP / 2
  const [x1, y1] = at(start, R_ARC)
  const [x2, y2] = at(-start, R_ARC)
  const arc = `M${fmt(x1)} ${fmt(y1)} A${R_ARC} ${R_ARC} 0 1 1 ${fmt(x2)} ${fmt(y2)}`

  // Tick marks: a long one at every number, short ones in between.
  const steps = (SCALES[0].length - 1) * (MINOR + 1)
  let ticks = ''
  for (let i = 0; i <= steps; i++) {
    const major = i % (MINOR + 1) === 0
    const deg = start + (SWEEP * i) / steps
    const [ax, ay] = at(deg, major ? 75 : 79)
    const [bx, by] = at(deg, 85)
    ticks += `<line class="tick${major ? ' major' : ''}" x1="${fmt(ax)}" y1="${fmt(ay)}" x2="${fmt(bx)}" y2="${fmt(by)}"/>`
  }

  // Number labels sit just inside the ticks.
  const labels = SCALES[0]
    .map((_, i) => {
      const deg = start + (SWEEP * i) / (SCALES[0].length - 1)
      const [lx, ly] = at(deg, 63)
      return `<text class="gauge-num" x="${fmt(lx)}" y="${fmt(ly)}"></text>`
    })
    .join('')

  svg.setAttribute('viewBox', '0 0 240 206')
  svg.innerHTML = `
    <path class="gauge-track" d="${arc}" pathLength="100"/>
    <path class="gauge-fill" d="${arc}" pathLength="100"/>
    <g class="gauge-ticks">${ticks}</g>
    <g class="gauge-nums">${labels}</g>
    <g class="gauge-needle">
      <path d="M${CX - 3.2} ${CY} L${CX - 0.9} ${CY - 74} L${CX + 0.9} ${CY - 74} L${CX + 3.2} ${CY} Z"/>
      <circle class="hub" cx="${CX}" cy="${CY}" r="9"/>
      <circle class="hub-dot" cx="${CX}" cy="${CY}" r="3.4"/>
    </g>`

  const fill = svg.querySelector('.gauge-fill')
  const needle = svg.querySelector('.gauge-needle')
  const tickEls = [...svg.querySelectorAll('.tick')]
  const numEls = [...svg.querySelectorAll('.gauge-num')]

  let scale = 0
  function useScale(index) {
    scale = index
    SCALES[index].forEach((n, i) => (numEls[i].textContent = n))
    root.classList.toggle('big-scale', index === 1)
  }
  useScale(0)

  // Speed (Mbps) -> how far round the dial (0 to 1), and back again.
  function toFraction(mbps) {
    const s = SCALES[scale]
    if (!(mbps > 0)) return 0
    if (mbps >= s[s.length - 1]) return 1
    let i = 0
    while (mbps >= s[i + 1]) i++
    return (i + (mbps - s[i]) / (s[i + 1] - s[i])) / (s.length - 1)
  }
  function toMbps(fraction) {
    const s = SCALES[scale]
    const pos = Math.min(Math.max(fraction, 0), 1) * (s.length - 1)
    const i = Math.min(Math.floor(pos), s.length - 2)
    return s[i] + (pos - i) * (s[i + 1] - s[i])
  }

  // The spring: the needle accelerates towards the target and overshoots a
  // tiny bit before settling, like a real gauge. Only runs while moving.
  let target = 0        // where the needle should go (0 to 1)
  let targetMbps = 0    // the exact speed, so the final number is never rounded by the spring
  let pos = 0, speed = 0
  let running = false
  let last = 0
  let litCount = -1

  function draw() {
    const p = Math.min(Math.max(pos, 0), 1.02)
    needle.setAttribute('transform', `rotate(${(start + SWEEP * p).toFixed(2)} ${CX} ${CY})`)
    fill.style.strokeDashoffset = (100 * (1 - Math.min(p, 1))).toFixed(2)
    const lit = Math.round(Math.min(p, 1) * steps + 0.001)
    if (lit !== litCount) {
      tickEls.forEach((t, i) => t.classList.toggle('on', i <= lit && p > 0.002))
      numEls.forEach((t, i) => t.classList.toggle('on', i * (MINOR + 1) <= lit && p > 0.002))
      litCount = lit
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const stiffness = 140, damping = 17     // a bit less than "critical" = a small overshoot
    speed += (stiffness * (target - pos) - damping * speed) * dt
    pos += speed * dt
    const settled = Math.abs(target - pos) < 0.0005 && Math.abs(speed) < 0.001
    if (settled) { pos = target; speed = 0 }
    draw()
    readout.textContent = show(settled ? targetMbps : toMbps(Math.max(pos, 0)))
    if (settled) running = false
    else requestAnimationFrame(frame)
  }

  function kick() {
    if (calm) {
      pos = target
      draw()
      readout.textContent = show(targetMbps)
      return
    }
    if (!running) {
      running = true
      last = performance.now()
      requestAnimationFrame(frame)
    }
  }

  return {
    // Move the needle to a speed in Mbps.
    set(mbps) {
      if (mbps > SCALES[0][SCALES[0].length - 1] && scale === 0) useScale(1)
      targetMbps = mbps > 0 ? mbps : 0
      target = toFraction(targetMbps)
      kick()
    },
    // Small word under the number: Download, Upload, Ping...
    mode(text) {
      if (mode && mode.textContent !== text) mode.textContent = text
    },
    // 'idle' (big Start button in the middle), 'testing' or 'done'.
    state(name) {
      root.classList.toggle('is-idle', name === 'idle')
      root.classList.toggle('testing', name === 'testing')
      root.classList.toggle('is-done', name === 'done')
      if (name === 'testing') useScale(0)
    },
  }
}
