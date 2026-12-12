const __SEO = {path: location.pathname.replace(/\.html$/, "").replace(/\/$/, ""), title: document.title};
const GUIDE_OF = {"price-size-sets-alpha-break-even-bluff": ["/minimum-defense-frequency", "Minimum Defense Frequency (MDF): Chart & Formula"], "minimum-defence-frequency-how-much-are-obliged-defend": ["/minimum-defense-frequency", "Minimum Defense Frequency (MDF): Chart & Formula"], "catching-bluffs-defence-frequency-against-each-size": ["/minimum-defense-frequency", "Minimum Defense Frequency (MDF): Chart & Formula"], "pot-odds-and-the-price-of-a-call": ["/minimum-defense-frequency", "Minimum Defense Frequency (MDF): Chart & Formula"], "small-and-medium-pairs-the-set-mine": ["/set-mining", "Set Mining in Poker: Odds, Math and When It Pays"], "small-pairs-truth-about-set-mining": ["/set-mining", "Set Mining in Poker: Odds, Math and When It Pays"], "sets-the-hand-that-pays-for-the-pairs": ["/set-mining", "Set Mining in Poker: Odds, Math and When It Pays"]};

"use strict";
/* ---------- tiny helpers ---------- */
const $ = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const SUITS = { s:"♠", h:"♥", d:"♦", c:"♣" };
const RANK_LABEL = { A:"Ace", K:"King", Q:"Queen", J:"Jack", T:"Ten" };
const SUIT_LABEL = { s:"spades", h:"hearts", d:"diamonds", c:"clubs" };
function cardName(c){ return `${RANK_LABEL[c[0]] || c[0]} of ${SUIT_LABEL[c[1]]}`; }
/* A card is drawn by CSS from data-rank / data-pip: corner index plus a centre
   pip, four-colour deck. The text content stays empty so screen readers get the
   aria-label rather than "A\u2660". */
function cardEl(c, extra) {
  return `<span class="pc ${c[1]} ${extra||""}" data-card="${c}" data-rank="${c[0]}" ` +
         `data-pip="${SUITS[c[1]]}" role="img" aria-label="${cardName(c)}"></span>`;
}
function split(cs) { const out=[]; for (let i=0;i<cs.length;i+=2) out.push(cs.slice(i,i+2)); return out; }
function cardRow(label, cs, extra) {
  return `<div class="cardrow">${label ? `<div class="cardlab">${label}</div>` : ""}` +
         `<div class="pcs">${split(cs).map(c=>cardEl(c,extra)).join("")}</div></div>`;
}
/* "As Ks" style strings are hands: render them as cards, never as text.
   TWO to seven cards: a hold'em hand, a flop, a turn, a river, or a hand
   and a board together. The fork kept Omaha's {3,6}, so a quiz option that
   was a two-card hand ("AsKs") rendered as the letters A s K s. */
const HAND_RE = /^(?:[AKQJT2-9][shdc]\s*){2,7}$/;
function isHand(str) { return HAND_RE.test(String(str).trim()); }
function handCards(str, extra) { return split(String(str).replace(/\s+/g, "")).map(c => cardEl(c, extra)).join(""); }
/* rows: [[label, "AsKs"], ...]; an empty hand draws nothing, not a bare label */
function cardRows(rows, cls) { return `<div class="${cls||""}">${(rows||[]).filter(r => r && r[1]).map(([l, h]) => cardRow(l, h)).join("")}</div>`; }

/* ---- cards inside text ---------------------------------------------------
   Two ways for lesson copy to show card faces where it would otherwise have
   to name cards in words:

     [[Kh7d2s]]         anywhere in a string of lesson text (a paragraph, a
                        step, a rule, a table cell, a quiz question, option or
                        answer, a compare row): the cards, small and inline.
     "cards:Kh7d2s"     a table cell (or compare row, or bars label) whose
     "cards:Kh7d2s K72" whole value is cards, optionally followed by a short
                        label: the cards, with the label beneath them.

   Both render the same card objects every other block does, with a proper
   aria-label per card. */
const INLINE_CARDS_RE = /\[\[\s*((?:[AKQJT2-9][shdc]\s*){1,7})\]\]/g;
function inlineCards(html){
  if (html == null) return html;
  const s = String(html);
  if (s.indexOf("[[") < 0) return s;
  return s.replace(INLINE_CARDS_RE, (m, cs) =>
    `<span class="icards">${handCards(cs, "xs")}</span>`);
}
/* the cards are written without spaces; anything after the first space is
   the label */
const CELL_CARDS_RE = /^\s*cards:\s*((?:[AKQJT2-9][shdc]){1,7})(?:\s+([\s\S]+))?$/;
function cellHtml(v){
  const s = v == null ? "" : String(v);
  const m = CELL_CARDS_RE.exec(s);
  if (!m) return inlineCards(s);
  return `<span class="cellcards">${handCards(m[1], "xs")}</span>` +
         (m[2] ? `<span class="celllab">${inlineCards(m[2])}</span>` : "");
}
/* a plain-text version, for aria-labels and titles */
function textOnly(s){
  return String(s == null ? "" : s)
    .replace(INLINE_CARDS_RE, (m, cs) => split(cs.replace(/\s+/g, "")).map(cardName).join(", "))
    .replace(/^\s*cards:\s*/, "").replace(/<[^>]*>/g, "");
}
const store = {
  get(){ try { return JSON.parse(localStorage.getItem("osCourse")||"{}"); } catch(e){ return {}; } },
  done(id){ return !!(store.get()[id]||{}).done; },
  /* keeps the best score: passing a quiz a second time with fewer right
     must not overwrite the first pass */
  mark(id, score, of){ try { const s = store.get(); const was = s[id] || {};
    const keep = typeof was.score === "number" && typeof score === "number" && was.score > score;
    s[id] = {done:true, score: keep ? was.score : (score ?? was.score),
             of: keep ? was.of : (of ?? was.of), ts:Date.now()};
    localStorage.setItem("osCourse", JSON.stringify(s)); } catch(e){} },
  /* "3/4", or null when no quiz was scored */
  score(id){ const r = store.get()[id];
    return r && typeof r.score === "number" && typeof r.of === "number" ? `${r.score}/${r.of}` : null; },
  /* the lesson last opened, so "Continue" means where you actually were */
  visit(id){ try { localStorage.setItem("osCourseLast", id); } catch(e){} },
  last(){ try { return localStorage.getItem("osCourseLast") || null; } catch(e){ return null; } },
};

/* ---------- lesson slugs: real URLs so search engines index each lesson */
const SLUGS = {
  "two-cards-five-streets-best-five-seven": "m0l1",
  "no-limit-betting-min-raises-all-ins-what-any-amount-means": "m0l2",
  "the-six-seats-and-the-hundred-big-blinds": "m0l3",
  "hand-rankings-and-the-kicker-trap": "m0l4",
  "1-326-hands-why-you-count-combinations": "m1l1",
  "ranges-not-hands": "m1l2",
  "position": "m1l3",
  "stack-pot-ratio-how-deep-money-really": "m1l4",
  "pot-odds-and-the-price-of-a-call": "m1l5",
  "equity-realisation-why-40-is-not-40": "m1l6",
  "169-hands-grid-that-holds-them": "m2l1",
  "pairs-from-aces-to-deuces": "m2l2",
  "suited-and-offsuit-broadways": "m2l3",
  "suited-connectors-and-suited-gappers": "m2l4",
  "ace-x-king-x-and-the-domination-tax": "m2l5",
  "the-deal-how-often-each-hand-arrives": "m16l1",
  "flop-sets-pairs-flush-draws-open-enders": "m16l2",
  "outs-rule-two-four-exact-figures": "m16l3",
  "all-in-equities-worth-memorising": "m16l4",
  "prices-and-break-evens-on-one-card": "m16l5",
  "the-numbers-drill": "m16l6",
  "first-decision-what-open-from-where": "m8l1",
  "the-open-what-2-5-big-blinds-is-buying": "m8l2",
  "facing-an-open-the-three-doors": "m8l3",
  "the-3-bet-what-it-is-for": "m8l4",
  "facing-a-3-bet": "m8l5",
  "the-4-bet-and-the-top-of-the-tree": "m8l6",
  "the-preflop-drill": "m8l7",
  "the-discount-and-what-it-is-worth": "m10l1",
  "defending-the-big-blind": "m10l2",
  "small-blind-worst-seat-at-table": "m10l3",
  "blind-versus-blind": "m10l4",
  "the-blinds-drill": "m10l5",
  "aces-best-hand-biggest-losses": "m14l1",
  "kings-and-the-card-you-are-waiting-for": "m14l2",
  "queens-jacks-hands-with-decision": "m14l3",
  "small-and-medium-pairs-the-set-mine": "m14l4",
  "playing-a-pair-once-the-flop-has-come": "m14l5",
  "the-big-pairs-drill": "m14l6",
  "three-reasons-to-bet": "m3l1",
  "price-size-sets-alpha-break-even-bluff": "m3l2",
  "minimum-defence-frequency-how-much-are-obliged-defend": "m3l3",
  "sizing-families-third-half-three-quarters-pot-overbet": "m3l4",
  "bet-or-check-the-four-questions": "m3l5",
  "checking-is-not-passive": "m3l6",
  "three-cards-what-they-do-two-ranges": "m6l1",
  "the-continuation-bet": "m6l2",
  "board-texture-reading-flop-before-read-hand": "m6l3",
  "playing-the-flop-as-the-caller": "m6l4",
  "checking-check-raising-pots-do-not-build": "m6l5",
  "the-flop-drill": "m6l6",
  "top-pair-and-the-card-beside-it": "m4l1",
  "overpairs-and-the-boards-that-hate-them": "m4l2",
  "sets-the-hand-that-pays-for-the-pairs": "m4l3",
  "two-pair-trips-and-the-hands-in-between": "m4l4",
  "when-a-made-hand-should-fold": "m4l5",
  "the-made-hands-drill": "m4l6",
  "counting-outs-rule-that-gets-close": "m5l1",
  "price-whether-draw-can-pay-it": "m5l2",
  "the-semi-bluff-winning-two-ways-at-once": "m5l3",
  "which-draws-actually-get-how-often": "m5l4",
  "drawing-on-the-turn-and-the-last-mistake": "m5l5",
  "the-draws-drill": "m5l6",
  "why-the-turn-is-the-expensive-street": "m7l1",
  "the-second-barrel": "m7l2",
  "scare-cards-blanks-who-they-belong": "m7l3",
  "delayed-bet-betting-when-they-check-twice": "m7l4",
  "giving-up-well": "m7l5",
  "the-turn-drill": "m7l6",
  "two-questions-no-equity": "m9l1",
  "thin-value": "m9l2",
  "picking-bluffs-with-blockers": "m9l3",
  "catching-bluffs-defence-frequency-against-each-size": "m9l4",
  "river-sizing-polar-overbet-block-bet": "m9l5",
  "facing-a-river-raise": "m9l6",
  "a-stack-to-pot-ratio-of-17-7": "m12l1",
  "as-the-raiser-with-position": "m12l2",
  "as-the-raiser-out-of-position": "m12l3",
  "as-the-caller-with-position": "m12l4",
  "as-the-caller-out-of-position": "m12l5",
  "the-single-raised-pot-drill": "m12l6",
  "low-stack-to-pot-ratio-changes-the-game": "m18l1",
  "playing-a-3-bet-pot-as-the-3-bettor": "m18l2",
  "playing-a-3-bet-pot-as-the-caller": "m18l3",
  "4-bet-pots-one-decision-made-early": "m18l4",
  "commitment-how-tell-are-already": "m18l5",
  "the-big-pot-drill": "m18l6",
  "every-number-changes-with-each-extra-player": "m13l1",
  "multiway-pot-odds": "m13l2",
  "betting-into-two-players": "m13l3",
  "bluffing-multiway": "m13l4",
  "limped-pots-and-the-isolation-raise": "m13l5",
  "same-hand-at-40-100-200-big-blinds": "m19l1",
  "your-preflop-size-builds-the-spr": "m19l2",
  "forty-big-blinds-and-the-shove-threshold": "m19l3",
  "two-hundred-big-blinds": "m19l4",
  "the-commitment-line": "m19l5",
  "card-removal-what-own-two-cards-do-their-range": "m15l1",
  "counting-their-value-hands-on-this-board": "m15l2",
  "blockers-for-choosing-a-bluff": "m15l3",
  "blockers-for-making-a-call": "m15l4",
  "the-combination-drill": "m15l5",
  "ranges-are-counted-not-guessed": "m11l1",
  "the-first-cut-before-the-flop": "m11l2",
  "flop-what-they-do-with-what-they-have": "m11l3",
  "the-turn-and-river-the-last-cuts": "m11l4",
  "bet-sizing-as-information": "m11l5",
  "the-hand-reading-drill": "m11l6",
  "equity-is-not-money": "m17l1",
  "small-pairs-truth-about-set-mining": "m17l2",
  "weak-aces": "m17l3",
  "offsuit-broadways-out-of-position": "m17l4",
  "suited-gappers-domination-problem": "m17l5",
  "top-pair-with-no-plan": "m17l6",
  "what-balanced-strategy-actually-buys": "m20l1",
  "when-to-abandon-it-and-what-it-costs": "m20l2",
  "two-population-leaks-over-folding-under-bluffing": "m20l3",
  "the-station-the-nit-and-the-maniac": "m20l4",
  "exploiting-your-own-leaks": "m20l5",
  "the-exploit-drill": "m20l6",
  "rake-the-tax-on-every-pot": "m21l1",
  "what-stats-tell-after-how-many-hands": "m21l2",
  "table-and-seat-selection": "m21l3",
  "reviewing-your-own-hands": "m21l4",
  "tilt-session-should-not-have-played": "m21l5",
  "bankroll-and-variance": "m21l6",
  "a-study-routine-that-fits-a-real-week": "m21l7",
  "five-habits-whole-course-was-building": "m23l1",
  "every-number-in-the-course-on-one-page": "m23l2",
  "the-final-examination": "m23l3",
  "what-to-do-next": "m23l4",
};
const SLUG_OF = Object.fromEntries(Object.entries(SLUGS).map(([s, id]) => [id, s]));
function lessonUrl(id) { return "/course/" + SLUG_OF[id]; }

/* ---------- course content: Module 0 ----------
   Every card example and quiz answer below is machine-verified against
   the OmahaSolve hand evaluator (scripts/course_verify_m0.py). Do not
   edit hands or answers here without re-running that script. */
const MODULES = [
  { id:"m0", n:1, title:"How the game plays", live:true,
    sub:"The rules, the betting, the seats, and how a hand is read." },
  { id:"m1", n:2, title:"Core concepts", live:true,
    sub:"Combinations, ranges, position, SPR, pot odds, equity realisation." },
  { id:"m2", n:3, title:"Preflop hand classes", live:true,
    sub:"The 169 boxes, and what each shape actually wants." },
  { id:"m16", n:4, title:"The numbers", live:true,
    sub:"Deal frequencies, flop outcomes, outs and the equities worth knowing." },
  { id:"m8", n:5, title:"Opening and facing an open", live:true,
    sub:"What to raise from each seat, and what to do when someone raises first." },
  { id:"m10", n:6, title:"The blinds", live:true,
    sub:"Defending the big blind, playing the small blind, and blind versus blind." },
  { id:"m14", n:7, title:"Big pairs", live:true,
    sub:"Aces, kings, queens and jacks: the hands that win and lose the most." },
  { id:"m3", n:8, title:"Betting and sizing", live:true,
    sub:"Why a bet exists, and how big it should be." },
  { id:"m6", n:9, title:"The flop", live:true,
    sub:"Continuation bets, board texture, and playing as the caller." },
  { id:"m4", n:10, title:"Playing made hands", live:true,
    sub:"Top pair, overpairs, sets and two pair, on every board type." },
  { id:"m5", n:11, title:"Playing draws", live:true,
    sub:"Flush draws, open-enders, gutshots and the semi-bluff arithmetic." },
  { id:"m7", n:12, title:"The turn", live:true,
    sub:"The barrel, the scare card, the delayed bet and the give-up." },
  { id:"m9", n:13, title:"The river", live:true,
    sub:"No card is coming: thin value, bluff selection, bluff catching." },
  { id:"m12", n:14, title:"Single-raised pots", live:true,
    sub:"The pot you play most, from all four seats at the table." },
  { id:"m18", n:15, title:"3-bet and 4-bet pots", live:true,
    sub:"Low SPR, short stacks to the flop, and what commits you." },
  { id:"m13", n:16, title:"Multiway pots", live:true,
    sub:"How every heads-up number changes with each extra player." },
  { id:"m19", n:17, title:"Stack depth and SPR", live:true,
    sub:"The same hand at 40, 100 and 200 big blinds." },
  { id:"m15", n:18, title:"Blockers and combinatorics", live:true,
    sub:"Counting their range, and what your own two cards remove from it." },
  { id:"m11", n:19, title:"Hand reading", live:true,
    sub:"Narrowing a range street by street until only a few hands are left." },
  { id:"m17", n:20, title:"Hands that quietly lose", live:true,
    sub:"The holdings that look playable and are not." },
  { id:"m20", n:21, title:"Balance and exploitation", live:true,
    sub:"What balance buys, when to abandon it, and what that costs." },
  { id:"m21", n:22, title:"The professional's edges", live:true,
    sub:"Rake, table selection, review, tilt, bankroll and a study routine." },
  { id:"m23", n:23, title:"Graduation", live:true,
    sub:"One paper, and no help until you submit it." },
];

