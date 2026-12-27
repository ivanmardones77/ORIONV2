// Alto Mando: las reglas del combate, sin pantalla. Una nave capital enemiga contra tu flota.
// Medidas en unidades del mapa: u crece desde la nave enemiga hacia ti, v es el costado. Tiempos en segundos.
export const CARGA = { toque: .18, llena: 1.1, blanca: .4, salta: 2.1 }, LINEA = 820, VIRA = { dura: .9, espera: 1.25 }, JUSTO = .28;
export const DIF = [{ dano: .55, ritmo: 1.3, vida: .8 }, { dano: 1, ritmo: 1, vida: 1 }, { dano: 1.35, ritmo: .8, vida: 1.15 }];
export const ATAQUES = { canon: { dura: 2.4, dano: 16 }, rayo: { dura: 2.1, dano: 13 }, misiles: { dura: .9, dano: 6 }, cazas: { dura: .9, dano: 6 } };
const LLEVA = { canon: 'canon', lente: 'rayo', silo: 'misiles', hangar: 'cazas' };
// partes: [tipo, u, v, radio] · mide: largo y ancho del dibujo · serie: rayos seguidos · coraza: arco que gira y rebota · amago: el cañón que brilla cambia · as: vida del núcleo a la que sale su as
export const NAVES = [
  { id: 'guadana', n: 'Guadaña', truco: 'Dispara a la torre que brilla antes de que se cierre su anillo.', mide: [1100, 412], nucleo: 640, parte: 150, pausa: 1.3, partes: [['canon', 340, 0, 72], ['canon', 90, -132, 72], ['canon', 90, 132, 72], ['silo', -370, 0, 78]], centro: [-130, 0, 84] },
  { id: 'nido', n: 'Nido', truco: 'Lanza cazas sin parar. Tócalos antes de que lleguen.', mide: [1150, 425], nucleo: 760, parte: 150, pausa: 1.1, as: .5, partes: [['canon', 420, 0, 70], ['hangar', 190, -112, 78], ['hangar', 190, 112, 78], ['hangar', -260, -112, 78], ['canon', -260, 112, 70]], centro: [-20, 0, 84] },
  { id: 'bastion', n: 'Bastión', truco: 'Su coraza gira y lo rebota todo. Apunta por el hueco.', mide: [880, 880], nucleo: 800, parte: 135, pausa: 1.05, coraza: .5, partes: [0, 1, 2, 3, 4, 5].map(i => [i % 2 ? 'silo' : 'canon', Math.round(Math.cos(i * Math.PI / 3) * 300), Math.round(Math.sin(i * Math.PI / 3) * 300), 74]), centro: [0, 0, 92] },
  { id: 'tridente', n: 'Tridente', truco: 'Ningún escudo para su rayo. Vira al lado libre justo antes.', mide: [500, 890], nucleo: 960, parte: 190, pausa: 1.45, serie: 2, partes: [['lente', 110, -272, 92], ['lente', 110, 0, 92], ['lente', 110, 272, 92], ['silo', -150, -290, 74], ['silo', -150, 290, 74]], centro: [-150, 0, 84] },
  { id: 'orden', n: 'La Última Orden', truco: 'Amaga: el cañón que brilla puede no ser el que dispare.', mide: [1000, 1000], nucleo: 1150, parte: 180, pausa: 1.2, serie: 2, amago: .5, as: .45, partes: [['canon', 340, 0, 74], ['lente', 110, -215, 80], ['lente', 110, 215, 80], ['canon', -190, -190, 74], ['canon', -190, 190, 74], ['silo', -360, 0, 78]], centro: [0, 0, 92] },
];
export const REFUERZOS = {
  fragatas: { n: 'Dos fragatas', s: 'Se unen a la flota: cada andanada pega un 20% más' },
  artilleros: { n: 'Artilleros veteranos', s: 'La zona blanca dura más: es más fácil el disparo perfecto' },
  escudo: { n: 'Generador de escudo', s: 'El escudo aguanta un 40% más' },
  escolta: { n: 'Cazas de escolta', s: 'Derriban solos un misil o un caza cada 3 segundos' },
  temple: { n: 'Temple', s: 'Un impacto ya no rompe tu racha, solo la reduce a la mitad' },
  taller: { n: 'Nave taller', s: 'Repara la flota y seguirá reparando entre combates' },
};
export const azar = m => { m.s = (m.s * 1664525 + 1013904223) >>> 0; return m.s / 4294967296; };
export const cuantos = (m, r) => m.ref.filter(x => x === r).length;
export const blanca = m => Math.min(.9, CARGA.blanca * (1 + .5 * cuantos(m, 'artilleros')));
export const tope = m => 100 * (1 + .4 * cuantos(m, 'escudo'));

