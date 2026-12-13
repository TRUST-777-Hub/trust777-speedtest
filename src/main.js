// main.js is the starting point for all our JavaScript.
// It controls the PAGE. Measuring lives in speedtest.js, maths in results.js.
import './style.css'
import { runOneTest } from './speedtest.js'
import { combineRuns } from './results.js'
import { rate, activities, tips, LEVELS } from './insights.js'
import { countVisit, countTest } from './stats.js'

countVisit()   // this page load counts as 1 visit

const TOTAL_RUNS = 2

// Find the parts of the page we want to control, using their ids.
const startButton = document.querySelector('#start-btn')
const phaseText = document.querySelector('#phase')
const afterTest = document.querySelector('#after-test')
const liveSpeed = document.querySelector('#live-speed')
const gaugeFill = document.querySelector('.gauge-fill')
const runDots = document.querySelectorAll('.runs li')
const runSummary = document.querySelector('#run-summary')
const fields = {
  download: document.querySelector('#download'),
  upload: document.querySelector('#upload'),
  ping: document.querySelector('#ping'),
  jitter: document.querySelector('#jitter'),
}

// The rating box goes at the top of the "after the test" area.
// We create it here with JavaScript, so index.html doesn't need to change.
afterTest.insertAdjacentHTML('afterbegin', '<section id="verdict" class="section"></section>')
const verdict = document.querySelector('#verdict')
const tipsSection = document.querySelector('#tips')

// Friendly text for each phase the engine reports.
const PHASE_TEXT = {
  latency: 'measuring ping and jitter',
  download: 'measuring download speed',
  upload: 'measuring upload speed',
}

// Rounds a number for display: 1 decimal place for small numbers, none for big ones.
const show = (value) => (value >= 100 ? Math.round(value) : value.toFixed(1))

// Writes the 4 numbers into the cards.
function showNumbers(numbers) {
  for (const name in fields) {
    fields[name].textContent = numbers[name] > 0 ? show(numbers[name]) : '--'
  }
}

// ----- The gauge -----
// More colours: we replace the 2-colour gradient with 4 colours, from blue to pink.
document.querySelector('#brand').innerHTML = `
  <stop offset="0" stop-color="#2f6bff" />
  <stop offset="0.35" stop-color="#00c2ff" />
  <stop offset="0.7" stop-color="#ca6ce6" />
  <stop offset="1" stop-color="#ff5fa2" />`

const gauge = document.querySelector('.gauge')
const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let gaugeTarget = 0   // the speed we want to show
let gaugeShown = 0    // the speed currently drawn (it chases the target)

// Draws the arc and the number. The arc is 252 units long: 252 = empty, 0 = full.
// We use a "log scale" so 10, 100 and 1000 Mbps are spread evenly.
// Otherwise everything under 100 Mbps would barely move the needle.
function drawGauge(mbps) {
  const fraction = Math.min(Math.log10(1 + mbps) / Math.log10(1001), 1)
  gaugeFill.style.strokeDashoffset = 252 * (1 - fraction)
  liveSpeed.textContent = show(mbps)
}

// The animation loop. The browser calls it about 60 times a second.
// Each time, the shown speed moves 25% of the way to the target,
// which looks fast and smooth instead of jumpy.
function animateGauge() {
  gaugeShown += (gaugeTarget - gaugeShown) * (calmMotion ? 1 : 0.25)
  drawGauge(gaugeShown)
  requestAnimationFrame(animateGauge)
}
requestAnimationFrame(animateGauge)

// Other code just sets the target; the loop does the drawing.
function setGauge(mbps) {
  gaugeTarget = mbps
}

