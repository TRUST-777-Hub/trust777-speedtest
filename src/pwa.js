// pwa.js: turns the website into an app you can install on Android, iPhone and iPad.
// 1. Registers the service worker (public/sw.js)
// 2. Android: shows the real "Install" popup when Chrome says the app can be installed
// 3. iPhone and iPad: Apple has no install popup, so we show the Add to Home Screen steps
// 4. Hides the install box inside the installed app, and the Windows card on phones
import './pwa.css'

const installButton = document.querySelector('#install-btn')
const androidHelp = document.querySelector('#install-help')
const iosHelp = document.querySelector('#install-help-ios')
const phoneBox = document.querySelector('#android-app')
const windowsBox = document.querySelector('.app-card:not(#android-app)')

// Which device is this? (iPads say "Macintosh" but have a touch screen.)
const ua = navigator.userAgent
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
const isPhone = isIOS || /Android/i.test(ua)

// 1. Only on the live https site. Skipped in the Windows app and while developing.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js')
  })
}

// 4. Already opened as an installed app? Then there is nothing to install.
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
if (installed && phoneBox) phoneBox.hidden = true

// 4. On a phone or tablet, the Windows download is no use, so hide that card.
if (isPhone && windowsBox) windowsBox.hidden = true

// 3. On iPhone and iPad, turn the card into an iPhone card.
if (isIOS && phoneBox) {
  phoneBox.querySelector('#phone-title').textContent = 'iPhone and iPad'
  installButton.textContent = 'Add to Home Screen'
  phoneBox.querySelector('#phone-note').textContent = 'Works in Safari, and in Chrome or Edge on iOS 16.4 and newer.'
}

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
    // No popup available (iPhone, other browsers, or already installed): show the right steps.
    ;(isIOS ? iosHelp : androidHelp).hidden = false
  }
})

window.addEventListener('appinstalled', () => {
  installButton.textContent = 'Installed. Find TRUST777 on your home screen'
  installButton.disabled = true
})
