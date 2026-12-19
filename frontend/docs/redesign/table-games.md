# Table Games (customer post-order feature)

Date: 26 November 2026

A customer-side games extension that appears only after a confirmed order. Everything lives in one
isolated folder, `src/features/table-games/`, and reuses the existing design system, components and
icons. No store, cart, order, bill, payment or routing behaviour was changed; three new routes were
added and one section was inserted into the existing order-tracking page.

## Entry point

`src/pages/guest/GuestOrders.tsx` renders `<GameInvite />` after the order-progress card. The invite
is gated on an order existing for the table (`orders.some(o => o.tableId === tableCode)`), so scanning
the QR or filling a cart does not unlock games, and guests can leave a game and return to their order
at any time (the order stays live).

Routes (added in `src/App.tsx`):

| Path | Page |
|---|---|
| `/guest/t/:tableCode/games` | `GamesHubPage` — four cards, join-with-code, saved host rooms |
| `/guest/t/:tableCode/games/join` | `JoinRoomPage` — six-character code + name |
| `/guest/t/:tableCode/games/:gameId` | `GameFlowPage` — mode select → setup/lobby → game → results |

## Games

| Game id | Title | Players | Length | Scoring |
|---|---|---|---|---|
| `table-votes` | Who Knows The Table Best? | 2–8 | 6 questions, 45 s each | +50 when your vote matches the round's most-voted pick (ties pay everyone tied); self-votes blocked, votes hidden until reveal |
| `guess-the-dish` | Guess the Dish | 2–8 | 6 dishes, 20 s each | +100 correct, up to +50 speed bonus from the recorded submission time |
| `draw-and-guess` | Draw & Guess | 2–8 | 3 turns, 60 s each | +100 correct guess (up to +25 speed), drawer +50 if anyone solves |
| `food-word-battle` | Food Word Battle | 2–6 | 3 rounds × 30 s | +10 per valid dish, +5 for 9+ letters, duplicates and wrong letters rejected, missed turn on timeout |

All timers use an absolute deadline (`expiresAt`) and are recalculated from `Date.now()`; there is a
single authoritative timer effect per room. If a tab's timers are throttled (backgrounded), the
countdown resyncs on `visibilitychange`/`focus`, and any participant may relay an already-expired
deadline so the round ends instead of stalling. Only the host applies the canonical timeout.

## Two modes

**Pass the phone** — one device, 2–8 names with initials, turn handoff card, no network at all.

**Separate phones (local demo)** — host creates a room and gets a six-character code; other tabs join
with the code. Real cross-device play is not possible without a server, and the UI states this
plainly:

> Multiplayer preview: players can join through separate tabs on this device. Real cross-device
> multiplayer will be enabled with the realtime backend.

Demo participants can be added in the lobby. They are labelled `DEMO` everywhere and never presented
as connected customers. They are deterministic (seeded PRNG), never draw, and never inflate a winner.

## Architecture

```
src/features/table-games/
  types/        game, player, round, room, score (discriminated unions, GameAction per game)
  engine/       registry, ids, random (seeded PRNG), scoring, timers, per-game reducers
  games/        one folder per game: engine.ts (pure reducer + actors + demo simulation) and UI
  data/         25 vote questions, 30 dish questions, 60 drawing words, 324 food terms
  services/     roomService (host-authoritative actions, redaction), gamePersistence,
                localDemoRoomAdapter (BroadcastChannel + storage events), gameRoomAdapter interface
  state/        gameStore (Zustand, not persisted) + selectors
  pages/        GamesHubPage, GameFlowPage, JoinRoomPage
  components/   GameShell, GameCard, GameModeSelector, PlayerSetup, GameLobby, RoomCode,
                PlayerList, Leaderboard, ScoreRail, GameTimer, GameResults, GameExitDialog, ...
  __tests__/    7 Vitest files
```

State model: the host owns the canonical room. Guests send events over `BroadcastChannel` (with a
localStorage message key and `storage` events as fallback). The host validates membership, turn order,
one-answer-per-round, duplicates, event ids and host-only transitions, then writes the new room, a
per-viewer redacted snapshot (`view:<roomId>:<playerId>`) and announces it. Clients re-read the room
from storage and merge by version.

Secrets are stripped per viewer in `redactRoomForViewer`: ballot choices stay private until reveal,
dish answers stay private until reveal, and the drawing word is removed for everyone except the
current drawer.

Persistence uses one namespaced key family, `restaurant-os:table-games:v1:*` — rooms, tab session,
viewer id, message pointer and per-viewer views. Records carry a version and a 6-hour expiry; parsing
is defensive, so corrupt or incompatible data is discarded instead of crashing the app. The
restaurant store (`tableflow-demo-v1`) is never read or written by this feature. "Reset demo games"
clears only the game keys.

## Verification (26 Nov 2026)

Automated — `npm test` (Vitest, 7 files, 67 tests): voting and self-vote blocking, hidden votes and
ties, majority scoring; dish answers, duplicates, speed bonus, timeout, results; drawer assignment,
word privacy, strokes, guesses, timeout, rotation; word validation, wrong letter, duplicates, timeout,
scoring, normalisation; room creation/codes/join/ready/start/duplicate events/closure; persistence
expiry and safe recovery; content counts (25/30/60/324) and timer helpers.

`npx tsc -b` → exit 0. `npm run build` → exit 0 (CSS 53.51 kB, JS 876.05 kB; the only warning is the
pre-existing Recharts chunk size).

Browser checks on the live dev server (Chromium, 1440 and 320/390 px):

- Order page shows the "Play together" section; all four cards open; "Open the game hub" works.
- Table Votes pass-the-phone: handoff → votes → reveal with tie scoring (+50 each).
- Guess the Dish room: host created `P8V9SP`, a second tab joined as "Aman" and reached the lobby,
  readiness synced, host started, demo participant answered, answers and the reveal synced both ways,
  scores matched in both tabs (+119 with speed bonus).
- Draw & Guess pass: pointer/touch stroke drawn and rendered, Undo cleared the canvas, Done handed over,
  the guesser saw no word, "pani puri" was accepted (+110 guesser / +50 drawer), turn rotation to the
  second and third drawer, then the results screen (winner, 1/3 solved, last word).
- Food Word Battle pass: full 6-turn game to results (winner 35–10), missed-turn handling on timeout,
  replay resets scores to turn 1.
- Return to order from results leaves the order untouched.
- "One game at a time" guard blocks starting a second game while another is open.
- No horizontal overflow: `scrollWidth === clientWidth` at 320 px and 390 px on the order page, hub
  and join screen.
- Room close propagates: the guest tab dropped back to the hub instead of a stale lobby.

Not verified: real cross-device play (impossible without a server, and not claimed), landscape/tablet
game layouts, and screen-reader traversal with a real assistive technology.

## Known limitations

- Separate-phone play works between tabs of the same browser on the same origin only. It is a demo
  transport behind `gameRoomAdapter`; a realtime backend can replace it without touching game logic.
- Demo participants are simulated on the host tab; they answer on a timer and do not draw.
- Background tabs are throttled by the browser. The deadline logic keeps rounds correct and guests can
  relay an expired deadline, but a countdown in a hidden tab may appear frozen until it is refocused.
- The app bundle still exceeds 500 kB (pre-existing Recharts weight); no code splitting was added.
