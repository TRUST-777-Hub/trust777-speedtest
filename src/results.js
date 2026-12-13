// results.js: turns 2 separate runs into 1 trustworthy answer.
// Pure maths, no page code, so it's easy to check on its own.

// The average: add everything up, divide by how many there are.
const average = (values) => values.reduce((sum, v) => sum + v, 0) / values.length

// The median: sort the values and take the middle one.
// One wild spike can't drag it up, which is why we use it for ping and jitter.
function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

// Combines the runs into the final result.
// Download and upload: average (a steady line averages out nicely).
// Ping and jitter: median (one spike shouldn't make a good line look bad).
export function combineRuns(runs) {
  const pick = (name) => runs.map((run) => run[name])

  const result = {
    download: average(pick('download')),
    upload: average(pick('upload')),
    ping: median(pick('ping')),
    jitter: median(pick('jitter')),
    // Ping under load (for the responsiveness grade). 0 means it could not be measured.
    loadedPing: median(pick('loadedPing').map((v) => v || 0)),
    // The slowest run: streaming buffers at your worst moment, so insights.js uses these.
    slowestDownload: Math.min(...pick('download')),
    slowestUpload: Math.min(...pick('upload')),
  }

  // Stability check: if any run's download is more than 30% away from
  // the middle value, the connection was jumping around during the test.
  // (With 2 runs, the middle value is simply the average of the two.)
  const middleDownload = median(pick('download'))
  result.stable = runs.every(
    (run) => Math.abs(run.download - middleDownload) <= middleDownload * 0.3,
  )

  return result
}