// ofrece tres refuerzos distintos, siempre los mismos para la misma partida
export function oferta(ref, n) { const l = Object.keys(REFUERZOS), r = []; let k = ref.length * 5 + n * 3; while (r.length < 3) { const x = l[k++ % l.length]; if (!r.includes(x)) r.push(x); k += n % 2; } return r; }

export function crea({ n = 0, dif = 1, ref = [], vida = 100, semilla = 1, torres = [] } = {}) {
  const N = NAVES[n], D = DIF[dif], parte = N.parte * D.vida;
  return { n, dif, ref, s: semilla >>> 0 || 1, t: 0, vida, escudo: 100 * (1 + .4 * ref.filter(x => x === 'escudo').length), alto: false, altoT: 9, sinEsc: 0, vira: null, carga: null, atasco: 0, racha: 0, mejor: 0, golpes: 0, perfectos: 0,
    partes: N.partes.map(() => parte), parte, nucleo: N.nucleo * D.vida, nucleoMax: N.nucleo * D.vida, abierto: 0, ataque: null, espera: 3.2, ultimo: -1, misiles: [], id: 1, coraza: 0, escoltaT: 0, torres: torres.map(([k, niv]) => ({ k, niv, t: 4 + k })), as: !!N.as, fase: 'lucha', ev: [] };
}
export const ev = (m, k, d = {}) => m.ev.push({ k, ...d });
const abre = (m, s) => { m.abierto = Math.max(m.abierto, s); ev(m, 'abierto'); };
export const sube = m => { m.racha++; m.mejor = Math.max(m.mejor, m.racha); };
const vivas = m => m.partes.flatMap((v, i) => v > 0 ? [i] : []);
export const sinPartes = m => !m.partes.some(v => v > 0);
// p: número de parte, o -1 para el núcleo
export const sitio = (n, p) => p < 0 ? NAVES[n].centro : NAVES[n].partes[p].slice(1);
export function tapada(n, coraza, p) { // la coraza cubre media nave
  if (p < 0 || !NAVES[n].coraza) return false; const [u, v] = sitio(n, p); let d = Math.atan2(v, u) - coraza; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < Math.PI / 2.6;
}
// lo que vale una carga según lo que se ha aguantado
export function fuerza(q, zona = CARGA.blanca) { return q < CARGA.toque ? .12 : q < CARGA.llena ? .2 + .8 * q / CARGA.llena : q <= CARGA.llena + zona ? 2 : 1; }

export function dana(m, d, de, v = 0) {
  m.vida = Math.max(0, m.vida - d * DIF[m.dif].dano); m.golpes++; m.racha = cuantos(m, 'temple') ? m.racha >> 1 : 0; ev(m, 'dano', { de, d, v });
  if (m.vida <= 0) { m.fase = 'perdida'; m.carga = m.ataque = null; ev(m, 'fin', { gana: false }); }
}
function hiere(m, p, d) { // al núcleo solo le duele de verdad cuando está abierto
  if (p < 0) { const libre = m.abierto > 0 || sinPartes(m); m.nucleo -= d * (libre ? 1 : .12); if (m.nucleo <= 0) { m.nucleo = 0; m.fase = 'remate'; m.ataque = null; m.misiles = []; m.carga = null; ev(m, 'remate'); } return libre; }
  m.partes[p] -= d; if (m.partes[p] <= 0) { m.partes[p] = 0; ev(m, 'roto', { p }); if (m.ataque?.p === p) m.ataque = null; abre(m, 3.5); if (sinPartes(m)) ev(m, 'furia'); } return true;
}
function dispara(m, q) {
  const { p } = m.carga; m.carga = null; const zona = blanca(m), perfecto = q >= CARGA.llena && q <= CARGA.llena + zona;
  if (m.fase === 'remate') { if (q < CARGA.llena) return ev(m, 'flojo'); m.fase = 'ganada'; ev(m, 'fuego', { p: -1, perfecto: true, final: true }); return ev(m, 'fin', { gana: true }); }
  if (p >= 0 && m.partes[p] <= 0) return; // la han roto mientras cargaba
  if (tapada(m.n, m.coraza, p)) { m.racha = 0; return ev(m, 'fuego', { p, rebota: true, f: fuerza(q, zona) }); }
  const corta = m.ataque?.p === p && m.ataque.tipo !== 'rayo' && q >= CARGA.llena * .5, d = 24 * fuerza(q, zona) * (1 + .2 * cuantos(m, 'fragatas')) * (1 + Math.min(.5, m.racha * .1));
  if (perfecto) { sube(m); m.perfectos++; } if (corta) { m.ataque = null; m.espera = .9; }
  const f = { p, perfecto, corta, f: fuerza(q, zona) }; m.ev.push({ k: 'fuego', ...f }); if (!hiere(m, p, d)) m.ev.push({ k: 'blindado' }); if (corta && m.fase === 'lucha') abre(m, 3);
}

