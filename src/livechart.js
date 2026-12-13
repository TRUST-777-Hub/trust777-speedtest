// livechart.js: draws your speed as a moving line graph while the test runs.
// White line = download, dark line = upload. A thin line marks where run 2 starts.
// It uses a <canvas>: a blank picture we draw on with JavaScript, about 8 times a second.
const box = document.querySelector('#live-chart')

if (box) {
  box.innerHTML = `
    <div class="chart-head">
      <span class="chart-title">Speed over time</span>
      <span class="chart-legend"><i class="dl"></i>Download <i class="ul"></i>Upload</span>
    </div>
    <canvas aria-label="Live graph of download and upload speed" role="img"></canvas>
    <p class="chart-peaks" id="chart-peaks"></p>`

  const canvas = box.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const peaks = box.querySelector('#chart-peaks')
  let points = []        // every speed reading: { run, phase, mbps }
  let queued = false     // so we redraw at most once per screen refresh

  // Canvases are sharp only when drawn at the screen's real pixel density.
  function fitToScreen() {
    const ratio = window.devicePixelRatio || 1
    canvas.width = canvas.clientWidth * ratio
    canvas.height = canvas.clientHeight * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  function draw() {
    queued = false
    fitToScreen()
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    ctx.clearRect(0, 0, w, h)
    if (points.length < 2) return

    // Leave 10% headroom above the fastest reading.
    const top = Math.max(...points.map((p) => p.mbps)) * 1.1 || 1
    const x = (i) => (i / (points.length - 1)) * w
    const y = (mbps) => h - 4 - (mbps / top) * (h - 12)

    // A faint line where run 2 begins.
    const second = points.findIndex((p) => p.run === 1)
    if (second > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(x(second), 0)
      ctx.lineTo(x(second), h)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // One line per stretch of download or upload readings.
    let start = 0
    for (let i = 1; i <= points.length; i++) {
      if (i === points.length || points[i].phase !== points[start].phase) {
        const part = points.slice(start, i)
        const isDown = part[0].phase === 'download'
        // Soft filled area under the line
        ctx.beginPath()
        ctx.moveTo(x(start), h)
        part.forEach((p, k) => ctx.lineTo(x(start + k), y(p.mbps)))
        ctx.lineTo(x(i - 1), h)
        ctx.closePath()
        ctx.fillStyle = isDown ? 'rgba(255,255,255,0.22)' : 'rgba(27,27,31,0.14)'
        ctx.fill()
        // The line itself
        ctx.beginPath()
        part.forEach((p, k) => (k ? ctx.lineTo : ctx.moveTo).call(ctx, x(start + k), y(p.mbps)))
        ctx.strokeStyle = isDown ? '#ffffff' : '#1b1b1f'
        ctx.lineWidth = 2.5
        ctx.lineJoin = 'round'
        ctx.stroke()
        start = i
      }
    }
  }

  const redraw = () => {
    if (!queued) { queued = true; requestAnimationFrame(draw) }
  }

  window.addEventListener('trust777:start', () => {
    points = []
    peaks.textContent = ''
    box.hidden = false
    redraw()
  })

  window.addEventListener('trust777:progress', ({ detail }) => {
    // Only download and upload readings go on the graph (ping has no speed).
    if ((detail.phase === 'download' || detail.phase === 'upload') && detail.mbps > 0) {
      points.push(detail)
      redraw()
    }
  })

  window.addEventListener('trust777:result', () => {
    const peak = (phase) => Math.max(0, ...points.filter((p) => p.phase === phase).map((p) => p.mbps))
    const nice = (n) => (n >= 100 ? Math.round(n) : n.toFixed(1))
    peaks.textContent = `Peak download ${nice(peak('download'))} Mbps · Peak upload ${nice(peak('upload'))} Mbps`
    redraw()
  })

  window.addEventListener('resize', redraw)
}
