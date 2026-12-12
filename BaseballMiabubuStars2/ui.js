"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const { Match, teams, roster } = Stars;
  const root = $("arcade");
  const artwork = Diamond.view($("park"));
  const paths = {
    cup: "M6 4h12v6a6 6 0 1 1-12 0z M6 6H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 3v4m-5 1h10",
    sound: "M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m3-9q6 6 0 12",
    mute: "M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6",
    full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
    shrink: "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3",
    close: "M5 5l14 14m0-14L5 19",
    book: "M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zm10 1v14",
    play: "M6 3l14 9L6 21z",
    pause: "M5 4h4v16H5zm10 0h4v16h-4z",
  };
  function icon(el, name) {
    const solid = name === "play" || name === "pause";
    el.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
      (solid ? "currentColor" : "none") +
      '" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="' +
      paths[name] +
      '"/></svg>';
  }
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => icon(el, el.dataset.icon));
  const read = (key, fallback) => {
    try {
      return localStorage.getItem("miastars2." + key) ?? fallback;
    } catch {
      return fallback;
    }
  };
  function save(key, v) {
    try {
      localStorage.setItem("miastars2." + key, String(v));
    } catch {}
  }
  let wins = Number(read("wins", 0)) || 0;
  const showWins = () => {
    $("wins").textContent = String(wins).padStart(2, "0");
  };
  showWins();
  let enabled = read("audio", "1") === "1",
    audio;
  function wake() {
    if (!enabled) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch {}
  }
  function tone(hz, end, dur, gain = 0.05, type = "square", delay = 0) {
    if (!enabled || audio?.state !== "running") return;
    const at = audio.currentTime + delay;
    const osc = audio.createOscillator(),
      v = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + dur);
    v.gain.setValueAtTime(gain, at);
    v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(v);
    v.connect(audio.destination);
    osc.start(at);
    osc.stop(at + dur + 0.03);
  }
  function fx(type) {
    if (type === "hit" || type === "hr" || type === "foul") {
      tone(1270, 80, 0.12, 0.15, "triangle");
      tone(720, 90, 0.08, 0.08, "sawtooth");
    }
    if (type === "pitch" || type === "swing")
      tone(type === "pitch" ? 310 : 610, 70, 0.17, 0.025, "sawtooth");
    if (type === "click") tone(480, 380, 0.08, 0.027);
    if (type === "go") tone(740, 1260, 0.19);
    if (type === "out") tone(245, 80, 0.32, 0.055);
    const notes = {
      start: [392, 523, 659, 784, 659, 784, 1047],
      score: [523, 659, 784, 1047],
      change: [440, 659, 880],
      hr: [523, 784, 1047, 1319, 1568],
      end: [523, 659, 784, 1047, 784, 1047, 1319, 1568],
    }[type];
    if (notes)
      notes.forEach((n, i) => {
        tone(n, n, 0.22, 0.033, "square", i * 0.12);
        tone(n / 2, n / 2, 0.2, 0.055, "triangle", i * 0.12);
      });
  }
  function sound() {
    for (const id of ["sound", "audio"]) {
      const el = $(id);
      el.setAttribute("aria-pressed", String(enabled));
      el.title = enabled ? "關閉音效" : "開啟音效";
      icon(el.firstElementChild, enabled ? "sound" : "mute");
    }
  }
  $("sound").onclick = $("audio").onclick = () => {
    enabled = !enabled;
    save("audio", Number(enabled));
    sound();
    if (enabled) {
      wake();
      fx("go");
    } else audio?.suspend().catch(() => {});
  };
  sound();
  function expandState() {
    const full =
      document.fullscreenElement || root.classList.contains("expanded");
    for (const id of ["full", "expand"]) {
      const btn = $(id);
      btn.title = full ? "退出全螢幕" : "全螢幕";
      btn.setAttribute("aria-label", btn.title);
      icon(btn.firstElementChild, full ? "shrink" : "full");
    }
  }
  $("full").onclick = $("expand").onclick = async () => {
    if (document.fullscreenElement)
      await document.exitFullscreen().catch(() => {});
    else if (root.classList.contains("expanded"))
      root.classList.remove("expanded");
    else
      try {
        await root.requestFullscreen();
      } catch {
        root.classList.add("expanded");
      }
    expandState();
  };
  document.addEventListener("fullscreenchange", expandState);

  let away = 0,
    duo = false,
    innings = 3,
    m = null,
    frame,
    last = 0,
    elapsed = 0;
  const clubs = [$("blue"), $("red")];
  const keys = [
    ["←", "→", "Z", "X", "C"],
    ["A", "D", "F", "G", "H"],
    ["←", "→", "J", "K", "L"],
  ];
  const keyRow = (side) => keys[duo ? side + 1 : 0];
  const press = (btn, on) => btn.setAttribute("aria-pressed", String(on));
  function choose() {
    clubs.forEach((btn, i) => {
      press(btn, i === away);
      btn.title = roster
        .slice(3 * i, 3 * i + 3)
        .map((r) => r.name + "（" + r.skill + "）")
        .join("、");
      btn.querySelector(".teamRole").textContent =
        i === away ? "1P 先攻" : (duo ? "2P" : "CPU") + " 後攻";
    });
    [...$("mode").children].forEach((btn, i) => press(btn, duo === !!i));
    [...$("innings").children].forEach((btn, i) =>
      press(btn, innings === [1, 3, 6, 9][i]),
    );
    $("keymap").innerHTML = Array.from({ length: duo ? 2 : 1 }, (_, i) => {
      const [l, r, a, b, c] = keyRow(i);
      return (
        "<div><b>" +
        (i + 1) +
        "P</b>　" +
        l +
        " " +
        r +
        " 選落點　" +
        a +
        " 揮棒／速球／搶壘／快傳　" +
        b +
        " 強打／曲球　" +
        c +
        " 變速球</div>"
      );
    }).join("");
  }
  function setup(btn, fn) {
    btn.onclick = () => {
      wake();
      fx("click");
      fn();
      choose();
    };
  }
  clubs.forEach((btn, i) => {
    const data = teams[i];
    const tag =
      '<div class="teamName"><span class="teamRole"></span><strong>' +
      data.name +
      "</strong></div>";
    const pic =
      '<canvas width="218" height="88" aria-label="' +
      roster
        .slice(3 * i, 3 * i + 3)
        .map((x) => x.name)
        .join("、") +
      '"></canvas>';
    btn.innerHTML = i === 0 ? tag + pic : pic + tag;
    setup(btn, () => (away = i));
  });
  [...$("mode").children].forEach((btn, i) => setup(btn, () => (duo = !!i)));
  [...$("innings").children].forEach((btn, i) =>
    setup(btn, () => (innings = [1, 3, 6, 9][i])),
  );
  choose();
  Diamond.loaded
    .then(() => {
      clubs.forEach((el, t) => {
        const g = el.querySelector("canvas").getContext("2d");
        for (const i of [2, 1, 0]) {
          const x = [110, 37, 182][i];
          Diamond.portrait(
            g,
            t * 3 + i,
            t ? 218 - x : x,
            i ? 53 : 43,
            i ? 76 : 92,
            !!t,
          );
        }
      });
      $("start").disabled = false;
    })
    .catch(() => {
      $("error").hidden = false;
    });

  let boardKey = "",
    actionKey = "",
    callKey = "";
  function hud() {
    const k = [
      m.half,
      m.outs,
      m.balls,
      m.strikes,
      ...m.scores,
      ...m.bases,
    ].join("/");
    if (boardKey === k) return;
    boardKey = k;
    for (let i = 0; i < 2; i++) {
      const el = $(i ? "home" : "away"),
        team = teams[m.order[i]];
      el.style.setProperty("--side", team.color);
      el.innerHTML =
        "<div><small>" +
        (i ? (duo ? "2P" : "CPU") : "1P") +
        (m.bat === i ? " 打擊" : " 投球") +
        "</small><b>" +
        team.name +
        "</b></div><strong>" +
        m.scores[i] +
        "</strong>";
    }
    $("half").textContent = m.inning + " 局" + (m.bat ? "下" : "上");
    $("counts").innerHTML = [
      ["B", m.balls, 3],
      ["S", m.strikes, 2],
      ["O", m.outs, 2],
    ]
      .map(
        ([name, n, total]) =>
          '<div aria-label="' +
          name +
          n +
          '">' +
          name +
          Array.from(
            { length: total },
            (_, i) => '<i class="' + (i < n ? "lit" : "") + '"></i>',
          ).join("") +
          "</div>",
      )
      .join("");
    [...$("runners").children].forEach((el, i) => {
      el.classList.toggle("on", m.bases[i] !== null);
      el.title =
        i +
        1 +
        " 壘" +
        (m.bases[i] === null ? "無人" : roster[m.bases[i]].name);
    });
  }
  function command(side, key) {
    if (!m || m.paused || m.state === "end" || $("guide").open) return;
    if (key < 2) m.aimAt(side, key ? 1 : -1);
    else m.action(side, key - 2);
  }
  function controls() {
    const s = m.state === "field" ? "field" : "pitch";
    const key = [s, m.half, m.play?.value].join("/");
    if (actionKey === key) return;
    actionKey = key;
    const box = $("controls");
    box.replaceChildren();
    for (let side = 0; side < (duo ? 2 : 1); side++) {
      const batting = side === m.bat;
      const row = document.createElement("div");
      row.className = "row";
      row.style.setProperty("--side", teams[m.order[side]].color);
      const k = keyRow(side);
      const words = batting
        ? ["◀", "▶", "揮棒", "強打"]
        : ["◀", "▶", "速球", "曲球", "變速球"];
      const tag = document.createElement("b");
      tag.textContent =
        side +
        1 +
        "P " +
        (s === "field"
          ? batting
            ? "跑壘"
            : "守備"
          : batting
            ? "打擊"
            : "投球");
      row.append(tag);
      if (s === "field") {
        const run = m.play.value;
        words.splice(
          0,
          5,
          "",
          "",
          run && run < 4 ? (batting ? "搶壘" : "快傳") : "",
        );
        if (!words[2]) {
          const message = document.createElement("span");
          message.textContent =
            run === 4 ? "看台上的球迷接到球了！" : "守備追球中…";
          row.append(message);
        }
      }
      words.forEach((txt, i) => {
        if (!txt) return;
        const el = document.createElement("button");
        el.dataset.action = i;
        el.innerHTML = "<kbd>" + k[i] + "</kbd>" + txt;
        el.setAttribute(
          "aria-label",
          side + 1 + "P " + (i < 2 ? (i ? "向右" : "向左") : txt) + " " + k[i],
        );
        el.onpointerdown = (e) => {
          if (e.button === 0) {
            e.preventDefault();
            command(side, i);
          }
        };
        el.onclick = (e) => {
          if (!e.detail) command(side, i);
        };
        row.append(el);
      });
      box.append(row);
    }
  }
  function announcement() {
    const change = m.state === "change",
      show = m.state === "call" || change;
    const el = $("call");
    el.hidden = !show;
    if (!show) {
      callKey = "";
      return;
    }
    const key = [m.state, m.half, m.report, m.sub].join("/");
    if (callKey === key) return;
    callKey = key;
    el.firstElementChild.textContent = change
      ? "CHANGE SIDES"
      : m.report === "全壘打"
        ? "HOME RUN"
        : m.last;
    el.querySelector("b").textContent = change ? "攻守交換" : m.report;
    el.lastElementChild.textContent = change
      ? m.inning +
        " 局" +
        (m.bat ? "下" : "上") +
        "　" +
        teams[m.order[m.bat]].name +
        " 打擊"
      : m.sub;
  }
  function showPanel() {
    cancelAnimationFrame(frame);
    $("controls").inert = true;
    $("game").classList.add("stopped");
    $("panel").hidden = false;
    $("call").hidden = true;
    const finished = m.state === "end";
    $("tag").textContent = finished ? "FINAL SCORE" : "TIME OUT";
    $("headline").textContent = finished
      ? m.winner === -1
        ? "平手！"
        : teams[m.order[m.winner]].name + " 勝利！"
      : "比賽暫停";
    $("resume").textContent = finished ? "再賽一場" : "繼續比賽";
    const n = Math.max(m.inning, innings);
    $("stats").innerHTML =
      "<thead><tr><th>球隊</th>" +
      Array.from({ length: n }, (_, i) => "<th>" + (i + 1) + "</th>").join("") +
      "<th>R</th><th>H</th><th>HR</th></tr></thead><tbody>" +
      m.order
        .map(
          (id, i) =>
            "<tr><th>" +
            teams[id].name +
            "</th>" +
            Array.from(
              { length: n },
              (_, j) => "<td>" + (m.line[i][j] ?? "–") + "</td>",
            ).join("") +
            "<td>" +
            m.scores[i] +
            "</td><td>" +
            m.hits[i] +
            "</td><td>" +
            m.homers[i] +
            "</td></tr>",
        )
        .join("") +
      "</tbody>";
    $("resume").focus({ preventScroll: true });
    if (finished && !duo && m.winner === 0) {
      wins++;
      save("wins", wins);
      showWins();
    }
  }
  function display() {
    artwork(m);
    hud();
    controls();
    announcement();
  }
  function loop(now) {
    elapsed += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (elapsed >= 1 / 60) {
      m.step();
      elapsed -= 1 / 60;
    }
    display();
    if (m.state === "end") showPanel();
    else frame = requestAnimationFrame(loop);
  }
  function run() {
    cancelAnimationFrame(frame);
    last = performance.now();
    elapsed = 0;
    $("panel").hidden = true;
    $("controls").inert = false;
    $("game").classList.remove("stopped");
    display();
    $("park").focus({ preventScroll: true });
    frame = requestAnimationFrame(loop);
  }
  function start() {
    if ($("start").disabled) return;
    wake();
    fx("start");
    m = new Match({ away, innings, duo, notify: fx });
    root.classList.add("live");
    $("lobby").hidden = true;
    $("game").hidden = false;
    $("game").classList.toggle("duo", duo);
    boardKey = actionKey = callKey = "";
    root.scrollTop = 0;
    window.scrollTo(0, 0);
    run();
  }
  function pause() {
    if (!m || m.state === "end" || $("guide").open) return;
    m.paused = !m.paused;
    if (m.paused) showPanel();
    else run();
  }
  $("start").onclick = start;
  $("pause").onclick = pause;
  $("resume").onclick = () => (m.state === "end" ? start() : pause());
  $("back").onclick = () => {
    cancelAnimationFrame(frame);
    m = null;
    root.classList.remove("live");
    $("lobby").hidden = false;
    $("game").hidden = true;
    $("start").focus({ preventScroll: true });
  };
  $("rules").onclick = $("info").onclick = () => {
    if (m && !m.paused) pause();
    $("guide").showModal();
  };
  $("close").onclick = $("ok").onclick = () => $("guide").close();
  $("park").onpointerdown = (e) => {
    if (e.button === 0 && !duo && m && (m.state === "field" || m.bat === 0))
      command(0, 2);
  };
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || $("guide").open) return;
    if (!m) {
      if (e.code === "Enter" && !e.target.closest("button, a") && !e.repeat) {
        e.preventDefault();
        start();
      }
      if (e.code === "Escape" && root.classList.contains("expanded"))
        $("full").click();
      return;
    }
    if (["Escape", "KeyP"].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) pause();
      return;
    }
    if (m.paused || m.state === "end") return;
    const maps = duo
      ? [
          ["KeyA", "KeyD", "KeyF", "KeyG", "KeyH"],
          ["ArrowLeft", "ArrowRight", "KeyJ", "KeyK", "KeyL"],
        ]
      : [["ArrowLeft", "ArrowRight", "KeyZ", "KeyX", "KeyC"]];
    maps.forEach((row, i) => {
      const key = e.code === "Space" && !duo ? 2 : row.indexOf(e.code);
      if (key < 0) return;
      e.preventDefault();
      if (!e.repeat) command(i, key);
    });
  });
  const awayFromPage = () => {
    if (m && !m.paused) pause();
  };
  window.addEventListener("blur", awayFromPage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) awayFromPage();
  });
})();
