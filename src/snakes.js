// snakes.js: two soft white snakes that slither between the bubbles.
// Each snake is just a list of the places its head has been.
// Every frame the head moves forward, turns a little (randomly, plus a side-to-side
// wiggle), and we draw a line through its recent positions that gets thinner
// toward the tail. Each snake has its own speed, rhythm and turning, so they
// never move in the same direction at the same time.

export function createSnakes(box) {
  const canvas = document.createElement('canvas')
  canvas.className = 'orb-snakes'
  box.append(canvas)
  const ctx = canvas.getContext('2d')
  const phone = () => window.innerWidth < 720

  const snakes = [0, 1].map((i) => ({
    x: 0, y: 0,
    heading: Math.random() * Math.PI * 2,
    turn: 0,                         // how fast it is turning right now
    speed: 0,
    rhythm: 0.6 + i * 0.35,          // each snake slithers at its own pace
    phase: Math.random() * 10,
    trail: [],
  }))

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = box.clientWidth * ratio
    canvas.height = box.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    snakes.forEach((s, i) => {
      // Start them on opposite sides, heading different ways
      s.x = box.clientWidth * (i ? 0.75 : 0.25)
      s.y = box.clientHeight * (i ? 0.7 : 0.3)
      s.heading = i ? Math.PI * 1.25 : Math.PI * 0.15
      s.trail = []
    })
  }

  function update(dt, time) {
    const W = box.clientWidth
    const H = box.clientHeight
    const small = phone()
    const length = small ? 34 : 48            // how many points make up the body
    const margin = 60

    for (const s of snakes) {
      // Speed rises and falls in bursts, each snake on its own rhythm
      const burst = 0.65 + 0.35 * Math.sin(time / 1000 * s.rhythm + s.phase)
      s.speed = (small ? 70 : 95) * burst

      // Wander: change the turning a little at random, keep it gentle
      s.turn += (Math.random() - 0.5) * 3 * dt
      s.turn = Math.max(-1.1, Math.min(1.1, s.turn))
      s.heading += s.turn * dt

      // Steer back toward the middle when close to an edge
      if (s.x < margin || s.x > W - margin || s.y < margin || s.y > H - margin) {
        const toCentre = Math.atan2(H / 2 - s.y, W / 2 - s.x)
        let diff = toCentre - s.heading
        diff = Math.atan2(Math.sin(diff), Math.cos(diff))
        s.heading += diff * 2.2 * dt
      }

      // The side-to-side slither
      const wiggle = Math.sin(time / 1000 * 2.6 * s.rhythm + s.phase) * 0.7
      const dir = s.heading + wiggle
      s.x += Math.cos(dir) * s.speed * dt
      s.y += Math.sin(dir) * s.speed * dt

      // Remember a point roughly every 6 pixels
      const last = s.trail[0]
      if (!last || Math.hypot(s.x - last.x, s.y - last.y) > (small ? 4.5 : 6)) {
        s.trail.unshift({ x: s.x, y: s.y })
        if (s.trail.length > length) s.trail.pop()
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, box.clientWidth, box.clientHeight)
    const thick = phone() ? 9 : 13
    ctx.lineCap = 'round'
    for (const s of snakes) {
      const t = [{ x: s.x, y: s.y }, ...s.trail]
      for (let i = 1; i < t.length; i++) {
        const k = 1 - i / t.length                      // 1 at the head, 0 at the tail
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5 + thick * Math.sqrt(k)   // thick head, thin tail
        ctx.beginPath()
        ctx.moveTo(t[i - 1].x, t[i - 1].y)
        ctx.lineTo(t[i].x, t[i].y)
        ctx.stroke()
      }
      // A soft glowing head (the whole canvas is see-through, set in orbs.css)
      const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, thick * 1.6)
      glow.addColorStop(0, 'rgba(255,255,255,1)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(s.x, s.y, thick * 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  resize()
  return { resize, update, draw }
}
