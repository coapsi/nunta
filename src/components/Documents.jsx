import React, { useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';

const MAX = 3 * 1024 * 1024;
const size = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// Contracte si oferte atasate unui furnizor. Se deschid doar din aplicatie, cu cont.
export default function Documents({ vendorId }) {
  const { documents, mutate, reload, notify, canEdit } = useStore();
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const list = documents.filter((d) => d.vendor_id === vendorId);

  async function upload(file) {
    if (!file) return;
    if (file.size > MAX) return notify('Fișierul e prea mare. Limita e 3 MB. Poți pune un link către el în câmpul de contract.', 'error');
    setBusy(true);
    try {
      const data = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(',')[1]);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      const res = await fetch('/api/file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendor_id: vendorId, name: file.name, mime: file.type || 'application/octet-stream', data }),
      });
      if (!res.ok) throw new Error();
      await reload();
      notify('Fișier încărcat.');
    } catch {
      notify('Nu am reușit să încarc fișierul.', 'error');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="mt-3 border-t border-stone-100 pt-3">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-stone-600">Contracte și oferte</span>
        {canEdit && (
          <>
            <button className="font-medium text-olive-700 hover:underline" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Se încarcă...' : '+ încarcă fișier'}
            </button>
            <input ref={input} type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onChange={(e) => upload(e.target.files?.[0])} />
          </>
        )}
      </div>
      {!list.length && <div className="text-xs text-stone-400">Niciun fișier. Încarcă contractul sau oferta în PDF sau poză, până la 3 MB.</div>}
      {list.map((d) => (
        <div key={d.id} className="flex items-center gap-2 py-1 text-sm">
          <span className="text-stone-400">📄</span>
          <a href={`/api/file?id=${d.id}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-olive-700 hover:underline">
            {d.name}
          </a>
          <span className="text-xs text-stone-400">{size(d.size)}</span>
          {canEdit && (
            <button
              className="text-xs text-stone-300 hover:text-red-600"
              onClick={() => window.confirm(`Ștergi „${d.name}”?`) && mutate({ op: 'delete', table: 'documents', id: d.id })}
            >
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
