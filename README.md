# BMW M4 CS Digital Cockpit Simulator — Real Recording Edition

A browser-based BMW M4 CS-inspired driving dashboard. The user's supplied 16.48-second recording is installed as the main engine audio source. Web Audio playback-rate, filtering, gain automation and short slices of that same recording are used to react to RPM, throttle, startup and gear changes.

## Run
1. Extract the ZIP.
2. Open the folder in VS Code and start Live Server on `index.html` (recommended), or run `python -m http.server 5500` in this folder.
3. Visit `http://localhost:5500`.
4. Press **ENGINE START** once to allow the browser to unlock audio.

Do not open `index.html` directly as a `file://` URL; browsers block the module/audio fetches.

## Controls
- W / Up Arrow: throttle
- S / Down Arrow: brake
- A / D or arrow keys: steering
- 1–7: select gear; N: neutral; R: reverse (only while stopped)
- E / Q: gear up / gear down
- On-screen `GEAR +` / `− GEAR`: shift gears
- L: left indicator; K: right indicator; H: hazards
- Space: handbrake
- M: cycle Comfort / Sport / Sport Plus / Track

## Audio design
- `assets/audio/bmw-m4-stock-exhaust.mp3` is the supplied recording and the main engine source.
- A crossfaded steady segment loops for the engine; playback rate and bass weight follow simulated RPM, and gain follows throttle/load.
- Startup plays a short low-pitch segment of the same recording.
- Upshift/downshift transient uses a short filtered slice of the same recording, combined with a brief RPM/pitch dip or blip.
- This is audio processing of one recording, not a separately recorded OEM gearbox or cold-start recording. The realism depends on the character and clean loopable portions of the supplied recording.

## Notes
This is a simulator, not a real BMW telemetry interface. Speed, RPM, fuel and temperature are simulated. Three.js/GSAP and fonts load from CDNs, so first launch needs internet access.
