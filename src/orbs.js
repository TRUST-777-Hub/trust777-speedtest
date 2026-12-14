// orbs.js: 13 soft white bubbles (plus two slithering snakes from snakes.js) that float around the orange band,
// bump into each other and glow brighter where they overlap, like bubbles in water.
//
// How it works (a tiny physics simulation, about 60 times a second):
// 1. Each bubble has a position, a speed and a size.
// 2. It moves a little every frame and bounces off the edges of the band.
// 3. When two bubbles touch, they push apart like billiard balls (bigger = heavier).
//    We let them overlap a bit first, so they look like they fuse before bouncing.
// 4. A gentle wobble keeps the paths curvy instead of straight lines.
// It pauses when the band is off screen or the tab is hidden, so it costs nothing then.

import { createSnakes } from './snakes.js'

const box = document.querySelector('.orbs')
const COUNT = 13

// People who ask their device for less motion get still bubbles.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (box) {
  box.innerHTML = ''
  const phone = () => window.innerWidth < 720
  const bubbles = []

  for (let i = 0; i < COUNT; i++) {
    const el = document.createElement('span')
    box.append(el)
    bubbles.push({ el, x: 0, y: 0, vx: 0, vy: 0, size: 0, phase: Math.random() * Math.PI * 2 })
  }

  // Give each bubble a size, a random spot and a random direction.
  function setup() {
    const W = box.clientWidth
    const H = box.clientHeight
    const scale = phone() ? 0.55 : 1
    bubbles.forEach((b, i) => {
      b.size = (140 + ((i * 53) % 260)) * scale   // a mix of small, medium and big bubbles
      b.x = Math.random() * Math.max(1, W - b.size)
      b.y = Math.random() * Math.max(1, H - b.size)
      const speed = (60 + Math.random() * 40) * (phone() ? 0.7 : 1) // pixels per second
      const angle = Math.random() * Math.PI * 2
      b.vx = Math.cos(angle) * speed
      b.vy = Math.sin(angle) * speed
      b.el.style.width = b.el.style.height = `${b.size}px`
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0)`
    })
  }

  const snakes = createSnakes(box)

  // The "solid" part of a bubble is smaller than its soft glow,
  // so glows overlap (and fuse) before the bubbles bounce apart.
  const solid = (b) => b.size * 0.22

  function step(dt, time) {
    const W = box.clientWidth
    const H = box.clientHeight

    for (const b of bubbles) {
      // Gentle wobble, like a bubble rising through water
      b.vx += Math.sin(time / 900 + b.phase) * 6 * dt
      b.vy += Math.cos(time / 1100 + b.phase) * 6 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt

      // Bounce off the edges (the glow may slip slightly past the edge)
      const pad = b.size * 0.25
      if (b.x < -pad) { b.x = -pad; b.vx = Math.abs(b.vx) }
      if (b.x > W - b.size + pad) { b.x = W - b.size + pad; b.vx = -Math.abs(b.vx) }
      if (b.y < -pad) { b.y = -pad; b.vy = Math.abs(b.vy) }
      if (b.y > H - b.size + pad) { b.y = H - b.size + pad; b.vy = -Math.abs(b.vy) }
    }

    // Collisions between every pair of bubbles
    for (let i = 0; i < COUNT; i++) {
      for (let j = i + 1; j < COUNT; j++) {
        const a = bubbles[i]
        const b = bubbles[j]
        const dx = (b.x + b.size / 2) - (a.x + a.size / 2)
        const dy = (b.y + b.size / 2) - (a.y + a.size / 2)
        const dist = Math.hypot(dx, dy) || 0.01
        const touch = solid(a) + solid(b)
        if (dist >= touch) continue

        const nx = dx / dist
        const ny = dy / dist
        const ma = a.size * a.size   // bigger bubbles are heavier
        const mb = b.size * b.size

        // Nudge them apart so they don't stick together
        const push = (touch - dist) / 2
        a.x -= nx * push; a.y -= ny * push
        b.x += nx * push; b.y += ny * push

        // Swap momentum along the line between them (a soft, bubbly bounce)
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
        if (closing > 0) {
          const bounce = 0.95
          const k = ((1 + bounce) * closing) / (ma + mb)
          a.vx -= k * mb * nx; a.vy -= k * mb * ny
          b.vx += k * ma * nx; b.vy += k * ma * ny
        }
      }
    }

    // Keep every bubble at a calm, steady speed (never stopping, never racing)
    for (const b of bubbles) {
      const speed = Math.hypot(b.vx, b.vy) || 1
      const f = phone() ? 0.7 : 1
      const target = Math.min(100 * f, Math.max(55 * f, speed))
      b.vx *= target / speed
      b.vy *= target / speed
      b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`
    }
  }

  let last = 0
  let running = false
  function frame(time) {
    if (!running) return
    const dt = Math.min(0.05, (time - (last || time)) / 1000) // seconds since last frame
    last = time
    step(dt, time)
    snakes.update(dt, time)
    snakes.draw()
    requestAnimationFrame(frame)
  }
  function start() {
    if (running || calm) return
    running = true
    last = 0
    requestAnimationFrame(frame)
  }
  const stop = () => { running = false }

  setup()
  start()

  // Pause when the orange band scrolls out of view
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(box)
  // Pause when the tab is hidden
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))
  // New window size: spread the bubbles out again
  let resizeTimer
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => { setup(); snakes.resize() }, 200)
  })
}
