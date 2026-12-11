# BUG TRACKER

## Fixed in M2
| ID | Found by | Description | Fix |
|---|---|---|---|
| BUG-001 | browser test B-07 | Decorate panel covered the Decorate/Act buttons, so the player could not leave edit mode except via "Done". | Buttons and joystick lift above the panel while editing. |
| BUG-002 | design review | A walk encounter prompt could replace an NPC dialogue and then re-open in a loop. | Walk waits 15 s after its prompt is replaced. |
| BUG-003 | screenshots | Mobile: toast covered the action prompt; mission panel filled the screen; cafe menu text overlapped. | CSS and text fixes. |
| BUG-004 | screenshots | Four furniture items drew as text-label fallbacks. | Proper drawings. |
| BUG-005 | tests | Test-only: marks taken after teleports missed prompts (test bug, not product). | Marks taken before actions. |

## Open
| ID | Severity | Description |
|---|---|---|
| OPEN-001 | low | NPCs can overlap each other and do not avoid players. After a big time jump they walk from old positions (only debug time jumps do this). |
| OPEN-002 | low | Walks and Rush Hour are not persisted across a server restart (the walk simply ends; rush is cancelled). Outage and phone missions do persist. |
| OPEN-003 | low | Only the newest 40 photos keep image data; frames pointing at older ones show the placeholder picture. |
| OPEN-004 | low | Photo upload validates the data-URL prefix and size, not JPEG magic bytes. Content is only ever shown as an image, but a stricter check is recommended. |
| OPEN-005 | medium | Phone mission: the phone holder is always Mara (slot 0), the tracker always Kai. Fine for the story, but not swappable. |
| OPEN-006 | medium | Mobile was tested with Chromium device emulation only, not real iOS/Android devices or Safari. |
| OPEN-007 | low | Furniture has no rotation; wall items only on the top wall. |
| OPEN-008 | low | One pair per server process; tokens live in localStorage (clearing it loses the seat until the data file is reset). |
| OPEN-009 | low | Debug messages (teleport, set time, grants) exist but only work when `TW_TEST=1`. Never set that on a public server. |
