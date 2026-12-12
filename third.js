"use strict";

const ThirdBiomes = {
  coast: ["海岸交鋒", "coast", "sand"], pit: ["無底深坑", "crystal"],
  oak: ["橡木森林", "forest"], abyss: ["蔚藍深海", "coast", "water"],
  dunes: ["荒沙之境", "sunset", "sand"], ice: ["寒冰洞穴", "ice"],
  mist: ["迷霧高地", "cliffs"], falls: ["飛瀑急流", "jungle"],
  woods: ["失落森林", "jungle"], plunge: ["絕壁峽谷", "cliffs"],
  crypt: ["金字塔密室", "temple"], wreck: ["沉船海域", "coast", "water"],
  fossil: ["化石巢穴", "temple"], bones: ["白骨棧橋", "night"],
  snow: ["暴雪峰頂", "ice"], lava: ["熔岩峽谷", "volcano"],
  shaft: ["暗潮洞窟", "crystal", "water"], thunder: ["雷鳴高原", "night"],
  eruption: ["雙峰噴發", "volcano"],
};
const ThirdBossNames = ["沙穴蟻獅", "妖藤花后", "熔火蠑螈", "鐵甲巨魚",
  "幽骨龍首", "冰鉗蟹皇", "月影巨蛾", "星際飛碟", "外星指揮官"];
const ThirdGear = {
  axe: "石斧", boomerang: "迴力鏢", magma: "炎龍", frost: "冰尾龍",
  wing: "翼龍", fin: "蛇頸龍", horn: "三角龍",
};
const mountProjectiles = {
  magma: "breath",
  frost: "ice-tail",
  wing: "pebble",
  fin: "bubble",
  horn: "shock",
};
const gearSlots = {
  weapon: ["axe", "boomerang"],
  mount: Object.keys(mountProjectiles),
};
// The six main routes per island follow the NES game's biome order. Terrain,
// encounters and mount placements are authored for this edition.
// Each terrain character is one 352-pixel stretch, read from left to right.
const ThirdRounds = [
  ["coast", "", "", "magma"], ["pit", ".h-=v.b-h.", "bkbsr", "boomerang"],
  ["oak", ".hvx-hv=xh.", "scwbs", "frost"], ["abyss", ".vhv^hv^v.", "ofbof", "fin"],
  ["coast", ".v~-h.x=vh.", "sfofc", "wing"], ["dunes", ".hvx-^vxh.", "rwcsw", "horn"],
  ["pit", ".v=b-h=.vh.", "kbkbr", "boomerang"], ["coast", ".v~h.=~-x.", "fosfc", "fin"],
  ["ice", ".h-=vxb-h.", "pikbp", "frost"], ["mist", ".^b=hv-b^.", "bbwsb", "wing"],
  ["falls", ".h~vb~=v-h.", "fobcw", "fin"], ["woods", ".hvhx-=v^.", "wcscb", "magma"],
  ["oak", ".v^hx-h=x.", "wcbsr", "horn"], ["ice", ".xb-vh-=vx.", "pibki", "frost"],
  ["plunge", ".v=b^-=bv.", "brwcb", "wing"], ["abyss", ".v^vhvh^v.", "ofobf", "fin"],
  ["dunes", ".xhvh-x^v.", "rwcwr", "horn"], ["pit", ".hbxv=-b^.", "bkrbc", "magma"],
  ["coast", ".h~v-hx=vh.", "sfosf", "wing"], ["oak", ".^vxb-hvh.", "swcbs", "horn"],
  ["dunes", ".x^hv-=vxx.", "wrcrw", "magma"], ["crypt", ".h=b^x-vh.", "kbrbk", "boomerang"],
  ["abyss", ".v^vhh^v^.", "foofb", "fin"], ["wreck", ".vh^vvh^h.", "ofbof", "fin"],
  ["pit", ".bxv=hb-xh.", "kbwbr", "boomerang"], ["plunge", ".^-=bv^b=v.", "brbbw", "wing"],
  ["coast", ".v~h=vh-~.", "osfwf", "fin"], ["oak", ".hxv-^hxv=.", "scwrb", "horn"],
  ["pit", ".=vbx-b^vh.", "bkrbk", "frost"], ["fossil", ".x=^hvxb-h.", "krwkb", "magma"],
  ["bones", ".=v=b^=xb.", "kbbrw", "wing"], ["ice", ".v-^bx=hx.", "ipbpi", "frost"],
  ["snow", ".^b-vx^=bh.", "pibwp", "wing"], ["oak", ".hxvh=x-^v.", "scwbr", "horn"],
  ["snow", ".b^hx-=^vb.", "pipbb", "frost"], ["ice", ".v=bx^b-vh.", "kippi", "wing"],
  ["abyss", ".hv^v^hvh.", "ofbof", "fin"], ["oak", ".^xv-bhxv^.", "cwrsb", "horn"],
  ["lava", ".x-v=^x-h.", "rfcfr", "magma"], ["woods", ".xvh^b-x=h.", "wcscb", "boomerang"],
  ["shaft", ".v^vh^v^h.", "bofbo", "fin"], ["thunder", ".^=bvx-^bh.", "bbwrb", "wing"],
  ["lava", ".x-^=v-xh.", "frcfr", "magma"], ["oak", ".v^xhb-v=x.", "wrscb", "horn"],
  ["shaft", ".^vhvh^vh.", "ofbfo", "fin"], ["coast", ".~v=h-x~v^.", "sfofo", "wing"],
  ["abyss", ".v^hvh^vh.", "fobof", "fin"], ["eruption", ".^x-v=bx-h^.", "frcrb", "magma"],
];

