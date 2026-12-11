# AI HANDOVER

## What this is
Two-player cooperative browser game "Two Worlds, One Story". Node server (`server.js` + `ws`), plain canvas client. No build step.

## Run
```
npm install
npm start            # http://localhost:3000 , open in two browsers
npm test             # M1 (20) + M2 server (65) + browser (15, needs Playwright + Chromium)
```
Reset the world: delete `data/state.json`. Env: `PORT`, `TW_DATA` (state file), `TW_TIMESCALE` (game minutes per real second, default 1), `TW_TEST=1` (enables debug messages, tests only), `TW_RUSHSCALE` (shrinks Rush Hour timers, tests only).

## Architecture
- `world.js`: city map, NPC definitions and walking graph, walk route, treasure/scenic definitions, weather function.
- `interiors.js`: apartment and cafe maps, furniture catalog, interior collision.
- `server.js`: core (tick 20 Hz, snapshots 10 Hz, join/tokens, M1 Wrong Delivery, interaction candidates, hints, persistence). Creates `ctx` and loads `lib/*`.
- `lib/choice.js` generic prompts; `lib/dialogue.js` friendship; `lib/apartment.js`; `lib/social.js` bond, sitting, cafe orders, notes, treasures, scenic; `lib/walk.js`; `lib/missions.js`; `lib/content.js` all writing.
- Extending: add a `lib/yourfeature.js` with `module.exports = ctx => {...}` and push to `ctx.hooks.providers` (returns `{loc,x,y,label,run}`), `.tick`, `.welcome`, `.msg[type]`. Add the module name to the list in `server.js`.
- Client: `public/game.js` (network, UI, city rendering), `public/rooms.js` (interiors, decorate mode). Global `window.TW` is the shared client state.
- State is one JSON object (`state`), saved every 10 s and on SIGTERM/SIGINT. `merge(fresh(), saved)` upgrades old saves.

## Rules to keep
- Server is authoritative; the client never decides outcomes.
- No fake multiplayer; no placeholder interactions (hospital and tech doors do nothing on purpose).
- One mission at a time (`ctx.busy()`); missions are offered through NPC talk menus except Wrong Delivery (Juno) and the Long Way Home (lamp).
- Every new feature needs a server test in `test/m2.js` and, if UI, a check in `test/browser.js`.
- Run all three suites before and after changes.

## Gotchas
- Tests send `tp`/`set_time`/`set_day` etc. (TEST only). NPCs overlap after time jumps, so tests teleport onto the NPC.
- Rate limit: 80 messages/second per connection.
- Choices: `ctx.ask(slots, {title,text,options,resolve,cancel})`. A new ask for a slot cancels its previous one.

## Next (M3 proposal)
Walkable Memory Room with trophy display, road trip and midnight train, night market and festivals, hospital and Bit & Byte interiors, audio, sprite art, furniture rotation, persisted walks. Keep M2 tests green.