// órdenes: carga {p} · fuego {q: lo que ha durado el dedo} · suelta · toca {id} · escudo {v} · vira {l}
export function orden(m, o) {
  if (!o || m.fase === 'ganada' || m.fase === 'perdida') return;
  if (o.t === 'carga') { const p = m.fase === 'remate' ? -1 : Math.trunc(Number(o.p)); if (m.atasco > 0 || !(p === -1 || m.partes[p] > 0)) return; m.alto = false; m.carga = { p, t: 0 }; }
  else if (o.t === 'fuego') { if (!m.carga) return; const q = Number(o.q), t = m.carga.t; dispara(m, Number.isFinite(q) && Math.abs(q - t) < .5 ? q : t); } // lo mide el móvil, para que la red no estropee el disparo perfecto
  else if (o.t === 'suelta') m.carga = null;
  else if (o.t === 'toca') { const i = m.misiles.findIndex(x => x.id === o.id); if (i >= 0) { const x = m.misiles[i]; m.misiles.splice(i, 1); ev(m, 'derribo', { u: x.u, v: x.v }); } }
  else if (o.t === 'escudo') { const v = !!o.v && m.escudo > 5 && m.fase === 'lucha'; if (v && !m.alto) { m.altoT = 0; m.carga = null; ev(m, 'escudo'); } m.alto = v; }
  else if (o.t === 'vira') { if (m.vira || m.fase !== 'lucha' || Math.abs(o.l) !== 1) return; m.vira = { l: o.l, t: 0 }; m.carga = null; ev(m, 'vira', { l: o.l }); }
}

