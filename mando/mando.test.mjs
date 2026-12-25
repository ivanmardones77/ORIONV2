// node --test mando/
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { createHash } from 'node:crypto'; import { qr } from './qr.js';
import { trazo, dentro, CERCO, CADENA, OCIO, ocio, alCierre, queda, crea, paso, orden, foto, viva, precio, blindada, mira, premio, ocurre, galones, choque, disputado, linea, territorio, tropa, ala, salta, tramo, enFuria, SALTO, FURIA, RAYO, OLA, REFUERZO, duelo, TIPOS, MAPAS, FRENTES, ANCHO, PREMIO, PASO } from './sim.js'; import { servidor } from './servidor.mjs'; import { PASOS, creaGuia, avanza, anota } from './guia.js';
const corre = (m, s) => { for (let i = 0; i < s / PASO; i++) paso(m); };
const mias = (m, f, e) => m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v && (e === undefined || u.e === e));

test('el As busca a ORION, hay un solo duelo y el resultado derriba a uno, a otro o a nadie', () => {
  const llega = semilla => { const m = crea({ dif: 1, semilla }); for (let i = 0; i < 200 / PASO && m.duelo < 2; i++) paso(m); return m; };
  for (const [r, propio, suyo] of [[true, 1, 0], [false, 0, 1], [null, 1, 1]]) {
    const m = llega(5); assert.equal(m.duelo, 2); assert.equal(m.sucesos.filter(s => s.k === 'duelo').length, 1); duelo(m, r);
    assert.deepEqual([0, 1].map(b => +(viva(m, b, 'as')?.vida > 0)), [propio, suyo]); assert.equal(m.vuelve > 0, r === false); const vida = m.u.map(u => u.vida); duelo(m, true); duelo(m, false); assert.deepEqual(m.u.map(u => u.vida), vida);
    m.sucesos.length = 0; corre(m, 60); assert.equal(m.duelo, 3); assert.ok(!m.sucesos.some(s => s.k === 'duelo'));
  }
});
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
  const m = crea(), us = mias(m, 't'), torre = m.u.find(u => !u.b && u.f === 't' && u.k === 'torre'), [rx, ry] = MAPAS[0].t.rocas[6]; m.u = m.u.filter(u => !u.b || !TIPOS[u.k].v); m.cred[1] = -1e6;
  orden(m, 0, { t: 'atacar', ids: us.slice(0, 1).map(u => u.id), f: 't', x: torre.x, y: torre.y }); orden(m, 0, { t: 'defender', ids: us.slice(1, 2).map(u => u.id), f: 't', x: rx, y: ry });
  corre(m, 22); assert.equal(us[0].dx === null || !us[0].ord, true); assert.equal(us[1].dx, null); assert.equal(us[1].ord, 'defender');
});
test('la base está blindada hasta que cae su nave capital, y su caída gana la batalla', () => {
  const m = crea(), base = viva(m, 1, 'base'), pum = () => { m.misiles.push({ b: 0, f: 't', x: base.x, y: base.y, r: 200, t: 0 }); paso(m); };
  pum(); assert.equal(base.vida, TIPOS.base.vida);
  viva(m, 1, 'capital').vida = 0; paso(m); pum(); assert.ok(base.vida < TIPOS.base.vida);
  for (let i = 0; i < 12; i++) pum(); assert.equal(m.fin, 'victoria'); assert.notEqual(orden(m, 0, { t: 'auto', si: 1 }), '');
});
test('el misil pide el silo, gasta energía y avisa 4 s antes', () => {
  const m = crea(), o = { t: 'poder', k: 'misil', f: 't', x: 1600, y: 1000 }; m.ener[0] = 100;
  m.p.find(p => p.rol === 'radar').b = 0; assert.match(orden(m, 0, o), /silo/); m.p.find(p => p.rol === 'silo').b = 0; assert.equal(orden(m, 0, o), ''); assert.equal(m.ener[0], 40); assert.equal(m.misiles.length, 1);
  assert.equal(orden(m, 0, o), 'Recargando'); corre(m, 4.1); assert.equal(m.misiles.length, 0);
});
test('fabricar cobra, cancelar devuelve y la foto no chiva enemigos ocultos', () => {
  const m = crea(); m.auto = false; const c = m.cred[0]; assert.equal(orden(m, 0, { t: 'producir', k: 'tanque', e: 1 }), ''); assert.equal(m.cred[0], c - TIPOS.tanque.c);
  orden(m, 0, { t: 'cancelar', k: 'tanque' }); assert.equal(m.cred[0], c); assert.ok(m.u.some(u => u.b && !u.ve)); assert.ok(foto(m).u.every(([id, , b]) => !b || m.u.find(u => u.id === id).ve));
});
test('esquivar a tiempo salva a la escuadra, no hacerlo la castiga, y luego cada uno vuelve a su orden', () => {
  const prueba = esquiva => {
    const m = crea(), us = mias(m, 't', 0); m.u = m.u.filter(u => us.includes(u) || !TIPOS[u.k].v); m.cred = [-1e6, -1e6]; us.forEach((u, i) => { u.x = 1000 + i * 10; u.y = 1600; });
    orden(m, 0, { t: 'defender', ids: us.map(u => u.id), f: 't', x: 1030, y: 1600 }); m.p.find(p => p.rol === 'silo').b = 1; m.ener[1] = 100; assert.equal(orden(m, 1, { t: 'poder', k: 'misil', f: 't', x: 1030, y: 1600 }), '');
    corre(m, 1); if (esquiva) assert.equal(orden(m, 0, { t: 'esquivar' }), ''); m.radio.length = 0; corre(m, 3.2); const parte = m.radio.find(r => r.golpe !== undefined).txt, vivos = us.filter(u => u.vida > 0); corre(m, 12); return { m, us, vivos, parte };
  };
  const si = prueba(true), no = prueba(false);
  assert.equal(si.vivos.length, si.us.length); assert.ok(si.us.filter(u => u.vida === TIPOS[u.k].vida).length >= si.us.length - 2); assert.match(si.parte, /esquivado/i); assert.ok(si.us.every(u => u.ord === 'defender' && Math.hypot(u.x - 1030, u.y - 1600) < 260));
  assert.ok(no.vivos.length < no.us.length); assert.match(no.parte, /cuesta/); assert.equal(orden(si.m, 0, { t: 'esquivar' }), 'Nadie en peligro');
});
test('último asalto: refuerzos, escudo caído 75 s y solo después bombardea la flota', () => {
  const m = crea(), mia = viva(m, 0, 'base'), suya = viva(m, 1, 'base'); m.cred = [-1e6, -1e6]; assert.ok(blindada(m, mia)); const antes = m.u.filter(u => u.b && u.f === 't').length;
  m.p.find(p => p.rol === 'silo').b = 0; m.ener[0] = 100; const c = viva(m, 1, 'capital'); c.vida = 10; orden(m, 0, { t: 'poder', k: 'misil', f: 'o', x: c.x, y: c.y }); m.misiles[0].t = 0; paso(m); paso(m);
  assert.ok(!blindada(m, mia)); assert.equal(foto(m).asa[0], 1); assert.equal(m.u.filter(u => u.b && u.f === 't').length, antes + 26);
  m.u = m.u.filter(u => u.f === 'o' || !TIPOS[u.k].v); corre(m, 60); assert.equal(suya.vida, TIPOS.base.vida); corre(m, 20); assert.ok(blindada(m, mia)); assert.ok(suya.vida < TIPOS.base.vida); assert.equal(foto(m).asa, null);
});
test('ninguna batalla dura para siempre', () => {
  const m = crea(); m.cred = [-1e9, -1e9]; m.u = m.u.filter(u => u.k === 'capital' || u.k === 'base'); m.t = 899; corre(m, 500); assert.ok(!viva(m, 0, 'capital') && !viva(m, 1, 'capital'));
});
test('ORION carga, no sufre mientras atraviesa, recarga y vuelve si cae', () => {
  const m = crea(), o = viva(m, 0, 'as'), v = m.u.find(u => u.b && u.k === 'caza'); m.auto = false; assert.match(orden(m, 0, { t: 'producir', k: 'as' }), /sola/); assert.match(orden(m, 0, { t: 'carga', f: 't', x: 9, y: 9 }), /órbita/);
  v.x = o.x + 400; v.y = o.y; const x0 = o.x; assert.equal(orden(m, 0, { t: 'carga', f: 'o', x: o.x + 800, y: o.y }), ''); corre(m, .7); assert.ok(v.vida <= 0); assert.ok(o.x > x0 + 700); assert.equal(o.vida, TIPOS.as.vida); assert.equal(orden(m, 0, { t: 'carga', f: 'o', x: 0, y: 0 }), 'ORION recarga');
  o.vida = 0; m.u = m.u.filter(u => u !== o); m.vuelve = m.t + 1; corre(m, 2); assert.ok(viva(m, 0, 'as'));
});
const as = (m, x, y) => { const u = { ...m.u.find(u => u.b && u.k === 'caza'), id: 7777, k: 'as', x, y, vida: TIPOS.as.vida, dx: null }; m.u.push(u); return u; };
test('el As del Coro avisa, se le esquiva y el PEM lo para', () => {
  const prueba = que => {
    const m = crea(); m.cred = [-1e6, -1e6]; m.u = m.u.filter(u => !u.b || !TIPOS[u.k].v || u.k === 'caza').filter((u, i, l) => !u.b || u.k !== 'caza' || l.findIndex(v => v.b && v.k === 'caza') === i); const a = as(m, 1500, 1250), us = mias(m, 'o').filter(u => u.k !== 'as'); m.u = m.u.filter(u => !(u.b && u.k === 'caza')); us.forEach((u, i) => { u.x = 1200 - i * 60; u.y = 1250; u.vida = Math.min(u.vida, 20); u.dx = null; u.ord = 'defender'; u.hx = u.x; u.hy = u.y; }); mira(m); m.ener[0] = 100;
    assert.equal(orden(m, 1, { t: 'carga', f: 'o', x: 700, y: 1250 }), ''); assert.ok(foto(m).car); assert.match(m.radio.at(-1).txt, /Esquiva/); corre(m, .3);
    if (que === 'esquiva') assert.equal(orden(m, 0, { t: 'esquivar' }), ''); if (que === 'pem') assert.equal(orden(m, 0, { t: 'poder', k: 'pem', f: 'o', x: a.x, y: a.y }), ''); corre(m, 2.4); return us.filter(u => u.vida <= 0).length;
  };
  const nada = prueba('nada'); assert.ok(nada >= 3); assert.ok(prueba('esquiva') < nada / 2); assert.equal(prueba('pem'), 0);
});
test('el Coro marca, desiste a los 20 s y su combo deja escapar a quien esquiva pronto', () => {
  const m = crea(), o = viva(m, 0, 'as'); m.cred = [-1e6, -1e6]; o.vida = 1e6; o.ve = true; assert.equal(orden(m, 1, { t: 'marcar', id: o.id }), ''); assert.equal(foto(m).pre, o.id); o.ve = true; corre(m, 21); assert.equal(m.marca[1], null);
  const n = crea(), us = mias(n, 't'); n.cred = [-1e6, -1e6]; n.p.find(p => p.rol === 'silo').b = 1; n.ener[1] = 100; us.forEach((u, i) => { u.x = 1000 + i * 8; u.y = 1650; }); orden(n, 1, { t: 'poder', k: 'misil', f: 't', x: 1070, y: 1650, combo: true }); assert.match(n.radio.at(-1).txt, /Combo/); corre(n, .5); orden(n, 0, { t: 'esquivar' }); corre(n, 3.8); assert.ok(us.filter(u => u.vida > 0).length >= us.length - 1); assert.ok(n.ener[1] < 20);
});
test('la guía enseña las siete cosas, con simulacro de misil, y acaba', () => {
  const m = crea({ dif: 0 }), g = creaGuia(); assert.equal(avanza(g, m), false); assert.equal(g.paso.id, 'mandar');
  assert.ok(anota(g, m, { t: 'atacar' })); avanza(g, m); assert.equal(g.paso.id, 'silo'); m.p.find(p => p.rol === 'silo').b = 0; m.t = 71; avanza(g, m); assert.ok(m.misiles.some(z => z.b)); avanza(g, m); assert.equal(g.paso.id, 'esquivar');
  anota(g, m, { t: 'esquivar' }); m.misiles.length = 0; for (const o of [{ t: 'carga' }, { t: 'marcar' }, { t: 'poder', k: 'misil', f: 'o', x: 9, y: 9 }]) anota(g, m, o); assert.ok(!g.hechos.has('combo')); m.misiles.push({ b: 0, f: 'o', x: 100, y: 100, t: 3 }); anota(g, m, { t: 'poder', k: 'pem', f: 'o', x: 120, y: 100 }); anota(g, m, { t: 'cerco' }); assert.equal(avanza(g, m), true); assert.equal(g.hechos.size, PASOS.length);
});
test('el resumen cuenta los derribos de cada escuadra y la medalla', () => {
  const m = crea({ dif: 0, semilla: 2 }); corre(m, 240); assert.ok(Object.values(m.hitos.esc).reduce((a, n) => a + n, 0) > 0); const n = crea(); n.fin = 'victoria'; assert.deepEqual(premio(n), [true, true, true]); n.hitos.caida = 1; viva(n, 0, 'base').vida = 100; assert.deepEqual(foto(n).pri, [true, false, false]);
});
test('los tres mapas son justos y nada tapa un punto ni una base', () => {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const M of MAPAS) for (const f of FRENTES) {
    const { casas, puntos, rocas } = M[f]; for (const [x, y, rol] of puntos) if (rol === 'silo' || rol === 'reactor') assert.ok(Math.abs(d([x, y], casas[0]) - d([x, y], casas[1])) < 1, M.n + rol);
    for (const k of rocas) for (const j of rocas) if (k !== j) assert.ok(d(k, j) > k[2] + j[2] + 70, `${M.n} ${f}: entre ${k} y ${j} no cabe un tanque`);
    for (const k of rocas) { for (const p of puntos) assert.ok(d(k, p) > k[2] + 110, `${M.n} ${f} roca ${k} en ${p}`); for (const c of casas) assert.ok(d(k, c) > k[2] + 230, `${M.n} ${f} roca ${k} en la base`); }
  }
  for (const mapa of [0, 1, 2]) { const m = crea({ mapa, semilla: 3 }); corre(m, 150); assert.ok(m.p.some(p => p.b >= 0), 'nadie captura en ' + MAPAS[mapa].n); assert.equal(foto(m).map, mapa); }
});
test('el Coro esquiva en Difícil, no en Fácil, y el PEM lo clava', () => {
  const tira = (dif, pem) => { let n = 0; for (let semilla = 1; semilla < 9; semilla++) { const m = crea({ dif, semilla }), us = m.u.filter(u => u.b && u.k === 'tanque'); m.cred = [-1e6, -1e6]; m.prox = 1e9; m.u = m.u.filter(u => u.b ? us.includes(u) || !TIPOS[u.k].v : !TIPOS[u.k].v); m.p.find(p => p.rol === 'silo').b = 0; m.ener[0] = 100; us.forEach((u, i) => { u.x = 1550 + i * 9; u.y = 1650; u.vida = 50; u.ord = 'defender'; u.hx = u.x; u.hy = u.y; });
    if (pem) orden(m, 0, { t: 'poder', k: 'pem', f: 't', x: 1600, y: 1650 }); orden(m, 0, { t: 'poder', k: 'misil', f: 't', x: 1600, y: 1650 }); corre(m, 4.2); n += us.filter(u => u.vida <= 0).length; } return n; };
  const facil = tira(0), dificil = tira(2); assert.equal(facil, 96); assert.ok(dificil < 36, 'caen ' + dificil); assert.equal(tira(2, true), 96);
});
test('sucesos: el convoy paga, la nave a la deriva se suma y la tormenta ciega un rato', () => {
  const pon = (k, f, b) => { const m = crea(); m.cred = [0, 0]; m.auto = false; m.u = m.u.filter(u => !TIPOS[u.k].v || u.f === f && u.b === b); ocurre(m, k); m.u.filter(u => TIPOS[u.k].v).forEach((u, i) => { u.x = m.ev.x + i * 30 - 60; u.y = m.ev.y + 40; u.dx = null; }); return m; };
  const a = pon('convoy', 't', 0); corre(a, 7); assert.equal(a.ev, null); assert.ok(a.cred[0] > PREMIO && a.cred[1] < PREMIO); assert.ok(a.prox > a.t + 60);
  const n = m => m.u.filter(u => u.b && u.k === 'crucero').length, c = pon('deriva', 'o', 1), n0 = n(c); corre(c, 7); assert.equal(n(c), n0 + 1); assert.match(c.radio.map(r => r.txt).join(), /Coro se queda con la nave/);
  const t = crea(), v = t.u.find(u => u.b && u.k === 'tanque'), o = t.u.find(u => !u.b && u.k === 'tanque'); t.u = t.u.filter(u => !TIPOS[u.k].v || u === v || u === o); o.x = 1400; o.y = 1000; v.x = 1750; v.y = 1000; mira(t); assert.ok(v.ve); ocurre(t, 'tormenta'); mira(t); assert.ok(!v.ve); corre(t, 31); assert.equal(t.ev, null);
});
test('veteranía: los derribos dan galones, las bajas los quitan y perder la escuadra los borra', () => {
  const m = crea(), us = mias(m, 't', 0), malo = m.u.find(u => u.b && u.k === 'tanque'); m.cred = [-1e6, -1e6]; m.vet.t0.n = 9; malo.vida = 1; malo.ve = true; m.u = m.u.filter(u => !u.b || u === malo || !TIPOS[u.k].v); us.forEach(u => { u.x = 1000; u.y = 1500 + u.id; }); malo.x = 1100; malo.y = 1500; m.u = m.u.filter(u => u.b || us.includes(u) || !TIPOS[u.k].v); corre(m, 3);
  assert.equal(m.vet.t0.n, 10); assert.equal(galones(m, us[0]), 1); assert.equal(foto(m).gal.t0, 1); assert.match(m.radio.map(r => r.txt).join(), /Charlie gana su primer galón/);
  const caza = () => { m.misiles.push({ b: 1, f: 't', x: us[0].x, y: us[0].y, r: 900, t: 0 }); us.forEach(u => { u.vida = Math.min(u.vida, 40); }); paso(m); }; caza(); assert.equal(m.vet.t0.n, 0); assert.match(m.radio.map(r => r.txt).join(), /perdido a Charlie entera/);
});
test('PEM y misil hacen combo', () => {
  const golpe = pem => { const m = crea(), c = viva(m, 1, 'capital'); m.p.find(p => p.rol === 'silo').b = 0; m.ener[0] = 100; if (pem) orden(m, 0, { t: 'poder', k: 'pem', f: 'o', x: c.x, y: c.y }); orden(m, 0, { t: 'poder', k: 'misil', f: 'o', x: c.x, y: c.y }); m.misiles[0].t = 0; paso(m); return TIPOS.capital.vida - c.vida; };
  assert.ok(golpe(true) > golpe(false) * 1.5);
});
test('marcar: las dos escuadras siguen al objetivo y quedan libres al caer', () => {
  const m = crea(), v = m.u.find(u => u.b && u.k === 'tanque'), us = mias(m, 't'); m.cred = [-1e6, -1e6]; m.u = m.u.filter(u => !u.b || u === v || !TIPOS[u.k].v); assert.match(orden(m, 0, { t: 'marcar', id: v.id }), /vista/); assert.match(orden(m, 0, { t: 'marcar', id: 'x' }), /vista/);
  v.x = 1000; v.y = 1450; v.vida = 1e4; mira(m); assert.equal(orden(m, 0, { t: 'marcar', id: v.id }), ''); assert.ok(us.every(u => u.marca === v.id)); corre(m, 8); const d = () => Math.min(...us.map(u => Math.hypot(u.x - v.x, u.y - v.y))); assert.ok(d() < 300); assert.equal(foto(m).mar, v.id);
  v.vida = 1; corre(m, 3); assert.equal(m.marca[0], null); assert.ok(us.filter(u => u.vida > 0).every(u => !u.marca && !u.ord));
});
test('la órbita ganada acaba con la base: no hay tablas', () => {
  const m = crea(), base = viva(m, 1, 'base'); m.cred = [-1e6, -1e6]; m.u = m.u.filter(u => u.f === 'o' ? !u.b : !TIPOS[u.k].v); corre(m, 10); assert.ok(base.vida < TIPOS.base.vida); m.u.push(...m.u.filter(u => u.k === 'fragata').map((u, i) => ({ ...u, id: 9000 + i }))); corre(m, 900); assert.equal(m.fin, 'victoria');
});
test('la orden deja una línea hasta su destino', () => {
  const m = crea(); orden(m, 0, { t: 'atacar', ids: mias(m, 'o', 1).map(u => u.id), f: 'o', x: 1600, y: 900 }); const [r] = foto(m).rum; assert.deepEqual([r[0], r[1], r[6]], ['o', 1, 'atacar']); assert.ok(Math.hypot(r[4] - 1600, r[5] - 900) < 60);
});
test('cada punto cumple su función y cancelar no regala créditos', () => {
  const m = crea(); m.auto = false; const c = m.cred[0] = 1000, taller = m.p.find(p => p.rol === 'taller'); orden(m, 0, { t: 'producir', k: 'tanque' }); taller.b = 0; assert.equal(precio(m, 0, 'tanque'), 140); assert.equal(precio(m, 0, 'fragata'), TIPOS.fragata.c);
  orden(m, 0, { t: 'producir', k: 'tanque' }); assert.equal(m.cred[0], c - 340); taller.b = -1; orden(m, 0, { t: 'cancelar', k: 'tanque' }); orden(m, 0, { t: 'cancelar', k: 'tanque' }); assert.equal(m.cred[0], c);
  const n = crea(), e = n.ener[0]; n.p.find(p => p.rol === 'reactor').b = 0; const k = crea(); corre(n, 5); corre(k, 5); assert.ok(n.ener[0] - e > 1.8 * (k.ener[0] - e));
});
test('el misil cuenta sus bajas', () => {
  const m = crea(), t = m.u.filter(u => u.b && u.k === 'tanque'); m.p.find(p => p.rol === 'silo').b = 0; m.ener[0] = 100; t.forEach((u, i) => { u.x = 1610 + i * 9; u.y = 1700; u.vida = 15; u.dx = null; });
  orden(m, 0, { t: 'poder', k: 'misil', f: 't', x: 1660, y: 1700 }); m.misiles[0].t = 0; m.radio.length = 0; paso(m); const r = m.radio.find(r => r.golpe); assert.equal(r.golpe, t.length); assert.match(r.txt, new RegExp(`${t.length} bajas: ${t.length} × Tanque`));
});
test('pelotones y oleadas: una compra trae un grupo y las dos oleadas van al mismo sitio', () => {
  const m = crea({ semilla: 4 }); m.auto = false; m.cred = [1000, 0]; m.ola = 1e9; const n = tropa(m, 0, 't'); orden(m, 0, { t: 'producir', k: 'tanque', e: 0 }); corre(m, TIPOS.tanque.t + .2); assert.equal(tropa(m, 0, 't'), n + TIPOS.tanque.grupo);
  const w = crea({ semilla: 4 }); w.auto = false; w.cola[1] = { o: [], t: [] }; w.cred = [0, 0]; const id = w.id; w.t = w.ola; paso(w); const l = w.u.filter(u => u.id >= id); for (const f of FRENTES) { const [a, b] = [0, 1].map(q => l.filter(u => u.f === f && u.b === q)); assert.ok(a.length); assert.ok(b.length - a.length <= Math.ceil(REFUERZO[w.dif])); assert.ok(Math.hypot(a[0].hx - b[0].hx, a[0].hy - b[0].hy) < 200); } assert.ok(w.ola > w.t + OLA - 1);
});
test('la cámara encuentra el choque con los dos bandos y no delata a los ocultos; la línea del frente se mueve', () => {
  const m = crea(); assert.equal(choque(m, 't'), null); const a = m.u.filter(u => !u.b && u.k === 'tanque'), b = m.u.filter(u => u.b && u.k === 'tanque'), antes = territorio('t', m); a.forEach((u, i) => { u.x = 1300; u.y = 900 + i * 20; }); b.forEach((u, i) => { u.x = 1600; u.y = 900 + i * 20; }); mira(m);
  const z = choque(m, 't'); assert.ok(z.x > 1300 && z.x < 1600 && Math.abs(z.y - 1010) < 40); assert.ok(z.l >= 150); b.forEach(u => { u.ve = false; }); assert.equal(choque(m, 't'), null);
  assert.ok(Math.abs(antes.parte - .5) < .12, 'parte ' + antes.parte); assert.ok(antes.s.length > 10); m.p.filter(p => p.f === 't').forEach(p => { p.b = 0; }); assert.ok(territorio('t', m).parte > antes.parte + .1); assert.ok(disputado(m, 't'));
  assert.deepEqual(linea([]).s, []);
});
test('la flota vuela en ala: nadie encima de nadie y las grandes detrás', () => {
  const ks = [...Array(18).fill('caza'), ...Array(5).fill('fragata'), 'crucero', 'crucero', 'acorazado'], l = ala(ks, 0); assert.equal(l.length, ks.length);
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(l[i][0] - l[j][0], l[i][1] - l[j][1]) > (TIPOS[ks[i]].r + TIPOS[ks[j]].r) * .85, `${ks[i]} ${i} sobre ${ks[j]} ${j}`);
  assert.ok(l.at(-1)[0] < Math.min(...l.slice(0, 18).map(p => p[0]))); assert.ok(Math.abs(l.reduce((s, p) => s + p[0], 0)) < 1e-6); assert.equal(ala(['as'], 1).length, 1);
});
test('por salto llega media flota de cada bando, con aviso, y nadie salta sin su nave capital', () => {
  const m = crea({ semilla: 3 }); m.cred = [0, 0]; m.auto = false; m.ola = 1e9; m.t = m.salto - 5; corre(m, 1.5); assert.match(m.radio.map(r => r.txt).join(), /salto/); const n = [0, 1].map(b => tropa(m, b, 'o')); corre(m, 6); for (const b of [0, 1]) assert.ok(tropa(m, b, 'o') > n[b] + 12, `bando ${b}: ${tropa(m, b, 'o') - n[b]}`); assert.ok(viva(m, 0, 'acorazado') && viva(m, 1, 'acorazado')); assert.ok(m.salto > m.t + SALTO - 10);
  const s = crea(); s.cred = [-1e6, -1e6]; s.u = s.u.filter(u => !(u.k === 'capital' && u.b)); s.t = s.salto; const a = tropa(s, 1, 'o'); corre(s, 4); assert.ok(tropa(s, 1, 'o') <= a);
  const l = crea(); salta(l, 0, 1600, 1000, Array(900).fill('caza')); corre(l, .1); assert.ok(l.llegan.length + tropa(l, 0, 'o') < 140);
});
test('ofensiva: todas las escuadras a la vez, más daño un rato y después a esperar', () => {
  const m = crea(); assert.match(orden(m, 0, { t: 'ofensiva' }), /reorganizan/); m.t = 91; assert.equal(orden(m, 0, { t: 'ofensiva' }), ''); assert.ok(mias(m, 'o').concat(mias(m, 't')).every(u => u.ord === 'atacar' && u.dx !== null)); assert.ok(enFuria(m, 0) && !enFuria(m, 1)); assert.match(orden(m, 0, { t: 'ofensiva' }), /reorganizan/); assert.equal(foto(m).ofe[0], FURIA.espera); m.t += FURIA.dura; assert.ok(!enFuria(m, 0));
});
const solo = (k, b, x, y) => { const m = crea(); m.cred = [-1e6, -1e6]; m.salto = m.prox = m.ola = 1e9; m.u = m.u.filter(u => !TIPOS[u.k].v); const pon = (k, b, x, y) => { const u = { ...m.u[0], id: m.id++, k, b, f: 'o', x, y, hx: x, hy: y, e: 0, vida: TIPOS[k].vida, dx: null }; m.u.push(u); return u; }; return { m, u: pon(k, b, x, y), pon }; };
test('el acorazado apunta, avisa y su rayo cruza la línea; el PEM lo para y esquivar salva', () => {
  const prueba = que => { const { m, pon } = solo('acorazado', 1, 1850, 1700), us = Array.from({ length: 9 }, (_, i) => pon('caza', 0, 1350 - i * 40, 1700)); us.forEach(u => { u.ord = 'defender'; }); m.ener[0] = 100; mira(m); for (let i = 0; i < 60 && !foto(m).car; i++) paso(m); assert.equal(foto(m).car[5], 1); assert.match(m.radio.map(r => r.txt).join(), /apunta el rayo/); if (que === 'pem') orden(m, 0, { t: 'poder', k: 'pem', f: 'o', x: 1850, y: 1700 }); if (que === 'esquiva') assert.equal(orden(m, 0, { t: 'esquivar' }), ''); for (let i = 0; i < (RAYO.apunta + .1) / PASO; i++) paso(m); return [us.filter(u => u.vida <= 0).length, m.sucesos.some(s => s.k === 'rayo')]; };
  const [n, si] = prueba(''); assert.ok(si && n >= 7, 'caen ' + n); assert.equal(prueba('pem')[1], false); assert.ok(prueba('esquiva')[0] <= 2);
});
test('el portanaves suelta cazas hasta un tope y el kamikaze se estrella y es solo del Coro', () => {
  const a = solo('portanaves', 0, 1000, 1700); a.pon('hospital', 1, 1450, 1700).vida = 1e6; mira(a.m); corre(a.m, 60); const n = a.m.u.filter(u => u.k === 'caza' && !u.b).length; assert.ok(n >= 6 && n <= 9, 'cazas ' + n);
  const k = solo('kami', 1, 1300, 1700), v = k.pon('crucero', 0, 1100, 1700); v.pem = 9; mira(k.m); corre(k.m, 3); assert.ok(k.u.vida <= 0 && v.vida < TIPOS.crucero.vida); const m = crea(); m.cred[0] = 1e4; assert.match(orden(m, 0, { t: 'producir', k: 'kami' }), /no se fabrica/);
});
test('la nave capital se rompe por partes y su onda expansiva alcanza a los de cerca', () => {
  const m = crea(), c = viva(m, 1, 'capital'); m.cred = [-1e6, -1e6]; assert.equal(tramo(c), 0); const golpe = v => { c.vida = v; m.misiles.push({ b: 0, f: 'o', x: c.x, y: c.y, r: 200, t: 0 }); paso(m); }; golpe(TIPOS.capital.vida * 2 / 3 + 9); golpe(TIPOS.capital.vida / 3 + 9); assert.deepEqual(m.sucesos.filter(s => s.k === 'rompe').map(s => s.n), [1, 2]); assert.equal(tramo(c), 2);
  const u = mias(m, 'o').find(u => u.k === 'fragata'); u.x = c.x - 300; u.y = c.y; golpe(1); const x = u.x; paso(m); assert.ok(u.x < x - 50 && u.vida < TIPOS.fragata.vida);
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

test('marcar con ids: solo van las elegidas', () => {
  const m = crea(), v = m.u.find(u => u.b && u.f === 'o' && TIPOS[u.k].v), us = mias(m, 'o', 0); v.ve = true;
  assert.equal(orden(m, 0, { t: 'marcar', id: v.id, ids: us.map(u => u.id) }), ''); assert.ok(us.every(u => u.marca === v.id)); assert.ok(mias(m, 'o', 1).every(u => u.marca !== v.id));
  v.ve = true; assert.match(orden(m, 0, { t: 'marcar', id: v.id, ids: mias(m, 't').map(u => u.id) }), /nadie/);
});

test('QR: el de una dirección ya leída con un lector de verdad no cambia, y lo que no cabe se rechaza', () => {
  assert.equal(createHash('sha1').update(qr('https://ivanmardones77.github.io/ORIONV2/mando/movil.html#0123456789abcdef').flat().join('')).digest('hex'), 'b262b183bf8d672d3c3cb5dfbc89357fea48955a');
  assert.ok(qr('x'.repeat(106))); assert.equal(qr('x'.repeat(107)), null);
});

const corro = (x, y, r, de = 0, a = 6.28, n = 40) => Array.from({ length: n }, (_, i) => [x + Math.cos(de + (a - de) * i / (n - 1)) * r, y + Math.sin(de + (a - de) * i / (n - 1)) * r]);
test('trazo: se cierra un círculo, un lazo o dos arcos; no una recta, un arco suelto ni una ida y vuelta', () => {
  const T = trazo([corro(1000, 1000, 300)]); assert.equal(T.alas.length, 1); assert.ok(dentro(T.poli, 1000, 1000)); assert.ok(!dentro(T.poli, 1400, 1000));
  const lazo = trazo([[[300, 1300], ...corro(1000, 1000, 300, 1.57, 8.2), [500, 1500]]]); assert.ok(lazo && dentro(lazo.poli, 1000, 1000) && !dentro(lazo.poli, 450, 1330)); // la cola del lazo no cuenta
  for (const vuelta of [p => p, p => p.reverse()]) assert.equal(trazo([corro(1000, 1000, 300, 0, 3.1), vuelta(corro(1000, 1000, 300, 0, -3.1))]).alas.length, 2);
  for (const p of [[[100, 100], [2000, 900]], corro(1000, 1000, 400, 0, 3), [[100, 100], [900, 110], [100, 120]], corro(500, 500, 60), [[5, 5]], [[5, 5], [5, 5]]]) assert.equal(trazo([p]), null);
});
const campo = () => { const m = crea(); m.cred = [-1e6, -1e6]; m.ola = m.salto = m.prox = 1e9; m.u = m.u.filter(u => u.f === 'o' && !u.b && u.k !== 'as' || !TIPOS[u.k].v); m.sucesos.length = m.radio.length = 0; return m; };
const malo = (m, k, x, y) => { const u = { ...m.u.find(u => !u.b && u.k === 'caza'), id: m.id++, k, b: 1, x, y, vida: TIPOS[k].vida, vuela: null, pem: 0, dx: null, ve: true, e: 0 }; m.u.push(u); return u; };
const pide = (m, p, e = 0) => orden(m, 0, { t: 'cerco', f: 'o', alas: [{ ids: mias(m, 'o').filter(u => e === 2 || u.e === e).map(u => u.id), p }] });
test('cerco: al cerrarse caen los de dentro y no los de fuera, y la escuadra tiene que recargar', () => {
  const m = campo(), us = Array.from({ length: 8 }, (_, i) => malo(m, 'caza', 1360 + i * 12, 700)), fuera = malo(m, 'caza', 2600, 1700); for (const u of us) u.pem = 60; fuera.pem = 60; const antes = m.ener[0];
  assert.equal(pide(m, corro(1400, 700, 300)), ''); assert.match(pide(m, corro(1400, 700, 300)), /recarga|seis/); assert.equal(foto(m).cer.length, 1); assert.equal(foto(m).est[0], -1); let n = -1;
  for (let i = 0; i < 9 / PASO && m.cercos.length; i++) { paso(m); for (const s of m.sucesos) if (s.k === 'cerco') n = s.n; m.sucesos.length = 0; }
  assert.equal(n, 8); assert.equal(m.hitos.cerco, 8); assert.ok(m.ener[0] >= antes + 8 * CERCO.ener - 1e-6); assert.ok(m.u.includes(fuera)); assert.ok(m.u.every(u => !u.vuela)); assert.ok(foto(m).est[0] <= CADENA.espera); assert.equal(foto(m).cad[0], 1); assert.equal(foto(m).est[1], 0);
});
test('cerco: una nave grande corta la estela, pero no si está apagada; con las dos escuadras sale en pinza', () => {
  const prueba = pem => { const m = campo(), c = malo(m, 'crucero', 1700, 700); c.pem = pem; c.vida = 1e6; assert.equal(pide(m, corro(1400, 700, 300), 2), ''); assert.equal(m.cercos[0].alas.length, 2); const ks = []; for (let i = 0; i < 9 / PASO && m.cercos.length; i++) { if (!pem) { c.x = 1700; c.y = 700; } paso(m); ks.push(...m.sucesos.map(s => s.k)); m.sucesos.length = 0; } return [ks.includes('corte'), ks.includes('cerco')]; };
  assert.deepEqual(prueba(0), [true, false]); assert.deepEqual(prueba(60), [false, true]);
});
test('cerco: las órdenes raras se rechazan sin tocar nada', () => {
  const m = crea(), antes = JSON.stringify(m), ids = mias(m, 'o', 0).map(u => u.id), p = corro(1400, 700, 300);
  for (const o of [{ f: 't', alas: [{ ids, p }] }, { f: 'o' }, { f: 'o', alas: [] }, { f: 'o', alas: [null] }, { f: 'o', alas: [{ ids, p: [[1, 2], ['a', 3]] }] }, { f: 'o', alas: [{ ids, p: Array(999).fill([1, 1]) }] }, { f: 'o', alas: [{ ids: 'x', p }] }, { f: 'o', alas: [{ ids: [], p }] }, { f: 'o', alas: [{ ids, p: p.slice(0, 9) }] }]) assert.notEqual(orden(m, 0, { t: 'cerco', ...o }), '');
  assert.equal(JSON.stringify(m), antes);
});
// abre un cerco sobre «n» cazas apagados y lo deja correr (nadie los derriba antes del cierre); toca cuando falten «toque» segundos
const cierra = (m, n, e = 0, toque = null, k = 'caza') => { const us = Array.from({ length: n }, (_, i) => malo(m, k, 1330 + i * 20, 700)); for (const u of us) u.pem = 60; assert.equal(pide(m, corro(1400, 700, 300), e), ''); let r = null, dicho = null; for (let i = 0; i < 9 / PASO && m.cercos.length; i++) { if (!m.cercos[0].presa) for (const u of us) u.vida = TIPOS[k].vida; paso(m); if (toque !== null && dicho === null && m.cercos[0] && queda(m.cercos[0]) <= toque) dicho = orden(m, 0, { t: 'remate' }); r = m.sucesos.find(s => s.k === 'cerco') || r; m.sucesos.length = 0; } return { ...r, dicho, us }; };
test('cadena: cada cerco con bajas vale más, recarga pronto, acerca la Ofensiva y se pierde con el tiempo o si la cortan', () => {
  const m = campo(); m.espera[0].ofensiva = m.t + 90; assert.equal(cierra(m, 5, 0).por, 1); assert.equal(m.cadena.n, 1); const o = m.espera[0].ofensiva; assert.equal(cierra(m, 5, 1).por, 2); assert.equal(m.cadena.n, 2); assert.equal(m.hitos.cadena, 2); assert.ok(m.espera[0].ofensiva <= o - 2 * CADENA.ofensiva + 1e-6);
  const ks = []; for (let i = 0; i < (CADENA.dura + 1) / PASO; i++) { paso(m); ks.push(...m.sucesos.filter(s => s.k === 'cadena').map(s => [s.n, s.bajas])); m.sucesos.length = 0; } assert.deepEqual(ks, [[2, 10]]); assert.equal(m.cadena.n, 0); assert.equal(foto(m).cad, null);
  const z = campo(); cierra(z, 5, 0); const c = malo(z, 'crucero', 1700, 700); c.vida = 1e6; assert.equal(pide(z, corro(1400, 700, 300), 1), ''); for (let i = 0; i < 9 / PASO && z.cercos.length; i++) { c.x = 1700; c.y = 700; paso(z); } assert.equal(z.cadena.n, 0);
  const p = campo(); cierra(p, 2, 0); assert.equal(p.cadena.n, 0); assert.ok(foto(p).est[0] > CADENA.espera); // con pocas bajas no hay eslabón
});
test('remate: solo cerca del cierre, una vez por cerco, y en su punto tumba lo que un cerco normal deja vivo', () => {
  const m = campo(); assert.notEqual(orden(m, 0, { t: 'remate' }), ''); const caeCon = t => { const m = campo(), r = cierra(m, 3, 0, t, 'crucero'); return r; };
  // los cruceros están dentro, lejos del trazo: con uno normal aguantan
  const mal = caeCon(CERCO.toque - .05), bien = caeCon(CERCO.ya - .1), tarde = caeCon(-CERCO.cae / 2); assert.deepEqual([mal.dicho, bien.dicho, tarde.dicho], ['', '', '']); assert.deepEqual([mal.perfecto, bien.perfecto, tarde.perfecto], [false, true, true]); assert.equal(mal.n, 0); const vida = r => r.us[0].vida; assert.ok(vida(bien) < vida(mal));
  const u = campo(); cierra(u, 3); assert.equal(pide(u, corro(1400, 700, 300), 1), ''); while (!alCierre(u)) paso(u); assert.equal(orden(u, 0, { t: 'remate' }), ''); assert.notEqual(orden(u, 0, { t: 'remate' }), '');
});
test('en Fácil el Coro aprieta si nadie manda, y afloja con una orden', () => {
  const m = crea({ dif: 0 }); m.t = OCIO.desde + OCIO.sube; assert.equal(ocio(m), 1); orden(m, 0, { t: 'auto', si: true }); assert.equal(ocio(m), 1); orden(m, 0, { t: 'libre', ids: [] }); assert.equal(ocio(m), 0); const n = crea({ dif: 1 }); n.t = 500; assert.equal(ocio(n), 0);
});
