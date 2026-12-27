// El Contraataque: tras las oleadas, dos ejércitos y dos bases. Sin pantalla; mismas medidas y mismo dedo que torres.js y sim.js.
// Tú no eliges tropas una a una: dibujas flechas, mantienes para que dispare la flota y decides qué fabrica la base.
import { CARGA, JUSTO, DIF, blanca, tope, fuerza, azar, cuantos, ev, gasta, sube, r2 } from './sim.js';
import { SECTORES, TORRES } from './torres.js';
export const MUNDO = { u0: -1850, u1: 950, v: 750 }, CASA = [[800, 0], [-1560, 0]], INTRO = 3.6, COGE = 330, ORBITAL = 6, PILOTO = 20, CAIDA = 5; // COGE: a quién se lleva una flecha · CAIDA: vuelo de la superarma del Coro
const SUPER = [75, 80], FABRICA = 8.5, TOPE = [60, 80], TOMA = 200, NIVEL = [1, 1.9, 3.3];
// lote: cuántos salen de cada vez · gana: a quién le hace el doble · muro: contra la fortaleza
export const TROPA = {
  tanque: { n: 'Blindados', s: 'Ganan a los mechas', lote: 5, vida: 125, vel: 92, al: 235, dano: 13, cad: 1, gana: 'mecha', r: 34, muro: 1.5 },
  mecha: { n: 'Mechas', s: 'Ganan a los cazas', lote: 4, vida: 170, vel: 84, al: 205, dano: 8, cad: .5, gana: 'caza', r: 40, muro: 1 },
  caza: { n: 'Cazas', s: 'Ganan a los blindados', lote: 6, vida: 62, vel: 185, al: 175, dano: 6, cad: .5, gana: 'tanque', r: 28, muro: .6, aire: true },
};
export const CLASES = Object.keys(TROPA);
export const PUNTOS = [['silo', 250, 560, 0], ['silo', -1010, -560, 1], ['reactor', -380, -540, -1], ['taller', -380, 540, -1]]; // el silo carga la superarma de quien lo tenga, y el del Coro además blinda su muralla
export const FORTALEZA = [...[-275, 0, 275].map(v => ['muralla', -1165, v, 60, 12000]), ...[[-1370, -110], [-1370, 110], [-1500, -275], [-1500, 275]].map(p => ['torreta', ...p, 55, 7500]), ['nucleo', ...CASA[1], 190, 46000]];
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), lejos = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);

export function crea({ n = 0, dif = 1, ref = [], vida = 100, semilla = 1, torres = [] } = {}) {
  const m = { gu: true, n, dif, ref, s: semilla >>> 0 || 1, t: 0, vida, escudo: 0, alto: false, altoT: 9, sinEsc: 0, carga: null, atasco: 0, racha: 0, mejor: 0, golpes: 0, perfectos: 0, bajas: 0, caidos: 0, fase: 'lucha', ev: [], id: 1,
    u: [], e: FORTALEZA.map(([k, u, v, r, max], i) => ({ id: -1 - i, k, u, v, r, b: 1, vida: max * DIF[dif].vida, max: max * DIF[dif].vida, t: 0, tiro: 9, o: null })), casa: { id: -20, casa: true, u: CASA[0][0], v: 0, r: 150, b: 0, vida: 1 }, orion: null, orionYa: false,
    p: PUNTOS.map(([k, u, v, b]) => ({ k, u, v, b, c: b < 0 ? 0 : b ? -1 : 1 })), col: 0, sig: 1, fab: [3, 5], arma: [0, .35], caen: [], va: [], turno: 0, roja: null, plan: 9, pinza: 0, orb: 0, ultDano: -9, final: false, torres: SECTORES[n].huecos.map(() => null) };
  m.escudo = tope(m); torres.forEach(([k, niv, i], j) => { m.torres[i ?? j] = { k: Object.keys(TORRES)[k], niv, t: 0, tiro: 9, obj: 0 }; });
  for (const k of CLASES) { lote(m, 0, k); lote(m, 1, k); lote(m, 1, k, m.p[1]); } m.ev = []; return m;
}
const suyas = (m, b) => m.u.filter(x => x.b === b && x.vida > 0), tiene = (m, b, k) => m.p.filter(p => p.k === k && p.b === b).length;
export const brecha = m => m.e.some(e => e.k === 'muralla' && e.vida <= 0), abierto = m => !m.e.some(e => e.k === 'torreta' && e.vida > 0);
const vale = (m, e) => e.vida > 0 && (e.k === 'muralla' || (e.k === 'torreta' ? brecha(m) : brecha(m) && abierto(m))); // murallas, torretas y núcleo, por ese orden

