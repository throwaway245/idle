# Frogue & Fortune

A pixel-art slot roguelite: frogs vs. insects. Pick a hero frog, spin a 3x3 slot board to summon froglet companions, and hold the pond against waves of bugs. Built with React, Vite and Tailwind from [throwaway245/idle](https://github.com/throwaway245/idle), following `project/GAME_PROJECT.md`.

Inspired by Slotbound and Die in the Dungeon (both on Steam). This is an original game with its own simplified combat, rarity and progression; it is not a port of either.

## Run

```sh
npm install
npm run dev
```

`npm run build` writes a self-contained `dist/index.html`.

## How it plays

- The battle arena fills the screen and stays behind everything. Your hero and companions stand on the left, the swarm on the right. The HUD and slot board sit on top; menus dim the arena.
- **Space** or Spin: spin the board. Three matching frogs in a row, column or diagonal summon that companion. A Lucky Lotus is wild.
- **1 / 2 / 3**: nudge a reel down one step. A nudge only uses its charge if it makes a line.
- **Enter** or Fight: start the wave. The fight plays out on its own.
- Click a frog in the arena to inspect it. Absorb weaker companions into it; at 5 absorbed it earns a promotion with a real combat perk.
- **S** shop (spend dew), **Q** bounties, **C** Frogopedia, **R** reroll the shop, **Esc** close a menu or open settings.
- Hearts: you lose one when the hero falls, and one for every bug that reaches the pond once nobody is left to stop it (three for a boss). Fallen companions are gone for good. Every 5th wave is an elite battle, every 10th a boss.
- Bog Gems are earned per wave and saved in the browser. Spend them on research and on unlocking hero frogs. A page reload starts a fresh run.

### Hero frogs

| Hero | Unlock | Style |
| --- | --- | --- |
| Sir Ribbit, Pond Knight | Start | Balanced melee. +15% max HP for everyone. |
| Wartsworth, Toad Wizard | 40 gems | Ranged splash. +6% rarity rolls. |
| Indigo, Dart Rogue | 70 gems | Very fast melee. 2 nudges per wave, first spin free. |
| Bullford, Bullfrog Brawler | 100 gems | Huge HP, 8 hearts, stunning slams. |
| Fern, Tree Frog Ranger | 140 gems | Long range. 7 spins per wave, +20 range for ranged companions. |
| King Croak, Golden Monarch | 200 gems | +200 gold, +25% gold from bugs, +1 army slot. |

The hero grows 12% in HP and ATK per wave reached.

## Art

The brief left the pixel resolution open. The game uses **480x270** (16:9): one art pixel is one game pixel, and the whole surface is scaled as a unit to fit the window, letterboxed.

- `project/source_art/` holds the source paintings and sprite sheets. They were made with a general image generator, because the PixelLab MCP named in `AGENTS.md` was not available in the environment this was built in. `legacy_icons.*` are the UI icons from the previous version of the repo.
- `node scripts/build_art.mjs` (needs ImageMagick's `convert`) turns the sources into `src/assets/art/`:
  - every backdrop and sprite is resampled onto the 480x270 grid by majority vote, with no anti-aliasing or dithering;
  - everything is snapped to one shared 32-colour palette (Endesga 32), which the UI colours in `src/index.css` also use;
  - each sprite gets a 1px outline ring that is lighter on top and darker underneath, on top of the dark outline already in the art;
  - each character gets a second "squash" frame, used for idle breathing and hop animation.
- Text uses Silkscreen, Jersey 10 and Jersey 25 only at their native pixel sizes, so font pixels land on the art grid. The fonts are self-hosted in `src/assets/fonts/` with their OFL notices.
- Sprites are never scaled or rotated in game. Animation is frame swaps, whole-pixel offsets and white hit flashes.

## Verification

The browser smoke test needs Playwright with Chromium:

```sh
npm run dev
node tests/game-smoke.mjs
```

Set `GAME_URL` to test another URL (a `file://` path to `dist/index.html` works), `PLAYWRIGHT_PATH` to use a Playwright install outside this project, and `SHOT_DIR` to save screenshots. It covers the 16:9 lock, hero select and unlocking, spin, nudge, absorb, the shop, one full battle, saved Bog Gems, and the menus.

## Known limits

- Balance was tuned with scripted playthroughs, not human play. A bot that spins every wave and absorbs everything into one companion beats the wave 10 boss in Lilypad Temple with Sir Ribbit, starts losing hearts around wave 9, and falls at wave 12. A bot that never spins loses Rotwood Hollow on wave 5. Waves beyond 12, and the five unlockable heroes in a full run, have not been played through.
- The four bosses rotate across the four arenas rather than each arena having unique bosses.
- The Godot integration notes in `AGENTS.md` do not apply to this browser build.
