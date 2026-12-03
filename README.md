<div align="center">

<img src="public/trust777-icon.png" alt="TRUST777 logo" width="96" />

# TRUST777 Internet Speed Tester

**A free internet speed test that explains your results in plain English.**

[![Live site](https://img.shields.io/badge/Try_it-Live_site-FF7900?style=for-the-badge)](https://trust777-speedtest.trust7.workers.dev)
[![Windows app](https://img.shields.io/badge/Download-Windows_app-1b1b1f?style=for-the-badge&logo=windows)](https://github.com/TRUST-777-Hub/trust777-speedtest/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-5d5d66?style=for-the-badge)](LICENSE)

<img src="docs/screenshot-desktop.png" alt="TRUST777 speed test result screen" width="820" />

</div>

---

## What it does

Most speed tests show you a number and leave you guessing. TRUST777 tells you what that number means for the things you actually do.

- **Two runs, averaged.** Each test runs twice and checks that both runs agree, so one lucky or unlucky moment doesn't decide your result.
- **Live gauge.** Watch download and upload speed climb as the test runs.
- **Plain-language rating.** Seven levels, from Very Slow to Ultra Fast.
- **Activity scores.** Browsing, HD and 4K streaming, video calls, online and cloud gaming, large uploads and a busy household are each scored on speed, ping and jitter. Every card shows what the activity needs next to your own numbers.
- **Safe Windows tips.** Suggestions matched to your result. Every change is one you can switch back, and the app never changes your settings for you.
- **Share your result** on WhatsApp, X or Facebook, or copy it.
- **Private by design.** No accounts, no ads, no tracking. Only anonymous totals (visitors and tests run) are counted.

<div align="center">
<img src="docs/screenshot-results.png" alt="Activity scores after a test" width="820" />
</div>

## Get it

| Platform | How |
| --- | --- |
| **Web** | Open [trust777-speedtest.trust7.workers.dev](https://trust777-speedtest.trust7.workers.dev) in any browser. |
| **Windows 10 and 11** | Download `TRUST777-Portable.exe` from the [latest release](https://github.com/TRUST-777-Hub/trust777-speedtest/releases/latest) and double-click it. No install needed. |
| **Android** | Open the site in Chrome and tap **Install on Android**. |
| **iPhone and iPad** | Open the site, tap **Share**, then **Add to Home Screen**. |

<div align="center">
<img src="docs/screenshot-phone.png" alt="TRUST777 on a phone" width="280" />
</div>

## How it works

| Part | Technology |
| --- | --- |
| Website | Vanilla JavaScript, HTML and CSS, built with [Vite](https://vite.dev) |
| Measurements | [@cloudflare/speedtest](https://github.com/cloudflare/speedtest) against Cloudflare's global network |
| Hosting | Cloudflare Workers (static assets), mirrored on GitHub Pages |
| Visitor counter | A Cloudflare Durable Object (`worker/index.js`) |
| Windows app | [Tauri 2](https://tauri.app), built automatically by GitHub Actions on each version tag |
| Phone app | Installable web app (PWA) with a service worker |

Everything runs on free tiers. There is no server to maintain.

### Project layout

```
src/            Speed test engine, scoring, gauge, tips and sharing
public/         Icons, guides, privacy page, sitemap, service worker
worker/         Cloudflare Worker and visitor counter
src-tauri/      Windows app wrapper
.github/        Automatic builds for GitHub Pages and the Windows app
```

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/TRUST-777-Hub/trust777-speedtest.git
cd trust777-speedtest
npm install --force
npm run dev
```

Then open `http://localhost:5173`.

## Learn more

Short, plain-English guides written alongside the app:

- [What is a good internet speed?](https://trust777-speedtest.trust7.workers.dev/guides/what-is-a-good-internet-speed/)
- [What are ping and jitter?](https://trust777-speedtest.trust7.workers.dev/guides/what-is-ping-and-jitter/)
- [Why is my Wi-Fi slow on Windows 11?](https://trust777-speedtest.trust7.workers.dev/guides/why-is-my-wifi-slow-windows-11/)

## License

[MIT](LICENSE) © 2026 TRUST777. Read the [privacy notice](https://trust777-speedtest.trust7.workers.dev/privacy).
