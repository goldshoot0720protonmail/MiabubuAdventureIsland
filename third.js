"use strict";

// Coastal Clash is a 4096-pixel shoreline. The mount egg is an addition for
// this playable opening stage, so every character can try riding on this route.
function createThirdCoast() {
  const end = 4096, goal = 4028;
  const checkpoints = [54, 1032, 2088, 3080];
  const surface = () => 192;
  const solid = (x) => x >= 0 && x < end + 32;
  function create() {
    const fruits = ["apple", "banana", "grapes", "pineapple"];
    const items = [
      114, 176, 320, 412, 570, 698, 822, 1016, 1188, 1420, 1540, 1688,
      1870, 2030, 2194, 2380, 2504, 2670, 2810, 2970, 3160, 3350, 3500, 3730, 3890,
    ].map((x, i) => ({ x, y: i % 5 === 3 ? 142 : 164, kind: fruits[i % 4], points: 50, food: 3 }));
    const eggs = [
      [292, "axe"], [951, "surf-key", true], [1392, "magma"], [1984, "skate"],
    ].map(([x, prize, hidden]) => ({ x, y: surface(x), prize, hidden: !!hidden, hits: 0 }));
    const enemies = [
      ["snail", 550], ["snail", 744], ["bird", 1280], ["snail", 1810],
      ["cobra", 2380], ["cobra", 2608], ["fire", 2848], ["spider", 3168], ["frog", 3552],
    ].map(([kind, x]) => ({ kind, x, home: x, y: surface(x), hp: 1, wait: 1.8, age: 0 }));
    const stones = [986, 2160, 3808].map((x) => ({x, y: surface(x), hit: false}));
    return { items, eggs, enemies, stones, platforms: [], boss: null };
  }
  return { edition: 3, index: 0, area: 1, round: 1, code: "1-1", name: "海岸交鋒",
    theme: "coast", end, goal, checkpoints, surface, solid, gaps: [], platformY: IslandLevel.platformY,
    surfReturn: 1050, create };
}
