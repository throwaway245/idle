# Slotbound browser clone

A React/Vite update of [throwaway245/idle](https://github.com/throwaway245/idle/tree/77689509aa4b7e89bb6d0305ee52871a6abfeb9e). The browser build recreates the look of [Optima Arch's Steam game](https://store.steampowered.com/app/4459590/Slotbound/) with newly drawn pixel art. It is an unofficial recreation, not a pixel-identical port of the Steam release.

## Run

```sh
npm install
npm run dev
```

- **Space** or the red lever: spin the reels.
- **1 / 2 / 3**: nudge a reel.
- **Enter** or the Battle button: start the wave.
- **Q**: Fate Stones. **C**: Collection. **R**: reroll while the shop is open.
- **Esc**: close a menu or open settings, including fullscreen and battle speed.

Originite and research are saved locally. A page reload starts a fresh run. The browser build uses its own simplified combat, rarity, and progression systems rather than the full Steam game's balance and content.

## Artwork and verification

`src/assets/art/` contains the native-resolution backdrops, cabinet plates, and packed sprite atlas. `scripts/paint_scenes.py` and `scripts/paint_sprites.py` regenerate the hand-authored PNGs with Python and Pillow. Fonts are self-hosted with their OFL notices in `src/assets/fonts/`. `src/App.tsx` scales one 640x360 game surface to fit and letterboxes every viewport without ever reflowing the board.

Run `npm run build` to create a self-contained `dist/index.html`. The browser smoke test runs against a Vite server and requires Playwright with Chromium installed:

```sh
node tests/game-smoke.mjs
```

Set `GAME_URL` to test another URL, or `PLAYWRIGHT_PATH` to use a Playwright installation outside this project.