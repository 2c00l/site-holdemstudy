/* The two tool pages: the starting-hand checker on /plo-starting-hands and
   the equity calculator on /plo-equity-calculator. The pages are complete
   without this file; it adds the card picker and talks to
   /api/starting-hands/check (a table lookup) and /api/equity (the engine).

   /holdem-starting-hands loads this file too, and correctly does nothing
   with it: that page has no #sh-form, so checker() returns at its first
   line and the Omaha equity-calculator link it would print is never
   printed. */
"use strict";

// Cards in a hand. Two in hold'em, four in the Omaha build this forked from.
// It was written INSIDE the comment above, so the checker threw a
// ReferenceError on its first card the moment anybody typed one.
const HOLE_CARDS = 2;
(function () {
  const RANKS = "AKQJT98765432";
  const SUITS = "shdc";
  const PIP = { s: "♠", h: "♥", d: "♦", c: "♣" };
  const RW = { A: "Ace", K: "King", Q: "Queen", J: "Jack", T: "Ten", 9: "Nine", 8: "Eight",
    7: "Seven", 6: "Six", 5: "Five", 4: "Four", 3: "Three", 2: "Two" };
  const SW = { s: "spades", h: "hearts", d: "diamonds", c: "clubs" };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const split = (h) => (h.match(/../g) || []);
  const cardHTML = (c, cls) =>
    `<span class="pc ${c[1]}${cls ? " " + cls : ""}" data-rank="${c[0]}" data-pip="${PIP[c[1]]}" ` +
    `role="img" aria-label="${RW[c[0]]} of ${SW[c[1]]}"></span>`;
  const handHTML = (h, cls) => `<span class="hand">${split(h).map((c) => cardHTML(c, cls === undefined ? "sm" : cls)).join("")}</span>`;
  const pretty = (cards) => cards.join(" ");
  const fmt = (x, d) => Number(x).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x, d) => (x * 100).toFixed(d === undefined ? 1 : d) + "%";
  const money = (x) => "$" + Number(x).toFixed(2);

  /* ------------------------------------------------ shared poker maths
     Every function here has an exact twin in backend/plo/pokermath.py,
     stated in words there; this file keeps only the formula so the two
     cannot silently drift the way a copy-pasted constant can.
     backend/tests/test_poker_tools_js_parity.py runs these under node and
     checks they agree with the Python module on the same inputs. */
  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
    return r;
  }
  function outsProbabilities(outs, toCome) {
    const unseen = toCome === 1 ? 46 : 47;
    const nextCard = outs / unseen;
    if (toCome === 1) {
      return { unseen, next_card: nextCard, river: nextCard, by_river: nextCard, rule_of: Math.min(100, outs * 2) };
    }
    const river = outs / (unseen - 1);
    const byRiver = 1 - comb(unseen - outs, 2) / comb(unseen, 2);
    return { unseen, next_card: nextCard, river, by_river: byRiver, rule_of: Math.min(100, outs * 4) };
  }
  function equityNeededToCall(pot, bet) { return bet / (pot + 2 * bet); }
  function minimumDefenseFrequency(pot, bet) { return pot / (pot + bet); }
  function bluffBreakevenFrequency(pot, bet) { return bet / (pot + bet); }
  function impliedOddsNeeded(pot, bet, equity) {
    return Math.max(0, bet / equity - (pot + 2 * bet));
  }
  function erf(x) {
    // Abramowitz & Stegun 7.1.26: max absolute error 1.5e-7, plenty for a
    // percentage shown to one or two decimals.
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741,
      a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    const t = 1 / (1 + p * x);
    const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return sign * y;
  }
  function normalCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  const Z_70 = 1.0364333894937898, Z_95 = 1.959963984540054;
  function varianceStats(winrate100, stdev100, hands) {
    const n = hands / 100;
    const mean = winrate100 * n;
    const sd = stdev100 * Math.sqrt(n);
    const pLoss = sd > 0 ? normalCdf(-mean / sd) : (mean < 0 ? 1 : 0);
    return {
      mean_bb: mean, sd_bb: sd,
      ci70_low: mean - Z_70 * sd, ci70_high: mean + Z_70 * sd,
      ci95_low: mean - Z_95 * sd, ci95_high: mean + Z_95 * sd,
      p_loss: pLoss,
    };
  }
  function ruinProbability(winrate100, stdev100, amountBb) {
    if (winrate100 <= 0) return 1;
    if (stdev100 <= 0) return 0;
    return Math.exp((-2 * winrate100 * amountBb) / (stdev100 * stdev100));
  }
  function icmEquity(stacks, payouts) {
    const n = stacks.length;
    if (!n) return [];
    if (!payouts.length) return stacks.map(() => 0);
    const memo = new Map();
    function rec(idxs, ps) {
      const key = idxs.join(",") + "|" + ps.length;
      if (memo.has(key)) return memo.get(key);
      const tot = idxs.reduce((a, i) => a + stacks[i], 0);
      const eq = new Array(idxs.length).fill(0);
      for (let ii = 0; ii < idxs.length; ii++) {
        const pFirst = stacks[idxs[ii]] / tot;
        eq[ii] += pFirst * ps[0];
        if (idxs.length > 1 && ps.length > 1) {
          const restIdxs = idxs.filter((_, k) => k !== ii);
          const restEq = rec(restIdxs, ps.slice(1));
          restIdxs.forEach((origIdx, k) => {
            const pos = idxs.indexOf(origIdx);
            eq[pos] += pFirst * restEq[k];
          });
        }
      }
      memo.set(key, eq);
      return eq;
    }
    return rec(stacks.map((_, i) => i), payouts);
  }

  /* "As ah, 10d" -> {cards:["As","Ah","Td"]} or {err}. Tolerant of case,
     spaces, commas and a typed 10. */
  function parse(text) {
    let s = String(text || "").replace(/[\s,]+/g, "").replace(/10/g, "T");
    if (!s) return { cards: [] };
    if (/^(random|rnd|any|\?)$/i.test(s)) return { cards: [], random: true };
    if (s.length % 2) return { err: "each card is two characters, like As or Td" };
    const out = [];
    for (let i = 0; i < s.length; i += 2) {
      const r = s[i].toUpperCase(), su = s[i + 1].toLowerCase();
      if (RANKS.indexOf(r) < 0 || SUITS.indexOf(su) < 0)
        return { err: `${s.slice(i, i + 2)} is not a card` };
      const c = r + su;
      if (out.indexOf(c) >= 0) return { err: `${c} is there twice` };
      out.push(c);
    }
    return { cards: out };
  }

  /* ------------------------------------------------ theme, as the course */
  (function theme() {
    const btn = $("theme-toggle");
    if (!btn) return;
    const root = document.documentElement;
    const ORDER = ["light", "dark", "auto"];
    const ICON = { light: "&#9789;", dark: "&#9788;", auto: "&#9681;" };
    const saved = () => {
      try { const v = localStorage.getItem("osCourseTheme"); return (v === "dark" || v === "light") ? v : "auto"; }
      catch (e) { return "auto"; }
    };
    const paint = () => { btn.innerHTML = ICON[saved()]; };
    btn.onclick = () => {
      const next = ORDER[(ORDER.indexOf(saved()) + 1) % ORDER.length];
      try {
        if (next === "auto") localStorage.removeItem("osCourseTheme");
        else localStorage.setItem("osCourseTheme", next);
      } catch (e) {}
      if (next === "auto") root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", next);
      paint();
    };
    paint();
  })();

  /* ------------------------------------------------ the card picker */
  function buildPicker(el, onPick) {
    if (!el) return null;
    let h = "";
    for (const s of SUITS) for (const r of RANKS)
      h += `<button type="button" class="${s}" data-card="${r + s}" aria-label="${RW[r]} of ${SW[s]}">${r === "T" ? "10" : r}${PIP[s]}</button>`;
    el.innerHTML = h;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-card]");
      if (b && !b.disabled) onPick(b.dataset.card);
    });
    return (used, full) => {
      el.querySelectorAll("button").forEach((b) => {
        b.disabled = full || used.has(b.dataset.card);
      });
    };
  }

  function dealRandom(k, exclude) {
    const deck = [];
    for (const r of RANKS) for (const s of SUITS) if (!exclude.has(r + s)) deck.push(r + s);
    const out = [];
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(Math.random() * (deck.length - i));
      [deck[i], deck[j]] = [deck[j], deck[i]];
      out.push(deck[i]);
    }
    return out;
  }

  /* ------------------------------------------------ starting-hand checker */
  function checker() {
    const form = $("sh-form"), inp = $("sh-input"), slots = $("sh-slots"), res = $("sh-result");
    if (!form || !inp) return;
    const setPicker = buildPicker($("sh-picker"), (c) => {
      const p = parse(inp.value);
      const cards = (p.cards || []).slice(0, HOLE_CARDS);
      if (cards.length >= HOLE_CARDS || cards.indexOf(c) >= 0) return;
      cards.push(c);
      inp.value = pretty(cards);
      sync();
      if (cards.length === HOLE_CARDS) run();
    });
    function sync() {
      const p = parse(inp.value);
      const cards = p.cards || [];
      inp.classList.toggle("bad", !!p.err || cards.length > HOLE_CARDS);
      let h = "";
      for (let i = 0; i < HOLE_CARDS; i++) h += cards[i] ? cardHTML(cards[i]) : '<span class="pc empty"></span>';
      slots.innerHTML = h;
      if (setPicker) setPicker(new Set(cards), cards.length >= HOLE_CARDS);
    }
    function show(html, bad) {
      res.hidden = false;
      res.classList.toggle("bad", !!bad);
      res.innerHTML = html;
    }
    async function run(ev) {
      if (ev) ev.preventDefault();
      const p = parse(inp.value);
      if (p.err) return show(esc(p.err), true);
      if ((p.cards || []).length !== HOLE_CARDS) return show("A hold'em hand is two cards.", true);
      const hand = p.cards.join("");
      show("Looking it up…");
      try {
        const r = await fetch("/api/starting-hands/check?hand=" + encodeURIComponent(hand));
        const j = await r.json();
        if (!r.ok) return show(esc(j.detail || "Could not check that hand."), true);
        const top = j.top >= 10 ? fmt(j.top, 0) : j.top >= 1 ? fmt(j.top, 1) : fmt(Math.max(j.top, 0.01), 2);
        show(
          `<div>${handHTML(j.hand, "")}</div>` +
          `<div class="nums">` +
          `<div><b>${fmt(j.hu, 1)}%</b><span>against one random hand</span></div>` +
          `<div><b>${fmt(j.four, 1)}%</b><span>of the pot against three random hands</span></div>` +
          `<div><b>top ${top}%</b><span>of all ${j.hands.toLocaleString("en-GB")} starting hands</span></div></div>` +
          `<div class="meter" aria-hidden="true"><i style="left:${Math.min(100, Math.max(0, j.stronger_than)).toFixed(2)}%"></i></div>` +
          `<div class="meterlab" aria-hidden="true"><span>weakest</span><span>strongest</span></div>` +
          `<p class="fine">Number <b>${j.rank.toLocaleString("en-GB")}</b> of ${j.classes.toLocaleString("en-GB")} distinct hands, ` +
          `ranked by all-in equity against one random hand. Measured over ${j.deals.toLocaleString("en-GB")} deals, ` +
          `standard error at most ${fmt(j.error_points, 2)} points. ` +
          `<a href="/plo-equity-calculator?h=${j.hand},random#calc">Put it against other hands in the equity calculator</a></p>`);
        try { history.replaceState(null, "", "?hand=" + j.hand + "#checker"); } catch (e) {}
      } catch (e) {
        show("Could not calculate that. Try again.", true);
      }
    }
    form.addEventListener("submit", run);
    inp.addEventListener("input", sync);
    $("sh-clear").addEventListener("click", () => { inp.value = ""; res.hidden = true; sync(); });
    $("sh-random").addEventListener("click", () => {
      inp.value = pretty(dealRandom(4, new Set()));
      sync();
      run();
    });
    const q = new URLSearchParams(location.search).get("hand");
    if (q) { inp.value = pretty(parse(q).cards || []); sync(); run(); }
    else sync();
  }

  /* ------------------------------------------------ equity calculator */
  function calculator() {
    const form = $("eq-form"), box = $("eq-players"), boardInp = $("eq-board"), res = $("eq-result");
    if (!form || !box) return;
    let n = 4;
    let active = null;
    const players = () => Array.from(box.querySelectorAll(".player"));
    const fields = () => players().map((p) => p.querySelector("input")).concat([boardInp]);
    const cap = (inp) => (inp === boardInp ? 5 : n);

    const setPicker = buildPicker($("eq-picker"), (c) => {
      if (!active) active = firstOpen() || fields()[0];
      const p = parse(active.value);
      const cards = p.random ? [] : (p.cards || []);
      if (cards.length >= cap(active)) {
        const nx = firstOpen();
        if (!nx) return;
        setActive(nx);
        return setPicker && pickInto(nx, c);
      }
      pickInto(active, c);
    });
    function pickInto(inp, c) {
      const p = parse(inp.value);
      const cards = p.random ? [] : (p.cards || []);
      if (cards.indexOf(c) >= 0 || cards.length >= cap(inp)) return;
      cards.push(c);
      inp.value = pretty(cards);
      if (cards.length >= cap(inp)) { const nx = firstOpen(); if (nx) setActive(nx); }
      sync();
    }
    function firstOpen() {
      return fields().find((f) => {
        const p = parse(f.value);
        return !p.random && !p.err && (p.cards || []).length < cap(f);
      }) || null;
    }
    function setActive(inp) {
      active = inp;
      players().forEach((p) => p.classList.toggle("active", p.querySelector("input") === inp));
      $("eq-boardbox").classList.toggle("active", inp === boardInp);
    }
    function renumber() {
      players().forEach((p, i) => {
        p.dataset.i = i;
        const inp = p.querySelector("input");
        inp.id = "eq-h" + i;
        const lab = p.querySelector("label");
        lab.htmlFor = inp.id;
        lab.textContent = "Hand " + (i + 1);
        p.querySelector('[data-act="remove"]').hidden = players().length <= 2;
      });
      $("eq-add").hidden = players().length >= 4;
    }
    function sync() {
      const used = new Set();
      fields().forEach((inp) => {
        const p = parse(inp.value);
        const cards = p.cards || [];
        const want = cap(inp);
        const bad = !!p.err || (inp === boardInp
          ? (cards.length > 5 || [0, 3, 4, 5].indexOf(cards.length) < 0 && document.activeElement !== inp && cards.length > 0 && cards.length < 3)
          : cards.length > want);
        inp.classList.toggle("bad", bad);
        const pv = inp.parentElement.querySelector(".preview");
        if (pv) pv.innerHTML = p.random ? '<span class="randomtag">Random hand, dealt fresh each time</span>'
          : cards.map((c) => cardHTML(c, "sm")).join("");
        cards.forEach((c) => used.add(c));
      });
      if (setPicker) setPicker(used, false);
      renumber();
    }
    function setGame(k) {
      n = k;
      document.querySelectorAll("#eq-game button").forEach((b) => {
        const on = Number(b.dataset.n) === k;
        b.classList.toggle("sel", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const ph = { 4: "As Ah Ks Kh", 5: "As Ah Ks Kh Qd", 6: "As Ah Ks Kh Qd Jd" }[k];
      players().forEach((p) => { p.querySelector("input").placeholder = ph; });
      sync();
    }
    function addPlayer(val) {
      if (players().length >= 4) return null;
      const p = players()[0].cloneNode(true);
      p.classList.remove("active");
      p.querySelector("input").value = val || "";
      box.appendChild(p);
      wirePlayer(p);
      sync();
      return p;
    }
    function wirePlayer(p) {
      const inp = p.querySelector("input");
      inp.addEventListener("focus", () => setActive(inp));
      inp.addEventListener("input", sync);
      p.addEventListener("click", (e) => { if (!e.target.closest("button")) setActive(inp); });
      p.querySelector('[data-act="random"]').addEventListener("click", () => {
        inp.value = "random"; sync(); const nx = firstOpen(); if (nx) setActive(nx);
      });
      p.querySelector('[data-act="remove"]').addEventListener("click", () => {
        if (players().length <= 2) return;
        if (active === inp) active = null;
        p.remove();
        sync();
      });
    }
    function show(html, bad) {
      res.hidden = false;
      res.classList.toggle("bad", !!bad);
      res.innerHTML = html;
    }
    function methodLine(j) {
      if (j.method === "exact") {
        const what = j.board ? "runout" : "board";
        return `Exact: every one of the ${j.deals.toLocaleString("en-GB")} possible ${what}${j.deals === 1 ? "" : "s"} dealt once.`;
      }
      return `Sampled: ${j.deals.toLocaleString("en-GB")} random deals, standard error at most ${fmt(j.error_points, 2)} points.`;
    }
    async function run(ev) {
      if (ev) ev.preventDefault();
      const hands = [];
      for (const inp of players().map((p) => p.querySelector("input"))) {
        const p = parse(inp.value);
        if (p.err) return show(esc(p.err), true);
        if (p.random) { hands.push("random"); continue; }
        if (!p.cards.length) continue;
        if (p.cards.length !== n)
          return show(`Every hand needs ${n} cards (or choose Random hand). Switch to ${p.cards.length >= 4 && p.cards.length <= 6 ? "hold'em" + (p.cards.length === 4 ? "" : p.cards.length) + " above" : "four, five or six cards"}.`, true);
        hands.push(p.cards.join(""));
      }
      if (hands.length < 2) return show("Enter at least two hands, or one hand and a random one.", true);
      if (hands.every((h) => h === "random")) return show("At least one hand has to be known.", true);
      const b = parse(boardInp.value);
      if (b.err) return show(esc(b.err), true);
      if ([0, 3, 4, 5].indexOf(b.cards.length) < 0)
        return show("A board is a flop (3 cards), a turn (4) or a river (5).", true);
      const board = b.cards.join("");
      const go = $("eq-go");
      go.disabled = true;
      show("Dealing it out…");
      try {
        const q = "h=" + hands.join(",") + (board ? "&b=" + board : "");
        const r = await fetch("/api/equity?" + q);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return show(esc(j.detail || "Could not calculate that."), true);
        const rows = j.players.map((p) =>
          `<div class="eqrow">${p.hand === "random" ? '<span class="rlab">Random hand</span>' : handHTML(p.hand)}<span></span>` +
          `<div><div class="eq">${fmt(p.equity, 2)}%</div><div class="wt">win ${fmt(p.win, 2)}% · tie ${fmt(p.tie, 2)}%</div></div>` +
          `<div class="bar"><i style="width:${p.equity.toFixed(2)}%"></i></div></div>`).join("");
        show(`<div class="eqrows">${rows}</div><p class="fine">${methodLine(j)}</p>`);
        try { history.replaceState(null, "", "?" + q + "#calc"); } catch (e) {}
      } catch (e) {
        show("Could not calculate that. Try again.", true);
      } finally {
        go.disabled = false;
      }
    }

    players().forEach(wirePlayer);
    boardInp.addEventListener("focus", () => setActive(boardInp));
    boardInp.addEventListener("input", sync);
    $("eq-boardbox").addEventListener("click", (e) => { if (e.target !== boardInp) setActive(boardInp); });
    document.querySelectorAll("#eq-game button").forEach((b) =>
      b.addEventListener("click", () => {
        const k = Number(b.dataset.n);
        if (k === n) return;
        // a size change makes the typed hands wrong: clear them, keep randoms
        players().forEach((p) => {
          const inp = p.querySelector("input");
          if (!parse(inp.value).random) inp.value = "";
        });
        res.hidden = true;
        setGame(k);
        setActive(firstOpen() || fields()[0]);
      }));
    $("eq-add").addEventListener("click", () => { const p = addPlayer(""); if (p) setActive(p.querySelector("input")); });
    $("eq-clear").addEventListener("click", () => {
      while (players().length > 2) players()[players().length - 1].remove();
      fields().forEach((f) => { f.value = ""; });
      res.hidden = true;
      sync();
      setActive(fields()[0]);
    });
    form.addEventListener("submit", run);

    // ?h=AsAhKsKh,random&b=Kh7h2c loads a question (the worked examples link here)
    const qs = new URLSearchParams(location.search);
    const qh = (qs.get("h") || "").split(",").filter(Boolean).slice(0, 4);
    if (qh.length >= 2) {
      const sizes = qh.map((h) => parse(h)).filter((p) => p.cards && p.cards.length).map((p) => p.cards.length);
      if (sizes.length && [4, 5, 6].indexOf(sizes[0]) >= 0) setGame(sizes[0]);
      while (players().length < qh.length) addPlayer("");
      players().forEach((p, i) => {
        const pr = parse(qh[i]);
        p.querySelector("input").value = pr.random ? "random" : pretty(pr.cards || []);
      });
      boardInp.value = pretty(parse(qs.get("b") || "").cards || []);
      sync();
      run();
    } else {
      sync();
    }
    setActive(firstOpen() || fields()[0]);
  }

  /* ------------------------------------------------ preflop range grid */
  function rangeGrid() {
    const sel = $("rg-spot"), gridEl = $("rg-grid"), metaEl = $("rg-meta"),
      legendEl = $("rg-legend"), readout = $("rg-readout"), dataEl = $("rg-data");
    if (!sel || !gridEl || !dataEl) return;
    const data = JSON.parse(dataEl.textContent);
    const byId = {};
    data.spots.forEach((s) => { byId[s.id] = s; });
    const RDESC = "AKQJT98765432";

    function cellName(r, c) {
      const hi = Math.min(r, c), lo = Math.max(r, c);
      if (r === c) return RDESC[r] + RDESC[r];
      return RDESC[hi] + RDESC[lo] + (c > r ? "s" : "o");
    }
    function cellFill(freqs, name) {
      const acts = freqs[name];
      if (!acts) return null;
      let pos = 0;
      const stops = [];
      data.action_order.forEach((a) => {
        const f = acts[a] || 0;
        if (f <= 0) return;
        stops.push(`${data.action_color[a]} ${(pos * 100).toFixed(3)}% ${((pos + f) * 100).toFixed(3)}%`);
        pos += f;
      });
      if (pos < 0.999) stops.push(`var(--surface-2) ${(pos * 100).toFixed(3)}% 100%`);
      return stops.length ? `linear-gradient(90deg, ${stops.join(", ")})` : null;
    }
    function cellInfo(freqs, name) {
      const acts = freqs[name] || {};
      const bits = [];
      let sum = 0;
      Object.keys(acts).forEach((a) => {
        if (acts[a] > 0) { bits.push(`${data.action_label[a]} ${(acts[a] * 100).toFixed(0)}%`); sum += acts[a]; }
      });
      const fold = Math.max(0, 1 - sum);
      if (fold > 0.001) bits.push(`fold ${(fold * 100).toFixed(0)}%`);
      return bits.length ? bits.join(", ") : "fold 100%";
    }
    function render(spot) {
      const base = new Set(spot.base);
      let cells = "";
      for (let r = 0; r < 13; r++) {
        for (let c = 0; c < 13; c++) {
          const name = cellName(r, c);
          if (!base.has(name)) {
            cells += `<div class="cell out" data-hand="${name}" data-info="not reached in this spot" title="${name}: not reached in this spot">${name}</div>`;
            continue;
          }
          const fill = cellFill(spot.freqs, name);
          const style = fill ? ` style="background:${fill}"` : "";
          const info = cellInfo(spot.freqs, name);
          cells += `<div class="cell" data-hand="${name}" data-info="${esc(info)}"${style} title="${name}: ${esc(info)}">${name}</div>`;
        }
      }
      gridEl.innerHTML = `<div class="rangegrid" role="img" aria-label="13 by 13 grid, ${esc(spot.title.toLowerCase())}">${cells}</div>`;
      const chips = spot.actions.map((a) =>
        `<span class="chip"><i style="background:${data.action_color[a] || "var(--muted)"}"></i>${data.action_label[a]} <b>${fmt(spot.shares[a], 1)}%</b></span>`).join("");
      const sizing = spot.sizing ? ` &middot; sizing ${esc(spot.sizing)}` : "";
      metaEl.innerHTML = `<div class="rgmeta"><span class="rgtitle">${esc(spot.title)}</span>` +
        `<span class="note">Base: ${esc(spot.base_note)} (${spot.base_combos.toLocaleString("en-GB")} combos)${sizing}</span></div>` +
        `<div class="chips">${chips}</div>`;
      if (legendEl) {
        let lg = "";
        data.action_order.forEach((a) => {
          if (spot.actions.indexOf(a) >= 0) lg += `<span><i style="background:${data.action_color[a]}"></i>${data.action_label[a]}</span>`;
        });
        lg += '<span><i style="background:var(--surface-2);border:1px solid var(--line-2)"></i>Fold</span>';
        lg += '<span><i style="background:repeating-linear-gradient(135deg,var(--surface-2),var(--surface-2) 2px,var(--line) 2px,var(--line) 4px)"></i>Not reached in this spot</span>';
        legendEl.innerHTML = `<div class="rglegend">${lg}</div>`;
      }
      if (readout) readout.textContent = "Hover or tap a cell to see its split.";
      try { history.replaceState(null, "", "?spot=" + spot.id + "#ranges"); } catch (e) {}
    }
    gridEl.addEventListener("click", (e) => {
      const c = e.target.closest(".cell");
      if (!c || !readout) return;
      readout.textContent = `${c.dataset.hand}: ${c.dataset.info}`;
    });
    sel.addEventListener("change", () => { const s = byId[sel.value]; if (s) render(s); });
    const q = new URLSearchParams(location.search).get("spot");
    if (q && byId[q]) { sel.value = q; render(byId[q]); }
  }

  /* ------------------------------------------------ hold'em equity calculator, click-only */
  function holdemCalc() {
    const go = $("hc-go"), result = $("hc-result"), pickerEl = $("hc-picker"), hint = $("hc-hint");
    if (!go || !pickerEl) return;
    const heroBox = $("hc-hero"), villainBox = $("hc-villain"), boardBox = $("hc-board");
    const heroSlots = $("hc-hero-slots"), villainSlots = $("hc-villain-slots"), boardSlots = $("hc-board-slots");
    const rangeSel = $("hc-range-select"), randomNote = $("hc-random-note");
    let hero = [], villain = [], board = [], mode = "hand", target = "hero";

    function used() { return new Set(hero.concat(villain, board)); }
    function usedExcept(group) {
      const s = new Set();
      if (group !== "hero") hero.forEach((c) => s.add(c));
      if (group !== "villain") villain.forEach((c) => s.add(c));
      if (group !== "board") board.forEach((c) => s.add(c));
      return s;
    }
    function targetIsFull() {
      if (target === "hero") return hero.length >= 2;
      if (target === "villain") return mode !== "hand" || villain.length >= 2;
      return board.length >= 5;
    }
    function syncPicker() { if (setPicker) setPicker(used(), targetIsFull()); }

    function setTarget(t) {
      if (t === "villain" && mode !== "hand") return;
      target = t;
      heroBox.classList.toggle("active", t === "hero");
      villainBox.classList.toggle("active", t === "villain");
      boardBox.classList.toggle("active", t === "board");
      hint.textContent = "Picking cards for " +
        (t === "hero" ? "hero's hand" : t === "villain" ? "villain's hand" : "the board") + ".";
      syncPicker();
    }
    function advanceIfFull() {
      if (target === "hero" && hero.length >= 2) {
        setTarget(mode === "hand" && villain.length < 2 ? "villain" : "board");
      } else if (target === "villain" && mode === "hand" && villain.length >= 2) {
        setTarget("board");
      }
    }
    function slotHTML(cards, want, group) {
      let out = "";
      cards.forEach((c, i) => {
        out += `<button type="button" class="pc pick ${c[1]}" data-group="${group}" data-idx="${i}" ` +
          `data-rank="${c[0]}" data-pip="${PIP[c[1]]}" aria-label="Remove ${RW[c[0]]} of ${SW[c[1]]}"></button>`;
      });
      for (let i = cards.length; i < want; i++) out += '<span class="slot-empty"></span>';
      return out;
    }
    function renderSlots() {
      heroSlots.innerHTML = slotHTML(hero, 2, "hero");
      villainSlots.innerHTML = mode === "hand" ? slotHTML(villain, 2, "villain") : "";
      const want = board.length <= 2 ? 3 : board.length === 3 ? 4 : board.length === 4 ? 5 : 5;
      boardSlots.innerHTML = slotHTML(board, want, "board");
    }
    [heroSlots, villainSlots, boardSlots].forEach((el) => {
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-group]");
        if (!b) return;
        const group = b.dataset.group, idx = Number(b.dataset.idx);
        if (group === "board") board.splice(idx);        // this card and everything after it
        else if (group === "hero") hero.splice(idx, 1);
        else villain.splice(idx, 1);
        renderSlots();
        syncPicker();
      });
    });
    const setPicker = buildPicker(pickerEl, (c) => {
      if (target === "hero") { if (hero.length < 2 && hero.indexOf(c) < 0) hero.push(c); }
      else if (target === "villain") { if (mode === "hand" && villain.length < 2 && villain.indexOf(c) < 0) villain.push(c); }
      else if (board.length < 5 && board.indexOf(c) < 0) board.push(c);
      renderSlots();
      advanceIfFull();
      syncPicker();
    });

    function setMode(m) {
      mode = m;
      villainBox.querySelectorAll(".eqmode button").forEach((b) => {
        const on = b.dataset.mode === m;
        b.classList.toggle("sel", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      $("hc-villain-hand").classList.toggle("off", m !== "hand");
      $("hc-villain-range").classList.toggle("on", m === "range");
      if (randomNote) randomNote.hidden = m !== "random";
      if (m !== "hand") { villain = []; if (target === "villain") setTarget("hero"); }
      renderSlots();
      syncPicker();
    }
    villainBox.querySelectorAll(".eqmode button[data-mode]").forEach((b) =>
      b.addEventListener("click", () => setMode(b.dataset.mode)));

    heroBox.addEventListener("click", (e) => {
      if (!e.target.closest("button")) setTarget("hero");
    });
    villainBox.addEventListener("click", (e) => {
      if (!e.target.closest("button") && !e.target.closest("select")) setTarget("villain");
    });
    boardBox.addEventListener("click", (e) => {
      if (!e.target.closest("button")) setTarget("board");
    });
    heroBox.querySelector('[data-act="hero-random"]').addEventListener("click", () => {
      hero = dealRandom(2, usedExcept("hero"));
      renderSlots(); syncPicker();
    });
    heroBox.querySelector('[data-act="hero-clear"]').addEventListener("click", () => {
      hero = []; renderSlots(); setTarget("hero");
    });
    villainBox.querySelector('[data-act="villain-clear"]').addEventListener("click", () => {
      villain = []; renderSlots(); syncPicker();
    });

    function show(html, bad) {
      result.hidden = false;
      result.classList.toggle("bad", !!bad);
      result.innerHTML = html;
    }
    async function compute() {
      if (hero.length !== 2) return show("Pick hero's two cards first.", true);
      if (mode === "hand" && villain.length !== 2)
        return show("Pick villain's two cards, or switch to a range or 'Any two cards'.", true);
      if (mode === "range" && !rangeSel.value)
        return show("Pick a range for the villain.", true);
      if ([0, 3, 4, 5].indexOf(board.length) < 0)
        return show("The board is empty (preflop), a flop (3 cards), a turn (4) or a river (5).", true);
      const q = new URLSearchParams();
      q.set("hero", hero.join(""));
      q.set("mode", mode);
      if (mode === "hand") q.set("villain", villain.join(""));
      if (mode === "range") q.set("rangeid", rangeSel.value);
      if (board.length) q.set("board", board.join(""));
      go.disabled = true;
      show("Dealing it out…");
      try {
        const r = await fetch("/api/holdem-equity?" + q.toString());
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return show(esc(j.detail || "Could not calculate that."), true);
        const vside = j.villain || j.villain_range;
        const vface = j.villain ? handHTML(j.villain.cards) : `<span class="rlab">${esc(vside.label)}</span>`;
        const rows =
          `<div class="eqrow">${handHTML(j.hero.cards)}<span></span>` +
          `<div><div class="eq">${fmt(j.hero.equity, 2)}%</div><div class="wt">win ${fmt(j.hero.win, 2)}% &middot; tie ${fmt(j.hero.tie, 2)}%</div></div>` +
          `<div class="bar"><i style="width:${j.hero.equity.toFixed(2)}%"></i></div></div>` +
          `<div class="eqrow">${vface}<span></span>` +
          `<div><div class="eq">${fmt(vside.equity, 2)}%</div><div class="wt">win ${fmt(vside.win, 2)}% &middot; tie ${fmt(vside.tie, 2)}%</div></div>` +
          `<div class="bar"><i style="width:${vside.equity.toFixed(2)}%"></i></div></div>`;
        const what = j.board ? "runout" : "board";
        const method = j.method === "exact" ? `Exact: every one of the ${j.deals.toLocaleString("en-GB")} possible ${what}${j.deals === 1 ? "" : "s"} dealt once.` : `Sampled: ${j.deals.toLocaleString("en-GB")} random deals, standard error at most ${fmt(j.error_points, 2)} points.`;
        show(`<div class="eqrows">${rows}</div><p class="fine">${method}</p>`);
        try { history.replaceState(null, "", "?" + q.toString() + "#calc"); } catch (e) {}
      } catch (e) {
        show("Could not calculate that. Try again.", true);
      } finally {
        go.disabled = false;
      }
    }
    go.addEventListener("click", compute);
    $("hc-clearall").addEventListener("click", () => {
      hero = []; villain = []; board = [];
      renderSlots();
      result.hidden = true;
      setTarget("hero");
    });

    renderSlots();
    setTarget("hero");
  }

  /* ------------------------------------------------ poker odds calculator */
  function outsCalc() {
    const outsInp = $("oc-outs"), streetSel = $("oc-street"), res = $("oc-result");
    if (!outsInp || !streetSel || !res) return;
    function renderMain() {
      const outs = Math.max(0, Math.min(47, Number(outsInp.value) || 0));
      const toCome = Number(streetSel.value);
      const r = outsProbabilities(outs, toCome);
      if (toCome === 1) {
        res.innerHTML =
          `<div class="nums"><div><b>${pct(r.river)}</b><span>chance on the river (${r.unseen} unseen cards)</span></div>` +
          `<div><b>${r.rule_of.toFixed(0)}%</b><span>rule of 2 estimate</span></div></div>`;
      } else {
        res.innerHTML =
          `<div class="nums"><div><b>${pct(r.next_card)}</b><span>chance on the turn</span></div>` +
          `<div><b>${pct(r.river)}</b><span>chance on the river, if the turn misses</span></div>` +
          `<div><b>${pct(r.by_river)}</b><span>chance by the river</span></div>` +
          `<div><b>${r.rule_of.toFixed(0)}%</b><span>rule of 4 estimate</span></div></div>` +
          `<p class="fine">${r.unseen} cards unseen: 52, less your two hole cards and the three-card flop.</p>`;
      }
      renderPot();
    }
    function renderPot() {
      const out = $("oc-pot-result");
      if (!out) return;
      const pot = Number($("oc-pot").value), bet = Number($("oc-bet").value);
      if (!($("oc-pot").value) || !($("oc-bet").value) || !(bet > 0)) { out.innerHTML = ""; return; }
      const outs = Math.max(0, Math.min(47, Number(outsInp.value) || 0));
      const toCome = Number(streetSel.value);
      const r = outsProbabilities(outs, toCome);
      const needed = equityNeededToCall(pot, bet);
      // A call prices ONE card. On the flop the bettor can bet again on the
      // turn, so the call buys the turn card only, and the two-card figure is
      // the price only when the call puts you all in. Comparing the two-card
      // figure with a one-bet price is the classic draw mistake the course
      // teaches against ("the call buys only the turn").
      const yours = toCome === 1 ? r.river : r.next_card;
      const verdict = yours > needed
        ? `Your draw hits more often than the pot requires: a profitable call on its own.`
        : `The pot requires more than your draw hits on its own: it needs help from implied odds to be worth calling.`;
      const allIn = toCome === 1 ? "" :
        ` Only if this call puts you all in do you see both cards for this one price, and then the figure is ${pct(r.by_river)}.`;
      out.innerHTML =
        `<div class="nums"><div><b>${pct(needed)}</b><span>equity needed to call</span></div>` +
        `<div><b>${pct(yours)}</b><span>your draw's chance ${toCome === 1 ? "on the river" : "on the turn, the card this call buys"}</span></div></div>` +
        `<p class="fine">${verdict}${allIn} See the <a href="/pot-odds-calculator">pot odds calculator</a> for MDF, alpha and implied odds.</p>`;
    }
    [outsInp, streetSel].forEach((el) => el.addEventListener("input", renderMain));
    ["oc-pot", "oc-bet"].forEach((id) => $(id) && $(id).addEventListener("input", renderPot));
    $("oc-form").addEventListener("submit", (e) => { e.preventDefault(); renderMain(); });
    renderMain();
  }

  /* ------------------------------------------------ pot odds calculator */
  function potOddsCalc() {
    const potInp = $("po-pot"), betInp = $("po-bet"), res = $("po-result");
    if (!potInp || !betInp || !res) return;
    function renderMain() {
      const pot = Math.max(0, Number(potInp.value) || 0);
      const bet = Math.max(0.01, Number(betInp.value) || 0.01);
      const eq = equityNeededToCall(pot, bet);
      const mdf = minimumDefenseFrequency(pot, bet);
      const alpha = bluffBreakevenFrequency(pot, bet);
      res.innerHTML =
        `<div class="nums"><div><b>${pct(eq)}</b><span>equity needed to call</span></div>` +
        `<div><b>${pct(mdf)}</b><span>minimum defence frequency</span></div>` +
        `<div><b>${pct(alpha)}</b><span>bluff success needed (alpha)</span></div></div>` +
        `<p class="fine">Pot after the bet: ${money(pot + bet)}. Amount to call: ${money(bet)}.</p>`;
      renderImplied();
    }
    function renderImplied() {
      const out = $("po-implied-result");
      const eqInp = $("po-equity");
      if (!out || !eqInp) return;
      if (!eqInp.value) { out.innerHTML = ""; return; }
      const pot = Math.max(0, Number(potInp.value) || 0);
      const bet = Math.max(0.01, Number(betInp.value) || 0.01);
      const equity = Math.max(0.0001, Math.min(1, Number(eqInp.value) / 100));
      const needed = impliedOddsNeeded(pot, bet, equity);
      out.innerHTML = needed <= 0
        ? `<p class="fine">Your equity already clears what the pot alone requires: no implied odds needed to call.</p>`
        : `<div class="nums"><div><b>${money(needed)}</b><span>needed, on average, from later streets</span></div></div>`;
    }
    [potInp, betInp].forEach((el) => el.addEventListener("input", renderMain));
    $("po-equity") && $("po-equity").addEventListener("input", renderImplied);
    $("po-form").addEventListener("submit", (e) => { e.preventDefault(); renderMain(); });
    $("po-implied-form") && $("po-implied-form").addEventListener("submit", (e) => { e.preventDefault(); renderImplied(); });
    renderMain();
  }

  /* ------------------------------------------------ variance calculator */
  function varianceCalc() {
    const form = $("vc-form"), res = $("vc-result"), canvas = $("vc-canvas");
    if (!form || !res) return;
    function read() {
      return {
        winrate: Number($("vc-winrate").value) || 0,
        stdev: Math.max(0, Number($("vc-stdev").value) || 0),
        hands: Math.max(1, Number($("vc-hands").value) || 1),
        bankroll: Math.max(0, Number($("vc-bankroll").value) || 0),
        buyin: Math.max(1, Number($("vc-buyin").value) || 100),
        downswing: Math.max(0, Number($("vc-downswing").value) || 0),
      };
    }
    function render() {
      const v = read();
      const r = varianceStats(v.winrate, v.stdev, v.hands);
      const ror = ruinProbability(v.winrate, v.stdev, v.bankroll * v.buyin);
      const rod = ruinProbability(v.winrate, v.stdev, v.downswing * v.buyin);
      res.innerHTML =
        `<div class="nums"><div><b>${r.mean_bb >= 0 ? "+" : ""}${r.mean_bb.toFixed(0)} bb</b><span>expected result</span></div>` +
        `<div><b>${r.sd_bb.toFixed(0)} bb</b><span>standard deviation over the sample</span></div>` +
        `<div><b>${pct(r.p_loss)}</b><span>chance of finishing behind</span></div></div>` +
        `<p class="fine">70% of outcomes fall between ${r.ci70_low >= 0 ? "+" : ""}${r.ci70_low.toFixed(0)} and ${r.ci70_high >= 0 ? "+" : ""}${r.ci70_high.toFixed(0)} bb. ` +
        `95% fall between ${r.ci95_low >= 0 ? "+" : ""}${r.ci95_low.toFixed(0)} and ${r.ci95_high >= 0 ? "+" : ""}${r.ci95_high.toFixed(0)} bb.</p>` +
        `<p class="fine">Risk of ruin at the stated bankroll: <b>${pct(ror)}</b>. Chance of ever falling the stated downswing below where you start: <b>${pct(rod)}</b>.</p>`;
      drawChart(v, r);
    }
    function drawChart(v, r) {
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext("2d");
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth || 680, cssH = 220;
      canvas.width = cssW * dpr; canvas.height = cssH * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const steps = 60;
      const stepHands = v.hands / steps;
      const stepMean = v.winrate * (stepHands / 100);
      const stepSd = v.stdev * Math.sqrt(stepHands / 100);
      const paths = [];
      let lo = 0, hi = 0;
      let rng = 1;
      function rand() { rng = (rng * 48271) % 2147483647; return rng / 2147483647; } // deterministic, no seed drift between renders
      function gaussian() {
        const u1 = Math.max(1e-9, rand()), u2 = rand();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      }
      for (let p = 0; p < 30; p++) {
        const path = [0];
        let cur = 0;
        for (let s = 0; s < steps; s++) {
          cur += stepMean + stepSd * gaussian();
          path.push(cur);
          if (cur < lo) lo = cur;
          if (cur > hi) hi = cur;
        }
        paths.push(path);
      }
      lo = Math.min(lo, r.ci95_low, -1);
      hi = Math.max(hi, r.ci95_high, 1);
      const padL = 6, padR = 6, padT = 8, padB = 8;
      const x = (i) => padL + (i / steps) * (cssW - padL - padR);
      const y = (val) => padT + (1 - (val - lo) / (hi - lo || 1)) * (cssH - padT - padB);
      ctx.strokeStyle = "rgba(120,130,120,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y(0)); ctx.lineTo(cssW - padR, y(0)); ctx.stroke();
      paths.forEach((path) => {
        ctx.strokeStyle = "rgba(14,92,65,0.35)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        path.forEach((val, i) => { const px = x(i), py = y(val); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke();
      });
      ctx.strokeStyle = "#9a6c1f";
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const px = x(s), py = y(stepMean * s);
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); render(); });
    $("vc-bankroll-form") && $("vc-bankroll-form").addEventListener("submit", (e) => { e.preventDefault(); render(); });
    ["vc-winrate", "vc-stdev", "vc-hands", "vc-bankroll", "vc-buyin", "vc-downswing"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("change", render);
    });
    render();
    window.addEventListener("resize", () => drawChart(read(), varianceStats(read().winrate, read().stdev, read().hands)));
  }

  /* ------------------------------------------------ ICM calculator */
  function icmCalc() {
    const playersEl = $("icm-players"), payoutsEl = $("icm-payouts"), res = $("icm-result");
    if (!playersEl || !payoutsEl || !res) return;
    const EXAMPLE_STACKS = [5000, 3000, 2000], EXAMPLE_PAYOUTS = [50, 30, 20];

    function playerRow(v) {
      const row = document.createElement("div");
      row.className = "icmrow";
      row.innerHTML = `<input type="number" inputmode="decimal" min="0" step="any" class="numfield" value="${v}" placeholder="Chips">` +
        `<button type="button" aria-label="Remove player">&times;</button>`;
      row.querySelector("button").addEventListener("click", () => { row.remove(); });
      return row;
    }
    function payoutRow(v) {
      const row = document.createElement("div");
      row.className = "icmrow";
      row.innerHTML = `<input type="number" inputmode="decimal" min="0" step="any" class="numfield" value="${v}" placeholder="$ payout">` +
        `<button type="button" aria-label="Remove payout">&times;</button>`;
      row.querySelector("button").addEventListener("click", () => { row.remove(); });
      return row;
    }
    function reset() {
      playersEl.innerHTML = ""; payoutsEl.innerHTML = "";
      EXAMPLE_STACKS.forEach((v) => playersEl.appendChild(playerRow(v)));
      EXAMPLE_PAYOUTS.forEach((v) => payoutsEl.appendChild(payoutRow(v)));
      compute();
    }
    function readRows(el) {
      return Array.from(el.querySelectorAll("input")).map((i) => Number(i.value)).filter((v) => v > 0 || v === 0);
    }
    function compute() {
      const stacks = readRows(playersEl).filter((v) => v > 0);
      const payouts = readRows(payoutsEl).filter((v) => v > 0);
      if (stacks.length < 2 || !payouts.length) {
        res.innerHTML = `<p class="note">Enter at least two stacks and one payout.</p>`;
        return;
      }
      if (stacks.length > 9) {
        res.innerHTML = `<p class="note">Exact for up to about nine players; ${stacks.length} entered may take a moment.</p>`;
      }
      const total = stacks.reduce((a, b) => a + b, 0);
      const eq = icmEquity(stacks, payouts);
      const rows = stacks.map((s, i) =>
        `<tr><td>Player ${i + 1}</td><td class="num">${s.toLocaleString("en-GB")}</td>` +
        `<td class="num">${((s / total) * 100).toFixed(1)}%</td>` +
        `<td class="num"><b>${money(eq[i])}</b></td></tr>`).join("");
      res.innerHTML =
        `<div class="tablewrap"><table class="data"><thead><tr><th>Player</th><th class="num">Stack</th>` +
        `<th class="num">Chip share</th><th class="num">$EV (ICM)</th></tr></thead><tbody>${rows}</tbody></table></div>` +
        `<p class="fine">Total prize pool: ${money(payouts.reduce((a, b) => a + b, 0))}. ` +
        `Total $EV: ${money(eq.reduce((a, b) => a + b, 0))}.</p>`;
    }
    $("icm-add-player").addEventListener("click", () => { playersEl.appendChild(playerRow("")); });
    $("icm-add-payout").addEventListener("click", () => { payoutsEl.appendChild(payoutRow("")); });
    $("icm-go").addEventListener("click", compute);
    $("icm-clear").addEventListener("click", reset);
    [playersEl, payoutsEl].forEach((el) => el.addEventListener("input", compute));
    reset();
  }

  function boot() { checker(); calculator(); rangeGrid(); holdemCalc(); outsCalc(); potOddsCalc(); varianceCalc(); icmCalc(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
