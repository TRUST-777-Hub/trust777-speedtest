// speedtest.js: everything about MEASURING lives in this one file.
// main.js asks it to run a test; it reports numbers back.
// Keeping measuring separate from the page makes both easier to read and fix.

import SpeedTest from '@cloudflare/speedtest'

// The list of measurements Cloudflare's engine performs, in order.
// It starts with tiny files and moves to bigger ones until each request
// takes about a second. That way slow and fast connections both get an accurate
// number, without wasting data. We stop at 25 MB files to keep data use sensible.
// Fewer repeats per size keeps one run to about 30 seconds.
const MEASUREMENTS = [
  { type: 'latency', numPackets: 1 },                              // quick first ping
  { type: 'download', bytes: 1e5, count: 1, bypassMinDuration: true }, // quick first download guess
  { type: 'latency', numPackets: 20 },                             // 20 pings for ping and jitter
  { type: 'download', bytes: 1e5, count: 6 },                      // 100 KB files
  { type: 'download', bytes: 1e6, count: 6 },                      // 1 MB files
  { type: 'upload', bytes: 1e5, count: 6 },
  { type: 'upload', bytes: 1e6, count: 4 },
  { type: 'download', bytes: 1e7, count: 4 },                      // 10 MB files
  { type: 'upload', bytes: 1e7, count: 3 },
  { type: 'download', bytes: 2.5e7, count: 2 },                    // 25 MB files, fast lines only
  { type: 'upload', bytes: 2.5e7, count: 2 },
]

// How often we send live numbers to the page (in milliseconds).
// 120 ms is about 8 updates per second: smooth, without wasting effort.
const LIVE_UPDATE_MS = 120

// Cloudflare reports speed in bits per second. People think in megabits (Mbps).
const toMbps = (bps) => (bps ? bps / 1_000_000 : 0)

// The speed of the most recent single file transfer.
// It jumps around more than the final figure, which makes the gauge feel alive.
const latestMbps = (points) => (points.length ? toMbps(points[points.length - 1].bps) : 0)

// Runs ONE full test.
// onProgress(phase, numbers, liveMbps) is called many times a second
// so the page can update live.
// It returns a Promise: a value that arrives later, when the test is done.
export function runOneTest(onProgress) {
  return new Promise((resolve) => {
    const engine = new SpeedTest({
      autoStart: false,           // we start it ourselves with play()
      measurements: MEASUREMENTS,
      logAimApiUrl: null,         // privacy: don't send the final result to Cloudflare's logging service
    })

    let phase = 'latency'

    // Collects the latest numbers in one tidy object.
    const readNumbers = () => {
      const r = engine.results
      return {
        download: toMbps(r.getDownloadBandwidth()),
        upload: toMbps(r.getUploadBandwidth()),
        ping: r.getUnloadedLatency() ?? 0,
        jitter: r.getUnloadedJitter() ?? 0,
        // Ping measured WHILE the line is busy downloading or uploading.
        // We keep the worse of the two: that's what a video call feels during a big download.
        loadedPing: Math.max(r.getDownLoadedLatency() ?? 0, r.getUpLoadedLatency() ?? 0),
      }
    }

    // The speed to show on the gauge right now.
    const readLive = () => {
      const r = engine.results
      if (phase === 'download') return latestMbps(r.getDownloadBandwidthPoints())
      if (phase === 'upload') return latestMbps(r.getUploadBandwidthPoints())
      return 0
    }

    // The engine tells us when it moves to a new phase.
    engine.onResultsChange = ({ type }) => {
      if (type === 'latency' || type === 'download' || type === 'upload') phase = type
    }

    // A timer that sends fresh numbers to the page about 8 times a second.
    const timer = setInterval(() => onProgress(phase, readNumbers(), readLive()), LIVE_UPDATE_MS)

    // Called once, when every measurement is done.
    engine.onFinish = () => {
      clearInterval(timer)        // always stop timers you start
      resolve(readNumbers())
    }

    // Most errors are small and the engine carries on, so we only log them.
    engine.onError = (error) => console.warn('Speed test warning:', error)

    engine.play()
  })
}
