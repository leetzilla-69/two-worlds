# DEVELOPMENT LOG

Note: this log, FEATURE_STATUS, BUG_TRACKER and AI_HANDOVER did not exist at the end of M1. They were created at the start of M2 and M1 history was reconstructed from the M1 session.

## M1 (summary, reconstructed)
- Built authoritative WebSocket server (`server.js`), shared world data (`world.js`), canvas client, 20 acceptance tests (`test/run.js`).
- Features: two-player rooms with tokens, movement, shared clock/weather/seasons, 4 NPCs with schedules, The Wrong Delivery, two-key garden secret, photo mode, Memory scrapbook, JSON persistence.

## M2

### Start
- Ran the 20 existing tests: 20/20 pass. Backup: `two-worlds-backup-M1.tgz` (made before any change; kept outside the project folder).

### Step A: architecture refactor (regression kept at 20/20)
- `server.js` now has a hook system: `hooks.providers` (interactables), `hooks.tick`, `hooks.welcome`, `hooks.msg`. Feature code lives in `lib/*.js`, each `module.exports = ctx => {...}`.
- Players got a location (`city`, `home`, `cafe`). Collision is per location (`interiors.js`).
- Interaction is now server-side candidate lookup with a server-pushed `hint` label (replaced client-side hint code).
- Generic choice prompts (`lib/choice.js`) for dialogue, walks, cards. Pending choices are re-sent after reconnect.

### Step B: NPC friendship and dialogue (`lib/dialogue.js`, `lib/content.js`)
- 4 new NPCs (Ada, Rosa, Dev, Miko) with routines; 8 NPCs total.
- Per-NPC friendship points (shared by the pair), 4 levels, topic menus, follow-up choices, greetings that depend on time, weather and what the pair has done (missions, walk, sitting, photos, garden, rush, phone, outage, regular cafe order).
- Level 2 gives a furniture gift, level 3 a keepsake. Level 2 topics reveal secrets and hints.
- M1 behaviours preserved: Juno starts The Wrong Delivery directly; Pim's first-morning bun.

### Step C: shared apartment (`lib/apartment.js`, `interiors.js`, `public/rooms.js`)
- Enterable apartment, 24-item catalog (7 starter, 17 unlockable), place/move/remove, wall colours, photo frames with real photos from the Memory log, Memory Shelf showing the collection.
- Server validates bounds, overlap, ownership, doorway clearance. Persisted.

### Step D: The Long Way Home (`lib/walk.js`)
- Lamp post near the cafe, evening only, both players must agree. Golden marker route with 4 stops, 3 seeded encounters (7 types, weather-aware), both players choose; matching choices give different outcomes than mismatched ones. Progress only when both are near the marker and each other. Ends with each player writing a diary line; one shared diary entry is saved.

### Step E: social layer (`lib/social.js`)
- Sitting together (bench, sofa, cafe tables) -> shared conversation card -> memory entry.
- Cafe counter orders, "the usual" memory, first-meal milestone.
- Notes left for each other, hidden treasures that only appear under certain conditions, scenic photo spots (time + place + partner nearby), 11 bond milestones with rewards.

### Step F: missions (`lib/missions.js`)
- The Lost Phone: asymmetric info (holder sees clues, partner has a live distance tracker on a moving NPC).
- Power Outage: city blacks out; deduction puzzle split across the map (switch panel east, lamp readout west) plus candle-house checks.
- Rush Hour at Little Ember: real-time kitchen (crate, board, stove with burn timer, window, bin), 4 orders with patience timers.

### Step G: client
- `public/game.js` rewritten for M2 (kept all M1 features), `public/rooms.js` for interiors and decorate mode.
- Added: walking/idle animation, fountain jets, lamp glows, fireflies, birds, chimney smoke, seasonal particles, rain ripples, vignette, blackout flicker, mission markers with off-screen arrows, tracker meter, choice modal, Memory Room tabs (Memories, Bond, Friends, Collection), notes UI, decorate UI.

### Bugs found and fixed during M2 (see BUG_TRACKER)
- Edit panel covered action buttons (found by browser test).
- Walk encounter could fight with NPC dialogues over the same choice slot; added cooldown.
- Mobile HUD overlaps (toast/prompt), oversized mission panel, overlapping cafe menu text.
- Four furniture items first rendered with fallback text labels; replaced with proper drawings.

### Test runs (final, see FEATURE_STATUS for the numbers)
- `node test/run.js` (M1): 20/20. `node test/m2.js`: 65/65. `node test/browser.js`: 15/15.
