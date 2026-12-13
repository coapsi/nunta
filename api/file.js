// Contracte si oferte: incarcare (POST, JSON cu fisierul in base64) si descarcare (GET ?id=).
// Doar pentru conturile nuntii; incarcarea doar pentru cei care pot modifica.
import { q } from './_lib/db.js';
import { readSession } from './_lib/auth.js';

const MAX_BYTES = 3 * 1024 * 1024; // limita Vercel e 4,5 MB pe cerere, iar base64 adauga o treime
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const memberId = readSession(req);
    const me = memberId && (await q('select can_edit from members where id = $1 and password_hash is not null', [memberId]))[0];
    if (!me) return res.status(401).json({ error: 'unauthorized' });

    if (req.method === 'GET') {
      const id = String(req.query?.id || '');
      if (!UUID.test(id)) return res.status(400).json({ error: 'bad_id' });
      const doc = (await q("select name, mime, encode(data, 'base64') as b64 from documents where id = $1", [id]))[0];
      if (!doc || !doc.b64) return res.status(404).json({ error: 'not_found' });
      const buf = Buffer.from(doc.b64, 'base64');
      res.setHeader('Content-Type', doc.mime || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(doc.name)}`);
      return res.status(200).send(buf);
    }

    if (req.method === 'POST') {
      if (me.can_edit === false) return res.status(403).json({ error: 'read_only' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const { vendor_id, name, mime, data } = body;
      if (vendor_id && !UUID.test(vendor_id)) return res.status(400).json({ error: 'bad_id' });
      const buf = Buffer.from(String(data || ''), 'base64');
      if (!buf.length) return res.status(400).json({ error: 'empty' });
      if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'too_big' });
      const rows = await q(
        "insert into documents (vendor_id, name, mime, size, data) values ($1, $2, $3, $4, decode($5, 'base64')) returning id, vendor_id, name, mime, size, sort, created_at",
        [vendor_id || null, String(name || 'document').slice(0, 200), String(mime || 'application/octet-stream').slice(0, 100), buf.length, buf.toString('base64')],
      );
      return res.status(200).json({ document: rows[0] });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    console.error('file error', e);
    return res.status(500).json({ error: 'server' });
  }
}
