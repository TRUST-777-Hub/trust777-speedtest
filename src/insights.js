// insights.js: turns numbers into plain-English advice.
// 1. An overall rating (7 levels, from Very Slow to Ultra Fast)
// 2. A 5-level score for each activity (streaming, gaming, calls...)
// 3. Safe Windows tips that match the result
// All the rules live in simple tables, so they're easy to read and change.

// ---------- Helpers: turn a number into a level from 0 to 4 ----------
// "higher" is for speeds, where bigger is better.
//   higher(90, [3, 10, 25, 50]) counts how many steps 90 passes = 4
// "lower" is for ping and jitter, where smaller is better.
//   lower(20, [100, 60, 35, 15]) counts how many steps 20 is under = 3
const higher = (value, steps) => steps.filter((step) => value >= step).length
const lower = (value, steps) => steps.filter((step) => value <= step).length

// Rounds for friendly sentences: 3.46 -> "3.5", 87.2 -> "87"
const round = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)

// ---------- The 5 levels every activity can get ----------
// Index 0 is the worst, 4 is the best.
export const LEVELS = ['Poor', 'Fair', 'Good', 'Great', 'Excellent']

// ---------- 1. Overall rating, based mainly on download speed ----------
// Each rating has its own headline and description, so results never repeat.
const RATINGS = [
  {
    min: 700, label: 'Ultra Fast', tone: 'ultra',
    text: 'Top-tier speed. A whole house can stream in 4K, game and download huge files at the same moment without noticing each other.',
  },
  {
    min: 300, label: 'Very Fast', tone: 'super',
    text: 'More than most homes ever need. Big game downloads finish in minutes and several 4K streams run side by side.',
  },
  {
    min: 100, label: 'Fast', tone: 'super',
    text: 'Comfortable for a busy household. Streaming, gaming and video calls can all happen together.',
  },
  {
    min: 40, label: 'Good', tone: 'mid',
    text: 'Solid for a small household. 4K streaming works well, but several heavy users at once may slow each other down.',
  },
  {
    min: 15, label: 'Fair', tone: 'mid',
    text: 'Fine for one or two people doing everyday things. HD streaming works, 4K and big downloads will feel slow.',
  },
  {
    min: 5, label: 'Slow', tone: 'slow',
    text: 'Enough for browsing, email and one HD stream. Expect waiting with downloads, updates and more than one user.',
  },
  {
    min: 0, label: 'Very Slow', tone: 'slow',
    text: 'Even simple pages and video will struggle. The tips below can help, and it may be worth calling your provider.',
  },
]

export function rate(download) {
  return RATINGS.find((rating) => download >= rating.min)
}

// ---------- 2. Activities: what can you do with this connection? ----------
// level(r) returns 0 to 4. notes[level] is the conclusion shown for that level.
// Some notes are functions, so they can include real numbers from your test.
const ACTIVITIES = [
  {
    name: 'Browsing and email',
    need: '3 Mbps down',
    level: (r) => higher(r.download, [1, 3, 10, 25]),
    notes: [
      'Pages load slowly and images may time out.',
      'Works, but heavy pages take a few seconds.',
      'Pages load quickly.',
      'Pages appear almost instantly.',
      'Instant, even on the heaviest sites.',
    ],
  },
  {
    name: 'HD streaming',
    need: '5 Mbps per stream',
    level: (r) => higher(r.download, [3, 5, 10, 25]),
    notes: [
      'HD will keep buffering. Expect lower quality.',
      'One HD stream, with the odd pause.',
      (r) => `About ${Math.floor(r.download / 5)} HD streams at once.`,
      (r) => `About ${Math.floor(r.download / 5)} HD streams at once, smoothly.`,
      'HD on every screen in the house.',
    ],
  },
  {
    name: '4K streaming',
    need: '25 Mbps per stream',
    level: (r) => higher(r.download, [10, 25, 40, 80]),
    notes: [
      '4K will buffer. Stick to HD.',
      '4K may drop to HD at busy times.',
      'One 4K stream plays smoothly.',
      (r) => `About ${Math.floor(r.download / 25)} 4K streams at once.`,
      (r) => `About ${Math.floor(r.download / 25)} 4K streams at once, with room to spare.`,
    ],
  },
  {
    name: 'Video calls',
    need: '3 Mbps up, jitter under 30 ms',
    level: (r) => Math.min(higher(r.upload, [1, 3, 6, 15]), lower(r.jitter, [50, 30, 15, 5])),
    notes: [
      'Calls will freeze or drop. Try audio only.',
      'Calls work, but video may freeze now and then.',
      'Clear HD calls for one person.',
      'Smooth HD calls, even with screen sharing.',
      'Crystal-clear calls, even with several people at home on calls.',
    ],
  },
  {
    name: 'Online gaming',
    need: 'Ping under 50 ms, jitter under 30 ms',
    level: (r) => Math.min(lower(r.ping, [100, 60, 35, 15]), lower(r.jitter, [50, 30, 15, 5])),
    notes: [
      (r) => `Noticeable lag (${round(r.ping)} ms ping). Fast games will feel unfair.`,
      'Playable for casual games, but you may feel delay.',
      'Good for most online games.',
      'Great for competitive games.',
      (r) => `Pro-level response (${round(r.ping)} ms ping).`,
    ],
  },
  {
    name: 'Cloud gaming',
    need: '35 Mbps down, ping under 40 ms',
    level: (r) => Math.min(higher(r.download, [15, 25, 35, 75]), lower(r.ping, [80, 50, 40, 20])),
    notes: [
      'Services like Xbox Cloud or GeForce Now will stutter.',
      'Playable at lower quality, with some delay.',
      'Smooth 1080p cloud gaming.',
      'Sharp, responsive cloud gaming.',
      'Cloud gaming at the highest quality.',
    ],
  },
  {
    name: 'Uploading big files',
    need: '20 Mbps up',
    level: (r) => higher(r.upload, [3, 10, 25, 75]),
    // 1 GB = 8,000 megabits. Divide by upload speed to get seconds.
    notes: [1, 2, 3, 4, 5].map(() => (r) => {
      const minutes = 8000 / Math.max(r.upload, 0.1) / 60
      return minutes >= 1
        ? `A 1 GB video uploads in about ${Math.round(minutes)} min.`
        : `A 1 GB video uploads in under a minute.`
    }),
  },
  {
    name: 'A busy household',
    need: '100 Mbps down',
    level: (r) => higher(r.download, [25, 50, 100, 300]),
    notes: [
      'Best for one person at a time.',
      'Two or three light users at once.',
      'A few people streaming and browsing together.',
      'A busy home: streaming, gaming and calls together.',
      'A large household with every device online at once.',
    ],
  },
]