const LESSONS = {"m0l1":{"mod":"m0","title":"Two cards, five streets, best five of seven","next":"m0l2"},"m0l2":{"mod":"m0","title":"No-limit betting: min-raises, all-ins, and what any amount means","next":"m0l3"},"m0l3":{"mod":"m0","title":"The six seats and the hundred big blinds","next":"m0l4"},"m0l4":{"mod":"m0","title":"Hand rankings and the kicker trap","next":"m1l1"},"m1l1":{"mod":"m1","title":"1,326 hands: why you count combinations","next":"m1l2"},"m1l2":{"mod":"m1","title":"Ranges, not hands","next":"m1l3"},"m1l3":{"mod":"m1","title":"Position","next":"m1l4"},"m1l4":{"mod":"m1","title":"Stack-to-pot ratio: how deep the money really is","next":"m1l5"},"m1l5":{"mod":"m1","title":"Pot odds and the price of a call","next":"m1l6"},"m1l6":{"mod":"m1","title":"Equity realisation: why 40% is not 40%","next":"m2l1"},"m2l1":{"mod":"m2","title":"The 169 hands, and the grid that holds them","next":"m2l2"},"m2l2":{"mod":"m2","title":"Pairs, from aces to deuces","next":"m2l3"},"m2l3":{"mod":"m2","title":"Suited and offsuit broadways","next":"m2l4"},"m2l4":{"mod":"m2","title":"Suited connectors and suited gappers","next":"m2l5"},"m2l5":{"mod":"m2","title":"Ace-x, king-x, and the domination tax","next":"m16l1"},"m16l1":{"mod":"m16","title":"The deal: how often each hand arrives","next":"m16l2"},"m16l2":{"mod":"m16","title":"The flop: sets, pairs, flush draws, open-enders","next":"m16l3"},"m16l3":{"mod":"m16","title":"Outs: the rule of two and four, and the exact figures","next":"m16l4"},"m16l4":{"mod":"m16","title":"All-in equities worth memorising","next":"m16l5"},"m16l5":{"mod":"m16","title":"Prices and break-evens, on one card","next":"m16l6"},"m16l6":{"mod":"m16","title":"The numbers drill","next":"m8l1"},"m8l1":{"mod":"m8","title":"The first decision: what to open, and from where","next":"m8l2"},"m8l2":{"mod":"m8","title":"The open: what 2.5 big blinds is buying","next":"m8l3"},"m8l3":{"mod":"m8","title":"Facing an open: the three doors","next":"m8l4"},"m8l4":{"mod":"m8","title":"The 3-bet: what it is for","next":"m8l5"},"m8l5":{"mod":"m8","title":"Facing a 3-bet","next":"m8l6"},"m8l6":{"mod":"m8","title":"The 4-bet, and the top of the tree","next":"m8l7"},"m8l7":{"mod":"m8","title":"The preflop drill","next":"m10l1"},"m10l1":{"mod":"m10","title":"The discount, and what it is worth","next":"m10l2"},"m10l2":{"mod":"m10","title":"Defending the big blind","next":"m10l3"},"m10l3":{"mod":"m10","title":"The small blind, the worst seat at the table","next":"m10l4"},"m10l4":{"mod":"m10","title":"Blind versus blind","next":"m10l5"},"m10l5":{"mod":"m10","title":"The blinds drill","next":"m14l1"},"m14l1":{"mod":"m14","title":"Aces: the best hand, and the biggest losses","next":"m14l2"},"m14l2":{"mod":"m14","title":"Kings, and the card you are waiting for","next":"m14l3"},"m14l3":{"mod":"m14","title":"Queens and jacks: the hands with a decision","next":"m14l4"},"m14l4":{"mod":"m14","title":"Small and medium pairs: the set mine","next":"m14l5"},"m14l5":{"mod":"m14","title":"Playing a pair once the flop has come","next":"m14l6"},"m14l6":{"mod":"m14","title":"The big pairs drill","next":"m3l1"},"m3l1":{"mod":"m3","title":"Three reasons to bet","next":"m3l2"},"m3l2":{"mod":"m3","title":"The price your size sets: alpha and the break-even bluff","next":"m3l3"},"m3l3":{"mod":"m3","title":"Minimum defence frequency: how much you are obliged to defend","next":"m3l4"},"m3l4":{"mod":"m3","title":"The sizing families: a third, half, three-quarters, pot, overbet","next":"m3l5"},"m3l5":{"mod":"m3","title":"Bet or check: the four questions","next":"m3l6"},"m3l6":{"mod":"m3","title":"Checking is not passive","next":"m6l1"},"m6l1":{"mod":"m6","title":"Three cards, and what they do to two ranges","next":"m6l2"},"m6l2":{"mod":"m6","title":"The continuation bet","next":"m6l3"},"m6l3":{"mod":"m6","title":"Board texture: reading the flop before you read your hand","next":"m6l4"},"m6l4":{"mod":"m6","title":"Playing the flop as the caller","next":"m6l5"},"m6l5":{"mod":"m6","title":"Checking, check-raising, and the pots you do not build","next":"m6l6"},"m6l6":{"mod":"m6","title":"The flop drill","next":"m4l1"},"m4l1":{"mod":"m4","title":"Top pair, and the card beside it","next":"m4l2"},"m4l2":{"mod":"m4","title":"Overpairs, and the boards that hate them","next":"m4l3"},"m4l3":{"mod":"m4","title":"Sets: the hand that pays for the pairs","next":"m4l4"},"m4l4":{"mod":"m4","title":"Two pair, trips, and the hands in between","next":"m4l5"},"m4l5":{"mod":"m4","title":"When a made hand should fold","next":"m4l6"},"m4l6":{"mod":"m4","title":"The made hands drill","next":"m5l1"},"m5l1":{"mod":"m5","title":"Counting outs, and the rule that gets you close","next":"m5l2"},"m5l2":{"mod":"m5","title":"The price, and whether the draw can pay it","next":"m5l3"},"m5l3":{"mod":"m5","title":"The semi-bluff: winning two ways at once","next":"m5l4"},"m5l4":{"mod":"m5","title":"Which draws you actually get, and how often","next":"m5l5"},"m5l5":{"mod":"m5","title":"Drawing on the turn, and the last mistake","next":"m5l6"},"m5l6":{"mod":"m5","title":"The draws drill","next":"m7l1"},"m7l1":{"mod":"m7","title":"Why the turn is the expensive street","next":"m7l2"},"m7l2":{"mod":"m7","title":"The second barrel","next":"m7l3"},"m7l3":{"mod":"m7","title":"Scare cards, blanks, and who they belong to","next":"m7l4"},"m7l4":{"mod":"m7","title":"The delayed bet, and betting when they check twice","next":"m7l5"},"m7l5":{"mod":"m7","title":"Giving up well","next":"m7l6"},"m7l6":{"mod":"m7","title":"The turn drill","next":"m9l1"},"m9l1":{"mod":"m9","title":"Two questions, no equity","next":"m9l2"},"m9l2":{"mod":"m9","title":"Thin value","next":"m9l3"},"m9l3":{"mod":"m9","title":"Picking bluffs with blockers","next":"m9l4"},"m9l4":{"mod":"m9","title":"Catching bluffs: the defence frequency against each size","next":"m9l5"},"m9l5":{"mod":"m9","title":"River sizing: polar, overbet, block bet","next":"m9l6"},"m9l6":{"mod":"m9","title":"Facing a river raise","next":"m12l1"},"m12l1":{"mod":"m12","title":"A stack-to-pot ratio of 17.7","next":"m12l2"},"m12l2":{"mod":"m12","title":"As the raiser, with position","next":"m12l3"},"m12l3":{"mod":"m12","title":"As the raiser, out of position","next":"m12l4"},"m12l4":{"mod":"m12","title":"As the caller, with position","next":"m12l5"},"m12l5":{"mod":"m12","title":"As the caller, out of position","next":"m12l6"},"m12l6":{"mod":"m12","title":"The single-raised pot drill","next":"m18l1"},"m18l1":{"mod":"m18","title":"Low stack-to-pot ratio changes the game","next":"m18l2"},"m18l2":{"mod":"m18","title":"Playing a 3-bet pot as the 3-bettor","next":"m18l3"},"m18l3":{"mod":"m18","title":"Playing a 3-bet pot as the caller","next":"m18l4"},"m18l4":{"mod":"m18","title":"4-bet pots: one decision, made early","next":"m18l5"},"m18l5":{"mod":"m18","title":"Commitment, and how to tell you are already in","next":"m18l6"},"m18l6":{"mod":"m18","title":"The big pot drill","next":"m13l1"},"m13l1":{"mod":"m13","title":"Every number changes with each extra player","next":"m13l2"},"m13l2":{"mod":"m13","title":"Multiway pot odds","next":"m13l3"},"m13l3":{"mod":"m13","title":"Betting into two players","next":"m13l4"},"m13l4":{"mod":"m13","title":"Bluffing multiway","next":"m13l5"},"m13l5":{"mod":"m13","title":"Limped pots and the isolation raise","next":"m19l1"},"m19l1":{"mod":"m19","title":"The same hand at 40, 100 and 200 big blinds","next":"m19l2"},"m19l2":{"mod":"m19","title":"Your preflop size builds the SPR","next":"m19l3"},"m19l3":{"mod":"m19","title":"Forty big blinds, and the shove threshold","next":"m19l4"},"m19l4":{"mod":"m19","title":"Two hundred big blinds","next":"m19l5"},"m19l5":{"mod":"m19","title":"The commitment line","next":"m15l1"},"m15l1":{"mod":"m15","title":"Card removal: what your own two cards do to their range","next":"m15l2"},"m15l2":{"mod":"m15","title":"Counting their value hands on this board","next":"m15l3"},"m15l3":{"mod":"m15","title":"Blockers for choosing a bluff","next":"m15l4"},"m15l4":{"mod":"m15","title":"Blockers for making a call","next":"m15l5"},"m15l5":{"mod":"m15","title":"The combination drill","next":"m11l1"},"m11l1":{"mod":"m11","title":"Ranges are counted, not guessed","next":"m11l2"},"m11l2":{"mod":"m11","title":"The first cut: before the flop","next":"m11l3"},"m11l3":{"mod":"m11","title":"The flop: what they do with what they have","next":"m11l4"},"m11l4":{"mod":"m11","title":"The turn and river: the last cuts","next":"m11l5"},"m11l5":{"mod":"m11","title":"Bet sizing as information","next":"m11l6"},"m11l6":{"mod":"m11","title":"The hand reading drill","next":"m17l1"},"m17l1":{"mod":"m17","title":"Equity is not money","next":"m17l2"},"m17l2":{"mod":"m17","title":"Small pairs and the truth about set mining","next":"m17l3"},"m17l3":{"mod":"m17","title":"Weak aces","next":"m17l4"},"m17l4":{"mod":"m17","title":"Offsuit broadways out of position","next":"m17l5"},"m17l5":{"mod":"m17","title":"Suited gappers and the domination problem","next":"m17l6"},"m17l6":{"mod":"m17","title":"Top pair with no plan","next":"m20l1"},"m20l1":{"mod":"m20","title":"What a balanced strategy actually buys you","next":"m20l2"},"m20l2":{"mod":"m20","title":"When to abandon it, and what it costs","next":"m20l3"},"m20l3":{"mod":"m20","title":"The two population leaks: over-folding and under-bluffing","next":"m20l4"},"m20l4":{"mod":"m20","title":"The station, the nit and the maniac","next":"m20l5"},"m20l5":{"mod":"m20","title":"Exploiting your own leaks","next":"m20l6"},"m20l6":{"mod":"m20","title":"The exploit drill","next":"m21l1"},"m21l1":{"mod":"m21","title":"Rake: the tax on every pot","next":"m21l2"},"m21l2":{"mod":"m21","title":"What the stats tell you, and after how many hands","next":"m21l3"},"m21l3":{"mod":"m21","title":"Table and seat selection","next":"m21l4"},"m21l4":{"mod":"m21","title":"Reviewing your own hands","next":"m21l5"},"m21l5":{"mod":"m21","title":"Tilt, and the session you should not have played","next":"m21l6"},"m21l6":{"mod":"m21","title":"Bankroll and variance","next":"m21l7"},"m21l7":{"mod":"m21","title":"A study routine that fits a real week","next":"m23l1"},"m23l1":{"mod":"m23","title":"The five habits the whole course was building","next":"m23l2"},"m23l2":{"mod":"m23","title":"Every number in the course, on one page","next":"m23l3"},"m23l3":{"mod":"m23","title":"The final examination","next":"m23l4"},"m23l4":{"mod":"m23","title":"What to do next","next":null}};
window.__OS_LV = "814485bd68b1dba8";
(function(){var d=window.__OS_LESSON;if(d)for(var k in d)if(LESSONS[k])LESSONS[k].blocks=d[k];})();

/* ---------- rendering ---------- */
function el(html){ return $(html); }
/* ---------- course structure: modules grouped into parts ---------- */
const PARTS = [
  { title:"Foundations", from:1, to:4 },
  { title:"Before the flop", from:5, to:7 },
  { title:"Playing a hand", from:8, to:13 },
  { title:"Pot types", from:14, to:17 },
  { title:"Precision", from:18, to:20 },
  { title:"The professional's game", from:21, to:23 },
];

function lessonsOf(mod){ return Object.keys(LESSONS).filter(k => LESSONS[k].mod === mod); }
function progressFor(mod){
  const ls = lessonsOf(mod);
  const done = ls.filter(k => store.done(k)).length;
  return { done, total: ls.length || 1 };
}
function courseProgress(){
  const all = Object.keys(LESSONS);
  return { done: all.filter(k => store.done(k)).length, total: all.length };
}
/* the first lesson the reader has not finished, so "continue" means something */
function nextUnfinished(){
  for (const m of MODULES) {
    if (!m.live) continue;
    for (const k of lessonsOf(m.id)) if (!store.done(k)) return k;
  }
  return null;
}
/* Where "Continue" goes: the lesson you last opened, if you have not
   finished it; otherwise the first one you have not finished. Only the
   second used to count, so somebody who jumped to Module 9 from a search
   result was sent back to lesson 1 every time they came to the course. */
function resumeLesson(){
  const last = store.last();
  if (last && LESSONS[last] && !store.done(last)) return last;
  return nextUnfinished();
}
/* the lesson before this one in reading order, across module boundaries */
function prevInOrder(id){
  for (const k in LESSONS) if (LESSONS[k].next === id) return k;
  return null;
}

function renderHome(){
  const app = document.getElementById("app");
  app.innerHTML = "";
  document.title = "Learn No-Limit Hold'em: the HoldemStudy Course";

  const cp = courseProgress();
  const pct = Math.round(100 * cp.done / cp.total);
  const cont = resumeLesson();
  const liveModules = MODULES.filter(m => m.live).length;
  const first = Object.keys(LESSONS)[0];
  const contM = cont ? MODULES.find(m => m.id === LESSONS[cont].mod) : null;
  /* the button says exactly where it goes: module, lesson, title */
  const ctaText = !cp.done && (!cont || cont === first)
    ? "Start with lesson 1"
    : cont
      ? `Continue: ${LESSONS[cont].title}`
      : "Course complete: review any lesson";
  const ctaSub = cont && contM && (cp.done || cont !== first)
    ? `<span class="ctasub">Module ${contM.n}, lesson ${lessonsOf(contM.id).indexOf(cont) + 1} of ${lessonsOf(contM.id).length}</span>`
    : "";

  app.append(el(`<div class="hero">
    <div class="herofan" aria-hidden="true" title="Ace-king suited">
      ${handCards("AsKs")}
    </div>
    <div class="herotext">
    <h1>The HoldemStudy hold'em course</h1>
    <p class="sub">No-limit hold'em from the rules to a professional's habits, in short interactive
      lessons. Each one works through real hands and boards, and most end with a quiz that tells
      you whether it stuck. Every card example and every number on these pages is
      checked against our hand evaluator or a published source before it goes live.</p>
    <div class="herostats">
      <div><b>${liveModules}</b><span>Modules</span></div>
      <div><b>${cp.total}</b><span>Lessons</span></div>
      <div><b>${cp.done}</b><span>You have finished</span></div>
    </div>
    <div class="overallbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="note" style="margin-top:0">${cp.done === cp.total ? "Every lesson complete" : `${pct}% of the course complete`}</p>
    <div class="navbtns">
      <a class="cta cta-resume" href="${lessonUrl(cont || first)}">
        <span>${ctaText} &rarr;</span>${ctaSub}</a>
      <a class="btnlink" href="/#tools">Free tools</a>
    </div>
    </div>
  </div>`));

  const list = el(`<div class="modlist"></div>`);
  let partIdx = -1;
  /* /course#module-7 opens Module 7 (the lesson breadcrumb and the course
     wall link here); otherwise the module you are part-way through */
  const hm = /^#module-(\d+)$/.exec(location.hash || "");
  const hashMod = hm ? (MODULES.find(m => m.n === +hm[1]) || {}).id : null;
  const openMod = hashMod || (cont ? LESSONS[cont].mod : null);

  for (const m of MODULES) {
    const pi = PARTS.findIndex(p => m.n >= p.from && m.n <= p.to);
    if (pi !== partIdx) {
      partIdx = pi;
      const t = (PARTS[pi] || {}).title || "";
      list.append(el(`<div class="parthead"><span>${t}</span><i></i></div>`));
    }
    if (!m.live) {
      list.append(el(`<div class="mod soon">
        <div class="modhead"><div class="modnum">${m.n}</div><div class="modmeta">
          <div class="mt">${m.title}<span class="badge soon">In production</span></div>
          <div class="ms">${m.sub}</div></div></div></div>`));
      continue;
    }
    const p0 = progressFor(m.id);
    const complete = p0.done === p0.total;
    const isOpen = m.id === openMod;
    const card = el(`<div class="mod${complete ? " done" : ""}${isOpen ? " open" : ""}" id="module-${m.n}">
      <div class="modhead" role="button" tabindex="0" aria-expanded="${isOpen}">
        <div class="modnum">${complete ? "&#10003;" : m.n}</div>
        <div class="modmeta">
          <div class="mt">${m.title}</div>
          <div class="ms">${m.sub}</div>
        </div>
        <div class="modside">
          <span class="modprog">${p0.done}/${p0.total}</span>
          <span class="chev">&#9654;</span>
        </div>
      </div>
      <div class="progressbar"><i style="width:${100*p0.done/p0.total}%"></i></div>
      <div class="lessons"></div>
    </div>`);
    const rows = card.querySelector(".lessons");
    lessonsOf(m.id).forEach((k, i) => {
      const done = store.done(k);
      const sc = store.score(k);
      const here = k === cont;
      const r = el(`<div class="lesson-row${here ? " here" : ""}">
        <span class="${done ? "tick" : "untick"}" aria-hidden="true">${done ? "&#10003;" : ""}</span>
        <span class="lt"><a href="${lessonUrl(k)}"${here ? ' aria-current="step"' : ""}>${i+1}. ${LESSONS[k].title}</a></span>
        ${here ? `<span class="lrtag">${cp.done ? "Up next" : "Start here"}</span>` : ""}
        ${done && sc !== null && !here ? `<span class="lrscore" title="Your best quiz score">${sc}</span>` : ""}</div>`);
      /* click anywhere on the row, but go through the anchor so instant
         navigation handles it rather than reloading the document */
      r.onclick = (ev) => {
        if (ev.target.tagName === "A") return;
        const a = r.querySelector("a");
        if (a) a.click();
      };
      rows.append(r);
    });
    const head = card.querySelector(".modhead");
    const toggle = () => {
      card.classList.toggle("open");
      head.setAttribute("aria-expanded", card.classList.contains("open"));
    };
    head.onclick = toggle;
    head.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } };
    list.append(card);
  }
  app.append(list);

  app.append(el(`<footer>
    <p class="note"><a href="/">Play hands in the trainer</a> &middot;
      <a href="/course">Hold'em training guide</a> &middot;
      <a href="/support">Support</a></p>
    <p class="note">Progress is stored in this browser only. Clearing site data clears it.</p>
  </footer>`));

  if (hashMod) {
    const target = document.getElementById("module-" + hm[1]);
    if (target) requestAnimationFrame(() => scrollToTopOf(target));
  }
}

/* == modlinks start == */
/* ============================================================================
   Cross-module links.

   The copy names another module 378 times ("Module 15 counted who connected",
   "Module 9 gave the commit price") and only four of those were links. A
   reader who wants the thing being referred to had to go back to the course
   index and find it by hand, and a crawler saw 124 pages with almost no
   internal linking between them.

   This turns every "Module N" into a link to that module's first lesson, at
   render time, so the 378 references in the source stay plain text and there
   is nothing to keep in sync.

   Two things it must not do: link a module to itself, and put a link inside
   another link or inside a tag's attributes. Both are handled by splitting on
   tags and tracking anchor depth rather than by regex alone.
   ========================================================================= */
const MOD_FIRST = {};   /* module number -> first lesson id, built on boot */

function buildModIndex(){
  for (const m of MODULES) {
    const ls = lessonsOf(m.id);
    if (ls.length) MOD_FIRST[m.n] = ls[0];
  }
}

/* current module number, so a lesson does not link to the module it is in */
let LINK_SELF = -1;

function modLinks(html){
  if (!html || html.indexOf("Module") < 0) return html;
  let depth = 0;
  /* split into tags and text; only text is rewritten */
  return String(html).replace(/(<\/?[^>]+>)|([^<]+)/g, (m, tag, text) => {
    if (tag) {
      if (/^<a\b/i.test(tag)) depth++;
      else if (/^<\/a>/i.test(tag)) depth = Math.max(0, depth - 1);
      return tag;
    }
    if (depth > 0) return text;
    return text.replace(/\bModule (\d+)\b/g, (whole, n) => {
      const id = MOD_FIRST[+n];
      if (!id || +n === LINK_SELF) return whole;
      return `<a class="xref" href="${lessonUrl(id)}">${whole}</a>`;
    });
  });
}

/* == modlinks end == */

/* ============================ glossary =================================
   The course uses its own vocabulary from Module 0 onward and defines each
   term once, in the lesson that introduces it. A reader who lands on
   Module 14 from a search result has none of that. The FIRST use of a term
   in a lesson becomes a button; every later use is left alone, so a
   paragraph does not turn into a field of links.

   Every definition below is the course's own, taken from the lesson that
   introduces the term. Nothing here is a new claim. Rewritten for hold'em
   2026-09-13: eight entries were still Omaha's (a "rainbow" HAND of four
   suits, a nut flush draw of three cards, pot-sized 3-bets to 12 with an
   SPR of 3.5, 4-bets leaving 0.8, an offsuit hand "making a flush with
   three of a suit on the board"). The 3-bet, 4-bet and commit-price
   figures are the ones Module 2 lesson 4 and Module 17 lesson 5 derive.
   ==================================================================== */
