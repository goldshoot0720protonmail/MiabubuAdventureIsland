"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  // Icons share a 16-pixel grid with the menu controls.
  const paths = {
    sound: '<path d="M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zm9-1h1v1h1v4h-1v1H9zM11 2h2v1h1v2h1v6h-1v2h-1v1h-2v-2h1v-2h1V6h-1V4h-1z"/>',
    mute: '<path d="M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zm9-1h2v1h1v1h1V6h1V5h2v2h-1v2h1v2h-2v-1h-1V9h-1v1h-1v1H9V9h1V7H9z"/>',
    expand: '<path d="M1 1h5v2H3v3H1zm9 0h5v5h-2V3h-3zM1 10h2v3h3v2H1zm12 0h2v5h-5v-2h3z"/>',
    shrink: '<path d="M4 1h2v5H1V4h3zm6 0h2v3h3v2h-5zM1 10h5v5H4v-3H1zm9 0h5v2h-3v3h-2z"/>',
    play: '<path d="M3 1h2v1h2v1h1v1h2v1h1v1h2v1h1v2h-1v1h-2v1h-1v1H8v1H7v1H5v1H3z"/>',
    pause: '<path d="M3 2h4v12H3zm6 0h4v12H9z"/>',
    down: '<path d="M1 5h3v1h2v2h4V6h2V5h3v2h-2v2h-2v2H9v1H7v-1H5V9H3V7H1z"/>',
    close: '<path d="M2 2h2v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h2v2h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H2v-2h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2z"/>',
    spark: '<path fill="#ffb546" d="M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z"/><path fill="#fffaaf" d="M7 3h2v4h4v2H9v3H7V9H3V7h4z"/>',
    book: '<path fill-rule="evenodd" d="M0 2h6v1h4V2h6v11h-6v1H6v-1H0zm2 2v7h4v1h1V5H6V4zm12 0h-4v1H9v7h1v-1h4z"/>',
    trophy: '<path fill="#ffae32" d="M3 1h10v2h3v5h-1v1h-3v1h-2v1H9v2h3v2H4v-2h3v-2H6v-1H4V9H1V8H0V3h3z"/><path fill="#fff078" d="M3 1h10v1H3zM0 3h4v1H1v3H0zm12 0h4v4h-1V4h-3zM4 3h7v4h-1v2H6V8H5V7H4zm1 10h6v1H5z"/><path fill="#332549" d="M1 4h2v3H1zm12 0h2v3h-2z"/><path fill="#fffce0" d="M5 3h2v3H5z"/><path fill="#d96c36" d="M5 9h6v1H5zM3 15h10v1H3z"/>',
    gamepad: '<path fill="#8973d6" d="M3 3h3v1h4V3h3v1h1v1h1v3h1v5h-1v1h-3v-1h-1v-1h-1v-1H6v1H5v1H4v1H1v-1H0V8h1V5h1V4h1z"/><path fill="#cbbaff" d="M2 5h12v2h1v5h-2v-1h-1v-1H4v1H3v1H1V7h1z"/><path fill="#fff2ff" d="M3 3h3v1h4V3h3v1h1v1H2V4h1z"/><path fill="#342758" d="M4 6h1v1h1v1H5v1H4V8H3V7h1z"/><path fill="#ed467d" d="M11 6h2v2h-2z"/><path fill="#ffbb3e" d="M9 8h2v2H9z"/>',
    players: '<path fill="#8876e3" d="M11 3h3v1h1v4h-1v1h-3V8h-1V4h1zm0 7h4v1h1v3h-5z"/><path fill="#ebdbff" d="M3 2h4v1h1v5H7v1H3V8H2V3h1zM2 10h6v1h2v3H0v-3h2z"/><path fill="#b499ff" d="M6 3h2v5H7v1H3V8h2V7h1zm1 8h3v3H7z"/>',
    bot: '<path fill="#6ba5f0" d="M7 1h2v3h4v2h2v6h-2v2H3v-2H1V6h2V4h4z"/><path fill="#9ae7ff" d="M6 1h4v2H6zM3 5h10v8H3z"/><path fill="#34285f" d="M4 7h8v4H4z"/><path fill="#b6fbff" d="M5 8h2v2H5zm4 0h2v2H9z"/>',
    shield: '<path fill="#ef628f" d="M7 1h2v1h3v1h3v6h-1v2h-2v2h-2v1H9v1H7v-1H6v-1H4v-2H2V9H1V3h3V2h3z"/><path fill="#ffa5b6" d="M7 1h2v1h3v1h3v2h-3V4H9V3H7v1H5v1H3v5H2V9H1V3h3V2h3z"/><path fill="#b84276" d="M8 4h2v1h3v4h-1v1h-1v1h-1v1H8z"/><path fill="#fff2e2" d="M7 5h2v2h2v2H9v2H7V9H5V7h2z"/>',
    bag: '<path fill="#ffbf66" d="M5 2h6v2h2v2h1v8H2V6h1V4h2z"/><path fill="#995644" d="M6 3h4v1H6zM4 8h8v1H4zm0 3h8v2H4z"/><path fill="#ffef9c" d="M7 7h2v3H7z"/>',
  };
  function icon(el, name) {
    el.innerHTML =
      '<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges">' +
      paths[name] + "</svg>";
  }
  document.querySelectorAll("[data-icon]").forEach((el) => icon(el, el.dataset.icon));

  const stamp = $("brand-icon").getContext("2d");
  const logo = [
    "   kkk              kkk   ",
    "  kwwwk            koook  ",
    "  kwgggk          koooak  ",
    "  kwpgggkkkkkkkkkkoopoak  ",
    "  kwppgggggoooaooooppoak  ",
    "  kwpppgggwoooaooopppwak  ",
    "  kwpppgggwoooaooopppwak  ",
    "  kwwggggwwwwooooooowwwk  ",
    " kwwwwggwwwwwwooooowwwwwk ",
    " kwwwwwwwwwwwwwwwwwwwwwwk ",
    "kwwwwwkkkwwwwwwwwkkkwwwwwk",
    "kwwwwwkwkwwwwwwwwkwkwwwwwk",
    "kwwwwwklkwwwwwwwwklkwwwwwk",
    "kwwpppkkkwwwkkwwwkkkpppwwk",
    "kwwpppwwwwwwwwwwwwwwpppwwk",
    " kwwwwwwwwkwwwwkwwwwwwwwk ",
    " kbbwwwwwwwkkkkwwwwwwwbbk ",
    "  kbbbwwwwwkppkwwwwwbbbk  ",
    "   kkbbbwwwwkkwwwwbbbkk   ",
    "     kkbbbbbbbbbbbbkk     ",
    "       kkkkkkkkkkkk       ",
  ];
  const colors = {
    k: "#0d091f", g: "#433950", w: "#fffce3", b: "#d2c1db", p: "#fa9397",
    o: "#ff9e3e", a: "#e37340", l: "#7fb444",
  };
  logo.forEach((row, y) => {
    [...row].forEach((key, x) => {
      if (!colors[key]) return;
      stamp.fillStyle = colors[key];
      stamp.fillRect(x, y, 1, 1);
    });
  });
  const people = [
    ["喵布布", "#f3a849", "forest"],
    ["小鯨", "#529aff", "coast"],
    ["企鵝妹", "#f178aa", "ice"],
    ["阿哲", "#fa8855", "sunset"],
    ["小宇", "#a283fc", "cliffs"],
    ["小白", "#4ad6c8", "jungle"],
  ];
  const read = (name, fallback) => {
    try {
      return localStorage.getItem("miabubu." + name) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const save = (name, value) => {
    try {
      localStorage.setItem("miabubu." + name, String(value));
    } catch {
      /* Storage is optional for local play. */
    }
  };
  let selected = clamp(parseInt(read("player", "0"), 10) || 0, 0, people.length - 1);
  let edition = read("edition", "1") === "3" ? 3 : 1;
  const recordKey = () => edition === 3 ? "recordIII" : "record";
  let record = 0;
  let sound = read("sound", "on") !== "off";
  let audio,
    beat = 0,
    nextBeat = 0,
    generation = 0;
  function wakeAudio() {
    if (!sound) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch {
      /* Play remains available without an audio device. */
    }
  }
  function tone(
    hz,
    length = 0.09,
    type = "square",
    volume = 0.028,
    delay = 0,
    end = hz,
  ) {
    if (!audio || !sound || audio.state !== "running") return;
    const o = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(end, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(gain);
    gain.connect(audio.destination);
    o.start(at);
    o.stop(at + length + 0.015);
  }
  function fx(e) {
    if (e === "fruit") {
      tone(760, 0.065);
      tone(1110, 0.085, "square", 0.021, 0.055);
    }
    if (e === "jump" || e === "spring")
      tone(
        240,
        e === "jump" ? 0.13 : 0.24,
        "square",
        0.025,
        0,
        e === "jump" ? 560 : 920,
      );
    if (e === "throw") tone(400, 0.065, "triangle", 0.04, 0, 130);
    if (e === "hit" || e === "crack") tone(145, 0.09, "sawtooth", 0.021, 0, 60);
    if (["power", "secret", "won", "checkpoint"].includes(e))
      [523, 659, 784, 1046].forEach((n, i) =>
        tone(n, 0.1, "square", 0.024, i * 0.075),
      );
    if (e === "die") tone(280, 0.45, "triangle", 0.07, 0, 60);
  }
  const melody = [
    72, 0, 76, 79, 0, 76, 74, 72, 69, 0, 72, 76, 0, 74, 72, 0, 74, 0, 77, 81, 0,
    77, 76, 74, 71, 0, 74, 77, 76, 74, 72, 0,
  ];
  function music() {
    if (
      !sound ||
      !audio ||
      audio.currentTime < nextBeat ||
      game.mode !== "play"
    )
      return;
    const n = melody[beat % melody.length];
    if (n) tone(440 * 2 ** ((n - 69) / 12), 0.1, "triangle", 0.029);
    if (beat % 4 === 0)
      tone(
        [131, 110, 147, 98][Math.floor(beat / 8) % 4],
        0.17,
        "triangle",
        0.045,
      );
    beat++;
    nextBeat = audio.currentTime + 0.155;
  }
  const game = new IslandGame(onEvent),
    renderer = new IslandRenderer($("game"));
  const cabinet = $("cabinet");
  const digits = (num) => String(Math.max(0, Math.floor(num))).padStart(6, "0");
  const roundSelect = $("round-select");
  const autoScope = $("auto-scope");
  game.autoAdvance = read("autoScope", "continuous") !== "single";
  autoScope.value = game.autoAdvance ? "continuous" : "single";
  autoScope.onchange = () => {
    game.autoAdvance = autoScope.value === "continuous";
    save("autoScope", autoScope.value);
    updateWinAction();
  };
  function roundOptions(stages) {
    const list = document.createDocumentFragment();
    let group;
    for (const { area, round, code, name, index } of stages) {
      if (round === 1) {
        group = document.createElement("optgroup");
        group.label = "第 " + area + " 區";
        list.append(group);
      }
      group.append(new Option(code + "　" + name, index));
    }
    return list;
  }
  const menus = {
    1: roundOptions(campaigns[1].stages),
    3: roundOptions(campaigns[3].stages),
  };
  const lastStage = { 1: "0", 3: "0" };
  roundSelect.onchange = () => {
    const { code, name, theme } = campaigns[edition].stages[roundSelect.value];
    $("stage-code").textContent = code;
    $("stage-name").textContent = name;
    $("preview").style.backgroundImage = 'url("assets/' + theme + '.webp")';
  };
  const stock = Object.fromEntries(
    Object.keys(ThirdGear).map((kind) => [
      kind,
      clamp(parseInt(read("stockIII." + kind, "0"), 10) || 0, 0, 99),
    ]),
  );
  function updateGear() {
    for (const [slot, kinds] of Object.entries(gearSlots)) {
      const menu = $("gear-" + slot);
      const previous = menu.value;
      menu.replaceChildren(new Option("不攜帶", ""));
      for (const kind of kinds) {
        const option = new Option(ThirdGear[kind] + " × " + stock[kind], kind);
        option.disabled = !stock[kind];
        menu.append(option);
      }
      menu.value = stock[previous] ? previous : "";
    }
  }
  function changeStock(kind, delta) {
    stock[kind] = clamp(stock[kind] + delta, 0, 99);
    save("stockIII." + kind, stock[kind]);
  }
  function takeGear() {
    const gear = {};
    if (edition !== 3) return gear;
    for (const slot of Object.keys(gearSlots)) {
      const kind = $("gear-" + slot).value;
      if (!stock[kind]) continue;
      gear[slot] = kind;
      changeStock(kind, -1);
    }
    updateGear();
    return gear;
  }
  const bankedWorlds = new WeakSet();
  function bankThirdGear() {
    if (edition !== 3 || game.mode !== "won" || bankedWorlds.has(game.world)) return;
    for (const slot of Object.keys(gearSlots)) {
      const kind = game.p[slot];
      if (gearSlots[slot].includes(kind)) changeStock(kind, 1);
    }
    bankedWorlds.add(game.world);
    updateGear();
  }
  function showEdition(value) {
    if (game.mode !== "lobby") return;
    if (roundSelect.options.length) lastStage[edition] = roundSelect.value;
    edition = value;
    save("edition", edition);
    generation++;
    $("start").disabled = false;
    const third = edition === 3;
    $("edition-one").setAttribute("aria-pressed", String(!third));
    $("edition-three").setAttribute("aria-pressed", String(third));
    $("edition-mark").hidden = $("guide-third").hidden = $("third-gear").hidden = !third;
    $("guide-first").hidden = third;
    $("cover").classList.toggle("third", third);
    roundSelect.replaceChildren(menus[edition].cloneNode(true));
    roundSelect.value = lastStage[edition];
    roundSelect.onchange();
    record = Math.max(0, Number(read(recordKey(), "0")) || 0);
    $("record").textContent = digits(record);
    if (third) updateGear();
  }
  $("edition-one").onclick = () => showEdition(1);
  $("edition-three").onclick = () => showEdition(3);
  showEdition(edition);
  function updateSound() {
    const btn = $("sound-button");
    btn.setAttribute("aria-pressed", String(sound));
    btn.setAttribute("aria-label", sound ? "關閉音效" : "開啟音效");
    btn.title = sound ? "關閉音效" : "開啟音效";
    icon(btn.querySelector("i"), sound ? "sound" : "mute");
  }
  updateSound();
  $("sound-button").onclick = () => {
    sound = !sound;
    save("sound", sound ? "on" : "off");
    updateSound();
    if (sound) {
      wakeAudio();
      tone(660);
    } else audio?.suspend().catch(() => {});
  };
  const roster = $("roster");
  people.forEach(([name, color, scene], id) => {
    const b = document.createElement("button");
    b.className = "character";
    b.style.setProperty("--tone", color);
    b.style.setProperty("--scene", 'url("assets/' + scene + '.webp")');
    b.setAttribute("aria-label", "選擇" + name);
    b.innerHTML = `
      <span class="portrait"><img src="assets/player-${id}-0.png" alt="" /></span>
      <span class="character-name">${name}</span>
      <span class="player-tag mono" aria-hidden="true">1P</span>`;
    b.onclick = () => {
      choose(id);
      wakeAudio();
      tone(535 + id * 45, 0.07, "triangle", 0.05);
    };
    roster.appendChild(b);
  });
  function choose(id) {
    selected = id;
    save("player", id);
    [...roster.children].forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === id)),
    );
    $("life-icon").src = "assets/player-" + id + "-0.png";
    if (game.mode !== "lobby") {
      game.character = id;
      renderer.draw(game);
    }
  }
  choose(selected);
  const energy = $("energy");
  const bars = Array.from(
    { length: Number(energy.getAttribute("aria-valuemax")) },
    () => energy.appendChild(document.createElement("b")),
  );
  let hud = {};
  function showHud() {
    const { level, score, lives, bonus, checkpoint } = game;
    if (hud.lives !== lives) {
      hud.lives = lives;
      $("lives").textContent = "× " + lives;
    }
    if (hud.score !== score) {
      hud.score = score;
      $("score").textContent = digits(score);
    }
    const ticks = Math.ceil(game.p.energy);
    if (hud.ticks !== ticks) {
      hud.ticks = ticks;
      energy.setAttribute("aria-valuenow", ticks);
      bars.forEach((bar, i) => bar.classList.toggle("empty", i >= ticks));
    }
    if (hud.checkpoint !== checkpoint || hud.bonus !== bonus) {
      hud.checkpoint = checkpoint;
      hud.bonus = bonus;
      const section = bonus ? "BONUS" : (checkpoint + 1) + "/" + level.checkpoints.length;
      $("area-readout").textContent =
        (edition === 3 ? "III · AREA " : "AREA ") + level.code + " · " + section;
    }
    const playing = game.mode === "play";
    const banner = playing && game.t < 1.6 && !bonus;
    if (hud.banner !== banner) {
      hud.banner = banner;
      $("round-banner").hidden = !banner;
      if (banner) $("round-banner").textContent = "AREA " + level.code + "　" + level.name;
    }
    const boss = game.world.boss;
    const visible = playing && !!boss?.active && boss.hp > 0;
    if (hud.bossVisible !== visible) {
      hud.bossVisible = visible;
      $("guardian-hud").hidden = !visible;
    }
    if (visible && (hud.bossName !== boss.name || hud.hp !== boss.hp)) {
      hud.bossName = boss.name;
      hud.hp = boss.hp;
      $("guardian-name").textContent = boss.name;
      $("guardian-hp").max = boss.maxHp;
      $("guardian-hp").value = boss.hp;
    }
  }
  function storeRecord() {
    if (!game.usedAssistance && game.score > record) {
      record = game.score;
      save(recordKey(), record);
      $("record").textContent = digits(record);
    }
  }
  function setOverlay(kicker, title, detail, button) {
    held.clear();
    $("overlay-kicker").textContent = kicker;
    $("overlay-title").textContent = title;
    $("overlay-detail").textContent = detail;
    $("overlay-main").textContent = button;
    $("overlay").hidden = false;
    $("hud").hidden = true;
    $("overlay-main").focus({ preventScroll: true });
  }
  function singleRoundAutoPlay() {
    return game.autoPlay && !game.autoAdvance;
  }
  function winButtonText() {
    if (singleRoundAutoPlay()) return "重玩本關";
    if (game.finalRound) return "重新冒險";
    return "前往 " + game.nextStage.code;
  }
  function updateWinAction() {
    if (game.mode !== "won") return;
    $("overlay-main").textContent = winButtonText();
    syncLoop();
  }
  function resultDetail(ending) {
    const summary = [
      people[selected][0],
      digits(game.score) + " 分",
      "水果 " + game.fruit + " 個",
    ].join(" ／ ");
    return ending && edition === 3
      ? "飛碟墜落，島上的夥伴自由了！\n" + summary
      : summary;
  }
  function onEvent(e) {
    fx(e);
    if (e === "play") {
      held.clear();
      $("overlay").hidden = true;
      $("overlay").classList.remove("ending");
      $("game").setAttribute(
        "aria-label",
        "AREA " + game.level.code + " " + game.level.name,
      );
      $("hud").hidden = false;
      $("cabinet-status").textContent = "遊玩中";
      hud = {};
      showHud();
      syncLoop();
    }
    if (e === "paused") {
      setOverlay(
        "PAUSED",
        "遊戲暫停",
        "AREA " + game.level.code + " ／ 第 " + (game.checkpoint + 1) + " 路段",
        "繼續冒險",
      );
      $("cabinet-status").textContent = "已暫停";
      showHud();
      syncLoop();
    }
    if (e === "won" || e === "over") {
      storeRecord();
      const won = e === "won";
      const ending = won && game.finalRound;
      if (ending) bankThirdGear();
      $("overlay").classList.toggle("ending", ending);
      setOverlay(
        ending ? "ADVENTURE COMPLETE" : won ? "STAGE CLEAR" : "GAME OVER",
        ending
          ? (edition === 3 ? "三代八島全破！" : "冒險島全破！")
          : won
            ? (edition === 3 ? "三代 " : "第 ") + game.level.code + " 關通關！"
            : "冒險結束",
        resultDetail(ending),
        won
          ? winButtonText()
          : game.hasBee
            ? "從路標繼續"
            : "重玩本關",
      );
      $("cabinet-status").textContent = won ? "通關完成" : "遊戲結束";
    }
    if (e === "die")
      $("cabinet-status").textContent = game.lives ? "回到路標" : "遊戲結束";
  }
  $("overlay-main").onclick = () => {
    wakeAudio();
    if (game.mode === "paused") {
      game.pause();
      $("game").focus({ preventScroll: true });
    } else if (
      game.mode === "won" &&
      !game.finalRound &&
      !singleRoundAutoPlay()
    ) {
      game.nextRound();
      $("game").focus({ preventScroll: true });
    } else if (game.mode === "over" && game.hasBee) {
      game.lives = 3;
      game.spawn();
    } else {
      roundSelect.value =
        game.mode === "won" && !singleRoundAutoPlay()
          ? "0"
          : String(game.level.index);
      start();
    }
  };
  const step = simulationStep;
  let frame = null,
    previous = 0,
    accumulator = 0;
  function running() {
    return !document.hidden &&
      (game.mode === "play" || game.mode === "dying" || game.autoAdvancing);
  }
  function syncLoop() {
    if (!running()) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    } else if (frame === null) {
      previous = performance.now();
      accumulator = 0;
      frame = requestAnimationFrame(animate);
    }
  }
  function animate(now) {
    accumulator += clamp((now - previous) / 1000, 0, 0.12);
    previous = now;
    const waiting = game.mode === "won";
    const stepped = accumulator >= step;
    while (accumulator >= step) {
      game.advance(step);
      accumulator -= step;
    }
    // The stage-clear timer runs over a still image. High-refresh screens
    // likewise need no new drawing between simulation ticks.
    if (stepped && !(waiting && game.mode === "won")) {
      renderer.draw(game);
      showHud();
      music();
    }
    frame = running() ? requestAnimationFrame(animate) : null;
  }
  async function start() {
    const ticket = ++generation;
    wakeAudio();
    $("start").disabled = true;
    try {
      await renderer.ready;
    } catch {
      $("load-error").hidden = false;
      return;
    }
    if (ticket !== generation) return;
    $("cover").hidden = true;
    $("third-gear").hidden = true;
    $("game").hidden = false;
    $("touch-pad").hidden = false;
    cabinet.classList.add("playing");
    renderer.resize(game);
    bankThirdGear();
    game.start(selected, Number(roundSelect.value), edition, takeGear());
    $("start").disabled = false;
    $("game").focus({ preventScroll: true });
    beat = 0;
    nextBeat = 0;
    renderer.draw(game);
    const screen = $("screen");
    const bounds = screen.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight)
      screen.scrollIntoView({ block: "start" });
  }
  function lobby() {
    generation++;
    storeRecord();
    bankThirdGear();
    game.mode = "lobby";
    syncLoop();
    game.resetControls();
    $("cover").hidden = false;
    $("third-gear").hidden = edition !== 3;
    $("overlay").hidden = true;
    $("game").hidden = true;
    $("hud").hidden = true;
    $("touch-pad").hidden = true;
    cabinet.classList.remove("playing");
    $("cabinet-status").textContent = "準備就緒";
    $("round-banner").hidden = true;
    $("guardian-hud").hidden = true;
    roundSelect.value = String(game.level.index);
    roundSelect.onchange();
    $("start").disabled = false;
    exitFull();
    $("start").focus();
  }
  $("start").onclick = start;
  $("to-lobby").onclick = lobby;
  $("pause").onclick = () => game.pause();
  function syncFull() {
    const expanded = !!document.fullscreenElement || cabinet.classList.contains("expanded");
    const button = $("full-button");
    button.title = expanded ? "離開全螢幕" : "全螢幕";
    button.setAttribute("aria-label", button.title);
    icon(button.querySelector("i"), expanded ? "shrink" : "expand");
  }
  function exitFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    cabinet.classList.remove("expanded");
    syncFull();
  }
  document.addEventListener("fullscreenchange", syncFull);
  $("full-button").onclick = async () => {
    if (document.fullscreenElement || cabinet.classList.contains("expanded"))
      return exitFull();
    try {
      await cabinet.requestFullscreen();
    } catch {
      cabinet.classList.add("expanded");
      syncFull();
    }
  };
  $("exit-full").onclick = exitFull;
  new ResizeObserver(() => {
    if (game.mode !== "lobby") {
      renderer.resize(game);
      renderer.draw(game);
    }
  }).observe($("screen"));
  const guide = $("guide"), gearDialog = $("gear-dialog");
  $("third-gear").onclick = () => gearDialog.showModal();
  $("help-button").onclick = () => {
    if (game.mode === "play") game.pause();
    guide.showModal();
  };
  $("close-guide").onclick = $("guide-ok").onclick = () => guide.close();
  for (const dialog of [guide, gearDialog]) {
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    };
  }
  const mappings = {
    ArrowRight: "right",
    KeyD: "right",
    ArrowLeft: "left",
    KeyA: "left",
    KeyZ: "jump",
    Space: "jump",
    ArrowUp: "jump",
    KeyW: "jump",
    KeyX: "attack",
    ShiftLeft: "attack",
    ShiftRight: "attack",
  };
  // Key codes are strings and pointer IDs are numbers. Either can hold the
  // same action until its last input source has been released.
  const held = new Map();
  function toggleAutoPlay(enabled) {
    held.clear();
    game.setAutoPlay(enabled);
    $("auto-play").setAttribute("aria-pressed", String(enabled));
    updateWinAction();
  }
  $("auto-play").onclick = (e) => {
    toggleAutoPlay(!game.autoPlay);
    if (game.mode === "play" && e.detail)
      $("game").focus({ preventScroll: true });
  };
  $("invincible").onclick = (e) => {
    game.setInvincible(!game.invincible);
    $("invincible").setAttribute("aria-pressed", String(game.invincible));
    if (game.mode === "play") {
      showHud();
      if (e.detail) $("game").focus({ preventScroll: true });
    }
  };
  function press(source, action) {
    if (game.mode !== "play") return;
    if (game.autoPlay) toggleAutoPlay(false);
    held.set(source, action);
    game.press(action);
  }
  function release(source) {
    const action = held.get(source);
    if (!held.delete(source)) return;
    for (const other of held.values()) if (other === action) return;
    game.release(action);
  }
  window.addEventListener("keydown", (e) => {
    if (
      guide.open ||
      e.target.closest?.("#games a") ||
      gearDialog.open ||
      e.target instanceof HTMLSelectElement ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    ) return;
    if (e.code === "Escape" && cabinet.classList.contains("expanded")) {
      exitFull();
      return;
    }
    if (game.mode === "lobby" && ["ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
      const from = e.target.closest(".character") || roster.children[selected];
      const direction = e.code === "ArrowRight" ? 1 : -1;
      const next = ([...roster.children].indexOf(from) + direction + people.length) % people.length;
      roster.children[next].click();
      roster.children[next].focus();
      return;
    }
    if (
      ["KeyP", "Escape"].includes(e.code) &&
      ["play", "paused"].includes(game.mode)
    ) {
      e.preventDefault();
      if (!e.repeat) game.pause();
      return;
    }
    if (
      game.mode === "lobby" &&
      e.code === "Enter" &&
      !e.repeat &&
      (e.target === document.body ||
        e.target === $("game") ||
        e.target.closest(".character[aria-pressed=true]"))
    ) {
      e.preventDefault();
      start();
      return;
    }
    const action = mappings[e.code];
    if (!action || game.mode !== "play") return;
    if (e.code === "Space" && e.target.closest("button")) return;
    e.preventDefault();
    if (!e.repeat) press(e.code, action);
  });
  window.addEventListener("keyup", (e) => release(e.code));
  document.querySelectorAll("[data-hold]").forEach((b) => {
    const key = b.dataset.hold;
    b.onpointerdown = (e) => {
      if (game.mode !== "play" || e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(e.pointerId, key);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture =
      (e) => release(e.pointerId);
  });
  function autoPause() {
    if (game.mode === "play") game.pause();
  }
  window.addEventListener("blur", autoPause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) autoPause();
    syncLoop();
  });
  renderer.ready.catch(() => {
    $("load-error").hidden = false;
  });
})();
