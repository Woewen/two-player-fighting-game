# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Woewen/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Woewen/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original 2D fighting game that runs offline in a desktop
browser. Fire monk **Ash** meets frost warden **Glacier** on a torch-lit
mountain arena. Best of 3 rounds, 99-second timer, health bars, meter and
special projectiles — punch, kick, block, jump and crouch, with hit sparks,
hitstop and a K.O. slow-mo finish.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). Click **VS CPU** to fight Glacier alone, or **2 PLAYERS** to share
the keyboard with a friend.

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| **P1 — Ash** | A / D | W | S | F | G | H |
| **P2 — Glacier** | ← / → | ↑ | ↓ | K | L | ; |

Specials cost 50 meter: Ash throws an **Ember Wave**, Glacier a **Frost
Lance**. Meter builds when you land hits and when you take them. First to 2
round wins takes the mountain. Press **R** on the winner screen for a rematch.

## How it is built

Plain JavaScript and canvas 2D, no libraries, no network, no audio files —
all sound is synthesized with WebAudio. Source is split into single-job files
under `game/src/`: `fighter.js` (fighters and moves), `combat.js` (hits and
projectiles), `input.js` (keyboard and mouse), `ai.js` (CPU opponent),
`stage.js` (the arena), `audio.js` (synthesized sound), `render.js`
(drawing, HUD and effects), `ui.js` (menus), `main.js` (game loop and rounds).

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`buildDossier` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game at 1280×800: the cover shows a
mid-fight special in flight, then a special connecting, a K.O. finish, and the
title screen.
