/* HoldemStudy extras: session tracking, sounds, keyboard, theme toolkit */

/* ---- toast + session tracking ---- */
let sessionGraded = 0;
const MILESTONES = { 10: "🔥 10 decisions this session, warmed up", 25: "💪 25 decisions, solid session",
  50: "🏆 50 decisions, big session", 100: "🚀 100 decisions, monster session" };

function toast(msg, ms = 2600) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), ms);
}

function onNewGrade(ev) {
  if (ev.severity === "info" || ev.status === "skipped" || String(ev.seq).startsWith("note")) return;
  // an ungraded spot is not a graded decision: counting "outside the
  // library" outcomes made the session counter claim work never done
  if (ev.status === "failed") return;
  sessionGraded += 1;
  if (MILESTONES[sessionGraded]) toast(MILESTONES[sessionGraded]);
  if (ev.severity === "ok") sfx("ok");
  else if (["mistake", "blunder"].includes(ev.severity)) sfx("bad");
  if (typeof announce === "function" && ev.severity && ev.status !== "pending") {
    announce(`Decision graded: ${ev.severity}${ev.best_action && ev.severity !== "ok" ? `. Best was ${ev.best_action}` : ""}.`);
  }
}

/* ---- subtle synth sounds (default off) ---- */
let _ac = null;
function sfx(kind) {
  if (!localStorage.osSound || localStorage.osSound === "0") return;
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = _ac.createOscillator(), g = _ac.createGain();
    o.connect(g); g.connect(_ac.destination);
    const now = _ac.currentTime;
    if (kind === "deal") { o.frequency.value = 340; o.type = "triangle"; g.gain.value = 0.025; o.start(now); o.stop(now + 0.05); }
    else if (kind === "ok") { o.frequency.setValueAtTime(660, now); o.frequency.setValueAtTime(880, now + 0.07); o.type = "sine"; g.gain.value = 0.05; o.start(now); o.stop(now + 0.14); }
    else { o.frequency.value = 200; o.type = "sine"; g.gain.value = 0.05; o.start(now); o.stop(now + 0.16); }
    g.gain.setTargetAtTime(0, now + 0.1, 0.05);
  } catch (e) { /* audio blocked, fine */ }
}