function elige(m) {
  const N = NAVES[m.n], l = vivas(m), otras = l.filter(i => i !== m.ultimo), de = otras.length ? otras : l; let p = -1, tipo;
  if (de.length) { p = de[azar(m) * de.length | 0]; tipo = LLEVA[N.partes[p][0]]; } else tipo = ['canon', 'rayo', 'misiles'][azar(m) * 3 | 0]; // sin partes, ataca el núcleo
  if ((tipo === 'misiles' || tipo === 'cazas') && m.misiles.length > 2) { const c = de.find(i => N.partes[i][0] === 'canon' || N.partes[i][0] === 'lente'); if (c === undefined) { m.espera = .6; return; } p = c; tipo = LLEVA[N.partes[c][0]]; }
  m.ultimo = p; ataca(m, tipo, p, tipo === 'rayo' ? (N.serie || 1) : 1);
}
function ataca(m, tipo, p, serie, corto = 1) {
  const dura = ATAQUES[tipo].dura * DIF[m.dif].ritmo * frena(m) * corto * (sinPartes(m) ? .85 : 1); m.ataque = { tipo, p, t: 0, dura, lado: azar(m) < .5 ? -1 : 1, serie, amago: tipo === 'canon' && !!NAVES[m.n].amago && azar(m) < NAVES[m.n].amago }; ev(m, 'aviso', { tipo, p, lado: m.ataque.lado });
}
function cumple(m, a) {
  const D = ATAQUES[a.tipo]; m.ataque = null; m.espera = NAVES[m.n].pausa * DIF[m.dif].ritmo;
  if (a.tipo === 'canon') {
    if (m.alto) { const justo = m.altoT <= JUSTO; ev(m, 'bloqueo', { justo, p: a.p }); if (justo) { sube(m); hiere(m, a.p, 40); if (m.fase === 'lucha') abre(m, 3); } else gasta(m, 30); } else dana(m, D.dano, 'canon');
  } else if (a.tipo === 'rayo') {
    const libre = m.vira && m.vira.t < VIRA.dura && m.vira.l === -a.lado; ev(m, 'rayo', { lado: a.lado, p: a.p, libre: !!libre });
    if (libre) { sube(m); if (a.serie < 2) abre(m, 2.8); } else { m.alto = false; dana(m, D.dano, 'rayo'); }
    if (a.serie > 1 && m.fase === 'lucha') { ataca(m, 'rayo', a.p, a.serie - 1, .8); }
  } else {
    const [u, v] = sitio(m.n, a.p), k = 3 + (m.n > 1) + (m.dif > 1); for (let i = 0; i < k; i++) m.misiles.push({ id: m.id++, tipo: a.tipo, u, v, d: (i - (k - 1) / 2) * 190 + azar(m) * 50 - 25, w: azar(m) * 6, t: -i * .28, vel: (a.tipo === 'cazas' ? 235 : 270) / DIF[m.dif].ritmo });
    ev(m, 'lanza', { p: a.p });
  }
}
// tus torres, replegadas a la línea: la ráfaga derriba misiles, el cañón pega a la nave y el freno le da más tiempo a cada aviso
const frena = m => 1 + Math.min(.3, .05 * m.torres.reduce((s, T) => s + (T.k === 2 ? T.niv : 0), 0));
function apoya(m, dt) {
  m.torres.forEach((T, i) => {
    if (T.k === 2 || (T.t -= dt) > 0 || m.fase !== 'lucha') return; const x = T.k === 0 && m.misiles.filter(x => x.u > 330).sort((a, b) => b.u - a.u)[0];
    if (x) { T.t = 7 - T.niv; ev(m, 'apoyo', { i, u: Math.round(x.u), v: Math.round(x.v) }); orden(m, { t: 'toca', id: x.id }); }
    else if (T.k === 1) { const l = vivas(m).filter(p => !tapada(m.n, m.coraza, p)), p = m.abierto > 0 || !l.length ? -1 : l[azar(m) * l.length | 0], [u, v] = sitio(m.n, p); T.t = 4.2; ev(m, 'apoyo', { i, u, v }); hiere(m, p, 5 + 5 * T.niv); }
  });
}
export function gasta(m, d) { m.escudo -= d; m.sinEsc = .8; if (m.escudo <= 0) { m.escudo = 0; m.alto = false; ev(m, 'sinEscudo'); } }

export function paso(m, dt) {
  m.t += dt; if (m.fase === 'ganada' || m.fase === 'perdida') return;
  if (m.atasco > 0) m.atasco -= dt;
  if (m.carga) { m.carga.t += dt; if (m.carga.t > CARGA.salta) { m.carga = null; if (m.fase !== 'remate') { m.atasco = 1.1; m.racha = 0; ev(m, 'sobrecarga'); } } }
  if (m.vira && (m.vira.t += dt) > VIRA.espera) m.vira = null;
  if (m.fase === 'remate') return;
  m.abierto = Math.max(0, m.abierto - dt); m.coraza = (m.coraza + (NAVES[m.n].coraza || 0) * dt) % (Math.PI * 2); m.altoT += dt;
  if (m.alto) gasta(m, 26 * dt); else if ((m.sinEsc -= dt) <= 0) m.escudo = Math.min(tope(m), m.escudo + 24 * dt);
  for (const x of [...m.misiles]) {
    x.t += dt; if (x.t < 0) continue; const k = Math.min(1, x.t * 1.2); x.u += x.vel * dt * (.5 + k * .5); const va = x.d + (x.tipo === 'cazas' ? Math.sin(x.t * 3 + x.w) * 90 : 0); x.v += (va - x.v) * Math.min(1, dt * 1.6);
    if (x.u >= LINEA) { m.misiles.splice(m.misiles.indexOf(x), 1); if (m.alto) { ev(m, 'bloqueo', { v: x.v }); gasta(m, 9); } else dana(m, ATAQUES[x.tipo].dano, 'misil'); if (m.fase !== 'lucha') return; }
  }
  if (cuantos(m, 'escolta') && (m.escoltaT += dt * cuantos(m, 'escolta')) > 3) { const x = m.misiles.filter(x => x.u > 420).sort((a, b) => b.u - a.u)[0]; if (x) { m.escoltaT = 0; orden(m, { t: 'toca', id: x.id }); } }
  if (m.as && m.nucleo < m.nucleoMax * NAVES[m.n].as) { m.as = false; m.ataque = null; m.carga = null; m.alto = false; m.espera = 1.5; ev(m, 'duelo'); return; }
  apoya(m, dt); if (m.fase !== 'lucha') return;
  const a = m.ataque; if (!a) { if ((m.espera -= dt) <= 0) elige(m); return; }
  a.t += dt;
  if (a.amago && a.t > a.dura * .6) { const o = vivas(m).filter(i => i !== a.p && NAVES[m.n].partes[i][0] === 'canon'); a.amago = false; if (o.length) { a.p = o[azar(m) * o.length | 0]; a.t = a.dura - 1.25 * DIF[m.dif].ritmo; ev(m, 'amago', { p: a.p }); } }
  if (a.t >= a.dura) cumple(m, a);
}
export function trasDuelo(m, bien) { if (bien) { sube(m); abre(m, 6); } else if (bien === false) dana(m, 15, 'as'); }

