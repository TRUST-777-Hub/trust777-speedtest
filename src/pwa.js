// pwa.js: turns the website into an app you can install on Android (and iPhone).
// 1. Registers the service worker (public/sw.js)
// 2. Shows an "Install on Android" button when Chrome says the app can be installed
// 3. Hides the install box inside the installed app, and the Windows card on phones
import './pwa.css'

const installButton = document.querySelector('#install-btn')
const installHelp = document.querySelector('#install-help')
const androidBox = document.querySelector('#android-app')

// 1. Only on the live https site. Skipped in the Windows app and while developing.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js')
  })
}

// 3. Already opened as an installed app? Then there is nothing to install.
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
if (installed && androidBox) androidBox.hidden = true

// On a phone, the Windows download is no use, so hide the Windows card.
const windowsBox = document.querySelector('.app-card:not(#android-app)')
if (/Android|iPhone|iPod/i.test(navigator.userAgent) && windowsBox) windowsBox.hidden = true

// 2. Chrome on Android fires this event when the app is ready to install.
//    We keep it, and show the real install popup when the button is pressed.
let installPrompt = null
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event
})

installButton?.addEventListener('click', async () => {
  if (installPrompt) {
    installPrompt.prompt()
    await installPrompt.userChoice
    installPrompt = null
  } else {
    // No popup available (other browser, iPhone, or already installed): show the manual steps.
    installHelp.hidden = false
  }
})

window.addEventListener('appinstalled', () => {
  installButton.textContent = 'Installed. Find TRUST777 on your home screen'
  installButton.disabled = true
})
