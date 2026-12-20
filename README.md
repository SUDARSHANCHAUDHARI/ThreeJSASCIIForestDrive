# ThreeJSASCIIForestDrive

**Live demo:** https://forestdrive.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A car driving a winding dirt road through a dense forest, seen from above and drawn in coloured ASCII letters, rendered live with three.js. At night its headlights light the way and fireflies blink among the trees; by day the sun dapples the road and birds fly over.

ThreeJSASCIIForestDrive is a single-page WebGL piece. A small car with a white roof, red tail lights and yellow headlights follows a dirt road that winds on forever through clumps of tree canopy, past meadows, fallen logs and plank bridges over streams. Night is the default: a very dark forest, two bright headlight cones, a red glow behind the car and green-yellow fireflies. Switch to day or let it run a full cycle with dawn and dusk. Click to honk. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIIForestDrive screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIIForestDrive screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIIForestDrive screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIIForestDrive screenshot 4](screenshots/screenshot-4.jpg)

## Overview

The forest, the road and the car's lights are painted by two fragment shaders (the ground under the trees, then the tree canopy) into a small off-screen image with two by three and a half texels per character cell. The car, the fireflies and the birds are drawn as points between and above them. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. The road, the trees and the drive itself come from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIIForestDriveTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIIForestDriveTerminal), so both show the same drive. There is no model, no texture file, no npm install and no build step.

## Features

- An endless drive: the road is generated from seeded noise as you go, and the view follows the car.
- The car steers along the road's curve, its heading following the tangent smoothly, and never leaves the dirt.
- **Night** (the default): a very dark forest with moonlight patches, two headlight cones lighting the road and the tree crowns, a red tail-light glow and 40 blinking fireflies.
- **Day**: sunlit greens, canopy shadows on the road with dapples of light, and birds that perch in the trees and take off now and then.
- **Auto**: an 80-second cycle through night, dawn, day and dusk. The headlights switch on at dusk and off at dawn.
- Clearings with flowers, fallen logs and a stream crossing with a plank bridge every 360 metres.
- **Honk**: click anywhere. The high beams flash, and the fireflies (at night) or birds (by day) near the click scatter.
- Speed from 0 to 120 km/h in steps of 10, with a slider or the `+` / `-` keys.
- A status line such as `forest drive · night · 42 km/h · 1.37 km driven · fireflies 38 lit · headlights on`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Time**, **Speed**, **Cell size** and **Capture**.
- Keyboard shortcuts: `D` night / day / auto, `+` / `-` speed, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?time=day` (or `night`, `auto`).
- Reduced-motion support: with `prefers-reduced-motion`, the drive starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIIForestDrive.git
cd ThreeJSASCIIForestDrive
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The forest renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The road.** The centre line is `roadX(y)`, two octaves of seeded value noise with 30 m and 6 m amplitude over the forward distance y. The road is 9 m wide with wheel ruts and a strip of grass on the crown. The view is 60 m tall, and the car sits 32% of the way up it.
- **Steering.** The car (7 × 3.6 m) eases toward the target speed and turns toward the road's tangent, read 0.15 s ahead, plus a pull back to the centre line. The checks hold it within 2.7 m of the centre line (so the whole body stays on the road) and within 0.2 rad of the tangent at 10, 40, 80 and 120 km/h.
- **The forest.** One tree per 7 m cell, with a crown of 3 to 4.8 m radius and a lobed edge, in three kinds: broadleaf, dark conifer and pale young trees. Crowns are brighter on the sun side and darker at the rim. No tree stands on the road, in a clearing or in a stream. Fallen logs sit in 30 m cells, away from the road.
- **Shared maths.** The shaders use a GLSL port of the simulation's integer hash and value noise with unsigned 32-bit maths, so every tree, log, clearing and bridge lands where the simulation and the terminal version put it.
- **Light.** Night is the albedo at 10% with a blue tint, plus moonlight patches. Day adds the sun and canopy shadows cast 2.4 m right and 1.8 m down, broken by dapples. Dawn and dusk warm the colours. Each headlight is a cone from the front lamp: 30 m long, widening by 0.42 m per metre, fading with the square of the distance. A honk flashes the high beams for 0.6 s at 1.6 times the range.
- **Time.** In auto, an 80-second cycle runs night 0 to 20 s, dawn 20 to 30 s, day 30 to 60 s, dusk 60 to 70 s and night again. The light level eases toward that target, and the headlights are on while it is below 0.55.
- **Animals.** 40 fireflies wander and pulse; 8 birds perch for 3 to 14 seconds, then fly at 14 m/s. A honk pushes the fireflies or birds within 22 m away from the click. Animals the drive leaves behind come back somewhere ahead.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the shaders reach the screen unchanged.
- **Same drive every time.** All placement and every random choice use a seeded generator (mulberry32), so the road, the forest and the animals start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://forestdrive.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `forestdrive`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
