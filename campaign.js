"use strict";

// The menu, HUD and simulation use the same stage descriptions without
// constructing terrain or spawning actors for unselected rounds.
function describeStages(edition, perArea, titles) {
  return titles.map(([name, theme], index) => {
    const area = Math.floor(index / perArea) + 1;
    const round = (index % perArea) + 1;
    return { edition, index, area, round, code: area + "-" + round, name, theme };
  });
}

// Each row specifies the terrain family, backdrop, title, and four encounter sequences.
// The four sequences correspond to the four signposted sections of a round.
const IslandRounds = [
  ["grove", "forest", "熱帶森林", ""],
  ["reef", "coast", "白浪雲橋", "soff ofso ffob offo"],
  ["glacier", "ice", "水晶冰窟", "srbr biib irkr bibk"],
  ["keep", "night", "月影林寨", "sswf cfwr wbsf krfc"],
  ["archipelago", "coast", "潮汐群島", "sofo ofof osff ffob"],
  ["ruins", "temple", "苔石神殿", "skbk kbwr kbkc crrk"],
  ["pillars", "temple", "地底石柱", "krbk bbkr wkbb kkcr"],
  ["keep", "jungle", "翡翠堡壘", "cwss wfcr sbfw crrf"],
  ["cavern", "crystal", "深藍洞橋", "bbsk krwb bbkk rkbc"],
  ["ridge", "sunset", "落日滾石嶺", "ssrc rrwc frrr cwrf"],
  ["reef", "coast", "飛魚灣", "oofs fboo foof ofbf"],
  ["keep", "night", "獸角密林", "wscc wfrw cfbr fwcr"],
  ["grove", "forest", "迴聲古樹", "ccws frsw rwfc kcfr"],
  ["cliff", "cliffs", "雪峰棧道", "psbr rpsw wrpr bfpr"],
  ["frost", "ice", "冰柱迷宮", "pibi ipbb iiip bppi"],
  ["keep", "night", "古木祭壇", "wccw bfrc rwfw cffr"],
  ["archipelago", "sunset", "赤霞海峽", "ffof obof ffoo fobf"],
  ["pillars", "jungle", "沉沒石廊", "wkrb bkwc krbw ccwk"],
  ["cavern", "crystal", "紫晶深淵", "bkbr wrbk kbbr rrkb"],
  ["keep", "volcano", "琥珀火砦", "ccfw wfrc bcrf fwrf"],
  ["reef", "coast", "逆流珊瑚礁", "obfo ffob foff oofo"],
  ["glacier", "ice", "霜焰洞窟", "ibpr bpki iibk pkbr"],
  ["cliff", "cliffs", "雲上峭壁", "prrw cwpr prrb rpfw"],
  ["keep", "volcano", "赤潮關隘", "rwcw brcw frrw rfcf"],
  ["frost", "crystal", "靛冰裂谷", "ibip pbbp pibk ibpi"],
  ["archipelago", "sunset", "暴潮列島", "fofo fobf ffoo bfff"],
  ["pillars", "temple", "灰燼回廊", "kkwc bwkk cwrb kbwr"],
  ["keep", "night", "銀牙要塞", "wfrc rcwf frwc wrcf"],
  ["cliff", "cliffs", "天際之巔", "prrb rwpr crwr brrp"],
  ["reef", "coast", "終潮飛渡", "ffbo foff obff ffof"],
  ["cavern", "volcano", "熔岩深境", "brkk wrbk krbr bbkr"],
  ["keep", "volcano", "龍冠王城", "wcfr rfcw frcw cfwr"],
];

const IslandStages = describeStages(
  1, 4, IslandRounds.map(([, theme, name]) => [name, theme]),
);

const guardianNames = [
  "碧角蜥王",
  "赤鰭海龍",
  "霜角巨獸",
  "古木守衛",
  "金砂獅王",
  "赤甲蟹皇",
  "銀牙狼王",
  "龍冠魔王",
];
const encounterKinds = {
  s: "snail",
  o: "octopus",
  f: "fish",
  b: "bat",
  i: "icicle",
  p: "penguin",
  k: "skull",
  w: "coyote",
  c: "cobra",
  r: "boulder",
};

