# Moonfall Archive

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/l17340305507-a11y/card-game-2/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/l17340305507-a11y/card-game-2/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A deckbuilding card game beneath four turning moons. Each turn the moon advances — New, Waxing, Full, Waning — and favours one of four card suits (Star, Thorn, Ember, Tide) with a +3 bonus. Play two cards of the same suit in one turn to trigger that suit's **Resonance**. Climb a 9-floor branching map of battles, elites, rests, shops and mysteries, draft from 36 cards, gather 12 relics, read every foe's telegraphed intent, and unbind the Moonfall Archivist on floor 9.

## How to play

- Choose one of three Archivists (Ember Duelist, Tide Warden, Star Oracle), each with signature cards and a starting relic.
- In battle you have 3 Energy and draw 5 cards per turn. Click a card (or press 1–9) to play it; click a foe (or use ←/→) to target it; press E or END TURN to let foes act on their shown intent.
- Time big cards for their favoured moon, and pair same-suit cards for Resonance: Ember burns all foes, Tide grants Block, Thorn heals and grows Thorns, Star draws and refunds Energy.
- Status effects: Burn, Chill, Weak, Vulnerable, Thorns, Regen, Strength and Block.
- After each battle, draft 1 of 3 cards or skip. Elites and the boss grant relics. Rest to heal, upgrade or expunge a card; spend gold in shops; drink potions from your belt.
- Win or fall, the run ends with a graded score breakdown. Runs are seeded and retryable.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Static files only — no build step, no libraries, no network requests. Sound is synthesized with WebAudio (toggle in the top bar).

## Layout

- `game/index.html` — page shell and styles
- `game/src/main.js` — engine, screens, combat, map, rendering
- `game/src/data.js` — 36 cards, 12 foes, 12 relics, potions, events
- `game/src/audio.js` — WebAudio sound effects
- `main.ts` / `serve.ts` / `vendor/makefun-game.ts` — make.fun game-kit entry points
- `screenshots/` — real rendered screenshots; `shots.json` lists the scenes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