export function activities(result) {
  return ACTIVITIES.map((activity) => {
    const level = activity.level(result)
    const note = activity.notes[level]
    return {
      name: activity.name,
      need: activity.need,
      level,                                 // 0 to 4
      label: LEVELS[level],                  // "Poor" to "Excellent"
      note: typeof note === 'function' ? note(result) : note,
    }
  })
}

// One sentence naming the strongest and weakest activity.
export function summary(list) {
  const sorted = [...list].sort((a, b) => b.level - a.level)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  if (best.level === worst.level) return `Everything scores ${best.label.toLowerCase()} on this connection.`
  return `Strongest: ${best.name.toLowerCase()} (${best.label}). Weakest: ${worst.name.toLowerCase()} (${worst.label}).`
}

// ---------- 3. Safe Windows tips ----------
// "when" decides if a tip applies to this result.
// Every tip is a normal Windows setting you can switch back at any time.
const TIPS = [
  {
    when: (r) => r.ping > 50 || r.jitter > 30 || !r.stable,
    title: 'Use a cable, or get closer to your router',
    why: 'Walls, distance and neighbours’ Wi-Fi cause delays and wobble. A network cable removes all of that.',
    steps: 'Plug a network (Ethernet) cable from your router into your PC. On Wi-Fi, move closer or remove things blocking the router.',
  },
  {
    when: (r) => r.download < 100 || !r.stable,
    title: 'Connect to your router’s 5 GHz Wi-Fi',
    why: 'Most routers offer two Wi-Fi networks. The 5 GHz one is much faster at short range.',
    steps: 'Settings > Network & internet > Wi-Fi > Show available networks. Pick the one ending in "5G" or "5GHz" if you see it.',
  },
  {
    when: (r) => r.download < 25 || !r.stable,
    title: 'Restart your router',
    why: 'Routers run for months without a break and can slow down over time. A restart clears that.',
    steps: 'Unplug the router, wait 30 seconds, plug it back in, and wait 2 minutes before testing again.',
  },
  {
    when: () => true,
    title: 'Stop Windows sharing updates with other PCs',
    why: 'Windows can upload updates to strangers’ computers in the background, using your connection.',
    steps: 'Settings > Windows Update > Advanced options > Delivery Optimization. Turn off "Allow downloads from other devices".',
  },
  {
    when: (r) => r.ping > 50 || r.jitter > 30 || r.download < 25,
    title: 'Pause Windows updates while you game or call',
    why: 'A big update downloading in the background can take most of your speed.',
    steps: 'Settings > Windows Update > Pause updates. Choose 1 week, and resume later.',
  },
  {
    when: (r) => r.upload < 10,
    title: 'Pause cloud backup during calls',
    why: 'OneDrive and Google Drive uploads compete with your video call for upload speed.',
    steps: 'Click the OneDrive cloud icon near the clock > Settings (gear) > Pause syncing. Choose 2 hours.',
  },
  {
    when: (r) => r.download < 100,
    title: 'Turn off apps you don’t need at startup',
    why: 'Apps that start with Windows often update themselves in the background and use your connection.',
    steps: 'Settings > Apps > Startup. Turn off anything you don’t need the moment your PC starts.',
  },
  {
    when: (r) => r.download < 25 || !r.stable,
    title: 'Update your Wi-Fi driver',
    why: 'The driver is the software that runs your Wi-Fi card. Old drivers can be slow or unstable.',
    steps: 'Settings > Windows Update > Advanced options > Optional updates. Install any network or Wi-Fi driver listed.',
  },
]

export function tips(result) {
  return TIPS.filter((tip) => tip.when(result))
}
