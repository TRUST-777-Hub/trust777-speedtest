// fx.js: a little celebration when someone presses Start test or Test again.
// 1. About 10 tiny stars burst out of the button
// 2. A quick double shockwave ring that vanishes in under half a second
// Pure CSS animations on a few tiny elements, so it costs almost nothing
// and never touches the speed test itself. Everything removes itself afterwards.
import './fx.css'
import './orbs.css'   // the bubbles in the orange band
import './orbs.js'    // makes the bubbles float and bump into each other
import './piano.js'   // a piano note on every button press

const button = document.querySelector('#start-btn')
const STAR_COUNT = 10

// People who ask their device for less motion get no effects.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

button?.addEventListener('click', () => {
  if (calm) return
  const box = button.getBoundingClientRect()
  // The button's centre, measured from the top of the page (so scrolling doesn't move it).
  const x = box.left + box.width / 2 + window.scrollX
  const y = box.top + box.height / 2 + window.scrollY

  // 1. Stars: each one flies out at its own angle and distance.
  for (let i = 0; i < STAR_COUNT; i++) {
    const star = document.createElement('span')
    star.className = 'fx-star'
    const angle = (i / STAR_COUNT) * Math.PI * 2 + Math.random() * 0.5
    const distance = box.width / 2 + 20 + Math.random() * 50
    star.style.left = `${x}px`
    star.style.top = `${y}px`
    star.style.setProperty('--dx', `${Math.cos(angle) * distance}px`)
    star.style.setProperty('--dy', `${Math.sin(angle) * distance * 0.7}px`)
    star.style.setProperty('--size', `${8 + Math.random() * 8}px`)
    star.addEventListener('animationend', () => star.remove())
    document.body.append(star)
  }

  // 2. Shockwave: two quick rings that snap outward and vanish (under half a second).
  for (const extra of ['', 'second']) {
    const ring = document.createElement('span')
    ring.className = `fx-ring ${extra}`
    ring.style.left = `${x}px`
    ring.style.top = `${y}px`
    ring.style.width = `${box.width}px`
    ring.style.height = `${box.height}px`
    ring.addEventListener('animationend', () => ring.remove())
    document.body.append(ring)
  }
})
