import React from 'react';
import { useStore } from '../lib/store.jsx';
import { uid } from '../lib/api.js';
import { CURRENCIES, convert, fxOf, money } from '../lib/calc.js';
import { Cell } from './ui.jsx';

// Transele de plata ale unei cheltuieli: avans, rate, rest. Fiecare transa poate fi in alta moneda.
// expense = cheltuiala deja adusa in moneda de afisare (din withPayments); total e tot in moneda de afisare.
export default function Payments({ expense, currency, total }) {
  const { payments, settings, mutate } = useStore();
  const { rate } = fxOf(settings);
  const list = payments.filter((p) => p.expense_id === expense.id);
  const own = expense.currency || 'EUR';
  const planned = list.reduce((s, p) => s + convert(p.amount, p.currency || own, currency, rate), 0);
  const save = (id, patch) => mutate({ op: 'save', table: 'payments', row: { id, ...patch } });
  const add = () =>
    mutate({
      op: 'save',
      table: 'payments',
      row: { id: uid(), expense_id: expense.id, label: list.length ? 'Tranșă' : 'Avans', amount: 0, currency: own, due_date: null, paid: false, sort: list.length },
    });

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-stone-600">Plăți</span>
        <button className="text-xs font-medium text-olive-700 hover:underline" onClick={add}>
          + tranșă
        </button>
      </div>
      {!list.length && <div className="text-xs text-stone-400">Nicio tranșă. Adaugă avansul și restul de plată, cu termene.</div>}
      {list.map((p) => {
        const cur = p.currency || own;
        return (
          <div key={p.id} className="flex flex-wrap items-center gap-1.5 border-t border-stone-100 py-0.5">
            <input
              type="checkbox"
              className="h-4 w-4 accent-olive-600"
              checked={!!p.paid}
              onChange={(e) => save(p.id, { paid: e.target.checked, paid_on: e.target.checked ? p.paid_on || new Date().toISOString().slice(0, 10) : null })}
              title="Plătit"
            />
            <Cell className="min-w-0 flex-1 basis-28" value={p.label} placeholder="Avans, rest..." onCommit={(v) => save(p.id, { label: v })} />
            <Cell className="!w-24" type="number" value={p.amount} onCommit={(v) => save(p.id, { amount: v })} />
            <select className="rounded-md border border-transparent bg-transparent py-1 text-xs font-medium text-stone-600 hover:border-stone-200" value={cur} onChange={(e) => save(p.id, { currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              type="date"
              className="rounded-md border border-transparent bg-transparent px-1 py-1 text-xs text-stone-600 hover:border-stone-200"
              value={p.due_date || ''}
              title="Termen"
              onChange={(e) => save(p.id, { due_date: e.target.value || null })}
            />
            {cur !== currency && Number(p.amount) > 0 && <span className="text-[11px] text-stone-400">≈ {money(convert(p.amount, cur, currency, rate), currency)}</span>}
            <button className="px-1 text-stone-300 hover:text-red-600" onClick={() => mutate({ op: 'delete', table: 'payments', id: p.id })}>
              ✕
            </button>
          </div>
        );
      })}
      {list.length > 0 && total != null && (
        <div className="mt-1 text-xs text-stone-500">
          Planificat {money(planned, currency)} din {money(total, currency)}
          {Math.abs(total - planned) >= 1 && <span className="text-clay-600"> · neacoperit {money(total - planned, currency)}</span>}
        </div>
      )}
    </div>
  );
}
