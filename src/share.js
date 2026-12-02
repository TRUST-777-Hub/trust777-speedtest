// share.js: the "Share my result" buttons shown after a test.
// Every share is a free invitation: friends see your result and test their own line.
// main.js sends the final result in a 'trust777:result' event; we build the buttons from it.
import './share.css'

const box = document.querySelector('#share-box')
const SITE = 'https://trust777-speedtest.trust7.workers.dev/'

// Rounds like the rest of the site: 3.46 -> "3.5", 87.2 -> "87"
const round = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)

window.addEventListener('trust777:result', ({ detail: r }) => {
  if (!box) return
  const text = `I just tested my internet on TRUST777: ${round(r.download)} Mbps down, ${round(r.upload)} Mbps up, ${round(r.ping)} ms ping. Rated "${r.label}". How fast is yours?`
  const full = `${text} ${SITE}`
  const enc = encodeURIComponent

  box.innerHTML = `
    <p class="share-title">Share your result</p>
    <div class="share-buttons">
      <button type="button" class="share-btn share-main" id="share-native">Share</button>
      <a class="share-btn" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(full)}">WhatsApp</a>
      <a class="share-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${enc(text)}&url=${enc(SITE)}">X</a>
      <a class="share-btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(SITE)}">Facebook</a>
      <button type="button" class="share-btn" id="share-copy">Copy</button>
    </div>`
  box.hidden = false

  const nativeBtn = box.querySelector('#share-native')
  // Phones have a built-in share sheet (Instagram, Snapchat, Messages...). PCs often don't.
  if (!navigator.share) nativeBtn.remove()
  else nativeBtn.addEventListener('click', () => navigator.share({ title: 'TRUST777 Speed Test', text, url: SITE }).catch(() => {}))

  const copyBtn = box.querySelector('#share-copy')
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(full)
      copyBtn.textContent = 'Copied'
    } catch {
      copyBtn.textContent = 'Copy failed'
    }
    setTimeout(() => (copyBtn.textContent = 'Copy'), 2000)
  })
})
