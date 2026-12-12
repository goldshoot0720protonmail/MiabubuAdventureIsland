// Run with Playwright and Chromium installed. ARCADE_URL can point to a deployed lobby.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const entry = process.env.ARCADE_URL || pathToFileURL(path.resolve(__dirname, "../index.html")).href;
// Delay the script that wires each title screen until its controls have rendered.
const scripts = {
  MiabubuKid: "main.js", StreetMiabubuSlam: "slam.js",
  MiabubuBAJam: "jam.js", SuperBaseballMiao: "play.js",
};

const games = [
  {
    dir: "SuperBaseballMiao",
    launch: ["#solo", ...[1, 2, 3].map(i => "#roster button:nth-child(" + i + ")"), "#start"],
    canvas: "#diamond", pause: "#breakBtn", resume: "#go", exit: ["#exit"],
  },
  {
    dir: "MiabubuBAJam",
    launch: ["#solo", "#cards button:first-child", "#cards button:nth-child(2)", "#play"],
    canvas: "#court", resume: "#resume", exit: ["#leave"],
  },
  {
    dir: "MiabubuKid", launch: ["#enter", "#start"],
    canvas: "#race canvas", pause: "#pauseBtn", resume: "#go", exit: ["#home", "#replay"],
  },
  {
    dir: "Miaodouluo", launch: ["#start"],
    canvas: "#world", resume: "#resume", exit: ["#return"],
  },
  {
    dir: "BaseballMiabubuStars2", launch: ["#start"],
    canvas: "#park", resume: "#resume", exit: ["#back"],
  },
  {
    dir: "StreetMiabubuSlam", launch: ["#solo", "#play"],
    canvas: "#court", resume: "#go", exit: ["#home"],
  },
];

for (const [width, height] of [[1366, 768], [390, 844]]) {
  const mobile = width < 600;
  test("Arcade round trips at " + width + "px", async t => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: mobile, isMobile: mobile, offline: entry.startsWith("file:"),
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", r => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    page.setDefaultTimeout(15000);
    const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click();
    await page.goto(entry);
    const shelf = page.locator("#games");
    for (const {dir, launch, canvas, pause = "#pause", resume, exit} of games) {
      await t.test(dir, async () => {
        let gated;
        if (scripts[dir]) {
          await page.route("**/" + dir + "/" + scripts[dir], async route => {
            try {
              const first = page.locator(launch[0]);
              await first.waitFor({ state: "attached" });
              gated = await first.isDisabled();
            } finally {
              await route.continue();
            }
          }, { times: 1 });
        }
        await press('#games a[href="' + dir + '/index.html"]');
        await page.waitForURL("**/" + dir + "/index.html", { waitUntil: "load" });
        for (const selector of launch) await press(selector);
        if (scripts[dir]) assert.equal(gated, true, "Start was enabled before the game script loaded");
        await page.locator(canvas).waitFor();
        await press(pause);
        await press(resume);
        await page.locator(resume).waitFor({state: "hidden"});
        await press(pause);
        for (const selector of exit) await press(selector);
        await press("a.game-room");
        await page.waitForURL(/#games$/);
        await shelf.waitFor();
        assert.deepEqual(errors.splice(0), []);
      });
      if (!await shelf.isVisible()) await page.goto(entry);
    }
  });
}
