# DEVELOPMENT ROADMAP

Rule: one milestone at a time. A milestone is done only when its tests pass and previous tests still pass.

| Milestone | Scope | Status |
|-----------|-------|--------|
| M1 Foundations | WS server, 2-player rooms, movement, world clock, weather, day/night, 4 NPCs with routines, Wrong Delivery mission, photo mode, scrapbook, persistence, mobile touch controls | Done. 20 automated checks pass (`npm test`) |
| M2 Living City | 8 NPCs with friendship and memory, dialogue choices, gifts, Long Way Home, shared apartment, sitting together, cafe, notes, treasures, scenic photos, 3 new missions | Done. 100 automated checks pass (`npm test`) |
| M3 World Growth | Walkable Memory Room, hospital and Bit & Byte interiors, Split-Screen Radio, hidden terminals, stargazing, calendar events, audio | Planned (Power Outage and Lost Phone moved into M2) |
| M4 Adventures | Cafe, Midnight Train, Road Trip, night market, festivals | Planned |
| M5 Polish and Endings | Kart, fishing, endings, audio, performance pass, accessibility | Planned |

## M2 Acceptance Tests
See `test/m2.js` (65 checks, M2-01..M2-65) and `test/browser.js` (15 checks).

## M1 Acceptance Tests (automated, `npm test`)

1. Two clients join and each sees the other.
2. A third client is refused (room is for two).
3. Movement of one is seen by the other within 300 ms.
4. World clock advances and both clients receive the same time and weather.
5. Wrong Delivery: wrong door resets, right door with both confirming completes and logs a memory entry.
6. Photo sent by one arrives to the other and is stored.
7. State survives a server restart.
8. Reconnect with token restores the same slot.

## Known limits (M1)

- Art is drawn with canvas shapes; no sprite sheets yet.
- Audio not yet added.
- One room (one pair) per server process.
- See BUG_TRACKER.md for the open list.

## Run

```
npm install
npm start        # http://localhost:3000, open in two browsers
npm test
```

Reset the world: delete `data/state.json`.