function lote(m, b, k, en) { // en: de guardia en ese sitio
  const D = TROPA[k], hay = suyas(m, b).length, c = b ? null : m.va.length ? m.va[m.turno++ % m.va.length] : null;
  for (let i = 0; i < Math.min(TOPE[b] - hay, D.lote + (tiene(m, b, 'taller') ? 2 : 0)); i++) m.u.push({ id: m.id++, b, k, u: (en ? en.u : CASA[b][0] + (b ? 290 : -250)) + azar(m) * 90, v: (en ? en.v + 120 : 0) + (i - D.lote / 2) * 62 + azar(m) * 20, vida: D.vida * (b ? DIF[m.dif].vida : 1), max: D.vida * (b ? DIF[m.dif].vida : 1), r: D.r, cad: azar(m), tiro: 9, ret: 0, o: null, c, i: 0, fu: (azar(m) - .5) * 230, fv: (azar(m) - .5) * 230, bri: 0, sin: 0, at: 0, gira: azar(m) < .5 ? -1 : 1 });
  ev(m, 'lote', { b, c: CLASES.indexOf(k) });
}
const prisa = m => 1 + Math.max(0, m.t - 210) / 70; // a partir de ahí las dos bases aguantan cada vez menos: ninguna batalla se eterniza
function hiere(m, x, d) {
  if (x === m.orion) return; if (x.casa) return pega(m, d * .06 * prisa(m)); if (x.vida <= 0) return;
  if (x.k in TROPA) { x.vida -= d; if (x.vida <= 0) { if (x.b) m.bajas++; else m.caidos++; ev(m, 'cae', { u: Math.round(x.u), v: Math.round(x.v), b: x.b, c: CLASES.indexOf(x.k) }); } return; }
  if (!vale(m, x)) return; const estaba = abierto(m); x.vida -= d * prisa(m) * (x.k === 'muralla' && tiene(m, 1, 'silo') ? .2 : 1); if (x.vida > 0) return; x.vida = 0;
  if (x.k === 'nucleo') { m.fase = 'ganada'; m.carga = null; m.alto = false; return ev(m, 'fin', { gana: true }); }
  ev(m, 'cruje', { i: -1 - x.id, u: x.u, v: x.v, muro: x.k === 'muralla', prim: x.k === 'muralla' && m.e.filter(e => e.k === 'muralla' && e.vida <= 0).length === 1 });
  refuerza(m); if (!estaba && abierto(m) && brecha(m)) { m.final = true; for (const q of suyas(m, 0)) q.bri = 9; refuerza(m); refuerza(m); ev(m, 'asalto'); }
}
const refuerza = m => lote(m, 1, CLASES[azar(m) * 3 | 0]); // cada pieza que cae trae más Coro
function pega(m, d) { // a tu base. El aviso, como mucho uno por segundo
  if (m.alto) return; m.vida = Math.max(0, m.vida - d * DIF[m.dif].dano); if (m.t - m.ultDano > 1.1 || d > 9) { m.ultDano = m.t; m.golpes++; m.racha = 0; ev(m, 'dano', { de: 'base', d, v: 0 }); }
  if (m.vida <= 0) { m.fase = 'perdida'; m.carga = null; m.alto = false; ev(m, 'fin', { gana: false }); }
}
function estallido(m, b, u, v, R, d, muro, atonta = 0) { for (const x of suyas(m, 1 - b)) { const q = Math.hypot(x.u - u, x.v - v); if (q < R) { x.at = Math.max(x.at, atonta); hiere(m, x, d * (1 - .5 * q / R)); } } if (!b) for (const [e, q] of m.e.filter(e => vale(m, e)).map(e => [e, Math.hypot(e.u - u, e.v - v)])) if (m.fase === 'lucha' && q < R + e.r) hiere(m, e, muro * (1 - .7 * q / (R + e.r))); } // un golpe no se salta una fase: tras la muralla, las torretas aguantan hasta el siguiente

