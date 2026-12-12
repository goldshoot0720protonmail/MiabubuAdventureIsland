"use strict";

// Near a hazard, rehearse a few short input sequences using the real collision
// rules. A rehearsal owns its actor and item state and never emits game events.
function rehearsal(game) {
  const sim = Object.assign(Object.create(IslandGame.prototype), game);
  sim.event = () => {};
  sim.autoPlay = false;
  sim.keys = { ...game.keys };
  sim.p = { ...game.p };
  sim.shots = game.shots.map((s) => ({ ...s }));
  sim.sparks = [];
  sim.world = { ...game.world };
  for (const key of ["eggs", "items", "stones", "enemies"])
    sim.world[key] = game.world[key].map((e) => ({ ...e }));
  if (game.world.boss) sim.world.boss = { ...game.world.boss };
  if (game.bonus) sim.bonusItems = game.bonusItems.map((e) => ({ ...e }));
  return sim;
}

function followPlan(game, plan) {
  if (!plan || game.t >= plan.until || (plan.jumped && game.p.ground)) {
    driveIslandPlayer(game);
    return;
  }
  const age = game.t - plan.start;
  game.keys.left = false;
  game.keys.right = age >= plan.wait;
  game.keys.attack = plan.run || !game.keys.right;
  if (age >= plan.wait && game.p.ground && !plan.jumped) {
    game.release("jump");
    game.press("jump");
    plan.jumped = true;
    plan.release = game.t + plan.hold;
  } else if (game.t >= plan.release) game.release("jump");
}

function predictRun(game, plan) {
  const sim = rehearsal(game),
    trial = plan && { ...plan };
  const frames = plan ? Math.ceil((plan.until - plan.start + 1) / simulationStep) : 108;
  for (let frame = 0; frame < frames && sim.mode === "play"; frame++) {
    followPlan(sim, trial);
    sim.advance(simulationStep);
    if (
      sim.p.energy <= 0 ||
      (!sim.bonus && sim.p.y > sim.level.surface(sim.p.x) + 60)
    )
      return false;
  }
  return sim.mode === "play" || sim.mode === "won";
}

function controlIslandPlayer(game) {
  if (!game.level.index || game.bonus || game.invincible) {
    driveIslandPlayer(game);
    return;
  }
  if (
    game.t >= game.autoCheckAt &&
    (!game.autoPlan || game.t >= game.autoPlan.until)
  ) {
    game.autoPlan = null;
    game.autoCheckAt = game.t + 0.19;
    const nearby =
      game.world.boss?.active ||
      game.world.enemies.some(
        (e) => !e.dead && e.x > game.p.x - 30 && e.x < game.p.x + 310,
      ) ||
      game.level.gaps.some(([a, b]) => a < game.p.x + 260 && b > game.p.x);
    if (nearby && !predictRun(game, null)) {
      search: for (const wait of [0, 0.13, 0.31, 0.54, 0.78]) {
        for (const run of [true, false])
          for (const hold of [0.09, 0.55]) {
            const plan = {
              start: game.t,
              until: game.t + wait + 0.88,
              wait,
              run,
              hold,
              release: Infinity,
              jumped: false,
            };
            if (predictRun(game, plan)) {
              game.autoPlan = plan;
              break search;
            }
          }
      }
    }
  }
  followPlan(game, game.autoPlan);
}

// Predict the landing with the same fixed tick and jump-release rules as the player.
// A shorter press is useful when boarding a platform from close to its edge.
function crossingJump(game, gap, cruiseSpeed) {
  const p = game.p;
  const platform = game.world.platforms.find(
    (plat) => plat.x >= gap[0] && plat.x < gap[1] && plat.x > p.x + 3,
  );
  const left = platform ? platform.x + 3 : gap[1] + 4;
  const right = platform ? platform.x + platform.w - 4 : gap[1] + 180;
  if (left - p.x > 165) return null;
  const step = simulationStep;
  for (const hold of [Infinity, 0.24, 0.14, 0.07, step]) {
    let { x, y, vx } = p;
    let vy = jumpVelocity(vx);
    for (let tick = 0; tick < 90; tick++) {
      const age = tick * step;
      if (age >= hold) vy = Math.max(-140, vy);
      vx = approach(vx, cruiseSpeed, 720 * step);
      x += vx * step;
      const oldY = y;
      vy += gravity * step;
      y += vy * step;
      if (vy < 0) continue;
      const surface = platform
        ? game.level.platformY(platform, game.t + age + step)
        : game.level.surface(left);
      if (oldY <= surface + 1.3 && y >= surface && x >= left && x <= right)
        return hold;
      if (
        y > surface + 2 ||
        (game.level.solid(x) && y >= game.level.surface(x))
      )
        break;
    }
  }
  return null;
}

function driveIslandPlayer(game) {
  const p = game.p;
  const boss = game.world.boss;
  if (boss?.active && boss.hp > 0) {
    // Approach to axe range, then face the guardian while its low shots pass underneath.
    game.keys.left = false;
    game.keys.right = p.x < boss.home - 95;
    game.keys.attack = true;
    if (!game.keys.right && p.face < 0) game.keys.right = true;
    if (p.ground) {
      game.release("jump");
      const danger = game.shots.some(
        (s) =>
          s.kind === "ember" &&
          s.vx < 0 &&
          s.x - p.x > 0 &&
          s.x - p.x < -s.vx * 0.34 &&
          s.y > p.y - 30,
      );
      if (danger) game.press("jump");
    }
    return;
  }
  const gap =
    !game.bonus &&
    game.level.gaps.find(([left, right]) => p.x >= left - 180 && p.x < right);
  const braking = Boolean(gap && p.board);
  game.keys.left = braking;
  game.keys.right = !braking;
  game.keys.attack = !gap || p.board;

  if (!p.ground) {
    if (game.t >= game.autoReleaseAt) game.release("jump");
    return;
  }
  game.release("jump");
  let hold = null;
  if (game.bonus) {
    if (!Number.isFinite(game.bonusFloor(p.x + 15))) hold = Infinity;
  } else {
    if (gap) hold = crossingJump(game, gap, p.board ? 140 : 132);
    if (hold === null) {
      const lookAhead = Math.max(26, Math.abs(p.vx) * 0.26);
      const ahead = (object) =>
        object.x >= p.x - 3 && object.x < p.x + lookAhead;
      const threat =
        !p.fairy &&
        p.shield < 0.25 &&
        game.world.enemies.some(
          (enemy) =>
            !enemy.dead &&
            enemy.kind !== "bird" &&
            enemy.y > p.y - 20 &&
            ahead(enemy),
        );
      if (threat) hold = Infinity;
      else if (game.world.stones.some((stone) => !stone.hit && ahead(stone)))
        hold = 0.08;
    }
  }
  if (hold !== null) {
    game.press("jump");
    game.autoReleaseAt = game.t + hold;
  }
}
