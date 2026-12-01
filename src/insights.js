// insights.js: turns numbers into plain-English advice.
// 1. A rating (Slow, Mid, Super Fast, Ultra Fast)
// 2. What the connection can handle (streaming, gaming, calls...)
// 3. Safe Windows tips that match the result
// All the rules live in simple lists, so they're easy to read and change.

// ---------- 1. Rating, based on download speed ----------
const RATINGS = [
  { min: 500, label: 'Ultra Fast', tone: 'ultra', text: 'Huge downloads finish in seconds, and a whole house of devices can stream at once.' },
  { min: 100, label: 'Super Fast', tone: 'super', text: 'Several 4K streams, gaming and video calls can all run together without trouble.' },
  { min: 25, label: 'Mid', tone: 'mid', text: 'Fine for one or two people. 4K streaming works, but a busy household may notice slowdowns.' },
  { min: 0, label: 'Slow', tone: 'slow', text: 'Browsing and HD video work, but several devices at once will struggle.' },
]

export function rate(download) {
  return RATINGS.find((rating) => download >= rating.min)
}

// ---------- 2. What you can do ----------
// Each activity has a name, a short need, and a test that returns true or false.
const ACTIVITIES = [
  { name: 'Browsing and email', need: '3 Mbps down', ok: (r) => r.download >= 3 },
  { name: 'HD streaming', need: '5 Mbps down', ok: (r) => r.download >= 5 },
  { name: '4K streaming', need: '25 Mbps down', ok: (r) => r.download >= 25 },
  { name: 'Video calls', need: '3 Mbps up, jitter under 30 ms', ok: (r) => r.upload >= 3 && r.jitter <= 30 },
  { name: 'Online gaming', need: 'ping under 50 ms, jitter under 30 ms', ok: (r) => r.ping <= 50 && r.jitter <= 30 },
  { name: 'Uploading big files', need: '20 Mbps up', ok: (r) => r.upload >= 20 },
  { name: 'A busy household', need: '100 Mbps down', ok: (r) => r.download >= 100 },
]

export function activities(result) {
  return ACTIVITIES.map((activity) => ({ ...activity, ok: activity.ok(result) }))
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