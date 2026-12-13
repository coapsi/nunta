import React, { useEffect, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { rpc, uid } from '../lib/api.js';
import { eventOf } from '../lib/calc.js';
import { GAME_TYPES, seedQuestions } from '../lib/gameSeeds.js';
import { Badge, Button, Card, Cell, Editable, Field, Input, PageHeader, Select, Toggle, cx } from '../components/ui.jsx';
import { OPTION_STYLES } from './live/common.jsx';

const PHASE_LABEL = {
  lobby: 'Așteaptă jucătorii',
  question: 'Întrebare în desfășurare',
  reveal: 'Se arată răspunsul',
  board: 'Clasament',
  turn: 'Tură de mimă',
  turn_end: 'Pauză între ture',
  end: 'Terminat',
};
const DEFAULT_SETTINGS = {
  quiz: { seconds: 20, speed_bonus: true, board_every: 3, autopilot: true },
  vote: { seconds: 15, autopilot: true },
  thisorthat: { seconds: 12, autopilot: true },
  charades: { seconds: 60, teams: ['Echipa mirelui', 'Echipa miresei'], turns_per_team: 3, autopilot: true },
};

// Panoul de control: urmareste jocul live si il da mai departe.
function LivePanel({ game }) {
  const { notify, canEdit } = useStore();
  const [st, setSt] = useState(null);
  useEffect(() => {
    let alive = true;
    const tick = () => rpc('live.state', {}).then((r) => alive && setSt(r)).catch(() => {});
    tick();
    const id = setInterval(tick, 1500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);
  const isLive = st?.game?.id === game.id;
  const cmd = async (c) => {
    try {
      await rpc('game.control', { id: game.id, cmd: c });
      setSt(await rpc('live.state', {}));
    } catch (e) {
      notify(e.message, 'error');
    }
  };
  const goLive = () => {
    if (st?.game && st.game.id !== game.id && !window.confirm(`Acum rulează „${st.game.title}”. Îl oprești și pornești jocul ăsta?`)) return;
    if (isLive && !window.confirm('Repornești jocul de la zero? Jucătorii și punctele se șterg.')) return;
    cmd('live');
  };

  return (
    <Card className={cx('p-4', isLive && 'ring-2 ring-fuchsia-400')}>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold text-stone-800">Control live</div>
        {isLive ? <Badge tone="clay">LIVE · {PHASE_LABEL[st.phase] || st.phase}</Badge> : <Badge>oprit</Badge>}
      </div>
      {isLive && (
        <div className="mb-3 grid grid-cols-3 gap-2 text-center text-xs text-stone-500">
          <div className="rounded-lg bg-stone-50 py-2">
            <div className="text-xl font-semibold text-stone-900">{st.players}</div>jucători
          </div>
          <div className="rounded-lg bg-stone-50 py-2">
            <div className="text-xl font-semibold text-stone-900">
              {game.type === 'charades' ? `${(st.charades?.turn_no ?? -1) + 1}/${st.charades?.total_turns}` : st.index != null ? `${st.index + 1}/${st.game.total}` : '-'}
            </div>
            {game.type === 'charades' ? 'tura' : 'întrebarea'}
          </div>
          <div className="rounded-lg bg-stone-50 py-2">
            <div className="text-xl font-semibold text-stone-900">{st.phase === 'question' ? st.answered : '-'}</div>au răspuns
          </div>
        </div>
      )}
      {canEdit ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="clay" onClick={goLive}>
            {isLive ? 'Repornește' : 'Pornește live'}
          </Button>
          {isLive && st.phase !== 'end' && (
            <Button onClick={() => cmd('next')}>{st.phase === 'lobby' ? 'Începe jocul' : 'Mai departe'}</Button>
          )}
          {isLive && (
            <Button variant="secondary" onClick={() => cmd('stop')}>
              Oprește
            </Button>
          )}
        </div>
      ) : (
        <p className="text-xs text-stone-500">Doar mirii pot porni jocurile.</p>
      )}
      <div className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-xs text-stone-500">
        <div>
          Ecranul pentru TV:{' '}
          <a className="font-medium text-olive-700 underline" href="/ecran" target="_blank" rel="noreferrer">
            {window.location.host}/ecran
          </a>
        </div>
        <div>
          Invitații intră pe:{' '}
          <a className="font-medium text-olive-700 underline" href="/joc" target="_blank" rel="noreferrer">
            {window.location.host}/joc
          </a>{' '}
          (codul QR e pe ecran)
        </div>
        <div>Cu pilotul automat pornit, după „Începe jocul” nu mai trebuie să apeși nimic.</div>
      </div>
    </Card>
  );
}

function QuestionEditor({ game, canEdit }) {
  const { mutate } = useStore();
  const qs = game.questions || [];
  const isQuiz = game.type === 'quiz';
  const isChar = game.type === 'charades';
  const save = (questions) => mutate({ op: 'save', table: 'games', row: { id: game.id, questions } });
  const upd = (i, patch) => save(qs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= qs.length) return;
    const next = [...qs];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };

  if (isChar)
    return (
      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-stone-800">Cuvinte de mimat ({qs.length})</div>
        <Editable canEdit={canEdit}>
          <textarea
            className="h-64 w-full rounded-lg border border-stone-300 p-3 text-sm focus:border-olive-500 focus:outline-none"
            defaultValue={qs.map((x) => x.q).join('\n')}
            key={game.id + qs.length}
            onBlur={(e) => save(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean).map((q) => ({ q })))}
          />
          <p className="mt-1 text-xs text-stone-500">Câte un cuvânt sau o expresie pe rând. Ordinea se amestecă la fiecare joc.</p>
        </Editable>
      </Card>
    );

  return (
    <Editable canEdit={canEdit} className="space-y-3">
      {qs.map((x, i) => {
        const needs = isQuiz && !Number.isInteger(x.correct);
        return (
          <Card key={i} className={cx('p-4', needs && 'ring-2 ring-amber-300')}>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-400">{i + 1}</span>
              <Cell className="flex-1 font-semibold" value={x.q} placeholder="Întrebarea" onCommit={(v) => upd(i, { q: v })} />
              <button className="px-1 text-stone-400 hover:text-stone-700" onClick={() => move(i, -1)} title="Mută sus">
                ↑
              </button>
              <button className="px-1 text-stone-400 hover:text-stone-700" onClick={() => move(i, 1)} title="Mută jos">
                ↓
              </button>
              <button className="px-1 text-stone-300 hover:text-red-600" onClick={() => save(qs.filter((_, j) => j !== i))} title="Șterge întrebarea">
                ✕
              </button>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(x.options || []).map((o, k) => {
                const st = OPTION_STYLES[k % OPTION_STYLES.length];
                const right = isQuiz && x.correct === k;
                return (
                  <div key={k} className={cx('flex items-center gap-1.5 rounded-lg border px-1.5', right ? 'border-emerald-400 bg-emerald-50' : 'border-stone-200')}>
                    <span
                      role={isQuiz ? 'button' : undefined}
                      title={isQuiz ? 'Apasă ca să marchezi răspunsul corect' : undefined}
                      onClick={() => isQuiz && canEdit && upd(i, { correct: k })}
                      className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs text-white', st.bg, isQuiz && 'cursor-pointer')}
                    >
                      {right ? '✓' : st.shape}
                    </span>
                    <Cell value={o} placeholder={`Varianta ${k + 1}`} onCommit={(v) => upd(i, { options: x.options.map((y, m) => (m === k ? v : y)) })} />
                    {(x.options || []).length > 2 && (
                      <button
                        className="px-1 text-xs text-stone-300 hover:text-red-600"
                        onClick={() =>
                          upd(i, { options: x.options.filter((_, m) => m !== k), correct: x.correct === k ? null : x.correct > k ? x.correct - 1 : x.correct })
                        }
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              {needs ? <span className="font-medium text-amber-700">Alege răspunsul corect: apasă pe pătrățelul colorat.</span> : <span />}
              {(x.options || []).length < (game.type === 'thisorthat' ? 2 : 6) && (
                <button className="font-medium text-olive-700 hover:underline" onClick={() => upd(i, { options: [...(x.options || []), ''] })}>
                  + variantă
                </button>
              )}
            </div>
          </Card>
        );
      })}
      <Button variant="secondary" onClick={() => save([...qs, { q: '', options: game.type === 'thisorthat' ? ['', ''] : ['', '', '', ''], correct: null }])}>
        + Întrebare
      </Button>
    </Editable>
  );
}

function GameSettings({ game, canEdit }) {
  const { mutate } = useStore();
  const s = { ...DEFAULT_SETTINGS[game.type], ...(game.settings || {}) };
  const set = (patch) => mutate({ op: 'save', table: 'games', row: { id: game.id, settings: { ...s, ...patch } } });
  return (
    <Card className="p-4">
      <div className="mb-3 text-sm font-semibold text-stone-800">Setări</div>
      <Editable canEdit={canEdit} className="space-y-3">
        <Field label={game.type === 'charades' ? `Secunde pe tură: ${s.seconds}` : `Secunde pe întrebare: ${s.seconds}`}>
          <input
            type="range"
            min={game.type === 'charades' ? 30 : 5}
            max={game.type === 'charades' ? 120 : 60}
            step="5"
            value={s.seconds}
            onChange={(e) => set({ seconds: Number(e.target.value) })}
            className="w-full accent-olive-600"
          />
        </Field>
        {game.type === 'quiz' && (
          <>
            <Toggle checked={!!s.speed_bonus} onChange={(v) => set({ speed_bonus: v })} label="Bonus de viteză: cine răspunde repede ia mai multe puncte" />
            <Field label="Clasamentul apare după fiecare">
              <Select value={s.board_every} onChange={(e) => set({ board_every: Number(e.target.value) })}>
                <option value={0}>Doar la final</option>
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} întrebări
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
        {game.type === 'charades' && (
          <>
            <Field label="Echipe (câte una pe rând)">
              <textarea
                className="w-full rounded-lg border border-stone-300 p-2 text-sm"
                rows={3}
                defaultValue={s.teams.join('\n')}
                key={s.teams.join('|')}
                onBlur={(e) => {
                  const teams = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 4);
                  if (teams.length >= 2) set({ teams });
                }}
              />
            </Field>
            <Field label="Ture pentru fiecare echipă">
              <Select value={s.turns_per_team} onChange={(e) => set({ turns_per_team: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </Select>
            </Field>
          </>
        )}
        <Toggle checked={!!s.autopilot} onChange={(v) => set({ autopilot: v })} label="Pilot automat: trece singur mai departe când expiră timpul" />
      </Editable>
    </Card>
  );
}

export default function Games() {
  const { games, settings, mutate, canEdit } = useStore();
  const [openId, setOpenId] = useState(null);
  const ev = eventOf(settings);
  const game = games.find((g) => g.id === openId);

  function create(type) {
    const id = uid();
    mutate({
      op: 'save',
      table: 'games',
      row: { id, type, title: GAME_TYPES[type].title, settings: DEFAULT_SETTINGS[type], questions: seedQuestions(type, ev.bride || 'Mireasa', ev.groom || 'Mirele'), sort: games.length },
    });
    setOpenId(id);
  }

  if (game)
    return (
      <div>
        <button className="mb-3 text-sm font-medium text-stone-500 hover:text-stone-800" onClick={() => setOpenId(null)}>
          ← Toate jocurile
        </button>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Editable canEdit={canEdit} className="min-w-0 flex-1">
            <Input
              className="!border-transparent !bg-transparent !px-0 font-display !text-3xl font-semibold hover:!border-stone-200"
              defaultValue={game.title}
              key={game.id}
              onBlur={(e) => e.target.value !== game.title && mutate({ op: 'save', table: 'games', row: { id: game.id, title: e.target.value } })}
            />
          </Editable>
          <Badge>{GAME_TYPES[game.type]?.label}</Badge>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <QuestionEditor game={game} canEdit={canEdit} />
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <LivePanel game={game} />
            <GameSettings game={game} canEdit={canEdit} />
            <Card className="p-4">
              <div className="mb-2 text-sm font-semibold text-stone-800">Cum se joacă</div>
              <ol className="list-inside list-decimal space-y-1 text-sm text-stone-600">
                {GAME_TYPES[game.type]?.howto.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ol>
            </Card>
            {canEdit && (
              <Button
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => {
                  if (window.confirm(`Ștergi jocul „${game.title}”?`)) {
                    mutate({ op: 'delete', table: 'games', id: game.id });
                    setOpenId(null);
                  }
                }}
              >
                Șterge jocul
              </Button>
            )}
          </div>
        </div>
      </div>
    );

  return (
    <div>
      <div className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#1d1a2e] via-[#2a1f3d] to-[#3b1f2b] p-6 text-white sm:p-8">
        <div className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Jocuri live</div>
        <h1 className="mt-2 font-display text-4xl font-semibold">Jocuri pentru petrecere</h1>
        <p className="mt-2 max-w-xl text-white/75">
          Invitații joacă de pe telefon, fără aplicație: scanează codul QR de pe ecran. Rezultatele apar pe TV sau pe proiector.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="/ecran" target="_blank" rel="noreferrer" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-stone-900">
            Deschide ecranul pentru TV
          </a>
          <a href="/joc" target="_blank" rel="noreferrer" className="rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold">
            Vezi pagina de pe telefon
          </a>
        </div>
      </div>

      {games.length > 0 && (
        <>
          <h2 className="mb-3 text-sm font-semibold text-stone-800">Jocurile voastre</h2>
          <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => {
              const live = g.state?.phase && g.state.phase !== 'idle';
              const missing = g.type === 'quiz' ? (g.questions || []).filter((x) => !Number.isInteger(x.correct)).length : 0;
              return (
                <button key={g.id} onClick={() => setOpenId(g.id)} className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm hover:border-olive-300">
                  <div className="flex items-center gap-3">
                    <span className={`h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br ${GAME_TYPES[g.type]?.color}`} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-stone-900">{g.title || 'Fără nume'}</div>
                      <div className="text-xs text-stone-500">
                        {GAME_TYPES[g.type]?.label} · {(g.questions || []).length} {g.type === 'charades' ? 'cuvinte' : 'întrebări'}
                      </div>
                    </div>
                    {live && <Badge tone="clay">LIVE</Badge>}
                  </div>
                  {missing > 0 && <div className="mt-2 text-xs font-medium text-amber-700">{missing} întrebări fără răspuns corect</div>}
                </button>
              );
            })}
          </div>
        </>
      )}

      <h2 className="mb-3 text-sm font-semibold text-stone-800">{canEdit ? 'Creează un joc' : 'Tipuri de jocuri'}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(GAME_TYPES).map(([type, t]) => (
          <Card key={type} className="p-4">
            <div className="flex items-start gap-3">
              <span className={`h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br ${t.color}`} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-stone-900">{t.label}</div>
                <p className="mt-0.5 text-sm text-stone-600">{t.blurb}</p>
              </div>
            </div>
            {canEdit && (
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => create(type)}>
                Creează cu întrebări gata scrise
              </Button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
