// main.js is the starting point for all our JavaScript.
// It controls the PAGE. The measuring itself lives in speedtest.js.
import './style.css'
import { runOneTest } from './speedtest.js'

// Find the parts of the page we want to control, using their ids.
const startButton = document.querySelector('#start-btn')
const phaseText = document.querySelector('#phase')
const afterTest = document.querySelector('#after-test')
const liveSpeed = document.querySelector('#live-speed')
const fields = {
  download: document.querySelector('#download'),
  upload: document.querySelector('#upload'),
  ping: document.querySelector('#ping'),
  jitter: document.querySelector('#jitter'),
}

// Friendly text for each phase the engine reports.
const PHASE_TEXT = {
  latency: 'Measuring ping and jitter...',
  download: 'Measuring download speed...',
  upload: 'Measuring upload speed...',
}

// Rounds a number for display: 1 decimal place for small numbers, none for big ones.
const show = (value) => (value >= 100 ? Math.round(value) : value.toFixed(1))

// Writes the 4 numbers into the cards.
function showNumbers(numbers) {
  for (const name in fields) {
    fields[name].textContent = numbers[name] > 0 ? show(numbers[name]) : '--'
  }
}

startButton.addEventListener('click', async () => {
  // 1. Lock the button so nobody starts two tests at once.
  startButton.disabled = true
  startButton.textContent = 'Testing...'
  afterTest.hidden = true

  // 2. Run the test. "await" pauses here until the test finishes,
  //    while onProgress keeps the page updated in the meantime.
  const result = await runOneTest((phase, numbers) => {
    phaseText.textContent = PHASE_TEXT[phase] ?? 'Testing...'
    showNumbers(numbers)
    // The big gauge number shows whatever direction we're measuring right now.
    const current = phase === 'upload' ? numbers.upload : numbers.download
    liveSpeed.textContent = show(current)
  })

  // 3. If nothing could be measured, the test server was unreachable.
  //    Tell the person plainly instead of showing zeros.
  if (result.download === 0 && result.upload === 0) {
    phaseText.textContent = "We couldn't reach the test server. Check your connection and try again."
    startButton.disabled = false
    startButton.textContent = 'Try again'
    return
  }

  // 4. Show the final numbers and log them for checking.
  showNumbers(result)
  liveSpeed.textContent = show(result.download)
  console.log('TRUST777 result:', result)

  phaseText.textContent = 'Test finished. Here is what your numbers mean.'
  afterTest.hidden = false
  startButton.disabled = false
  startButton.textContent = 'Test again'
})