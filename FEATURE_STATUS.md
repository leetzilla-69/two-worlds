# FEATURE STATUS (end of M2)

Legend: DONE = implemented and covered by an automated test. PARTIAL = works with stated limits.

## M1 (all preserved, 20 tests)
DONE: 2-player rooms + tokens, third client refused, movement + collision, shared clock/weather/seasons, Green Dawn event, 4 original NPC routines, The Wrong Delivery, two-key garden, photos (JPEG data URL), scrapbook, persistence, reconnect.

## M2
| Area | Status | Tests |
|---|---|---|
| 8 NPCs with routines | DONE | M2-10, M1-9 |
| NPC friendship levels, topic menus, follow-ups, intros | DONE | M2-04..M2-11 |
| Memory-aware greetings (callbacks) | DONE | M2-41 |
| Friend gifts and keepsakes | DONE | M2-09 |
| Shared apartment: enter, place, move, remove, wall colour | DONE | M2-12..M2-21, B-06..B-09 |
| Photo frames with real photos | DONE | M2-19 |
| Memory Shelf (collection display) | DONE (visual only) | B-15 |
| 24 furniture types drawn | DONE | B-15 |
| Sitting together (bench, sofa, cafe) + conversation cards | DONE | M2-22..M2-25, M2-30 |
| Cafe: enter, order, "the usual" | DONE | M2-27..M2-30 |
| The Long Way Home | DONE | M2-52..M2-57 |
| Lost Phone mission | DONE | M2-36..M2-41 |
| Power Outage mission | DONE | M2-42..M2-46, M2-63 |
| Rush Hour mission | DONE | M2-31..M2-35 |
| Notes for each other | DONE | M2-47, M2-48 |
| Hidden treasures (conditional) | DONE | M2-49, M2-50 |
| Scenic photo spots | DONE | M2-51 |
| Bond milestones (11) with rewards | DONE | several |
| Reconnect with pending choice/mission | DONE | M2-58, M2-59 |
| Persistence after restart | DONE | M2-60..M2-65, B-13 |
| Desktop + mobile layout (emulated) | DONE | B-01..B-15 |
| Animations and atmosphere | DONE (visual review only) | screenshots in `test/shots` |
| Audio | NOT STARTED | |
| Hospital / Bit & Byte interiors | NOT STARTED (doors do nothing, by design, no fake interactions) | |
| Furniture rotation | NOT STARTED | |

## Test totals (last full run)
M1 20/20, M2 server 65/65, browser 15/15. Run `npm test`.
