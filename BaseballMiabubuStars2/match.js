"use strict";

const Stars = (() => {
  const teams = [
    {
      name: "港灣藍星",
      code: "BLU",
      color: "#2067ec",
      light: "#6fd4ff",
      shade: "#0b2d86",
    },
    {
      name: "烈焰紅星",
      code: "RED",
      color: "#e82a3d",
      light: "#ff8776",
      shade: "#841539",
    },
  ];
  const roster = [
    { name: "喵布布", num: 7, skill: "強打", power: 0.065, eye: 0 },
    { name: "小鯨", num: 18, skill: "巧打", power: 0, eye: 2 },
    { name: "阿哲", num: 36, skill: "均衡", power: 0.03, eye: 1 },
    { name: "小白", num: 9, skill: "強打", power: 0.065, eye: 0 },
    { name: "企鵝妹", num: 23, skill: "巧打", power: 0, eye: 2 },
    { name: "小宇", num: 51, skill: "均衡", power: 0.03, eye: 1 },
  ];
  const pitches = [
    { name: "速球", duration: 51, speed: 147, bend: 0 },
    { name: "曲球", duration: 62, speed: 122, bend: 1.35 },
    { name: "變速球", duration: 72, speed: 107, bend: -0.48 },
  ];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const calls = ["接殺", "一壘安打", "二壘安打", "三壘安打", "全壘打"];
  const lanes = ["左側壞球", "左側", "中央", "右側", "右側壞球"];

  // Inning halves are zero-based. The visiting team is always the first controller.
  class Match {
    constructor({
      away = 0,
      innings = 3,
      duo = false,
      random = Math.random,
      notify = () => {},
    } = {}) {
      this.order = [away, 1 - away];
      this.innings = innings;
      this.duo = duo;
      this.random = random;
      this.notify = notify;
      this.line = [[], []];
      this.scores = [0, 0];
      this.hits = [0, 0];
      this.homers = [0, 0];
      this.index = [0, 0];
      this.half = 0;
      this.outs = 0;
      this.bases = [null, null, null];
      this.balls = 0;
      this.strikes = 0;
      this.clock = 0;
      this.paused = false;
      this.last = "";
      this.line[0][0] = 0;
      this.ready(true);
    }
    get bat() {
      return this.half % 2;
    }
    get field() {
      return 1 - this.bat;
    }
    get inning() {
      return Math.floor(this.half / 2) + 1;
    }
    get hitter() {
      return this.order[this.bat] * 3 + (this.index[this.bat] % 3);
    }
    get pitcher() {
      return this.order[this.field] * 3 + ((this.inning - 1) % 3);
    }
    get cpuBat() {
      return !this.duo && this.bat === 1;
    }
    get cpuPitch() {
      return !this.duo && this.bat === 0;
    }
    get winner() {
      return this.scores[0] === this.scores[1]
        ? -1
        : Number(this.scores[1] > this.scores[0]);
    }
    phase(name) {
      this.state = name;
      this.time = 0;
    }
    ready(first = false) {
      this.phase("ready");
      this.arm = 0;
      this.aim = 0;
      this.swingAt = null;
      this.pitch = null;
      this.play = null;
      this.report = "";
      this.sub = "";
      this.autoDelay = first ? 110 : 55;
      this.nextBatter = false;
    }
    aimAt(side, dir) {
      if (this.paused) return;
      if (
        side === this.bat &&
        !this.cpuBat &&
        (this.state === "ready" ||
          this.state === "windup" ||
          this.state === "flight") &&
        this.swingAt === null
      ) {
        this.aim = clamp(this.aim + dir, -1, 1);
      } else if (
        side === this.field &&
        !this.cpuPitch &&
        this.state === "ready"
      ) {
        this.arm = clamp(this.arm + dir, -2, 2);
      }
    }
    action(side, key) {
      if (this.paused) return;
      if (this.state === "field") {
        if (
          key === 0 &&
          this.play.value > 0 &&
          this.play.value < 4 &&
          this.play.taps[side] === null
        ) {
          this.play.taps[side] = this.time;
          this.notify(this.goodTap(side) ? "go" : "click");
        }
        return;
      }
      if (side === this.bat && !this.cpuBat && key <= 1) this.swing(key === 1);
      if (side === this.field && !this.cpuPitch && this.state === "ready")
        this.throwPitch(key, this.arm);
    }
    throwPitch(type, lane) {
      if (this.state !== "ready") return;
      const p = pitches[type];
      const speed = p.speed + Math.floor(this.random() * 7) - 3;
      const target = p.duration - (speed - p.speed);
      this.pitch = { type, lane, speed, target, good: Math.abs(lane) <= 1 };
      this.power = false;
      this.phase("windup");
      if (this.cpuBat) {
        const chase = this.random() < (this.pitch.good ? 0.94 : 0.24);
        const range = [16, 18, 20][type];
        const tendency =
          type === this.lastType && lane === this.lastLane ? 0.56 : 1;
        this.cpuTime = chase
          ? target + Math.round((this.random() * 2 - 1) * range * tendency)
          : Infinity;
        this.aim = clamp(
          lane + (this.random() < 0.3 ? (this.random() < 0.5 ? 1 : -1) : 0),
          -1,
          1,
        );
        this.lastType = type;
        this.lastLane = lane;
      }
      this.notify("wind");
    }
    swing(power = false) {
      if (this.state !== "flight" || this.swingAt !== null) return;
      this.swingAt = this.time;
      this.power = power;
      this.notify("swing");
    }
    get swingFrame() {
      if (this.swingAt === null) return -1;
      return (
        (this.state === "flight" ? this.time : this.endFlight + this.time) -
        this.swingAt
      );
    }
    // At the center of the timing window, the barrel crosses the plate.
    resolvePitch() {
      this.endFlight = this.time;
      const { good, target, lane } = this.pitch;
      const swung = this.swingAt !== null;
      const offset = swung ? this.swingAt - target : 0;
      const error = Math.abs(offset);
      const gap = Math.abs(lane - this.aim);
      const player = roster[this.hitter];
      const tolerance = (this.power ? 9 : 14) + player.eye;
      const distance = error + gap * (this.power ? 7 : 4.4) + (good ? 0 : 4);
      const timing =
        error <= 3
          ? "完美"
          : error <= 6
            ? "準確"
            : offset < 0
              ? "太早"
              : "太晚";
      this.last =
        pitches[this.pitch.type].name + "  " + this.pitch.speed + " km/h";
      if (!swung && !good) {
        if (++this.balls === 4) {
          const runs = this.walk();
          this.completeAtBat("四壞保送", runs);
        } else this.call("壞球", this.last);
      } else if (!swung || distance > tolerance || gap > 1) {
        const desc = swung
          ? gap > 1
            ? "偏離球路"
            : timing === "完美" || timing === "準確"
              ? "偏離甜蜜點"
              : timing
          : this.last;
        if (++this.strikes === 3) this.out("三振", desc);
        else this.call(swung ? "揮空" : "好球", desc);
      } else if (distance > tolerance * 0.8) {
        this.strikes = Math.min(2, this.strikes + 1);
        this.notify("foul");
        this.call("界外球", timing);
      } else {
        const quality =
          1 -
          distance / tolerance +
          player.power +
          (this.power ? 0.115 : 0) +
          (this.random() - 0.5) * 0.14;
        let value =
          quality > 1.064
            ? 4
            : quality > 0.97
              ? 3
              : quality > 0.812
                ? 2
                : quality > 0.51
                  ? 1
                  : 0;
        if (!good) value = Math.min(value, 1);
        const side = clamp(
          -offset / 11 + lane * 0.21 + (this.random() - 0.5) * 0.77,
          -1,
          1,
        );
        this.play = {
          before: [...this.bases],
          value,
          side,
          timing,
          taps: [null, null],
          ground: value === 0 && this.random() < 0.5,
        };
        if (!this.duo && value > 0 && value < 4 && this.random() < 0.28)
          this.play.cpuTap = true;
        this.notify(value === 4 ? "hr" : "hit");
        this.phase("field");
      }
    }
    goodTap(side) {
      const tap = this.play.taps[side];
      return tap !== null && tap >= 49 && tap <= 77;
    }
    finishPlay() {
      const { value, ground, timing } = this.play;
      let bases = value;
      let detail = timing;
      if (value > 0 && value < 4) {
        const change =
          Number(this.goodTap(this.bat)) - Number(this.goodTap(this.field));
        bases = clamp(value + change, 0, 3);
        if (bases !== value) detail = change > 0 ? "搶壘成功" : "快傳攔截";
      }
      if (!bases) {
        this.out(ground || value ? "封殺" : "接殺", detail);
        return;
      }
      this.hits[this.bat]++;
      if (bases === 4) this.homers[this.bat]++;
      const runs = this.advance(bases);
      this.completeAtBat(calls[bases], runs, detail);
    }
    addRuns(n) {
      this.scores[this.bat] += n;
      this.line[this.bat][this.inning - 1] += n;
      return n;
    }
    walk() {
      let runner = this.hitter;
      for (let i = 0; i < 3; i++) {
        [this.bases[i], runner] = [runner, this.bases[i]];
        if (runner === null) return 0;
      }
      return this.addRuns(1);
    }
    advance(n) {
      let runs = 0;
      for (let i = 2; i >= -1; i--) {
        const runner = i === -1 ? this.hitter : this.bases[i];
        if (runner === null) continue;
        if (i >= 0) this.bases[i] = null;
        if (i + n >= 3) runs++;
        else this.bases[i + n] = runner;
      }
      return this.addRuns(runs);
    }
    completeAtBat(title, runs, detail = "") {
      this.nextBatter = true;
      this.call(title, runs ? "得 " + runs + " 分" : detail);
      if (runs) this.notify("score");
    }
    out(title, detail) {
      this.outs++;
      this.nextBatter = true;
      this.call(title, detail);
      this.notify("out");
    }
    call(title, detail = "") {
      this.report = title;
      this.sub = detail;
      this.phase("call");
      if (!this.nextBatter) this.notify("click");
    }
    next() {
      if (!this.nextBatter) {
        this.ready();
        return;
      }
      this.index[this.bat]++;
      this.strikes = 0;
      this.balls = 0;
      const regulation = this.inning >= this.innings;
      const homeAhead = this.scores[1] > this.scores[0];
      if (
        regulation &&
        ((homeAhead && (this.bat === 1 || this.outs === 3)) ||
          (this.bat === 1 &&
            this.outs === 3 &&
            (this.winner !== -1 || this.inning >= this.innings + 2)))
      ) {
        this.phase("end");
        this.notify("end");
        return;
      }
      if (this.outs === 3) {
        this.half++;
        this.line[this.bat].push(0);
        this.outs = 0;
        this.bases.fill(null);
        this.play = null;
        this.pitch = null;
        this.swingAt = null;
        this.phase("change");
        this.notify("change");
      } else this.ready();
    }
    step() {
      if (this.paused || this.state === "end") return;
      this.time++;
      this.clock++;
      switch (this.state) {
        case "ready":
          if (this.cpuPitch && this.time >= this.autoDelay) {
            const r = this.random();
            const lane =
              r < 0.11 ? -2 : r < 0.34 ? -1 : r < 0.66 ? 0 : r < 0.89 ? 1 : 2;
            this.throwPitch(Math.floor(this.random() * 3), lane);
          }
          break;
        case "windup":
          if (this.time >= 33) {
            this.phase("flight");
            this.notify("pitch");
          }
          break;
        case "flight":
          if (this.cpuBat && this.time === this.cpuTime)
            this.swing(this.random() < 0.18);
          if (
            this.time >= this.pitch.target + 12 ||
            (this.swingAt !== null &&
              this.time >= this.pitch.target &&
              this.time >= this.swingAt + 4)
          )
            this.resolvePitch();
          break;
        case "field":
          if (this.play.cpuTap && this.time === 62) this.play.taps[1] = 62;
          if (this.time >= 116) this.finishPlay();
          break;
        case "call":
          if (this.time >= (this.nextBatter ? 91 : 62)) this.next();
          break;
        case "change":
          if (this.time >= 112) this.ready(true);
          break;
      }
    }
  }
  return { Match, teams, roster, pitches, clamp, lanes };
})();
if (typeof module !== "undefined") module.exports = Stars;
