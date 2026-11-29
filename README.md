[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gianagni/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/gianagni/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash: Rooftop Rumble

A two-player fighting game on one keyboard, set on a lantern-lit rooftop at dusk. Raka, the Ember Fist, faces Tirta, the Tide Blade, in a best-of-3 match: health bars, a 60-second round timer, round pips, and a meter that charges a special.

Each fighter has four moves with distinct reach and recovery: a fast jab, a hard heavy, a long kick, and a meter-cost special that launches the opponent. Hold back to block (chip damage only), jump to cross up, and read your opponent: a blocked heavy is punishable, a whiffed kick is a free jab. Meter builds when you hit, block, or take a hit, and a full half-bar means a special is ready.

Player 1 plays with A/D to move, W to jump, S to crouch, F jab, G heavy, H kick, R special. Player 2 plays with the arrow keys, comma jab, period heavy, slash kick, Enter special. Or pick VS CPU on the title screen and fight the computer instead. Hits freeze the action for a frame, sparks fly, the screen shakes, and a K.O. ends the round. Sounds and a quiet bass line are synthesised live with WebAudio, so the game ships no audio files.

## Run it

Serve `game/` with any static server, then open `game/index.html` in desktop Chrome:

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests, no install.

To hand the entry in (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC. https://make.fun/r/pdjgt9c9