const GLOSSARY = {
  "the nuts": "The best hand the board allows. Nothing beats it, and knowing whether you hold it, or whether anyone can, is the question most streets turn on.",
  "nut flush": "The best flush the board allows: the ace of the suit, or the highest card of it not already on the board.",
  "nut flush draw": "Four cards to the ace-high flush: usually the ace of a suit and one more of it in your hand, with two of it on the board.",
  "nut straight": "The best straight the board allows. Any other straight on the same board is second best, and second best is where the money goes.",
  "rainbow": "A flop of three different suits. Nobody can have a flush draw on it yet; two running cards of one suit are the only way a flush arrives.",
  "SPR": "Stack-to-pot ratio: the money behind divided by the pot. It decides how many bets are left, and therefore how many real decisions the hand contains.",
  "equity": "Your share of the pot if every remaining card were dealt and nobody folded or bet. A fact about cards, not a forecast about money.",
  "pot odds": "The share of the time you need to win for a call to break even: your call divided by the pot after it. A pot-sized bet always asks for 33.3%.",
  "implied odds": "The extra money you expect to win on later streets when your draw arrives.",
  "reverse implied odds": "The shape of trouble a second-best hand is in: it pays off the big bets when it is behind, and wins almost nothing when it is ahead.",
  "blocker": "A card in your hand that an opponent therefore cannot hold. It changes the count of hands that beat you without changing your own hand.",
  "overpair": "A pair in your hand higher than every card on the board. It is still one pair.",
  "set": "A pocket pair in your hand that matches a board card, so three of a kind using both of your cards.",
  "trips": "Three of a kind made with a pair on the board and one card from your hand. Weaker than a set, because everybody shares the board's pair.",
  "two pair": "Two pairs among your best five. Usually strong in hold'em, and usually worth betting: the boards that beat it are the ones that also pair or complete a draw.",
  "monotone": "A board with three cards of the same suit, so a flush is already possible.",
  "two-tone": "A board with exactly two cards of one suit, so a flush draw is available to anyone holding two more of it.",
  "semi-bluff": "A bet with a hand that is behind now but has real equity. It wins when they fold, and it still wins sometimes when they do not.",
  "range": "The whole set of hands a player can hold given the way they have played. Decisions are made against ranges, not against a guess at one hand.",
  "3-bet": "The third bet before the flop: a re-raise of an opening raise, the blinds counting as the first bet. From the big blind against a 2.5 open, a 3-bet to 10 that is called leaves 90 behind in a pot of 20.5, a stack-to-pot ratio of 4.4.",
  "4-bet": "The fourth bet before the flop. At 100 big blinds a 4-bet to 22 that is called leaves 78 behind in a pot of 44.5, a ratio of 1.8, so it is usually a decision to play for stacks.",
  "continuation bet": "A bet on the flop by the player who raised before it.",
  "minimum defence frequency": "The share of the time you have to continue against a bet so that a pure bluff cannot print money. Against a pot-sized bet it is 50%, and against a half-pot bet 67%.",
  "VPIP": "How often a player voluntarily puts money in before the flop; posting a blind does not count. Read it next to PFR.",
  "PFR": "How often a player raises before the flop. Read it next to VPIP: a wide gap between the two means a player who calls far more than they raise.",
  "cold call": "Calling a raise with no money already in the pot.",
  "limp": "Calling the big blind rather than raising it. It gives up the chance to take the blinds without a flop, and invites the players behind to raise.",
  "check-raise": "Checking, then raising the bet that follows. The main way a player out of position takes the initiative back.",
  "runout": "The turn and river as they actually come.",
  "showdown value": "The part of a hand's worth that comes from simply being shown down, without anybody folding.",
  "backdoor": "A draw that needs both the turn and the river to arrive.",
  "combination": "One specific pair of cards, the ace and jack of hearts for instance. Hand reading is counting combinations: there are 1,326 to begin with.",
  "outs": "The cards still to come that would put you in front.",
  "dirty out": "A card that completes your hand and a better one at the same time, so it does not count for you.",
  "open-ender": "A straight draw with eight outs: two ranks complete it.",
  "gutshot": "A straight draw with four outs: one rank completes it.",
  "multiway": "A pot with three or more players in it. The bar for continuing rises sharply, because you need to be good against the best of several hands.",
  "polar": "A betting range made of strong hands and bluffs with little in between. Big bet sizes are used with it, because a big bet folds out exactly the middle.",
  "commit price": "The equity a call of the rest of your stack needs: the stack-to-pot ratio over one plus twice the ratio. At a ratio of 1 it is 33.3%; at 2 it is 40%.",
  "kicker": "The unpaired card that settles a tie when two players hold the same pair. Ace-king and ace-four both pair the ace; the king decides it.",
  "top pair": "A hole card paired with the highest card on the board. What it is worth depends almost entirely on the kicker beside it.",
  "pocket pair": "Two cards of the same rank in your hand. There are 13 of them and each is 6 of the 1,326 combinations.",
  "suited connector": "Two cards of the same suit and touching ranks, like 9-8 of hearts. It makes straights and flushes, and it needs a price to do it.",
  "offsuit": "Two cards of different suits. At most one of them can be in a flush, and only when four of its suit reach the board.",
  "domination": "Sharing a rank with a better hand. Ace-four against ace-king is dominated: pairing the ace does not help, it loses the pot.",
  "overcard": "A card higher than anything on the board, in your hand or arriving on a later street.",
  "barrel": "A second or third bet in a row on consecutive streets, continuing the story the first one told.",
};

/* longest first, so "reverse implied odds" wins over "implied odds" */
const GLOSSARY_KEYS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const GLOSSARY_RE = new RegExp(
  "\\b(" + GLOSSARY_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b",
  "i");
/* course.html has no esc(): that lives in the trainer's app.js, and calling
   it here threw inside a String.replace callback, which the render path
   swallowed. The glossary then linked nothing at all and nothing said so.
   Own helper, no dependency. */
function gesc(x){
  return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
let _glossSeen = null;   /* reset per lesson by renderLesson */

function glossLinks(html){
  if (!html || !_glossSeen) return html;
  let depth = 0;
  return String(html).replace(/(<\/?[^>]+>)|([^<]+)/g, (m, tag, text) => {
    if (tag) {
      /* never inside a link, a heading or anything already interactive */
      if (/^<(a|button|h\d)\b/i.test(tag)) depth++;
      else if (/^<\/(a|button|h\d)>/i.test(tag)) depth = Math.max(0, depth - 1);
      return tag;
    }
    if (depth > 0) return text;
    let out = "", rest = text;
    for (;;) {
      const m2 = GLOSSARY_RE.exec(rest);
      if (!m2) { out += rest; break; }
      const word = m2[1];
      const key = GLOSSARY_KEYS.find(k => k.toLowerCase() === word.toLowerCase());
      out += rest.slice(0, m2.index);
      if (key && !_glossSeen.has(key)) {
        _glossSeen.add(key);
        out += '<button class="gt" type="button" data-g="' + gesc(key) + '">' +
               word + "</button>";
      } else {
        out += word;
      }
      rest = rest.slice(m2.index + word.length);
    }
    return out;
  });
}

/* one popover, moved to whichever term was tapped */
function glossOpen(btn){
  glossClose();
  const key = btn.dataset.g;
  const def = GLOSSARY[key];
  if (!def) return;
  const pop = el('<div class="gpop" role="dialog" aria-label="Definition">' +
    '<b>' + gesc(key) + '</b><p>' + gesc(def) + '</p></div>');
  document.body.append(pop);
  const r = btn.getBoundingClientRect();
  const w = pop.getBoundingClientRect().width;
  let left = r.left + scrollX + r.width / 2 - w / 2;
  left = Math.max(10, Math.min(left, innerWidth - w - 10));
  pop.style.left = left + "px";
  const below = r.bottom + scrollY + 8;
  const above = r.top + scrollY - pop.getBoundingClientRect().height - 8;
  pop.style.top = (r.bottom + 200 > innerHeight && above > scrollY ? above : below) + "px";
  btn.classList.add("gt-open");
  pop.dataset.for = key;
}

function glossClose(){
  document.querySelectorAll(".gpop").forEach(p => p.remove());
  document.querySelectorAll(".gt-open").forEach(b => b.classList.remove("gt-open"));
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest && e.target.closest(".gt");
  if (btn) { e.preventDefault(); glossOpen(btn); return; }
  if (!(e.target.closest && e.target.closest(".gpop"))) glossClose();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") glossClose(); });
/* == end glossary == */



/* == signposts start == */
/* The card that closes a module, so the boundary is never silent. */
function moduleSignpost(L, M){
  if (!L.next) {
    return el(`<div class="signpost done">
      <div class="spk">That is the last lesson</div>
      <p>You have reached the end of the course. The
      <a href="/course">module list</a> shows what you have completed, and the
      strategy guides and free tools put it to work.</p>
      <a class="cta" href="/#tools">Try the free tools</a></div>`);
  }
  const nextMod = LESSONS[L.next].mod;
  if (nextMod === L.mod) return null;
  const NM = MODULES.find(m => m.id === nextMod);
  if (!NM) return null;
  const n = lessonsOf(NM.id).length;
  return el(`<div class="signpost">
    <div class="spk">End of Module ${M.n}: ${M.title}</div>
    <p>Next is <b>Module ${NM.n}, ${NM.title}</b>. ${NM.sub}
    ${n} lesson${n === 1 ? "" : "s"}.</p>
    <a class="cta" href="${lessonUrl(L.next)}">Start Module ${NM.n} &rarr;</a>
  </div>`);
}

/* Every lesson gets an exit into the product. It said "Practise this
   against the solver. The trainer deals four-card Omaha and grades every
   decision against a solved spot" on all 131 hold'em lessons: wrong game,
   and a grading claim the hold'em trainer does not make yet. */
function practiseLink(){
  return el(`<p class="practise"><a href="/holdem-equity-calculator">Check the numbers yourself &rarr;</a> The free equity calculator runs any hand against a hand or a range, on any board.</p>`);
}
/* == signposts end == */

/* Lesson data can put card faces inside any text with [[Kh7d2s]]. Done
   once, on a copy, before anything renders, so every block type gets it
   without each widget having to remember. Strings without "[[" are left
   exactly as they are, and the keys that hold raw card strings are never
   touched. */
const RAW_KEYS = new Set(["t", "id", "hole", "board", "cards", "c", "hand", "flop",
  "turn", "river", "h1", "h2", "align", "tone", "unit", "seat", "active"]);
function withInlineCards(v, key){
  if (typeof v === "string") return RAW_KEYS.has(key) ? v : inlineCards(v);
  if (Array.isArray(v)) return v.map(x => withInlineCards(x, key));
  if (v && typeof v === "object") {
    const o = {};
    for (const k in v) o[k] = RAW_KEYS.has(k) ? v[k] : withInlineCards(v[k], k);
    return o;
  }
  return v;
}

/* one block, drawn; null for nothing */
function renderBlock(id, L, b, state){
  if (b.t === "p") {
    const n = el(`<p class="${state.firstP ? "lede" : ""}">${glossLinks(modLinks(b.h))}</p>`);
    state.firstP = false;
    return n;
  }
  if (b.t === "steps") {
    const s = el(`<div class="steps"></div>`);
    b.items.forEach((it, i) => {
      const body = glossLinks(modLinks(typeof it === "string" ? it : `${cardRows(it.cards, "stepcards")}${it.h || ""}`));
      s.append(el(`<div class="step"><div class="sn">${i+1}</div><div class="sb">${body}</div></div>`));
    });
    return s;
  }
  if (b.t === "cards") return el(cardRows(b.rows, "cardsblock"));
  if (b.t === "rule") return el(
    `<div class="ruleblock"><div class="rl">${b.label || "The rule"}</div><p>${glossLinks(modLinks(b.h))}</p></div>`);
  if (b.t === "ex") {
    /* a missing or empty hand or board draws nothing; it used to draw the
       label "Board" over an empty row (m8l2, m10l2, m14l2, m5l4) */
    const w = el(`<div class="widget"><h3>${b.title || "Example"}</h3></div>`);
    if (b.hole || b.board) w.append(el(cardRows([["Your hand", b.hole], ["Board", b.board]], "")));
    w.append(el(`<p style="margin:${b.hole || b.board ? "12px" : "0"} 0 0">${glossLinks(modLinks(b.h || ""))}</p>`));
    return w;
  }
  const W = BLOCK_WIDGETS[b.t];
  if (W) return W(b, id, L);
  /* An unknown type used to render nothing, silently, which is how a
     lesson could lose a block and nobody would know. Still nothing on the
     page (a half-drawn widget is worse), but it is said out loud. */
  console.warn(`course: lesson ${id} has a block of unknown type "${b.t}"; it was not drawn`);
  return null;
}

/* every block type beyond the text ones, by name. The Omaha-only widgets
   the fork carried (the pot-limit calculator, the pot-limit preflop SPR
   ladder, the four-card anatomy, the six-combinations grid, Omaha
   raise-first-in, kings against a 4-bet with four-card kings, the
   tap-two-of-four puzzle, the four-card range counter) were retired
   2026-09-13: no hold'em lesson used them, and any that did would have
   taught Omaha arithmetic. */
const BLOCK_WIDGETS = {
  bars: barsWidget, stats: statsWidget, grid: rangeGridWidget,
  duel: duelWidget, sprcalc: () => sprCalcWidget(), potodds: () => potOddsWidget(),
  outs: () => outsWidget(), sprbets: () => sprBetsWidget(), blockers: () => blockersWidget(),
  semibluff: (b) => semiBluffWidget(b), turnex: turnexWidget, bluffcatch: () => bluffcatchWidget(),
  multiway: () => multiwayWidget(), flash: flashWidget, bankroll: bankrollWidget,
  rake: () => rakeWidget(), mdf: () => mdfWidget(), table: tableWidget, seats: seatsWidget,
  potshape: potShapeWidget, checklist: checklistWidget, compare: compareWidget,
  curve: curveWidget, openchart: openChartWidget, sortcards: sortCardsWidget,
  boardex: boardExplorerWidget, combo: comboCounterWidget, nutscale: nutScaleWidget,
  decide: decideWidget, tally: tallyWidget, whichnuts: whichNutsWidget, runout: runoutWidget,
  spectrum: spectrumWidget, rangemap: rangeMapWidget, sizer: sizerWidget, timeline: timelineWidget,
  curveplot: curvePlotWidget,
  exam: (b, id, L) => examWidget(id, L, b),
  quiz: (b, id, L) => quizWidget(id, L, b),
};

function renderLesson(id){
  const L = LESSONS[id]; if (!L) { location.hash = ""; return; }
  const app = document.getElementById("app");
  app.innerHTML = "";
  const sibs = lessonsOf(L.mod);
  const idx = sibs.indexOf(id) + 1;
  const M = MODULES.find(m => m.id === L.mod) || {};
  LINK_SELF = M.n;
  store.visit(id);

  /* the module in the breadcrumb goes to that module, opened, on the
     course page: it was plain text, so the only way up was "Course" and
     then finding your module again among 23 */
  app.append(el(`<div class="crumb">
    <a href="/course">Course</a><span class="dot">&#9679;</span>
    <a href="/course#module-${M.n}">Module ${M.n} &middot; ${M.title}</a><span class="dot">&#9679;</span>
    <span>Lesson ${idx} of ${sibs.length}</span></div>`));
  app.append(el(`<h1>${L.title}</h1>`));
  { const gp = Object.keys(GUIDE_OF).find(p => (SLUG_OF[id] || "").startsWith(p));
    if (gp) app.append(el(`<p class="guide-link" style="font-size:14px;margin:4px 0 14px">Part of the <a href="${GUIDE_OF[gp][0]}">${GUIDE_OF[gp][1]}</a></p>`)); }
  /* the document does not reload any more, so the title has to keep up */
  document.title = lessonUrl(id) === __SEO.path ? __SEO.title : L.title + " \u00b7 HoldemStudy";

  const blockStart = app.children.length;
  _glossSeen = new Set();      /* first use of each term, per lesson */
  const state = { firstP: true };
  const blocks = withInlineCards(L.blocks || []);
  let scored = false;
  for (const b of blocks) {
    if (b.t === "quiz" || b.t === "exam") scored = true;
    /* one malformed block costs that block, not the rest of the lesson */
    let node = null;
    try { node = renderBlock(id, L, b, state); }
    catch (e) { console.error(`course: lesson ${id}, block "${b && b.t}" failed to draw`, e); }
    if (node) app.append(node);
  }

  /* long lessons arrive a part at a time; short ones are left alone */
  /* never lose a lesson to this, but do not hide a break either: the first
     version silently produced ONE part and left the rest loose, and a
     swallowed exception is why nobody saw it */
  try { paginateLesson(app, blockStart); }
  catch (e) { console.warn("paginateLesson", e); }
  try {
    const first = app.querySelector(".lpart") || app;
    observeReveals(first);
  } catch (e) {}

  /* A lesson with no quiz is complete once its last part has been read to
     the end. There was no such rule, so the two lessons without one could
     never be finished: the course topped out at 129 of 131 and "Continue"
     pointed at the first of them forever. */
  if (!scored) {
    const parts = app.querySelectorAll(".lpart");
    const host = parts.length ? parts[parts.length - 1] : app;
    const end = el(`<div class="lend" aria-hidden="true"></div>`);
    host.append(end);
    const finish = () => { if (!store.done(id)) store.mark(id); };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        if (es.some(e => e.isIntersecting)) { finish(); io.disconnect(); }
      });
      io.observe(end);
    } else finish();
  }

  /* previous / next, always, so a lesson is never a dead end. Previous
     follows the reading order across modules: it used to stop at the first
     lesson of each module, so Module 6 lesson 1 had a way forward and no
     way back. */
  const prevId = prevInOrder(id);
  const nav = el(`<nav class="navbtns lessonnav" aria-label="Lesson navigation"></nav>`);
  if (prevId) nav.append(el(`<a class="btnlink" rel="prev" href="${lessonUrl(prevId)}">&larr; ${LESSONS[prevId].title}</a>`));
  nav.append(el(`<a class="btnlink" href="/course#module-${M.n}">All modules</a>`));
  if (L.next) nav.append(el(`<a class="btnlink" rel="next" href="${lessonUrl(L.next)}">${LESSONS[L.next].title} &rarr;</a>`));
  const sp = moduleSignpost(L, M);
  if (sp) app.append(sp);
  app.append(nav);
  app.append(practiseLink());
}


/* ======================= bite-size parts and motion ======================
   Two halves of one idea, both driven from the rendered DOM so no lesson
   data changes and nothing here can make a lesson fail to render: every
   entry point is wrapped, and the fallback is the page exactly as it was.
   ==================================================================== */

/* Tuned against what a lesson actually RENDERS, not what the source file
   counts: the source includes markup and widget config and overstated
   m5l1 by 45% (1,464 in the file, 1,004 on the page). At the first
   thresholds only the longest few lessons split at all. */
const PART_TARGET_WORDS = 280;   /* about ninety seconds of reading */
const PART_MIN_LESSON   = 470;   /* under this a lesson is already one part */
const PART_MIN_TAIL     = 150;   /* never leave a stub as the last part */
const PART_MAX_SCREENS  = 1.6;   /* a part nobody has to scroll twice through */

