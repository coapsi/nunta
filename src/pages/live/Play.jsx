import React, { useEffect, useRef, useState } from 'react';
import { rpc } from '../../lib/api.js';
import { Countdown, OPTION_STYLES, TEAM_BG, useCountdown, useLive } from './common.jsx';

// Pagina de pe telefonul invitatului. Fara cont: intra cu numele si primeste un cod secret, tinut pe telefon.
const KEY = 'nunta_joc';

function loadSecrets() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
function saveSecret(gameId, secret, name) {
  try {
    const all = loadSecrets();
    all[gameId] = secret;
    all._name = name || all._name;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* fara stocare: ramane doar in memorie */
  }
}

function Screen({ children, tone = 'from-[#1d1a2e] to-[#3b1f2b]' }) {
  return <div className={`flex min-h-[100dvh] flex-col bg-gradient-to-b ${tone} px-5 py-6 text-white`}>{children}</div>;
}

function Center({ title, children, emoji }) {
  return (
    <div className="m-auto max-w-sm text-center">
      {emoji && <div className="text-6xl">{emoji}</div>}
      <h1 className="mt-3 text-3xl font-bold leading-tight">{title}</h1>
      {children && <div className="mt-3 text-lg text-white/75">{children}</div>}
    </div>
  );
}

export default function Play() {
  const memSecrets = useRef(loadSecrets());
  const gameIdRef = useRef(null);
  const { data: d, offline, refresh, serverNow } = useLive(() => (gameIdRef.current ? memSecrets.current[gameIdRef.current] : null));
  const [name, setName] = useState(() => loadSecrets()._name || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState({}); // index intrebare -> varianta aleasa, ca sa raspunda ecranul imediat
  const seconds = useCountdown(d?.ends_at, serverNow);

  useEffect(() => {
    document.title = 'Jocuri la nuntă';
  }, []);

  // Cand porneste alt joc, cerem din nou starea cu codul potrivit.
  useEffect(() => {
    const id = d?.game?.id || null;
    if (id !== gameIdRef.current) {
      gameIdRef.current = id;
      setPicked({});
      if (id && memSecrets.current[id]) refresh();
    }
  }, [d?.game?.id, refresh]);

  async function join(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await rpc('live.join', { name });
      memSecrets.current[d.game.id] = r.secret;
      gameIdRef.current = d.game.id;
      saveSecret(d.game.id, r.secret, name);
      setPicked({});
      await refresh();
    } catch {
      setError('Nu am reușit să te bag în joc. Mai încearcă o dată.');
    } finally {
      setBusy(false);
    }
  }

  async function answer(i) {
    if (picked[d.index] != null) return;
    setPicked((p) => ({ ...p, [d.index]: i }));
    try {
      await rpc('live.answer', { secret: memSecrets.current[d.game.id], index: d.index, choice: i });
    } catch {
      /* intrebarea s-a inchis intre timp */
    }
    refresh();
  }

  async function charade(result) {
    if (busy) return;
    setBusy(true);
    try {
      await rpc('live.charade', { secret: memSecrets.current[d.game.id], result });
    } catch {
      /* tura s-a terminat */
    }
    await refresh();
    setBusy(false);
  }

  if (!d) return <Screen><Center title="Se încarcă..." /></Screen>;

  if (!d.game)
    return (
      <Screen>
        <Center emoji="🎉" title="Jocul n-a început încă">
          Lasă pagina deschisă. Când pornește, apare aici singur.
        </Center>
        {offline && <div className="text-center text-sm text-white/50">Reconectare...</div>}
      </Screen>
    );

  const me = d.me;
  if (!me && memSecrets.current[d.game.id] && gameIdRef.current !== d.game.id) return <Screen><Center title="Se încarcă..." /></Screen>;
  if (!me)
    return (
      <Screen>
        <form onSubmit={join} className="m-auto w-full max-w-sm">
          <div className="text-center text-sm font-semibold uppercase tracking-[0.25em] text-white/50">Intră în joc</div>
          <h1 className="mt-2 text-center text-3xl font-bold">{d.game.title}</h1>
          <input
            className="mt-8 w-full rounded-2xl border-0 bg-white px-5 py-4 text-center text-xl font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-4 focus:ring-fuchsia-400"
            placeholder="Numele tău"
            maxLength={40}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {error && <p className="mt-3 text-center text-rose-300">{error}</p>}
          <button disabled={busy || !name.trim()} className="mt-4 w-full rounded-2xl bg-fuchsia-500 py-4 text-xl font-bold disabled:opacity-50">
            {busy ? 'Intru...' : 'Intră'}
          </button>
          {d.phase !== 'lobby' && <p className="mt-4 text-center text-sm text-white/60">Jocul a început deja, dar poți intra din mers.</p>}
        </form>
      </Screen>
    );

  const header = (
    <div className="mb-4 flex items-center justify-between text-sm">
      <span className="font-semibold">{me.name}</span>
      {d.game.type === 'charades' ? (
        <span className={`rounded-full px-3 py-1 font-semibold ${TEAM_BG[me.team]}`}>{d.charades?.teams?.[me.team]}</span>
      ) : d.game.type === 'quiz' ? (
        <span className="rounded-full bg-white/15 px-3 py-1 font-semibold tabular-nums">{me.score} puncte</span>
      ) : null}
    </div>
  );

  // ---------- mima ----------
  if (d.game.type === 'charades') {
    const c = d.charades;
    if (d.phase === 'lobby')
      return (
        <Screen>
          {header}
          <Center emoji="🎭" title="Ești în joc!">
            Joci în <b>{c.teams[me.team]}</b>. Uită-te la ecran, începem imediat.
          </Center>
        </Screen>
      );
    if (d.phase === 'turn' && me.actor)
      return (
        <Screen tone="from-fuchsia-700 to-violet-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold uppercase tracking-widest text-white/70">Tu mimezi</span>
            <Countdown seconds={seconds} total={d.game.settings.seconds} size={64} />
          </div>
          <div className="m-auto px-2 text-center text-5xl font-bold leading-tight">{me.word}</div>
          <div className="grid grid-cols-2 gap-3">
            <button disabled={busy} onClick={() => charade('skip')} className="rounded-2xl bg-white/15 py-6 text-2xl font-bold active:scale-95">
              Pas
            </button>
            <button disabled={busy} onClick={() => charade('got')} className="rounded-2xl bg-emerald-500 py-6 text-2xl font-bold active:scale-95">
              Ghicit ✓
            </button>
          </div>
          <p className="mt-3 text-center text-sm text-white/60">Nu arăta telefonul și nu spune cuvântul.</p>
        </Screen>
      );
    if (d.phase === 'turn')
      return (
        <Screen>
          {header}
          <Center emoji={c.team === me.team ? '🗣️' : '👀'} title={c.team === me.team ? `${c.actor} mimează. Ghicește!` : `Joacă ${c.teams[c.team]}`}>
            {c.team === me.team ? 'Strigă răspunsul cu voce tare.' : 'Stai liniștit, urmează tura ta.'}
          </Center>
          <div className="mx-auto mb-2"><Countdown seconds={seconds} total={d.game.settings.seconds} size={80} /></div>
        </Screen>
      );
    if (d.phase === 'end') {
      const best = Math.max(...c.scores);
      const won = c.scores[me.team] === best;
      return (
        <Screen>
          {header}
          <Center emoji={won ? '🏆' : '👏'} title={won ? 'Echipa ta a câștigat!' : 'Gata jocul!'}>
            {c.teams.map((t, i) => `${t}: ${c.scores[i]}`).join(' · ')}
          </Center>
        </Screen>
      );
    }
    return (
      <Screen>
        {header}
        <Center emoji="⏱️" title="Gata tura">
          {c.teams.map((t, i) => `${t}: ${c.scores[i]}`).join(' · ')}
        </Center>
      </Screen>
    );
  }

  // ---------- quiz, voturi, asta sau aia ----------
  if (d.phase === 'lobby')
    return (
      <Screen>
        {header}
        <Center emoji="🎉" title="Ești în joc!">
          Uită-te la ecran. Întrebările apar aici.
        </Center>
      </Screen>
    );

  if (d.phase === 'question') {
    const mine = picked[d.index] ?? me.choice;
    if (mine != null)
      return (
        <Screen>
          {header}
          <Center emoji="✅" title="Răspuns trimis">
            Așteptăm și restul sălii.
          </Center>
          <div className="mx-auto"><Countdown seconds={seconds} total={d.game.settings.seconds} size={72} /></div>
        </Screen>
      );
    const opts = d.question.options;
    return (
      <Screen>
        {header}
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-xl font-bold leading-snug">{d.question.q}</div>
          <Countdown seconds={seconds} total={d.game.settings.seconds} size={56} />
        </div>
        <div className={`grid flex-1 gap-3 ${opts.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {opts.map((o, i) => {
            const st = OPTION_STYLES[i % OPTION_STYLES.length];
            return (
              <button key={i} onClick={() => answer(i)} className={`flex flex-col items-center justify-center gap-2 rounded-3xl p-3 text-center shadow-lg active:scale-95 ${st.bg}`}>
                <span className="text-4xl">{st.shape}</span>
                <span className="text-lg font-bold leading-tight">{o}</span>
              </button>
            );
          })}
        </div>
      </Screen>
    );
  }

  if (d.phase === 'reveal') {
    const mine = picked[d.index] ?? me.choice;
    if (d.game.type === 'quiz') {
      if (mine == null) return <Screen>{header}<Center emoji="⏰" title="Nu ai apucat să răspunzi" /></Screen>;
      return (
        <Screen tone={me.correct ? 'from-emerald-600 to-emerald-900' : 'from-rose-600 to-rose-900'}>
          {header}
          <Center emoji={me.correct ? '🎯' : '😅'} title={me.correct ? 'Corect!' : 'Greșit'}>
            {me.correct ? `+${me.points} puncte` : d.reveal?.correct >= 0 ? `Răspunsul corect: ${d.question.options[d.reveal.correct]}` : ''}
            {me.rank ? <div className="mt-2 text-base text-white/70">Ești pe locul {me.rank}</div> : null}
          </Center>
        </Screen>
      );
    }
    return (
      <Screen>
        {header}
        <Center emoji="🗳️" title={mine != null ? `Ai votat: ${d.question.options[mine]}` : 'Nu ai votat'}>
          Rezultatul e pe ecran.
        </Center>
      </Screen>
    );
  }

  if (d.phase === 'board' || d.phase === 'end') {
    if (d.game.type !== 'quiz') return <Screen>{header}<Center emoji="🎉" title="Gata jocul!">Mulțumim că ai votat.</Center></Screen>;
    const place = me.rank;
    return (
      <Screen>
        {header}
        <Center emoji={d.phase === 'end' ? (place && place <= 3 ? ['🥇', '🥈', '🥉'][place - 1] : '👏') : '📊'} title={d.phase === 'end' ? 'Gata jocul!' : 'Clasament'}>
          {place ? `Ești pe locul ${place}, cu ${me.score} puncte.` : `Ai ${me.score} puncte.`}
        </Center>
      </Screen>
    );
  }
  return <Screen><Center title="..." /></Screen>;
}
