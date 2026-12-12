const test = require("node:test");
const assert = require("node:assert/strict");
const { Match } = require("../match.js");

const create = (opts) =>
  new Match({ duo: true, innings: 1, random: () => 0.5, ...opts });
function waitFor(m, state, limit = 600) {
  for (let t = 0; t < limit && m.state !== state; t++) m.step();
  assert.equal(m.state, state);
}
function pitch(
  m,
  { lane = 0, aim = 0, type = 0, offset = null, power = false } = {},
) {
  assert.equal(m.state, "ready");
  m.aimAt(m.field, lane);
  m.aimAt(m.bat, aim);
  m.action(m.field, type);
  waitFor(m, "flight");
  if (offset !== null) {
    for (let i = 0; i < m.pitch.target + offset; i++) m.step();
    m.action(m.bat, Number(power));
  }
  for (let t = 0; t < 100 && m.state === "flight"; t++) m.step();
}
function strikeOut(m) {
  for (let i = 0; i < 3; i++) {
    pitch(m);
    assert.equal(m.report, i === 2 ? "三振" : "好球");
    if (i < 2) waitFor(m, "ready");
  }
}
test("選紅隊先攻，換局後兩方按鍵與打線會對調", () => {
  const m = create({ away: 1 });
  assert.equal(m.hitter, 3);
  assert.equal(m.pitcher, 0);
  for (let n = 0; n < 3; n++) {
    assert.equal(m.hitter, 3 + n);
    strikeOut(m);
    assert.equal(m.outs, n + 1);
    waitFor(m, "ready");
  }
  assert.equal(m.hitter, 0);
  assert.equal(m.pitcher, 3);
  assert.equal(m.bat, 1);
  assert.equal(m.outs, 0);
  assert.deepEqual(m.bases, [null, null, null]);
});
test("兩好球後再打界外仍繼續打擊，壞球揮空仍是第三好球", () => {
  const m = create();
  for (let i = 0; i < 2; i++) {
    pitch(m);
    waitFor(m, "ready");
  }
  pitch(m, { offset: -12 });
  assert.equal(m.report, "界外球");
  assert.equal(m.strikes, 2);
  waitFor(m, "ready");
  pitch(m, { lane: 2, offset: -30 });
  assert.equal(m.report, "三振");
});
test("四壞球只推進被迫進壘的跑者，滿壘保送得一分", () => {
  const m = create();
  m.bases = [null, 1, 2];
  for (let i = 0; i < 8; i++) {
    pitch(m, { lane: i % 2 ? 2 : -2 });
    assert.equal(m.report, i % 4 === 3 ? "四壞保送" : "壞球");
    waitFor(m, "ready");
    if (i === 3) assert.deepEqual(m.bases, [0, 1, 2]);
  }
  assert.deepEqual(m.bases, [1, 0, 1]);
  assert.equal(m.hits[0], 0);
  assert.equal(m.scores[0], 1);
});
test("滿貫全壘打計四分和一次安打，強打錯過時機會揮空", () => {
  const m = create();
  m.bases = [1, 0, 2];
  pitch(m, { lane: -1, aim: -1, type: 2, power: true, offset: 0 });
  assert.equal(m.state, "field");
  waitFor(m, "call");
  assert.equal(m.report, "全壘打");
  assert.deepEqual(m.scores, [4, 0]);
  assert.deepEqual(m.bases, [null, null, null]);
  assert.equal(m.homers[0], 1);
  assert.equal(m.hits[0], 1);
  waitFor(m, "ready");
  pitch(m, { type: 1, power: true, offset: -13 });
  assert.equal(m.report, "揮空");
});
test("搶壘與快傳各限一次，成功時互相抵消", () => {
  for (const [attack, defense, result] of [
    [60, 2, "二壘安打"],
    [60, 60, "一壘安打"],
    [2, 60, "封殺"],
    [2, 2, "一壘安打"],
  ]) {
    const m = create();
    pitch(m, { offset: -6 });
    assert.equal(m.play.value, 1);
    while (m.state === "field") {
      if (m.time === attack || m.time === 70) m.action(0, 0);
      if (m.time === defense || m.time === 70) m.action(1, 0);
      m.step();
    }
    assert.deepEqual(m.play.taps, [attack, defense]);
    assert.equal(m.report, result);
  }
});
test("再見全壘打會直接結束，平手最多加賽兩局", () => {
  const m = create();
  for (let i = 0; i < 3; i++) {
    strikeOut(m);
    waitFor(m, "ready");
  }
  pitch(m, { offset: 0, power: true });
  waitFor(m, "end");
  assert.equal(m.winner, 1);
  assert.equal(m.outs, 0);
  const tie = create();
  for (let i = 0; i < 18; i++) {
    strikeOut(tie);
    waitFor(tie, i < 17 ? "ready" : "end");
  }
  assert.equal(tie.winner, -1);
  assert.equal(tie.inning, 3);
  assert.deepEqual(tie.line, [
    [0, 0, 0],
    [0, 0, 0],
  ]);
});
test("單人攻守都能完成，電腦投球能暫停", () => {
  const m = create({ duo: false, random: () => 0.5 });
  waitFor(m, "flight");
  m.paused = true;
  const before = JSON.stringify(m);
  for (let i = 0; i < 80; i++) {
    m.step();
    m.action(0, 0);
    m.aimAt(0, 1);
  }
  assert.equal(before, JSON.stringify(m));
  m.paused = false;
  while (m.time < m.pitch.target - 1) m.step();
  m.action(0, 1);
  waitFor(m, "call");
  assert.equal(m.report, "全壘打");
  waitFor(m, "change", 3200);
  waitFor(m, "ready");
  assert.equal(m.cpuBat, true);
  for (let i = 0; i < 3; i++) {
    pitch(m, { lane: -2 });
    if (i < 2) waitFor(m, "ready");
  }
  assert.equal(m.balls, 3);
});
test("1、3、6、9 局皆可完整結算，逐局得分與總分相等", () => {
  for (const innings of [1, 3, 6, 9]) {
    const m = create({ innings });
    pitch(m, { type: 1, power: true, offset: 0 });
    waitFor(m, "ready");
    for (let i = 0; i < innings * 6; i++) {
      strikeOut(m);
      waitFor(m, i === innings * 6 - 1 ? "end" : "ready");
    }
    assert.equal(m.inning, innings);
    assert.equal(m.winner, 0);
    assert.deepEqual(m.scores, [1, 0]);
    assert.deepEqual(
      m.line.map((a) => a.reduce((sum, n) => sum + n, 0)),
      m.scores,
    );
  }
});
