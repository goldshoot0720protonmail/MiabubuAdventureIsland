// Optional integration checks. The game itself needs no npm dependencies.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright");

const entry = pathToFileURL(path.join(__dirname, "..", "index.html")).href;

async function openGame(t, width = 390, height = 844) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    offline: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.goto(entry);
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await page.click("#sound-button");
  return page;
}

test("lobby keeps the preview for each edition and starts with the keyboard selection", async (t) => {
  const page = await openGame(t);
  await page.selectOption("#round-select", "31");
  await page.click("#edition-three");
  assert.equal(await page.textContent("#stage-name"), "海岸交鋒");
  await page.selectOption("#round-select", "47");
  await page.click("#edition-one");
  assert.equal(await page.textContent("#stage-code"), "8-4");
  assert.equal(await page.textContent("#stage-name"), "龍冠王城");
  await page.click("#edition-three");
  assert.equal(await page.textContent("#stage-code"), "8-6");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.textContent(".character[aria-pressed=true] .character-name"), "小白");
  await page.keyboard.press("Enter");
  await page.waitForSelector("#pause");
  assert.match(await page.getAttribute("#game", "aria-label"), /8-6 雙峰噴發/);
  assert.match(await page.getAttribute("#life-icon", "src"), /player-5-0\.png$/);
});

test("releasing the touch pad keeps keyboard movement and manual scores intact", async (t) => {
  const page = await openGame(t);
  await page.click("#start");
  await page.waitForSelector("#pause");
  await page.keyboard.down("d");
  await page.tap('[data-hold="right"]');
  await page.clock.runFor(1000);
  await page.keyboard.up("d");
  assert.equal(await page.textContent("#score"), "000050");
  await page.keyboard.press("p");
  await page.click("#to-lobby");
  assert.equal(await page.textContent("#record"), "000050");
  await page.click("#edition-three");
  assert.equal(await page.textContent("#record"), "000000");
  await page.click("#edition-one");
  assert.equal(await page.textContent("#record"), "000050");
});

test("single-stage autoplay can restart the loop, then hand over control", async (t) => {
  const page = await openGame(t);
  await page.click("#edition-three");
  await page.selectOption("#auto-scope", "single");
  await page.click("#auto-play");
  await page.click("#start");
  await page.waitForSelector("#pause");
  await page.clock.runFor(26000);
  assert.equal(await page.textContent("#overlay-main"), "重玩本關");
  assert.equal(await page.textContent("#record"), "000000");
  await page.selectOption("#auto-scope", "continuous");
  await page.clock.runFor(2500);
  assert.match(await page.textContent("#area-readout"), /1-2/);
  await page.keyboard.press("z");
  assert.equal(await page.getAttribute("#auto-play", "aria-pressed"), "false");
});

test("the narrow fullscreen view keeps pause and both overlay actions reachable", async (t) => {
  const page = await openGame(t, 320, 568);
  await page.click("#edition-three");
  await page.click("#full-button");
  await page.click("#start");
  await page.waitForSelector("#exit-full");
  for (const selector of ["#pause", "#overlay-main", "#to-lobby"]) {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 320, selector);
    assert.ok(box.y >= 0 && box.y + box.height <= 568, selector);
    if (selector === "#pause") await page.tap(selector);
  }
});

test("gear from a cleared coast is saved and consumed only on the next departure", async (t) => {
  const page = await openGame(t);
  await page.click("#edition-three");
  await page.selectOption("#auto-scope", "single");
  await page.click("#auto-play");
  await page.click("#start");
  await page.waitForSelector("#pause");
  await page.clock.runFor(26000);
  await page.click("#to-lobby");
  await page.reload();
  await page.click("#third-gear");
  const mount = page.locator('#gear-mount option[value="magma"]');
  assert.equal(await mount.textContent(), "炎龍 × 1");
  await page.selectOption("#gear-mount", "magma");
  await page.click("#gear-dialog .start");
  await page.click("#start");
  await page.click("#pause");
  await page.click("#to-lobby");
  await page.click("#third-gear");
  assert.equal(await mount.textContent(), "炎龍 × 0");
  assert.ok(await mount.isDisabled());
});