// Fills in the rating, the activity scores and the Windows tips.
// The `...${}...` strings are "template literals": text with values dropped in.
function showInsights(result) {
  const rating = rate(result.download)
  const list = activities(result)

  // A 5-part bar: filled parts = level + 1. Poor (level 0) turns red.
  const meter = (level) =>
    `<span class="meter" aria-hidden="true">${LEVELS.map((_, i) => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>`

  verdict.innerHTML = `
    <div class="verdict-head">
      <div>
        <p class="verdict-label">Your connection is</p>
        <h2 class="rating rating-${rating.tone}">${rating.label}</h2>
      </div>
    </div>
    <ul class="activities">
      ${list
        .map(
          (a) => `
        <li class="level-${a.level}">
          <strong>${a.name}</strong>
          <div class="activity-level">
            ${meter(a.level)}
            <span class="status">${a.label}</span>
          </div>
          <p class="activity-note">${a.note}</p>
          <small>Needs ${a.need}<br />You: ${a.you}</small>
        </li>`,
        )
        .join('')}
    </ul>`

  // Show the 3 most useful tips straight away. The rest open on click.
  const all = tips(result)
  const card = (t) => `
        <li>
          <h3>${t.title}</h3>
          <p>${t.why}</p>
          <p class="how"><b>How:</b> ${t.steps}</p>
        </li>`

  tipsSection.innerHTML = `
    <h2>Safe ways to speed things up on Windows</h2>
    <p>Picked for your result. Every change can be switched back at any time.</p>
    <ol class="tips">${all.slice(0, 3).map(card).join('')}</ol>
    ${
      all.length > 3
        ? `<details class="more-tips">
             <summary>Show ${all.length - 3} more tips</summary>
             <ol class="tips" start="4">${all.slice(3).map(card).join('')}</ol>
           </details>`
        : ''
    }`
}

// Colours the run dots: done, running now, or waiting.
function setRunDots(currentRun) {
  runDots.forEach((dot, index) => {
    dot.classList.toggle('done', index < currentRun)
    dot.classList.toggle('active', index === currentRun)
  })
}

startButton.addEventListener('click', async () => {
  countTest()  // each Start click counts as 1 test

  // 1. Reset the page and lock the button.
  startButton.disabled = true
  startButton.textContent = 'Testing...'
  afterTest.hidden = true
  runSummary.textContent = ''
  showNumbers({})
  setGauge(0)
  gauge.classList.add('testing')   // switches on the colour glow
  window.dispatchEvent(new CustomEvent('trust777:start'))   // tells the live graph to start fresh

  // 2. Run the test twice in a row, keeping every result.
  const runs = []
  for (let i = 0; i < TOTAL_RUNS; i++) {
    setRunDots(i)

    const run = await runOneTest((phase, numbers, liveMbps) => {
      phaseText.textContent = `Run ${i + 1} of ${TOTAL_RUNS}: ${PHASE_TEXT[phase] ?? 'testing'}...`
      showNumbers(numbers)
      setGauge(liveMbps)
      // Tells the live graph (livechart.js) about every new speed reading.
      window.dispatchEvent(new CustomEvent('trust777:progress', { detail: { run: i, phase, mbps: liveMbps } }))
    })

    // If nothing could be measured, the test server was unreachable.
    if (run.download === 0 && run.upload === 0) {
      phaseText.textContent = "We couldn't reach the test server. Check your connection and try again."
      setRunDots(-1)
      setGauge(0)
      gauge.classList.remove('testing')
      startButton.disabled = false
      startButton.textContent = 'Try again'
      return
    }

    runs.push(run)
    console.log(`TRUST777 run ${i + 1}:`, run)
  }

  // 3. Combine the 2 runs into one answer and show it.
  const final = combineRuns(runs)
  console.log('TRUST777 final result:', final)
  setRunDots(TOTAL_RUNS)
  gauge.classList.remove('testing')
  showNumbers(final)
  setGauge(final.download)

  runSummary.textContent = runs
    .map((run, i) => `Run ${i + 1}: ${show(run.download)} down / ${show(run.upload)} up`)
    .join('   ·   ')

  phaseText.textContent = final.stable
    ? 'Both runs agreed. Your result is reliable.'
    : 'Your speed changed a lot between runs. Another device or Wi-Fi interference may be using your connection.'

  showInsights(final)
  afterTest.hidden = false

  // Tell other parts of the page (like the Share button in share.js) the final result.
  window.dispatchEvent(new CustomEvent('trust777:result', { detail: { ...final, label: rate(final.download).label } }))
  startButton.disabled = false
  startButton.textContent = 'Test again'
})
