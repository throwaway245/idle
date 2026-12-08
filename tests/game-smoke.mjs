// Browser smoke test. Needs Playwright with Chromium:
//   GAME_URL=http://localhost:5173/ node tests/game-smoke.mjs
// PLAYWRIGHT_PATH points at a Playwright install outside this project; SHOT_DIR saves screenshots.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const base = process.env.GAME_URL || "http://localhost:5173/";
const shots = process.env.SHOT_DIR;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
page.setDefaultTimeout(4000);

await page.addInitScript(() => {
  let seed = 425;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
});

const button = (name) => page.getByRole("button", { name, exact: typeof name === "string" });
const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const frogs = () => page.locator(".unit-target").count();
const readout = async (kind) => Number(await page.locator(`.resources .readout-${kind} b`).textContent());
const status = () => page.locator(".play-screen p[role=status]").textContent();

try {
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const frame = page.getByRole("main", { name: "Frogue & Fortune game window" });
  await frame.waitFor();

  // The game is locked to 16:9 and centred at every viewport size.
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 800 }, { width: 390, height: 844 }, { width: 740, height: 360 }]) {
    await page.setViewportSize(viewport);
    const box = await frame.boundingBox();
    assert(box && Math.abs(box.width / box.height - 16 / 9) < 0.002, `Expected 16:9 at ${JSON.stringify(viewport)}`);
    assert(Math.abs(box.x * 2 + box.width - viewport.width) < 1);
    assert(Math.abs(box.y * 2 + box.height - viewport.height) < 1);
  }
  await page.setViewportSize({ width: 960, height: 540 });

  // Title screen, hero select, locked heroes.
  await page.getByRole("heading", { name: "Frogue & Fortune" }).waitFor();
  assert.equal(await button("Resume run").count(), 0);
  await button("Play").click();
  await page.getByRole("dialog", { name: "Choose Your Frog" }).waitFor();
  assert.equal(await page.locator(".hero-card").count(), 6);
  await button("Wartsworth, Toad Wizard, locked, 40 Bog Gems").click();
  assert(await button("Unlock for 40 gems").isDisabled());
  assert.equal(await page.locator(".stage-choice").count(), 0);
  await button("Sir Ribbit, Pond Knight").click();
  assert.equal(await page.locator(".stage-choice").count(), 4);
  await button("Start Lilypad Temple").click();

  // The arena is the whole screen, at its native pixel size, behind the HUD.
  const arena = page.getByRole("img", { name: "Lilypad Temple arena" });
  const [frameBox, arenaBox] = [await frame.boundingBox(), await arena.boundingBox()];
  for (const key of ["x", "y", "width", "height"]) assert(Math.abs(frameBox[key] - arenaBox[key]) < 1, `arena ${key}`);
  assert.deepEqual(await arena.evaluate((img) => [img.naturalWidth, img.naturalHeight]), [480, 270]);
  assert.deepEqual(await page.locator(".battle-canvas").evaluate((c) => [c.width, c.height]), [480, 270]);
  assert.equal(await frogs(), 4, "hero plus three companions");
  assert.equal(await readout("coin"), 420);
  assert.equal(await readout("heart"), 6);

  // Spin: the first spin always pays a line and summons a companion.
  await page.keyboard.press("Space");
  await page.locator('.reel-bed[aria-busy="true"]').waitFor();
  await page.locator(".reel-bed .paylines").waitFor({ state: "attached" });
  assert.equal(await readout("coin"), 320);
  assert((await frogs()) > 4);
  assert.equal(await page.locator(".reel-bed .reel-cell").count(), 9);
  await button("Nudge reel 2").click();
  assert.match(await status(), /Nudge/);

  // Inspect a frog in the arena and absorb a companion into it.
  const before = await frogs();
  await button("Inspect Dartling").first().click();
  await button("Absorb").click();
  assert.equal(await frogs(), before - 1);
  assert.match(await page.getByRole("region", { name: "Selected unit" }).textContent(), /1 Absorbed/);
  await button("Close unit details").click();
  await button("Inspect Sir Ribbit").click();
  assert.match(await page.getByRole("region", { name: "Selected unit" }).textContent(), /Pond Knight \/ Lv 1/);
  await page.keyboard.press("Escape");

  // Shop drawer: letter shortcuts work even right after clicking a HUD button.
  await page.keyboard.press("KeyS");
  const shop = page.getByRole("complementary", { name: "Shop" });
  await shop.waitFor();
  const gold = await readout("coin");
  await button("Use gold pouch").click();
  assert.equal(await readout("coin"), gold + 80);
  const dew = await readout("dew");
  await shop.locator(".shop-list .btn:not([disabled])").first().click();
  assert((await readout("dew")) < dew);
  assert.equal(await page.locator(".relics li").count(), 1);
  await shot("shop");
  await page.keyboard.press("Escape");
  await shop.waitFor({ state: "detached" });

  // Fight: a mouse click on a HUD button must not swallow the Enter key.
  await button("Battle speed x1").click();
  await button("Battle speed x2").click();
  await page.keyboard.press("Enter");
  await page.locator('.play-screen[data-phase="battle"]').waitFor();
  assert(await page.locator(".board").evaluate((el) => el.classList.contains("board-away")));
  await shot("battle");
  const result = page.getByRole("dialog", { name: "Wave 1 cleared" });
  await result.waitFor({ timeout: 60000 });
  assert.equal(await page.evaluate(() => localStorage.getItem("frogue.gems")), "9");
  await result.getByRole("button", { name: "Next wave" }).click();
  assert.match(await page.locator(".wave-info strong").textContent(), /Wave 2/);

  // Bog Gems persist and unlock a new hero frog with different stats.
  await page.evaluate(() => localStorage.setItem("frogue.gems", "50"));
  await page.reload();
  await button("Play").click();
  await button("Wartsworth, Toad Wizard, locked, 40 Bog Gems").click();
  await button("Unlock for 40 gems").click();
  assert.equal(await page.evaluate(() => localStorage.getItem("frogue.gems")), "10");
  await button("Start Honeycomb Hive").click();
  await page.getByRole("img", { name: "Honeycomb Hive arena" }).waitFor();
  assert.equal(await readout("heart"), 5);
  await button("Inspect Wartsworth").click();
  assert.match(await page.getByRole("region", { name: "Selected unit" }).textContent(), /Toad Wizard/);
  await shot("hive");
  await page.keyboard.press("Escape");

  // Menus.
  await page.keyboard.press("KeyC");
  const book = page.getByRole("dialog", { name: "Frogopedia" });
  await book.waitFor();
  await button("Bugs").click();
  assert.equal(await book.locator(".book-cell").count(), 10);
  await button("View Moth Empress").click();
  await shot("frogopedia");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Settings" }).waitFor();
  await button("Title screen").click();
  await button("Resume run").waitFor();
  await shot("title");

  assert.deepEqual(errors, []);
  console.log("smoke test passed");
} finally {
  await browser.close();
}
