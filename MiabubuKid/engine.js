"use strict";

// Logical pixels, seconds, and a fixed physics step independent of display refresh.
const Kid = (() => {
  const step = 1 / 120;
  const tau = Math.PI * 2;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const toward = (x, y, d) => x + clamp(y - x, -d, d);
  const runners = [
    ["喵布布", "#ff9347"], ["小鯨", "#5eafff"], ["企鵝妹", "#ff769d"],
    ["阿哲", "#e6b373"], ["小宇", "#9686ff"], ["小白", "#2edabd"],
  ];
  const courses = [
    ["晴風港灣", "coast",   "start dip orbit grove spring steps glide dip orbit bridge swing"],
    ["翡翠瀑谷", "jungle",  "start grove spring ridge bridge orbit steps glide rail dip cliffs end"],
    ["星砂洞窟", "crystal", "start steps rail dip cliffs spring ridge fleet orbit grove bridge glide end"],
    ["雲帆山脊", "cliffs",  "start ridge glide cliffs orbit bridge fleet spring steps rail cliffs grove end"],
    ["橘光海峽", "sunset",  "start fleet rail bridge orbit cliffs grove ridge steps spring dip fleet glide end"],
    ["月影密林", "night",   "start dip cliffs fleet rail orbit glide ridge bridge grove fleet steps spring boss"],
  ].map(([name, scene, route], id) => ({ id, name, scene, route: route.split(" ") }));
  const span = 940;
  const base = 192;
  const shape = {
    start: [[260,0],[520,29],[830,0]],
    dip: [[100,0],[410,62],[610,62],[810,-8]],
    orbit: [[110,0],[260,25],[710,25]],
    grove: [[110,0],[290,-22],[500,28],[730,-28]],
    spring: [[200,0],[540,56],[800,0]],
    steps: [[100,0],[320,55],[560,55],[840,0]],
    glide: [[240,0],[390,-28],[600,22],[720,22]],
    ridge: [[210,36],[420,-42],[560,-42],[750,40]],
    bridge: [[160,0],[350,36],[630,36],[800,0]],
    rail: [[200,50],[460,5],[680,5],[800,22]],
    cliffs: [[220,-26],[450,24],[570,24],[760,-12]],
    fleet: [[160,18],[410,-14],[660,20]],
  };

  class Course {
    constructor(id) {
      Object.assign(this, courses[id]);
      this.blocks = this.route.map((key) => [[0,0], ...(shape[key] || []), [span,0]]);
      this.length = span * this.blocks.length;
      this.finish = this.length - 115;
      this.platforms = [];
      this.pits = [];
      this.gadgets = [];
      this.foes = [];
      this.pickups = [];
      this.flags = [];
      this.loops = [];
      this.boss = null;
      this.route.forEach((part, i) => this.build(part, i * span));
    }
    floor(x) {
      const i = clamp(Math.floor(x / span), 0, this.blocks.length - 1);
      const points = this.blocks[i], u = x - span * i;
      if (u <= 0 || u >= span) return base;
      for (let k = 1; k < points.length; k++) {
        const [b, h] = points[k];
        if (u > b) continue;
        const [a, l] = points[k-1];
        return base + l + (h-l) * (1 - Math.cos(Math.PI*(u-a)/(b-a))) / 2;
      }
      return base;
    }
    solid(x) { return !this.pits.some(([a,b]) => x >= a && x < b); }
    build(key, offset) {
      const floor = x => this.floor(x + offset);
      const place = (list, x, y, extras) => list.push({ x: x + offset, y, ...extras });
      const star = (x, y) => place(this.pickups, x, y, { kind: "star" });
      const bell = (x, y) => place(this.pickups, x, y, { kind: "bell" });
      const line = (x, n, h = 26) => {
        for (let i=0; i<n; i++, x+=28) star(x, floor(x)-h);
      };
      const arc = (x, y, n, height, gap = 28) => {
        for (let i=0; i<n; i++) star(x + gap*i, y - Math.sin(i*Math.PI/(n-1))*height);
      };
      const pad = (kind, x) => place(this.gadgets,x,floor(x),{ kind, lit: 0 });
      const shelf = (x, y, w) => place(this.platforms, x, y, { w });
      const pit = (x, w) => this.pits.push([x+offset,x+offset+w]);
      const foe = (x, h = 0) => place(this.foes, x, floor(x) - 13 - h, { flying: h > 0, home: x + offset });
      const index = offset / span;
      if (index && index % 3 === 0)
        place(this.flags, 18, floor(18), { active: false });
      switch (key) {
        case "start":
          line(155, 6); pad("boost", 335); line(413, 8);
          shelf(642, 130, 122); arc(571, 174, 9, 83); line(825, 3); break;
        case "dip":
          line(90, 7); pad("boost", 368); line(438, 7);
          arc(646, 198, 9, 92); shelf(770, 135, 86); break;
        case "orbit": {
          pad("boost", 168); line(32, 4);
          const x = 482, y = floor(x) - 84;
          place(this.loops,x,y,{ radius:84 });
          for (let i=1; i<16; i++) {
            const a = tau*i/16;
            star(x + 70*Math.sin(a), y + 70*Math.cos(a));
          }
          line(782,5); break;
        }
        case "grove":
          line(80,4); foe(274); arc(183,145,8,46);
          shelf(405, 137, 140); bell(480,106);
          pad("spring", 559); arc(570, 145, 9, 88);
          shelf(752,109,110); foe(868); break;
        case "spring":
          line(66,4); pad("spring", 222);
          arc(255, 119, 9, 79); shelf(414,91,152); bell(514,62);
          line(314,6); shelf(641,131,105); arc(649,108,5,14);
          foe(708); pad("boost", 835); break;
        case "steps":
          line(54,3); shelf(196,146,113); shelf(370,103,126);
          shelf(559,68,108); arc(187,121,5,21); arc(373,78,5,28);
          line(262,7); foe(493); foe(670,67); pad("boost",758); line(812,4); break;
        case "glide":
          pad("boost",115); line(170,5); pit(390,155);
          arc(307, 144, 11, 76); bell(451, 62);
          line(630,6); foe(815); break;
        case "bridge":
          arc(102,155,8,55); foe(213);
          pit(340,258); shelf(378,180,88); shelf(483,182,90);
          arc(343,158,10,34); line(682,6); pad("boost",870); break;
        case "ridge":
          line(80,5); pad("boost", 230); foe(452,58);
          line(365,7); shelf(642,112,165);
          arc(647,91,6,30); foe(856); break;
        case "rail":
          pad("spring",171); arc(192,138,8,70);
          shelf(365,100,132); shelf(589,69,147);
          line(306,6); pit(499,112); arc(494,69,9,29);
          foe(720); line(795,4); break;
        case "cliffs":
          line(64,4); pit(235,124);
          arc(175,143,9,78); pad("spring",480); pit(593,130);
          arc(507,134,10,87); shelf(689,102,111); foe(867); break;
        case "fleet":
          line(75,4); foe(234); foe(403,68); foe(586); foe(732,48);
          arc(190,158,8,58); arc(500,157,10,65); pad("boost",827); break;
        case "swing":
        case "boss":
          place(this.flags,100,base,{ active:false });
          line(190,4);
          if(key==="swing") {
            shelf(280,129,74);
            shelf(564,129,74);
          }
          this.boss = { x:offset+545, y:95, left:offset+295,
            swing:key === 'swing', weight:null, hp:key === 'swing' ? 3 : 4, active:false, time:0, flash:0, phase:0 };
          break;
        case "end":
          line(65,6); pad("boost",255); arc(334,164,11,74);
          line(659,5); break;
      }
    }
  }
  const input = () => ({ left:false, right:false, jump:false, dash:false, down:false });
  class Run {
    constructor(stage = 0, runner = 0, emit = () => {}) {
      this.map = new Course(stage);
      this.runner = runner;
      this.emit = emit;
      this.keys = input();
      this.state = "run";
      this.time = 0;
      this.stars = this.bells = this.points = 0;
      this.hp = 3;
      this.shield=false;
      this.charge=0;
      this.checkpoint = 80;
      this.spawn();
    }
    spawn() {
      const x = this.checkpoint;
      this.p = { x, y:this.map.floor(x), vx:0, vy:0, face:1, ground:true, coyote:.09,
        jump:0, dash:0, cooldown:0, hurt:0, immune:0, distance:0, loop:null,
        roll:false, airborne:0, angle:0, dashQueued:0 };
      this.cam = Math.max(0,x-103);
      this.cy = -28;
    }
    press(key) {
      if (this.state !== "run" || this.keys[key]) return;
      this.keys[key] = true;
      if (key === "jump") this.p.jump = .14;
      if (key === "dash") this.p.dashQueued = .14;
    }
    release(key) {
      if (key === "jump" && this.keys.jump && this.p.vy < -150 && !this.p.spring)
        this.p.vy = -150;
      this.keys[key] = false;
    }
    pause() {
      if (this.state === "run") {
        this.state = "paused";
        this.keys = input();
        this.p.dashQueued = this.p.jump = 0;
      } else if (this.state === "paused") this.state = "run";
    }
    hit(fell = false) {
      const p = this.p;
      if (!fell && (p.immune || p.dash)) return;
      if (!fell && this.shield) {
        this.shield=false;
        p.immune=1.25;
        this.emit("shieldBreak",p.x,p.y-18);
        return;
      }
      this.hp--;
      this.stars = Math.max(0, this.stars - 5);
      this.emit("hurt",p.x,p.y-14);
      if (!this.hp) {
        this.state = "lost";
        this.emit("lost");
        return;
      }
      if (fell) {
        this.spawn();
        this.p.immune = 1.8;
      } else {
        p.immune = 1.6;
        p.hurt = .22;
        p.vy = -210;
        p.vx = -105 * p.face;
        p.roll = p.ground = p.spring = false;
        p.coyote = 0;
      }
    }
    move(dt) {
      const { p, map, keys } = this;
      for (const k of ["dash","dashQueued","cooldown","jump","immune","hurt"])
        p[k] = Math.max(0,p[k]-dt);
      if (p.loop) {
        const { x, y, radius } = p.loop;
        p.angle += dt * p.vx / radius;
        p.x = x + radius * Math.sin(p.angle);
        p.y = y + radius * Math.cos(p.angle);
        p.distance += p.vx*dt;
        if (p.angle >= tau) {
          p.x = x + (p.angle - tau)*radius;
          p.y = y + radius;
          p.angle = 0;
          p.loop = null;
          p.roll = false;
        }
        return;
      }
      const dir = Number(keys.right) - Number(keys.left);
      const slope = (map.floor(p.x+2) - map.floor(p.x-2)) / 4;
      if (!p.hurt) {
        if (dir && !p.dash) p.face = dir;
        if (p.dashQueued && !p.cooldown) {
          p.vx = p.face*425;
          p.vy = 0;
          p.dash = .29;
          p.cooldown = 1.05;
          p.dashQueued = 0;
          p.spring = false;
          this.emit("dash",p.x,p.y-14);
        }
        p.roll = !!p.dash || (keys.down && p.ground && Math.abs(p.vx) > 50);
        if (!p.dash) {
          const speed = p.roll ? 310 : 230;
          const drag = p.roll ? 46 : p.ground ? 340 : 58;
          if (!dir) p.vx = toward(p.vx,0,drag*dt);
          else {
            const brake = dir*p.vx < 0;
            const rate = brake ? 1160 : dir*p.vx > speed ? (p.roll ? 65 : 150) : p.ground ? 550 : 360;
            p.vx = toward(p.vx,dir*speed,rate*dt);
          }
          if (p.ground && Math.abs(p.vx) > 18) p.vx += slope*(p.roll ? 790 : 505)*dt;
          p.vx = clamp(p.vx,-442,442);
        }
        if (p.jump && p.coyote) {
          p.vy = -352 + Math.min(0,slope*p.vx*.35);
          p.jump = p.coyote = p.dash = 0;
          p.ground = p.spring = false;
          this.emit("jump", p.x,p.y);
        }
      }
      const oldX = p.x, oldY = p.y;
      const boss = map.boss;
      const locked = boss && boss.hp && boss.active;
      p.x = clamp(p.x+p.vx*dt, locked ? boss.left : 12, locked ? boss.left+328 : map.length);
      if (p.x === oldX) p.vx = 0;
      if (p.x > oldX && p.ground) {
        const loop = map.loops.find(l => oldX < l.x && p.x >= l.x);
        if (loop && p.vx > 165) {
          p.loop = loop;
          p.vx = Math.max(315,p.vx);
          p.roll = true;
          p.vy = 0;
          this.emit("loop",p.x,p.y);
          return;
        }
      }
      p.vy = Math.min(550,p.vy+(p.dash && !p.ground ? 140 : 760)*dt);
      p.y += p.vy*dt;
      let surface = map.solid(p.x) ? map.floor(p.x) : Infinity;
      for (const plat of map.platforms)
        if (p.x >= plat.x-4 && p.x <= plat.x+plat.w+4 && oldY <= plat.y+.2)
          surface = Math.min(surface,plat.y);
      const snap = p.ground ? 4 : 0;
      if (p.vy >= 0 && oldY <= surface + 3 && p.y >= surface - snap) {
        p.y = surface;
        p.vy = 0;
        p.ground = true;
        p.spring = false;
        p.coyote = .095;
      } else {
        p.ground = false;
        p.coyote = Math.max(0,p.coyote-dt);
      }
      p.distance += Math.abs(p.x-oldX);
      p.airborne = p.ground ? 0 : p.airborne+dt;
      for (const pad of map.gadgets) {
        if (!p.ground || this.time < pad.lit || Math.abs(pad.x-p.x)>15 || Math.abs(pad.y-p.y)>10) continue;
        pad.lit = this.time+.5;
        p.hurt = 0;
        if (pad.kind === "boost") {
          p.face = 1;
          p.vx = 434;
          p.dash = .37;
          p.cooldown = 0;
        } else {
          p.vy = -489;
          p.ground = false;
          p.spring = true;
          p.dash = p.coyote = 0;
        }
        this.emit(pad.kind,pad.x,pad.y);
      }
    }
    collect() {
      const p = this.p;
      for (const item of this.map.pickups) {
        if (item.taken || Math.abs(p.x-item.x)>30) continue;
        const d = Math.hypot(p.x-item.x,p.y-15-item.y);
        if (d > (item.kind === "bell" ? 25 : 22)) continue;
        if (item.kind === "bell") {
          this.bells++;
          this.hp = Math.min(3,this.hp+1);
          this.points += 1000;
        } else {
          this.stars++;
          if (++this.charge >= 25) {
            this.charge=0;
            this.shield=true;
            this.emit("shield",p.x,p.y-18);
          }
          this.points += 100;
        }
        item.taken = true;
        this.emit(item.kind,item.x,item.y);
      }
      for (const flag of this.map.flags) {
        if (flag.active || p.x < flag.x) continue;
        flag.active = true;
        this.checkpoint = flag.x + 6;
        this.emit("flag",flag.x,flag.y);
      }
    }
    contact(e, boss = false) {
      const p = this.p;
      if (Math.abs(p.x-e.x) > (boss ? 36 : 21) || Math.abs(p.y-15-e.y) > (boss ? 32 : 21)) return;
      const stomp = !p.ground && p.vy >= 0 && p.y-10 < e.y;
      if (!(p.roll || p.dash || stomp || (boss && e.swing && p.vy < -12))) return this.hit();
      if (stomp || boss) {
        p.vy = boss ? -281 : -225;
        p.ground = p.spring = false;
        p.coyote = 0;
      }
      if (boss) {
        e.hp--;
        e.flash = 1.15;
        p.vx = p.x < e.x ? -164 : 164;
        p.dash = p.cooldown = 0;
        p.immune = 1.15;
        if (!e.hp) this.points += 5000;
      } else e.dead = true;
      this.points += 250;
      this.emit(boss && !e.hp ? "boom" : "pop", e.x,e.y);
    }
    encounters(dt) {
      const { p, map } = this;
      for (const e of map.foes) {
        if (e.dead || Math.abs(e.home-p.x)>580) continue;
        const phase = this.time*2.5 + e.home;
        e.x = e.home + Math.sin(phase)*(e.flying ? 48 : 24);
        e.y = map.floor(e.x) - (e.flying ? 80 + Math.cos(phase)*19 : 13);
        if (!p.loop) this.contact(e);
        if (this.state !== "run") return;
      }
      const b = map.boss;
      if (!b || !b.hp || p.x < b.left) return;
      if (!b.active) {
        b.active = true;
        this.emit("boss",b.x,b.y);
      }
      b.time += dt;
      b.flash = Math.max(0,b.flash-dt);
      b.phase = b.time % 4;
      const swoop = clamp((b.phase-1.35)/1.25,0,1);
      const side = Math.floor(b.time/4)%2 ? -1 : 1;
      if (b.swing) {
        b.x = b.left+164+87*Math.cos(b.time*1.08);
        b.y = 86+Math.sin(b.time*2.16)*7;
        const angle=1.02*Math.sin(b.time*2.8);
        b.weight={x:b.x+78*Math.sin(angle),y:b.y+78*Math.cos(angle)};
        if (!b.flash && Math.hypot(p.x-b.weight.x,p.y-15-b.weight.y)<30) this.hit();
        if (this.state !== "run") return;
      } else {
        b.x = b.left+164+side*103*Math.cos(Math.PI*swoop);
        b.y = 104 + 52*Math.sin(Math.PI*swoop) + Math.sin(b.time*4)*6;
      }
      if (!b.flash) this.contact(b,true);
    }
    advance(dt = step) {
      if (this.state !== "run") return;
      this.time += dt;
      this.move(dt);
      const { p, map } = this;
      if (p.y > 355) return this.hit(true);
      this.collect();
      this.encounters(dt);
      if (this.state !== "run") return;
      const arena = map.boss?.active && map.boss.hp;
      const cx = arena ? map.boss.left-16 : p.loop ? p.loop.x-180 : p.x-113-clamp(p.vx*.16,-145,31);
      const cy = arena ? -29 : p.loop ? -12 : clamp(p.y-221,-89,36);
      this.cam += (clamp(cx,0,map.length-360)-this.cam)*Math.min(1,dt*9);
      this.cy += (cy-this.cy)*Math.min(1,dt*5);
      if (p.x >= map.finish && !map.boss?.hp) {
        this.points += 500*this.hp + 10*Math.max(0,120-Math.floor(this.time));
        this.state = "clear";
        this.emit("clear");
      }
    }
  }
  return { Run, Course, courses, runners, step, clamp, tau };
})();
if (typeof module !== "undefined") module.exports = Kid;
