// stats.js: counts visits and tests, and shows the totals on the page.
// Every page load adds 1 visit. Every Start click adds 1 test.
// We only store two numbers. Nothing about who you are.

// The counter lives on our website. The full address is written out because
// the Windows app uses this file too, and it isn't running on the website.
const API = 'https://trust777speedtester.com/api'

// Find the counter line. If the page doesn't have one, create it under the Start button.
let statsLine = document.querySelector('#site-stats')
if (!statsLine) {
  statsLine = document.createElement('p')
  statsLine.id = 'site-stats'
  statsLine.className = 'site-stats'
  document.querySelector('#start-btn')?.insertAdjacentElement('afterend', statsLine)
}

// 1234567 -> "1,234,567"
const nice = (n) => n.toLocaleString('en-US')

function show(stats) {
  if (!stats) return
  statsLine.textContent = `${nice(stats.visits)} visitors · ${nice(stats.tests)} speed tests run`
}

// While you develop on localhost we only READ the numbers,
// so your own testing doesn't inflate the real count.
const isLocal = import.meta.env.DEV

// If the counter can't be reached, the speed test still works. We just hide the line.
async function call(path, method) {
  try {
    const response = await fetch(API + path, { method })
    return response.ok ? await response.json() : null
  } catch {
    return null
  }
}

export function countVisit() {
  call(isLocal ? '/stats' : '/count?type=visits', isLocal ? 'GET' : 'POST').then(show)
}

export function countTest() {
  call(isLocal ? '/stats' : '/count?type=tests', isLocal ? 'GET' : 'POST').then(show)
}
