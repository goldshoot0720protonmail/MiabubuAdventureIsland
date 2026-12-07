"use strict";

// World coordinates for Area 1, Round 1. The origin is the left edge of the forest.
// Terrain reference: Vorpal86's Area 1 Round 1 map, The Video Game Atlas.
// https://www.vgmaps.com/Atlas/NES/AdventureIsland-Area1-Round1.png
const IslandLevel = (() => {
  const end = 8318;
  const checkpoints = [70, 1936, 4112, 6288];
  const gaps = [
    [6564, 6640],
    [6916, 7024],
    [7300, 7440],
    [7684, 8080],
  ];
  const surface = (x) => 192 - Math.max(0, Math.min(256, (x - 4864) / 4));
  const solid = (x) =>
    x >= 0 && x < end + 32 && !gaps.some(([a, b]) => x >= a && x < b);
  const platforms = [
    { x: 6930, y: -84, w: 64 },
    { x: 7348, y: -76, w: 28, spring: true },
    { x: 7710, y: -52, w: 60 },
    { x: 7806, y: -22, w: 60 },
    { x: 7902, y: -60, w: 62, travel: 16 },
    { x: 7998, y: -102, w: 62 },
  ];
  const platformY = (p, t) => p.y + (p.travel || 0) * Math.sin(t * 1.8);
  const fruitKinds = ["apple", "banana", "grapes", "pineapple"];
  const eggSites = [
    [512, "axe"],
    [2368, "skate"],
    [3008, "flare", true],
    [5632, "fairy"],
    [7264, "milk", true],
    [8096, "bee", true],
  ];
  const rocks = [1376, 1600, 3696, 3984, 4384, 4448, 6832, 7072, 7104];
  const foes = {
    snail: [800, 1000, 1248, 1780, 2160, 2810, 3520, 6120],
    bird: [3136, 3280, 3460, 3860, 6150],
    cobra: [4260, 6770],
    frog: [7504, 8240],
    fire: [4560, 6464],
    boulder: [5040, 5296, 5552],
  };
  function create() {
    const items = [];
    const fruitXs = [
      140, 275, 405, 625, 690, 880, 1120, 1328, 1475, 1710, 1870, 2010, 2140,
      2290, 2460, 2610, 2770, 2940, 3100, 3290, 3410, 3570, 3760, 3920, 4050,
      4190, 4340, 4500, 4660, 4800, 4950, 5110, 5280, 5460, 5610, 5780, 5950,
      6100, 6250, 6390, 6520, 6690, 6850, 6980, 7150, 7290, 7480, 7620, 7760,
      7850, 7990, 8160,
    ];
    fruitXs.forEach((x, i) =>
      items.push({
        kind: fruitKinds[i % 4],
        x,
        y: surface(x) - (i % 5 === 2 ? 62 : 31),
        points: 50,
        food: 3,
      }),
    );
    items.push({ kind: "pot", x: 7400, y: surface(7400) - 133, points: 1000 });
    const eggs = eggSites.map(([x, prize, hidden]) => ({
      x,
      y: surface(x),
      prize,
      hidden: !!hidden,
      hits: 0,
    }));
    const enemies = Object.entries(foes).flatMap(([kind, positions]) =>
      positions.map((x) => ({
        kind,
        x,
        home: x,
        y: surface(x) - (kind === "bird" ? 35 : 0),
        age: 0,
        active: false,
        hp: kind === "frog" ? 2 : 1,
        wait: 1.8,
      })),
    );
    return {
      items,
      eggs,
      enemies,
      stones: rocks.map((x) => ({ x, y: surface(x), hit: false })),
      platforms,
    };
  }
  return {
    end,
    goal: 8216,
    checkpoints,
    gaps,
    surface,
    solid,
    platformY,
    create,
  };
})();