function createIslandRound(index) {
  const [family, , , encounters] = IslandRounds[index];
  const info = IslandStages[index];
  const { area, round } = info;
  if (index === 0) return { ...IslandLevel, ...info, bonusX: 4688 };
  const route = IslandRoutes[family],
    end = route.length,
    goal = end - 65;
  const gaps = route.gaps;
  const heights = [192];
  // Round off steep tile steps so a running character can follow the hillside.
  for (const offset of route.elevations.slice(1)) {
    const previous = heights.at(-1);
    heights.push(previous + clamp(192 + offset * 0.52 - previous, -29, 29));
  }
  function surface(x) {
    const section = clamp(x / 128, 0, heights.length - 1);
    const i = Math.floor(section);
    return (
      heights[i] + ((heights[i + 1] ?? heights[i]) - heights[i]) * (section - i)
    );
  }
  const gapAt = (x) => gaps.find(([l, r]) => x >= l && x < r);
  const solid = (x) => x >= 0 && x < end + 32 && !gapAt(x);
  function safeGround(x, margin) {
    for (const [left, right] of gaps) {
      if (x >= left - margin && x < right + margin) x = right + margin;
    }
    return Math.min(x, goal - 48);
  }
  const checkpoints = [
    54,
    ...[0.24, 0.49, 0.74].map((f) => safeGround(end * f, 26)),
  ];
  const sea = family === "reef" || family === "archipelago";
  const platforms = [];
  for (const [left, right] of gaps) {
    const count = Math.max(0, Math.ceil((right - left - 45) / 96));
    for (let j = 1; j <= count; j++) {
      const center = left + ((right - left) * j) / (count + 1);
      const travel = (j + area) % 4 === 0 ? 5 + area * 0.5 : 0;
      platforms.push({
        x: center - 29,
        w: 58,
        y: surface(center) - 5 - Math.sin(j * 0.8) * 5,
        travel,
        cloud: sea,
      });
    }
  }
  function create() {
    const items = [],
      eggs = [],
      enemies = [],
      stones = [];
    const fruits = ["apple", "banana", "grapes", "pineapple"];
    for (
      let x = 140, n = 0;
      x < goal - 120;
      x += 114 + ((n + index) % 4) * 15, n++
    ) {
      const support =
        gapAt(x) && platforms.find((p) => Math.abs(p.x + p.w / 2 - x) < 50);
      items.push({
        x: support ? support.x + support.w / 2 : x,
        y: (support ? support.y : surface(x)) - (n % 4 === 2 ? 54 : 27),
        kind: fruits[(n + index) % 4],
        food: 3,
        points: 50,
      });
    }
    for (const [fraction, prize] of [
      [0.02, "axe"],
      [0.27, sea ? "milk" : "flare"],
      [0.52, round === 2 ? "skate" : "fairy"],
      [0.79, "milk"],
    ]) {
      const x = fraction === 0.02 ? 84 : safeGround(end * fraction, 22);
      eggs.push({ x, y: surface(x), prize, hits: 0 });
    }
    const sections = encounters.split(" ");
    sections.forEach((sequence, section) => {
      const start = (section * end) / 4;
      [...sequence].forEach((symbol, j) => {
        let x = Math.round(
          start +
            (end / 4) * (0.18 + j * 0.2) +
            ((area * 13 + round * 7 + j * 5) % 49),
        );
        const kind =
          !sea && symbol === "f"
            ? "fire"
            : family === "keep" && symbol === "s"
              ? "spider"
              : encounterKinds[symbol];
        const airborne = [
          "fish",
          "bat",
          "icicle",
          "octopus",
          "spider",
        ].includes(kind);
        if (!airborne) x = safeGround(x, 150);
        if (x > goal - 365 || enemies.some((e) => Math.abs(e.x - x) < 115))
          return;
        const y = surface(x);
        enemies.push({
          kind,
          x,
          home: x,
          y,
          age: 0,
          active: false,
          hp: 1,
          wait: 1.8,
        });
        if (
          (j + section + index) % 5 === 0 &&
          solid(x + 170) &&
          safeGround(x + 170, 95) === x + 170
        )
          stones.push({ x: x + 170, y: surface(x + 170), hit: false });
      });
    });
    const boss =
      round === 4
        ? {
            area,
            name: guardianNames[area - 1],
            x: goal - 88,
            home: goal - 88,
            y: surface(goal - 88),
            hp: 5 + area,
            maxHp: 5 + area,
            age: 0,
            wait: 2.5,
            volley: 0,
            active: false,
            flash: 0,
          }
        : null;
    return { items, eggs, enemies, stones, platforms, boss };
  }
  const secretFractions = {
    "1-3": 0.22,
    "2-3": 0.46,
    "3-2": 0.38,
    "3-4": 0.61,
    "4-1": 0.55,
    "5-2": 0.42,
    "6-2": 0.58,
    "7-3": 0.49,
    "7-4": 0.6,
    "8-2": 0.52,
  };
  const secret = secretFractions[info.code];
  const bonusX = secret ? safeGround(end * secret, 26) : undefined;
  return {
    ...info,
    end,
    goal,
    checkpoints,
    gaps,
    surface,
    solid,
    platformY: IslandLevel.platformY,
    create,
    bonusX,
    safeGround,
  };
}
