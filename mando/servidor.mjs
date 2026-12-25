// node mando/servidor.mjs : sirve ORION y pasa mensajes entre el PC (la batalla) y el móvil (el mando). Solo escucha en este equipo;
// al móvil llega por Tailscale. Va aparte de ../server.js porque aquel necesita instalar express y se abre a toda la red.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), PUERTO = Number(process.env.PORT) || 8773, TOPE = 256 * 1024;
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const oyen = { pc: new Set(), movil: new Set() }; let ultimo = '', direccion = '';

const manda = (r, txt) => { if (r.writableLength < 512 * 1024) r.write('data: ' + txt + '\n\n'); }; // un móvil atascado pierde fotos, no memoria
const presencia = () => { for (const r of oyen.pc) manda(r, JSON.stringify({ red: { moviles: oyen.movil.size, url: direccion } })); for (const r of oyen.movil) manda(r, JSON.stringify({ red: { pc: oyen.pc.size > 0 } })); };

function rutaMovil() { // la dirección real, si Tailscale ya entrega este puerto
  execFile('tailscale', ['serve', 'status', '--json'], { timeout: 4000, windowsHide: true }, (mal, sale) => {
    if (mal) return;
    try { for (const [casa, w] of Object.entries(JSON.parse(sale).Web || {})) for (const [ruta, h] of Object.entries(w.Handlers || {})) if (new URL(h.Proxy || 'x:').port === String(PUERTO)) direccion = (casa.endsWith(':443') ? 'https://' : 'http://') + casa.replace(/:(80|443)$/, '') + ruta.replace(/\/$/, '') + '/mando/movil.html'; } catch { return; }
    presencia();
  });
}

function enlace(q, r, rol) {
  if (q.method === 'GET') {
    r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    if (rol === 'pc') { for (const v of oyen.pc) { manda(v, '{"red":{"relevo":true}}'); v.end(); } oyen.pc.clear(); ultimo = ''; rutaMovil(); } // manda la última ventana abierta
    oyen[rol].add(r); if (rol === 'movil' && ultimo) manda(r, ultimo); presencia();
    const late = setInterval(() => r.write(':\n\n'), 20000);
    return q.on('close', () => { clearInterval(late); if (oyen[rol].delete(r)) presencia(); });
  }
  if (q.method !== 'POST') return r.writeHead(405).end();
  const trozos = []; let n = 0;
  q.on('data', d => { if ((n += d.length) > TOPE) { r.writeHead(413).end(); q.destroy(); } else trozos.push(d); });
  q.on('end', () => {
    let txt; try { txt = JSON.stringify(JSON.parse(Buffer.concat(trozos))); } catch { return r.writeHead(400).end(); }
    if (rol === 'pc') { const { av, ...foto } = JSON.parse(txt); ultimo = JSON.stringify(foto); } // a quien entra tarde no se le repiten los avisos
    for (const o of oyen[rol === 'pc' ? 'movil' : 'pc']) manda(o, txt);
    r.writeHead(204).end();
  });
}

function archivo(q, r, ruta) {
  if (!['GET', 'HEAD'].includes(q.method)) return r.writeHead(405).end();
  if (ruta.endsWith('/')) ruta += 'index.html';
  const F = path.join(RAIZ, ruta), rel = path.relative(RAIZ, F).split(path.sep).join('/');
  if (!/^(index\.html|manifest\.webmanifest|assets\/.+|mando\/[\w-]+\.(html|js|css))$/.test(rel)) return r.writeHead(404).end();
  fs.stat(F, (mal, s) => {
    if (mal || !s.isFile()) return r.writeHead(404).end();
    const c = { 'content-type': TIPO[path.extname(F)] || 'application/octet-stream', 'cache-control': rel.startsWith('assets/') ? 'max-age=3600' : 'no-cache', 'accept-ranges': 'bytes' };
    const g = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = g ? +g[1] : 0, z = g && g[2] ? Math.min(+g[2], s.size - 1) : s.size - 1; // la música en bucle necesita saltos
    if (g && a > z) return r.writeHead(416, { 'content-range': `bytes */${s.size}` }).end();
    r.writeHead(g ? 206 : 200, { ...c, 'content-length': z - a + 1, ...(g && { 'content-range': `bytes ${a}-${z}/${s.size}` }) });
    if (q.method === 'HEAD' || !s.size) return r.end();
    fs.createReadStream(F, { start: a, end: z }).on('error', () => r.destroy()).pipe(r);
  });
}

export const servidor = http.createServer((q, r) => {
  let ruta; try { ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return r.writeHead(400).end(); }
  if (ruta === '/mando') return r.writeHead(302, { location: 'mando/' }).end();
  const e = /^\/enlace\/(pc|movil)$/.exec(ruta); if (e) enlace(q, r, e[1]); else archivo(q, r, ruta);
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) servidor.listen(PUERTO, '127.0.0.1', () => console.log(`ORION: Alto Mando en http://127.0.0.1:${PUERTO}/mando/`));
