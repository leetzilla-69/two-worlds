# TWO WORLDS, ONE STORY: Creative Ideas

Aurelia is a small coastal city. Player A is the Nurse (Mara). Player B is the IT Engineer (Kai). They share one apartment, one garage, one story.

Scores are 1 to 5. Fun, Emotion, Co-op = higher is better. Tech = complexity (higher is harder). Priority = (Fun + Emotion + Co-op) minus Tech.

## Signature Experience: THE LONG WAY HOME

Every evening the game offers "Walk home together". Both players walk to the apartment along a route they choose. Whatever they pass, say, or photograph on the way is written to the Memory Room as a "Walk Entry". No objectives, no score. Streets, weather and NPCs do the work. This is the thing players come back for.

## 25 Ideas, Ranked

| # | Idea | Fun | Emo | Tech | Co-op | Priority | Milestone |
|---|------|-----|-----|------|-------|----------|-----------|
| 1 | The Memory Room (auto-filled scrapbook, photos, trophies) | 4 | 5 | 2 | 4 | 11 | M1 (scrapbook), M3 (3D room) |
| 2 | The Long Way Home (evening walk entries) | 4 | 5 | 2 | 5 | 12 | M2 |
| 3 | Shared world clock, weather and day/night | 4 | 3 | 2 | 5 | 10 | M1 |
| 4 | The Wrong Delivery (two parcels, swapped) | 5 | 3 | 2 | 5 | 11 | M1 |
| 5 | Photo mode with shared photo wall | 5 | 5 | 3 | 4 | 11 | M1 |
| 6 | NPC routines and personalities | 4 | 4 | 3 | 3 | 8 | M1 (4 NPCs), M2 (12) |
| 7 | Split-Screen Radio: one hears a clue, the other sees it | 5 | 3 | 3 | 5 | 10 | M3 |
| 8 | Power Outage (Nurse on streets, Engineer on grid puzzle) | 5 | 4 | 4 | 5 | 10 | M3 |
| 9 | The Lost Phone (one holds it, one traces owner) | 4 | 5 | 3 | 5 | 11 | M3 |
| 10 | NPC memory ("You two again! How was the beach?") | 4 | 5 | 3 | 3 | 9 | M2 |
| 11 | Two-key secrets (door needs both players to stand on plates, or enter halves of a code) | 5 | 3 | 2 | 5 | 11 | M2 |
| 12 | Cafe "Little Ember": shared cooking and serving | 5 | 4 | 4 | 5 | 10 | M4 |
| 13 | Midnight Train station mystery | 4 | 4 | 4 | 5 | 9 | M4 |
| 14 | Road trip with random roadside stops | 5 | 5 | 5 | 5 | 10 | M4 |
| 15 | Stargazing rooftop (constellations drawn together) | 3 | 5 | 2 | 4 | 10 | M2 |
| 16 | Night market and seasonal festivals | 5 | 4 | 4 | 3 | 8 | M4 |
| 17 | Hospital triage mini-game (Nurse) with IT ticket mini-game (Engineer) | 4 | 3 | 3 | 4 | 8 | M3 |
| 18 | Rare event: The Green Dawn (aurora over Aurelia, one in ~40 in-game days) | 3 | 5 | 2 | 4 | 10 | M2 |
| 19 | Dialogue choices that change NPC replies and rewards | 4 | 4 | 3 | 3 | 8 | M2 |
| 20 | Gift system (NPCs give small items that decorate the home) | 3 | 4 | 2 | 3 | 8 | M2 |
| 21 | Kart track and arcade | 5 | 2 | 4 | 4 | 7 | M5 |
| 22 | Fishing pier (timing minigame, rare fish in the collection) | 3 | 3 | 2 | 3 | 7 | M5 |
| 23 | Hidden developer room and terminals (letters, radio logs) | 3 | 3 | 2 | 3 | 7 | M3 |
| 24 | Multiple endings from tracked choices | 4 | 5 | 3 | 4 | 10 | M5 |
| 25 | Shared calendar with festivals and birthdays of NPCs | 3 | 4 | 2 | 3 | 8 | M2 |

## Challenges to the original brief

- **Delivery missions**: a plain "deliver parcel A to B" is solo work. The Wrong Delivery is built so each player holds the other's parcel and the address clues are split between them. They must talk.
- **Big map**: Aurelia stays small (a 4x4 block district in M1, a coast and hill later). Every building must have a purpose or a secret. No empty shells.
- **Romance**: not used. Milestones are friendship stages that unlock dialogue, decor and places.

## Technical notes for approved ideas (M1 set)

**World clock (#3)**: server owns `worldTime` in minutes. 1 real second = 1 in-game minute (a full day is 24 real minutes). Weather is a seeded state machine (clear, cloud, rain, fog) that changes only at in-game hours divisible by 3. Server broadcasts `{time, day, weather}` every second; clients interpolate lighting. Rare weather events are a low-weight state, rolled from a seed per day, so both players always agree.

**NPC routines (#6)**: each NPC has a schedule table `[{from, to, place}]`. Server moves them along straight waypoints between places and broadcasts positions at 5 Hz. NPCs have a `voice` (short line pools picked by time, weather and relationship).

**Wrong Delivery (#4)**: server holds mission state `{stage, parcels[2], clues[2]}`. Player A's parcel label shows only street name, player B's only house number. Delivering at the right door requires both halves; the server checks both players are within range and both confirm. Wrong guess resets with a funny NPC line.

**Photo mode (#5)**: client captures the canvas to a downsized JPEG (data URL, capped at 40 KB), sends to server with caption, time and weather. Server stores in the shared Memory log and broadcasts to the partner. Photos persist in `data/state.json`.

**Memory Room (#1)**: append-only list of entries `{type, text, time, day, photo?}` created by server-side events (first meeting, first mission, photo, gift). The M1 UI is a scrapbook panel. M3 turns it into a walkable room.

**Two-key secrets (#11)**: server-checked condition "both players within radius of two different plates at once". Used for the M1 hidden alcove.

**Persistence**: JSON file written every 10 seconds and on shutdown. Reconnecting players resume their slot via a token in localStorage.

**Mobile performance**: single canvas, tile layer pre-rendered to an offscreen canvas, at most ~60 draw calls per frame, DPR capped at 2, touch joystick, no per-frame allocations in the render loop.

## Anti-goals

No fake multiplayer (the partner is always a real connection or absent). No placeholder interactions marked complete. No feature enters a milestone without a server-side test.

## M2 status of the ideas above
Implemented: #1 Memory Room (scrapbook + apartment wall/shelf), #2 Long Way Home, #4 Wrong Delivery (M1), #5 photos + scenic spots, #6 NPC routines (8), #8 Power Outage, #9 Lost Phone, #10 NPC memory, #11 two-key secrets, #12 cafe (orders, sitting, Rush Hour kitchen), #19 dialogue choices, #20 gifts.
Invented during M2 and built: conversation cards when sitting together, "the usual" cafe memory, notes left for each other, conditional treasures (dawn feather, post-rain sea glass, night glow stone, four-leaf clover every 4th day), scenic photo spots needing both players, burnt-food kitchen timing, live signal tracker, friendship levels that unlock secrets, 11 bond milestones with furniture rewards.
Still planned: #7 Split-Screen Radio, #13 Midnight Train, #14 Road Trip, #15 Stargazing, #16 Night market, #17 hospital/IT mini-games, #21 Kart, #22 Fishing, #23 hidden terminals, #24 Endings, #25 Calendar.
