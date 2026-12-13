// responsiveness.js: how much does your ping rise when the line is busy?
// Experts call this "bufferbloat". A line can be fast and still make video calls
// and games lag whenever someone downloads. Most speed tests never tell you this.
// We compare your normal ping with your ping DURING the download and upload,
// and turn the difference into a school-style grade.

// The grading scale (the increase in ms). Similar to common bufferbloat tests.
const GRADES = [
  { max: 5, grade: 'A+', tone: 'top', text: 'Outstanding. Your ping barely moves, even while the line is fully busy. Calls and games stay smooth no matter who is downloading.' },
  { max: 30, grade: 'A', tone: 'top', text: 'Excellent. Calls and games stay smooth even while someone downloads or uploads.' },
  { max: 60, grade: 'B', tone: 'ok', text: 'Good. You may notice small delays in calls or games while the connection is busy.' },
  { max: 200, grade: 'C', tone: 'mid', text: 'Calls and games can stutter while someone downloads, uploads or backs up files.' },
  { max: 400, grade: 'D', tone: 'low', text: 'Heavy lag whenever the line is busy. A router with Smart Queue Management (SQM) usually fixes this.' },
  { max: Infinity, grade: 'F', tone: 'low', text: 'Severe lag under load. Big downloads will freeze calls and games. Ask your provider about a router with SQM.' },
]

// Returns { grade, tone, text, increase } or null if it couldn't be measured.
export function responsiveness(result) {
  if (!(result.loadedPing > 0) || !(result.ping > 0)) return null
  const increase = Math.max(0, result.loadedPing - result.ping)
  return { ...GRADES.find((g) => increase <= g.max), increase }
}

// Our section goes right after the rating ("Your connection is ...").
const section = document.createElement('section')
section.id = 'responsiveness'
section.className = 'section'
section.hidden = true
document.querySelector('#verdict')?.after(section)

window.addEventListener('trust777:result', ({ detail }) => {
  const r = responsiveness(detail)
  if (!r) { section.hidden = true; return }

  const ms = (n) => `${Math.round(n)} ms`
  const longest = Math.max(detail.ping, detail.loadedPing)
  const bar = (n) => `${Math.max(4, (n / longest) * 100)}%`

  section.innerHTML = `
    <div class="resp">
      <div class="resp-grade grade-${r.tone}" aria-label="Grade ${r.grade}">${r.grade}</div>
      <div class="resp-body">
        <p class="verdict-label">Responsiveness under load</p>
        <h2>Your ping rises by ${ms(r.increase)} when the line is busy</h2>
        <p>${r.text}</p>
        <div class="resp-bars">
          <div><span>Normal ping</span><b style="width:${bar(detail.ping)}"></b><em>${ms(detail.ping)}</em></div>
          <div><span>While busy</span><b class="busy" style="width:${bar(detail.loadedPing)}"></b><em>${ms(detail.loadedPing)}</em></div>
        </div>
        <p class="resp-note">Also known as bufferbloat. We measure it during the download and upload parts of the test.</p>
      </div>
    </div>`
  section.hidden = false
})
