"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const paths = {
    sound:
      '<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    play: '<path fill="currentColor" stroke="none" d="M4 2l16 10L4 22z"/>',
    pause: '<path d="M7 4v16M17 4v16" stroke-width="5"/>',
    trophy:
      '<path d="M7 3h10v7a5 5 0 0 1-10 0zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 3v4m-5 2h10"/>',
    players:
      '<path d="M4 4h7v7H4zM2 20v-5h2v-2h7v2h2v5zm12-15h5v6h-5m1 3h4v2h2v4h-5"/>',
    flag: '<path d="M5 21V3h13l-3 4 3 4H5"/>',
    gamepad:
      '<path d="M7 6h10c3 0 4 2 5 9 1 5-2 5-5 1H7c-3 4-6 4-5-1 1-7 2-9 5-9zm0 3v5m-2.5-2.5h5m5-1h.2m3 2h.2"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
  };
  const icon = (el, name) => {
    el.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      paths[name] +
      "</svg>";
  };
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => icon(el, el.dataset.icon));
  const stamp = $("brand-icon").getContext("2d");
  const logo = [
    "      gggg              ",
    "    gggggg  GGGGGG      ",
    "   gg   gGGGGGGGGGGG    ",
    "        gGGG    GGGG    ",
    "  GGGGGGGGGgg     GG    ",
    " GGGGGGGGgGGgg     G    ",
    " GGG  GG t  Ggg         ",
    " GG  GG  t   GGg        ",
    " G  GG   tt   GG        ",
    "    G    tt    G    y   ",
    "         tt      yyyyy  ",
    "         tt      yyyyy  ",
    "         tt       yyy   ",
    "          tt            ",
    "          tt            ",
    "          ttt           ",
    "       yyytttyyyy       ",
    "    yyyyyyyyyyyyyyyy    ",
    "   wwwyyyyyyyyyyyywww   ",
    "  wwwwwwwwwwwwwwwwwwww  ",
    "     www   www   www    ",
  ];
  const colors = {
    g: "#469885",
    G: "#80e8c8",
    t: "#dbb877",
    y: "#ffd571",
    w: "#64c8bd",
  };
  logo.forEach((row, y) =>
    [...row].forEach((k, x) => {
      if (colors[k]) {
        stamp.fillStyle = colors[k];
        stamp.fillRect(x, y + 1, 1, 1);
      }
    }),
  );
  const people = [
    ["喵布布", "#384236", "#8a8e44"],
    ["小鯨", "#263e55", "#5189a2"],
    ["企鵝妹", "#4a3847", "#997287"],
    ["阿哲", "#514233", "#9e8151"],
    ["小宇", "#373d53", "#7182a6"],
    ["小白", "#33494a", "#7d9a94"],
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
  let selected = clamp(parseInt(read("player", "0"), 10) || 0, 0, 5);
  let edition = read("edition", "1") === "3" ? 3 : 1;
  const recordKey = () => edition === 3 ? "recordIII" : "record";
  let record = Math.max(0, Number(read(recordKey(), "0")) || 0),
    sound = read("sound", "on") !== "off";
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
  const digits = (num) => String(Math.max(0, Math.floor(num))).padStart(6, "0");
  $("record").textContent = digits(record);
  const roundSelect = $("round-select");
  const autoScope = $("auto-scope");
  game.autoAdvance = read("autoScope", "continuous") !== "single";
  autoScope.value = game.autoAdvance ? "continuous" : "single";
  autoScope.onchange = () => {
    game.autoAdvance = autoScope.value === "continuous";
    save("autoScope", autoScope.value);
    if (game.mode === "won") $("overlay-main").textContent = winButtonText();
  };
  const perIsland = () => edition === 3 ? 6 : 4;
  function roundOptions(names, count) {
    const list = document.createDocumentFragment();
    let group;
    names.forEach((name, index) => {
    const area = Math.floor(index / count) + 1,
      round = (index % count) + 1;
    if (round === 1) {
      group = document.createElement("optgroup");
      group.label = "第 " + area + " 區";
      list.append(group);
    }
    group.append(new Option("AREA " + area + "-" + round + "　" + name, index));
    });
    return list;
  }
  const menus = {
    1: roundOptions(IslandRounds.map(r => r[2]),4),
    3: roundOptions(ThirdRounds.map(r => ThirdBiomes[r[0]][0]),6),
  };
  const lastStage = {1:"0",3:"0"};
  roundSelect.onchange = () => {
    $("area-readout").textContent =
      (edition === 3 ? "III · AREA " : "AREA ") +
      (Math.floor(roundSelect.selectedIndex / perIsland()) + 1) +
      "-" +
      ((roundSelect.selectedIndex % perIsland()) + 1);
  };
  const stock = Object.fromEntries(Object.keys(ThirdGear).map(kind => [
    kind, clamp(parseInt(read("stockIII." + kind, "0"), 10) || 0, 0, 99),
  ]));
  function updateGear() {
    for (const [slot,kinds] of [["weapon",["axe","boomerang"]],["mount",["magma","frost","wing","fin","horn"]]]) {
      const menu = $("gear-"+slot), previous = menu.value;
      menu.replaceChildren(new Option("不攜帶",""));
      for (const kind of kinds) {
        const option = new Option(ThirdGear[kind]+" × "+stock[kind],kind);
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
    updateGear();
  }
  $("edition-one").onclick = () => showEdition(1);
  $("edition-three").onclick = () => showEdition(3);
  showEdition(edition);
  function updateSound() {
    const btn = $("sound-button");
    btn.setAttribute("aria-pressed", String(sound));
    btn.setAttribute("aria-label", sound ? "關閉音效" : "開啟音效");
    btn.querySelector("span").textContent = sound ? "音效開啟" : "音效關閉";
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
  people.forEach(([name, toneColor, glow], id) => {
    const b = document.createElement("button");
    b.className = "character";
    b.style.setProperty("--tone", toneColor);
    b.style.setProperty("--glow", glow);
    b.setAttribute("aria-label", "選擇" + name);
    b.innerHTML =
      '<span class="portrait"><span class="slot">0' +
      (id + 1) +
      '</span><img src="assets/player-' +
      id +
      '-0.png" alt=""><span class="check" aria-hidden="true">✓</span></span><span class="character-name">' +
      name +
      "</span>";
    b.onclick = () => {
      choose(id);
      wakeAudio();
      tone(535 + id * 45, 0.07, "triangle", 0.05);
    };
    b.onkeydown = (e) => {
      if (
        !["ArrowLeft", "ArrowRight"].includes(e.code) ||
        game.mode !== "lobby"
      )
        return;
      e.preventDefault();
      const next = (id + (e.code === "ArrowRight" ? 1 : 5)) % 6;
      choose(next);
      roster.children[next].focus();
    };
    roster.appendChild(b);
  });
  function choose(id) {
    selected = id;
    save("player", id);
    [...roster.children].forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === id)),
    );
    $("selected-name").textContent = people[id][0];
    $("life-icon").src = "assets/player-" + id + "-0.png";
    if (game.mode !== "lobby") {
      game.character = id;
      renderer.draw(game);
    }
  }
  choose(selected);
  const energy = $("energy");
  for (let i = 0; i < 16; i++) energy.appendChild(document.createElement("b"));
  let lastHud = "";
  function showHud() {
    const ticks = Math.ceil(game.p.energy),
      area =
        (edition === 3 ? "III · AREA " : "AREA ") +
        game.level.code +
        " · " +
        (game.bonus ? "BONUS" : game.checkpoint + 1 + "/4");
    const boss = game.world.boss;
    const banner = game.t < 1.6 && game.mode === "play" && !game.bonus;
    const showBoss = boss?.active && boss.hp > 0 && game.mode === "play";
    const snapshot = [
      ticks,
      game.score,
      game.lives,
      area,
      banner,
      showBoss,
      boss?.hp,
    ].join(",");
    if (lastHud === snapshot) return;
    lastHud = snapshot;
    $("lives").textContent = "× " + game.lives;
    $("score").textContent = digits(game.score);
    energy.setAttribute("aria-valuenow", ticks);
    [...energy.children].forEach((b, i) =>
      b.classList.toggle("empty", i >= ticks),
    );
    $("area-readout").textContent = area;
    $("round-banner").hidden = !banner;
    if (banner)
      $("round-banner").textContent =
        "AREA " + game.level.code + "　" + game.level.name;
    $("guardian-hud").hidden = !showBoss;
    if (showBoss) {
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
    $("overlay-kicker").textContent = kicker;
    $("overlay-title").textContent = title;
    $("overlay-detail").textContent = detail;
    $("overlay-main").textContent = button;
    $("overlay").hidden = false;
    $("pause").hidden = true;
    $("overlay-main").focus({ preventScroll: true });
  }
  function singleRoundAutoPlay() {
    return game.autoPlay && !game.autoAdvance;
  }
  function winButtonText() {
    if (singleRoundAutoPlay()) return "重玩本關";
    if (game.finalRound) return "重新冒險";
    const next = game.level.index + 1;
    return "前往 " + (Math.floor(next / perIsland()) + 1) + "-" + ((next % perIsland()) + 1);
  }
  function onEvent(e) {
    fx(e);
    if (e === "play") {
      $("overlay").hidden = true;
      $("overlay").classList.remove("ending");
      $("game").setAttribute(
        "aria-label",
        "AREA " + game.level.code + " " + game.level.name,
      );
      $("pause").hidden = false;
      $("cabinet-status").textContent = "遊玩中";
      lastHud = "";
      showHud();
    }
    if (e === "paused") {
      setOverlay(
        "PAUSED",
        "遊戲暫停",
        "AREA " + game.level.code + " ／ 第 " + (game.checkpoint + 1) + " 路段",
        "繼續冒險",
      );
      $("cabinet-status").textContent = "已暫停";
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
        (ending && edition === 3 ? "飛碟墜落，島上的夥伴自由了！　" : "") + people[selected][0] +
          "　／　" +
          digits(game.score) +
          " 分　／　水果 " +
          game.fruit +
          " 個",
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
  function bankThirdGear() {
    if (edition !== 3 || game.mode !== "won" || game.world.gearBanked) return;
    for (const kind of [game.p.weapon,game.p.mount]) {
      if (Object.hasOwn(stock,kind)) changeStock(kind,1);
    }
    game.world.gearBanked = true;
    updateGear();
  }
  let frame = 0,
    previous = 0,
    accumulator = 0;
  function animate(now) {
    if (game.mode === "lobby") return;
    accumulator += Math.min(0.12, (now - previous) / 1000);
    previous = now;
    while (accumulator >= 1 / 60) {
      game.advance(1 / 60);
      accumulator -= 1 / 60;
    }
    renderer.draw(game);
    showHud();
    music();
    frame = requestAnimationFrame(animate);
  }
  async function start() {
    const ticket = ++generation;
    wakeAudio();
    $("start").disabled = true;
    try {
      await renderer.ready;
    } catch {
      $("cabinet-status").textContent = "圖片讀取失敗，請重新整理";
      return;
    }
    if (ticket !== generation) return;
    cancelAnimationFrame(frame);
    $("cover").hidden = true;
    $("third-gear").hidden = true;
    $("game").hidden = false;
    $("hud").hidden = false;
    $("touch-pad").hidden = false;
    $("screen").classList.add("playing");
    renderer.resize(game);
    bankThirdGear();
    const gear = {};
    if (edition === 3) {
      for (const slot of ["weapon","mount"]) {
        const kind = $("gear-" + slot).value;
        if (stock[kind]) {
          gear[slot] = kind;
          changeStock(kind, -1);
        }
      }
      updateGear();
    }
    game.start(selected, Number(roundSelect.value), edition, gear);
    $("start").disabled = false;
    $("game").focus({ preventScroll: true });
    beat = 0;
    nextBeat = 0;
    previous = performance.now();
    accumulator = 0;
    renderer.draw(game);
    frame = requestAnimationFrame(animate);
    if ($("cabinet").getBoundingClientRect().top < 0)
      $("cabinet").scrollIntoView({ block: "start" });
  }
  function lobby() {
    generation++;
    storeRecord();
    bankThirdGear();
    cancelAnimationFrame(frame);
    game.mode = "lobby";
    game.keys = keysAtRest();
    $("cover").hidden = false;
    $("third-gear").hidden = edition !== 3;
    $("overlay").hidden = true;
    $("game").hidden = true;
    $("hud").hidden = true;
    $("touch-pad").hidden = true;
    $("screen").classList.remove("playing");
    $("cabinet-status").textContent = "準備就緒";
    $("round-banner").hidden = true;
    $("guardian-hud").hidden = true;
    roundSelect.value = String(game.level.index);
    roundSelect.onchange();
    $("start").disabled = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $("cabinet").classList.remove("expanded");
    $("start").focus({ preventScroll: true });
  }
  $("start").onclick = start;
  $("to-lobby").onclick = lobby;
  $("pause").onclick = () => game.pause();
  $("full-button").setAttribute("aria-label", "切換全螢幕");
  $("full-button").onclick = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if ($("cabinet").classList.contains("expanded")) {
      $("cabinet").classList.remove("expanded");
      return;
    }
    try {
      await $("cabinet").requestFullscreen();
    } catch {
      $("cabinet").classList.add("expanded");
    }
  };
  $("exit-full").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else $("cabinet").classList.remove("expanded");
  };
  new ResizeObserver(() => {
    if (game.mode !== "lobby") {
      renderer.resize(game);
      renderer.draw(game);
    }
  }).observe($("screen"));
  const guide = $("guide");
  $("help-button").onclick = () => {
    if (game.mode === "play") game.pause();
    guide.showModal();
  };
  $("close-guide").onclick = $("guide-ok").onclick = () => guide.close();
  guide.onclick = (e) => {
    if (e.target === guide) {
      const r = guide.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        guide.close();
    }
  };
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
  const held = new Set();
  function toggleAutoPlay(enabled) {
    held.clear();
    game.setAutoPlay(enabled);
    $("auto-play").setAttribute("aria-pressed", String(enabled));
    if (game.mode === "won") $("overlay-main").textContent = winButtonText();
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
  function takeControl() {
    if (game.mode === "play" && game.autoPlay) toggleAutoPlay(false);
  }
  function clearInput() {
    held.clear();
    game.keys = keysAtRest();
  }
  window.addEventListener("keydown", (e) => {
    if (
      guide.open ||
      e.target === autoScope ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    ) return;
    if (e.code === "Escape" && $("cabinet").classList.contains("expanded")) {
      $("cabinet").classList.remove("expanded");
    }
    if (
      ["KeyP", "Escape"].includes(e.code) &&
      ["play", "paused"].includes(game.mode)
    ) {
      e.preventDefault();
      if (!e.repeat) {
        clearInput();
        game.pause();
      }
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
    if (e.code === "Space" && e.target.closest?.(".mode-switch")) return;
    e.preventDefault();
    if (!e.repeat) {
      takeControl();
      held.add(e.code);
      game.press(action);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!held.delete(e.code)) return;
    const action = mappings[e.code];
    if (action && ![...held].some((k) => mappings[k] === action))
      game.release(action);
  });
  document.querySelectorAll("[data-hold]").forEach((b) => {
    const key = b.dataset.hold;
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      takeControl();
      game.press(key);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        () => {
          if (!game.autoPlay) game.release(key);
        };
  });
  function autoPause() {
    clearInput();
    if (game.mode === "play") game.pause();
  }
  window.addEventListener("blur", autoPause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) autoPause();
  });
  renderer.ready.catch(() => {
    $("cabinet-status").textContent = "圖片讀取失敗，請重新整理";
  });
})();