/* ---------- lo que mandas tú ---------- */
function flecha(m, p) { // se lleva a quien esté donde empieza; si no hay nadie, a todos. Otra enseguida parte el ejército en dos
  const mias = suyas(m, 0), ant = m.va.at(-1); let l = mias.filter(x => Math.hypot(x.u - p[0][0], x.v - p[0][1]) < COGE); if (l.length < 3) l = mias;
  if (ant && m.t - ant.t < 5 && l.length > 5 && l.every(x => x.c === ant)) { const [a, b] = p[p.length >> 1]; l = l.sort((x, y) => Math.hypot(x.u - a, x.v - b) - Math.hypot(y.u - a, y.v - b)).slice(0, l.length >> 1); }
  const c = { p, t: m.t }; for (const x of l) { x.c = c; x.i = p.reduce((s, q, i) => Math.hypot(x.u - q[0], x.v - q[1]) < Math.hypot(x.u - p[s][0], x.v - p[s][1]) ? i : s, 0); x.o = null; if (x.sin <= 0) { x.bri = 6; x.sin = 14; } }
  m.va = [...m.va.filter(q => mias.some(x => x.c === q)), c].slice(-2); ev(m, 'flecha', { n: l.length });
  if (m.va.length > 1) { const [A, B] = m.va.map(q => q.p), fin = [A.at(-1), B.at(-1)], an = q => { const [a, b] = q.slice(-2); return Math.atan2(b[1] - a[1], b[0] - a[0]); }, giro = Math.abs(Math.atan2(Math.sin(an(A) - an(B)), Math.cos(an(A) - an(B)))); if (m.t - m.va[0].t < 8 && giro > .6 && Math.hypot(fin[0][0] - fin[1][0], fin[0][1] - fin[1][1]) < 400) { m.pinza = 10; ev(m, 'pinza', { u: Math.round((fin[0][0] + fin[1][0]) / 2), v: Math.round((fin[0][1] + fin[1][1]) / 2) }); } }
}
function dispara(m, q) {
  const { u, v, s } = m.carga; m.carga = null; if (q < CARGA.toque) return; const z = blanca(m), perfecto = q >= CARGA.llena && q <= CARGA.llena + z, F = fuerza(q, z); if (perfecto) { sube(m); m.perfectos++; }
  if (s) { m.arma[0] = 0; m.caen.push({ b: 0, u, v, t: 1.3, d: 1.3, F, perfecto }); return ev(m, 'lanzada', { b: 0, u, v }); }
  m.orb = ORBITAL; const d = F * (1 + .2 * cuantos(m, 'fragatas')) * (1 + Math.min(.5, m.racha * .1)); if (perfecto) m.arma[0] = Math.min(1, m.arma[0] + .05);
  ev(m, 'orbital', { u, v, f: r2(F), perfecto }); estallido(m, 0, u, v, perfecto ? 215 : 150, 62 * d, 330 * d, perfecto ? 1.2 : 0);
}
const punto = o => { const u = Number(o?.u), v = Number(o?.v); return Number.isFinite(u) && Number.isFinite(v) ? [Math.round(lim(u, MUNDO.u0, MUNDO.u1)), Math.round(lim(v, -MUNDO.v, MUNDO.v))] : null; };
// órdenes: flecha {p: [[u,v]…]} · columna {k} · carga {u,v,s: superarma} · fuego {q} · suelta · orion {u,v: dónde cae, y luego adónde va} · escudo {v}
export function orden(m, o) {
  if (!o || m.fase !== 'lucha' || m.t < INTRO) return;
  if (o.t === 'flecha') { if (!Array.isArray(o.p)) return; const p = o.p.slice(0, 24).map(q => punto(Array.isArray(q) ? { u: q[0], v: q[1] } : null)).filter(Boolean); if (p.length > 1) flecha(m, p); }
  else if (o.t === 'columna') { const k = CLASES.indexOf(o.k); if (k >= 0 && k !== m.col) { m.col = k; ev(m, 'columna', { c: k }); } }
  else if (o.t === 'carga') { const q = punto(o); if (!q || m.atasco > 0 || (o.s ? m.arma[0] < 1 : m.orb > 0)) return; m.alto = false; m.carga = { u: q[0], v: q[1], s: !!o.s, t: 0 }; }
  else if (o.t === 'fuego') { if (!m.carga) return; const q = Number(o.q), t = m.carga.t; dispara(m, Number.isFinite(q) && Math.abs(q - t) < .5 ? q : t); }
  else if (o.t === 'suelta') m.carga = null;
  else if (o.t === 'orion') { const q = punto(o); if (!q) return; if (m.orion) { [m.orion.du, m.orion.dv] = q; } else if (!m.orionYa) { m.orionYa = true; m.orion = { id: -30, u: q[0], v: q[1], du: q[0], dv: q[1], r: 90, b: 0, t: -1.2, cad: 0, tiro: 9, vida: 1 }; ev(m, 'cayendo', { u: q[0], v: q[1] }); } }
  else if (o.t === 'escudo') { const v = !!o.v && m.escudo > 5; if (v && !m.alto) { m.altoT = 0; m.carga = null; ev(m, 'escudo'); } m.alto = v; }
}

