// speedtest.js: everything about MEASURING lives in this one file.
// main.js asks it to run a test; it reports numbers back.
// Keeping measuring separate from the page makes both easier to read and fix.

import SpeedTest from '@cloudflare/speedtest'

// The list of measurements Cloudflare's engine performs, in order.
// It starts with tiny files and moves to bigger ones until each request
// takes about a second. That way slow and fast connections both get an accurate
// number, without wasting data. We stop at 25 MB files to keep data use sensible.
const MEASUREMENTS = [
  { type: 'latency', numPackets: 1 },                              // quick first ping
  { type: 'download', bytes: 1e5, count: 1, bypassMinDuration: true }, // quick first download guess
  { type: 'latency', numPackets: 20 },                             // 20 pings for ping and jitter
  { type: 'download', bytes: 1e5, count: 9 },                      // 100 KB files
  { type: 'download', bytes: 1e6, count: 8 },                      // 1 MB files
  { type: 'upload', bytes: 1e5, count: 8 },
  { type: 'upload', bytes: 1e6, count: 6 },
  { type: 'download', bytes: 1e7, count: 6 },                      // 10 MB files
  { type: 'upload', bytes: 1e7, count: 4 },
  { type: 'download', bytes: 2.5e7, count: 3 },                    // 25 MB files, fast lines only
  { type: 'upload', bytes: 2.5e7, count: 3 },
]

// Cloudflare reports speed in bits per second. People think in megabits (Mbps).
const toMbps = (bps) => (bps ? bps / 1_000_000 : 0)

// Runs ONE full test.
// onProgress is a function we call every time a new number arrives,
// so the page can update live.
// It returns a Promise: a value that arrives later, when the test is done.
export function runOneTest(onProgress) {
  return new Promise((resolve) => {
    const engine = new SpeedTest({
      autoStart: false,           // we start it ourselves with play()
      measurements: MEASUREMENTS,
      logAimApiUrl: null,         // privacy: don't send the final result to Cloudflare's logging service
    })

    // Collects the latest numbers in one tidy object.
    const readNumbers = () => {
      const r = engine.results
      return {
        download: toMbps(r.getDownloadBandwidth()),
        upload: toMbps(r.getUploadBandwidth()),
        ping: r.getUnloadedLatency() ?? 0,
        jitter: r.getUnloadedJitter() ?? 0,
      }
    }

    // Called by the engine whenever a measurement updates.
    // "type" tells us which phase we're in: latency, download or upload.
    engine.onResultsChange = ({ type }) => {
      onProgress(type, readNumbers())
    }

    // Called once, when every measurement is done.
    engine.onFinish = () => resolve(readNumbers())

    // Most errors are small and the engine carries on, so we only log them.
    engine.onError = (error) => console.warn('Speed test warning:', error)

    engine.play()
  })
}