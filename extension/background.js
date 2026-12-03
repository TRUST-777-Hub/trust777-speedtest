// background.js: runs behind the scenes, even when the popup is closed.
// 1. Runs the speed test, so closing the popup doesn't stop it
// 2. Shows the live speed, then the result, on the toolbar icon
// 3. Opens the welcome page (with pinning steps) right after install
// 4. Sets the goodbye page shown after someone uninstalls
import './window-shim.js'                     // must come first, see that file
import { runOneTest } from '../src/speedtest.js'
import { combineRuns } from '../src/results.js'

const SITE = 'https://trust777-speedtest.trust7.workers.dev'
const TOTAL_RUNS = 2

// ----- Install and uninstall -----
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: 'welcome.html' })
})
chrome.runtime.setUninstallURL(`${SITE}/goodbye/`)

// ----- The toolbar icon badge -----
chrome.action.setBadgeBackgroundColor({ color: '#1b1b1f' })
chrome.action.setBadgeTextColor?.({ color: '#ffffff' })
const badge = (mbps) =>
  chrome.action.setBadgeText({ text: mbps ? String(Math.round(mbps)).slice(0, 4) : '' })

// If Chrome restarted this script in the middle of a test, that test is gone.
// Mark it as stopped so the popup never shows a test that isn't running.
chrome.storage.local.get('live').then(({ live }) => {
  if (live?.running) chrome.storage.local.set({ live: { ...live, running: false, error: true } })
})

// ----- The test -----
// The popup sends 'start'. Progress is saved to chrome.storage about 8 times
// a second; the popup listens and redraws. Those saves also keep this
// background script awake until the test finishes.
let running = false

chrome.runtime.onMessage.addListener((message) => {
  if (message === 'start' && !running) startTest()
})

async function startTest() {
  running = true
  const save = (live) => chrome.storage.local.set({ live: { running: true, ...live, at: Date.now() } })
  await save({ run: 1, phase: 'latency', numbers: {}, speed: 0 })

  // Adds 1 to the "speed tests run" total on the website. Nothing about you is sent.
  fetch(`${SITE}/api/count?type=tests`, { method: 'POST' }).catch(() => {})

  try {
    const runs = []
    for (let i = 0; i < TOTAL_RUNS; i++) {
      const run = await runOneTest((phase, numbers, speed) => {
        save({ run: i + 1, phase, numbers, speed })
        if (speed) badge(speed)
      })
      if (!run.download) throw new Error('No data')
      runs.push(run)
    }
    const final = combineRuns(runs)
    await chrome.storage.local.set({
      live: { running: false, done: true, at: Date.now() },
      last: { ...final, at: Date.now() },
    })
    badge(final.download)
  } catch {
    await chrome.storage.local.set({ live: { running: false, error: true, at: Date.now() } })
    badge(0)
  }
  running = false
}