const ThirdStages = describeStages(
  3, 6, ThirdRounds.map(([biome]) => ThirdBiomes[biome]),
);

function createThirdRound(index) {
  if (index === 0) return createThirdCoast();
  const [biome, route, encounters, prize] = ThirdRounds[index];
  const info = ThirdStages[index];
  const { area, round } = info;
  const material = ThirdBiomes[biome][2];
  const span = 352, end = span * route.length, goal = end - 60;
  const gaps = [], platforms = [];
  const amplitudes = { h: -24, "^": -46, v: 24, "~": 12 };
  const heights = Array.from(route, shape => amplitudes[shape] || 0);
  const surface = (x) => {
    const sector = clamp(Math.floor(x / span), 0, route.length - 1);
    const amplitude = heights[sector];
    if (!amplitude) return 192;
    return 192 + amplitude * Math.sin(Math.PI * (Math.max(0, x) % span) / span) ** 2;
  };
  for (let i = 0; i < route.length; i++) {
    const shape = route[i];
    const width = { "-": 58, "=": 164, b: 116, "~": 70 }[shape];
    if (!width) continue;
    const left = span * i + 110;
    gaps.push([left, left + width]);
    if (width > 90) platforms.push({
      x: left + width / 2 - 33, y: 184, w: 66, travel: shape === "b" ? 5 : 0,
      cloud: biome === "mist" || biome === "thunder",
    });
  }
  const solid = x => x >= 0 && x < end + 32 && !gaps.some(([l,r]) => x >= l && x < r);
  function safeGround(x, margin = 24) {
    for (const [l,r] of gaps) if (x >= l-margin && x < r+margin) x = r+margin;
    return Math.min(x, goal-95);
  }
  const checkpoints = [54, ...[.25,.5,.75].map(n => safeGround(end*n,32))];
  function create() {
    const items=[], eggs=[], enemies=[], stones=[];
    for (let x=128,n=0;x<goal-64;x+=123+(n++%3)*13) {
      const fruitX = safeGround(x,8);
      items.push({x:fruitX,y:surface(fruitX)-(n%4===2?47:26),kind:["apple","banana","grapes","pineapple"][(n+area)%4],food:3,points:50});
    }
    for (const [x,kind] of [[100,"axe"],[268,prize],[end*.54,round%3===0?"boomerang":"milk"]]) {
      const ground=safeGround(x);
      eggs.push({x:ground,y:surface(ground),prize:kind,hits:0});
    }
    const fish = material === "water" || biome === "coast" || biome === "falls";
    for(let i=1;i<route.length-1;i++){
      const x=safeGround(span*i+225+(index%3)*19,48);
      const symbol = encounters[(i - 1) % encounters.length];
      const kind = symbol === "f" && !fish ? "fire" : encounterKinds[symbol];
      enemies.push({kind,x,home:x,y:surface(x),hp:1,age:0,wait:1.8});
      if(route[i]==="x") stones.push({x:x-54,y:surface(x-54),hit:false});
    }
    let boss=null;
    if(round===6){
      const home=goal-88, hp=5+area;
      boss={area,name:ThirdBossNames[area-1],sprite:"third-boss-"+area,x:home,home,y:surface(home),
        hp,maxHp:hp,age:0,wait:2,volley:0,active:false,flash:0};
    }
    return {items,eggs,enemies,stones,platforms,boss};
  }
  return {...info,material,underwater:material==="water",
    end,goal,checkpoints,gaps,surface,solid,safeGround,platformY:IslandLevel.platformY,create};
}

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
  return { ...ThirdStages[0], material: "sand", end, goal, checkpoints, surface, solid, gaps: [], platformY: IslandLevel.platformY,
    surfReturn: 1050, create };
}
