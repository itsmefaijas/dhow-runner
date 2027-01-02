# Dhow Runner

A small, original browser game. Steer a wooden dhow between three sea lanes, dodge the rocks, collect pearls and try to beat your best distance. The sea gets faster the further you sail.

**Live demo:** https://itsmefaijas.github.io/dhow-runner/

## How to play

- **Keyboard:** ↑ / ↓ or W / S to change lane, P to pause, Enter to start
- **Phone:** swipe up or down, or tap the top or bottom half of the sea, or use the ▲ ▼ buttons
- Every pearl adds 25 m to your score. Your best score is saved in your browser.
- Power-ups: 🛡️ shield survives one rock, 🧲 magnet pulls pearls to you, 🌬️ calm wind slows the sea for a few seconds
- Calm, normal or storm sea, and "Today's sea" with the same rocks for everyone that day
- The sky turns from day to sunset to a starry night as you sail, with a note every 500 m
- Your records: runs, pearls and distance in all, your five best runs, and eight badges to earn
- Optional sounds made in the browser, no audio files

## How it is built

- `runner.js` is a small, pure game engine: seeded random spawns, frame-rate independent movement, box collisions and score. It has no DOM code, so it runs in Node too.
- `app.js` draws everything on a canvas with shapes (sun, waves, rocks, pearls and the dhow with its lateen sail). There are no image files.
- The tests include a simple autopilot that sails 39 different seas and checks that every wave of rocks always leaves a free lane.

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
