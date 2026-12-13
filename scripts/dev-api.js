// Server local pentru /api (doar pentru dezvoltare): PG_LOCAL=1 DATABASE_URL=... node scripts/dev-api.js
import http from 'node:http';
import rpc from '../api/rpc.js';
import file from '../api/file.js';

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
      req.query = Object.fromEntries(url.searchParams);
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
      res.send = (buf) => res.end(buf);
      (url.pathname.startsWith('/api/file') ? file : rpc)(req, res);
    });
  })
  .listen(3001, () => console.log('api local pe :3001'));