/* ---- keyboard shortcuts ---- */
// Enter/Space activate generated role=button elements (crumbs, line rows,
// card picker, theme swatches), they're not native buttons
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") &&
      e.target instanceof Element && e.target.matches('[role="button"]:not(button)')) {
    e.preventDefault();
    e.target.click();
  }
});
// Escape closes whichever modal is open. This used to name only the theme
// and help modals, so Settings and Feedback trapped a keyboard user with no
// way out but the mouse. Close every open backdrop instead, so a modal added
// later is covered automatically. The replayer owns its own Escape (it also
// nulls its replay state), so leave that one to app.js.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".modal-backdrop").forEach((m) => {
    if (m.id === "replayer") return;
    if (!m.classList.contains("hidden")) m.classList.add("hidden");
  });
});
document.addEventListener("keydown", (e) => {
  const ae = document.activeElement || {};
  const tag = ae.tagName;
  const k = e.key.toLowerCase();
  // NEXT HAND FIRST, gated only by real conflicts: typing text, or
  // the replayer being open. Focus parked on a checkbox, slider or
  // button (settings just closed, bet sizer just used) ate SPACE
  // behind the old blanket gates - or worse, space re-clicked the
  // still-focused Settings button, so "next hand" opened a popup.
  const texty = tag === "TEXTAREA" ||
    (tag === "INPUT" && !["checkbox", "radio", "range", "button", "submit"].includes(ae.type || ""));
  const rep = document.getElementById("replayer");
  const repOpen = rep && !rep.classList.contains("hidden");
  // the Bot lab too: Enter is its own key ("play the bot's draw"), and with
  // focus on its answer area (after a card is picked) it dealt a Play hand
  // behind the lab (2026-09-29)
  const lab = document.getElementById("botlab-modal");
  const labOpen = lab && !lab.classList.contains("hidden");
  if (typeof state !== "undefined" && state && state.finished
      && (k === " " || k === "enter") && !texty && !repOpen && !labOpen) {
    e.preventDefault();
    newHand();
    return;
  }
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
  // a modal (replayer/theme/help) is open: keys must not reach the live
  // table, F used to fold a hand hidden behind the replayer
  if (typeof modalOpen === "function" && modalOpen()) return;
  if (!state) return;
  if (state.finished || !state.legal || !state.legal.length) return;
  const bets = state.legal.filter((a) => a.kind === "bet");
  let payload = null;
  if (k === "f" && state.legal.some((a) => a.kind === "fold")) payload = { kind: "fold" };
  else if (k === "c") {
    const c = state.legal.find((a) => a.kind === "check" || a.kind === "call");
    if (c) payload = { kind: c.kind };
  } else if (k === "r" && state.legal.some((a) => a.kind === "raise")) payload = { kind: "raise" };
  else if (["1", "2", "3"].includes(k) && bets[+k - 1]) payload = { kind: "bet", frac: bets[+k - 1].frac };
  if (payload) { e.preventDefault(); act(payload); return; }
  // Instant mode can filter hero's options, so a shortcut may match no
  // button. Silence looked like a frozen table: say what IS available.
  if (["f", "c", "r", "1", "2", "3"].includes(k)) {
    e.preventDefault();
    const have = state.legal.map((a) => a.kind === "bet"
      ? (a.name === "pot" ? "pot" : Math.round(a.frac * 100) + "%") : a.kind);
    const why = state.action_note ? " " + state.action_note : "";
    if (typeof toast === "function") toast("not available here, you can: " + have.join(", ") + why);
    if (typeof announce === "function") announce("That action is not available. Available: " + have.join(", "));
  }
});

/* ---- theme system ---- */
const THEME_KEYS = ["bg0", "bg1", "bg2", "bg3", "edge", "edge2", "text", "muted", "gold",
  "mint", "coral", "sky", "amber", "arena-tint", "cardback1", "cardback2",
  "bigcard-w", "bigcard-h", "card-w", "card-h", "fs", "radius-lg"];