/* ---------- el Coro ---------- */
function planea(m) { // sus flechas se ven igual que las tuyas, en rojo
  const l = suyas(m, 1).filter(x => (!x.c || x.i >= x.c.p.length) && !x.o); m.plan = 13 * DIF[m.dif].ritmo; if (l.length < 5) { m.plan = 3; return; }
  const op = [...m.p.filter(p => p.b !== 1).map(p => [p.u, p.v, p.u < -800 ? 3 : p.k === 'silo' ? 1.1 : 1]), [CASA[0][0] - 60, 0, .8 + m.t / 110]]; let q = azar(m) * op.reduce((s, x) => s + x[2], 0); const [u, v] = op.find(x => (q -= x[2]) <= 0) || op[0], a = l.reduce((s, x) => [s[0] + x.u / l.length, s[1] + x.v / l.length], [0, 0]).map(Math.round), w = (azar(m) - .5) * 700;
  const c = { p: [a, [Math.round((a[0] + u) / 2), Math.round(lim((a[1] + v) / 2 + w, -650, 650))], [u, v]], t: m.t }; for (const x of l) { x.c = c; x.i = 0; } m.roja = c; ev(m, 'roja');
}
function siguiente(m) { const n = CLASES.map(k => suyas(m, 0).filter(x => x.k === k).length), mas = CLASES[n.indexOf(Math.max(...n))]; m.sig = azar(m) < [.2, .45, .75][m.dif] ? CLASES.findIndex(k => TROPA[k].gana === mas) : azar(m) * 3 | 0; }

