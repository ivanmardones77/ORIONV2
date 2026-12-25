// node --test mando/
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import { crea, paso, orden, foto, viva, TIPOS, SITIOS, PASO } from './sim.js'; import { servidor } from './servidor.mjs';
const corre = (m, s) => { for (let i = 0; i < s / PASO; i++) paso(m); };
const mias = (m, f, e) => m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v && (e === undefined || u.e === e));

test('las órdenes basura se rechazan sin tocar nada', () => {
  const m = crea(), antes = JSON.stringify(m), ajena = m.u.find(u => u.b && u.k === 'tanque').id;
  for (const o of [null, 1, 'x', {}, { t: 'producir', k: 'constructor' }, { t: 'producir', k: 'capital' }, { t: 'producir', k: 'torre' }, { t: 'poder', k: '__proto__', f: 'o', x: 1, y: 1 }, { t: 'atacar', ids: [ajena], f: 't', x: 5, y: 5 }, { t: 'atacar', ids: mias(m, 't').map(u => u.id), f: 't', x: NaN, y: 5 }, { t: 'poder', k: 'misil', f: 'o', x: 9, y: 9 }, { t: 'torre', f: 't', x: 1600, y: 1900 }]) assert.notEqual(orden(m, 0, o), '', JSON.stringify(o));
  assert.equal(JSON.stringify(m), antes);
});
test('la orden del comandante pesa más que la IA y «libre» se la devuelve', () => {
  const m = crea(), us = mias(m, 't', 0), ids = us.map(u => u.id);
  assert.equal(orden(m, 0, { t: 'defender', ids, f: 't', x: 700, y: 1700 }), ''); corre(m, 25);
  const vivos = us.filter(u => u.vida > 0); assert.ok(vivos.length); for (const u of vivos) { assert.equal(u.ord, 'defender'); assert.ok(Math.hypot(u.x - 700, u.y - 1700) < 330, `${u.x},${u.y}`); }
  orden(m, 0, { t: 'libre', ids }); assert.ok(vivos.every(u => u.ord === ''));
});
test('nadie se queda atascado si el destino cae dentro de una torre o una roca', () => {
  const m = crea(), us = mias(m, 't'), torre = m.u.find(u => !u.b && u.f === 't' && u.k === 'torre'), [rx, ry] = SITIOS.t.rocas[6]; m.u = m.u.filter(u => !u.b || !TIPOS[u.k].v); m.cred[1] = -1e6;
  orden(m, 0, { t: 'atacar', ids: us.slice(0, 1).map(u => u.id), f: 't', x: torre.x, y: torre.y }); orden(m, 0, { t: 'defender', ids: us.slice(1, 2).map(u => u.id), f: 't', x: rx, y: ry });
  corre(m, 22); assert.equal(us[0].dx === null || !us[0].ord, true); assert.equal(us[1].dx, null); assert.equal(us[1].ord, 'defender');
});
test('la base está blindada hasta que cae su nave capital, y su caída gana la batalla', () => {
  const m = crea(), base = viva(m, 1, 'base'), pum = () => { m.misiles.push({ b: 0, f: 't', x: base.x, y: base.y, r: 200, t: 0 }); paso(m); };
  pum(); assert.equal(base.vida, TIPOS.base.vida);
  viva(m, 1, 'capital').vida = 0; paso(m); pum(); assert.ok(base.vida < TIPOS.base.vida);
  for (let i = 0; i < 12; i++) pum(); assert.equal(m.fin, 'victoria'); assert.notEqual(orden(m, 0, { t: 'auto', si: 1 }), '');
});
test('el misil pide un punto en órbita, gasta energía y avisa 4 s antes', () => {
  const m = crea(), o = { t: 'poder', k: 'misil', f: 't', x: 1600, y: 1000 }; m.ener[0] = 100;
  assert.match(orden(m, 0, o), /órbita/); m.p.find(p => p.f === 'o').b = 0; assert.equal(orden(m, 0, o), ''); assert.equal(m.ener[0], 40); assert.equal(m.misiles.length, 1);
  assert.equal(orden(m, 0, o), 'Recargando'); corre(m, 4.1); assert.equal(m.misiles.length, 0);
});
test('fabricar cobra, cancelar devuelve y la foto no chiva enemigos ocultos', () => {
  const m = crea(); m.auto = false; const c = m.cred[0]; assert.equal(orden(m, 0, { t: 'producir', k: 'tanque', e: 1 }), ''); assert.equal(m.cred[0], c - TIPOS.tanque.c);
  orden(m, 0, { t: 'cancelar', k: 'tanque' }); assert.equal(m.cred[0], c); assert.ok(m.u.some(u => u.b && !u.ve)); assert.ok(foto(m).u.every(([id, , b]) => !b || m.u.find(u => u.id === id).ve));
});
test('misma semilla, misma batalla; sin números rotos', () => {
  const a = crea({ semilla: 5 }), b = crea({ semilla: 5 }); corre(a, 90); corre(b, 90); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.ok(a.u.every(u => Number.isFinite(u.x + u.y + u.vida + u.a)));
});
test('servidor: pasa la orden del móvil al PC, la foto al móvil y no enseña otros archivos', async t => {
  await new Promise(r => servidor.listen(0, '127.0.0.1', r)); const P = servidor.address().port, U = `http://127.0.0.1:${P}`;
  t.after(() => { servidor.closeAllConnections(); servidor.close(); });
  const oye = rol => new Promise(ya => http.get(`${U}/enlace/${rol}`, r => { const c = { txt: '' }; r.setEncoding('utf8').on('data', d => c.txt += d); ya(c); }));
  const llega = async (c, s) => { for (let i = 0; i < 100 && !c.txt.includes(s); i++) await new Promise(r => setTimeout(r, 20)); assert.ok(c.txt.includes(s), s + ' no está en ' + c.txt); };
  const pc = await oye('pc'), mo = await oye('movil'), post = (rol, body) => fetch(`${U}/enlace/${rol}`, { method: 'POST', body });
  await llega(pc, '"moviles":1'); await llega(mo, '"pc":true');
  assert.equal((await post('movil', '{"t":"libre"}')).status, 204); await llega(pc, '{"t":"libre"}'); await post('pc', '{"t":7}'); await llega(mo, '{"t":7}');
  assert.equal((await post('movil', 'no json')).status, 400);
  const crudo = ruta => new Promise(ya => http.get({ host: '127.0.0.1', port: P, path: ruta }, r => { r.resume(); ya(r.statusCode); }));
  for (const x of ['/.git/config', '/server.js', '/mando/servidor.mjs', '/mando/../package.json', '/assets/..%2f.git/config', '/assets/..%5cserver.js', '/%']) assert.ok(await crudo(x) >= 400, x);
  assert.equal(await crudo('/assets/icon/icon-48.png'), 200); assert.equal((await fetch(U + '/assets/sfx/ok.mp3', { headers: { range: 'bytes=0-9' } })).status, 206);
});
