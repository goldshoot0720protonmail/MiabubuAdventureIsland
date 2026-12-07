const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = ["level.js", "autoplay.js", "game.js"]
  .map((file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8"))
  .join("\n");
const { IslandGame, IslandLevel } = vm.runInNewContext(
  source + "\n({ IslandGame, IslandLevel })",
);
const step = (game, frames = 1) => {
  for (let i = 0; i < frames; i++) game.advance(1 / 60);
};

test("automatic input clears the stage from every checkpoint, with either protection setting", () => {
  for (const invincible of [false, true]) {
    for (const checkpoint of IslandLevel.checkpoints.keys()) {
      const game = new IslandGame(() => {});
      game.setAutoPlay(true);
      game.setInvincible(invincible);
      game.start(0);
      if (checkpoint) {
        game.checkpoint = checkpoint;
        game.spawn();
      }
      for (let i = 0; i < 6000 && game.mode === "play"; i++) step(game);
      assert.equal(game.mode, "won", "checkpoint " + checkpoint);
      assert.equal(game.lives, 3);
      assert.ok(game.fruit > 0);
    }
  }
});

test("test protection keeps equipment and rescues a fall without resetting the level", () => {
  const game = new IslandGame(() => {});
  game.start(1);
  game.p.energy = 1;
  game.p.shield = 0;
  game.p.board = true;
  game.p.weapon = "axe";
  game.setInvincible(true);
  game.hurt("hit");
  assert.equal(game.p.board, true);
  const stone = game.world.stones[0];
  Object.assign(game.p, { x: stone.x, y: stone.y });
  step(game);
  assert.equal(game.p.energy, 16);
  assert.equal(game.p.trip, 0);
  const [left, right] = IslandLevel.gaps[0];
  Object.assign(game.p, { x: left + 20, y: game.viewY + 280, ground: false });
  step(game);
  assert.ok(game.p.x >= right);
  assert.equal(game.p.y, IslandLevel.surface(game.p.x));
  assert.equal(game.p.weapon, "axe");
  assert.equal(game.lives, 3);
  game.setInvincible(false);
  game.hurt("hit");
  assert.equal(game.p.board, false);
  game.p.energy = 0.001;
  step(game);
  assert.equal(game.lives, 2);
  assert.equal(game.mode, "dying");
});

test("pausing freezes automatic movement and handing back control clears automatic inputs", () => {
  const game = new IslandGame(() => {});
  game.start(3);
  assert.equal(game.autoPlay, false);
  assert.equal(game.invincible, false);
  game.setAutoPlay(true);
  step(game, 90);
  const x = game.p.x;
  assert.ok(x > IslandLevel.checkpoints[0]);
  game.pause();
  step(game, 60);
  assert.equal(game.p.x, x);
  game.setAutoPlay(false);
  assert.ok(Object.values(game.keys).every((pressed) => !pressed));
  game.pause();
  game.press("left");
  step(game, 60);
  assert.ok(game.p.x < x);
  assert.equal(game.usedAssistance, true);
  game.start(3);
  assert.equal(game.usedAssistance, false);
});
