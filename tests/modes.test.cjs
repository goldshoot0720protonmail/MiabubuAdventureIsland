const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = [
  "level.js",
  "routes.js",
  "campaign.js",
  "third.js",
  "autoplay.js",
  "game.js",
]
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

test("the third-edition coast clears the surf course and awards a rideable fire dinosaur", () => {
  const game = new IslandGame(() => {});
  game.autoAdvance = false;
  game.setAutoPlay(true);
  game.start(5, 0, 3);
  let surf = false, rode = false, flame = false;
  for (let i = 0; i < 6000 && game.mode === "play"; i++) {
    step(game);
    surf ||= game.bonus;
    rode ||= game.p.mount === "magma";
    flame ||= game.shots.some((shot) => shot.kind === "breath");
  }
  assert.deepEqual([surf, rode, flame], [true, true, true]);
  assert.equal(game.mode, "won");
  assert.equal(game.lives, 3);
  step(game, 300);
  assert.equal(game.level.name, "海岸交鋒");
  assert.equal(game.character, 5);
  game.start(2, 0, 3, { weapon: "axe", mount: "magma" });
  game.p.shield = 0;
  game.hurt("hit");
  assert.equal(game.lives, 3);
  assert.equal(game.p.mount, "");
  assert.equal(game.p.weapon, "axe");
  game.start(2);
  assert.equal(game.level.name, "熱帶森林");
  assert.equal(game.p.weapon, "");
  assert.equal(game.p.mount, "");
});

test("the coast's first egg can be opened from the same spot on phones and desktops", () => {
  for (const width of [245, 448, 850]) {
    const game = new IslandGame(() => {});
    game.resize(width);
    game.start(0, 0, 3, { mount: "magma" });
    game.p.x = 8;
    game.press("attack");
    step(game, 100);
    assert.ok(game.world.eggs[0].open, "viewport width " + width);
  }
});

test("third-edition continuous play clears all eight islands and both phases of the finale", () => {
  const rounds = [], bosses = [], mounts = new Set();
  const game = new IslandGame(event => {
    if (event === "won") rounds.push(game.level.code);
    if (event === "guardian" || event === "alien") bosses.push(game.world.boss.sprite);
  });
  game.setAutoPlay(true);
  game.start(0,0,3);
  for (let i=0; i<120000 && game.mode!=="over" && !(game.finalRound && game.mode==="won"); i++) {
    step(game);
    if (game.p.mount) mounts.add(game.p.mount);
  }
  assert.deepEqual(rounds, Array.from({length:48},(_,i)=>(1+Math.floor(i/6))+"-"+(1+i%6)));
  assert.deepEqual(bosses, Array.from({length:9},(_,i)=>"third-boss-"+(i+1)));
  assert.equal(mounts.size,5);
  assert.equal(game.lives,3);
  assert.equal(game.invincible,false);
  const score=game.score;
  step(game,300);
  assert.equal(game.level.code,"8-6");
  assert.equal(game.score,score);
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

test("a fatal collision ends the tick before a secret entrance can move the player", () => {
  const game = new IslandGame(() => {});
  game.start(0);
  const x = game.level.bonusX;
  const y = game.level.surface(x);
  Object.assign(game.p, { x, y, shield: 0 });
  step(game, 38);
  assert.equal(game.bonus, false);
  game.shots.push({ kind: "venom", x, y: y - 10, vx: 0, vy: 0, age: 0 });
  step(game);
  assert.equal(game.mode, "dying");
  assert.equal(game.bonus, false);
  assert.equal(game.p.x, x);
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

test("pausing cancels a pending manual jump and held movement until new input", () => {
  const game = new IslandGame(() => {});
  game.start(0);
  const { x, y } = game.p;
  game.press("right");
  game.press("jump");
  game.pause();
  step(game, 60);
  game.pause();
  step(game, 2);
  assert.deepEqual([game.p.x, game.p.y], [x, y]);
  game.press("jump");
  step(game);
  assert.ok(game.p.y < y);
});

test("rotating a paused game keeps the player on screen without advancing time", () => {
  const game = new IslandGame(() => {});
  game.resize(850);
  game.start(0);
  game.press("right");
  step(game, 180);
  game.pause();
  const { x, y, energy } = game.p;
  game.resize(245);
  assert.equal(game.width, 245);
  assert.ok(x > game.camera && x < game.camera + game.width);
  assert.deepEqual([game.p.x, game.p.y, game.p.energy], [x, y, energy]);
  assert.equal(game.mode, "paused");
});

test("single-round autoplay stops at the selected finish until continuous play is enabled", () => {
  const game = new IslandGame(() => {});
  game.autoAdvance = false;
  game.setAutoPlay(true);
  game.start(3, 3);
  for (let i = 0; i < 6000 && game.mode === "play"; i++) step(game);
  assert.equal(game.mode, "won");
  const score = game.score;
  step(game, 300);
  assert.equal(game.mode, "won");
  assert.equal(game.level.code, "1-4");
  assert.equal(game.score, score);
  game.autoAdvance = true;
  step(game, 125);
  assert.equal(game.mode, "play");
  assert.equal(game.level.code, "2-1");
  assert.equal(game.character, 3);
});

test("the campaign clears all 32 rounds and defeats each guardian with ordinary inputs", () => {
  const completed = [],
    guardians = [];
  const game = new IslandGame((event) => {
    if (event === "guardian") guardians.push(game.level.area);
    if (event === "won") {
      completed.push(game.level.code);
      assert.equal(game.world.boss?.hp ?? 0, 0);
    }
  });
  game.setAutoPlay(true);
  game.start(4);
  for (
    let i = 0;
    i < 160000 &&
    game.mode !== "over" &&
    !(game.finalRound && game.mode === "won");
    i++
  )
    step(game);
  assert.deepEqual(
    completed,
    Array.from(
      { length: 32 },
      (_, i) => 1 + Math.floor(i / 4) + "-" + ((i % 4) + 1),
    ),
  );
  assert.deepEqual(guardians, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(game.character, 4);
  assert.equal(game.invincible, false);
  const score = game.score;
  game.nextRound();
  step(game, 180);
  assert.equal(game.mode, "won");
  assert.equal(game.level.code, "8-4");
  assert.equal(game.score, score);
});

test("manual advancement carries the run, and a living guardian gates the exit", () => {
  const game = new IslandGame(() => {});
  game.start(2, 2);
  game.score = 580;
  game.lives = 2;
  game.p.weapon = "flare";
  game.fruit = 7;
  game.p.x = game.level.goal + 20;
  game.p.y = game.level.surface(game.p.x);
  step(game, 1);
  assert.equal(game.mode, "won");
  const score = game.score;
  step(game, 180);
  assert.equal(game.level.code, "1-3");
  game.nextRound();
  assert.equal(game.level.code, "1-4");
  assert.equal(game.p.weapon, "flare");
  assert.equal(game.score, score);
  assert.equal(game.lives, 2);
  assert.equal(game.fruit, 7);
  assert.equal(game.checkpoint, 0);
  game.p.x = game.level.goal + 20;
  game.p.y = game.level.surface(game.p.x);
  step(game);
  assert.equal(game.world.boss.active, true);
  assert.equal(game.mode, "play");
  const hp = game.world.boss.hp;
  game.hurt("fall");
  step(game, 70);
  assert.equal(game.level.code, "1-4");
  assert.equal(game.world.boss.hp, hp);
  assert.equal(game.checkpoint, 3);
});