function busca(m, x, al) { // el más cercano, y antes aquel a quien gana
  const D = TROPA[x.k]; let b = null, d = 1e9; for (const y of m.u) if (y.b !== x.b && y.vida > 0) { const q = lejos(x, y) * (D.gana === y.k ? .65 : 1); if (q < d && q < al) { d = q; b = y; } } if (b) return b;
  if (x.b) { if (m.orion?.t > 0 && lejos(x, m.orion) < al) return m.orion; return lejos(x, m.casa) - m.casa.r < al ? m.casa : null; }
  for (const e of m.e) { const q = lejos(x, e) - e.r; if (vale(m, e) && q < al && q < d) { d = q; b = e; } } return b;
}
function mueve(m, x, dt) {
  const D = TROPA[x.k]; x.tiro += dt; x.cad -= dt; x.bri -= dt; x.sin -= dt; if (x.at > 0) { x.at -= dt; return; }
  const q = x.c && x.c.p[x.i]; if ((x.ret -= dt) <= 0 || !x.o || (x.o.vida <= 0)) { x.ret = .25 + azar(m) * .15; x.o = busca(m, x, D.al + (q ? 90 : 330)); }
  const o = x.o, cerca = o && lejos(x, o) - (o.r > 50 ? o.r : 0) < D.al; let u = x.u, v = x.v, k = 1;
  if (cerca && x.cad <= 0) { x.cad = D.cad; x.tiro = 0; const y = o.k in TROPA; hiere(m, o, D.dano * (y ? D.gana === o.k ? 2 : 1 : D.muro) * (x.b ? 1 : (x.bri > 0 ? 1.35 : 1) * (m.pinza > 0 ? 1.5 : 1) * (m.final ? 1.3 : 1))); if (m.fase !== 'lucha') return; }
  if (cerca && D.aire) { const a = Math.atan2(o.v - x.v, o.u - x.u) + x.gira * 1.25; u += Math.cos(a) * 100; v += Math.sin(a) * 100; } // los cazas no paran: dan vueltas
  else if (cerca && !(x.bri > 0 && q && o.k in TROPA)) return;
  else if (q) { u = q[0] + x.fu; v = q[1] + x.fv; if (Math.hypot(u - x.u, v - x.v) < 70) x.i++; if (cerca) k = .5; } else if (o) { u = o.u; v = o.v; } else return;
  const l = Math.hypot(u - x.u, v - x.v) || 1, s = Math.min(l, D.vel * (x.bri > 0 ? 1.7 : 1) * k * (x.fre || 1) * dt); x.u += (u - x.u) / l * s; x.v += (v - x.v) / l * s;
}
function aparta(m) { // que no se amontonen, y nadie cruza la muralla antes de abrir brecha
  const l = m.u, R = brecha(m) ? 235 : 425; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (!TROPA[a.k].aire !== !TROPA[b.k].aire) continue; const du = b.u - a.u, dv = b.v - a.v, r = a.r + b.r; if (Math.abs(du) > r || Math.abs(dv) > r) continue; const q = Math.hypot(du, dv) || 1; if (q < r) { const k = (r - q) / q * .12; a.u -= du * k; a.v -= dv * k; b.u += du * k; b.v += dv * k; } }
  for (const x of l) { if (!x.b) { const q = lejos(x, { u: CASA[1][0], v: 0 }); if (q < R) { x.u += (x.u - CASA[1][0]) / q * (R - q); x.v += x.v / q * (R - q); } } x.u = lim(x.u, MUNDO.u0 + 20, MUNDO.u1 - 20); x.v = lim(x.v, -MUNDO.v + 20, MUNDO.v - 20); }
}
function pilota(m, dt) { // ORION: cae, abre brecha y va adonde pongas el dedo
  const O = m.orion, antes = O.t; O.t += dt; O.tiro += dt; if (O.t < 0) return;
  if (antes < 0) { ev(m, 'aterriza', { u: O.u, v: O.v }); estallido(m, 0, O.u, O.v, 300, 400, 13000, 1.5); if (m.fase !== 'lucha') return; }
  if (O.t > PILOTO) { ev(m, 'despega', { u: Math.round(O.u), v: Math.round(O.v) }); m.orion = null; return; }
  const l = Math.hypot(O.du - O.u, O.dv - O.v), s = Math.min(l, 330 * dt); if (l > 1) { O.u += (O.du - O.u) / l * s; O.v += (O.dv - O.v) / l * s; }
  if ((O.cad -= dt) > 0) return; const c = [...suyas(m, 1), ...m.e.filter(e => vale(m, e))].map(x => [lejos(O, x) - (x.k in TROPA ? 0 : x.r), x]).filter(x => x[0] < 270).sort((a, b) => a[0] - b[0]).slice(0, 4); if (!c.length) return;
  O.cad = .38; O.tiro = 0; ev(m, 'tajo', { u: Math.round(O.u), v: Math.round(O.v), l: c.map(([, x]) => [Math.round(x.u), Math.round(x.v)]) }); for (const [, x] of c) if (m.fase === 'lucha') hiere(m, x, x.k in TROPA ? 95 : 130);
}
export function paso(m, dt) {
  m.t += dt; if (m.fase !== 'lucha' || m.t < INTRO) return; m.altoT += dt; m.pinza -= dt; m.orb = Math.max(0, m.orb - dt); if (m.atasco > 0) m.atasco -= dt;
  if (m.carga && (m.carga.t += dt) > CARGA.salta) { m.carga = null; m.atasco = 1.1; m.racha = 0; ev(m, 'sobrecarga'); }
  if (m.alto) gasta(m, 26 * dt); else if ((m.sinEsc -= dt) <= 0) m.escudo = Math.min(tope(m), m.escudo + 24 * dt);
  for (const b of [0, 1]) { // fábricas y superarmas. Las dos fábricas aceleran con el tiempo
    if ((m.fab[b] -= dt) <= 0) { m.fab[b] = ritmo(m, b); lote(m, b, CLASES[b ? m.sig : m.col]); if (b) siguiente(m); }
    const a = m.arma[b]; if (a < 1) { m.arma[b] = Math.min(1, a + carga(m, b) * dt); if (m.arma[b] >= 1) { if (b) { m.arma[1] = 0; const s = m.p[1]; m.caen.push({ b: 1, u: CASA[0][0], v: 0, de: [s.u, s.v], t: CAIDA, d: CAIDA, F: 1 }); ev(m, 'alarma'); } else ev(m, 'lista'); } }
  }
  if ((m.plan -= dt) <= 0) planea(m);
  for (const p of m.p) { let n = 0, l = 0; for (const x of m.u) if (x.vida > 0 && Math.hypot(x.u - p.u, x.v - p.v) < TOMA) x.b ? l++ : n++; if (!n === !l) continue; const a = p.b; p.c = lim(p.c + (n ? 1 : -1) * dt * Math.min(3, .6 + (n + l) / 5) / 3, -1, 1); if (p.c >= 1) p.b = 0; else if (p.c <= -1) p.b = 1; else if (p.b === 0 && p.c < 0 || p.b === 1 && p.c > 0) p.b = -1; if (p.b !== a && p.b >= 0) { ev(m, 'toma', { i: m.p.indexOf(p), b: p.b, u: p.u, v: p.v }); if (p === m.p[1] && !p.b) refuerza(m); } }
  for (const x of m.u) x.fre = 1;
  m.torres.forEach((T, i) => { if (!T) return; T.tiro += dt; const D = TORRES[T.k], [u, v] = SECTORES[m.n].huecos[i], l = m.u.filter(x => x.b && x.vida > 0 && Math.hypot(x.u - u, x.v - v) < D.al * 1.15); if (D.lento) { for (const x of l) x.fre = Math.min(x.fre, D.lento - .1 * (T.niv - 1)); return; } T.obj = l[0]?.id || 0; if ((T.t -= dt) > 0 || !l[0]) return; T.t = D.cad; T.tiro = 0; const d = D.dano * NIVEL[T.niv - 1]; if (D.zona) { for (const x of l) if (lejos(x, l[0]) < D.zona) hiere(m, x, d); } else hiere(m, l[0], d); });
  for (const e of m.e) { e.tiro += dt; if (e.k !== 'torreta' || e.vida <= 0 || (e.t -= dt) > 0) continue; e.o = suyas(m, 0).find(x => lejos(x, e) < 430); if (e.o) { e.t = .8; e.tiro = 0; hiere(m, e.o, 45); } }
  for (const x of m.u) { if (x.vida > 0) mueve(m, x, dt); if (m.fase !== 'lucha') return; } m.u = m.u.filter(x => x.vida > 0); aparta(m); if (m.orion) pilota(m, dt); if (m.fase !== 'lucha') return;
  for (const c of [...m.caen]) { if ((c.t -= dt) > 0) continue; m.caen.splice(m.caen.indexOf(c), 1);
    if (c.b && m.alto) { const justo = m.altoT <= JUSTO * 1.8; ev(m, 'bloqueo', { justo, v: 0 }); if (justo) { sube(m); m.caen.push({ b: 0, u: CASA[1][0] + 330, v: 0, de: [...CASA[0]], t: 1.6, d: 1.6, F: 1, perfecto: true }); } else { m.escudo = 0; m.alto = false; ev(m, 'sinEscudo'); pega(m, 16); } continue; }
    ev(m, 'estalla', { b: c.b, u: c.u, v: c.v, perfecto: !!c.perfecto }); estallido(m, c.b, c.u, c.v, c.b ? 330 : 340 + 40 * c.F, c.b ? 260 : 330 * c.F, 6000 * c.F, 1.5); if (c.b) pega(m, 42); if (m.fase !== 'lucha') return; }
}
const ritmo = (m, b) => FABRICA * (b ? .43 * DIF[m.dif].ritmo : 1) * (tiene(m, b, 'reactor') ? .72 : 1) * (1 - Math.min(.3, m.t / 700)), carga = (m, b) => tiene(m, b, 'silo') / (SUPER[b] * (b ? DIF[m.dif].ritmo : 1));

