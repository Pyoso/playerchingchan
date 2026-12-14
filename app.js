(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const defaults = {
    name: "홍길동",
    skin: "#f2c6a5",
    hair: "#49352d",
    jersey: "#7565a8",
    iris: "#49352e",
    face: "round",
    eyes: "normal",
    brows: "straight",
    nose: "small",
    mouth: "neutral",
    hairStyle: "sport",
    hairLength: 90,
    moleX: 68,
    moleY: 74,
    faceWidth: 100,
    jaw: 100,
    eyeGap: 100,
    eyeSize: 100,
    shoulders: 100,
    torso: 100,
    arms: 100,
    build: "athletic",
    uniformStyle: "classic",
    number: 0,
    blush: "soft",
    catchphrase: "",
    expression: "neutral",
    freckles: "off"
  };

  let s = { ...defaults };
  let tool = "pet";
  let lastAction = 0;
  let resetSpeechTimer = null;

  const ranges = {
    hairLength: [80, 105],
    faceWidth: [80, 120],
    jaw: [80, 120],
    eyeGap: [70, 135],
    eyeSize: [75, 130],
    shoulders: [80, 130],
    torso: [80, 125],
    arms: [75, 130]
  };

  const clamp = (v, min, max) => {
    const n = Number(v);
    if (Number.isNaN(n)) return min;
    return Math.max(min, Math.min(max, n));
  };

  const safeName = () => String(s.name || "홍길동").trim().slice(0, 18) || "홍길동";

  function save() {
    try {
      localStorage.setItem("my-courtside-player-v3", JSON.stringify(s));
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
  }

  function applyAvatar(el) {
    if (!el) return;
    const dataKeys = [
      "face", "eyes", "brows", "nose", "mouth",
      "hairStyle", "blush", "build", "uniformStyle",
      "expression", "freckles"
    ];

    for (const k of dataKeys) {
      const attr = "data-" + k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
      el.setAttribute(attr, String(s[k] ?? defaults[k]));
    }

    el.style.setProperty("--skin", s.skin);
    el.style.setProperty("--hair", s.hair);
    el.style.setProperty("--jersey", s.jersey);
    el.style.setProperty("--iris", s.iris);
    el.style.setProperty("--face-scale", clamp(s.faceWidth, 80, 120) / 100);
    el.style.setProperty("--jaw-scale", clamp(s.jaw, 80, 120) / 100);
    const hlRatio = (clamp(s.hairLength, 80, 105) - 80) / 25;
    el.style.setProperty("--hair-len", hlRatio.toFixed(3));
    el.style.setProperty("--fringe-height", (18 + hlRatio * 14).toFixed(1) + "px");
    el.style.setProperty("--hair-extra", (hlRatio * 24).toFixed(1) + "px");
    el.style.setProperty("--mole-x", clamp(s.moleX ?? 68, 15, 85) + "%");
    el.style.setProperty("--mole-y", clamp(s.moleY ?? 74, 24, 88) + "%");
    el.style.setProperty("--eye-scale", clamp(s.eyeSize, 75, 130) / 100);
    el.style.setProperty("--eye-gap", (8 + (clamp(s.eyeGap, 70, 135) - 70) * 0.24) + "px");
    const sh = clamp(s.shoulders, 80, 130);
    el.style.setProperty("--shoulder-scale", sh / 100);
    el.style.setProperty("--shoulder-offset", ((sh - 100) * 0.57).toFixed(1) + "px");
    el.style.setProperty("--torso-scale", clamp(s.torso, 80, 125) / 100);
    el.style.setProperty("--arm-scale", clamp(s.arms, 75, 130) / 100);

    const num = el.querySelector(".v-number");
    const name = el.querySelector(".v-name");
    if (num) num.textContent = String(Math.round(clamp(s.number, 0, 99)));
    if (name) {
      const label = safeName();
      name.textContent = label.slice(0, 8).toUpperCase();
      name.title = label;
    }
  }

  function syncLabels() {
    const label = safeName();
    const num = Math.round(clamp(s.number, 0, 99));
    if ($("previewLabel")) $("previewLabel").textContent = `${label} · #${num}`;
    if ($("playName")) $("playName").textContent = label;
    if ($("speechName")) $("speechName").textContent = label;
  }

  function sync() {
    if ($("playerName")) $("playerName").value = s.name;
    syncLabels();
    ["previewAvatar", "gameAvatar"].forEach((id) => applyAvatar($(id)));

    document.querySelectorAll("[data-prop]").forEach((b) => {
      const selected = String(s[b.dataset.prop]).toLowerCase() === String(b.dataset.value).toLowerCase();
      b.classList.toggle("selected", selected);
      b.setAttribute("aria-pressed", selected ? "true" : "false");
    });

    document.querySelectorAll("[data-slider]").forEach((inp) => {
      const key = inp.dataset.slider;
      if (!(key in ranges)) return;
      const val = clamp(s[key], ...ranges[key]);
      inp.value = val;
      const out = inp.parentElement ? inp.parentElement.querySelector("output") : null;
      if (out) out.value = val;
    });

    if ($("numberInput")) $("numberInput").value = Math.round(clamp(s.number, 0, 99));
    if ($("jerseyCustom")) $("jerseyCustom").value = s.jersey;
    if ($("catchphraseInput")) $("catchphraseInput").value = s.catchphrase || "";
    if ($("moleHint")) $("moleHint").hidden = s.freckles !== "mole";
    const hlInput = document.querySelector('[data-slider="hairLength"]');
    if (hlInput && hlInput.parentElement) {
      const isBald = s.hairStyle === "bald";
      hlInput.disabled = isBald;
      hlInput.parentElement.classList.toggle("disabled", isBald);
    }
  }

  function load() {
    try {
      const raw =
        localStorage.getItem("my-courtside-player-v3") ||
        localStorage.getItem("my-courtside-player-v2") ||
        localStorage.getItem("courtside-sims-roblox");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          s = { ...defaults, ...parsed };
        }
      }
    } catch (e) {
      s = { ...defaults };
    }

    for (const [k, [min, max]] of Object.entries(ranges)) {
      s[k] = clamp(s[k], min, max);
    }
    s.number = Math.round(clamp(s.number, 0, 99));
    const hairMap = { buzz: "bald", short: "sport", comma: "straight", down: "straight", long: "straight" };
    if (s.hairStyle in hairMap) s.hairStyle = hairMap[s.hairStyle];
    if (!["bald", "curly", "straight", "sport"].includes(s.hairStyle)) s.hairStyle = defaults.hairStyle;
    s.moleX = clamp(s.moleX ?? defaults.moleX, 15, 85);
    s.moleY = clamp(s.moleY ?? defaults.moleY, 24, 88);
    if (!s.name || !String(s.name).trim()) s.name = defaults.name;
    sync();
  }

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 1350);
  }

  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => {
        const active = x === btn;
        x.classList.toggle("active", active);
        x.setAttribute("aria-selected", active ? "true" : "false");
      });
      document.querySelectorAll(".panel").forEach((p) => {
        p.hidden = p.id !== "panel-" + btn.dataset.tab;
      });
    });
  });

  document.querySelectorAll("[data-prop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.prop;
      if (!(key in defaults)) return;
      s[key] = btn.dataset.value;
      sync();
      save();
    });
  });

  document.querySelectorAll("[data-slider]").forEach((input) => {
    input.addEventListener("input", () => {
      const key = input.dataset.slider;
      if (!(key in ranges)) return;
      s[key] = clamp(input.value, ...ranges[key]);
      ["previewAvatar", "gameAvatar"].forEach((id) => applyAvatar($(id)));
      const out = input.parentElement ? input.parentElement.querySelector("output") : null;
      if (out) out.value = s[key];
      save();
    });
  });

  if ($("playerName")) {
    $("playerName").addEventListener("input", (e) => {
      s.name = e.target.value.slice(0, 18);
      syncLabels();
      ["previewAvatar", "gameAvatar"].forEach((id) => applyAvatar($(id)));
      save();
    });
    $("playerName").addEventListener("blur", () => {
      s.name = safeName();
      $("playerName").value = s.name;
      syncLabels();
      ["previewAvatar", "gameAvatar"].forEach((id) => applyAvatar($(id)));
      save();
    });
  }

  if ($("catchphraseInput")) {
    $("catchphraseInput").addEventListener("input", (e) => {
      s.catchphrase = e.target.value.slice(0, 10);
      save();
    });
    $("catchphraseInput").addEventListener("blur", (e) => {
      s.catchphrase = e.target.value.trim().slice(0, 10);
      e.target.value = s.catchphrase;
      save();
    });
  }

  if ($("jerseyCustom")) {
    $("jerseyCustom").addEventListener("input", (e) => {
      s.jersey = e.target.value;
      sync();
      save();
    });
  }

  function setNum(v) {
    s.number = Math.round(clamp(v, 0, 99));
    sync();
    save();
  }

  if ($("numberInput")) {
    $("numberInput").addEventListener("input", (e) => {
      if (e.target.value === "") return;
      s.number = Math.round(clamp(e.target.value, 0, 99));
      ["previewAvatar", "gameAvatar"].forEach((id) => applyAvatar($(id)));
      syncLabels();
      save();
    });
    $("numberInput").addEventListener("change", (e) => setNum(e.target.value));
    $("numberInput").addEventListener("blur", (e) => setNum(e.target.value));
  }

  if ($("minus")) $("minus").addEventListener("click", () => setNum(s.number - 1));
  if ($("plus")) $("plus").addEventListener("click", () => setNum(s.number + 1));

  if ($("randomize")) {
    $("randomize").addEventListener("click", () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const colors = {
        hair: ["#29252a", "#49352d", "#76523a", "#b38a5d", "#d3c2a6", "#a1a4aa", "#8a6a9e"],
        skin: ["#f2c6a5", "#e4ad86", "#c98760", "#985f43", "#70452f"],
        iris: ["#49352e", "#263c50", "#66834b", "#777b83"],
        jersey: [
          "#7565a8", "#d96f8c", "#67a7cf", "#283b5b", "#d2a044", "#42836f",
          "#efeee8", "#33333b", "#c84b54", "#742f46", "#e47c3c", "#e8c84a",
          "#72bca7", "#16745f", "#3159a8", "#75418f", "#a8cde8", "#ed8b78",
          "#79543e", "#555b66", "#aeb5bf", "#e8dfc8", "#9bbd4c", "#a92736"
        ]
      };
      for (const [k, arr] of Object.entries(colors)) s[k] = pick(arr);
      s.hairStyle = pick(["bald", "curly", "straight", "sport"]);
      s.face = pick(["square", "oval", "round", "long"]);
      s.eyes = pick(["normal", "narrow", "round", "smile"]);
      s.brows = pick(["straight", "arched", "thick"]);
      s.mouth = pick(["neutral", "wide", "smile"]);
      s.uniformStyle = pick(["classic", "stripe", "light"]);
      s.blush = pick(["off", "soft", "rosy"]);
      s.number = Math.floor(Math.random() * 100);
      sync();
      save();
      toast("새로운 주민 선수가 완성됐어!");
    });
  }

  if ($("reset")) {
    $("reset").addEventListener("click", () => {
      s = { ...defaults };
      const av = $("gameAvatar");
      if (av) {
        av.removeAttribute("data-reaction");
        av.classList.remove("reacting", "pet", "poke", "highfive");
      }
      sync();
      save();
      toast("기본 모습으로 돌아왔어.");
    });
  }

  function showScreen(target) {
    const custom = $("customScreen");
    const play = $("playScreen");
    if (!custom || !play) return;
    const toPlay = target === "play";
    custom.hidden = toPlay;
    play.hidden = !toPlay;
    if (toPlay) {
      sync();
      play.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      custom.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function enterPraisePage() {
    s.name = safeName();
    save();
    sync();
    showScreen("play");
    selectTool("pet");
    setSpeech("오늘 경기도 열심히 뛰고 왔어! 얼른 쓰담쓰담해 줘 ♡", "joy");
    save();
  }

  if ($("finish")) {
    $("finish").addEventListener("click", enterPraisePage);
  }

  if ($("back")) {
    $("back").addEventListener("click", () => {
      showScreen("custom");
      sync();
      save();
    });
  }

  function selectTool(t) {
    if (!["pet", "poke", "highfive"].includes(t)) return;
    tool = t;
    const pf = $("playfield");
    if (pf) {
      pf.classList.remove("mode-pet", "mode-poke", "mode-highfive");
      pf.classList.add("mode-" + t);
    }
    if ($("cursor")) {
      $("cursor").textContent = { pet: "🖐🏻", poke: "☝🏻", highfive: "✋🏻" }[t];
    }
    document.querySelectorAll(".tool").forEach((b) => {
      b.classList.toggle("active", b.dataset.tool === t);
    });
  }

  document.querySelectorAll(".tool").forEach((b) => {
    b.addEventListener("click", () => selectTool(b.dataset.tool));
  });

  function withCatchphrase(line) {
    const cp = String(s.catchphrase || "").trim();
    if (!cp) return line;
    const hasHeart = line.includes("♡");
    const core = line.replace(/[♡\s]+$/g, "").replace(/[!?.]+$/g, "");
    const punct = line.includes("?") ? "?" : "!";
    return `${core}, ${cp}${punct}${hasHeart ? " ♡" : ""}`;
  }

  function setSpeech(line, emotion) {
    const av = $("gameAvatar");
    if (av) {
      av.dataset.reaction = emotion || "joy";
      av.classList.remove("reacting");
      void av.offsetWidth;
      av.classList.add("reacting");
    }
    if ($("speech")) $("speech").textContent = withCatchphrase(line);
    if ($("speechName")) $("speechName").textContent = safeName();
    clearTimeout(resetSpeechTimer);
    resetSpeechTimer = setTimeout(() => {
      if (av) {
        av.dataset.reaction = "idle";
        av.classList.remove("reacting", "pet", "poke", "highfive");
      }
    }, 2200);
  }

  function burstHearts(type) {
    const field = $("playfield");
    if (!field) return;
    let layer = field.querySelector(".heart-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "heart-layer";
      layer.setAttribute("aria-hidden", "true");
      field.appendChild(layer);
    }
    const positions = {
      pet: { x: 50, y: 24 },
      poke: { x: 56, y: 38 },
      highfive: { x: 64, y: 52 }
    };
    const p = positions[type] || positions.pet;
    const hearts = ["♡", "♥", "💕", "💗", "♡"];
    hearts.forEach((symbol, i) => {
      const heart = document.createElement("span");
      heart.className = "heart-float";
      heart.textContent = symbol;
      heart.style.left = `calc(${p.x}% + ${(i - 2) * 18}px)`;
      heart.style.top = `calc(${p.y}% + ${(i % 2) * 10}px)`;
      heart.style.setProperty("--drift", `${(i - 2) * 18}px`);
      heart.style.setProperty("--delay", `${i * 55}ms`);
      layer.appendChild(heart);
      heart.addEventListener("animationend", () => heart.remove(), { once: true });
      setTimeout(() => heart.remove(), 1400);
    });
  }

  function act(type) {
    const lines = {
      pet: [
        "헤헤, 쓰담쓰담 받으니까 힘이 솟는다! ♡",
        "오늘 나 진짜 잘했지? 더 칭찬해 줘!",
        "응원해 줘서 고마워. 다음 경기도 잘할게!",
        "이렇게 칭찬받으니까 기분 최고야!"
      ],
      poke: [
        "앗, 볼은 간지러워! 그래도 좋아!",
        "히히, 갑자기 찌르면 놀라잖아!"
      ],
      highfive: [
        "짝! 오늘 경기 완전 최고였어!",
        "좋아, 다음 경기에도 이 기세로!"
      ]
    };
    const emotions = { pet: "joy", poke: "surprised", highfive: "cheer" };
    const arr = lines[type];
    setSpeech(arr[Math.floor(Math.random() * arr.length)], emotions[type]);

    const av = $("gameAvatar");
    if (av) {
      av.classList.remove("pet", "poke", "highfive");
      void av.offsetWidth;
      av.classList.add(type);
      av.dataset.reaction = emotions[type];
    }

    burstHearts(type);
    toast({ pet: "칭찬 충전 +1 ♡", poke: "볼 콕!", highfive: "하이파이브!" }[type]);
  }

  function interact(part) {
    const now = Date.now();
    if (now - lastAction < 220) return;

    if (tool === "pet" && part === "head") {
      lastAction = now;
      act("pet");
    } else if (tool === "poke" && part === "cheek") {
      lastAction = now;
      act("poke");
    } else if (tool === "highfive" && part === "hand") {
      lastAction = now;
      act("highfive");
    } else {
      const targetHint = {
        pet: "쓰담 손으로는 머리를 터치해 줘!",
        poke: "볼콕 손으로는 볼을 터치해 줘!",
        highfive: "하이파이브는 손을 터치해 줘!"
      }[tool];
      toast(targetHint);
    }
  }

  document.querySelectorAll(".hit").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      updateCursor(e);
      interact(btn.dataset.part);
    });
  });

  function updateCursor(e) {
    const pf = $("playfield");
    const cur = $("cursor");
    if (!pf || !cur) return;
    const r = pf.getBoundingClientRect();
    cur.style.left = (e.clientX - r.left) + "px";
    cur.style.top = (e.clientY - r.top) + "px";
    pf.classList.add("cursor-active");
  }

  if ($("playfield")) {
    const pf = $("playfield");
    pf.addEventListener("pointerenter", updateCursor);
    pf.addEventListener("pointermove", updateCursor);
    pf.addEventListener("pointerleave", () => pf.classList.remove("cursor-active"));
    pf.addEventListener("pointerdown", (e) => {
      updateCursor(e);
      if (e.target.closest(".hit,.tool,.speech-panel")) return;
      const r = pf.getBoundingClientRect();
      const y = (e.clientY - r.top) / r.height;
      if (y < 0.45) interact(tool === "poke" ? "cheek" : "head");
      else if (tool === "highfive") interact("hand");
    });
  }

  const previewHead = document.querySelector("#previewAvatar .v-head");
  if (previewHead) {
    previewHead.addEventListener("pointerdown", (e) => {
      if (s.freckles !== "mole") return;
      const r = previewHead.getBoundingClientRect();
      s.moleX = Math.round(clamp(((e.clientX - r.left) / r.width) * 100, 15, 85));
      s.moleY = Math.round(clamp(((e.clientY - r.top) / r.height) * 100, 24, 88));
      sync();
      save();
      toast("원하는 위치에 점을 찍었어!");
    });
  }

  load();
})();
