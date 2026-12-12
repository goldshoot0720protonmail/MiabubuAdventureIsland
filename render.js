"use strict";

class IslandRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.art = {};
    const backdrops = [
      "forest",
      "coast",
      "ice",
      "temple",
      "volcano",
      "night",
      "crystal",
      "sunset",
      "jungle",
      "cliffs",
    ];
    const names = [
      ...backdrops,
      "bat",
      "octopus",
      "fish",
      "coyote",
      "skull",
      "icicle",
      "penguin",
      "spider",
      ...guardianNames.map((_, i) => "guardian-" + (i + 1)),
      "apple",
      "banana",
      "grapes",
      "pineapple",
      "egg",
      "axe",
      "skate",
      "fairy",
      "snail",
      "cobra",
      "stone",
      "milk",
      ...gearSlots.mount,
      ...ThirdBossNames.map((_,i) => "third-boss-" + (i+1)),
      "flare",
      "bird",
      "frog",
      "fire",
      "boulder",
      "totem",
      "spring",
      "pot",
      "bee",
    ];
    for (let id = 0; id < 6; id++)
      for (let pose = 0; pose < 4; pose++)
        names.push("player-" + id + "-" + pose);
    this.ready = Promise.all(
      names.map(
        (name) =>
          new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
              this.art[name] = img;
              resolve();
            };
            img.onerror = () => reject(new Error(name));
            img.src =
              "assets/" + name + (backdrops.includes(name) ? ".webp" : ".png");
          }),
      ),
    );
    this.tiles = Object.fromEntries(
      backdrops.map((theme) => [theme, this.terrainTile(theme)]),
    );
    this.tiles.sand = this.terrainTile("sand");
  }
  terrainTile(theme) {
    const tile = document.createElement("canvas");
    tile.width = 64;
    tile.height = 112;
    const c = tile.getContext("2d");
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    if (theme === "sand") {
      rect(0, 0, 64, 112, "#d89052");
      rect(0, 0, 64, 15, "#edba73");
      rect(0, 0, 64, 4, "#ffe8a6");
      for (let i = 0; i < 94; i++) {
        const x = (i * 23) % 64, y = 4 + (i * 37) % 106;
        rect(x, y, 2 + i % 4, 1, i % 3 ? "#f7c587" : "#ad7354");
      }
      return tile;
    }
    rect(0, 0, 64, 112, "#673720");
    for (let r = 0; r < 6; r++)
      for (let col = -1; col < 4; col++) {
        const x = col * 24 + (r % 2) * 11,
          y = 28 + r * 16;
        rect(x + 3, y, 16, 14, "#9f4c25");
        rect(x + 1, y + 3, 21, 9, "#b55c29");
        rect(x + 3, y + 2, 16, 9, "#e78b39");
        rect(x + 5, y + 1, 11, 3, "#ffad4c");
        rect(x + 2, y + 6, 3, 5, "#f6a543");
        rect(x + 10, y + 11, 10, 2, "#bd622d");
      }
    rect(0, 6, 64, 19, "#be672d");
    rect(0, 8, 64, 12, "#f5a13e");
    for (let i = 0; i < 32; i++) {
      const x = (i * 23) % 64,
        y = 11 + ((i * 11) % 10);
      rect(x, y, 2, 3 + (i % 3), "#d88232");
      rect(x + 1, y - 1, 1, 3, "#ffd15c");
    }
    for (let x = -3; x < 64; x += 8) {
      rect(x, 1, 9, 7, "#243e27");
      rect(x + 2, 0, 7, 8, "#304c23");
      rect(x + 1, 1, 6, 4, "#85bd2e");
      rect(x + 2, 0, 4, 2, "#bde94c");
      rect(x + 4, 3, 3, 3, "#639b25");
      rect(x + 6, 5, 2, 4, "#3c6624");
    }
    // Retain the pixel silhouettes while matching the material to the biome.
    const filters = {
      ice: "hue-rotate(160deg) saturate(.65) brightness(1.42)",
      crystal: "hue-rotate(212deg) saturate(.9)",
      temple: "sepia(.65) saturate(.8)",
      volcano: "hue-rotate(322deg) saturate(.85) brightness(.7)",
      night: "hue-rotate(200deg) saturate(.55) brightness(.72)",
      cliffs: "saturate(.1) brightness(1.26)",
    };
    if (!filters[theme]) return tile;
    const tinted = document.createElement("canvas");
    tinted.width = tile.width;
    tinted.height = tile.height;
    const ctx = tinted.getContext("2d");
    ctx.filter = filters[theme];
    ctx.drawImage(tile, 0, 0);
    return tinted;
  }
  sprite(name, x, bottom, height, flip = false, angle = 0) {
    if (name === "boomerang") {
      const c = this.ctx;
      c.save();
      c.translate(x,bottom-height/2);
      c.rotate(angle);
      c.lineJoin = "round";
      c.beginPath();c.moveTo(-height*.49,-height*.20);c.lineTo(0,height*.23);c.lineTo(height*.32,-height*.4);
      c.lineWidth=height*.32;c.strokeStyle="#673851";c.stroke();
      c.lineWidth=height*.18;c.strokeStyle="#ffc768";c.stroke();
      c.restore();
      return;
    }
    if (name === "surf-key") {
      const c = this.ctx;
      c.save();
      c.translate(Math.round(x), Math.round(bottom - height / 2));
      c.fillStyle = "#663848";
      c.fillRect(-9, -6, 10, 11); c.fillRect(-1, -2, 12, 5);
      c.fillStyle = "#ffe18b";
      c.fillRect(-7, -4, 6, 7); c.fillRect(0, -1, 10, 3);
      c.fillStyle = "#804a49"; c.fillRect(-5, -2, 3, 3);
      c.fillStyle = "#f3b74c"; c.fillRect(7, 1, 3, 4);
      c.restore();
      return;
    }
    const im = this.art[name];
    if (!im) return;
    const w = Math.round((height * im.width) / im.height),
      h = Math.round(height);
    const c = this.ctx;
    c.save();
    c.translate(Math.round(x), Math.round(bottom - h / 2));
    if (flip) c.scale(-1, 1);
    if (angle) c.rotate(angle);
    c.drawImage(im, -Math.round(w / 2), -Math.round(h / 2), w, h);
    c.restore();
  }
  sign(x, y, text) {
    const c = this.ctx;
    c.fillStyle = "#663f2d";
    c.fillRect(x - 2, y - 17, 4, 17);
    c.fillStyle = "#efd393";
    c.fillRect(x - 1, y - 16, 1, 16);
    c.fillStyle = "#663342";
    c.fillRect(x - 10, y - 23, 20, 15);
    c.fillRect(x - 8, y - 25, 16, 19);
    c.fillStyle = "#de6748";
    c.fillRect(x - 9, y - 22, 18, 13);
    c.fillStyle = "#fff0c8";
    c.fillRect(x - 7, y - 21, 14, 11);
    c.font = "12px Arcade, monospace";
    c.textAlign = "center";
    c.fillStyle = "#a53836";
    c.fillText(text, x, y - 10);
  }
  gate(x, y, closed) {
    const c = this.ctx;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.fillStyle = "#202039";
    c.fillRect(-27, -60, 54, 60);
    c.fillStyle = "#66506a";
    c.fillRect(-29, -62, 58, 9);
    for (const side of [-25, 16]) {
      for (let row = 0; row < 6; row++) {
        const top = -53 + row * 9;
        c.fillStyle = "#86696e";
        c.fillRect(side, top, 10, 8);
        c.fillStyle = "#ccb18c";
        c.fillRect(side, top, 9, 2);
      }
    }
    c.fillStyle = closed ? "#be6660" : "#79e0c2";
    c.fillRect(-3, -61, 6, 5);
    if (closed) {
      c.fillStyle = "#b78e76";
      for (let bar = -13; bar <= 13; bar += 6) c.fillRect(bar, -53, 2, 53);
      c.fillRect(-15, -28, 30, 3);
    }
    c.restore();
  }
  resize(g) {
    const box = this.canvas.parentElement.getBoundingClientRect();
    const w = clamp(
      Math.round((224 * box.width) / Math.max(1, box.height)),
      245,
      850,
    );
    const pixels = Math.max(1, Math.min(1920 / w, box.width * (window.devicePixelRatio || 1) / w));
    const width = Math.round(w * pixels), height = Math.round(224 * pixels);
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    g.resize(w);
  }
  // Group adjacent columns with the same surface height. Build each visible
  // tile once, in world coordinates so its edges don't shift as the camera pans.
  terrainSpans(level, start, width) {
    const spans = [];
    let last;
    for (let x = 0; x < width; x++) {
      if (!level.solid(start + x)) continue;
      const y = Math.round(level.surface(start + x));
      if (last && last.y === y && last.x + last.width === x) {
        last.width++;
      } else {
        last = { x, y, width: 1 };
        spans.push(last);
      }
    }
    return spans;
  }
  drawTerrain(level, cam, top, width, height) {
    if (this.terrainLevel !== level) {
      this.terrainLevel = level;
      this.terrain = [];
    }
    const tile = this.tiles[level.material === "sand" ? "sand" : level.theme];
    const size = tile.width;
    const c = this.ctx;
    for (let i = Math.floor(cam / size); i * size < cam + width; i++) {
      const start = i * size;
      const spans = this.terrain[i] ??= this.terrainSpans(level, start, size);
      for (const span of spans) {
        const dx = start + span.x - cam;
        const w = span.width;
        if (dx + w <= 0 || dx >= width) continue;
        const y = span.y - top;
        c.drawImage(tile, span.x, 0, w, tile.height, dx, y, w, tile.height);
        for (let sy = y + tile.height; sy < height; sy += 48)
          c.drawImage(tile, span.x, 64, w, 48, dx, sy, w, 48);
      }
    }
  }
  draw(g) {
    const c = this.ctx,
      W = g.width,
      H = 224,
      cam = Math.floor(g.camera),
      top = Math.floor(g.viewY),
      t = g.t,
      p = g.p;
    c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);
    c.imageSmoothingEnabled = true;
    c.fillStyle = "#08dfd3";
    c.fillRect(0, 0, W, H);
    if (g.bonus) {
      const img = this.art.coast;
      if (img) c.drawImage(img, 0, 0, W, H);
      if (g.level.edition === 3) {
        for (let x = cam; x < cam + W; x += 3) {
          const y = g.bonusFloor(x);
          if (!Number.isFinite(y)) continue;
          c.fillStyle = "#248cae"; c.fillRect(x - cam, y, 3, H - y);
          c.fillStyle = "#9af5ed"; c.fillRect(x - cam, y, 3, 3);
        }
      } else for (let x = 0; x < 900; x += 60) {
        const y = g.bonusFloor(x + 4);
        c.fillStyle = "#6dc0e2";
        c.fillRect(x - cam, y, 47, 8);
        c.fillStyle = "#fffbed";
        c.fillRect(x - cam - 1, y, 47, 4);
        c.fillRect(x - cam + 5, y - 3, 33, 5);
      }
    } else {
      const original = g.level.index === 0 && g.level.edition !== 3;
      const bg = this.art[g.level.theme];
      if (bg && (!original || cam < 3860)) {
        c.save();
        c.beginPath();
        c.rect(0, 0, original ? 3860 - cam : W, H);
        c.clip();
        const bh = original ? 190 : H,
          bw = original ? 570 : Math.round((bh * bg.width) / bg.height),
          origin = -Math.floor(cam * 0.48);
        for (let i = Math.floor(-origin / bw); origin + i * bw < W; i++) {
          const x = origin + i * bw;
          c.save();
          c.translate(x + (i % 2 ? bw : 0), 0);
          if (i % 2) c.scale(-1, 1);
          c.drawImage(bg, 0, original ? 170 - bh : 0, bw, bh);
          c.restore();
        }
        c.restore();
      }
      if (g.level.underwater) {
        c.fillStyle = "rgba(11,65,110,.65)";
        c.fillRect(0,0,W,H);
        for (let i=0;i<15;i++) {
          const x=(i*79+W*4-cam*.2) % W, y=H-((t*(10+i%5)+i*37)%H);
          c.strokeStyle="#b5eeef";c.lineWidth=.65;
          c.beginPath();c.arc(x,y,1.4+i%3,0,Math.PI*2);c.stroke();
        }
      }
      if (g.world.boss && cam + W > g.level.goal - 30)
        this.gate(
          g.level.goal - cam,
          g.level.surface(g.level.goal) - top,
          g.world.boss.hp > 0,
        );
      const totems = original
        ? [4384, 4448, 4544, 4640, 4704]
        : g.level.bonusX
          ? [g.level.bonusX - 18, g.level.bonusX + 18]
          : [];
      for (const x of totems)
        if (x > cam - 35 && x < cam + W + 35)
          this.sprite(
            "totem",
            x - cam,
            g.level.surface(x) - top,
            x % 96 === 0 ? 77 : 57,
          );
      this.drawTerrain(g.level, cam, top, W, H);
      for (const plat of g.world.platforms) {
        const x = Math.round(plat.x - cam),
          y = Math.round(g.level.platformY(plat, t) - top);
        if (x > W || x + plat.w < 0) continue;
        if (plat.spring) {
          this.sprite("spring", x + plat.w / 2, y + 8, 15);
          continue;
        }
        if (plat.cloud) {
          c.fillStyle = "#5176b2";
          c.fillRect(x + 3, y + 3, plat.w - 6, 8);
          c.fillStyle = "#abe8f4";
          c.fillRect(x, y + 1, plat.w, 6);
          c.fillStyle = "#fffbed";
          c.fillRect(x + 2, y, plat.w - 4, 4);
          for (let n = 4; n < plat.w - 8; n += 13)
            c.fillRect(x + n, y - 2, 9, 5);
          continue;
        }
        c.fillStyle = "#793945";
        c.fillRect(x, y, plat.w, 12);
        for (let n = 0; n < plat.w; n += 8) {
          c.fillStyle = "#e77260";
          c.fillRect(x + n + 1, y + 1, 6, 8);
          c.fillStyle = "#ffbe89";
          c.fillRect(x + n + 1, y, 6, 2);
          c.fillStyle = "#b4534f";
          c.fillRect(x + n + 2, y + 9, 5, 3);
        }
      }
      for (const [i, x] of [
        16,
        ...g.level.checkpoints.slice(1),
        g.level.goal,
      ].entries()) {
        if (x >= cam - 20 && x < cam + W + 20)
          this.sign(
            x - cam,
            Math.round(g.level.surface(x) - top),
            ["S", "2", "3", "4", "G"][i],
          );
      }
      for (const stone of g.world.stones)
        if (!stone.gone && stone.x > cam - 15 && stone.x < cam + W + 15)
          this.sprite("stone", stone.x - cam, stone.y - top, 13);
      for (const e of g.world.eggs)
        if (!e.hidden && !e.open && e.x > cam - 20 && e.x < cam + W + 20)
          this.sprite("egg", e.x - cam, e.y - top, 20);
      for (const e of g.world.enemies) {
        if (e.dead || e.x < cam - 24 || e.x > cam + W + 24) continue;
        const height = {
          frog: 19,
          snail: 16,
          cobra: 24,
          bird: 20,
          fire: 23,
          boulder: 26,
          bat: 18,
          octopus: 22,
          fish: 20,
          coyote: 20,
          skull: 18,
          icicle: 23,
          penguin: 19,
          spider: 21,
        }[e.kind];
        const bounce = ["snail", "cobra", "fire"].includes(e.kind)
          ? Math.round(Math.sin(t * 9) * 1.3)
          : 0;
        this.sprite(
          e.kind,
          e.x - cam,
          e.y - top,
          height + bounce,
          e.kind === "snail",
          e.kind === "boulder" ? -e.age * 3 : 0,
        );
      }
      const boss = g.world.boss;
      if (
        boss?.hp > 0 &&
        boss.x < cam + W + 45 &&
        (!boss.flash || Math.floor(boss.flash * 45) % 2 === 0)
      ) {
        this.sprite(
          boss.sprite || "guardian-" + boss.area,
          boss.x - cam,
          boss.y - top,
          58 + Math.sin(boss.age * 4),
        );
      }
    }
    const items = g.bonus ? g.bonusItems : g.world.items;
    for (const item of items) {
      if (item.taken || item.x < cam - 25 || item.x > cam + W + 25) continue;
      const wave = Math.sin(t * 4 + item.x) * 1.5;
      this.sprite(
        item.kind,
        item.x - cam,
        item.y + 7 - top + wave + (item.emerge || 0) * 19,
        item.food ? 15 : 18,
      );
    }
    for (const s of g.shots) {
      if (s.kind === "breath") {
        this.sprite("flare", s.x - cam, s.y - top + 5, 16, s.vx < 0);
        continue;
      }
      if (["ice-tail","bubble","pebble","shock"].includes(s.kind)) {
        if(s.kind==="pebble") this.sprite("stone",s.x-cam,s.y-top+4,9);
        else {
          c.fillStyle={"ice-tail":"#b0f6ff",bubble:"#9debf3",shock:"#f0db86"}[s.kind];
          c.beginPath();c.ellipse(s.x-cam,s.y-top,s.kind==="bubble"?4:7,3,0,0,Math.PI*2);c.fill();
        }
        continue;
      }
      if (s.kind === "ember") {
        this.sprite("flare", s.x - cam, s.y - top + 6, 13, s.vx < 0);
        continue;
      }
      if (s.kind === "venom") {
        c.fillStyle = "#744196";
        c.fillRect(s.x - cam - 3, s.y - top - 2, 6, 4);
        continue;
      }
      this.sprite(
        s.kind,
        s.x - cam,
        s.y - top + 6,
        13,
        false,
        s.age * 13 * Math.sign(s.vx),
      );
    }
    const px = p.x - cam,
      py = p.y - top;
    const pose =
      g.mode === "dying" || !p.ground
        ? 3
        : p.board || Math.abs(p.vx) < 8
          ? 0
          : 1 + (Math.floor(p.walk / 11) % 2);
    if (p.shield < 0.01 || Math.floor(p.shield * 12) % 2 === 0 || g.t < 0.35) {
      const surfing = g.bonus && g.level.edition === 3;
      if (surfing) {
        c.fillStyle = "#623846"; c.fillRect(px - 14, py - 3, 28, 5);
        c.fillStyle = "#ffcd72"; c.fillRect(px - 16, py - 4, 32, 3);
      } else if (p.mount) {
        this.sprite(p.mount, px, py + 1, 27 + (p.ground ? Math.sin(p.walk / 6) : 0), p.face < 0,
          p.mount==="horn" && g.keys.attack && Math.abs(p.vx)>10 ? p.walk/10*p.face : 0);
      } else if (p.board) this.sprite("skate", px, py + 2, 10);
      this.sprite(
        "player-" + g.character + "-" + pose,
        px,
        py - (surfing ? 3 : p.mount ? 12 : p.board ? 6 : 0),
        p.mount && !surfing ? 26 : p.trip ? 29 : 35,
        p.face < 0,
      );
    }
    if (p.fairy > 0)
      this.sprite(
        "fairy",
        px - p.face * (17 + Math.sin(t * 6) * 3),
        py - 25 + Math.sin(t * 5) * 5,
        15,
      );
    c.textAlign = "center";
    c.font = "9px Arcade, monospace";
    for (const s of g.sparks) {
      c.fillStyle = "#352942";
      c.fillText(s.text, s.x - cam + 1, s.y - top + 1);
      c.fillStyle = s.color;
      c.fillText(s.text, s.x - cam, s.y - top);
    }
  }
}
