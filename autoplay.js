"use strict";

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
  const step = 1 / 60;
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
        ? IslandLevel.platformY(platform, game.t + age + step)
        : IslandLevel.surface(left);
      if (oldY <= surface + 1.3 && y >= surface && x >= left && x <= right)
        return hold;
      if (
        y > surface + 2 ||
        (IslandLevel.solid(x) && y >= IslandLevel.surface(x))
      )
        break;
    }
  }
  return null;
}

function driveIslandPlayer(game) {
  const p = game.p;
  const gap =
    !game.bonus &&
    IslandLevel.gaps.find(([left, right]) => p.x >= left - 180 && p.x < right);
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
