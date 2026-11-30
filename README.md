# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Woewen/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Woewen/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original 2D fighting game that runs offline in a desktop
browser. Four fighters meet on a torch-lit mountain ridge: fire monk **Ash**,
frost warden **Glacier**, storm brawler **Volt** and earth guardian **Terra**.
Pick your fighter on the character-select screen — each has its own stats,
weapon and special — then fight best of 3 rounds with a 99-second timer.
Health bars show numeric HP, a circular timer counts down, and guard and
meter bars track your block stamina and your special. Punch, kick, block,
jump and crouch, with hit sparks, hitstop, counters, guard crushes, floating
damage numbers, combo counts, projectile clashes and a K.O. slow-mo finish.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). On the title screen pick **VS CPU** to fight alone, or **2 PLAYERS**
to share the keyboard with a friend — then choose your fighter on the select
screen (P1: A / D to browse, F to lock in; P2: ← / → to browse, K to lock in;
or click a card).

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| **P1** | A / D | W | S | F | G | H |
| **P2** | ← / → | ↑ | ↓ | K | L | ; |

Specials cost 50 meter: Ash throws an **Ember Wave**, Glacier a **Frost
Lance**, Volt a **Thunder Rush**, Terra a **Quake Boulder**. Meter builds when
you land hits and when you take them. Blocking drains your guard bar — block
too much and your guard crushes, leaving you open. First to 2 round wins
takes the mountain. Press **P** to pause, **R** on the winner screen for a
rematch. A match report shows each fighter's best combo and damage dealt.

## How it is built

Plain JavaScript and canvas 2D, no libraries, no network, no audio files —
all sound is synthesized with WebAudio. Source is split into single-job files
under `game/src/`: `fighter.js` (four fighters, stats, weapons and moves),
`combat.js` (hits, counters, guard crush, projectiles and clashes), `input.js`
(keyboard and mouse), `ai.js` (CPU opponent), `stage.js` (the layered arena),
`audio.js` (synthesized sound), `render.js` (fighters, HUD, effects and
banners), `ui.js` (title, character select, VS cards and match report),
`main.js` (game loop, rounds, pause and combos).

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`buildDossier` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game at 1280×800: the cover shows two
specials clashing mid-air, then the character-select screen, a K.O. finish,
and the title screen with its controls.
