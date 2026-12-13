// Jocurile live. Telefoanele si ecranul intreaba starea la fiecare secunda (polling),
// iar trecerile dintre faze se fac "lenes", la primul apel dupa ce a expirat timpul.
import { q } from './db.js';

export const DEFAULTS = {
  quiz: { seconds: 20, speed_bonus: true, board_every: 3, autopilot: true },
  vote: { seconds: 15, autopilot: true },
  thisorthat: { seconds: 12, autopilot: true },
  charades: { seconds: 60, teams: ['Echipa mirelui', 'Echipa miresei'], turns_per_team: 3, autopilot: true },
};
const REVEAL_MS = { quiz: 6000, vote: 9000, thisorthat: 7000 };
const BOARD_MS = 7000;
const TURN_END_MS = 8000;

const settingsOf = (g) => ({ ...(DEFAULTS[g.type] || {}), ...(g.settings || {}) });
const correctOf = (x) => (Number.isInteger(x?.correct) ? x.correct : -1);
const questionsOf = (g) => (Array.isArray(g.questions) ? g.questions.filter((x) => String(x?.q || '').trim()) : []);

export async function liveGame() {
  const rows = await q(`select * from games where coalesce(state->>'phase', 'idle') <> 'idle' order by (state->>'live_since')::bigint desc nulls last limit 1`);
  return rows[0] || null;
}

async function saveState(g, state) {
  const rows = await q('update games set state = $1::jsonb, version = version + 1 where id = $2 and version = $3 returning *', [JSON.stringify(state), g.id, g.version]);
  return rows[0] || null; // null = altcineva a schimbat starea intre timp
}

async function players(gameId) {
  return q('select id, name, team, score, joined_at from game_players where game_id = $1 order by joined_at', [gameId]);
}

// ---------- treceri intre faze ----------
function questionState(g, st, index, now) {
  const s = settingsOf(g);
  const sec = Number(questionsOf(g)[index]?.seconds) || Number(s.seconds) || 20;
  return { ...st, phase: 'question', index, started_at: now, ends_at: now + sec * 1000 };
}

function afterReveal(g, st, now) {
  const s = settingsOf(g);
  const n = questionsOf(g).length;
  const i = st.index;
  if (i + 1 >= n) return { ...st, phase: 'end', ends_at: null };
  if (g.type === 'quiz' && Number(s.board_every) > 0 && (i + 1) % Number(s.board_every) === 0 && st.phase !== 'board') {
    return { ...st, phase: 'board', ends_at: s.autopilot ? now + BOARD_MS : null };
  }
  return questionState(g, st, i + 1, now);
}

