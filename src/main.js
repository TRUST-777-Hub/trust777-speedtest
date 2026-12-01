// main.js is the starting point for all our JavaScript.
// Vite sees this import and loads our styles into the page.
import './style.css'

// Find the parts of the page we want to control, using their ids.
const startButton = document.querySelector('#start-btn')
const phaseText = document.querySelector('#phase')
const afterTest = document.querySelector('#after-test')

// For now, clicking Start just shows the "after the test" sections,
// so you can preview them. The real speed test arrives in Milestone 2.
startButton.addEventListener('click', () => {
  phaseText.textContent = 'Test finished. Here is what your numbers mean.'
  afterTest.hidden = false
  afterTest.scrollIntoView({ behavior: 'smooth' })
})