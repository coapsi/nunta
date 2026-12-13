import React, { useEffect, useRef, useState } from 'react';
import { rpc } from '../../lib/api.js';

// Culorile si formele variantelor, ca la Kahoot: le vezi pe ecran si le apesi pe telefon.
export const OPTION_STYLES = [
  { bg: 'bg-rose-500', ring: 'ring-rose-300', shape: '▲' },
  { bg: 'bg-sky-500', ring: 'ring-sky-300', shape: '◆' },
  { bg: 'bg-amber-500', ring: 'ring-amber-300', shape: '●' },
  { bg: 'bg-emerald-500', ring: 'ring-emerald-300', shape: '■' },
  { bg: 'bg-violet-500', ring: 'ring-violet-300', shape: '★' },
  { bg: 'bg-teal-500', ring: 'ring-teal-300', shape: '✚' },
];
export const TEAM_COLORS = ['text-sky-300', 'text-rose-300', 'text-amber-300', 'text-emerald-300'];
export const TEAM_BG = ['bg-sky-500', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500'];

// Intreaba serverul la fiecare secunda. offset = cat e ceasul serverului fata de al nostru.
export function useLive(getSecret, interval = 1000) {
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  const offset = useRef(0);
  const busy = useRef(false);
  const secretRef = useRef(getSecret);
  secretRef.current = getSecret;

  const poll = async () => {
    if (busy.current) return;
    busy.current = true;
    const t0 = Date.now();
    try {
      const r = await rpc('live.state', { secret: secretRef.current?.() || null });
      const t1 = Date.now();
      offset.current = r.now - (t0 + t1) / 2;
      setData(r);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      busy.current = false;
    }
  };

  useEffect(() => {
    poll();
    const id = setInterval(poll, interval);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interval]);

  return { data, offline, refresh: poll, serverNow: () => Date.now() + offset.current };
}

// Secunde ramase, reimprospatate de 4 ori pe secunda.
export function useCountdown(endsAt, serverNow) {
  const [, force] = useState(0);
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => force((x) => x + 1), 250);
    return () => clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  return Math.max(0, Math.ceil((endsAt - serverNow()) / 1000));
}

export function Countdown({ seconds, total, size = 96, className = '' }) {
  if (seconds == null) return null;
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.min(1, seconds / total) : 1;
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="8" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={seconds <= 5 ? '#fb7185' : '#fff'}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset .25s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-bold tabular-nums" style={{ fontSize: size * 0.36 }}>
        {seconds}
      </div>
    </div>
  );
}

export const playUrl = () => `${window.location.origin}/joc`;
