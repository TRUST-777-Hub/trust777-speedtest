// app.js: small touches that make the Windows app feel like a real Windows app.
// On the website this file does nothing, except the one shared fix at the bottom.
//
// Inside the app (Tauri) we:
// 1. mark the page with "is-app", so CSS can hide things you don't need there
//    (like the "Get the app" section: you already have it)
// 2. open links to other websites in your normal browser, not inside the app
// 3. hide the web-browser right-click menu (Back, Refresh, Print...), which no
//    Windows app has. Copying selected text and right-clicking in boxes still work.

const isApp = '__TAURI_INTERNALS__' in window

if (isApp) {
  document.documentElement.classList.add('is-app')

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]')
    if (!link) return
    const url = new URL(link.href, location.href)
    if (url.origin === location.origin || !/^(https?|mailto):$/.test(url.protocol)) return
    event.preventDefault()
    window.__TAURI_INTERNALS__.invoke('plugin:opener|open_url', { url: url.href }).catch(() => {})
  })

  document.addEventListener('contextmenu', (event) => {
    const typing = event.target.closest?.('input, textarea, [contenteditable="true"]')
    const selected = String(window.getSelection?.() || '').length > 0
    if (!typing && !selected) event.preventDefault()
  })
}

// Shared fix (website, phone app and Windows app): if every card in
// "Get the TRUST777 app" ends up hidden (for example inside the installed
// phone app), hide the whole section and the "Get the app" button too.
window.addEventListener('DOMContentLoaded', () => {
  const section = document.querySelector('#get-app')
  if (!section) return
  const visible = [...section.querySelectorAll('.app-card')].some((card) => !card.hidden)
  if (!visible || isApp) {
    section.hidden = true
    document.querySelector('.nav')?.setAttribute('hidden', '')
  }
})