const THEMES = {
  // the house look and the default for anyone who has not chosen:
  // warm card-room neutrals with a real felt and brass, instead of
  // the blue-grey dashboard every tool on the internet ships
  cardroom: { label: "Card Room", vars: {
    bg0: "#11130e", bg1: "#171a14", bg2: "#1f241b", bg3: "#283023",
    edge: "#2c3527", edge2: "#42503a", text: "#ece5d3", muted: "#a5a68e",
    gold: "#d4a94e", mint: "#6cc998", coral: "#e07a6a", sky: "#7fb4d9",
    amber: "#d9a03d", "arena-tint": "#1c5038",
    cardback1: "#742c2c", cardback2: "#471a1a" } },
  // the three 2026-08-21 design-canvas directions, offered as themes
  clubgreen: { label: "Club Green", vars: {
    bg0: "#101713", bg1: "#141c17", bg2: "#182219", bg3: "#21301f",
    edge: "#2a352c", edge2: "#3a473c", text: "#ece7db", muted: "#9aa79b",
    gold: "#d4af6a", mint: "#4fd6a0", coral: "#e08a7c", sky: "#7fb4d9",
    amber: "#c9a558", "arena-tint": "#1d3226",
    cardback1: "#2c4a3a", cardback2: "#1a2f24" } },
  daylight: { label: "Daylight Pro (light)", vars: {
    bg0: "#f6f4ee", bg1: "#ffffff", bg2: "#f1efe8", bg3: "#e7e5dc",
    edge: "#dcded4", edge2: "#c8ccc2", text: "#191b18", muted: "#6e746b",
    gold: "#0b6b3a", mint: "#158a4c", coral: "#b3341f", sky: "#2f6fd9",
    amber: "#d9a03c", "arena-tint": "#e9efe6",
    cardback1: "#24523c", cardback2: "#163524" } },
  broadcast: { label: "Broadcast", vars: {
    bg0: "#0a0e1c", bg1: "#0e1428", bg2: "#131b3a", bg3: "#16204a",
    edge: "#232c4a", edge2: "#32406b", text: "#eef1fa", muted: "#8b93b8",
    gold: "#5b8cff", mint: "#58e6a8", coral: "#ff7a6b", sky: "#9db4ff",
    amber: "#ffb14d", "arena-tint": "#101735",
    cardback1: "#2b3560", cardback2: "#1a2140" } },
  workspace: { label: "Workspace", vars: {} },
  felt: { label: "Classic Felt", vars: { "arena-tint": "#1d5c40", bg1: "#121a16", bg2: "#18241e",
    edge: "#24352b", edge2: "#33493c", gold: "#e8c545", cardback1: "#2c5c44", cardback2: "#173a29" } },
  midnight: { label: "Midnight", vars: { bg0: "#0a0e17", bg1: "#101624", bg2: "#161f31", bg3: "#1d2940",
    edge: "#1f2b42", edge2: "#2e4060", gold: "#5aa9ff", "arena-tint": "#16233a",
    cardback1: "#26436e", cardback2: "#182c4a" } },
  emerald: { label: "Emerald", vars: { gold: "#34d399", "arena-tint": "#123a2a",
    cardback1: "#1e4d38", cardback2: "#123425" } },
  crimson: { label: "Crimson Room", vars: { bg0: "#120a0c", bg1: "#1a1013", bg2: "#241419", bg3: "#301a20",
    edge: "#33191f", edge2: "#4d2630", gold: "#f43f5e", "arena-tint": "#3a1220",
    cardback1: "#5c1f2e", cardback2: "#38121d" } },
  synthwave: { label: "Synthwave", vars: { bg0: "#100820", bg1: "#170c2c", bg2: "#20123a", bg3: "#2a184a",
    edge: "#2a1846", edge2: "#42266b", gold: "#f472b6", sky: "#22d3ee", "arena-tint": "#2a1045",
    cardback1: "#4a1f7a", cardback2: "#2d1250" } },
  ocean: { label: "Ocean", vars: { gold: "#38bdf8", "arena-tint": "#0c2b3d",
    cardback1: "#155a78", cardback2: "#0c3a50" } },
  forest: { label: "Forest", vars: { gold: "#a3e635", "arena-tint": "#17301b",
    cardback1: "#2c5230", cardback2: "#1a361e" } },
  ivory: { label: "Ivory (light)", vars: { bg0: "#eef1f6", bg1: "#ffffff", bg2: "#f4f6fa", bg3: "#e8ecf3",
    edge: "#d8dfe9", edge2: "#c2ccd9", text: "#1b2432", muted: "#5d6b7e", gold: "#b57e10",
    "arena-tint": "#dbe7dd", cardback1: "#3a5a8c", cardback2: "#27406a" } },
  contrast: { label: "High Contrast", vars: { bg0: "#000000", bg1: "#0a0a0a", bg2: "#141414", bg3: "#1e1e1e",
    edge: "#3a3a3a", edge2: "#5a5a5a", text: "#ffffff", muted: "#cfd8e2", gold: "#ffd60a",
    mint: "#4ade80", coral: "#ff8080", "arena-tint": "#1a1a1a" } },
};

const EDITOR_FIELDS = [
  ["Accent", "gold", "color"], ["Background", "bg0", "color"], ["Panels", "bg1", "color"],
  ["Table glow", "arena-tint", "color"], ["Raised surfaces", "bg2", "color"],
  ["Text", "text", "color"], ["Secondary text", "muted", "color"],
  ["Good / call", "mint", "color"], ["Bad / fold", "coral", "color"], ["Info", "sky", "color"],
  ["Card back A", "cardback1", "color"], ["Card back B", "cardback2", "color"],
  ["Card size", "bigcard-w", "range", 46, 76, "px"],
  ["Corner rounding", "radius-lg", "range", 4, 22, "px"],
  ["Text size", "fs", "range", 13, 17, "px"],
];

