import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Countdown, OPTION_STYLES, TEAM_BG, TEAM_COLORS, playUrl, useCountdown, useLive } from './common.jsx';

// Ecranul de pe TV sau proiector. Public: nu arata nimic din organizarea nuntii.
function useQr(text, size = 520) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { margin: 1, width: size, color: { dark: '#1c1917', light: '#ffffff' } }).then(setSrc).catch(() => {});
  }, [text, size]);
  return src;
}

function Frame({ children, qr, small }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#1d1a2e] via-[#2a1f3d] to-[#3b1f2b] px-[4vw] py-[4vh] text-white">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[60vh] w-[60vh] rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[60vh] w-[60vh] rounded-full bg-amber-500/10 blur-3xl" />
      <div className="relative flex flex-1 flex-col">{children}</div>
      {small && qr && (
        <div className="absolute bottom-[3vh] right-[2vw] flex items-center gap-3 rounded-2xl bg-white/10 p-2 pr-4 backdrop-blur">
          <img src={qr} alt="" className="h-[11vh] w-[11vh] rounded-lg" />
          <div className="text-[1.6vh] leading-tight text-white/80">
            Intră și tu
            <br />
            <span className="font-semibold text-white">{playUrl().replace(/^https?:\/\//, '')}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Title({ children, sub }) {
  return (
    <div className="mb-[3vh]">
      {sub && <div className="text-[2vh] font-semibold uppercase tracking-[0.3em] text-white/50">{sub}</div>}
      <h1 className="mt-1 text-[5.5vh] font-bold leading-tight">{children}</h1>
    </div>
  );
}

function Lobby({ d, qr }) {
  const ch = d.game.type === 'charades';
  return (
    <div className="grid flex-1 grid-cols-[auto_1fr] items-center gap-[5vw]">
      <div className="text-center">
        <img src={qr} alt="Cod QR" className="h-[52vh] w-[52vh] rounded-3xl bg-white p-3 shadow-2xl" />
        <div className="mt-[2vh] text-[2.4vh] text-white/70">Scanează sau intră pe</div>
        <div className="text-[3.6vh] font-bold">{playUrl().replace(/^https?:\/\//, '')}</div>
      </div>
      <div>
        <div className="text-[2vh] font-semibold uppercase tracking-[0.3em] text-white/50">Urmează</div>
        <h1 className="mt-2 text-[7vh] font-bold leading-[1.05]">{d.game.title}</h1>
        <div className="mt-[3vh] text-[3vh] text-white/70">
          <span className="text-[6vh] font-bold text-white tabular-nums">{d.players}</span> {d.players === 1 ? 'jucător a intrat' : 'jucători au intrat'}
        </div>
        {ch ? (
          <div className="mt-[3vh] grid grid-cols-2 gap-6">
            {d.game.settings.teams.map((t, i) => (
              <div key={t}>
                <div className={`text-[3vh] font-bold ${TEAM_COLORS[i]}`}>{t}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(d.names || []).filter((n) => n.team === i).map((n, j) => (
                    <span key={j} className="rounded-full bg-white/10 px-3 py-1 text-[2vh]">
                      {n.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-[3vh] flex max-h-[40vh] flex-wrap gap-2 overflow-hidden">
            {(d.names || []).map((n, i) => (
              <span key={i} className="animate-[pop_.4s_ease-out] rounded-full bg-white/10 px-4 py-1.5 text-[2.2vh] font-medium">
                {n.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Question({ d, seconds }) {
  const reveal = d.phase === 'reveal' ? d.reveal : null;
  const max = reveal ? Math.max(1, ...reveal.counts) : 1;
  const opts = d.question.options;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-start justify-between gap-6">
        <Title sub={`Întrebarea ${d.index + 1} din ${d.game.total}`}>{d.question.q}</Title>
        {!reveal && <Countdown seconds={seconds} total={d.game.settings.seconds} size={140} />}
      </div>
      {!reveal && (
        <div className="mb-[2vh] text-[2.4vh] text-white/60">
          <span className="font-bold text-white">{d.answered}</span> din {d.players} au răspuns
        </div>
      )}
      <div className={`grid flex-1 gap-[2vh] ${opts.length > 2 ? 'grid-cols-2' : 'grid-cols-2'} content-center`}>
        {opts.map((o, i) => {
          const st = OPTION_STYLES[i % OPTION_STYLES.length];
          const isCorrect = reveal && reveal.correct === i;
          const dim = reveal && reveal.correct != null && reveal.correct >= 0 && !isCorrect;
          return (
            <div
              key={i}
              className={`relative flex min-h-[16vh] flex-col justify-center overflow-hidden rounded-3xl px-[2vw] py-[2vh] transition-all duration-500 ${st.bg} ${dim ? 'opacity-30' : ''} ${isCorrect ? 'scale-[1.02] ring-8 ring-white' : ''}`}
            >
              <div className="flex items-center gap-4">
                <span className="text-[4vh]">{st.shape}</span>
                <span className="text-[3.6vh] font-bold leading-tight">{o}</span>
                {isCorrect && <span className="ml-auto text-[5vh]">✓</span>}
              </div>
              {reveal && (
                <>
                  <div className="mt-[1.5vh] h-[1.6vh] overflow-hidden rounded-full bg-black/20">
                    <div className="h-full rounded-full bg-white/90 transition-all duration-700" style={{ width: `${(reveal.counts[i] / max) * 100}%` }} />
                  </div>
                  <div className="mt-1 text-[2.2vh] font-semibold">
                    {reveal.counts[i]} {reveal.counts[i] === 1 ? 'vot' : 'voturi'}
                    {reveal.voters?.[i]?.length > 0 && <span className="font-normal text-white/80"> · {reveal.voters[i].join(', ')}</span>}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Board({ d, final }) {
  const list = d.board || [];
  if (final && list.length) {
    const [a, b, c] = list;
    const step = (p, h, place, medal) =>
      p && (
        <div className="flex flex-col items-center">
          <div className="text-[3.4vh] font-bold">{p.name}</div>
          <div className="mb-2 text-[2.4vh] text-white/70 tabular-nums">{p.score} puncte</div>
          <div className={`flex w-[16vw] items-start justify-center rounded-t-2xl bg-gradient-to-b ${medal} pt-[2vh] text-[6vh] font-bold`} style={{ height: h }}>
            {place}
          </div>
        </div>
      );
    return (
      <div className="flex flex-1 flex-col">
        <Title sub="Final">Podiumul</Title>
        <div className="flex flex-1 items-end justify-center gap-[1.5vw]">
          {step(b, '26vh', 2, 'from-slate-300 to-slate-500')}
          {step(a, '36vh', 1, 'from-amber-300 to-amber-600')}
          {step(c, '18vh', 3, 'from-orange-400 to-orange-700')}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col">
      <Title sub={`După ${d.index + 1} întrebări`}>Clasament</Title>
      <div className="mx-auto w-full max-w-[60vw] space-y-[1.2vh]">
        {list.map((p, i) => (
          <div key={p.name + i} className="flex items-center gap-4 rounded-2xl bg-white/10 px-[2vw] py-[1.4vh] text-[3vh]">
            <span className="w-[3vw] font-bold text-white/60">{i + 1}</span>
            <span className="flex-1 font-semibold">{p.name}</span>
            <span className="font-bold tabular-nums">{p.score}</span>
          </div>
        ))}
        {!list.length && <div className="text-[3vh] text-white/60">Încă nu are nimeni puncte.</div>}
      </div>
    </div>
  );
}

function Summary({ d }) {
  return (
    <div className="flex flex-1 flex-col">
      <Title sub="Final">Ce a votat sala</Title>
      <div className="grid gap-[1.4vh]">
        {(d.summary || []).map((s, i) => (
          <div key={i} className="flex items-center justify-between gap-6 rounded-2xl bg-white/10 px-[2vw] py-[1.4vh]">
            <span className="text-[2.6vh] text-white/80">{s.q}</span>
            <span className="text-[3vh] font-bold">{s.winner || '-'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Charades({ d, seconds }) {
  const c = d.charades;
  const scores = (
    <div className="flex gap-[2vw]">
      {c.teams.map((t, i) => (
        <div key={t} className={`rounded-2xl px-[2vw] py-[1.5vh] ${c.team === i && d.phase === 'turn' ? 'bg-white/20 ring-4 ring-white/60' : 'bg-white/10'}`}>
          <div className={`text-[2.2vh] font-semibold ${TEAM_COLORS[i]}`}>{t}</div>
          <div className="text-[6vh] font-bold tabular-nums">{c.scores[i] || 0}</div>
        </div>
      ))}
    </div>
  );
  if (d.phase === 'end') {
    const best = Math.max(...c.scores);
    const winners = c.teams.filter((_, i) => c.scores[i] === best);
    return (
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="text-[2.4vh] font-semibold uppercase tracking-[0.3em] text-white/50">Final</div>
        <h1 className="mt-2 text-[9vh] font-bold">{winners.length > 1 ? 'Egalitate!' : `Câștigă ${winners[0]}`}</h1>
        <div className="mt-[4vh]">{scores}</div>
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-start justify-between">
        <Title sub={`Tura ${c.turn_no + 1} din ${c.total_turns}`}>
          {d.phase === 'turn' ? (
            <>
              <span className={TEAM_COLORS[c.team]}>{c.actor}</span> mimează pentru {c.teams[c.team]}
            </>
          ) : (
            `Gata tura pentru ${c.teams[c.team]}`
          )}
        </Title>
        {d.phase === 'turn' && <Countdown seconds={seconds} total={d.game.settings.seconds} size={170} />}
      </div>
      <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-3">
        {c.results.map((r, i) => (
          <span key={i} className={`rounded-full px-5 py-2 text-[3vh] font-semibold ${r.ok ? 'bg-emerald-500' : 'bg-white/10 text-white/60'}`}>
            {r.w || (r.ok ? 'Ghicit' : 'Pas')} {r.ok ? '✓' : ''}
          </span>
        ))}
        {!c.results.length && d.phase === 'turn' && <div className="text-[4vh] text-white/60">Ghiciți cu voce tare!</div>}
      </div>
      <div className="flex justify-center">{scores}</div>
    </div>
  );
}

export default function Wall() {
  const { data: d, offline, serverNow } = useLive(null);
  const qr = useQr(playUrl());
  const seconds = useCountdown(d?.ends_at, serverNow);

  useEffect(() => {
    document.title = 'Jocuri · Ecran';
  }, []);

  if (!d)
    return (
      <Frame>
        <div className="m-auto text-[3vh] text-white/60">Se încarcă...</div>
      </Frame>
    );

  if (!d.game)
    return (
      <Frame>
        <div className="m-auto flex items-center gap-[5vw]">
          {qr && <img src={qr} alt="Cod QR" className="h-[42vh] w-[42vh] rounded-3xl bg-white p-3" />}
          <div>
            <h1 className="text-[7vh] font-bold leading-tight">Jocurile încep curând</h1>
            <p className="mt-3 text-[3vh] text-white/70">Scanează codul ca să fii gata când pornim.</p>
          </div>
        </div>
        {offline && <div className="absolute bottom-2 left-2 text-sm text-white/40">Reconectare...</div>}
      </Frame>
    );

  let body;
  if (d.phase === 'lobby') body = <Lobby d={d} qr={qr} />;
  else if (d.game.type === 'charades') body = <Charades d={d} seconds={seconds} />;
  else if (d.phase === 'question' || d.phase === 'reveal') body = <Question d={d} seconds={seconds} />;
  else if (d.phase === 'board') body = <Board d={d} />;
  else if (d.phase === 'end') body = d.game.type === 'quiz' ? <Board d={d} final /> : <Summary d={d} />;

  return (
    <Frame qr={qr} small={d.phase !== 'lobby'}>
      {body}
      {offline && <div className="absolute bottom-0 left-0 text-sm text-white/40">Reconectare...</div>}
    </Frame>
  );
}
