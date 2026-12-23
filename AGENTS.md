# ThreeJSASCIIForestDrive Repository Instructions

## Scope

ThreeJSASCIIForestDrive is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIIForestDriveTerminal/forest_drive.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise` and step order; keep the two in step.
- World units are metres; x runs across and y forward. The view is `WORLD_H` = 60 m tall and as wide as the screen. The camera keeps the car 32% up the view (`CAM_LEAD`) and eases sideways toward the road ahead, never further than `Wu / 2 - 6` from the car.
- The road centre line is `roadX(y)`: two octaves of seeded value noise (30 m and 6 m amplitude). The road is `ROAD_W` = 9 m wide; the car is `CAR_L` × `CAR_W` = 7 × 3.6 m. Stream crossings come every `STREAM_EVERY` = 360 m with a plank bridge, clearings where `clearing` > 0, one tree per `TREE_CELL` (7 m) cell from `treeAt`, fallen logs from `logAt`. All of it comes from the seed, so the same drive appears every time.
- The car eases toward the target speed (0 to `SPEED_MAX` = 120 km/h, `+`/`-` in steps of 10, default 40). Its heading follows the road tangent `roadAngle` read a little ahead, plus a pull back to the centre line (`STEER` = 8, `CTE_GAIN` = 2). It must stay within `ROAD_W / 2 - CAR_W / 2` of the centre line at every speed.
- Time: `night` (default), `day`, or `auto`, an 80 s cycle (`CYCLE`): night 0-20 s, dawn 20-30, day 30-60, dusk 60-70, night 70-80. The light level eases toward its target; headlights are on while it is below `HEADLIGHT_DARK` = 0.55, so they switch on during dusk and off during dawn.
- Fireflies (`FIREFLIES` = 40) blink at night; birds (`BIRDS` = 8) perch and take off now and then by day. Both live in world space and are respawned ahead of the view when the drive leaves them behind.
- A click is `honk`: the high beams flash for `FLASH_TIME` = 0.6 s (range ×1.6), and the fireflies (night) or birds (day) within `SCARE_RADIUS` = 22 m of the click scatter for `SCARE_TIME` seconds.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the ground shader (forest floor, meadows, logs, stream, road, bridge, canopy shadows, moonlight, headlight cones), layer 0 (the car), the canopy shader (trees, with headlight on the crowns), layer 1 (fireflies, birds), layer 2 (additive glow). The shaders use a GLSL port of `hash2`, `vnoise`, `roadX`, `streamDist`, `clearing`, `treeAt`, `logAt` and `headlightAt` with unsigned 32-bit maths, so they place everything where the simulation and the terminal do. Points are stored relative to the view origin so float32 stays sharp on long drives. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `D` night / day / auto, `+`/`-` speed, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Time, Speed, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `time` (`night`, `day`, `auto`) picks the starting time.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__drive` test hook (`state`, `sim`, `setTime`, `changeSpeed`, `honk`, `grid`, `drawAt`). `drawAt(t)` restarts the drive, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `forestdrive`, localStorage key `forestdrive-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciiforestdrive-check.mjs && node --check /tmp/asciiforestdrive-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, car on the road at 10-120 km/h, heading within 0.2 rad of the tangent, headlights night/day/auto, honk scatter and high beams, endless drive, drawing and status
node control-sim.mjs    # exit 1: same check with the car aiming straight up the screen instead of along the road
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
