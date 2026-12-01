// main.js is the starting point for all our JavaScript.
// Vite sees this import and loads our styles into the page.
import './style.css'

// For now we only check that the button is wired up.
// The real speed test arrives in Milestone 2.
const startButton = document.querySelector('#start-btn')
const phaseText = document.querySelector('#phase')

startButton.addEventListener('click', () => {
  phaseText.textContent = 'The test engine arrives in Milestone 2 🚀'
})
