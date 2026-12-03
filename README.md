# EMBER GRAND PRIX — 6 circuits, 8 cars, 3 laps, 18 boost pads, 7 rivals; Championship, Time Trial with ghost, and Practice

[![make.fun competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000) [![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/didinska21/racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000) [![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/didinska21/racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

EMBER GRAND PRIX is an original, offline top-down racer built from canvas shapes and synthesized Web Audio. Set a late-braking line through a sunset circuit, draft the pack, and hit three luminous boost pads on the way to the chequered stripe. The deterministic shot scenes are also driven by the same race rules, so the cover shows a real mid-race eight-car battle rather than a title card.

## How a race plays

Pick a circuit, a car and a mode. The five-light countdown gives you a clean launch; jump the lights and lose time. Each event is three laps. Brake before tight corners, keep your tyres on the ribbon and use boost for a pass. Rivals have their own pace and temperament, sometimes overcook a corner, and stay in reach through restrained race balancing.

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake / reverse |
| A / ←, D / → | Choose a line; hold for a drift |
| Space | Handbrake / sharper drift |
| R | Instant race restart |
| M | Mute or restore synthesized sound |
| Mouse | Choose the circuit, car and race mode |

## Circuits

- **Cinder Loop** — broad bowl, a tight Foundry Hairpin and a long pit straight.
- **Glasswing Pass** — alpine S-curves and the narrow Switchback Notch.
- **Solstice Run** — a long coast straight into a banked sunset sweep.
- **Copperhead Vale** — offset bends, a double apex and a late-braking hook.
- **Violet Crown** — a fast outer arc feeding a compact inner hairpin.
- **Ashen Delta** — a zig-zag river section and a sweeping final turn.

Every circuit has its own dusk palette, route length, corner profile and exactly three boost pads. The map labels the track's named sections.

The six route layouts are deliberately different: Cinder Loop's bowl and hairpin, Glasswing's repeated S, Solstice's coast straight, Copperhead's double apex, Violet Crown's outer sweep and Ashen Delta's river zig-zag. There are **18 boost pads total** (3 on each circuit), drawn as luminous directional cells on the road.

## Cars

Eight selectable machines have distinct names, paint, body silhouettes and shown handling trade-offs: **Flare**, **Kestrel**, **Morrow**, **Rook**, **Vanta**, **Piston**, **Lumen** and **Thorn**. Flare favors top speed, Kestrel launches hard, Morrow grips through bends, and the rest trade speed, acceleration and cornering in different combinations.

## Modes and race rules

- **Championship:** all six circuits in order, points tables after each round, then a crowned champion.
- **Time Trial:** solo three-lap pace with a saved best lap and translucent ghost to chase on that circuit.
- **Practice:** no rivals, instant restart, a visible racing line and braking-zone hints.

Races include a 3-2-1 light sequence, false-start penalty, off-track slowdown, tyre marks, drift smoke, visible contact sparks and a flash on the car that was hit. Boosts surge on-screen with a synthesized whoosh; collisions thud; an M-key mute switch controls the procedural engine and effects. Results show final times, gaps and championship points in a photo-finish board.

## Staged screenshots

- **01-cover.jpg** — Mid-race eight-car pack battle through the Foundry Hairpin on lap 2.
- **02-straight.jpg** — Lap-2 pack through the mid-circuit S-bend with a real lap-1 time.
- **03-finish.jpg** — Photo-finish results board from a round YOU won (P1, 15 points).
- **04-practice.jpg** — Time Trial on Glasswing Pass with the saved-lap ghost chasing beside the player.

All art is generated at runtime in `game/src/render.js` and `game/src/cars.js`; no image, font, audio or network asset is required. Open `game/index.html` through the included static server, or use a desktop browser at `http://127.0.0.1:8080` after running `node serve.ts`.