function applyVars(vars) {
  const rootEl = document.documentElement;
  for (const k of THEME_KEYS) rootEl.style.removeProperty("--" + k);
  // when bigcard-w is present the three size vars below are DERIVED from
  // it, stale stored copies must not overwrite the derived values (they
  // used to pin villain cards at the old size after a slider change)
  const hasBig = vars && vars["bigcard-w"] !== undefined;
  for (const [k, v] of Object.entries(vars || {})) {
    if (hasBig && ["bigcard-h", "card-w", "card-h"].includes(k)) continue;
    rootEl.style.setProperty("--" + k, v);
    if (k === "bigcard-w") {
      const w = parseInt(v, 10);
      rootEl.style.setProperty("--bigcard-h", Math.round(w * 1.4) + "px");
      rootEl.style.setProperty("--card-w", Math.round(w * 0.73) + "px");
      rootEl.style.setProperty("--card-h", Math.round(w * 1.02) + "px");
    }
  }
  const themeColor = getComputedStyle(rootEl).getPropertyValue("--bg0").trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && themeColor) meta.setAttribute("content", themeColor);
}

function currentVars() {
  const cs = getComputedStyle(document.documentElement);
  const out = {};
  for (const k of THEME_KEYS) out[k] = cs.getPropertyValue("--" + k).trim();
  return out;
}

function applyThemeByName(name) {
  const t = THEMES[name];
  if (!t) return;
  localStorage.osTheme = name;
  localStorage.removeItem("osThemeCustom");
  applyVars(t.vars);
}

function applyCustom(vars) {
  localStorage.osTheme = "custom";
  localStorage.osThemeCustom = JSON.stringify(vars);
  applyVars(vars);
}

function themeInit() {
  // one-time migration: "workspace" was the old default and mostly got
  // saved by the picker, not chosen. Move those devices to the house
  // Card Room look once; anyone who re-picks Workspace after keeps it.
  try {
    if (localStorage.osTheme === "workspace" && localStorage.osThemeMigrated !== "1") {
      localStorage.osTheme = "cardroom";
    }
    localStorage.osThemeMigrated = "1";
  } catch (e) {}
  const name = localStorage.osTheme || "cardroom";
  if (name === "custom" && localStorage.osThemeCustom) {
    try { applyVars(JSON.parse(localStorage.osThemeCustom)); return; } catch (e) { /* fall through */ }
  }
  if (THEMES[name]) applyVars(THEMES[name].vars);
}

function buildThemeUI() {
  const grid = $("theme-grid");
  grid.innerHTML = "";
  const active = localStorage.osTheme || "cardroom";
  for (const [name, t] of Object.entries(THEMES)) {
    const bg = t.vars.bg0 || "#0c0f14";
    const dot = t.vars.gold || "#f0b445";
    const d = document.createElement("div");
    d.className = "swatch" + (name === active ? " active" : "");
    d.style.background = bg;
    d.style.color = t.vars.text || "#e9eef5";
    d.setAttribute("role", "button");
    d.setAttribute("tabindex", "0");
    d.setAttribute("aria-pressed", name === active ? "true" : "false");
    d.innerHTML = '<span class="dot" style="background:' + dot + '"></span>' + t.label;
    d.onclick = () => { applyThemeByName(name); buildThemeUI(); };
    grid.appendChild(d);
  }
  const ed = $("theme-editor");
  ed.innerHTML = "";
  const cur = currentVars();
  let custom;
  try { custom = localStorage.osThemeCustom ? JSON.parse(localStorage.osThemeCustom) : { ...cur }; }
  catch (e) { custom = { ...cur }; }
  for (const [label, key, type, min, max, unit] of EDITOR_FIELDS) {
    const row = document.createElement("div");
    row.className = "themerow";
    if (type === "color") {
      const val = toHex((custom[key] || cur[key] || "#888888"));
      row.innerHTML = '<label>' + label + '</label><input type="color" value="' + val + '">';
      row.querySelector("input").oninput = (e) => { custom[key] = e.target.value; applyCustom(custom); };
    } else {
      const val = parseInt(custom[key] || cur[key] || min, 10);
      row.innerHTML = '<label>' + label + '</label><input type="range" min="' + min + '" max="' + max +
        '" value="' + val + '"><span class="rangeval">' + val + unit + '</span>';
      const inp = row.querySelector("input");
      inp.oninput = (e) => {
        custom[key] = e.target.value + unit;
        row.querySelector(".rangeval").textContent = e.target.value + unit;
        applyCustom(custom);
      };
    }
    ed.appendChild(row);
  }
}

