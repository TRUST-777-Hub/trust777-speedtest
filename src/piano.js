// piano.js: every button press plays the next note of a soft piano melody.
// No audio files: the browser builds each note from scratch with the Web Audio API,
// so nothing extra downloads and the page loads exactly as fast as before.
// The sound engine (AudioContext) is only created on the first click, because
// browsers block sound until the visitor has interacted with the page anyway.

// C major pentatonic, C4 to A5 (in hertz). Any two of these notes sound nice
// together, so random clicking still sounds like music, never like a mistake.
const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0]

// Each note = a few sine waves stacked (the "harmonics" a real piano string makes).
// [how many times the base pitch, how loud]
const HARMONICS = [[1, 1], [2, 0.4], [3, 0.18], [4, 0.08]]

let ctx = null      // the sound engine, made on the first click
let master = null   // one volume knob for everything
let index = 0       // which note is next
let direction = 1   // walk up the scale, then back down

function engine() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null            // very old browser: stay silent
    ctx = new AudioCtx()
    master = ctx.createGain()
    master.gain.value = 0.16              // gentle volume, never loud
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function playNote(freq) {
  const audio = engine()
  if (!audio) return
  const now = audio.currentTime

  // Volume shape of a piano: instant hit, then a slow fade (about 1.5 s).
  const shape = audio.createGain()
  shape.gain.setValueAtTime(0.0001, now)
  shape.gain.exponentialRampToValueAtTime(1, now + 0.01)
  shape.gain.exponentialRampToValueAtTime(0.0001, now + 1.6)

  // Tone shape: bright at first, then warmer, like a real piano string.
  const tone = audio.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.setValueAtTime(freq * 8, now)
  tone.frequency.exponentialRampToValueAtTime(freq * 2, now + 1.2)

  shape.connect(tone).connect(master)

  for (const [multiple, loudness] of HARMONICS) {
    const osc = audio.createOscillator()
    const level = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq * multiple
    level.gain.value = loudness / HARMONICS.length
    osc.connect(level).connect(shape)
    osc.start(now)
    osc.stop(now + 1.7)                   // stop, so the browser frees it
  }
}

function nextNote() {
  const freq = NOTES[index]
  // Bounce at the ends: 0,1,...,9,8,...,0. Two clicks in a row never repeat a note.
  if (index + direction >= NOTES.length || index + direction < 0) direction *= -1
  index += direction
  return freq
}

// One listener for the whole page ("event delegation"): it also covers buttons
// that appear later, like Test again and the Share buttons.
const BUTTONS = 'button, .btn-start, .btn-outline, .share-btn'
document.addEventListener('click', (event) => {
  if (event.target.closest(BUTTONS)) playNote(nextNote())
})
