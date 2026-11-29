# Ember Clash

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vedreal/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vedreal/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser.
Built for [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) on make.fun.

## The fight

Kara, the Ember Brawler, faces Tara, the Tide Dancer, on a rooftop at sunset.
Best of three rounds, 60 seconds a round, first to two round wins takes the match.

- **Kara** is fast up close: quick jab, short elbow, and an Ember Rush that lunges across the floor in flame.
- **Tara** controls range: long sweeping kicks and an ice shard that travels the whole stage.

Both fighters have a jab, a heavy, a special (costs 50 meter, built by landing and taking hits), a block (hold away from your rival), a jump and a crouch. Hits freeze the action for a few frames, blocked hits spark blue and chip a little health, and a low sweep can be ducked under.

## Controls

| | Move | Jump | Crouch | Jab | Heavy | Special |
|---|---|---|---|---|---|---|
| Player 1 | A / D | W | S | F | G | H |
| Player 2 | Arrow keys | Up | Down | J | K | L |

Hold away from your rival to block. Press Enter or click to start, R to fight again after a match.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. The game is static files under `game/` with no network requests, and its sounds are synthesized with WebAudio.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` — the page, a 960x540 canvas scaled to the window.
- `game/src/config.js` — arena, physics and round tuning.
- `game/src/fighters.js` — Kara and Tara, their move data and hit boxes.
- `game/src/input.js` — keyboard input for both players on one keyboard.
- `game/src/combat.js` — movement, attacks, blocking, damage, hit-stop, projectiles.
- `game/src/render.js` — the sunset stage, the fighters, sparks and the HUD.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/shots.js` — `?shot=` presets used to take the entry screenshots.
- `game/src/main.js` — the game loop and the match state machine.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
