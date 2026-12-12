"use strict";
const Diamond = (() => {
  const { teams, roster, clamp, pitches } = Stars;
  const faces = new Image(),
    park = new Image();
  faces.src = "assets/team.png";
  park.src = "assets/park.png";
  const loaded = Promise.all([faces, park].map((img) => img.decode()));
  const deep = "#091536",
    white = "#fffef1",
    gold = "#ffcf27",
    line = "#081333";
  const mix = (a, b, t) => a + (b - a) * t,
    unit = (n) => clamp(n, 0, 1);
  function portrait(ctx, id, x, y, w, flip = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(
      faces,
      (id % 3) * 512,
      Math.floor(id / 3) * 512,
      512,
      512,
      -w / 2,
      -w / 2,
      w,
      w,
    );
    ctx.restore();
  }
  function view(canvas) {
    const g = canvas.getContext("2d", { alpha: false });
    g.imageSmoothingEnabled = false;
    function rect(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function oval(x, y, rx, ry, c) {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    function path(points, c, width = 0) {
      g.beginPath();
      for (let i = 0; i < points.length; i += 2)
        g.lineTo(Math.round(points[i]), Math.round(points[i + 1]));
      if (width) {
        g.lineWidth = width;
        g.strokeStyle = c;
        g.stroke();
      } else {
        g.closePath();
        g.fillStyle = c;
        g.fill();
      }
    }
    function label(
      str,
      x,
      y,
      size = 12,
      c = white,
      align = "center",
      family = "Arcade,monospace",
    ) {
      g.fillStyle = c;
      g.textAlign = align;
      g.font = "bold " + size + "px " + family;
      g.fillText(str, x, y);
    }
    function han(str, x, y, size, c = white) {
      label(
        str,
        x,
        y,
        size,
        c,
        "center",
        '"PingFang TC","Microsoft JhengHei",sans-serif',
      );
    }
    function ball(x, y, r) {
      oval(x, y, r + 1, r + 1, line);
      oval(x, y, r, r, "#afcff8");
      oval(x, y - 1, r * 0.94, r * 0.82, white);
      if (r >= 4)
        for (const s of [-1, 1])
          path(
            [
              x + s * r * 0.6,
              y - r * 0.73,
              x + s * r * 0.38,
              y,
              x + s * r * 0.68,
              y + r * 0.64,
            ],
            "#df3245",
            Math.max(1, r / 7),
          );
    }
    function jersey(id) {
      return teams[Math.floor(id / 3)];
    }
    function limb(coords, width, color, shade) {
      g.lineJoin = "round";
      g.lineCap = "round";
      path(coords, line, width + 3);
      path(coords, shade, width);
      const highlight = coords.map((n, i) => (i % 2 ? n - 1.7 : n - 1));
      path(highlight, color, width * 0.68);
    }
    function shoe(x, y, t) {
      oval(x + 2, y, 12, 5, line);
      oval(x + 2, y - 1, 10, 3.8, t.color);
      rect(x - 5, y - 3, 8, 2, white);
      rect(x - 6, y + 1, 16, 1, white);
    }
    function mit(x, y, r) {
      oval(x, y, r + 2, r + 1, line);
      oval(x, y, r, r, "#a94922");
      oval(x - 1, y - 2, r * 0.8, r * 0.7, "#f79737");
      for (let i = -1; i <= 1; i++)
        path([x + i * 4 - 2, y - 6, x + i * 4, y - 1], "#78311d", 2);
      path([x - 6, y + 2, x, y + 6, x + 6, y + 2], "#6c3123", 3);
    }
    function shirt(t, lean, dy, id) {
      g.save();
      g.translate(0, dy);
      path(
        [-14, -38, -18 + lean, -65, lean, -74, 17 + lean, -65, 13, -38],
        line,
      );
      path(
        [-12, -39, -16 + lean, -64, lean, -71, 15 + lean, -64, 11, -39],
        t.shade,
      );
      path(
        [-9, -43, -12 + lean, -66, lean, -71, 14 + lean, -64, 10, -46],
        t.color,
      );
      path(
        [
          -12 + lean,
          -61,
          -6 + lean,
          -67,
          lean,
          -64,
          6 + lean,
          -67,
          13 + lean,
          -60,
          11,
          -44,
          -6,
          -44,
        ],
        white,
      );
      for (let i = -4; i <= 8; i += 5)
        path([i + lean, -62, i, -45], "#b3c6e3", 1);
      rect(-12, -42, 25, 4, deep);
      rect(2, -42, 6, 3, gold);
      label(String(roster[id].num), lean * 0.5 + 3, -48, 12, t.shade);
      g.restore();
    }
    function character(id, x, y, scale, role, m) {
      const t = jersey(id),
        batting = role === "bat";
      g.save();
      g.translate(Math.round(x), Math.round(y));
      g.scale(scale, scale);
      oval(0, -1, 39, 6, "#16243866");
      const clock = m.clock;
      const sw = m.swingFrame;
      const load = batting
        ? unit((m.state === "flight" ? m.time / m.pitch.target : 0) * 2.4)
        : 0;
      const turn = batting && sw >= 0 ? unit(sw / 6) : 0;
      const step = batting
        ? 0
        : m.state === "windup"
          ? m.time / 33
          : m.state === "ready" || m.state === "change"
            ? 0
            : 1;
      const lift = Math.sin(step * Math.PI);
      const lean = batting ? turn * 13 - 4 : lift * 3 - step * 8;
      const bob =
        Math.round(Math.sin(clock * 0.09) * 1.6) +
        (batting ? turn * 3 : lift * -6 + step * 6);
      const frontX = batting ? 22 + turn * 11 : 14 - 29 * step;
      const foot = batting ? -4 - (1 - turn) * load * 6 : -4 - 32 * lift;
      const rearX = batting ? -21 : -13 + step * 44;
      // Articulated legs, driven by the pitcher's leg lift and the hitter's stride.
      if (id % 3 === 0) {
        const tip = -49 + Math.sin(clock * 0.1) * 4;
        const tail = [
          -9,
          -39 + bob,
          -27,
          -30,
          tip + 7,
          -36,
          tip,
          -48 + Math.cos(clock * 0.14) * 5,
        ];
        limb(tail, 8, id === 0 ? "#f79435" : "#ffffff", "#c6c5da");
        path(tail.slice(4), id === 0 ? "#27243a" : "#636888", 8);
      }
      limb(
        [-5, -38 + bob, rearX - 4, -23, rearX, -5 - step * 15],
        13,
        "#fcf9e8",
        "#91a4c7",
      );
      path([rearX, -13 - step * 15, rearX, -7 - step * 15], t.color, 11);
      shoe(rearX, -5 - step * 15, t);
      limb(
        [5, -38 + bob, frontX + 4, -26 + foot * 0.59, frontX, foot],
        14,
        white,
        "#a4b9d5",
      );
      path([frontX + 1, foot - 10, frontX, foot - 3], t.color, 11);
      shoe(frontX, foot, t);
      shirt(t, lean, bob, id);
      const neck = -84 + bob;
      if (batting) {
        const handsX =
          -21 + turn * 50 + Math.sin(turn * Math.PI) * 8 + turn * m.aim * 14;
        const handsY = -61 + bob + Math.sin(turn * Math.PI) * 3 - turn * 9;
        limb(
          [lean + 13, -59 + bob, 16, -45 + bob, handsX + 1, handsY],
          10,
          t.color,
          t.shade,
        );
        portrait(g, id, lean + 3, neck, 54);
        limb(
          [
            lean - 10,
            -57 + bob,
            lean - 18 + turn * 31,
            -42 + bob,
            handsX,
            handsY,
          ],
          11,
          t.color,
          t.shade,
        );
        const angle =
          sw < 0
            ? -1.94 - 0.4 * load + Math.sin(clock * 0.09) * 0.07
            : mix(-2.35, -0.045, unit(sw / 4)) - unit((sw - 4) / 5) * 1.26;
        if (sw >= 2 && sw <= 8) {
          g.beginPath();
          g.arc(handsX, handsY, 60, angle - 0.9, angle);
          g.strokeStyle = m.power ? "#ffb915c2" : "#d6ffffc9";
          g.lineWidth = 7;
          g.stroke();
        }
        g.save();
        g.translate(handsX, handsY);
        g.rotate(angle);
        path(
          [
            -9, -4, 14, -3, 51, -6, 63, -6, 66, -3, 66, 3, 63, 6, 50, 6, 14, 3,
            -9, 4,
          ],
          line,
        );
        path(
          [
            -8, -2, 14, -1.4, 54, -4.5, 63, -4.5, 64, 3, 53, 4.5, 14, 1.4, -8,
            2,
          ],
          "#da7c24",
        );
        path([16, -1, 52, -4, 62, -4, 63, -1, 49, 0], "#fff4a5");
        rect(14, -2, 4, 5, "#b1331d");
        g.restore();
        for (const dx of [-4, 3]) {
          oval(handsX + dx, handsY - dx, 6, 6, line);
          oval(handsX + dx, handsY - dx, 5, 4, "#fff5e4");
        }
      } else {
        const release = unit((step - 0.72) / 0.28);
        const handX = -5 - lift * 32 - release * 32,
          handY = -56 - lift * 33 - release * 27 + bob;
        limb(
          [
            lean - 12,
            -60 + bob,
            -24 - lift * 10,
            -54 - lift * 11,
            handX,
            handY,
          ],
          12,
          t.color,
          t.shade,
        );
        oval(handX, handY, 7, 7, white);
        if (m.state === "windup") ball(handX, handY, 6);
        portrait(g, id, lean, neck, 55, true);
        limb(
          [
            lean + 10,
            -61 + bob,
            24 + step * 6,
            -51 + step * 10,
            4 + step * 34,
            -59 + step * 20,
          ],
          13,
          t.color,
          t.shade,
        );
        mit(4 + step * 34, -59 + step * 20, 13);
      }
      g.restore();
    }
    function small(id, x, y, h, run = 0, flip = false) {
      g.save();
      g.translate(Math.round(x), Math.round(y));
      g.scale(h / 24, h / 24);
      const t = jersey(id);
      oval(0, 0, 8, 2, "#07183e65");
      const d = Math.round(3 * Math.sin(run));
      for (let s of [-1, 1]) {
        rect(s * (3 + d) - 2, -7, 5, 7, line);
        rect(s * (3 + d) - 1, -6, 3, 4, white);
      }
      rect(-5, -14, 10, 9, line);
      rect(-4, -13, 8, 7, t.color);
      rect(-7, -12 - d, 3, 5, white);
      rect(4, -12 + d, 3, 5, white);
      portrait(g, id, 0, -18, 15, flip);
      g.restore();
    }
    function fieldTexture(top, overhead) {
      rect(0, top, 600, 316 - top, "#2aaa50");
      for (let i = -14; i < 14; i += 2) {
        const a = overhead ? 39 : 22,
          b = overhead ? 64 : 162;
        path(
          [
            300 + i * a,
            top,
            300 + (i + 1) * a,
            top,
            300 + (i + 1) * b,
            316,
            300 + i * b,
            316,
          ],
          "#41ba55",
        );
      }
      for (let i = 0; i < 420; i++)
        rect(
          (i * 149 + 53) % 600,
          top + (((i * i * 23 + i * 13) % 919) / 919) * (316 - top),
          (i % 4) + 1,
          1,
          i % 2 ? "#19753e50" : "#c7fa6880",
        );
    }
    function stadium(m) {
      g.drawImage(park, 0, 0, 2172, 680, 0, 0, 600, 100);
      fieldTexture(100, false);
      rect(0, 100, 600, 2, "#8bd538");
      path([300, 108, 600, 145, 600, 169, 300, 119, 0, 169, 0, 145], "#d78b42");
      path([300, 110, 600, 149, 600, 163, 300, 116, 0, 163, 0, 149], "#eeac5b");
      path([300, 108, 311, 111, 300, 114, 289, 111], white);
      const fielders = [
        [140, 109, 17],
        [460, 109, 17],
        [56, 144, 27],
        [535, 144, 27],
        [380, 121, 22],
        [213, 121, 22],
      ];
      fielders.forEach(([x, y, h], i) =>
        small(m.order[m.field] * 3 + (i % 3), x, y, h, 0, i % 2 === 1),
      );
      for (let i = 0; i < 3; i++)
        if (m.bases[i] !== null)
          small(
            m.bases[i],
            [572, 300, 28][i],
            [156, 111, 156][i],
            i === 1 ? 18 : 28,
            0,
            i === 0,
          );
      oval(300, 157, 67, 15, "#994428");
      oval(300, 155, 67, 14, "#cf7439");
      oval(300, 153, 62, 10, "#efaa59");
      rect(286, 152, 28, 4, white);
      oval(300, 310, 251, 73, "#ab582b");
      oval(300, 311, 249, 70, "#dc8545");
      oval(300, 313, 228, 66, "#e99a50");
      for (let i = 0; i < 140; i++) {
        const x = ((i * 61) % 392) - 196,
          y = (i * i * 13) % 70;
        if ((x * x) / 40000 + (y - 71) ** 2 / 4000 < 1)
          rect(
            x + 300,
            245 + y,
            3 + (i % 4),
            1,
            i % 3 ? "#b75f375e" : "#ffe78189",
          );
      }
      for (const s of [-1, 1]) {
        const a = 300 + s * 37,
          b = 300 + s * 119;
        path([300, 295, 300 + s * 315, 155], white, 3);
        path(
          [a, 306, a - s * 6, 255, b - s * 19, 255, b, 306, a, 306],
          white,
          3,
        );
      }
      path([279, 278, 321, 278, 321, 288, 300, 299, 279, 288], deep);
      path([280, 277, 320, 277, 320, 286, 300, 296, 280, 286], white);
      character(m.pitcher, 300, 158, 0.55, "pitch", m);
      character(m.hitter, 224, 301, 1.02, "bat", m);
    }
    function namePanel(id, pitch) {
      const x = pitch ? 471 : 10;
      rect(x, 10, 119, 36, "#041438ed");
      rect(x, 44, 119, 3, jersey(id).color);
      rect(x, 10, 3, 34, jersey(id).light);
      portrait(g, id, x + (pitch ? 97 : 22), 28, 34, pitch);
      const mid = x + (pitch ? 40 : 78);
      label(pitch ? "PITCHER" : "BATTER", mid, 23, 10, jersey(id).light);
      han(roster[id].name, mid, 39, 13);
    }
    function pitchView(m) {
      stadium(m);
      namePanel(m.hitter, false);
      namePanel(m.pitcher, true);
      if (m.state === "change") return;
      const defense = !m.cpuPitch && m.state === "ready";
      // The three outlined lanes are the strike zone. The two outer targets are balls.
      const lane = defense ? m.arm : m.aim;
      if (m.state !== "call") {
        rect(267, 203, 66, 65, "#08234b33");
        for (let i = 0; i <= 3; i++)
          rect(267 + i * 22, 203, 1, 66, "#fffef1c0");
        for (const y of [203, 225, 247, 269]) rect(267, y, 67, 1, "#fffef1c0");
        if (!m.cpuBat || defense) {
          const x = 300 + lane * 22;
          const tint = defense ? "#76ffff" : gold;
          oval(x, 236, 15, 10, "#08153673");
          g.beginPath();
          g.ellipse(x, 236, 16, 10, 0, 0, Math.PI * 2);
          g.lineWidth = 2;
          g.strokeStyle = tint;
          g.stroke();
          rect(x - 3, 235, 7, 2, tint);
          rect(x - 1, 233, 2, 6, tint);
        }
      }
      if (m.state === "flight") {
        const p = m.pitch;
        const t =
          m.swingAt !== null && Math.abs(m.swingAt - p.target) < 8
            ? Math.min(1, m.time / p.target)
            : m.time / p.target;
        const position = (u) => {
          const f = u * (0.45 + 0.55 * u);
          return [
            mix(275, 300 + p.lane * 22, f) +
              pitches[p.type].bend * Math.sin(u * Math.PI) * 25,
            mix(117, 236, f) - Math.sin(u * Math.PI) * [8, 23, 16][p.type],
          ];
        };
        for (let j = 6; j > 0; j--) {
          const [x, y] = position(Math.max(0, t - j * 0.014));
          oval(x, y, 2 + t * 3, 2 + t * 3, "#fdffa348");
        }
        const [x, y] = position(t);
        ball(x, y, 3 + 6 * t * t);
      }
      if (m.state === "call") return;
      const meterX = 412;
      rect(meterX, 228, 174, 69, "#05183cef");
      rect(meterX, 228, 174, 2, gold);
      const prompt = defense
        ? "選擇球路"
        : m.state === "ready"
          ? "準備打擊"
          : m.state === "windup"
            ? "投手抬腿"
            : pitches[m.pitch.type].name + "  " + m.pitch.speed + " km/h";
      han(prompt, 499, 250, 14);
      if (defense) {
        han(Stars.lanes[m.arm + 2], 499, 279, 17, "#73efff");
      } else {
        rect(423, 266, 152, 11, "#59688a");
        rect(523, 266, 39, 11, "#48b785");
        rect(537, 264, 11, 15, "#ffd544");
        const x =
          423 +
          Math.round(
            119 *
              (m.state === "flight"
                ? unit(m.time / (m.pitch.target * 1.24)) * 1.24
                : 0),
          );
        rect(x - 2, 261, 5, 21, white);
        label("TIMING", 446, 291, 10, "#bde4ff");
        label("HIT", 543, 291, 10, gold);
      }
    }
    const diamond = [
      [300, 288],
      [387, 226],
      [300, 164],
      [213, 226],
      [300, 288],
    ];
    const fielders = [
      [300, 222],
      [395, 211],
      [345, 165],
      [229, 198],
      [260, 163],
      [156, 128],
      [307, 84],
      [451, 122],
    ];
    function overhead(m) {
      const p = m.play;
      const { value, side, ground } = p;
      const t = m.state === "call" ? 116 : m.time;
      g.drawImage(park, 0, 0, 2172, 675, 0, 0, 600, 100);
      g.save();
      g.beginPath();
      g.ellipse(300, 288, 344, 243, 0, Math.PI, Math.PI * 2);
      g.lineTo(644, 316);
      g.lineTo(-44, 316);
      g.closePath();
      g.strokeStyle = deep;
      g.lineWidth = 20;
      g.stroke();
      g.strokeStyle = gold;
      g.lineWidth = 4;
      g.stroke();
      g.clip();
      fieldTexture(44, true);
      oval(300, 193, 127, 58, "#ce753f");
      oval(300, 194, 126, 55, "#e69a57");
      path([218, 226, 300, 166, 382, 226, 300, 286], "#32b359");
      path(diamond.flat(), "#e69a57", 16);
      oval(300, 223, 19, 11, "#e8a460");
      oval(300, 289, 20, 12, "#f3b562");
      path([50, 110, 300, 288, 550, 110], white, 2);
      for (const [x, y] of diamond)
        path([x - 6, y, x, y - 4, x + 6, y, x, y + 4], white);
      g.restore();
      const a = side * 0.735;
      const dist = [ground ? 119 : 217, 196, 264, 312, 370][value];
      const tx = 300 + Math.sin(a) * dist,
        ty = 288 - Math.cos(a) * dist * 0.7;
      const when = ground ? 46 : 78;
      const travel = unit(t / when);
      const height = Math.sin(travel * Math.PI) * (ground ? 8 : 48 + value * 5);
      const result =
        value === 4
          ? 4
          : clamp(
              value + Number(m.goodTap(m.bat)) - Number(m.goodTap(m.field)),
              0,
              3,
            );
      const advance = mix(value, result, unit((t - 77) / 28));
      const target = diamond[Math.max(1, result)];
      const pass = value === 4 ? 0 : unit((t - when - 5) / (107 - when));
      const x = mix(mix(300, tx, travel), target[0], pass);
      const y = mix(mix(288, ty, travel), target[1], pass);
      const nearest = fielders.map(([fx, fy]) =>
        Math.hypot(fx - tx, (fy - ty) * 1.4),
      );
      const chase = nearest.indexOf(Math.min(...nearest));
      fielders.forEach(([fx, fy], i) => {
        const approach = i === chase && value < 4 ? travel : 0.09 * travel;
        const nx = mix(fx, tx, approach),
          ny = mix(fy, ty, approach);
        small(
          m.order[m.field] * 3 + (i % 3),
          nx,
          ny,
          23,
          travel < 1 ? t * 0.32 : 0,
          tx < fx,
        );
      });
      const runners = [m.hitter, ...p.before];
      runners.forEach((id, i) => {
        if (id === null) return;
        const progress = unit(t / 106) * Math.max(advance, 0.84);
        const stop =
          i +
          (!result && i > 0
            ? Math.sin(unit(t / 106) * Math.PI) * 0.28
            : progress);
        if (stop >= 4) return;
        const base = Math.floor(stop);
        const frac = stop - base;
        if (!result && t >= 106 && !i) return;
        const from = diamond[base],
          to = diamond[base + 1];
        small(
          id,
          mix(from[0], to[0], frac),
          mix(from[1], to[1], frac) + 4,
          26,
          t * 0.35,
          from[0] > to[0],
        );
      });
      oval(x, y, 6, 3, "#0b173378");
      if (value !== 4 || travel < 1)
        ball(x, y - height - 13 - Math.sin(Math.PI * pass) * 19, 5);
      if (!value || value === 4 || m.state === "call") {
        if (value === 4)
          for (let i = 0; i < 84; i++) {
            rect(
              (i * 127 + t * 0.4) % 600,
              (i * 59 + t * 1.55) % 316,
              3,
              6,
              [gold, white, "#ff4566", "#44dbff"][i % 4],
            );
          }
        return;
      }
      rect(158, 8, 284, 46, "#061334f2");
      const success = t >= 49 && t <= 77;
      const text =
        t < 49 ? "準備搶壘／快傳" : success ? "現在按！" : "傳球回壘";
      han(text, 300, 28, 15, success ? gold : white);
      rect(182, 37, 236, 8, "#617399");
      rect(282, 37, 58, 8, "#2aef9f");
      rect(182 + 2.04 * t, 34, 3, 14, white);
      for (const side of [0, 1]) {
        if (side === 1 && !m.duo) continue;
        const left = side === 0 ? 10 : 468;
        rect(left, 10, 121, 38, "#081336e8");
        const hit = p.taps[side] !== null;
        const what = hit
          ? m.goodTap(side)
            ? "成功"
            : "錯過"
          : side === m.bat
            ? "搶壘"
            : "快傳";
        han(side + 1 + "P  " + what, left + 60, 35, 16, hit ? gold : white);
      }
    }
    function draw(m) {
      if (m.play) overhead(m);
      else pitchView(m);
    }
    return draw;
  }
  return { loaded, portrait, view };
})();