function wordsIn(node){
  return ((node.textContent || "").match(/[A-Za-z0-9'%.-]+/g) || []).length;
}

/* Parts always START on a paragraph. Breaking before a widget would separate
   it from the sentence that introduces it, which is the one thing the block
   system exists to keep together. */
function paginateLesson(app, from){
  const kids = Array.from(app.children).slice(from);
  if (!kids.length) return;
  const total = kids.reduce((n, k) => n + wordsIn(k), 0);
  /* HEIGHT, NOT JUST WORDS. m0l2 is 433 words and never split, and it is
     3,878px tall - 4.3 screens - because its quiz block alone is 1,920px.
     A reader scrolls pixels, not words. */
  const pxOf = (k) => k.getBoundingClientRect().height;
  const totalPx = kids.reduce((n, k) => n + pxOf(k), 0);
  const screens = totalPx / Math.max(400, window.innerHeight);
  if (total < PART_MIN_LESSON && screens < PART_MAX_SCREENS) return;

  /* EVEN PARTS, not "320 then whatever is left". Breaking at a fixed word
     count left tails of 131 and 147 words behind a Continue button, which
     is a poor trade for a click. Decide how many parts the lesson wants,
     then aim at total/n. */
  const nParts = Math.max(2, Math.round(total / PART_TARGET_WORDS),
                          Math.ceil(screens / PART_MAX_SCREENS));
  const aim = total / nParts;
  const aimPx = totalPx / nParts;
  const groups = [];
  let cur = [], run = 0, runPx = 0;
  kids.forEach((k, i) => {
    /* A part should start on a paragraph. Where the run of blocks offers
       none near the aim - a lesson that is cards, steps, cards - break
       before a block whose PREDECESSOR is not a paragraph instead, which
       is the one thing that must never be split: the sentence that
       introduces a figure and the figure itself. m11l1 broke 539/161
       under the paragraph-only rule because there was no paragraph
       anywhere near its halfway point. */
    const prev = kids[i - 1];
    const canBreak = k.tagName === "P"
      ? !k.classList.contains("practise")
      : (prev && prev.tagName !== "P");
    /* the quiz is the end of the lesson and the tallest single block in it;
       it always starts a part of its own */
    const isQuiz = k.classList.contains("quiz");
    const startsPart = i > 0 && canBreak &&
      (isQuiz || ((run >= aim || runPx >= aimPx) && groups.length < nParts - 1));
    if (startsPart) { groups.push(cur); cur = []; run = 0; runPx = 0; }
    cur.push(k); run += wordsIn(k); runPx += pxOf(k);
  });
  if (cur.length) groups.push(cur);
  /* a final stub reads as a mistake: fold it back into the part before it */
  const lastIsQuiz = groups.length > 1 &&
    groups[groups.length-1].some(k => k.classList.contains("quiz"));
  if (!lastIsQuiz && groups.length > 1 &&
      groups[groups.length-1].reduce((n,k)=>n+wordsIn(k),0) < PART_MIN_TAIL) {
    const tail = groups.pop();
    groups[groups.length-1].push(...tail);
  }
  if (groups.length < 2) return;

  const prog = el(`<div class="lprog" aria-hidden="true">${
    groups.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>`);

  /* A COMMENT NODE HOLDS THE PLACE. Inserting each section before kids[0]
     worked exactly once: the first section adopts kids[0], so it is no
     longer a child of app and the second insertBefore throws. The lesson
     then rendered with one part and the rest of the blocks loose beside it
     (live, 2026-08-31). Fill the sections first, then place them all at a
     marker that nothing can move. */
  const anchor = document.createComment("lesson parts");
  app.insertBefore(anchor, kids[0]);
  const parts = groups.map((g, i) => {
    const sec = el(`<section class="lpart"${i ? " hidden" : ""}></section>`);
    sec.setAttribute("aria-label", `Part ${i+1} of ${groups.length}`);
    g.forEach(k => sec.append(k));
    return sec;
  });
  app.insertBefore(prog, anchor);
  parts.forEach(sec => app.insertBefore(sec, anchor));
  anchor.remove();

  let shown = 1;
  const more = el(`<div class="lmore">
    <button type="button">Continue</button>
    <span class="lpos"></span>
    <button type="button" class="lall">or open the whole lesson</button>
  </div>`);
  const btn = more.querySelector("button");
  const pos = more.querySelector(".lpos");
  const paint = () => {
    pos.textContent = `Part ${shown} of ${parts.length}`;
    prog.querySelectorAll("i").forEach((n, i) => n.classList.toggle("on", i < shown));
  };
  const revealAll = () => {
    parts.forEach((p, i) => { p.hidden = false; if (i === 1) revealNow(p);
                              observeReveals(p); });
    shown = parts.length; paint(); more.remove();
  };
  btn.onclick = () => {
    const next = parts[shown];
    if (!next) return;
    next.hidden = false;
    revealNow(next);
    observeReveals(next);
    shown += 1; paint();
    /* the escape hatch is an entry-point affordance: once somebody has
       chosen to go part by part, offering to undo it every time is noise */
    const all = more.querySelector(".lall");
    if (all) all.remove();
    if (shown >= parts.length) { more.remove(); return; }
    parts[shown-1].insertAdjacentElement("afterend", more);
    next.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  more.querySelector(".lall").onclick = revealAll;
  paint();
  parts[0].insertAdjacentElement("afterend", more);
}

/* --- motion ------------------------------------------------------------- */

/* THE MOMENT SOMEBODY IS ACTUALLY WATCHING is the one after they press
   Continue, and routing that through the IntersectionObserver produced no
   animation at all: the part is revealed, scrolled to smoothly, and the
   observer gets there after the scroll has finished. Animate it directly
   instead, in document order. */
function revealNow(root){
  const still = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kids = [...root.children];
  kids.forEach((k, i) => {
    k.dataset.rv = "1";                       /* the observer skips these */
    if (!still) {
      k.style.animationDelay = Math.min(i, 8) * 80 + "ms";
      k.classList.remove("rv-in");
      void k.offsetWidth;
      k.classList.add("rv-in");
    }
    k.querySelectorAll(".bartrack i[data-w]").forEach(x => { x.style.width = x.dataset.w; });
    if (!still) k.querySelectorAll("[data-count]").forEach(countUp);
  });
}

let _rvObs = null;
function observeReveals(root){
  /* the widgets still need their numbers even when nothing is animated */
  const still = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fill = (target) => {
    target.querySelectorAll(".bartrack i[data-w]").forEach(b => {
      b.style.width = b.dataset.w;
    });
    target.querySelectorAll("[data-count]").forEach(n => still ? null : countUp(n));
  };
  if (still || !("IntersectionObserver" in window)) {
    fill(root);
    return;
  }
  if (!_rvObs) {
    _rvObs = new IntersectionObserver((entries) => {
      /* EVERYTHING IN VIEW AT LOAD INTERSECTS IN ONE FRAME, so without a
         stagger the whole cascade happens before the reader has focused on
         the page: measured 4 or 5 blocks all animating at t=0 and nothing
         after. Delay them down the page instead, in document order. */
      const live = entries.filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      live.forEach((e, i) => {
        e.target.style.animationDelay = Math.min(i, 8) * 90 + "ms";
        e.target.classList.add("rv-in");
        _rvObs.unobserve(e.target);
        /* bars fill and figures count when they are actually looked at */
        setTimeout(() => fill(e.target), Math.min(i, 8) * 90);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  }
  /* On the first draw of a page, what is already on screen is simply there:
     the opening paragraph fading in from opacity 0 was the page's largest
     contentful paint, so the entrance added its own length to LCP. Entrances
     stay for everything below the fold and for every later lesson. */
  const first = !observeReveals.drawn;
  observeReveals.drawn = true;
  const fold = window.innerHeight || 800;
  root.querySelectorAll(":scope > *").forEach(k => {
    if (k.dataset.rv) return;
    k.dataset.rv = "1";
    if (first && k.getBoundingClientRect().top < fold) { fill(k); return; }
    _rvObs.observe(k);
  });
}

function countUp(node){
  const target = parseFloat(node.dataset.count);
  if (!isFinite(target)) return;
  const dp = (node.dataset.dp | 0);
  const suffix = node.dataset.suffix || "";
  const t0 = performance.now(), dur = 620;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    node.textContent = (target * eased).toFixed(dp) + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* == end bite-size parts and motion == */

/* ============================================================================
   Visual and interactive blocks added in the 2026-08-29 rebuild.
   Every one of them is driven from lesson data, so a lesson can reach for the
   shape that fits it rather than another paragraph of prose.
   ========================================================================= */

/* --- bars: a percentage read as a length, not a digit ---------------------
   { t:"bars", h, unit:"%", max:100, rows:[ {l, v, cards, note, tone} ] }     */
function barsWidget(b){
  const w = el(`<div class="widget bars"><h3>${b.title || "By the numbers"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const max = b.max || Math.max(100, ...b.rows.map(r => r.v));
  const wrap = el(`<div class="barlist"></div>`);
  b.rows.forEach(r => {
    const row = el(`<div class="barrow${r.tone ? " " + r.tone : ""}">
      <div class="barlab">${cellHtml(r.l)}${r.cards ? `<span class="barcards">${handCards(r.cards, "sm")}</span>` : ""}</div>
      <div class="bartrack"><i style="width:0%"></i></div>
      <div class="barval">${r.v}${b.unit === undefined ? "%" : b.unit}</div>
    </div>`);
    if (r.note) row.append(el(`<div class="barnote">${r.note}</div>`));
    wrap.append(row);
    /* the width is parked in data-w and applied when the widget reaches the
       screen (observeReveals), so the growth is seen rather than missed */
    const _w = Math.min(100, 100 * r.v / max) + "%";
    row.querySelector(".bartrack i").dataset.w = _w;
    /* if this widget is never observed - a lesson rendered outside the
       course page, an old browser - the bar still fills on the next frame */
    requestAnimationFrame(() => {
      const bar = row.querySelector(".bartrack i");
      if (!bar.style.width) bar.style.width = _w;
    });
  });
  w.append(wrap);
  if (b.foot) w.append(el(`<div class="note" style="margin-top:12px">${b.foot}</div>`));
  return w;
}

/* --- stats: two to four figures given room to land ------------------------
   { t:"stats", items:[ {v, l, sub} ] }                                       */
function statsWidget(b){
  const w = el(`<div class="statrow"></div>`);
  b.items.forEach(it => {
    /* a plain number counts up when it arrives; anything with letters in it
       is left exactly as written */
    const m = String(it.v).match(/^(-?\d+(?:\.\d+)?)(%|x|bb)?$/);
    const attrs = m ? ` data-count="${m[1]}" data-dp="${(m[1].split(".")[1] || "").length}"` +
      ` data-suffix="${m[2] || ""}"` : "";
    w.append(el(`<div class="statcell"><b${attrs}>${it.v}</b><span>${it.l}</span>` +
      `${it.sub ? `<i>${it.sub}</i>` : ""}</div>`));
  });
  return w;
}

/* --- grid: a preflop range table you can read at a glance -----------------
   { t:"grid", h, cols:[...], rows:[ {l, cards, cells:[code...], note} ],
     key:{ code:[label, class] } }                                            */
const GRID_KEY = {
  r: ["Raise",          "g-raise"],
  R: ["Always raise",   "g-always"],
  c: ["Call",           "g-call"],
  m: ["Mixed",          "g-mix"],
  f: ["Fold",           "g-fold"],
  3: ["3-bet",          "g-always"],
  4: ["4-bet",          "g-always"],
};
function rangeGridWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Opening chart"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const key = Object.assign({}, GRID_KEY, b.key || {});
  const t = el(`<div class="gridwrap"><table class="rangegrid"><thead><tr><th></th>${
    b.cols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody></tbody></table></div>`);
  const tb = t.querySelector("tbody");
  b.rows.forEach(r => {
    const tr = el(`<tr><th><span class="gl">${r.l}</span>${
      r.cards ? `<span class="gc">${handCards(r.cards, "sm")}</span>` : ""}</th>${
      r.cells.map(code => {
        const k = key[code] || ["", "g-fold"];
        return `<td class="${k[1]}" title="${k[0]}"><span>${k[0]}</span></td>`;
      }).join("")}</tr>`);
    tb.append(tr);
    if (r.note) tb.append(el(`<tr class="gridnote"><td colspan="${b.cols.length+1}">${r.note}</td></tr>`));
  });
  w.append(t);
  const codes = [...new Set(b.rows.flatMap(r => r.cells))];
  w.append(el(`<div class="gridlegend">${codes.map(c => {
    const k = key[c] || ["", "g-fold"];
    return `<span><i class="${k[1]}"></i>${k[0]}</span>`;
  }).join("")}</div>`));
  if (b.foot) w.append(el(`<div class="note" style="margin-top:10px">${b.foot}</div>`));
  return w;
}

/* --- openchart: pick a seat, see what opens from it -----------------------
   { t:"openchart", h, seats:[ {seat, pct, open:[[label,cards]], fold:[[..]], note} ] } */
function openChartWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Open from each seat"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const tabs = el(`<div class="tabrow"></div>`);
  const body = el(`<div class="tabbody"></div>`);
  b.seats.forEach((s, i) => {
    const btn = el(`<button class="ghost">${s.seat}</button>`);
    btn.onclick = () => {
      tabs.querySelectorAll("button").forEach(x => { x.classList.remove("sel"); x.setAttribute("aria-pressed","false"); });
      btn.classList.add("sel"); btn.setAttribute("aria-pressed","true");
      body.innerHTML = "";
      body.append(el(`<div class="seatbar">
        <div class="seatpct"><b>${s.pct}%</b><span>of hands opened</span></div>
        <div class="seatgauge"><i style="width:${s.pct}%"></i></div></div>`));
      if (s.note) body.append(el(`<p style="margin:14px 0 6px">${s.note}</p>`));
      const cols = el(`<div class="twocol"></div>`);
      cols.append(el(`<div><div class="collab yes">Opens</div>${
        s.open.map(([l, h]) => `<div class="handline">${handCards(h, "sm")}<span>${l}</span></div>`).join("")}</div>`));
      cols.append(el(`<div><div class="collab no">Folds</div>${
        (s.fold || []).map(([l, h]) => `<div class="handline">${handCards(h, "sm")}<span>${l}</span></div>`).join("")}</div>`));
      body.append(cols);
    };
    tabs.append(btn);
    if (i === 0) queueMicrotask(() => btn.click());
  });
  w.append(tabs); w.append(body);
  return w;
}

/* --- sortcards: put the hands in order, strongest first -------------------
   { t:"sortcards", h, hands:[ {cards, label, rank} ] }  rank 1 = strongest   */
function sortCardsWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Rank them"}</h3></div>`);
  w.append(el(`<p style="margin-top:0">${b.h || "Tap the hands in order, strongest first."}</p>`));
  const pool = el(`<div class="sortpool"></div>`);
  const slots = el(`<div class="sortslots"></div>`);
  const fb = el(`<div class="fb"></div>`);
  let picked = [];
  const shuffled = shuffle(b.hands.map((h, i) => ({ h, i })));
  const draw = () => {
    pool.innerHTML = ""; slots.innerHTML = "";
    shuffled.forEach(({ h }) => {
      if (picked.includes(h)) return;
      const c = el(`<button class="sortcard">${handCards(h.cards, "sm")}<span>${h.label}</span></button>`);
      c.onclick = () => { picked.push(h); draw(); if (picked.length === b.hands.length) check(); };
      pool.append(c);
    });
    picked.forEach((h, n) => {
      const c = el(`<div class="sortcard placed"><em>${n+1}</em>${handCards(h.cards, "sm")}<span>${h.label}</span></div>`);
      slots.append(c);
    });
    if (picked.length && picked.length < b.hands.length) {
      const undo = el(`<button class="ghost" style="margin-top:10px">Undo last</button>`);
      undo.onclick = () => { picked.pop(); draw(); };
      slots.append(undo);
    }
  };
  const check = () => {
    const wrong = picked.filter((h, n) => h.rank !== n + 1);
    slots.querySelectorAll(".sortcard.placed").forEach((node, n) => {
      node.classList.add(picked[n].rank === n + 1 ? "ok" : "no");
      node.append(el(`<i class="rk">${picked[n].rank === n+1 ? "&#10003;" : "should be " + picked[n].rank}</i>`));
    });
    fb.className = "fb " + (wrong.length ? "bad" : "good");
    fb.innerHTML = wrong.length
      ? `${b.hands.length - wrong.length} of ${b.hands.length} in the right place. ${b.explain || ""}`
      : `All ${b.hands.length} in order. ${b.explain || ""}`;
    const again = el(`<button class="ghost" style="margin-top:12px">Shuffle and try again</button>`);
    again.onclick = () => { picked = []; fb.className = "fb"; shuffle(shuffled);
      slots.innerHTML = ""; draw(); };
    fb.after(again);
  };
  w.append(slots); w.append(pool); w.append(fb);
  draw();
  return w;
}

/* --- boardex: change the flop, watch the range counts move ----------------
   { t:"boardex", h, boards:[ {board, name, rows:[[label, pct]], note} ] }    */
function boardExplorerWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Board texture explorer"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const tabs = el(`<div class="tabrow"></div>`);
  const body = el(`<div class="tabbody"></div>`);
  b.boards.forEach((bd, i) => {
    const btn = el(`<button class="ghost">${bd.name}</button>`);
    btn.onclick = () => {
      tabs.querySelectorAll("button").forEach(x => { x.classList.remove("sel"); x.setAttribute("aria-pressed","false"); });
      btn.classList.add("sel"); btn.setAttribute("aria-pressed","true");
      body.innerHTML = "";
      body.append(el(`<div class="feltstrip">${cardRow("", bd.board)}</div>`));
      const bars = el(`<div class="barlist"></div>`);
      bd.rows.forEach(([l, v, tone]) => {
        const row = el(`<div class="barrow${tone ? " " + tone : ""}">
          <div class="barlab">${l}</div>
          <div class="bartrack"><i style="width:0%"></i></div>
          <div class="barval">${v}%</div></div>`);
        bars.append(row);
        requestAnimationFrame(() => { row.querySelector(".bartrack i").style.width = v + "%"; });
      });
      body.append(bars);
      if (bd.note) body.append(el(`<p style="margin:14px 0 0">${bd.note}</p>`));
    };
    tabs.append(btn);
    if (i === 0) queueMicrotask(() => btn.click());
  });
  w.append(tabs); w.append(body);
  return w;
}

/* --- combo: tap your own cards and watch their combinations vanish --------
   { t:"combo", h, board, target, pool:[cards], cases:[ {hold, n, why} ] }    */
function comboCounterWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Blocker counter"}</h3></div>`);
  w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  w.append(el(`<div class="feltstrip">${cardRow("Board", b.board)}</div>`));
  const btns = el(`<div class="tabrow"></div>`);
  const out = el(`<div class="combout"></div>`);
  b.cases.forEach((c, i) => {
    const btn = el(`<button class="ghost">${c.hold}</button>`);
    btn.onclick = () => {
      btns.querySelectorAll("button").forEach(x => { x.classList.remove("sel"); x.setAttribute("aria-pressed","false"); });
      btn.classList.add("sel"); btn.setAttribute("aria-pressed","true");
      out.innerHTML = "";
      const pips = el(`<div class="pips"></div>`);
      const max = Math.max(...b.cases.map(x => x.n));
      for (let k = 0; k < max; k++) pips.append(el(`<i class="${k < c.n ? "on" : "off"}"></i>`));
      out.append(el(`<div class="pcout">${c.n} combination${c.n === 1 ? "" : "s"}</div>`));
      out.append(pips);
      out.append(el(`<div class="note" style="margin-top:10px">${c.why}</div>`));
    };
    btns.append(btn);
    if (i === 0) queueMicrotask(() => btn.click());
  });
  w.append(btns); w.append(out);
  return w;
}

/* --- nutscale: where does your hand sit on this board? --------------------
   { t:"nutscale", h, board, ladder:[ {cards, name, combos, note} ] }
   ladder is ordered best first; the reader guesses a position first.         */
function nutScaleWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "The showdown ladder"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  if (b.board) w.append(el(`<div class="feltstrip">${cardRow("Board", b.board)}</div>`));
  const lad = el(`<ol class="ladder"></ol>`);
  const total = b.ladder.reduce((a, x) => a + (x.combos || 0), 0) || 1;
  b.ladder.forEach((rung, i) => {
    const li = el(`<li class="rung">
      <div class="rungtop">
        <span class="rungno">${i+1}</span>
        <span class="rungcards">${rung.cards ? handCards(rung.cards, "sm") : ""}</span>
        <span class="rungname">${rung.name}</span>
        ${rung.combos !== undefined ? `<span class="rungn">${rung.combos} combo${rung.combos===1?"":"s"}</span>` : ""}
      </div>
      ${rung.combos !== undefined ? `<div class="rungbar"><i style="width:${100*rung.combos/total}%"></i></div>` : ""}
      ${rung.note ? `<div class="rungnote">${rung.note}</div>` : ""}
    </li>`);
    lad.append(li);
  });
  w.append(lad);
  if (b.foot) w.append(el(`<div class="note" style="margin-top:12px">${b.foot}</div>`));
  return w;
}

/* ============================================================================
   examWidget: the capstone. Different from quizWidget in every way that makes
   it harder.
     * no feedback until the whole paper is submitted, so you cannot fish
     * numeric-entry questions with a tolerance, not just multiple choice
     * multi-select questions where every box has to be right
     * scenario questions that stack three modules on one decision
     * a scored breakdown by module, so a fail tells you where to go back to
     * a high pass mark, and the paper reshuffles its option order each attempt
   { t:"exam", pass:N, time:minutes, qs:[ ... ] }
   Question kinds: "mc" (one right), "multi" (all right), "num" (value+tol+unit)
   ========================================================================= */
/* == exam-bank start == */
/* EXAM_BANK_V2, the Omaha course's 58-question pool, was removed
   2026-09-13: pot-limit arithmetic and four-card hands, never drawn by
   the hold'em exam (which carries its own qs and no bank:true). */


/* Draw the paper from the bank, spread across modules.
   Grouping is by the module number in q.mod ("Modules 8 and 13: ..." counts as
   8), then one question is taken from each group in turn until the paper is
   full, so a 24-question draw from 58 always covers the whole course. */
function pickQuestions(b){
  let all = (b.qs || []).slice();
  if (b.bank && typeof EXAM_BANK_V2 !== "undefined") all = all.concat(EXAM_BANK_V2);
  const n = b.pick || all.length;
  if (all.length <= n) return shuffle(all);
  const groups = {};
  all.forEach(q => {
    const m = /(\d+)/.exec(q.mod || "");
    const k = m ? m[1] : "z";
    (groups[k] = groups[k] || []).push(q);
  });
  Object.keys(groups).forEach(k => shuffle(groups[k]));
  const keys = shuffle(Object.keys(groups));
  const out = [];
  while (out.length < n) {
    let took = 0;
    for (const k of keys) {
      if (out.length >= n) break;
      if (groups[k].length) { out.push(groups[k].pop()); took++; }
    }
    if (!took) break;
  }
  return shuffle(out);
}
function shuffle(a){
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/* == exam-bank end == */

function examWidget(lessonId, L, b){
  const w = el(`<div class="quiz exam"><h3>Final examination</h3></div>`);
  const QS = pickQuestions(b);
  const total = QS.length;
  const passMark = b.pass;

  w.append(el(`<div class="examhead">
    <div><b>${total}</b><span>questions</span></div>
    <div><b>${passMark}</b><span>to pass</span></div>
    <div><b>${b.time || 30}</b><span>minutes, roughly</span></div>
  </div>`));

  const answers = new Array(total).fill(null);
  const nodes = [];

  QS.forEach((q, qi) => {
    const qEl = el(`<div class="examq" id="eq${qi}">
      <div class="qq"><span class="qn">${qi+1}.</span> ${q.q}</div></div>`);
    if (q.setup) qEl.append(el(`<div class="examsetup">${q.setup}</div>`));
    if (q.hole || q.board) qEl.append(el(`<div class="feltstrip">${
      q.hole ? cardRow("Your hand", q.hole) : ""}${q.board ? cardRow("Board", q.board) : ""}</div>`));
    if (q.hands) qEl.append(el(cardRows(q.hands, "qhands")));

    if (q.kind === "num") {
      const row = el(`<div class="numrow">
        <input type="number" step="any" inputmode="decimal" aria-label="your answer">
        <span class="numunit">${q.unit || ""}</span></div>`);
      const inp = row.querySelector("input");
      inp.oninput = () => { answers[qi] = inp.value === "" ? null : parseFloat(inp.value); };
      qEl.append(row);
      if (q.hint) qEl.append(el(`<div class="note">${q.hint}</div>`));
    } else {
      const multi = q.kind === "multi";
      if (multi) {
        qEl.append(el(`<div class="note" style="margin:2px 0 8px">Select <b>every</b> option that applies. There are no part marks.</div>`));
        answers[qi] = new Set();
      }
      /* options are shuffled so a remembered position is worth nothing;
         the original index rides along in data-oi for marking */
      /* a comparator that returns a random sign is not a uniform
         shuffle: it leaves options near where they started */
      const order = optionOrder(q.opts);
      order.forEach(oi => {
        const o = q.opts[oi];
        const lab = q.labels && q.labels[oi] ? `<span class="optlab">${q.labels[oi]}</span>` : "";
        const btn = isHand(o)
          ? el(`<button class="opt opt-cards${multi ? " multi" : ""}" data-oi="${oi}">${handCards(o)}${lab}</button>`)
          : el(`<button class="opt${multi ? " multi" : ""}" data-oi="${oi}">${o}</button>`);
        btn.onclick = () => {
          if (btn.disabled) return;
          if (multi) {
            const set = answers[qi];
            if (set.has(oi)) { set.delete(oi); btn.classList.remove("on"); }
            else { set.add(oi); btn.classList.add("on"); }
          } else {
            qEl.querySelectorAll(".opt").forEach(x => x.classList.remove("on"));
            btn.classList.add("on");
            answers[qi] = oi;
          }
        };
        qEl.append(btn);
      });
    }
    nodes.push(qEl);
    w.append(qEl);
  });

  const scoreEl = el(`<div class="score" style="display:none"></div>`);
  const submit = el(`<div class="navbtns"><button class="cta">Submit the paper</button></div>`);
  const warn = el(`<div class="note" style="margin-top:10px;color:var(--bad)"></div>`);
  w.append(submit); w.append(warn); w.append(scoreEl);

  const isRight = (q, a) => {
    if (q.kind === "num") return a !== null && Math.abs(a - q.a) <= (q.tol || 0);
    if (q.kind === "multi") {
      if (!a || !a.size) return false;
      const want = new Set(q.a);
      return a.size === want.size && [...want].every(x => a.has(x));
    }
    return a === q.a;
  };

  submit.querySelector("button").onclick = () => {
    const blank = answers
      .map((a, i) => (a === null || (a instanceof Set && !a.size)) ? i + 1 : null)
      .filter(Boolean);
    if (blank.length) {
      const list = blank.length > 6
        ? blank.slice(0, 6).join(", ") + " and " + (blank.length - 6) + " more"
        : blank.join(", ");
      warn.textContent = `${blank.length} question${blank.length > 1 ? "s" : ""} still unanswered `
        + `(${list}). The paper is marked as a whole, so answer all of them, even where it is a guess.`;
      const first = document.getElementById("eq" + (blank[0] - 1));
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    warn.textContent = "";
    let right = 0;
    const byModule = {};

    QS.forEach((q, qi) => {
      const ok = isRight(q, answers[qi]);
      if (ok) right++;
      /* "Module 14: folding kings" and "Module 14: reading a 4-bet" are one row */
      const key = (q.mod || "General").split(":")[0].trim();
      byModule[key] = byModule[key] || { right: 0, total: 0 };
      byModule[key].total++; if (ok) byModule[key].right++;

      const node = nodes[qi];
      node.classList.add(ok ? "wasright" : "waswrong");
      if (q.kind === "num") {
        node.querySelector("input").disabled = true;
        node.append(el(`<div class="fb ${ok ? "good" : "bad"}" style="display:block">${
          ok ? "Correct." : `You answered ${answers[qi]}${q.unit || ""}; the answer is <b>${q.a}${q.unit || ""}</b>.`
        } ${q.why}</div>`));
      } else {
        const want = q.kind === "multi" ? new Set(q.a) : new Set([q.a]);
        node.querySelectorAll(".opt").forEach(x => {
          x.disabled = true;
          const oi = +x.dataset.oi;
          const chose = q.kind === "multi" ? answers[qi].has(oi) : answers[qi] === oi;
          if (want.has(oi)) x.classList.add("right");
          else if (chose) x.classList.add("wrong");
          x.classList.remove("on");
        });
        node.append(el(`<div class="fb ${ok ? "good" : "bad"}" style="display:block">${
          ok ? "Correct." : "Not right."} ${q.why}</div>`));
      }
    });

    const passed = right >= passMark;
    scoreEl.style.display = "block";
    scoreEl.innerHTML =
      `<span class="big">${right} out of ${total}</span>` +
      (passed
        ? "Pass. That is the whole course held in one head at once, which is a harder thing than any single module in it."
        : `${passMark} was the pass mark. Nothing on this paper is beyond you: the breakdown below says which modules to sit with again before a second attempt.`) +
      `<div class="modscore">${Object.entries(byModule)
        .sort((a, c) => (a[1].right / a[1].total) - (c[1].right / c[1].total))
        .map(([k, v]) => `<div class="msrow${v.right === v.total ? " full" : ""}">
            <span>${k}</span><b>${v.right}/${v.total}</b>
            <i><em style="width:${100 * v.right / v.total}%"></em></i></div>`).join("")}</div>`;
    if (passed) store.mark(lessonId, right, total);
    submit.innerHTML = "";
    const again = el(`<button class="ghost">Reset and sit it again</button>`);
    again.onclick = () => location.reload();
    submit.append(again);
    if (passed) submit.append(el(`<a class="cta" href="/">Take it to the tables &rarr;</a>`));
    scoreEl.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return w;
}

/* ============================================================================
   A second set of blocks, for the lessons that are about ideas rather than
   cards: a table, a six-max seat diagram, the shape of a pot, a checklist you
   can tick, a two-column comparison, the six combinations inside four cards,
   and a small SVG plotter.
   ========================================================================= */

/* --- table: a real table, not a list pretending -------------------------
   { t:"table", h, cols:[...], rows:[[...]], align:"lrr", foot }
   A cell may be card faces: "cards:Kh7d2s", or "cards:Kh7d2s King high"
   for the cards with a label under them, or [[Kh7d2s]] inside any text.
   A board named in words in a table ("king-seven-deuce rainbow") is the
   thing the house rules say never to do; this is the way not to. */
function tableWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "At a glance"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${glossLinks(modLinks(b.h))}</p>`));
  const al = (b.align || "").split("");
  const hasCards = b.rows.some(r => r.some(c => CELL_CARDS_RE.test(String(c))));
  const wrap = el(`<div class="tblwrap"><table class="dtable${hasCards ? " withcards" : ""}">
    <thead><tr>${b.cols.map((c,i)=>`<th class="a-${al[i]||"l"}" scope="col">${cellHtml(c)}</th>`).join("")}</tr></thead>
    <tbody>${b.rows.map(r => `<tr>${r.map((c,i)=>
      `<td class="a-${al[i]||"l"}${CELL_CARDS_RE.test(String(c)) ? " td-cards" : ""}">${cellHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
  /* a table still wider than the phone scrolls inside its box, with an
     edge shadow (CSS, .tblwrap) so a clipped column does not pass for the
     end of the table */
  w.append(wrap);
  if (b.foot) w.append(el(`<div class="note" style="margin-top:10px">${b.foot}</div>`));
  return w;
}

/* --- seats: the six-max table, and what each chair is worth --------------
   { t:"seats", h, active:"BTN", info:{ SEAT:{behind, pct, note} } }        */
const SEAT_ORDER = ["UTG", "HJ", "CO", "BTN", "SB", "BB"];
const SEAT_FULL = { UTG:"Under the gun", HJ:"Hijack", CO:"Cutoff", BTN:"Button",
                    SB:"Small blind", BB:"Big blind" };
function seatsWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Where you are sitting"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const tbl = el(`<div class="pokertable"><div class="felt"><span>6-max</span></div></div>`);
  const info = el(`<div class="seatinfo"></div>`);
  SEAT_ORDER.forEach((s, i) => {
    const seat = el(`<button class="seat s${i}" aria-pressed="false"><b>${s}</b></button>`);
    seat.onclick = () => {
      tbl.querySelectorAll(".seat").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-pressed","false"); });
      seat.classList.add("on"); seat.setAttribute("aria-pressed","true");
      const d = (b.info || {})[s] || {};
      info.innerHTML =
        `<div class="sihead">${SEAT_FULL[s]}</div>` +
        `<div class="sigrid">
           <div><b>${d.behind === undefined ? "&mdash;" : d.behind}</b><span>players still to act</span></div>
           <div><b>${d.pct === undefined ? "&mdash;" : d.pct + "%"}</b><span>hands opened</span></div>
           <div><b>${d.pos || "&mdash;"}</b><span>after the flop</span></div>
         </div>` +
        (d.note ? `<p style="margin:12px 0 0">${d.note}</p>` : "");
    };
    tbl.append(seat);
    if (s === (b.active || "BTN")) queueMicrotask(() => seat.click());
  });
  w.append(tbl); w.append(info);
  return w;
}

/* --- potshape: how a pot and the stacks behind it change street by street
   { t:"potshape", h, start:{pot, stack}, steps:[{label, bet}] }            */
function potShapeWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "The shape of the pot"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const rows = el(`<div class="shaperows"></div>`);
  let pot = b.start.pot, stack = b.start.stack;
  const top = pot + stack * 2;
  const draw = (label, sub) => {
    const spr = stack / pot;
    rows.append(el(`<div class="shaperow">
      <div class="shapelab">${label}<i>${sub || ""}</i></div>
      <div class="shapebar">
        <span class="sp" style="width:${100*pot/top}%" title="the pot"></span>
        <span class="ss" style="width:${100*stack/top}%" title="your stack"></span>
        <span class="so" style="width:${100*Math.max(0,top-pot-stack)/top}%" title="their stack"></span>
      </div>
      <div class="shapenums"><b>${pot.toFixed(1)}</b> pot &middot; <b>${stack.toFixed(1)}</b> behind
        &middot; SPR <b>${spr < 10 ? spr.toFixed(1) : Math.round(spr)}</b></div>
    </div>`));
  };
  draw("On the flop", b.start.note);
  (b.steps || []).forEach(st => {
    const bet = st.bet === "pot" ? pot : st.bet;
    const put = Math.min(bet, stack);
    pot += put * 2; stack -= put;
    draw(st.label, st.note);
  });
  w.append(rows);
  w.append(el(`<div class="shapekey"><span><i class="sp"></i>in the pot</span><span><i class="ss"></i>your stack</span><span><i class="so"></i>their stack</span></div>`));
  if (b.foot) w.append(el(`<div class="note" style="margin-top:10px">${b.foot}</div>`));
  return w;
}

/* --- checklist: something to actually do, that remembers being done ------
   { t:"checklist", id, h, items:[{h, sub}] }                               */
function checklistWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Run through it"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const key = "osCheck_" + (b.id || "x");
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
  const list = el(`<div class="chklist"></div>`);
  b.items.forEach((it, i) => {
    const on = !!state[i];
    const row = el(`<button class="chkrow${on ? " on" : ""}" aria-pressed="${on}">
      <span class="chkbox">${on ? "&#10003;" : ""}</span>
      <span class="chktext"><b>${it.h}</b>${it.sub ? `<i>${it.sub}</i>` : ""}</span></button>`);
    row.onclick = () => {
      const now = !row.classList.contains("on");
      row.classList.toggle("on", now);
      row.setAttribute("aria-pressed", now);
      row.querySelector(".chkbox").innerHTML = now ? "&#10003;" : "";
      state[i] = now;
      try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
    };
    list.append(row);
  });
  w.append(list);
  if (b.foot) w.append(el(`<div class="note" style="margin-top:12px">${b.foot}</div>`));
  return w;
}

/* --- compare: two or three things side by side --------------------------
   { t:"compare", h, cols:[{title, tone, cards, board, big, rows:[...]}] }
   cards: the hand at the top of the column; board: a board under it, with
   its own label (two columns, two boards, one hand, for instance); a row
   may be "cards:..." or carry [[...]] like a table cell.                 */
function compareWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "Side by side"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const g = el(`<div class="cmpgrid" style="--n:${b.cols.length}"></div>`);
  b.cols.forEach(c => {
    g.append(el(`<div class="cmpcol ${c.tone || ""}">
      <div class="cmphead">${c.title}</div>
      ${c.cards ? `<div class="cmpcards">${handCards(c.cards, "sm")}</div>` : ""}
      ${c.board ? `<div class="cmpcards cmpboard"><span class="cmpbl">Board</span>${handCards(c.board, "sm")}</div>` : ""}
      ${c.big ? `<div class="cmpbig">${c.big}</div>` : ""}
      <ul>${(c.rows || []).map(r => `<li>${cellHtml(r)}</li>`).join("")}</ul>
    </div>`));
  });
  w.append(g);
  if (b.foot) w.append(el(`<div class="note" style="margin-top:12px">${b.foot}</div>`));
  return w;
}


/* --- curve: one small SVG plot, no library -------------------------------
   { t:"curve", h, x:{label,min,max}, y:{label,min,max}, series:[{name,tone,points:[[x,y]]}],
     bands:[{y, label}] }                                                   */
function curveWidget(b){
  const w = el(`<div class="widget"><h3>${b.title || "The shape of it"}</h3></div>`);
  if (b.h) w.append(el(`<p style="margin-top:0">${b.h}</p>`));
  const W = 640, H = 250, P = { l: 46, r: 14, t: 12, b: 34 };
  const sx = v => P.l + (W - P.l - P.r) * (v - b.x.min) / (b.x.max - b.x.min);
  const sy = v => H - P.b - (H - P.t - P.b) * (v - b.y.min) / (b.y.max - b.y.min);
  const parts = [];
  // grid + axes
  for (let k = 0; k <= 4; k++) {
    const v = b.y.min + (b.y.max - b.y.min) * k / 4;
    parts.push(`<line class="gl" x1="${P.l}" x2="${W - P.r}" y1="${sy(v)}" y2="${sy(v)}"/>`);
    parts.push(`<text class="ax" x="${P.l - 7}" y="${sy(v) + 4}" text-anchor="end">${
      Math.round(v * 10) / 10}</text>`);
  }
  for (let k = 0; k <= 4; k++) {
    const v = b.x.min + (b.x.max - b.x.min) * k / 4;
    parts.push(`<text class="ax" x="${sx(v)}" y="${H - 12}" text-anchor="middle">${
      v >= 1000 ? Math.round(v / 1000) + "k" : Math.round(v)}</text>`);
  }
  (b.bands || []).forEach(bd => {
    parts.push(`<line class="band" x1="${P.l}" x2="${W - P.r}" y1="${sy(bd.y)}" y2="${sy(bd.y)}"/>`);
    parts.push(`<text class="bandlab" x="${W - P.r - 4}" y="${sy(bd.y) - 6}" text-anchor="end">${bd.label}</text>`);
  });
  (b.series || []).forEach(s => {
    const d = s.points.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join(" ");
    parts.push(`<path class="ser ${s.tone || ""}" d="${d}"/>`);
    const last = s.points[s.points.length - 1];
    if (s.name) parts.push(`<text class="serlab ${s.tone || ""}" x="${sx(last[0]) - 4}" y="${
      sy(last[1]) - 8}" text-anchor="end">${s.name}</text>`);
  });
  parts.push(`<text class="axtitle" x="${(W + P.l) / 2}" y="${H - 1}" text-anchor="middle">${b.x.label || ""}</text>`);
  w.append(el(`<div class="curvewrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${
    b.alt || b.title || "chart"}">${parts.join("")}</svg></div>`));
  if (b.foot) w.append(el(`<div class="note" style="margin-top:10px">${b.foot}</div>`));
  return w;
}



function duelWidget(b){
  const w = el(`<div class="widget"><h3>Guess, then reveal</h3></div>`);
  w.append(el(`<div>${cardRow(b.n1, b.h1)}${cardRow(b.n2, b.h2)}</div>`));
  const bar = el(`<div style="display:none">
    <div class="progressbar" style="height:14px;margin-top:10px"><i style="width:${b.e1}%"></i></div>
    <div class="note" style="display:flex;justify-content:space-between"><span>${b.e1}%</span><span>${100-b.e1}%</span></div>
    <p style="margin-bottom:0">${b.note}</p></div>`);
  const btn = el(`<button class="ghost" style="margin-top:8px">Reveal the equities</button>`);
  btn.onclick = () => { bar.style.display = "block"; btn.remove(); };
  w.append(btn, bar);
  return w;
}

function sprCalcWidget(){
  const w = el(`<div class="widget"><h3>SPR calculator</h3>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Smaller stack<br><input id="spr-stack" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Pot on the flop<br><input id="spr-pot" type="number" min="1" max="100000" value="10"></label>
    </div>
    <div class="pcout" id="spr-out"></div>
    <div class="note" id="spr-why"></div></div>`);
  const upd = () => {
    const st = Math.max(1, +w.querySelector("#spr-stack").value || 1);
    const pot = Math.max(1, +w.querySelector("#spr-pot").value || 1);
    const spr = st / pot;
    w.querySelector("#spr-out").textContent = `SPR: ${spr < 10 ? spr.toFixed(1) : Math.round(spr)}`;
    w.querySelector("#spr-why").textContent =
      spr <= 2 ? "Shallow: with any real hand, the remaining money usually belongs in the middle."
      : spr <= 6 ? "Medium: one raise commits most stacks. Strong made hands and big draws do the betting."
      : "Deep: many bets remain, so nut potential and position carry the most weight.";
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

function potOddsWidget(){
  const w = el(`<div class="widget"><h3>Price of a call</h3>
    <p class="note" style="margin-top:0">Set the pot and the bet. Try 100 and 100, then 100 and 50, then 100 and 33.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Pot before the bet<br><input id="po-pot" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Their bet<br><input id="po-bet" type="number" min="1" max="100000" value="100"></label>
    </div>
    <div class="pcout" id="po-out"></div>
    <div class="note" id="po-why"></div></div>`);
  const upd = () => {
    const pot = Math.max(1, +w.querySelector("#po-pot").value || 1);
    const bet = Math.max(1, +w.querySelector("#po-bet").value || 1);
    const need = 100 * bet / (pot + 2 * bet), be = 100 * bet / (pot + bet);
    w.querySelector("#po-out").textContent = `You need ${need.toFixed(1)}% to call`;
    w.querySelector("#po-why").textContent = `Call ${bet} into a final pot of ${pot + 2 * bet}: ${bet} ÷ ${pot + 2 * bet} = ${need.toFixed(1)}%. From the bettor's side, a bluff this size must work ${be.toFixed(1)}% of the time (${bet} ÷ ${pot + bet}).`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

function outsWidget(){
  const w = el(`<div class="widget"><h3>Outs to percentages</h3>
    <label class="note">Outs: <b id="ow-n">9</b><br><input id="ow-in" type="range" min="1" max="25" value="9" style="width:100%;max-width:360px"></label>
    <div class="pcout" id="ow-out"></div>
    <div class="note" id="ow-why"></div></div>`);
  /* HOLD'EM COUNTS: two cards in your hand and three on the flop leave 47
     unseen, and 46 after the turn. The fork kept Omaha's 45 and 44 (four
     hole cards), which put every figure here a little high. */
  const C2 = n => n * (n - 1) / 2;
  const upd = () => {
    const n = +w.querySelector("#ow-in").value;
    const turn = 100 * n / 47, river = 100 * (1 - C2(47 - n) / C2(47)), onTurn = 100 * n / 46;
    w.querySelector("#ow-n").textContent = n;
    w.querySelector("#ow-out").textContent = `Next card ${turn.toFixed(1)}% · by the river ${river.toFixed(1)}%`;
    w.querySelector("#ow-why").textContent = `${n} of 47 unseen cards on the flop. On the turn, ${n} of 46 = ${onTurn.toFixed(1)}%. The times-four shortcut says ${4 * n}% by the river` + (Math.abs(4 * n - river) >= 4 ? `, which is ${(4 * n - river).toFixed(1)} points too high.` : `, close enough here.`);
  };
  w.querySelector("#ow-in").oninput = upd;
  upd();
  return w;
}

function sprBetsWidget(){
  const w = el(`<div class="widget"><h3>Pot-sized bets to get the stacks in</h3>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Smaller stack<br><input id="sb-stack" type="number" min="1" max="100000" value="400"></label>
      <label class="note">Pot on the flop<br><input id="sb-pot" type="number" min="1" max="100000" value="100"></label>
    </div>
    <div class="pcout" id="sb-out"></div>
    <div class="note" id="sb-why"></div></div>`);
  const upd = () => {
    const st = Math.max(1, +w.querySelector("#sb-stack").value || 1);
    const pot0 = Math.max(1, +w.querySelector("#sb-pot").value || 1);
    let pot = pot0, left = st, k = 0; const steps = [];
    while (left > 0 && k < 6) {
      const bet = Math.min(pot, left);
      steps.push(`bet ${bet}` + (bet < pot ? " (all in)" : ""));
      left -= bet; pot += 2 * bet; k++;
    }
    w.querySelector("#sb-out").textContent = `SPR ${(st / pot0).toFixed(1)}: ${k} pot-sized bet${k === 1 ? "" : "s"} to get all in`;
    w.querySelector("#sb-why").textContent = steps.join(", called; ") + (left > 0 ? "; still not all in after six bets." : ".");
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

/* Module 5 widget. Dispatch line for renderLesson:
     else if (b.t === "semibluff") app.append(semiBluffWidget(b));
   Arithmetic pinned by scripts/course_verify_m5.py (semi_bluff_need). */
function semiBluffWidget(){
  const w = el(`<div class="widget"><h3>Semi-bluff calculator</h3>
    <p class="note" style="margin-top:0">Set the pot, your bet and your outs. Try 4 outs all in, then 13 outs with stacks behind.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Pot before your bet<br><input id="sbl-pot" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Your bet<br><input id="sbl-bet" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Outs: <b id="sbl-n">4</b><br><input id="sbl-outs" type="range" min="0" max="25" value="4" style="width:160px"></label>
      <label class="note"><input id="sbl-allin" type="checkbox" checked> All in: a call sees both cards</label>
    </div>
    <div class="pcout" id="sbl-out"></div>
    <div class="note" id="sbl-why"></div></div>`);
  const C2 = n => n * (n - 1) / 2;
  const upd = () => {
    const pot = Math.max(1, +w.querySelector("#sbl-pot").value || 1);
    const bet = Math.max(1, +w.querySelector("#sbl-bet").value || 1);
    const n = +w.querySelector("#sbl-outs").value;
    const allin = w.querySelector("#sbl-allin").checked;
    /* hold'em: 47 unseen on the flop (the fork had Omaha's 45) */
    const eq = allin ? 1 - C2(47 - n) / C2(47) : n / 47;
    const evCall = eq * (pot + 2 * bet) - bet;
    const need = evCall >= 0 ? 0 : 100 * (-evCall) / (pot - evCall);
    const bluff = 100 * bet / (pot + bet);
    w.querySelector("#sbl-n").textContent = n;
    w.querySelector("#sbl-out").textContent = need > 0
      ? `Needs a fold ${need.toFixed(0)}% of the time`
      : "Needs no folds: the bet makes money even when it is always called";
    w.querySelector("#sbl-why").textContent =
      `${n} outs, ${allin ? "two cards to come" : "one card to come"}: ${(100 * eq).toFixed(1)}% when called. ` +
      `If they fold you win ${pot}. If they call: ${(100 * eq).toFixed(1)}% of ${pot + 2 * bet} minus the ${bet} you bet is ${evCall >= 0 ? "+" : ""}${evCall.toFixed(0)} on average. ` +
      `A bluff with no outs at this size needs ${bluff.toFixed(0)}%.`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

/* The turn card explorer. One flop, two face-up hands, and every possible
   turn card laid out by suit (45 in hold'em: 52 less the flop and four hole
   cards; the fork said 41 and 40, Omaha's counts). Tap a card to see each
   hand's exact share of the rivers that follow it.
   The per-card table lives in the lesson block (b.sets[i].table) and is
   regenerated and pinned by scripts/course_verify_m6.py (turn_table(),
   verify_widget_tables()); no evaluator runs in the browser.
   Dispatch line for renderLesson:  else if (b.t === "turnex") app.append(turnexWidget(b)); */
function turnexWidget(b){
  const w = el(`<div class="widget"><h3>Turn card explorer</h3>
    <p class="note" style="margin-top:0" id="tx-lead">Both hands face up. Tap any possible turn card to see each hand's exact share of the rivers that follow it.</p>
    <div id="tx-tabs" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>
    <div id="tx-hands"></div>
    <div id="tx-grid"></div>
    <div class="pcout" id="tx-out"></div>
    <div class="note" id="tx-why"></div></div>`);
  const VERB = { blank:"is a blank", pair:"pairs the board", flush:"completes the flush", straight:"completes the straight" };
  const PLURAL = { blank:"blanks", pair:"pair the board", flush:"complete the flush", straight:"complete the straight" };
  const ORDER = "AKQJT98765432";
  let rivers = 44;
  const pct = n => { const p = 100 * n / rivers; return (Math.abs(p - Math.round(p)) > 1e-9 ? p.toFixed(1) : Math.round(p)) + "%"; };
  function show(m){
    w.querySelector("#tx-hands").innerHTML = cardRow("Flop", b.flop) + cardRow(m.n1, m.h1) + cardRow(m.n2, m.h2);
    const seen = new Set(split(b.flop + m.h1 + m.h2));
    const turns = 52 - seen.size;
    rivers = turns - 1;
    w.querySelector("#tx-lead").textContent = `Both hands face up. Tap any of the ${turns} possible turn cards to see each hand's exact share of the ${rivers} rivers that follow it.`;
    const counts = {};
    for (const c in m.table) counts[m.table[c][0]] = (counts[m.table[c][0]] || 0) + 1;
    const grid = w.querySelector("#tx-grid");
    grid.innerHTML = "";
    for (const s of "shdc") {
      const row = el(`<div style="display:flex;flex-wrap:wrap;gap:4px 0;margin:6px 0"></div>`);
      for (const r of ORDER) {
        const c = r + s;
        if (seen.has(c)) continue;
        const e = el(cardEl(c, "pickable"));
        e.onclick = () => {
          grid.querySelectorAll(".picked").forEach(x => x.classList.remove("picked"));
          e.classList.add("picked");
          const [kind, w1, t, w2] = m.table[c];
          w.querySelector("#tx-out").textContent = `${m.n1} ${pct(w1 + t / 2)} · ${m.n2} ${pct(w2 + t / 2)}`;
          w.querySelector("#tx-why").textContent =
            `The ${cardName(c).toLowerCase()} ${VERB[kind]}. Of the ${rivers} rivers, ${m.n1.toLowerCase()} wins ${w1} and ${m.n2.toLowerCase()} wins ${w2}` +
            (t ? `, ${t} split the pot` : "") + `. ${counts[kind]} of the ${turns} turn cards ${counts[kind] === 1 ? "does" : "do"} this.`;
        };
        row.append(e);
      }
      grid.append(row);
    }
    const legend = ["blank", "pair", "flush", "straight"].filter(k => counts[k]).map(k => `${counts[k]} ${PLURAL[k]}`).join(", ");
    w.querySelector("#tx-out").textContent = "Tap a turn card";
    w.querySelector("#tx-why").textContent = `Of the ${turns} turn cards: ${legend}.`;
  }
  const tabs = w.querySelector("#tx-tabs");
  b.sets.forEach((m, i) => {
    const btn = el(`<button class="ghost" style="padding:7px 10px;font-size:13px">${m.n1} v ${m.n2.toLowerCase()}</button>`);
    btn.onclick = () => {
      tabs.querySelectorAll("button").forEach(x => x.classList.remove("sel"));
      btn.classList.add("sel");
      show(m);
    };
    tabs.append(btn);
    if (i === 0) btn.click();
  });
  return w;
}

/* Module 7 widget: the river bluff-catch calculator. Pot and bet give
   the share of the final pot a call puts in (bet / (pot + 2*bet)), which
   on the river is how often the bet must be a bluff for the call to break
   even; value and bluff combination counts give the actual share and the
   chips a call wins or loses per betting combination.
   Dispatch line for renderLesson:
     else if (b.t === "bluffcatch") app.append(bluffcatchWidget());
   Arithmetic pinned by scripts/course_verify_m7.py (pot_odds(), bluff_share()). */
function bluffcatchWidget(){
  const w = el(`<div class="widget"><h3>Bluff-catch calculator</h3>
    <p class="note" style="margin-top:0">Set the pot and the bet, then count the combinations that would bet. Try pot 100, bet 100, value 48 and bluffs 20; then value 39 with the same bluffs.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Pot before the bet<br><input id="bc-pot" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Their bet<br><input id="bc-bet" type="number" min="1" max="100000" value="100"></label>
      <label class="note">Value combinations<br><input id="bc-val" type="number" min="0" max="10000" value="48"></label>
      <label class="note">Bluff combinations<br><input id="bc-blf" type="number" min="0" max="10000" value="20"></label>
    </div>
    <div class="pcout" id="bc-out"></div>
    <div class="note" id="bc-why"></div></div>`);
  const upd = () => {
    const pot = Math.max(1, +w.querySelector("#bc-pot").value || 1);
    const bet = Math.max(1, +w.querySelector("#bc-bet").value || 1);
    const val = Math.max(0, +w.querySelector("#bc-val").value || 0);
    const blf = Math.max(0, +w.querySelector("#bc-blf").value || 0);
    const need = 100 * bet / (pot + 2 * bet);
    const out = w.querySelector("#bc-out"), why = w.querySelector("#bc-why");
    const total = val + blf;
    if (total === 0) {
      out.textContent = `The bet must be a bluff at least ${need.toFixed(1)}% of the time`;
      why.textContent = `Call ${bet} into a final pot of ${pot + 2 * bet}: ${bet} ÷ ${pot + 2 * bet} = ${need.toFixed(1)}%. Add the combinations that would bet to see whether this bet clears it.`;
      return;
    }
    const share = 100 * blf / total;
    const ev = (blf * (pot + bet) - val * bet) / total;
    const verdict = share > need + 1e-9 ? "Call" : share < need - 1e-9 ? "Fold" : "Break even";
    out.textContent = `${verdict}: ${share.toFixed(1)}% of these bets are bluffs, and the call needs ${need.toFixed(1)}%`;
    why.textContent = `Price: ${bet} ÷ (${pot} + 2 × ${bet}) = ${need.toFixed(1)}%. Bluff share: ${blf} of ${total} betting combinations = ${share.toFixed(1)}%. Per call: win ${pot + bet} against ${blf} bluffs, lose ${bet} against ${val} value hands, so ${ev >= 0 ? "+" : ""}${ev.toFixed(1)} chips on average.`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

/* Module 8 widget: how a one-opponent probability compounds with the
   number of players, next to the multiway pot-odds price. Dispatch line
   for renderLesson:  else if (b.t === "multiway") app.append(multiwayWidget());
   Arithmetic pinned by scripts/course_verify_m8.py (compound(), multiway_price()). */
function multiwayWidget(){
  const w = el(`<div class="widget"><h3>Players in the pot</h3>
    <p class="note" style="margin-top:0">Set how often one opponent has you beaten, then add players. Try 20% against 1, 2 and 3 opponents, and watch the misses multiply.</p>
    <label class="note">One opponent has you beaten: <b id="mw-p">20</b>%<br><input id="mw-pin" type="range" min="1" max="60" value="20" style="width:100%;max-width:360px"></label>
    <label class="note" style="display:block;margin-top:8px">Opponents in the pot: <b id="mw-n">3</b><br><input id="mw-nin" type="range" min="1" max="5" value="3" style="width:100%;max-width:360px"></label>
    <div class="pcout" id="mw-out"></div>
    <div class="note" id="mw-why"></div></div>`);
  const upd = () => {
    const p = +w.querySelector("#mw-pin").value, n = +w.querySelector("#mw-nin").value;
    const atLeast = k => 100 * (1 - Math.pow(1 - p / 100, k));
    const price = 100 / (n + 2);
    w.querySelector("#mw-p").textContent = p;
    w.querySelector("#mw-n").textContent = n;
    w.querySelector("#mw-out").textContent = `At least one of ${n} has you beaten: ${atLeast(n).toFixed(0)}%`;
    const ladder = [1, 2, 3, 4, 5].map(k => `${k}: ${atLeast(k).toFixed(0)}%`).join(" · ");
    w.querySelector("#mw-why").textContent = `By opponents, ${ladder}. Each player misses ${100 - p}% of the time, and the misses multiply: ${100 - p}% to the power ${n} is ${(100 - atLeast(n)).toFixed(0)}%. A pot-sized bet that the other ${n - 1} opponent${n === 2 ? "" : "s"} ha${n === 2 ? "s" : "ve"} already called costs you ${price.toFixed(0)}% of the final pot${n === 1 ? " (nobody else in: the heads-up 33%)" : ""}.`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}


/* Module 10 widget: a flash-card deck. Each card asks for a number, the
   learner commits to a guess, then reveals the answer and a one-line note.
   Block shape: { t:"flash", items:[ { q, a, note, hands:[[label,"AsAh7d2c"], ...] }, ... ] }
   (hands is optional and renders as cards, never as text).
   Dispatch line for renderLesson:  else if (b.t === "flash") app.append(flashWidget(b));
   Every answer on the cards is pinned by scripts/course_verify_m10.py. */
function flashWidget(b){
  const w = el(`<div class="widget"><h3>Guess the number, then reveal</h3>
    <div class="note" id="fc-count" style="margin-bottom:8px"></div>
    <div class="qq" id="fc-q"></div>
    <div id="fc-hands"></div>
    <div id="fc-ans" style="display:none">
      <div class="pcout" id="fc-a"></div>
      <div class="note" id="fc-note"></div>
    </div>
    <div class="navbtns" style="margin-top:10px">
      <button class="ghost" id="fc-reveal">Reveal</button>
      <button class="ghost" id="fc-next" style="display:none">Next card</button>
    </div>
    <div class="note" id="fc-done" style="display:none;margin-top:8px"></div></div>`);
  const items = b.items || [];
  let i = 0, missed = 0;
  const q = w.querySelector("#fc-q"), hands = w.querySelector("#fc-hands"), ans = w.querySelector("#fc-ans");
  const reveal = w.querySelector("#fc-reveal"), next = w.querySelector("#fc-next"), done = w.querySelector("#fc-done");
  const show = () => {
    const it = items[i];
    w.querySelector("#fc-count").textContent = `Card ${i + 1} of ${items.length}`;
    q.innerHTML = it.q;   /* lesson copy: may carry <b> or [[cards]] */
    hands.innerHTML = it.hands ? cardRows(it.hands, "qhands") : "";
    w.querySelector("#fc-a").innerHTML = it.a;
    w.querySelector("#fc-note").innerHTML = it.note || "";
    ans.style.display = "none";
    reveal.style.display = "";
    next.style.display = "none";
    next.textContent = i + 1 < items.length ? "Next card" : "Start again";
  };
  reveal.onclick = () => { ans.style.display = "block"; reveal.style.display = "none"; next.style.display = ""; };
  next.onclick = () => {
    if (i + 1 < items.length) { i++; show(); return; }
    done.style.display = "block";
    done.textContent = `That is all ${items.length} cards. Run them again until every reveal is a shrug.`;
    i = 0; show();
  };
  if (items.length) show();
  return w;
}

/* Module 12 widget: a bankroll and risk-of-ruin calculator.
   Block shape: { t:"bankroll" }
   Dispatch line for renderLesson:  else if (b.t === "bankroll") app.append(bankrollWidget(b));
   Every figure it prints is the formula pinned in scripts/course_verify_m12.py:
     risk of ruin = exp(-2 x win rate x bankroll / SD^2)
     bankroll for a target risk = SD^2 x ln(1 / target) / (2 x win rate)
   with the win rate and the standard deviation in big blinds per 100 hands
   and the bankroll in big blinds; buy-ins are rounded up. The defaults
   are 5 bb/100, SD 90 (the hold'em lessons' six-max figure; the fork had
   the Omaha course's 140) and 50 buy-ins of 100bb. */
function bankrollWidget(b){
  const w = el(`<div class="widget"><h3>Bankroll and risk of ruin</h3>
    <p class="note" style="margin-top:0">Your own numbers go here: the win rate and standard deviation your tracking software reports, both in big blinds per 100 hands. The lessons work with a standard deviation of 90 for six-max no-limit.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
      <label class="note">Win rate (bb/100)<br><input id="br-wr" type="number" step="0.5" min="-50" max="100" value="5"></label>
      <label class="note">Standard deviation (bb/100)<br><input id="br-sd" type="number" step="5" min="10" max="500" value="90"></label>
      <label class="note">Buy-in (bb)<br><input id="br-bi" type="number" step="10" min="10" max="1000" value="100"></label>
      <label class="note">Bankroll (buy-ins)<br><input id="br-n" type="number" step="5" min="1" max="10000" value="50"></label>
    </div>
    <div class="pcout" id="br-out"></div>
    <div class="note" id="br-why"></div></div>`);
  const fmtPct = (p) => p < 0.05 ? "under 0.1%" : `${p.toFixed(1)}%`;
  const fmtBb = (v) => Math.round(v).toLocaleString("en-GB");
  const upd = () => {
    const wr = +w.querySelector("#br-wr").value || 0;
    const sd = Math.max(10, +w.querySelector("#br-sd").value || 10);
    const bi = Math.max(10, +w.querySelector("#br-bi").value || 10);
    const n = Math.max(1, +w.querySelector("#br-n").value || 1);
    const roll = n * bi;
    if (wr <= 0) {
      w.querySelector("#br-out").textContent = "Risk of ruin: 100%";
      w.querySelector("#br-why").textContent = "With a win rate of zero or less the formula gives certain ruin in the long run: no bankroll is large enough. The bankroll question only has an answer for a winning player.";
      return;
    }
    const risk = 100 * Math.exp(-2 * wr * roll / (sd * sd));
    const need = (t) => sd * sd * Math.log(1 / t) / (2 * wr);
    const n5 = need(0.05), n1 = need(0.01);
    w.querySelector("#br-out").textContent = `Risk of ruin: ${fmtPct(risk)}`;
    w.querySelector("#br-why").textContent =
      `Bankroll ${fmtBb(roll)}bb. Exponent 2 x ${wr} x ${fmtBb(roll)} / ${sd}^2. ` +
      `For a 5% risk you need ${fmtBb(n5)}bb, ${Math.ceil(n5 / bi)} buy-ins; for 1%, ${fmtBb(n1)}bb, ${Math.ceil(n1 / bi)} buy-ins. ` +
      `The formula assumes the win rate holds through every downswing and that you never move down.`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}




/* Module 17 widget: your rake bill. Every figure is arithmetic on the
   inputs, and the worked example the lesson prints (5% capped at 1bb,
   60 raked hands per 100, average rake 0.8bb, six players, 8bb/100) is
   pinned in scripts/course_verify_m17.py.
   Dispatch line for renderLesson:  else if (b.t === "rake") app.append(rakeWidget()); */
function rakeWidget(){
  const w = el(`<div class="widget"><h3>What the rake costs you</h3>
    <p class="note" style="margin-top:0">Set your game. The bill is what an average player at the table pays; a winning player pays more, because rake comes out of pots and they win more of them.</p>
    <label class="note">Rake <b id="rk-pct">5</b>% of the pot<br><input id="rk-pctin" type="range" min="2" max="7" step="0.5" value="5" style="width:100%;max-width:360px"></label>
    <label class="note" style="display:block;margin-top:8px">Capped at <b id="rk-cap">1</b> big blinds<br><input id="rk-capin" type="range" min="0.5" max="3" step="0.25" value="1" style="width:100%;max-width:360px"></label>
    <label class="note" style="display:block;margin-top:8px">Raked hands per 100: <b id="rk-n">60</b><br><input id="rk-nin" type="range" min="20" max="90" value="60" style="width:100%;max-width:360px"></label>
    <label class="note" style="display:block;margin-top:8px">Average raked pot: <b id="rk-pot">16</b> big blinds<br><input id="rk-potin" type="range" min="6" max="80" value="16" style="width:100%;max-width:360px"></label>
    <label class="note" style="display:block;margin-top:8px">Players at the table: <b id="rk-p">6</b><br><input id="rk-pin" type="range" min="2" max="9" value="6" style="width:100%;max-width:360px"></label>
    <div class="pcout" id="rk-out"></div>
    <div class="note" id="rk-why"></div></div>`);
  const upd = () => {
    const pct = +w.querySelector("#rk-pctin").value,
          cap = +w.querySelector("#rk-capin").value,
          n = +w.querySelector("#rk-nin").value,
          pot = +w.querySelector("#rk-potin").value,
          pl = +w.querySelector("#rk-pin").value;
    w.querySelector("#rk-pct").textContent = pct;
    w.querySelector("#rk-cap").textContent = cap;
    w.querySelector("#rk-n").textContent = n;
    w.querySelector("#rk-pot").textContent = pot;
    w.querySelector("#rk-p").textContent = pl;
    const perPot = Math.min(pct / 100 * pot, cap);
    const table = n * perPot, mine = table / pl;
    const capAt = cap / (pct / 100);
    const capped = pct / 100 * pot >= cap;
    w.querySelector("#rk-out").textContent =
      `You pay about ${mine.toFixed(1)} big blinds per 100 hands`;
    w.querySelector("#rk-why").textContent =
      `Each raked pot pays ${perPot.toFixed(2)}bb (${capped ? "the cap, because " + pct + "% of " + pot + " is " + (pct / 100 * pot).toFixed(2) + ", above the cap" : pct + "% of " + pot}). ` +
      `The cap starts to bite at a pot of ${capAt.toFixed(1)}bb. ` +
      `Across ${n} raked hands the table pays ${table.toFixed(1)}bb per 100, split ${pl} ways. ` +
      `So you must beat the other players by more than ${mine.toFixed(1)}bb per 100 just to break even.`;
  };
  w.querySelectorAll("input").forEach(i => i.oninput = upd);
  upd();
  return w;
}

/* Module 15 widget: the defence floor. Drag a bet size and read off how
   often a bluff has to work and how much of your range cannot fold.
   Every figure is alpha = b/(1+b) and MDF = 1/(1+b), recomputed and
   pinned in scripts/course_verify_m15.py; the same alpha column is the
   break-even bluff table in Module 3.
   Dispatch line for renderLesson:  else if (b.t === "mdf") app.append(mdfWidget()); */
function mdfWidget(){
  const w = el(`<div class="widget"><h3>Bet size, bluff price, defence floor</h3>
    <p class="note" style="margin-top:0">Drag the bet size. The floor is a check on your instincts, not a rule for one hand: it assumes your calling hands have no equity, which on the flop they always do.</p>
    <label class="note">Bet size: <b id="md-lab">67</b>% of the pot<br><input id="md-in" type="range" min="10" max="150" value="67" style="width:100%;max-width:360px"></label>
    <div class="pcout" id="md-out"></div>
    <div class="note" id="md-why"></div></div>`);
  const upd = () => {
    const pct = +w.querySelector("#md-in").value, b = pct / 100;
    const alpha = 100 * b / (1 + b), mdf = 100 / (1 + b);
    w.querySelector("#md-lab").textContent = pct;
    w.querySelector("#md-out").textContent =
      `A bluff must work ${alpha.toFixed(0)}% of the time. You must continue with ${mdf.toFixed(0)}% of your range.`;
    w.querySelector("#md-why").textContent =
      `They risk ${b.toFixed(2)} to win 1, so the bluff breaks even at ${b.toFixed(2)} divided by ${(1 + b).toFixed(2)}, which is ${alpha.toFixed(1)}%. ` +
      `The rest, ${mdf.toFixed(1)}%, is the share of your range that cannot fold if you want to stop them betting any two cards. ` +
      `Folding much more than ${(100 - mdf).toFixed(0)}% of your range to this size is the leak the number is there to catch.`;
  };
  w.querySelector("#md-in").oninput = upd;
  upd();
  return w;
}

function blockersWidget(){
  const w = el(`<div class="widget"><h3>Count villain's nut flush draws</h3>
    ${cardRow("Board", "Kh7h2s")}
    <div class="note" style="margin-bottom:8px">The nut flush draw is the ace of hearts plus another heart. What do you hold?</div>
    <div id="bw-btns" style="display:flex;gap:8px;flex-wrap:wrap"></div>
    <div class="pcout" id="bw-out"></div>
    <div class="note" id="bw-why"></div></div>`);
  const cases = [
    ["No heart", 10, "Eleven hearts are unseen. The ace pairs with each of the other ten: 10 combinations."],
    ["The ace of hearts", 0, "Every nut flush draw needs the ace of hearts, and it is in your hand. Zero combinations: you know something nobody else at the table knows."],
    ["The queen of hearts", 9, "The ace is still out there, but one of its ten partners is in your hand: 9 combinations."],
  ];
  const btns = w.querySelector("#bw-btns");
  cases.forEach(([label, n, why], i) => {
    const btn = el(`<button class="ghost">${label}</button>`);
    btn.onclick = () => {
      btns.querySelectorAll("button").forEach(x => x.classList.remove("sel"));
      btn.classList.add("sel");
      w.querySelector("#bw-out").textContent = `${n} combination${n === 1 ? "" : "s"}`;
      w.querySelector("#bw-why").textContent = why;
    };
    btns.append(btn);
    if (i === 0) btn.click();
  });
  return w;
}



/* ---- keeping the answer in view -------------------------------------
   Scrolling was the weakest part of answering a quiz. Measured on a 390x844
   phone: tapping an option near the bottom of the screen left the verdict
   172px BELOW the fold and the Next button below that, with no scroll at
   all, so the tap looked like it had done nothing. On the last question the
   verdict landed 202px ABOVE the fold instead. Same action, three different
   places to look for the result.

   These two helpers move the page by the smallest amount that puts the
   thing you are waiting for on screen, and do nothing at all when it is
   already there. */
function headRoom(){
  const h = document.querySelector(".sitehead");
  return (h ? h.getBoundingClientRect().height : 0) + 10;
}
function softScrollBy(dy){
  if (Math.abs(dy) < 2) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: dy, behavior: reduce ? "auto" : "smooth" });
}
function keepInView(topEl, bottomEl){
  if (!topEl) return;
  const vh = window.innerHeight, pad = 14, top = headRoom();
  const a = topEl.getBoundingClientRect();
  const bot = (bottomEl || topEl).getBoundingClientRect().bottom;
  if (a.top < top) {
    /* it is above the fold, or tucked under the sticky header */
    softScrollBy(a.top - top);
  } else if (bot > vh - pad) {
    /* below the fold: come down just far enough, but never so far that the
       verdict itself slides up under the header */
    softScrollBy(Math.min(bot - (vh - pad), a.top - top));
  }
}
/* the top of a block, parked just under the header, so that every question
   in a quiz begins in the same place instead of wherever centring put it */
function scrollToTopOf(el){
  if (!el) return;
  softScrollBy(el.getBoundingClientRect().top - headRoom());
}

/* The order a question's options are shown in: a uniform shuffle, fresh on
   every draw, for EVERY question, numbers included.

   History. The data put the right answer second in 246 of 417 questions and
   the renderer drew them in data order. The first fix sorted all-number
   options smallest first and kept "Too close to call" style options last;
   an audit on 2026-09-26 measured the result: with numbers sorted, the
   right answer sat second or third 79% of the time and "always pick the
   second smallest" scored 46%. A uniform shuffle is the only order that
   carries no information. Marking always goes by the option's own index.
   backend/tests/test_course_answer_positions.py measures this. */
function optionOrder(opts){
  return shuffle(opts.map((_, i) => i));
}

/* "Right." or "Not quite." in front of the feedback, unless the lesson's
   own feedback already opens with its verdict ("Right: ...", "No, ..."). */
function verdictHtml(ok, said){
  const t = textOnly(said);
  const verdict = ok
    ? (/^\W*(right|correct|yes|exactly)\b/i.test(t) ? "" : "<b>Right.</b> ")
    : (/^\W*(no|not|wrong|incorrect)\b/i.test(t) ? "" : "<b>Not quite.</b> ");
  return verdict + said;
}

function quizWidget(lessonId, L, b){
  const w = el(`<div class="quiz"><h3>Check your understanding</h3></div>`);
  const n = b.qs.length;
  /* what finishing means, said before the first question rather than
     discovered after the last one */
  w.append(el(`<p class="qintro">${n} question${n === 1 ? "" : "s"}. Get ${b.pass === n ? (n === 1 ? "it" : "all " + n) : b.pass} right to complete the lesson.</p>`));
  /* ONE QUESTION AT A TIME. All five used to render at once, which made the
     quiz the tallest block in the course (1,920px on m0l2) and let a reader
     skim the whole set before answering any of it. */
  const qprog = el(`<div class="qprog" aria-hidden="true">${
    b.qs.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>`);
  w.append(qprog);
  const qEls = [];
  let answered = 0, right = 0;
  const showQ = (i) => {
    if (!qEls[i]) return;
    qEls[i].hidden = false;
    qEls[i].classList.remove("rv-in");
    void qEls[i].offsetWidth;            /* restart the entrance */
    qEls[i].classList.add("rv-in");
    qprog.querySelectorAll("i").forEach((node, j) => node.classList.toggle("on", j <= i));
    /* was block:"center", which parked a short question halfway down the
       screen and a tall one with its text above the fold */
    scrollToTopOf(qEls[i]);
  };
  b.qs.forEach((q, qi) => {
    const qEl = el(`<div class="qitem"${qi ? " hidden" : ""}><div class="qq"><span class="qn">${qi+1}.</span> ${q.q}</div></div>`);
    qEls.push(qEl);
    /* a board with no hand, or a hand with no board, is still shown: the
       old test was `if (q.hole)`, so a board-only question showed no cards
       and a hand-only one drew an empty "Board" row */
    const rows = [["Your hand", q.hole], ["Board", q.board]].filter(r => r[1]);
    if (rows.length) qEl.append(el(cardRows(rows, "qhands qdeal")));
    if (q.hands) qEl.append(el(cardRows(q.hands, "qhands")));
    const fb = el(`<div class="fb" role="status"></div>`);
    const opts = el(`<div class="qopts"></div>`);
    optionOrder(q.opts).forEach((oi) => {
      const o = q.opts[oi];
      const lab = q.labels && q.labels[oi] ? `<span class="optlab">${q.labels[oi]}</span>` : "";
      const btn = isHand(o)
        ? el(`<button class="opt opt-cards" data-oi="${oi}" aria-label="${textOnly(split(String(o).replace(/\s+/g, "")).map(cardName).join(", "))}${q.labels && q.labels[oi] ? ", " + textOnly(q.labels[oi]) : ""}">${handCards(o)}${lab}</button>`)
        : el(`<button class="opt" data-oi="${oi}">${cellHtml(o)}${lab}</button>`);
      btn.onclick = () => {
        if (btn.disabled) return;
        opts.querySelectorAll(".opt").forEach(x => x.disabled = true);
        const ok = oi === q.a;
        btn.classList.add(ok ? "right" : "wrong");
        if (!ok) { const r = opts.querySelector(`.opt[data-oi="${q.a}"]`); if (r) r.classList.add("right"); }
        fb.className = "fb " + (ok ? "good" : "bad");
        /* innerHTML: the feedback is lesson copy like everything else, and
           as textContent a <b> in it showed up as the letters <b> */
        fb.innerHTML = verdictHtml(ok, (q.fb && q.fb[oi]) || "");
        answered++; if (ok) right++;
        if (qi + 1 < b.qs.length) {
          const nx = el(`<button class="qnext">Next question &rarr;</button>`);
          nx.onclick = () => { nx.remove(); showQ(qi + 1); };
          fb.after(nx);
          nx.focus({ preventScroll: true });
          /* the verdict and the way onward, together, in one move */
          keepInView(fb, nx);
        } else if (answered === b.qs.length) {
          finish();
          /* the last answer: the verdict first, the score under it. Reading
             why you were wrong matters more than the number. */
          keepInView(fb, scoreEl);
        }
      };
      opts.append(btn);
    });
    qEl.append(opts);
    qEl.append(fb);
    w.append(qEl);
  });
  const scoreEl = el(`<div class="score" style="display:none" role="status"></div>`);
  w.append(scoreEl);
  function finish(){
    const passed = right >= b.pass;
    const was = store.done(lessonId);
    scoreEl.style.display = "block";
    scoreEl.classList.add(passed ? "passed" : "failed");
    scoreEl.innerHTML = `<span class="big">${right} of ${b.qs.length}</span>` + (passed
      ? (was ? "Lesson complete, again." : "Lesson complete.")
      : `${b.pass} ${b.pass === 1 ? "is" : "are"} needed to complete the lesson. The feedback above says where each answer went wrong; the quiz reshuffles when you try again.`);
    const nav = el(`<div class="navbtns qafter"></div>`);
    if (passed) {
      store.mark(lessonId, right, b.qs.length);
      const done = courseProgress();
      scoreEl.append(el(`<span class="scoresub">${done.done} of ${done.total} lessons done.</span>`));
      if (L.next) nav.append(el(`<a class="cta" href="${lessonUrl(L.next)}">Next: ${LESSONS[L.next].title} &rarr;</a>`));
      else nav.append(el(`<a class="cta" href="/course">Back to the course</a>`));
    } else {
      /* Try again REDRAWS THE QUIZ IN PLACE. It used to reload the page,
         which re-ran the meter, dropped the reader back to part 1 of a
         paginated lesson and scrolled them to the top. */
      const again = el(`<button class="cta" type="button">Try the quiz again</button>`);
      again.onclick = () => {
        const fresh = quizWidget(lessonId, L, b);
        w.replaceWith(fresh);
        scrollToTopOf(fresh);
      };
      nav.append(again);
      if (L.next) nav.append(el(`<a class="btnlink" href="${lessonUrl(L.next)}">Move on anyway &rarr;</a>`));
    }
    scoreEl.after(nav);
  }
  return w;
}

/* == blocks-v2 start == */
/* ============================================================================
   Block types added in the 2026-08-30 pass.

   The audit that prompted them: 55% of lessons were built only from
   paragraphs, bullet lists, card rows and a closing quiz, and 69% gave the
   learner nothing to do until that quiz. Every block below is driven from
   lesson data and is meant to be reached for often, not once.
   ========================================================================= */

/* --- decide: a decision drill in the middle of the lesson -----------------
   { t:"decide", title, h, hole, board, pot, stack, seat,
     opts:[{l, ok, fb}], after }                                            */
function decideWidget(b){
  const w = el(`<div class="widget decide"><h3>${b.title || "Your turn"}</h3></div>`);
  /* THE CARDS FIRST, then the words about them. The situation text used to
     sit above the hand and board it was describing, so a reader met "your
     top pair is ahead" before seeing either. Hand then board, labelled as in
     every other block (this one said "You hold" and put the board first). */
  const stage = el(`<div class="dstage"></div>`);
  if (b.hole) stage.append(el(cardRow("Your hand", b.hole)));
  if (b.board) stage.append(el(cardRow("Board", b.board)));
  if (b.hole || b.board) w.append(stage);
  if (b.h) w.append(el(`<p>${glossLinks(modLinks(b.h))}</p>`));
  if (b.pot || b.stack || b.seat){
    const chips = [];
    if (b.seat) chips.push(`<span class="dchip seatchip">${b.seat}</span>`);
    if (b.pot) chips.push(`<span class="dchip"><i>Pot</i>${b.pot}</span>`);
    if (b.stack) chips.push(`<span class="dchip"><i>Behind</i>${b.stack}</span>`);
    if (b.pot && b.stack){
      const spr = (parseFloat(b.stack) / parseFloat(b.pot));
      if (isFinite(spr)) chips.push(`<span class="dchip"><i>SPR</i>${spr < 10 ? spr.toFixed(1) : Math.round(spr)}</span>`);
    }
    w.append(el(`<div class="dmeta">${chips.join("")}</div>`));
  }
  const acts = el(`<div class="dacts"></div>`);
  const fb = el(`<div class="fb" role="status"></div>`);
  const after = b.after ? el(`<div class="dafter">${b.after}</div>`) : null;
  /* Shuffled on every draw, and nothing in the DOM says which option is
     right until one is chosen: the right answers used to carry class
     "is-ok" from the start (visible in the page source), and the options
     were drawn in data order, where the middle one was right 53% of the
     time. The right buttons are remembered here, in the closure. */
  const rightBtns = [];
  optionOrder(b.opts).forEach(oi => {
    const o = b.opts[oi];
    const btn = el(`<button class="dact">${o.l}</button>`);
    if (o.ok) rightBtns.push(btn);
    btn.addEventListener("click", () => {
      [...acts.children].forEach(c => { c.disabled = true; });
      btn.classList.add(o.ok ? "chosen-right" : "chosen-wrong");
      rightBtns.forEach(c => c.classList.add("reveal-right"));
      fb.className = "fb " + (o.ok ? "good" : "bad");
      /* the colour alone said right or wrong, which a screen reader and a
         colour-blind reader do not get */
      fb.innerHTML = verdictHtml(!!o.ok, o.fb || "");
      if (after) after.classList.add("show");
    });
    acts.append(btn);
  });
  w.append(acts); w.append(fb);
  if (after) w.append(after);
  return w;
}

/* --- tally: type the number, then see it worked through -------------------
   { t:"tally", title, h, hole, board, answer, tol, unit, prefix, worked }   */
function tallyWidget(b){
  const w = el(`<div class="widget tally"><h3>${b.title || "Count it"}</h3></div>`);
  /* cards first, then the question about them (see decideWidget) */
  if (b.hole || b.board) w.append(el(cardRows([["Your hand", b.hole], ["Board", b.board]], "dstage")));
  if (b.h) w.append(el(`<p>${glossLinks(modLinks(b.h))}</p>`));
  const tol = b.tol == null ? 0 : b.tol;
  const row = el(`<div class="tallyrow">
    <label>${b.prefix || "Your answer"}</label>
    <input type="number" step="any" inputmode="decimal">
    ${b.unit ? `<span class="tunit">${b.unit}</span>` : ""}
    <button class="cta">Check</button></div>`);
  const inp = row.querySelector("input");
  inp.setAttribute("aria-label", textOnly(b.prefix || "Your answer") + (b.unit ? ` (${textOnly(b.unit)})` : ""));
  const fb = el(`<div class="fb" role="status"></div>`);
  const go = () => {
    const v = parseFloat(inp.value);
    if (isNaN(v)) return;
    const ok = Math.abs(v - b.answer) <= tol + 1e-9;
    fb.className = "fb " + (ok ? "good" : "bad");
    fb.innerHTML = (ok ? "<b>Right.</b> " : `<b>Not quite.</b> It is <b>${b.answer}${b.unit || ""}</b>. `) + (b.worked || "");
    inp.classList.toggle("wrong", !ok);
  };
  row.querySelector("button").addEventListener("click", go);
  inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  w.append(row); w.append(fb);
  return w;
}

/* --- whichnuts: tap the hand that is actually best ------------------------
   { t:"whichnuts", title, h, board, hands:[{c, l}], a, fb:[], foot }        */
function whichNutsWidget(b){
  const w = el(`<div class="widget whichnuts"><h3>${b.title || "Which one is the nuts?"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));
  w.append(el(cardRow("Board", b.board)));
  const grid = el(`<div class="wngrid"></div>`);
  const fb = el(`<div class="fb"></div>`);
  b.hands.forEach((h, i) => {
    const t = el(`<button class="wntile"><div class="wnc">${handCards(h.c, "sm")}</div>
      <div class="wnl">${h.l || ""}</div></button>`);
    t.addEventListener("click", () => {
      [...grid.children].forEach(c => { c.disabled = true; });
      grid.children[b.a].classList.add("right");
      if (i !== b.a) t.classList.add("wrong");
      fb.className = "fb " + (i === b.a ? "good" : "bad");
      fb.innerHTML = (b.fb && b.fb[i]) || "";
    });
    grid.append(t);
  });
  w.append(grid); w.append(fb);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));
  return w;
}

/* --- runout: deal the streets and watch the equity move -------------------
   { t:"runout", title, h, a:{l,c}, b:{l,c}, flop, turn, river,
     eq:[[a,b] flop, [a,b] turn, [a,b] river], notes:[3], foot }             */
function runoutWidget(bl){
  const w = el(`<div class="widget runout"><h3>${bl.title || "Run it out"}</h3></div>`);
  if (bl.h) w.append(el(`<p>${bl.h}</p>`));
  const A = bl.a, B = bl.b;
  const seats = el(`<div class="roseats">
    <div class="roseat"><div class="rol">${A.l}</div>${handCards(A.c, "sm")}</div>
    <div class="rovs">v</div>
    <div class="roseat"><div class="rol">${B.l}</div>${handCards(B.c, "sm")}</div></div>`);
  w.append(seats);
  const boardWrap = el(`<div class="roboard"></div>`);
  w.append(boardWrap);
  const bar = el(`<div class="robar"><i class="roa"></i><i class="rob"></i>
    <span class="rova"></span><span class="rovb"></span></div>`);
  w.append(bar);
  const note = el(`<p class="ronote"></p>`);
  w.append(note);
  const btn = el(`<button class="cta robtn"></button>`);
  w.append(btn);
  if (bl.foot) w.append(el(`<p class="wfoot">${bl.foot}</p>`));

  const steps = [
    { cards: bl.flop, label: "the flop" },
    { cards: bl.turn, label: "the turn" },
    { cards: bl.river, label: "the river" },
  ].filter(s => s.cards);
  let at = 0;
  const draw = () => {
    let shown = "";
    for (let i = 0; i <= at; i++) shown += steps[i].cards;
    boardWrap.innerHTML = handCards(shown, "");
    const dealt = boardWrap.querySelectorAll(".pc");
    for (let i = shown.length / 2 - steps[at].cards.length / 2; i < dealt.length; i++)
      dealt[i].classList.add("justdealt");
    const e = bl.eq[at] || [50, 50];
    bar.querySelector(".roa").style.width = e[0] + "%";
    bar.querySelector(".rob").style.width = e[1] + "%";
    bar.querySelector(".rova").textContent = e[0] + "%";
    bar.querySelector(".rovb").textContent = e[1] + "%";
    bar.classList.toggle("settled", at === steps.length - 1);
    note.innerHTML = (bl.notes && bl.notes[at]) || "";
    if (at < steps.length - 1){ btn.textContent = "Deal " + steps[at + 1].label; btn.disabled = false; }
    else { btn.textContent = "Hand over"; btn.disabled = true; }
  };
  btn.addEventListener("click", () => { if (at < steps.length - 1){ at++; draw(); } });
  draw();
  return w;
}

/* --- spectrum: every hand class on one axis, three games at once ----------
   { t:"spectrum", title, h, min, max, unit, axis, foot,
     sets:[{l, tone, pts:[{l, v, cards}]}] }                                 */
function spectrumWidget(b){
  const w = el(`<div class="widget spectrum"><h3>${b.title || "The whole range on one axis"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));
  const min = b.min, max = b.max, span = max - min;
  const read = el(`<div class="specread"><span class="sempty">Tap any marker to read it.</span></div>`);
  const body = el(`<div class="specbody"></div>`);
  b.sets.forEach((s, si) => {
    const lane = el(`<div class="speclane"><div class="specl">${s.l}</div>
      <div class="spectrack"></div></div>`);
    const track = lane.querySelector(".spectrack");
    s.pts.forEach(p => {
      const x = Math.max(0, Math.min(100, 100 * (p.v - min) / span));
      const dot = el(`<button class="specdot t${si % 3}" style="left:${x}%" aria-label="${gesc(textOnly(p.l))}, ${p.v}${b.unit || ""}"></button>`);
      dot.addEventListener("click", () => {
        body.querySelectorAll(".specdot").forEach(d => d.classList.remove("on"));
        dot.classList.add("on");
        read.innerHTML = `<div class="srl">${p.l} <span class="srg">${s.l}</span></div>
          ${p.cards ? `<div class="src">${handCards(p.cards, "sm")}</div>` : ""}
          <div class="srv">${p.v}${b.unit || ""}</div>`;
      });
      track.append(dot);
    });
    body.append(lane);
  });
  w.append(body);
  const ticks = el(`<div class="specaxis"></div>`);
  for (let i = 0; i <= 4; i++)
    ticks.append(el(`<span style="left:${i * 25}%">${Math.round(min + span * i / 4)}${b.unit || ""}</span>`));
  w.append(ticks);
  if (b.axis) w.append(el(`<div class="specaxl">${b.axis}</div>`));
  w.append(read);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));
  return w;
}

/* --- rangemap: the chart Omaha never had ----------------------------------
   Hold'em has a 13x13 grid. Omaha has 270,725 hands and no grid, so the
   chart has to be built on hand SHAPES instead. One row per shape, an
   action per seat, and the measured percentile behind it.
   { t:"rangemap", title, h, cols:[], key:[{k,l}], foot,
     rows:[{l, cards, pct, eq, acts:[], why}] }                              */
function rangeMapWidget(b){
  const w = el(`<div class="widget rangemap"><h3>${b.title || "What to do with it"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));
  const head = el(`<div class="rmhead"><div class="rmn"></div></div>`);
  b.cols.forEach(c => head.append(el(`<div class="rmc">${c}</div>`)));
  const table = el(`<div class="rmtable"></div>`);
  table.append(head);
  const detail = el(`<div class="rmdetail"><span class="sempty">Tap any row for the numbers behind it.</span></div>`);
  b.rows.forEach(r => {
    const row = el(`<button class="rmrow"><div class="rmn">
      <div class="rmcards">${handCards(r.cards, "xs")}</div>
      <div class="rmlab">${r.l}</div></div></button>`);
    r.acts.forEach(a => row.append(el(`<div class="rmc"><span class="rmact a-${a}">${(b.key.find(k => k.k === a) || {}).s || a}</span></div>`)));
    row.addEventListener("click", () => {
      table.querySelectorAll(".rmrow").forEach(x => x.classList.remove("on"));
      row.classList.add("on");
      detail.innerHTML = `<div class="rmdl">${r.l}</div>
        <div class="rmdc">${handCards(r.cards, "sm")}</div>
        <div class="rmdstat">${r.pct != null ? `<span><i>Top</i>${r.pct}%</span>` : ""}
        ${r.eq != null ? `<span><i>Equity</i>${r.eq}%</span>` : ""}</div>
        <p>${r.why || ""}</p>`;
    });
    table.append(row);
  });
  w.append(table);
  const key = el(`<div class="rmkey"></div>`);
  b.key.forEach(k => key.append(el(`<span><i class="rmact a-${k.k}">${k.s}</i>${k.l}</span>`)));
  w.append(key);
  w.append(detail);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));
  return w;
}

/* --- sizer: move the bet, watch every number that depends on it -----------
   { t:"sizer", title, h, pot, stack, foot }                                 */
function sizerWidget(b){
  const pot0 = b.pot || 20, stack0 = b.stack || 100;
  const w = el(`<div class="widget sizer"><h3>${b.title || "Move the bet"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));
  const cap = Math.min(pot0, stack0);
  const ctl = el(`<div class="szctl">
    <input type="range" min="0" max="100" value="66" step="1">
    <div class="szpre"></div></div>`);
  const rng = ctl.querySelector("input");
  const pre = ctl.querySelector(".szpre");
  [["1/3", 33], ["1/2", 50], ["2/3", 66], ["Pot", 100]].forEach(([l, v]) => {
    const p = el(`<button class="szp">${l}</button>`);
    p.addEventListener("click", () => { rng.value = v; draw(); });
    pre.append(p);
  });
  w.append(ctl);
  const out = el(`<div class="szout"></div>`);
  w.append(out);
  const bar = el(`<div class="szbar"><i class="szp0"></i><i class="szb"></i></div>`);
  w.append(bar);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));

  function draw(){
    const frac = rng.value / 100;
    const bet = Math.min(cap * frac, stack0);
    const odds = bet > 0 ? 100 * bet / (pot0 + 2 * bet) : 0;
    const need = bet > 0 ? 100 * bet / (pot0 + bet) : 0;
    const mdf = 100 - need;
    const spr = (stack0 - bet) / (pot0 + 2 * bet);
    const cells = [
      ["Bet", bet.toFixed(1), "of a " + pot0 + " pot"],
      ["Pot after a call", (pot0 + 2 * bet).toFixed(1), ""],
      ["Price he is laid", odds.toFixed(1) + "%", "equity he needs to call"],
      ["Bluff break-even", need.toFixed(1) + "%", "how often he must fold"],
      ["His minimum defence", mdf.toFixed(1) + "%", "how often he must not fold"],
      ["SPR on the next street", spr > 0 ? spr.toFixed(1) : "0", ""],
    ];
    out.innerHTML = cells.map(c =>
      `<div class="szcell"><div class="szk">${c[0]}</div><div class="szv">${c[1]}</div>
       <div class="szs">${c[2]}</div></div>`).join("");
    const tot = pot0 + 2 * bet;
    bar.querySelector(".szp0").style.width = (100 * pot0 / tot) + "%";
    bar.querySelector(".szb").style.width = (100 * 2 * bet / tot) + "%";
  }
  rng.addEventListener("input", draw);
  draw();
  return w;
}

/* --- timeline: the whole hand as one track, before the first bet ----------
   { t:"timeline", title, h, nodes:[{s, act, pot, stack, note}], foot }      */
function timelineWidget(b){
  const w = el(`<div class="widget timeline"><h3>${b.title || "The plan, end to end"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));
  const maxPot = Math.max(...b.nodes.map(n => n.pot || 0)) || 1;
  const track = el(`<div class="tltrack"></div>`);
  const detail = el(`<div class="tldetail"><span class="sempty">Tap a street.</span></div>`);
  b.nodes.forEach((n, i) => {
    const node = el(`<button class="tlnode">
      <div class="tlpot" style="height:${Math.max(8, 100 * (n.pot || 0) / maxPot)}%"></div>
      <div class="tls">${n.s}</div>
      <div class="tlv">${n.pot}</div></button>`);
    node.addEventListener("click", () => {
      track.querySelectorAll(".tlnode").forEach(x => x.classList.remove("on"));
      node.classList.add("on");
      const spr = n.stack != null && n.pot ? (n.stack / n.pot) : null;
      detail.innerHTML = `<div class="tldl">${n.s} &middot; ${n.act || ""}</div>
        <div class="tldstat"><span><i>Pot</i>${n.pot}</span>
        ${n.stack != null ? `<span><i>Behind</i>${n.stack}</span>` : ""}
        ${spr != null ? `<span><i>SPR</i>${spr < 10 ? spr.toFixed(1) : Math.round(spr)}</span>` : ""}</div>
        <p>${n.note || ""}</p>`;
    });
    track.append(node);
    if (i < b.nodes.length - 1) track.append(el(`<div class="tlarrow">&rarr;</div>`));
  });
  w.append(track);
  w.append(detail);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));
  return w;
}

/* == blocks-v2 end == */

buildModIndex();







/* == curveplot start == */
/* --- curveplot: the equity distribution of a whole game, drawn ------------
   Each line is the equity of a random hand in one series against a random
   hand in the same series, sorted from worst to best, so the curve IS that
   series' range. Drag anywhere to read the same percentile off every line
   at once, which is the only way to see whether a curve flattens or shifts
   against the others.

   { t:"curveplot", title, h, foot,
     series:[{ l, pts:[[percentile, equity], ...] }],
     marks:[{ pct, l }] }                                                   */
function ordinal(n){
  const t = n % 100;
  if (t >= 11 && t <= 13) return n + "th";
  return n + (["th","st","nd","rd"][n % 10] || "th");
}
function curvePlotWidget(b){
  const w = el(`<div class="widget curveplot"><h3>${b.title || "The shape of the game"}</h3></div>`);
  if (b.h) w.append(el(`<p>${b.h}</p>`));

  const W = 640, H = 300, PL = 44, PR = 14, PT = 12, PB = 30;
  const all = b.series.flatMap(s => s.pts.map(p => p[1]));
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const x = p => PL + (W - PL - PR) * p / 100;
  const y = v => PT + (H - PT - PB) * (1 - (v - lo) / (hi - lo));

  /* A drag-to-read chart that only answers a pointer is a chart half the
     readers cannot use. It takes focus, and the arrow keys move the scan
     line, so the same numbers are reachable from the keyboard. */
  const seriesLabel = b.series.map(s => s.l).join(", ");
  const svg = [`<svg viewBox="0 0 ${W} ${H}" class="cpsvg" tabindex="0"
    role="slider" aria-label="Equity distribution for ${seriesLabel}.
    Left and right arrows move through the percentiles."
    aria-valuemin="0" aria-valuemax="100">`];
  /* grid */
  for (let v = lo; v <= hi; v += 5) {
    svg.push(`<line class="cpgrid" x1="${PL}" x2="${W - PR}" y1="${y(v)}" y2="${y(v)}"/>`);
    svg.push(`<text class="cpax" x="${PL - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`);
  }
  for (let p = 0; p <= 100; p += 25) {
    svg.push(`<text class="cpax" x="${x(p)}" y="${H - 8}" text-anchor="middle">${p}%</text>`);
  }
  /* the 50% equity line, which is where a hand stops being a favourite */
  if (lo < 50 && hi > 50)
    svg.push(`<line class="cphalf" x1="${PL}" x2="${W - PR}" y1="${y(50)}" y2="${y(50)}"/>`);
  b.series.forEach((s, i) => {
    const d = s.pts.map((p, k) => `${k ? "L" : "M"}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(" ");
    svg.push(`<path class="cpline c${i}" d="${d}"/>`);
  });
  svg.push(`<line class="cpscan" x1="0" x2="0" y1="${PT}" y2="${H - PB}"/>`);
  b.series.forEach((_s, i) => svg.push(`<circle class="cpdot c${i}" r="4" cx="-9" cy="-9"/>`));
  svg.push(`</svg>`);
  const box = el(`<div class="cpwrap">${svg.join("")}</div>`);
  w.append(box);

  const key = el(`<div class="cpkey"></div>`);
  b.series.forEach((s, i) => key.append(el(`<span class="c${i}"><i></i>${s.l}</span>`)));
  w.append(key);

  const read = el(`<div class="cpread" aria-live="polite"></div>`);
  w.append(read);
  if (b.foot) w.append(el(`<p class="wfoot">${b.foot}</p>`));

  const el_svg = box.querySelector("svg");
  const scan = box.querySelector(".cpscan");
  const dots = [...box.querySelectorAll(".cpdot")];

  function at(pct){
    pct = Math.max(0, Math.min(100, pct));
    scan.setAttribute("x1", x(pct)); scan.setAttribute("x2", x(pct));
    const vals = b.series.map((s, i) => {
      /* nearest sampled point; the series are dense so this is exact enough */
      let best = s.pts[0];
      for (const p of s.pts) if (Math.abs(p[0] - pct) < Math.abs(best[0] - pct)) best = p;
      dots[i].setAttribute("cx", x(best[0])); dots[i].setAttribute("cy", y(best[1]));
      return best[1];
    });
    el_svg.setAttribute("aria-valuenow", Math.round(pct));
    el_svg.setAttribute("aria-valuetext",
      ordinal(Math.round(pct)) + " percentile: "
      + b.series.map((s, i) => s.l + " " + vals[i].toFixed(1) + "%").join(", "));
    read.innerHTML =
      `<div class="cprl">A hand at the <b>${ordinal(Math.round(pct))}</b> percentile of its game</div>`
      + `<div class="cprv">` + b.series.map((s, i) =>
        `<span class="c${i}"><i>${s.l}</i>${vals[i].toFixed(1)}%</span>`).join("") + `</div>`
      + (vals.length > 1
        ? `<div class="cprg">Spread across the three: <b>${(Math.max(...vals) - Math.min(...vals)).toFixed(1)}</b> points</div>`
        : "");
  }
  const move = ev => {
    const r = el_svg.getBoundingClientRect();
    const px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * W;
    cur = Math.max(0, Math.min(100, (px - PL) / (W - PL - PR) * 100));
    at(cur);
  };
  let cur = b.start == null ? 90 : b.start;
  el_svg.addEventListener("keydown", (ev) => {
    const step = ev.shiftKey ? 10 : 1;
    let next = cur;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") next = cur - step;
    else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") next = cur + step;
    else if (ev.key === "Home") next = 0;
    else if (ev.key === "End") next = 100;
    else return;
    ev.preventDefault();
    cur = Math.max(0, Math.min(100, next));
    at(cur);
  });
  el_svg.addEventListener("pointermove", move);
  el_svg.addEventListener("pointerdown", move);
  el_svg.addEventListener("touchmove", ev => { ev.preventDefault(); move(ev); }, { passive: false });
  at(b.start == null ? 90 : b.start);
  return w;
}

/* == curveplot end == */

/* ---------- one lesson at a time ----------
   The server sends this script without the lesson text (app.py,
   _lite_course_js): LESSONS keeps every lesson's title, module and next
   link, the page carries its own lesson inline, and any other lesson is
   fetched as the reader moves to it. In this file as written every lesson
   is present and loadLesson never runs. */
const _lessonWait = {};
function loadLesson(id){
  if (_lessonWait[id]) return;
  _lessonWait[id] = true;
  fetch("/course/_lesson/" + id + ".json?v=" + encodeURIComponent(window.__OS_LV || ""))
    .then(r => { if (!r.ok) throw new Error("lesson " + r.status); return r.json(); })
    .then(b => { LESSONS[id].blocks = b; delete _lessonWait[id]; route(); })
    .catch(() => {
      delete _lessonWait[id];
      /* a full load always carries its own lesson; try that once, and never
         loop if even that comes back without it */
      let tried = "";
      try { tried = sessionStorage.osLessonReload || ""; sessionStorage.osLessonReload = id; } catch (e) {}
      if (tried !== id) { location.reload(); return; }
      const app = document.getElementById("app");
      if (app) app.innerHTML = `<p class="lede">This lesson did not load. Check the
        connection and <a href="${location.pathname}">try again</a>.</p>`;
    });
}

function route(){
  // real paths (/course/<slug>) are the canonical routes; old #m0l1
  // hashes redirect so early links keep working
  const h = (location.hash || "").replace("#", "");
  if (LESSONS[h]) { location.replace(lessonUrl(h)); return; }
  const m = location.pathname.match(/^\/course\/([a-z0-9-]+)/);
  const id = m ? SLUGS[m[1]] : null;
  /* the lesson text is not here yet: fetch it, keep what is on screen */
  if (id && LESSONS[id] && !LESSONS[id].blocks) { loadLesson(id); return; }
  /* app.py injects the lesson's text as a static #seo block so search engines
     see real content without running this script; once we have rendered the
     interactive version, the duplicate goes. */
  const seo = document.getElementById("seo");
  if (seo) seo.remove();
  if (id) {
    renderLesson(id);
    try { sessionStorage.removeItem("osLessonReload"); } catch (e) {}
    if (window.osGate) osGate.check();
  }
  else renderHome();
  window.scrollTo(0, 0);
}
/* ---------- theme toggle ---------- */
(function(){
  /* Three states, not two. The old toggle only swapped light and dark, so
     once you had touched it there was no way back to "follow whatever my
     machine is set to" short of clearing site data. Auto is the default
     and is now reachable again: light -> dark -> auto. */
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const root = document.documentElement;
  const ORDER = ["light", "dark", "auto"];
  const ICON = { light: "&#9789;", dark: "&#9788;", auto: "&#9681;" };
  const LABEL = {
    light: "Light theme. Click for dark.",
    dark: "Dark theme. Click to follow your system.",
    auto: "Following your system. Click for light."
  };
  const saved = () => {
    try {
      const v = localStorage.getItem("osCourseTheme");
      return (v === "dark" || v === "light") ? v : "auto";
    } catch (e) { return "auto"; }
  };
  const paint = () => {
    const st = saved();
    btn.innerHTML = ICON[st];
    btn.setAttribute("title", LABEL[st]);
    btn.setAttribute("aria-label", LABEL[st]);
  };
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


/* ====================== instant navigation ==============================
   A lesson link used to cost a full document load of a 1,018KB page:
   203-427ms measured, to read a different key out of an object the browser
   already had. Same-document navigation instead, with a View Transition
   where the browser has one.
   ==================================================================== */
(function instantNav(){
  const isCourse = (href) => /^\/course(\/|$|\?|#)/.test(href || "");

  function go(href){
    const swap = () => {
      history.pushState({}, "", href);
      if (typeof glossClose === "function") glossClose();
      route();
    };
    const still = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still && document.startViewTransition) document.startViewTransition(swap);
    else swap();
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    if (a.origin && a.origin !== location.origin) return;
    const href = a.getAttribute("href");
    if (!isCourse(href)) return;          /* the trainer is a real page load */
    e.preventDefault();
    if (href === location.pathname) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    go(href);
  });

  window.addEventListener("popstate", () => {
    const still = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typeof glossClose === "function") glossClose();
    if (!still && document.startViewTransition) document.startViewTransition(route);
    else route();
  });
})();

window.addEventListener("hashchange", route);
route();
