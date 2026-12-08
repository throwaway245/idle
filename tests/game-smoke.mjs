import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const base = process.env.GAME_URL || "http://localhost:5173/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(4000);

await page.addInitScript(() => {
  let seed = 425;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
});

const button = (name) => page.getByRole("button", { name, exact: typeof name === "string" });
const roster = () => page.locator(".army-roster button").count();
const gold = async () => Number(await page.locator(".readout-coin > span:last-child").textContent());
const essence = async () => Number(await page.locator(".readout-gem > span:last-child").textContent());

try {
  await page.goto(base);
  const frame = page.getByRole("main", { name: "Slotbound game window" });
  await frame.waitFor();
  for (const viewport of [
    { width: 1440, height: 900 }, { width: 1920, height: 800 },
    { width: 390, height: 844 }, { width: 740, height: 360 },
  ]) {
    await page.setViewportSize(viewport);
    const box = await frame.boundingBox();
    assert(box && Math.abs(box.width / box.height - 16 / 9) < 0.002, `Expected 16:9 at ${JSON.stringify(viewport)}`);
    assert(Math.abs(box.x * 2 + box.width - viewport.width) < 1);
    assert(Math.abs(box.y * 2 + box.height - viewport.height) < 1);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  assert.equal(await roster(), 5);
  assert.equal(await gold(), 420);

  await page.keyboard.press("Space");
  await page.locator('.reel-bed[aria-busy="true"]').waitFor();
  await page.locator(".reel-bed .paylines").waitFor();
  assert.equal(await gold(), 320);
  assert((await roster()) > 5);
  assert.equal(await page.locator(".reel-bed .reel-cell").count(), 9);

  await button("Nudge reel 2").click();
  assert.match(await page.locator(".play-screen p[role=status]").textContent(), /NUDGE/);
  const beforeAbsorb = await roster();
  await button("Inspect Archer").first().click();
  await button("Absorb").click();
  assert.equal(await roster(), beforeAbsorb - 1);
  assert.match(await page.getByRole("region", { name: "Selected unit" }).textContent(), /1 Absorbed/);
  await button("Close unit details").click();

  await button("Use Gold pouch").click();
  assert.equal(await gold(), 400);
  await button("Use Essence tonic").click();
  await button("Shop").click();
  const beforePurchase = await essence();
  await page.locator(".shop-item").first().click();
  const goods = await page.locator(".shop-item").count();
  await button(/^Buy/).click();
  assert((await essence()) < beforePurchase);
  assert.equal(await page.locator(".shop-item").count(), goods - 1);
  const beforeReroll = await gold();
  await button(/^Reroll/).click();
  assert.equal(await gold(), beforeReroll - 60);
  await button("Close shop").click();

  await button("Collection").click();
  await page.getByRole("dialog", { name: "Collection" }).waitFor();
  await button("View Mage").click();
  await button(/Arcanist/).click();
  assert(await page.locator(".branch-details").isVisible());
  await page.keyboard.press("Escape");

  await button("Battle speed x1").click();
  await button("Battle speed x2").click();
  await button("Start wave").click();
  await page.locator('[data-phase="battle"]').waitFor();
  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).waitFor();
  await page.waitForTimeout(80);
  const beforePause = await page.locator(".battle-canvas").evaluate((c) => c.toDataURL());
  await page.waitForTimeout(220);
  const afterPause = await page.locator(".battle-canvas").evaluate((c) => c.toDataURL());
  assert.equal(afterPause, beforePause, "Settings should suspend combat");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Wave Clear" }).waitFor({ timeout: 15000 });
  await button("Next wave").click();
  await page.getByRole("img", { name: "Wave 2", exact: true }).waitFor();

  await button("Run stats").click();
  await button("Research").click();
  await button("Research Advanced Unlock").click();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("slotbound.research")).advanced), 1);
  await page.keyboard.press("Escape");
  await button(/Select stage\. Current stage:/).click();
  assert.equal(await page.locator(".stage-choice").count(), 6);
  const stageBox = await button("Start Split Space").boundingBox();
  const frameBox = await frame.boundingBox();
  assert(stageBox && frameBox && (stageBox.y + stageBox.height) <= (frameBox.y + frameBox.height));
  await button("Start Deep Cave").click();
  await page.getByRole("img", { name: "Deep Cave battlefield" }).waitFor();

  await button("Pull lever to spin").click();
  await page.locator(".reel-bed .paylines").waitFor();
  await button("Inspect Archer").first().click();
  await button("Absorb all").click();
  await page.getByRole("dialog", { name: "Choose a Promotion" }).waitFor();
  await button(/Deadeye/).click();
  await button("Inspect Deadeye").waitFor();

  await button("Settings").click();
  await button("Title screen").click();
  await page.getByRole("region", { name: "Slotbound title screen" }).waitFor();
  await button("Resume run").click();
  await page.getByRole("img", { name: "Deep Cave battlefield" }).waitFor();
  assert.deepEqual(errors, []);

  const jackpotPage = await browser.newPage();
  jackpotPage.on("pageerror", (error) => errors.push(error.message));
  await jackpotPage.addInitScript(() => { Math.random = () => 0.12; });
  await jackpotPage.goto(base);
  const pull = jackpotPage.getByRole("button", { name: "Pull lever to spin" });
  for (let i = 0; i < 5; i++) {
    await pull.click();
    await jackpotPage.locator('.reel-bed[aria-busy="false"]').waitFor();
    if (i < 4) assert.equal(await jackpotPage.locator(".coin-slot").textContent(), "FREE");
  }
  assert.equal(await jackpotPage.locator(".readout-coin > span:last-child").textContent(), "320");
  const core = jackpotPage.getByRole("dialog", { name: "Choose a Core" });
  await core.waitFor();
  await core.getByRole("button").first().click();
  await core.waitFor({ state: "hidden" });
  assert(await jackpotPage.locator(".inventory-rows").isVisible());
  assert.deepEqual(errors, []);
  console.log("Passed: 16:9 layout, spin/nudge, jackpot/free spins, core choices, absorption/promotion, shop/supplies, collection, combat/pause, research, stage change, and title/resume.");
} finally {
  await browser.close();
}