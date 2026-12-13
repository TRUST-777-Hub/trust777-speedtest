// pro.js: the three "pro" features, loaded after the main page code.
// 1. livechart.js       a live graph of your speed, drawn while the test runs
// 2. responsiveness.js  a grade for how much your ping rises when the line is busy
// 3. history.js         your past results, saved only on this device, with a trend chart
// Each one only listens to events from main.js, so the speed test itself never changes.
import './pro.css'
import './livechart.js'
import './responsiveness.js'
import './history.js'