// lo que se dibuja: igual en la pantalla grande y en el móvil
export const r2 = x => Math.round(x * 100) / 100;
export const foto = m => ({ n: m.n, t: r2(m.t), fa: m.fase, v: r2(m.vida), e: r2(m.escudo / tope(m)), es: m.alto ? 1 : 0, p: m.partes.map(v => r2(v / m.parte)), nu: r2(m.nucleo / m.nucleoMax), ab: m.abierto > 0 || sinPartes(m) ? 1 : 0, co: r2(m.coraza), ra: m.racha, at: m.atasco > 0 ? 1 : 0, z: r2(blanca(m)), vi: m.vira && m.vira.t < VIRA.dura ? m.vira.l : 0,
  a: m.ataque && { k: m.ataque.tipo, p: m.ataque.p, r: r2(m.ataque.dura - m.ataque.t), d: r2(m.ataque.dura), l: m.ataque.lado }, c: m.carga && { p: m.carga.p, t: r2(m.carga.t) }, tt: m.torres.map(T => [T.k, T.niv]), mi: m.misiles.filter(x => x.t >= 0).map(x => [x.id, x.tipo === 'cazas' ? 1 : 0, Math.round(x.u), Math.round(x.v)]) });

// un jugador automático para medir la dificultad: tino 0 (no hace nada) a 1 (muy bueno)
export function bot(m, tino, dado) {
  if (!tino) return; const a = m.ataque, queda = a ? a.dura - a.t : 9;
  if (m.misiles.length && dado() < tino * .11) { const x = m.misiles.filter(x => x.t > 0).sort((p, q) => q.u - p.u)[0]; if (x) orden(m, { t: 'toca', id: x.id }); }
  if (a?.tipo === 'rayo' && queda < .35 && !m.vira && dado() < tino * .25) return orden(m, { t: 'vira', l: dado() < .5 + tino / 2 ? -a.lado : a.lado });
  if (a?.tipo === 'canon' && a.p !== m.carga?.p && queda < .5 && !m.alto && dado() < tino * .2) return orden(m, { t: 'escudo', v: 1 });
  if (m.alto && a?.tipo !== 'canon') orden(m, { t: 'escudo', v: 0 });
  if (m.carga) { const meta = CARGA.llena + (m.meta ?? .1); if (m.carga.t > meta || (a && a.p === m.carga.p && queda < .12)) { orden(m, { t: 'fuego' }); m.descansa = .25 + (1 - tino) * .8; } return; }
  if ((m.descansa = (m.descansa || 0) - 1 / 60) > 0 || m.alto) return;
  const l = vivas(m).filter(i => !tapada(m.n, m.coraza, i)), p = m.fase === 'remate' || m.abierto > .8 || sinPartes(m) ? -1 : a?.tipo === 'canon' && a.p >= 0 && queda > .8 && dado() < tino ? a.p : l[dado() * l.length | 0]; if (p === undefined) return;
  m.meta = (dado() - .5) * (1.6 - tino * 1.3) + .15; orden(m, { t: 'carga', p });
}