// u: [id, bando*3+clase, u, v, vida 0-9, a quién dispara ahora] · e: fortaleza, vida 0-1 · ar: superarmas 0-1 · se: segundos que le quedan a cada una, -1 parada · fl: flechas [bando, edad, puntos] · ca: lo que cae [bando, u, v, falta 0-1, de] · or: ORION, 0 sin usar, 1 gastado
export const foto = m => ({ gu: 1, n: m.n, t: r2(m.t), fa: m.fase, v: r2(m.vida), e: r2(m.escudo / tope(m)), es: m.alto ? 1 : 0, ra: m.racha, at: m.atasco > 0 ? 1 : 0, z: r2(blanca(m)), mi: [], p: m.p.map(p => [p.b, r2(p.c)]), s: m.e.map(e => [r2(e.vida / e.max), e.tiro < .09 && e.o ? e.o.id : 0]), c: m.carga && { u: m.carga.u, v: m.carga.v, s: m.carga.s ? 1 : 0, t: r2(m.carga.t) },
  u: m.u.map(x => [x.id, x.b * 3 + CLASES.indexOf(x.k), Math.round(x.u), Math.round(x.v), Math.ceil(9 * x.vida / x.max), x.tiro < .09 && x.o ? x.o.id : 0, x.bri > 0 ? 1 : 0]), to: m.torres.map(T => T ? [Object.keys(TORRES).indexOf(T.k), T.niv, T.obj, T.tiro < .09 ? 1 : 0] : 0),
  ar: m.arma.map(r2), se: [0, 1].map(b => { const k = carga(m, b); return k ? Math.ceil((1 - m.arma[b]) / k) : -1; }), co: m.col, si: m.sig, fb: [0, 1].map(b => r2(1 - m.fab[b] / ritmo(m, b))), ob: r2(m.orb / ORBITAL), pz: m.pinza > 0 ? 1 : 0, fi: m.final ? 1 : 0, br: brecha(m) ? 1 : 0,
  fl: [...m.va.map(c => [0, c]), ...(m.roja && m.t - m.roja.t < 7 ? [[1, m.roja]] : [])].map(([b, c]) => [b, r2(m.t - c.t), c.p]), ca: m.caen.map(c => [c.b, c.u, c.v, r2(c.t / c.d), c.de || 0]), or: m.orion ? [Math.round(m.orion.u), Math.round(m.orion.v), r2(m.orion.t), m.orion.tiro < .15 ? 1 : 0] : m.orionYa ? 1 : 0 });

