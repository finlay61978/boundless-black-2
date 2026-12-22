// Battles between everyone in a room: a round robin after each gym, or whenever the host calls one.
// The server is only the referee. It keeps both players' choices secret until both are in, then sends them out together
// with a shared seed, so every page works out the same battle by itself and a reloaded page can catch up from the log.
"use strict";
const crypto = require("crypto");
const MAX_STEPS = 600, SLOW = 90e3, GONE = 45e3, MIN = 2;
/* every pairing once, in as few rounds as possible; with an odd number someone sits out each round */
function rounds(ids) { const a = ids.slice(); if (a.length % 2) a.push(null); const n = a.length, out = []; for (let r = 0; r < n - 1; r++) { const x = []; for (let i = 0; i < n / 2; i++) { const p = a[i], q = a[n - 1 - i]; if (p && q) x.push(r % 2 ? [q, p] : [p, q]); } out.push(x); a.splice(1, 0, a.pop()); } return out; }
/* only the fields a battle uses, each within what the game allows */
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, word = (v, n) => typeof v === "string" && v.length <= n && !/[|,\n\r]/.test(v);
function okTeam(t) { if (!Array.isArray(t) || !t.length || t.length > 6) return null; const out = []; for (const m of t) { if (!m || typeof m !== "object" || !int(m.sp, 1, 1085) || !int(m.level, 1, 100) || !int(m.happiness, 0, 255) || !word(m.name, 12) || !m.name || !word(m.species, 40) || !word(m.ability, 40) || !word(m.item, 40) || !word(m.nature, 10) || !["M", "F", "N"].includes(m.gender) || !Array.isArray(m.moves) || m.moves.length > 4 || !m.moves.every(x => typeof x === "string" && /^[a-z0-9]{1,40}$/.test(x)) || !m.real) return null; const real = {}; for (const s of ["hp", "atk", "def", "spa", "spd", "spe"]) { if (!int(m.real[s], 1, 999)) return null; real[s] = m.real[s]; } out.push({ sp: m.sp, shiny: !!m.shiny, name: m.name, species: m.species, level: m.level, ability: m.ability, item: m.item, moves: m.moves.slice(), nature: m.nature, gender: m.gender, happiness: m.happiness, real }); } return out; }
module.exports = ({ all, send, leader, rnd }) => {
  const seed = () => Array.from(crypto.randomBytes(16)).map(x => x.toString(16).padStart(2, "0")).join("");
  const here = R => [...R.people].filter(([, p]) => p.c && p.playing);
  const pub = C => ({ id: C.id, why: C.why, even: C.even, state: C.state, by: C.by, names: C.names, in: Object.keys(C.teams), out: C.out, teams: C.state === "ask" ? {} : C.teams, round: C.round, rounds: C.rounds, games: C.games.map(g => ({ a: g.a, b: g.b, round: g.round, seed: g.seed, log: g.log, got: Object.keys(g.now), win: g.win, how: g.how })) });
  const show = R => all(R, { t: "cup", k: "state", c: R.cup ? pub(R.cup) : null });
  const note = (R, x) => all(R, { t: "note", x });
  function call(R, by, why, even) {
    if (R.cup && R.cup.state !== "done") return "There's already a battle going on.";
    if (here(R).length < MIN) return "At least two of you need to be playing.";
    R.cup = { id: rnd(8), why: String(why || "").replace(/[^\p{L}\p{N} '.!?-]/gu, "").trim().slice(0, 40) || "Battle", even: !!even, by, state: "ask", teams: {}, names: {}, out: [], games: [], rounds: [], round: 0, at: Date.now() };
    show(R);
  }
  function begin(R) { const C = R.cup, ids = Object.keys(C.teams).filter(id => R.people.has(id)); if (ids.length < MIN) { R.cup = null; show(R); return note(R, "No battle this time. It needs at least two of you."); }
    C.state = "on"; C.rounds = rounds(ids); C.round = -1; next(R); }
  function next(R) { const C = R.cup; if (++C.round >= C.rounds.length) { C.state = "done"; const T = table(C), top = T.filter(x => x.w === T[0].w); note(R, C.why + " is over. " + (top.length > 1 ? top.map(x => x.name).join(" and ") + " share first place." : top[0].name + " won.")); return show(R); }
    for (const [a, b] of C.rounds[C.round]) C.games.push({ a, b, round: C.round, seed: seed(), log: [], now: {}, said: {}, win: null, how: "", since: Date.now() }); show(R);
    for (const g of C.games) if (g.win === null) for (const id of [g.a, g.b]) if (!R.people.has(id)) finish(R, g, id === g.a ? "b" : "a", "left"); }
  const table = C => Object.keys(C.teams).map(id => ({ id, name: C.names[id], w: C.games.filter(g => g.win && g[g.win] === id).length })).sort((x, y) => y.w - x.w);
  function finish(R, g, win, how) { if (g.win !== null || !R.cup) return; g.win = win; g.how = how; g.now = {}; const C = R.cup; note(R, win === "draw" ? C.names[g.a] + " and " + C.names[g.b] + " drew." : C.names[g[win]] + " beat " + C.names[g[win === "a" ? "b" : "a"]] + ({ left: ", who left.", gone: ", who lost connection.", quit: ", who gave up." }[how] || ".")); if (C.games.every(x => x.win !== null)) next(R); else show(R); }
  function step(R, i, g) { const c = [g.now.a, g.now.b]; g.log.push(c); g.now = {}; g.since = Date.now(); all(R, { t: "cup", k: "step", id: R.cup.id, g: i, n: g.log.length - 1, c }); if (g.log.length >= MAX_STEPS) finish(R, g, "draw", "long"); }
  function got(R, c, me, m) {
    const C = R.cup, no = x => send(c, { t: "cup", k: "no", x }), lead = leader(R) === c.id;
    if (m.k === "call") { if (!lead) return no("Only the host can call a battle."); const x = call(R, me.name, m.why, m.even); if (x) no(x); return; }
    /* badges only ever count up. The first count from everyone is where the run starts, so old badges don't set off a battle */
    if (m.k === "badge") { const n = m.n; if (!Number.isInteger(n) || n < 0 || n > 8) return; me.badges = n; const h = here(R); if (h.length < MIN || h.some(([, p]) => !Number.isInteger(p.badges))) return; const low = Math.min(...h.map(([, p]) => p.badges)); if (!Number.isInteger(R.badge)) { R.badge = low; return; } if (low > R.badge && (!C || C.state === "done")) { R.badge = low; call(R, "", "Badge " + low + " battle", R.even); } return; }
    if (!C || m.id !== C.id) return;
    if (m.k === "in" && C.state === "ask") { const team = okTeam(m.team); if (!team) return no("Your team couldn't be read."); C.teams[c.id] = team; C.names[c.id] = me.name; C.out = C.out.filter(x => x !== c.id); return ready(R); }
    if (m.k === "out" && C.state === "ask") { delete C.teams[c.id]; if (!C.out.includes(c.id)) C.out.push(c.id); return ready(R); }
    if (m.k === "begin" && C.state === "ask") { if (!lead) return no("Only the host can start it."); return Object.keys(C.teams).length < MIN ? no("Two of you need to be in first.") : begin(R); }
    if (m.k === "end") { if (!lead) return no("Only the host can stop it."); if (C.state === "done") return; R.cup = null; show(R); return note(R, me.name + " called off the battle."); }
    if (C.state !== "on") return;
    const g = C.games[m.g], side = g && (g.a === c.id ? "a" : g.b === c.id ? "b" : null), foe = side === "a" ? "b" : "a"; if (!side || g.win !== null) return;
    if (m.k === "pick") { if (m.n !== g.log.length || side in g.now || typeof m.c !== "string" || !/^[a-z0-9 ]{1,40}$/.test(m.c)) return; g.now[side] = m.c; if (foe in g.now) step(R, m.g, g); else { g.first = Date.now(); all(R, { t: "cup", k: "chose", id: C.id, g: m.g, n: m.n, s: side }); } return; }
    if (m.k === "undo") { if (m.n === g.log.length && side in g.now) { delete g.now[side]; send(c, { t: "cup", k: "undone", id: C.id, g: m.g, n: m.n }); } return; }
    if (m.k === "quit") return finish(R, g, foe, "quit");
    /* both pages work the result out for themselves; if one is missing, the other's word is taken after a while */
    if (m.k === "over") { if (!["a", "b", "draw"].includes(m.win) || m.n !== g.log.length) return; g.said[side] = m.win; g.overAt = g.overAt || Date.now(); if (foe in g.said) finish(R, g, g.said.a === g.said.b ? m.win : "draw", g.said.a === g.said.b ? "" : "split"); return; }
  }
  const ready = R => { const C = R.cup, h = here(R).map(([id]) => id); show(R); if (h.every(id => id in C.teams || C.out.includes(id))) begin(R); };
  /* nobody is left waiting: a slow player gets an automatic move, and one who has gone loses */
  function tick(R) { const C = R.cup, n = Date.now(); if (!C) return; if (C.state === "ask") { if (n - C.at > 120e3) begin(R); return; } if (C.state !== "on") return;
    C.games.forEach((g, i) => { if (g.win !== null || R.cup !== C) return; for (const s of ["a", "b"]) { const p = R.people.get(g[s]), f = s === "a" ? "b" : "a", q = R.people.get(g[f]); if (!p) return finish(R, g, f, "left"); if (!p.c && p.left && n - p.left > GONE && q && q.c) return finish(R, g, f, "gone"); }
      const said = Object.values(g.said); if (said.length && n - g.overAt > 15e3) return finish(R, g, said[0], ""); const w = Object.keys(g.now); if (w.length === 1 && n - Math.max(g.first, g.since) > SLOW) { g.now[w[0] === "a" ? "b" : "a"] = "auto"; step(R, i, g); } }); }
  return { got, tick, table, rounds, hello: (R, c) => { if (R.cup) send(c, { t: "cup", k: "state", c: pub(R.cup) }); }, left: (R, id) => { const C = R.cup; if (!C) return; if (C.state === "ask") { delete C.teams[id]; return R.people.size ? ready(R) : undefined; } if (C.state === "on") for (const g of C.games) if (g.win === null && (g.a === id || g.b === id)) { finish(R, g, g.a === id ? "b" : "a", "left"); if (R.cup !== C) return; } } };
};