function toHex(c) {
  c = String(c).trim();
  if (c.startsWith("#")) return c.length === 4 ? "#" + [...c.slice(1)].map((x) => x + x).join("") : c.slice(0, 7);
  const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) return "#" + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, "0")).join("");
  return "#888888";
}

function themeExport() {
  const vars = localStorage.osThemeCustom ||
    JSON.stringify((THEMES[localStorage.osTheme || "workspace"] || THEMES.workspace).vars);
  navigator.clipboard.writeText("OS1:" + btoa(vars));
  toast("theme share-code copied, send it to a mate");
}

function themeImport() {
  const code = prompt("Paste a theme share-code (OS1:...)");
  if (!code || !code.startsWith("OS1:")) return;
  try {
    const vars = JSON.parse(atob(code.slice(4)));
    applyCustom(vars);
    buildThemeUI();
    toast("theme applied");
  } catch (e) { toast("couldn't read that code"); }
}

/* ---- "?" explainers: every control gets a click-for-explanation ---- */

const INFO = {
  "multiway": { t: "Multiway (3-way) pots", b: `How often a graded hand in <b>Part-solved</b>
    reaches the flop three-way: mixed in with heads-up pots, three-way only, or off. Three-way pots
    are graded against a sampled three-player solve, so their EVs are estimates, and a new
    three-way spot can take a few minutes to solve before its grade lands.<br><br>
    <b>Play</b> ignores the setting: at the bot table any number of players can see the flop,
    and nothing is graded.` },
  "skip-trash": { t: "Skip trash", b: `Doesn't deal you hands that your seat's preflop range
    almost never plays (under 5% frequency). Marginal, mixed-frequency hands are still dealt,
    and those are the ones worth practising. Turn this on to stop folding junk all day.` },
  "only-playable": { t: "Only playable", b: `Only deals hands your seat's preflop range plays at
    least half the time. Every hand you see is one you would normally enter the pot with, so the
    reps go on real decisions rather than folds.` },
  "table-size": { t: "Table size", b: `How many seats are dealt at the bot table. <b>Heads-up</b>
    (2) means you and one bot, and the small blind has the button. Six-max is standard online
    hold'em. Fewer players means wider ranges and more playable hands per hour.` },
  "game-mode": { t: "Game mode", b: `<b>Part-solved</b> grades your decisions after the flop at
    100bb: heads-up pots against the solved library, which plays every street to the river and
    grows every day, and three-way pots against a sampled three-player solve. A spot outside the
    library is solved live and its grade lands a moment later.<br><br>
    <b>Play</b> is no-limit hold'em against the house bots at any table size and depth, any bet
    size up to your stack, with a profit graph in Stats. <b>Nothing is graded.</b><br><br>
    <b>Instant</b>, a mode that deals only spots solved on every line to the river, is switched
    off and left out of the menu: no hold'em board is solved on every line yet.` },
  "stack-depth": { t: "Stack depth", b: `Starting stacks in big blinds (blinds are 0.5/1). Strategy
    changes a lot with depth: shorter stacks push you towards committing sooner, and deeper
    stacks make position and the strongest hands worth more.<br><br>
    The solved library is at <b>100bb</b>, so for now graded hands are dealt at 100bb whatever this says.
    Play mode deals every depth.` },
  "pace": { t: "Opponent speed", b: `How opponent actions play out after you act:<br><br>
    <b>Instant</b>: everything appears at once.<br>
    <b>Quick / normal / slow</b>: each opponent action lands one at a time at that pace, like a
    real table.<br>
    <b>Step-by-step</b>: nothing moves until you click the table or press space, read every
    action at your own speed.` },
  "auto-deal": { t: "Auto-deal", b: `Deals the next hand automatically a moment after each hand
    ends. Turn it off if you want to sit with the coaching card first.` },
  "queue-badge": { t: "Solver queue", b: `What the solving engine is doing right now. A spot your
    hand needs goes to the front of the queue, so a live solve for your grade is not held up
    behind other work.` },
  "stats": { t: "The header numbers", b: `<b>Graded</b>, decisions graded (plus any still analysing).<br>
    <b>Accuracy</b>, % of graded decisions rated <i>ok</i>.<br>
    <b>EV lost</b>, total big blinds your postflop mistakes cost against the best option.<br>
    <b>Streak</b>, consecutive days of real training.` },
  "tabs": { t: "The panels", b: `<b>Coach</b>, the live feed: in Part-solved every graded decision
    appears here as you play, with what each option was worth and why.<br>
    <b>Analyse</b>, open exploration: pick a matchup and a flop, then walk the betting lines.` },
  "severity": { t: "What the grades mean", b: `Decisions after the flop are graded by how much EV
    they give up, measured as a % of the pot:<br><br>
    <b>ok</b>, within 1% of pot of the best option, which includes every action the solved
    strategy mixes between.<br>
    <b>inaccuracy</b>, 1-3% of pot lost. Style points, not real damage.<br>
    <b>mistake</b>, 3-8% of pot lost.<br>
    <b>blunder</b>, over 8% of pot. These are where your money goes.<br><br>
    A <b>mix N%</b> chip means the solved strategy takes your action N% of the time in that spot,
    so a near-mixed spot is a close call rather than an error.<br><br>
    <b>expl N%</b> on a card is the solve's own accuracy figure (exploitability): how far the
    solution is from a perfect equilibrium, in % of pot. Lower is tighter.` },
  "selfplay": { t: "Self-play (operator)", b: `Bots play full hands against themselves and every
    street reached gets solved into the cache along realistic lines. Server-operator control.` },
  "grinder": { t: "Grinder (operator)", b: `Systematically pre-solves sampled flops and expands
    every completed solve into next-street coverage (including check-raise lines). Server-operator
    control.` },
};

