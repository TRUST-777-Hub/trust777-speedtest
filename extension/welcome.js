// welcome.js: checks once a second whether TRUST777 has been pinned,
// and celebrates when it is.
const box = document.getElementById('pin-check')
const text = document.getElementById('pin-text')

async function check() {
  try {
    const { isOnToolbar } = await chrome.action.getUserSettings()
    box.classList.toggle('ok', isOnToolbar)
    text.textContent = isOnToolbar
      ? "Pinned. You're all set! Click the orange cloud any time to test your speed."
      : 'Waiting for you to pin TRUST777...'
  } catch {
    box.hidden = true   // older Chrome versions can't tell us, so we hide this box
  }
}

check()
setInterval(check, 1000)
