"use strict";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const approach = (n, target, amount) => n + clamp(target - n, -amount, amount);
const gravity = 700;
// Use the original playfield for simulation. Resizing only changes the view.
const playfieldWidth = 448;
const simulationStep = 1 / 60;
const campaigns = {
  1: { stages: IslandStages, create: createIslandRound },
  3: { stages: ThirdStages, create: createThirdRound },
};
const jumpVelocity = (vx) => -279 - Math.min(35, Math.abs(vx) * 0.18);
const keysAtRest = () => ({
  left: false,
  right: false,
  jump: false,
  attack: false,
});

class IslandGame {
  constructor(event) {
    this.event = event;
    this.mode = "lobby";
    this.width = playfieldWidth;
    this.keys = keysAtRest();
    this.autoPlay = false;
    this.autoAdvance = true;
    this.invincible = false;
  }
  resetControls() {
    this.keys = keysAtRest();
    this.autoReleaseAt = Infinity;
    this.autoPlan = null;
    this.autoCheckAt = 0;
    if (this.p) this.p.buffer = 0;
  }
  setAutoPlay(enabled) {
    this.autoPlay = enabled;
    this.resetControls();
    if (enabled && ["play", "paused"].includes(this.mode))
      this.usedAssistance = true;
  }
  setInvincible(enabled) {
    this.invincible = enabled;
    if (enabled && ["play", "paused"].includes(this.mode)) {
      this.usedAssistance = true;
      this.p.energy = 16;
      this.p.trip = 0;
    }
  }
  start(character, stage = 0, edition = 1, gear = {}) {
    this.campaign = campaigns[edition];
    this.level = this.campaign.create(stage);
    this.character = character;
    this.score = 0;
    this.lives = 3;
    this.checkpoint = 0;
    this.hasBee = false;
    this.elapsed = 0;
    this.fruit = 0;
    this.usedAssistance = this.autoPlay || this.invincible;
    this.spawn(edition === 3 ? gear.weapon : "", edition === 3 ? gear.mount : "");
  }
  get nextStage() {
    return this.campaign.stages[this.level.index + 1];
  }
  get finalRound() {
    return !this.nextStage;
  }
  get autoAdvancing() {
    return this.mode === "won" && this.autoPlay && this.autoAdvance && !this.finalRound;
  }
  nextRound() {
    if (this.mode !== "won" || this.finalRound) return;
    this.level = this.campaign.create(this.nextStage.index);
    this.checkpoint = 0;
    this.spawn(this.p.weapon, this.p.mount);
  }
  spawn(weapon = "", mount = "") {
    this.world = this.level.create();
    const x = this.level.checkpoints[this.checkpoint];
    this.p = {
      x,
      y: this.level.surface(x),
      vx: 0,
      vy: 0,
      face: 1,
      ground: true,
      energy: 16,
      weapon,
      mount,
      board: false,
      fairy: 0,
      shield: 1.25,
      coyote: 0.08,
      buffer: 0,
      cooldown: 0,
      walk: 0,
      trip: 0,
    };
    if (this.checkpoint > 0) {
      const eggX = this.level.safeGround?.(x + 64, 15) ?? x + 112;
      this.world.eggs.push({
        x: eggX,
        y: this.level.surface(eggX),
        prize: "axe",
        hits: 0,
      });
    }
    this.bonus = false;
    this.bonusWait = 0;
    this.bonusVisited = false;
    this.t = 0;
    this.camera = Math.max(0, x - this.width * 0.3);
    this.viewY = this.level.surface(x) - 168;
    this.shots = [];
    this.sparks = [];
    this.resetControls();
    this.mode = "play";
    this.event("play");
  }
  press(key) {
    if (this.mode !== "play") return;
    if (key === "jump" && !this.keys.jump) this.p.buffer = 0.13;
    this.keys[key] = true;
  }
  release(key) {
    if (key === "jump" && this.keys.jump && this.p && this.p.vy < -140)
      this.p.vy = -140;
    this.keys[key] = false;
  }
  pause() {
    if (this.mode === "play") {
      this.mode = "paused";
      if (!this.autoPlay) this.resetControls();
      this.event("paused");
    } else if (this.mode === "paused") {
      this.mode = "play";
      this.event("play");
    }
  }
  pop(text, x, y, color = "#fff3b3") {
    this.sparks.push({ text, x, y, color, life: 0.75 });
  }
  hurt(cause) {
    if (this.mode !== "play") return;
    const p = this.p;
    if (this.invincible) {
      if (cause === "fall") {
        const gap = this.level.gaps.find(
          ([left, right]) => p.x >= left && p.x < right,
        );
        if (gap) p.x = gap[1] + 16;
        this.land(this.level.surface(p.x));
        p.vx = 0;
        p.buffer = 0;
        p.coyote = 0.085;
      }
      return;
    }
    if (cause === "hit" && (p.shield > 0 || p.fairy > 0)) return;
    if (cause === "hit" && (p.board || p.mount)) {
      p.board = false;
      p.mount = "";
      p.shield = 1.6;
      this.event("crack");
      return;
    }
    this.lives--;
    this.mode = "dying";
    this.deathTimer = 1.1;
    p.vy = -170;
    p.vx = 0;
    this.resetControls();
    this.event("die");
  }
  advance(dt) {
    if (this.autoAdvancing) {
      this.clearWait -= dt;
      if (this.clearWait <= 0) this.nextRound();
      return;
    }
    if (this.mode === "dying") {
      this.deathTimer -= dt;
      this.p.vy += 550 * dt;
      this.p.y += this.p.vy * dt;
      if (this.deathTimer <= 0) {
        if (this.lives > 0) this.spawn();
        else {
          this.mode = "over";
          this.event("over");
        }
      }
      return;
    }
    if (this.mode !== "play") return;
    const p = this.p;
    if (this.autoPlay || this.invincible) this.usedAssistance = true;
    if (this.autoPlay) controlIslandPlayer(this);
    this.t += dt;
    this.elapsed += dt;
    p.energy = this.invincible
      ? 16
      : Math.max(0, p.energy - dt * (this.bonus ? 0 : 0.46));
    if (!p.energy) {
      this.hurt("hunger");
      return;
    }
    for (const key of ["fairy", "shield", "cooldown", "buffer", "trip"])
      p[key] = Math.max(0, p[key] - dt);
    this.movePlayer(dt);
    if (!this.bonus) {
      if (this.keys.attack) this.throwProjectile();
      this.updateWorld(dt);
    } else if (p.x >= 860 || p.y > 220) {
      this.leaveBonus();
      return;
    }
    if (this.mode !== "play") return;
    this.collect(dt);
    if (this.sparks.length) {
      for (const s of this.sparks) {
        s.life -= dt;
        s.y -= dt * 23;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);
    }
    this.followPlayer(dt);
    if (!this.bonus && p.y > this.viewY + 249) this.hurt("fall");
  }
  movePlayer(dt) {
    const p = this.p;
    const dir = Number(this.keys.right) - Number(this.keys.left);
    const swimming = this.level.underwater && !this.bonus;
    const speed = swimming && p.mount === "fin" ? 222 : this.keys.attack ? 193 : 132;
    const surfing = this.bonus && this.level.edition === 3;
    const target = p.board || surfing ? (dir < 0 ? 140 : 212) : dir * speed;
    p.vx = approach(
      p.vx,
      p.trip ? 45 * p.face : target,
      dt * (dir || p.board ? 720 : 960),
    );
    if (Math.abs(p.vx) > 1) p.face = Math.sign(p.vx);
    if (p.buffer > 0 && (p.coyote > 0 || swimming || p.mount === "wing")) {
      p.vy = swimming ? -138 : jumpVelocity(p.vx);
      p.ground = false;
      p.coyote = 0;
      p.buffer = 0;
      this.event("jump");
      if (!this.bonus)
        for (const egg of this.world.eggs) {
          if (egg.hidden && Math.abs(egg.x - p.x) < 25) {
            egg.hidden = false;
            egg.y -= 28;
            this.event("secret");
            this.pop("!", egg.x, egg.y - 18);
          }
        }
    }
    const oldY = p.y,
      oldX = p.x;
    p.x = clamp(
      p.x + p.vx * dt,
      this.bonus ? 6 : Math.max(6, this.camera - 22),
      this.bonus
        ? 886
        : this.world.boss?.hp
          ? this.level.goal - 25
          : this.level.end,
    );
    p.vy = Math.min(swimming ? 98 : 500, p.vy + (swimming ? 225 : gravity) * dt);
    p.y += p.vy * dt;
    if ((swimming || p.mount === "wing") && p.y < this.viewY + 27) {
      p.y = this.viewY + 27;
      p.vy = Math.max(0, p.vy);
    }
    const floor = this.bonus
      ? this.bonusFloor(p.x)
      : this.level.solid(p.x)
        ? this.level.surface(p.x)
        : Infinity;
    p.ground = false;
    const slope = this.level.edition === 3 ? 0.48 : 0.26;
    const tolerance = Math.max(1, Math.abs(p.x - oldX) * slope + 0.2);
    if (p.vy >= 0 && oldY <= floor + tolerance && p.y >= floor)
      this.land(floor);
    if (!this.bonus && p.vy >= 0) {
      for (const plat of this.world.platforms) {
        if (p.x < plat.x - 3 || p.x > plat.x + plat.w + 3) continue;
        const y = this.level.platformY(plat, this.t);
        if (oldY <= y + 1.3 && p.y >= y) {
          this.land(y);
          if (plat.spring) {
            p.vy = -452;
            p.ground = false;
            this.event("spring");
          }
        }
      }
    }
    p.coyote = p.ground ? 0.085 : Math.max(0, p.coyote - dt);
    p.walk += Math.abs(p.vx) * dt;
  }
  throwProjectile() {
    const p = this.p;
    if (p.cooldown || this.shots.length >= 3) return;
    const kind = mountProjectiles[p.mount] || p.weapon;
    if (!kind || (kind === "boomerang" && this.shots.some(s => s.kind === kind)))
      return;
    this.shots.push({
      x: p.x + p.face * 10,
      y: p.y - (p.mount ? 15 : 21),
      vx: p.face * (p.mount || p.weapon === "flare" ? 282 : 240),
      vy: p.mount ? 0 : -118,
      age: 0,
      kind,
    });
    p.cooldown = 0.245;
    this.event("throw");
  }
  resize(width) {
    if (this.width === width) return;
    this.width = width;
    if (this.mode === "lobby") return;
    // A paused frame must also fit the new viewport, with no physics tick.
    this.camera = 0;
    this.followPlayer(0);
  }
  followPlayer(dt) {
    const p = this.p;
    const cameraLimit = (this.bonus ? 900 : this.level.end + 16) - this.width;
    this.camera = clamp(
      Math.max(this.camera, p.x - this.width * 0.32),
      0,
      Math.max(0, cameraLimit),
    );
    const targetY = this.bonus ? 0 : this.level.surface(p.x) - 168;
    this.viewY += (targetY - this.viewY) * Math.min(1, dt * 10);
  }
  land(y) {
    this.p.y = y;
    this.p.ground = true;
    this.p.vy = 0;
  }
  hit(x, bottom, w, h) {
    const p = this.p;
    return (
      Math.abs(x - p.x) < w / 2 + 6 &&
      p.y > bottom - h + 2 &&
      p.y - 26 < bottom - 1
    );
  }
  openEgg(e) {
    e.open = true;
    this.event("crack");
    this.world.items.push({
      kind: e.prize,
      x: e.x + 8,
      y: e.y - 10,
      emerge: 0.1,
      points: 100,
    });
  }
  defeat(e) {
    e.dead = true;
    const points =
      { snail: 10, bird: 50, cobra: 100, frog: 200, boulder: 100 }[e.kind] ||
      50;
    this.score += points;
    this.pop(String(points), e.x, e.y - 15);
    this.event("hit");
  }
  updateGuardian(dt) {
    const b = this.world.boss;
    if (!b || b.hp <= 0) return;
    const p = this.p;
    if (!b.active) {
      if (p.x < b.home - 180) return;
      b.active = true;
      p.board = false;
      if (!p.weapon) {
        p.weapon = "axe";
        this.pop("AXE", p.x, p.y - 34);
      }
      this.event("guardian");
    }
    b.age += dt;
    b.flash = Math.max(0, b.flash - dt);
    b.x =
      b.home + Math.sin(b.age * (0.85 + b.area * 0.05)) * (12 + b.area * 1.2);
    b.y = this.level.surface(b.x);
    if (b.area % 2 === 0) b.y -= Math.max(0, Math.sin(b.age * 2)) * 13;
    if (b.sprite) {
      switch (b.sprite) {
        case "third-boss-1": b.y += Math.max(0, Math.sin(b.age * 1.8)) * 8; break;
        case "third-boss-2": b.y -= Math.sin(b.age * 2.3) * 4; break;
        case "third-boss-3": b.x -= Math.max(0, Math.sin(b.age * 2)) * 17; break;
        case "third-boss-4": b.y -= 8 + Math.sin(b.age * 1.5) * 8; break;
        case "third-boss-5": b.y -= 8 + Math.sin(b.age * 2.4) * 11; break;
        case "third-boss-6": b.x += Math.sin(b.age * 2.5) * 8; break;
        case "third-boss-7": b.y -= 10 + Math.sin(b.age * 2) * 12; break;
        case "third-boss-8": b.y -= 7 + Math.sin(b.age * 1.8) * 7; break;
        case "third-boss-9": b.x -= Math.max(0, Math.sin(b.age * 2)) * 15; break;
      }
    }
    if (this.hit(b.x, b.y, 26, 42)) this.hurt("hit");
    if ((b.wait -= dt) <= 0) {
      const dir = p.x < b.x ? -1 : 1;
      const high = b.volley % 3 === 1;
      const fire = (height, speed) =>
        this.shots.push({
          kind: "ember",
          x: b.x + dir * 16,
          y: b.y - height,
          vx: dir * speed,
          vy: 0,
          age: 0,
        });
      fire(high ? 44 : 10, 76 + b.area * 4);
      if (!b.sprite && b.area >= 5 && b.volley % 3 === 2) fire(55, 82 + b.area * 4);
      b.volley++;
      b.wait = 2.05 - b.area * 0.055;
    }
  }
  updateWorld(dt) {
    const p = this.p,
      world = this.world;
    for (let i = this.checkpoint + 1; i < this.level.checkpoints.length; i++)
      if (p.x >= this.level.checkpoints[i]) {
        this.checkpoint = i;
        this.event("checkpoint");
        this.pop("CHECK POINT", p.x, p.y - 40);
      }
    for (const e of world.eggs)
      if (!e.open && !e.hidden && this.hit(e.x, e.y, 16, 18)) this.openEgg(e);
    for (const stone of world.stones)
      if (!stone.hit && this.hit(stone.x, stone.y, 10, 10)) {
        stone.hit = true;
        if (p.mount === "horn" && this.keys.attack) stone.gone = true;
        else if (!this.invincible && p.fairy <= 0) {
          p.energy = Math.max(0.1, p.energy - 3);
          p.trip = 0.25;
          this.event("crack");
        }
      }
    this.updateGuardian(dt);
    if (this.mode !== "play") return;
    this.updateEnemies(dt);
    if (this.mode !== "play") return;
    if (this.shots.length) this.updateShots(dt);
    if (this.mode !== "play") return;
    this.checkExits(dt);
  }
  updateEnemies(dt) {
    const p = this.p;
    for (const e of this.world.enemies) {
      // Keep encounter timing identical on narrow phones and wide desktop displays.
      if (e.dead || e.x < p.x - 200 || e.x > p.x + 332) continue;
      e.age += dt;
      if (e.kind === "snail") e.x -= 20 * dt;
      if (e.kind === "bird") e.x -= 58 * dt;
      if (e.kind === "coyote") e.x -= 76 * dt;
      if (e.kind === "penguin" || e.kind === "skull") e.x -= 26 * dt;
      if (e.kind === "bat") e.x -= 41 * dt;
      if (e.kind === "boulder" && e.x - p.x < 150) e.active = true;
      if (e.kind === "boulder" && e.active) e.x -= 102 * dt;
      e.y = this.level.surface(e.x);
      if (e.kind === "bird") e.y -= 35 + Math.sin(e.age * 3) * 19;
      if (e.kind === "bat") e.y -= 46 + Math.sin(e.age * 3.6) * 17;
      if (e.kind === "spider") e.y -= 37 + Math.cos(e.age * 2.9) * 28;
      if (e.kind === "fish" || e.kind === "octopus")
        e.y +=
          17 -
          Math.max(0, Math.sin(e.age * (e.kind === "fish" ? 2.7 : 1.9))) * 56;
      if (e.kind === "icicle") {
        if (Math.abs(e.x - p.x) < 48) e.active = true;
        if (e.active) e.fall = (e.fall || 0) + dt;
        e.y += -79 + 260 * (e.fall || 0) ** 2;
        if (e.y > this.level.surface(e.x) + 10) {
          e.dead = true;
          continue;
        }
      }
      if (e.kind === "frog" && (e.hp === 1 || p.x > e.home - 90))
        e.y -= Math.max(0, Math.sin(e.age * 3.6)) * 34;
      if (
        !this.level.solid(e.x) &&
        !["bird", "bat", "fish", "octopus", "icicle", "spider"].includes(e.kind)
      ) {
        e.dead = true;
        continue;
      }
      if (
        e.kind === "cobra" &&
        Math.abs(p.x - e.x) < 130 &&
        (e.wait -= dt) <= 0
      ) {
        this.shots.push({
          kind: "venom",
          x: e.x,
          y: e.y - 12,
          vx: p.x < e.x ? -84 : 84,
          vy: 0,
          age: 0,
        });
        e.wait = 2.1;
      }
      if (
        this.hit(
          e.x,
          e.y,
          e.kind === "boulder" ? 20 : 13,
          e.kind === "fire" ? 21 : 16,
        )
      ) {
        if ((p.fairy > 0 || (p.mount === "horn" && this.keys.attack)) && e.kind !== "fire") this.defeat(e);
        else this.hurt("hit");
        if (this.mode !== "play") return;
      }
    }
  }
  updateShots(dt) {
    const p = this.p;
    for (const s of this.shots) {
      if (s.dead) continue;
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === "venom" || s.kind === "ember") {
        if (this.hit(s.x, s.y, 5, 4)) {
          s.dead = true;
          this.hurt("hit");
          if (this.mode !== "play") return;
        }
        continue;
      }
      if (s.kind === "boomerang") {
        if (s.age < 0.3) s.vy = -14;
        else {
          s.vx = approach(s.vx, Math.sign(p.x - s.x) * 335, dt * 1300);
          s.vy = clamp((p.y - 16 - s.y) * 5, -145, 145);
          if (s.age > 0.43 && Math.abs(s.x - p.x) < 10) s.dead = true;
        }
      } else if (s.kind === "bubble") s.vy = -5;
      else if (s.kind === "shock") s.dead = s.age > 0.52;
      else if (s.kind !== "breath" && s.kind !== "ice-tail")
        s.vy += dt * (s.kind === "flare" || s.kind === "pebble" ? 210 : 335);
      if (!s.dead) s.dead = this.shotHitsTarget(s);
    }
    this.shots = this.shots.filter(
      (s) => !s.dead && s.age < 2 && Math.abs(s.x - p.x) < playfieldWidth,
    );
  }
  shotHitsTarget(s) {
    const { boss, enemies, eggs, stones } = this.world;
    if (
      boss?.active && boss.hp > 0 &&
      Math.abs(boss.x - s.x) < 19 && s.y < boss.y && s.y > boss.y - 55
    ) {
      this.hitGuardian(boss);
      return true;
    }
    for (const e of enemies) {
      if (e.dead || Math.abs(e.x - s.x) >= 13 || Math.abs(e.y - 9 - s.y) >= 13)
        continue;
      if (e.kind !== "fire" && (e.kind !== "boulder" || s.kind === "flare")) {
        if (--e.hp <= 0) this.defeat(e);
      }
      return true;
    }
    for (const egg of eggs) {
      if (egg.open || egg.hidden) continue;
      if (Math.abs(egg.x - s.x) < 11 && Math.abs(egg.y - 8 - s.y) < 12) {
        if (++egg.hits >= 2) this.openEgg(egg);
        return true;
      }
    }
    for (const rock of stones) {
      if (rock.gone) continue;
      if (Math.abs(rock.x - s.x) < 8 && Math.abs(rock.y - 5 - s.y) < 9) {
        if (s.kind === "flare") rock.gone = rock.hit = true;
        return true;
      }
    }
    return this.level.solid(s.x) && s.y > this.level.surface(s.x);
  }
  hitGuardian(boss) {
    boss.hp--;
    boss.flash = 0.12;
    this.event("hit");
    if (boss.hp > 0) return;
    for (const shot of this.shots)
      if (shot.kind === "ember") shot.dead = true;
    if (boss.sprite === "third-boss-8") {
      boss.sprite = "third-boss-9";
      boss.name = ThirdBossNames[8];
      boss.hp = boss.maxHp = 12;
      boss.age = 0;
      boss.volley = 0;
      boss.wait = 2.4;
      this.pop(boss.name, boss.x, boss.y - 54);
      this.event("alien");
    } else {
      const points = 1000 * boss.area;
      this.score += points;
      this.pop("+" + points, boss.x, boss.y - 48);
      this.event("power");
    }
  }
  checkExits(dt) {
    const { p, world } = this;
    if (
      Math.abs(p.x - this.level.bonusX) < 24 &&
      Math.abs(p.vx) < 2 &&
      p.ground &&
      !this.bonusVisited
    ) {
      this.bonusWait += dt;
      if (this.bonusWait > 0.65) this.enterBonus();
    } else this.bonusWait = 0;
    if (
      !this.bonus &&
      !world.boss?.hp &&
      p.x > this.level.goal + 13 &&
      p.ground
    ) {
      this.mode = "won";
      this.clearWait = 2;
      this.score += Math.ceil(p.energy) * 50;
      this.resetControls();
      this.event("won");
    }
  }
  collect(dt) {
    const p = this.p;
    const items = this.bonus ? this.bonusItems : this.world.items;
    for (const item of items) {
      if (item.taken) continue;
      if (item.emerge > 0) {
        item.emerge -= dt;
        continue;
      }
      if (
        !this.hit(item.x, item.y + 8, item.food ? 14 : 24, item.food ? 16 : 27)
      )
        continue;
      item.taken = true;
      this.score += item.points;
      if (item.food) {
        p.energy = Math.min(16, p.energy + item.food);
        this.fruit++;
        this.event("fruit");
      } else {
        if (["axe","flare","boomerang"].includes(item.kind)) p.weapon = item.kind;
        if (item.kind === "skate" && !p.mount) p.board = true;
        if (gearSlots.mount.includes(item.kind)) {
          p.mount = item.kind;
          p.board = false;
        }
        if (item.kind === "surf-key") {
          this.enterBonus();
          return;
        }
        if (item.kind === "fairy") p.fairy = 10;
        if (item.kind === "milk") p.energy = 16;
        if (item.kind === "bee") this.hasBee = true;
        this.event("power");
      }
      this.pop("+" + item.points, item.x, item.y - 10);
    }
  }
  bonusFloor(x) {
    if (this.level.edition === 3)
      return (x > 298 && x < 342) || (x > 586 && x < 636)
        ? Infinity : 163 - Math.sin(x / 62) * 5;
    const tile = Math.floor(x / 60);
    return x % 60 < 46 || x < 66 || x > 805
      ? 155 - Math.round(Math.sin(tile * 0.7) * 16)
      : Infinity;
  }
  enterBonus() {
    this.bonus = true;
    this.bonusVisited = true;
    this.camera = 0;
    this.viewY = 0;
    this.shots = [];
    this.sparks = [];
    Object.assign(this.p, { x: 22, y: 120, vx: 0, vy: 0, ground: false });
    this.bonusItems = Array.from({ length: 14 }, (_, i) => ({
      kind: ["apple", "grapes", "banana"][i % 3],
      x: 62 + i * 58,
      y: 97 + Math.sin(i) * 12,
      food: 2,
      points: 500,
    }));
    this.event("secret");
  }
  leaveBonus() {
    this.bonus = false;
    this.checkpoint = this.level.edition === 3 ? 1 : 3;
    this.shots = [];
    this.sparks = [];
    const x = this.level.surfReturn ?? this.level.checkpoints[3];
    Object.assign(this.p, {
      x,
      y: this.level.surface(x),
      vy: 0,
      ground: true,
      shield: 1.5,
    });
    this.camera = x - this.width * 0.32;
    this.viewY = this.level.surface(x) - 168;
    this.event("checkpoint");
  }
}