let _infoOpenFor = null;

function openInfo(key, anchor) {
  const info = INFO[key];
  if (!info) return;
  let pop = $("infopop");
  if (!pop) {
    pop = document.createElement("div");
    pop.id = "infopop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "false");
    pop.setAttribute("tabindex", "-1");
    document.body.appendChild(pop);
  }
  if (_infoOpenFor === key && !pop.classList.contains("hidden")) { closeInfo(); return; }
  _infoOpenFor = key;
  pop.setAttribute("aria-label", info.t);
  pop.innerHTML = `<div class="infohead"><b>${info.t}</b>
    <button class="xbtn" aria-label="Close explanation" onclick="closeInfo()">✕</button></div>
    <div class="infobody">${info.b}</div>`;
  pop.classList.remove("hidden");
  const r = anchor.getBoundingClientRect();
  const w = Math.min(360, window.innerWidth - 20);
  pop.style.width = w + "px";
  let left = Math.min(r.left, window.innerWidth - w - 10);
  pop.style.left = Math.max(10, left) + "px";
  const below = r.bottom + 8;
  pop.style.top = (below + 300 < window.innerHeight ? below : Math.max(10, r.top - Math.min(320, pop.offsetHeight) - 8)) + "px";
  pop.focus();
}

function closeInfo() {
  const pop = $("infopop");
  if (pop) pop.classList.add("hidden");
  _infoOpenFor = null;
}