// jugador automático: tino 0 (no manda) a 1 (muy bueno)
export function bot(m, tino, dado) {
  if (!tino || m.t < INTRO) return; const L = suyas(m, 1), mias = suyas(m, 0); m.piensa = (m.piensa || 0) - 1 / 60; m.descansa = (m.descansa || 0) - 1 / 60;
  const cae = m.caen.find(c => c.b); if (cae && !m.alto && cae.t < .12 + (1 - tino) * .5 && dado() < tino * .5) orden(m, { t: 'escudo', v: 1 }); else if (m.alto && !cae) orden(m, { t: 'escudo', v: 0 });
  if (m.orion?.t > 0 && dado() < .05) { const q = [...m.e.filter(e => vale(m, e)), ...L].sort((a, b) => lejos(m.orion, a) - lejos(m.orion, b))[0]; if (q) orden(m, { t: 'orion', u: q.u, v: q.v }); }
  if (m.piensa <= 0) { m.piensa = 5 + (1 - tino) * 9; if (dado() < tino) orden(m, { t: 'columna', k: CLASES.find(k => TROPA[k].gana === CLASES[m.sig]) });
    const s = m.p[1], libre = m.p.filter(p => p.b !== 0), casa = L.filter(x => x.u > 350).length > 5, q = casa ? { u: 400, v: 0 } : s.b === 1 && dado() < tino ? s : libre.length && (mias.length < 26 || dado() < .4) ? libre[dado() * libre.length | 0] : m.e.filter(e => vale(m, e)).sort((a, b) => a.vida - b.vida)[0]; if (mias.length > 9 && q) { const a = mias[dado() * mias.length | 0]; orden(m, { t: 'flecha', p: [[a.u, a.v], [(a.u + q.u) / 2, (a.v + q.v) / 2 + (dado() - .5) * 200], [q.u + 40, q.v]] }); }
    if (!m.orionYa && !brecha(m) && m.t > 60 && mias.some(x => x.u < -800)) orden(m, { t: 'orion', u: -1120, v: 0 }); }
  if (m.carga) { if (m.carga.t > CARGA.llena + m.meta) { orden(m, { t: 'fuego' }); m.descansa = .4 + (1 - tino) * 4; } return; } if (m.descansa > 0 || m.alto || !L.length) return;
  const s = m.arma[0] >= 1, muro = m.e.find(e => vale(m, e)), d = s && muro ? muro : L.map(x => [L.filter(y => lejos(x, y) < 200).length, x]).sort((a, b) => b[0] - a[0])[0][1]; m.meta = (dado() - .5) * (1.6 - tino * 1.3) + .15; orden(m, { t: 'carga', u: d.u, v: d.v, s });
}