function shuffle(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mima: urmatoarea tura, cu urmatorul actor din echipa care urmeaza.
function nextTurn(g, st, list, now) {
  const s = settingsOf(g);
  const teams = s.teams.length;
  const total = teams * Math.max(1, Number(s.turns_per_team) || 1);
  const c = st.charades || { turn_no: -1, scores: Array(teams).fill(0), order: Array(teams).fill(0), word_ptr: 0, words: shuffle(questionsOf(g).length) };
  for (let tries = 0; tries < teams; tries++) {
    const turnNo = c.turn_no + 1 + tries;
    if (turnNo >= total) return { ...st, phase: 'end', ends_at: null, charades: c };
    const team = turnNo % teams;
    const members = list.filter((p) => p.team === team);
    if (!members.length) continue;
    const actor = members[c.order[team] % members.length];
    const order = [...c.order];
    order[team] += 1;
    return {
      ...st,
      phase: 'turn',
      started_at: now,
      ends_at: now + (Number(s.seconds) || 60) * 1000,
      charades: { ...c, turn_no: turnNo, team, actor_id: actor.id, actor_name: actor.name, order, results: [] },
    };
  }
  return { ...st, phase: 'end', ends_at: null, charades: c };
}

// Calculeaza faza urmatoare. force = gazda a apasat "Mai departe".
function advance(g, list, now, force) {
  const st = g.state || {};
  const s = settingsOf(g);
  const due = st.ends_at && now >= st.ends_at;
  switch (st.phase) {
    case 'lobby':
      if (!force) return null;
      if (g.type === 'charades') return list.length ? nextTurn(g, st, list, now) : null;
      return questionsOf(g).length ? questionState(g, st, 0, now) : null;
    case 'question':
      if (!force && !due) return null;
      return { ...st, phase: 'reveal', ends_at: s.autopilot ? now + (REVEAL_MS[g.type] || 6000) : null };
    case 'reveal':
      if (!force && !(s.autopilot && due)) return null;
      return afterReveal(g, st, now);
    case 'board':
      if (!force && !(s.autopilot && due)) return null;
      return questionState(g, st, st.index + 1, now);
    case 'turn':
      if (!force && !due) return null;
      return { ...st, phase: 'turn_end', ends_at: s.autopilot ? now + TURN_END_MS : null };
    case 'turn_end':
      if (!force && !(s.autopilot && due)) return null;
      return nextTurn(g, st, list, now);
    default:
      return null;
  }
}

async function tick(g, list, force = false) {
  const next = advance(g, list, Date.now(), force);
  if (!next) return g;
  return (await saveState(g, next)) || (await q('select * from games where id = $1', [g.id]))[0];
}

// ---------- starea pentru ecran si telefoane ----------
export async function liveState(secret) {
  let g = await liveGame();
  if (!g) return { game: null, now: Date.now() };
  let list = await players(g.id);
  g = await tick(g, list);
  if (!g || (g.state?.phase || 'idle') === 'idle') return { game: null, now: Date.now() };
  const st = g.state || {};
  const s = settingsOf(g);
  const qs = questionsOf(g);
  const out = {
    now: Date.now(),
    game: { id: g.id, type: g.type, title: g.title, total: qs.length, settings: { seconds: s.seconds, teams: s.teams, autopilot: s.autopilot }, version: g.version },
    phase: st.phase,
    index: st.index ?? null,
    ends_at: st.ends_at || null,
    started_at: st.started_at || null,
    players: list.length,
  };
  const me = secret ? (await q('select id, name, team, score from game_players where game_id = $1 and secret = $2', [g.id, secret]))[0] : null;
  if (me) out.me = { id: me.id, name: me.name, team: me.team, score: me.score };

  if (st.phase === 'lobby') {
    out.names = list.map((p) => ({ name: p.name, team: p.team })).slice(-60);
  }

  if (['question', 'reveal'].includes(st.phase) && qs[st.index]) {
    const cur = qs[st.index];
    out.question = { q: cur.q, options: cur.options || [] };
    const ans = await q('select a.player_id, a.choice, a.points, p.name from game_answers a join game_players p on p.id = a.player_id where a.game_id = $1 and a.q_index = $2', [g.id, st.index]);
    out.answered = ans.length;
    if (me) {
      const mine = ans.find((a) => a.player_id === me.id);
      out.me.choice = mine ? mine.choice : null;
    }
    if (st.phase === 'reveal') {
      const counts = (cur.options || []).map((_, i) => ans.filter((a) => a.choice === i).length);
      out.reveal = { counts, correct: g.type === 'quiz' ? correctOf(cur) : null };
      if (g.type !== 'quiz') out.reveal.voters = (cur.options || []).map((_, i) => ans.filter((a) => a.choice === i).map((a) => a.name).slice(0, 12));
      if (me) {
        const mine = ans.find((a) => a.player_id === me.id);
        out.me.points = mine ? mine.points : 0;
        out.me.correct = g.type === 'quiz' && mine ? mine.choice === correctOf(cur) : null;
      }
    }
  }

  if (g.type === 'quiz' && ['board', 'end', 'reveal'].includes(st.phase)) {
    const ranked = [...list].sort((a, b) => b.score - a.score);
    out.board = ranked.slice(0, st.phase === 'end' ? 10 : 8).map((p) => ({ name: p.name, score: p.score }));
    if (me) out.me.rank = ranked.findIndex((p) => p.id === me.id) + 1;
  }
  if (g.type !== 'quiz' && g.type !== 'charades' && st.phase === 'end') {
    out.summary = qs.map((x, qi) => ({ q: x.q, options: x.options || [] , qi }));
    const all = await q('select q_index, choice from game_answers where game_id = $1', [g.id]);
    out.summary = out.summary.map((x) => {
      const counts = x.options.map((_, i) => all.filter((a) => a.q_index === x.qi && a.choice === i).length);
      const top = counts.indexOf(Math.max(...counts));
      return { q: x.q, winner: counts[top] ? x.options[top] : null, votes: counts[top] || 0 };
    });
  }

  if (g.type === 'charades') {
    const c = st.charades || {};
    out.charades = {
      teams: s.teams,
      scores: c.scores || s.teams.map(() => 0),
      team: c.team ?? null,
      actor: c.actor_name || null,
      turn_no: c.turn_no ?? -1,
      total_turns: s.teams.length * Math.max(1, Number(s.turns_per_team) || 1),
      results: (c.results || []).map((r) => ({ w: r.ok || st.phase !== 'turn' ? r.w : null, ok: r.ok })),
      team_sizes: s.teams.map((_, t) => list.filter((p) => p.team === t).length),
    };
    if (me && st.phase === 'turn' && c.actor_id === me.id) {
      const words = questionsOf(g);
      out.me.actor = true;
      out.me.word = words[c.words[c.word_ptr % c.words.length]]?.q || '';
    }
  }
  return out;
}

export async function joinLive(name, secret) {
  const g = await liveGame();
  if (!g) return { error: 'no_game' };
  if (secret) {
    const p = (await q('select id, secret from game_players where game_id = $1 and secret = $2', [g.id, secret]))[0];
    if (p) return { secret: p.secret };
  }
  const clean = String(name || '').trim().slice(0, 40);
  if (!clean) return { error: 'name' };
  let team = 0;
  if (g.type === 'charades') {
    const teams = settingsOf(g).teams.length;
    const sizes = await q('select team, count(*)::int n from game_players where game_id = $1 group by team', [g.id]);
    const count = (t) => sizes.find((x) => x.team === t)?.n || 0;
    team = Array.from({ length: teams }, (_, t) => t).sort((a, b) => count(a) - count(b))[0];
  }
  const rows = await q('insert into game_players (game_id, name, team) values ($1, $2, $3) returning secret', [g.id, clean, team]);
  return { secret: rows[0].secret };
}

export async function answerLive(secret, index, choice) {
  let g = await liveGame();
  if (!g) return { error: 'no_game' };
  const st = g.state || {};
  const now = Date.now();
  if (st.phase !== 'question' || st.index !== index || now > st.ends_at + 800) return { error: 'closed' };
  const me = (await q('select id from game_players where game_id = $1 and secret = $2', [g.id, secret]))[0];
  if (!me) return { error: 'not_joined' };
  const cur = questionsOf(g)[index];
  const c = Number(choice);
  if (!cur || !Number.isInteger(c) || c < 0 || c >= (cur.options || []).length) return { error: 'bad_choice' };
  let points = 0;
  if (g.type === 'quiz' && c === correctOf(cur)) {
    const s = settingsOf(g);
    const total = Math.max(1, st.ends_at - st.started_at);
    const frac = Math.min(1, Math.max(0, (now - st.started_at) / total));
    points = s.speed_bonus ? Math.round(1000 - 500 * frac) : 1000;
  }
  const ins = await q(
    'insert into game_answers (game_id, player_id, q_index, choice, points) values ($1, $2, $3, $4, $5) on conflict do nothing returning points',
    [g.id, me.id, index, c, points],
  );
  if (ins.length && points) await q('update game_players set score = score + $2 where id = $1', [me.id, points]);
  // Daca au raspuns toti, intrebarea se inchide mai devreme.
  const [{ n }] = await q('select count(*)::int n from game_answers where game_id = $1 and q_index = $2', [g.id, index]);
  const [{ p }] = await q('select count(*)::int p from game_players where game_id = $1', [g.id]);
  if (n >= p && st.ends_at > now + 1500) await saveState(g, { ...st, ends_at: now + 1200 });
  return { ok: true };
}

export async function charadeLive(secret, result) {
  const g = await liveGame();
  if (!g || g.type !== 'charades') return { error: 'no_game' };
  const st = g.state || {};
  const c = st.charades || {};
  if (st.phase !== 'turn' || Date.now() > st.ends_at) return { error: 'closed' };
  const me = (await q('select id from game_players where game_id = $1 and secret = $2', [g.id, secret]))[0];
  if (!me || me.id !== c.actor_id) return { error: 'not_actor' };
  const words = questionsOf(g);
  const w = words[c.words[c.word_ptr % c.words.length]]?.q || '';
  const ok = result === 'got';
  const scores = [...(c.scores || [])];
  if (ok) scores[c.team] = (scores[c.team] || 0) + 1;
  const saved = await saveState(g, { ...st, charades: { ...c, scores, word_ptr: c.word_ptr + 1, results: [...(c.results || []), { w, ok }] } });
  return saved ? { ok: true } : { error: 'busy' };
}

// ---------- comenzile gazdei ----------
export async function controlGame(id, cmd) {
  let g = (await q('select * from games where id = $1', [id]))[0];
  if (!g) return { error: 'not_found' };
  if (cmd === 'live') {
    // Un singur joc live: celelalte se opresc, iar jocul porneste de la zero.
    await q(`update games set state = '{}'::jsonb, version = version + 1 where id <> $1 and coalesce(state->>'phase', 'idle') <> 'idle'`, [id]);
    await q('delete from game_answers where game_id = $1', [id]);
    await q('delete from game_players where game_id = $1', [id]);
    g = (await q('select * from games where id = $1', [id]))[0];
    await saveState(g, { phase: 'lobby', live_since: Date.now() });
    return { ok: true };
  }
  if (cmd === 'stop') {
    await q(`update games set state = '{}'::jsonb, version = version + 1 where id = $1`, [id]);
    return { ok: true };
  }
  if (cmd === 'next') {
    const list = await players(id);
    const updated = await tick(g, list, true);
    return { ok: !!updated };
  }
  return { error: 'bad_cmd' };
}