function infoBtn(key, label) {
  const b = document.createElement("button");
  b.className = "infobtn";
  b.textContent = "?";
  b.setAttribute("aria-label", `Explain: ${label || (INFO[key] || {}).t || key}`);
  b.onclick = (e) => { e.stopPropagation(); openInfo(key, b); };
  return b;
}

function attachInfoButtons() {
  // tolerant: one control moving or being removed must not stop every
  // other explain button from attaching
  const put = (el, key) => {
    try {
      if (!el || el.dataset.hasInfo) return;
      // settings rows now carry their own (?) <details class="sethint">
      // toggle; injecting a second "?" beside it doubled the clutter the
      // redesign was asked to remove
      const row = el.closest(".setrow");
      if (row && row.querySelector("details.sethint")) return;
      // never attach to a hidden control: the compat checkbox
      // #chk-multiway is display:none and its "?" floated in space
      if (el.offsetParent === null) return;
      el.dataset.hasInfo = "1"; el.after(infoBtn(key));
    } catch (e) { /* control not present in this build */ }
  };
  put($("chk-notrash").closest("label"), "skip-trash");
  put($("chk-playable").closest("label"), "only-playable");
  put($("table-size"), "table-size");
  put($("game-mode"), "game-mode");
  put($("stack-depth"), "stack-depth");
  put($("pace"), "pace");
  put($("chk-autodeal").closest("label"), "auto-deal");
  put($("queue-badge"), "queue-badge");
  const statbar = $("statbar");
  if (statbar && !statbar.dataset.hasInfo) { statbar.dataset.hasInfo = "1"; statbar.appendChild(infoBtn("stats", "the header numbers")); }
  const tabs = document.querySelector(".side-tabs");
  if (tabs && !tabs.dataset.hasInfo) { tabs.dataset.hasInfo = "1"; tabs.appendChild(infoBtn("tabs", "the panels")); }
}

// severity chips in any grade card explain themselves on click
document.addEventListener("click", (e) => {
  if (e.target instanceof Element) {
    const sev = e.target.closest(".sev");
    if (sev) { openInfo("severity", sev); return; }
    if (!e.target.closest("#infopop") && !e.target.closest(".infobtn")) closeInfo();
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeInfo(); });

/* ---- modal focus management ---- */
// one observer covers every open/close path (buttons, Escape, backdrop
// click): focus moves into the dialog on open, back to the opener on close
(function modalFocus() {
  let opener = null;
  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      const el = m.target;
      const nowHidden = el.classList.contains("hidden");
      const wasHidden = (m.oldValue || "").split(/\s+/).includes("hidden");
      if (wasHidden && !nowHidden) {
        opener = document.activeElement;
        const dlg = el.querySelector(".modal");
        if (dlg) dlg.focus();
      } else if (!wasHidden && nowHidden) {
        if (opener && document.body.contains(opener)) opener.focus();
        opener = null;
      }
    }
  });
  document.querySelectorAll(".modal-backdrop").forEach((el) =>
    obs.observe(el, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }));
})();

/* ---- boot extras ---- */
(function initExtras() {
  themeInit();
  const ad = $("chk-autodeal");
  // default ON (owner, 2026-09-15: "auto deal should be default"). It was
  // default OFF from 2026-08-19 because it surprised bot-table players;
  // anyone who switched it off keeps it off ("0" sticks).
  // ONE-TIME RESET to on (owner, 2026-09-15: auto-deal still did not deal
  // for him): a "0" saved under the old off-by-default kept it off. After
  // this, switching it off sticks again.
  try {
    if (localStorage.osAutoDealV !== "2") {
      localStorage.osAutoDeal = "1";
      localStorage.osAutoDealV = "2";
    }
  } catch (e) {}
  ad.checked = localStorage.osAutoDeal !== "0";
  ad.onchange = () => {
    localStorage.osAutoDeal = ad.checked ? "1" : "0";
    // arm on the CURRENT hand too: enabling it while the "Next hand"
    // button was already up used to do nothing until one manual deal,
    // because the timer only ever armed inside the finished render
    if (ad.checked && typeof state !== "undefined" && state && state.finished
        && typeof renderActions === "function") {
      renderActions();
    }
  };
  const wd = $("chk-whydetail");
  if (wd) {
    try { wd.checked = localStorage.osWhyDetail === "1"; } catch (e) {}
    wd.onchange = () => {
      try { localStorage.osWhyDetail = wd.checked ? "1" : "0"; } catch (e) {}
      if (typeof renderCoachList === "function") renderCoachList();
    };
  }
  const sn = $("chk-sound");
  sn.checked = localStorage.osSound === "1";
  sn.onchange = () => { localStorage.osSound = sn.checked ? "1" : "0"; if (sn.checked) sfx("ok"); };
  $("theme-btn").onclick = () => { buildThemeUI(); $("theme-modal").classList.remove("hidden"); };
  $("help-btn").onclick = () => $("help-modal").classList.remove("hidden");
  const setBtn = $("settings-btn");
  if (setBtn) setBtn.onclick = () => $("settings-modal").classList.remove("hidden");
  document.querySelectorAll(".modal-backdrop").forEach((m) => {
    m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
  });
  fetch("/api/stats").then((r) => r.json()).then((res) => {
    if (res.day_streak > 0) {
      $("st-streak-wrap").style.display = "";
      $("st-streak").textContent = "🔥 " + res.day_streak;
      $("st-streak-wrap").title = res.day_streak + "-day training streak, ten graded decisions a day keep it alive";
    }
  }).catch(() => {});
  // first visit: no modal ambush, the Coach panel's empty state carries
  // a small "how it works" button instead
  localStorage.osSeen = "1";
  attachInfoButtons();

  // feedback
  let fbContext = null;
  window.feedbackOpen = (context) => {
    fbContext = context || null;
    $("fb-status").textContent = context ? "the failing hand history is attached automatically" : "";
    $("feedback-modal").classList.remove("hidden");
    $("fb-text").focus();
  };
  $("feedback-btn").onclick = () => feedbackOpen();
  $("fb-send").onclick = async () => {
    const text = $("fb-text").value.trim();
    if (!text) { $("fb-status").textContent = "write something first"; return; }
    $("fb-send").disabled = true;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, context: fbContext }),
      });
      if (!res.ok) throw new Error((await res.json()).detail || res.status);
      $("fb-text").value = "";
      $("feedback-modal").classList.add("hidden");
      toast("feedback sent, cheers");
    } catch (e) {
      $("fb-status").textContent = "couldn't send: " +
        (typeof e.message === "string" && e.message !== "[object Object]"
          ? e.message : "the attachment was too large, trim the paste");
    } finally {
      $("fb-send").disabled = false;
    }
  };

  // Cache coverage for the selected stack depth. Operator-only: the stat
  // is hidden for players, and polling a sampled coverage scan every five
  // minutes for every visitor is real load on the serving box for a number
  // nobody is looking at.
  const covWrap = $("st-cov-wrap");
  const showsCov = () => covWrap && covWrap.style.display !== "none";
  const refreshCov = async () => {
    if (!showsCov()) return;
    try {
      const depth = $("stack-depth").value;
      const r = await fetch(`/api/cachecov?depth=${depth}`).then((x) => x.json());
      $("st-cov").textContent = r.sampled ? r.pct + "%" : "–";
    } catch (e) { /* cosmetic */ }
  };
  refreshCov();
  $("stack-depth").addEventListener("change", () => setTimeout(refreshCov, 100));
  setInterval(refreshCov, 300000);
})();

/* The five-card and six-card hold'em range panel that lived here is gone:
   this is a hold'em site and /plo5-preflop-ranges has no analogue. */
