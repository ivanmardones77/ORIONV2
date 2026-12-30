// Las oleadas: el tower defense de cada sector, sin pantalla. Mismas medidas, dedo, escudo y refuerzos que el combate contra la nave capital (sim.js).
import { CARGA, LINEA, JUSTO, DIF, blanca, tope, fuerza, azar, cuantos, ev, gasta, dana, sube, r2 } from './sim.js';
export const MEDIDA = [1160, 800], RADIO = 74, FRIO = 4, CADENA = 2.4, AURA = 190; // CADENA: segundos para seguir con la torre dorada · AURA: lo que cubre el escudo de la élite
// blin: lo que resta a cada impacto, que hace inútil la ráfaga contra las minas
export const BICHOS = {
  dron: { vida: 26, vel: 140, dano: 4, oro: 5, r: 40 }, caza: { vida: 42, vel: 215, dano: 6, oro: 7, r: 40 }, mina: { vida: 170, vel: 82, dano: 12, oro: 18, r: 56, blin: 5 }, porta: { vida: 430, vel: 62, dano: 22, oro: 45, r: 74, blin: 2 }, kami: { vida: 1, vel: 190, dano: 0, oro: 4, r: 40 }, elite: { vida: 260, vel: 62, dano: 30, oro: 40, r: 84, blin: 2 },
};
export const TORRES = {
  rafaga: { n: 'Ráfaga', s: 'Rápida. Mando: alcanza a seis', coste: 60, al: 250, dano: 7, cad: .28 },
  canon: { n: 'Cañón', s: 'Rompe blindaje. Mando: gran explosión', coste: 90, al: 280, dano: 34, cad: 1.5, zona: 105 },
  freno: { n: 'Freno', s: 'Ralentiza. Mando: congela', coste: 70, al: 215, lento: .55 },
};
const TIPOS = Object.keys(TORRES), CLASES = Object.keys(BICHOS), NIVEL = [1, 1.9, 3.3], MANDO = [1, 1.5, 2.2];
export const sube$ = (k, niv) => niv > 2 ? 0 : Math.round(TORRES[k].coste * (niv > 1 ? 1.9 : 1) / 5) * 5; // lo que cuesta el siguiente nivel
// oleadas: [quién, cuántos, cada cuánto, cuándo empieza]
export const TRUCOS = ['Toca un hueco para poner una torre. Cada derribo carga la torreta: cuando esté lista, entra unos segundos y dispara tú.', 'Entran por dos lados. Los kamikazes inutilizan torres: tócalos antes de que lleguen.', 'Las minas van blindadas y la ráfaga apenas las araña. Usa el cañón.', 'Dos rutas hasta tu línea. Congela con el freno y remata con el cañón: pega el doble.', 'La última puerta. Todo a la vez.'];
export const SECTORES = [
  { rutas: [[[-560, 0], [-360, 0], [-360, -230], [-40, -230], [-40, 230], [300, 230], [300, -60], [820, -60]]], oro: 130, prisa: 1.6, vida: 2.9, olas: [[['dron', 12, .7, 0]], [['dron', 10, .6, 0], ['elite', 1, 1, 3], ['caza', 8, .7, 5]], [['mina', 4, 2.4, 0], ['dron', 16, .5, 3], ['kami', 2, 3, 6]]] },
  { rutas: [[[-560, -240], [-200, -240], [-200, 0], [200, 0], [200, -220], [520, -220], [520, 0], [820, 0]], [[-560, 240], [-60, 240], [-60, 0], [200, 0], [200, -220], [520, -220], [520, 0], [820, 0]]], oro: 160, prisa: 1.4, vida: 3.7, olas: [[['dron', 20, .45, 0]], [['caza', 16, .6, 0], ['elite', 1, 1, 2], ['kami', 3, 2.5, 3]], [['mina', 6, 1.9, 0], ['caza', 14, .5, 5], ['kami', 3, 2, 6]]] },
  { rutas: [[[-560, -270], [400, -270], [400, 270], [-260, 270], [-260, -30], [820, -30]]], oro: 180, prisa: 1.5, vida: 5.5, olas: [[['mina', 5, 1.8, 0], ['dron', 18, .4, 4]], [['caza', 26, .4, 0], ['elite', 1, 1, 2], ['kami', 4, 2, 4]], [['porta', 1, 1, 0], ['mina', 6, 1.6, 4], ['dron', 22, .35, 8]]] },
  { rutas: [-1, 1].map(l => [[-560, 260], [-250, 260], [-250, 130], [150, 130], [150, 280], [480, 280], [480, 110], [820, 110]].map(([u, v]) => [u, v * l])), oro: 220, vida: 4.8, olas: [[['dron', 28, .32, 0], ['mina', 4, 2, 4]], [['caza', 28, .35, 0], ['elite', 2, 6, 2], ['kami', 5, 1.6, 3]], [['porta', 2, 5, 0], ['mina', 6, 1.6, 4], ['caza', 18, .4, 8], ['kami', 3, 2, 10]]] },
  { rutas: [[[-560, -280], [-330, -280], [-330, 60], [130, 60], [130, -120], [820, -120]], [[-560, 280], [-100, 280], [-100, -280], [420, -280], [420, 120], [820, 120]]], oro: 250, vida: 6, olas: [[['mina', 8, 1.2, 0], ['dron', 24, .32, 3]], [['caza', 34, .32, 0], ['elite', 2, 5, 2], ['kami', 6, 1.4, 3]], [['porta', 3, 4.5, 0], ['mina', 8, 1.4, 3], ['caza', 22, .4, 9], ['kami', 5, 1.6, 8]]] },
];
const lejos = (u, v, [[a, b], [c, d]]) => { const k = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(a + k * (c - a) - u, b + k * (d - b) - v); };
const tramos = r => r.slice(1).map((p, i) => [r[i], p]);
export const alcamino = (n, u, v) => Math.min(...SECTORES[n].rutas.flatMap(tramos).map(t => lejos(u, v, t)));
// los huecos salen solos: los puntos que más camino cubren, sin pisar la ruta ni pisarse entre ellos
for (const [n, S] of SECTORES.entries()) {
  S.largo = S.rutas.map(r => tramos(r).reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)); const pasos = S.rutas.flatMap((r, i) => Array.from({ length: S.largo[i] / 25 | 0 }, (_, k) => enRuta(n, i, k * 25))), c = [];
  for (let u = -470; u <= 650; u += 20) for (let v = -320; v <= 320; v += 20) if (alcamino(n, u, v) >= 114) c.push([u, v, pasos.filter(([a, b]) => Math.hypot(a - u, b - v) < 250).length]);
  c.sort((a, b) => b[2] - a[2]); S.huecos = []; for (const [u, v] of c) if (S.huecos.length < 7 + (n > 2) && S.huecos.every(h => Math.hypot(h[0] - u, h[1] - v) >= 172)) S.huecos.push([u, v]);
}
export function enRuta(n, i, d) { let q = d; for (const [a, b] of tramos(SECTORES[n].rutas[i])) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (q <= l) return [a[0] + (b[0] - a[0]) * q / l, a[1] + (b[1] - a[1]) * q / l]; q -= l; } return SECTORES[n].rutas[i].at(-1); }

// dentro de una torreta: x va de -1 (izquierda) a 1, y de -1 (arriba) a 1, z de 0 (encima de ti) a 1 (el portal). El camino sigue contando debajo, pero lo que ves vuela a su aire
// cad: segundos entre disparos · dano: por disparo · zona: radio del golpe · abre: lo que quita al escudo de la élite · emp: cuánto echa atrás
export const MANUAL = { rafaga: { cad: .1, dano: 17, abre: .035, emp: 5 }, canon: { cad: .85, dano: 52, zona: .24, abre: .34, emp: 60 }, freno: { cad: .1, dano: 7, zona: .2, abre: .03, emp: 0 } };
// TURNO: segundos que dura entrar en una torreta cargada · ULTIMA: segundos que hay que aguantar cuando la flota va a caer
export const TURNO = 6, ULTIMA = 20;
export const tam = z => .4 / (.4 + Math.max(0, z)), CALMA = .62; // CALMA: lo que tardan de más en llegar por ir a por ti
const GORDO = { dron: .4, caza: .5, mina: .5, porta: 1.05, kami: .48, elite: .85 }, seno = Math.sin;
const VUELA = { // a: segundos volando · s: su semilla. Devuelve [x, y, cuánto se te echa encima]
  dron: (a, s) => [seno(a * 1.5 + s) * .45 + seno(s * 3) * .4, seno(a * 2.1 + s * 2) * .34 + seno(s * 7) * .3 - .1, 0],
  caza: (a, s) => [seno(a * 1.15 + s) * .95, seno(a * 1.9 + s * 2) * .42 - .12, Math.max(0, seno(a * .9 + s)) ** 3 * .6],
  mina: (a, s) => [seno(s * 5) * .6 + seno(a * .5 + s) * .16, .12 + seno(a * .8 + s) * .1, 0],
  porta: (a, s) => [seno(a * .3 + s) * .45, -.2 + seno(a * .5) * .06, 0], elite: (a, s) => [seno(a * .7 + s) * .6, -.08 + seno(a * 1.3) * .16, Math.max(0, seno(a * .5)) ** 4 * .35],
};
export function vuelo(m, b) { // dónde se ve cada enemigo desde la cabina, y su radio
  const s = b.id * 2.4, a = b.w || 0; let x, y, z;
  if (b.tarda && b.k === 'kami') { z = Math.max(0, b.queda / SECTORES[m.n].largo[0]); x = Math.cos(a * 3.2 + s) * .75 * z; y = seno(a * 3.2 + s) * .55 * z; }
  else if (b.k === 'kami') { const [u, v] = donde(m, b.a); z = Math.min(1, Math.hypot(b.u - u, b.v - v) / 800); x = Math.cos(a * 3.2 + s) * .75 * z; y = seno(a * 3.2 + s) * .55 * z; }
  else { const [p, q, e] = VUELA[b.k](a, s), l = Math.max(0, Math.min(1, b.queda / SECTORES[m.n].largo[b.r])); z = l ** 1.7 * (1 - e); const k = 1 - z * .45; x = p * k; y = q * k; }
  return [x, y, z, GORDO[b.k] * tam(z)];
}
const vaBala = q => { const k = 1 - Math.max(0, q.t) / q.d; return [q.x + (q.a - q.x) * k * k, q.y + (.25 - q.y) * k * k, q.z * (1 - k)]; };
const sal = (m, k) => { if (!m.man) return; m.man = null; m.balas = []; for (const b of m.bichos) b.av = 0; ev(m, 'sale', { por: k }); };
function dispara(m, c, T) { // lo que hay bajo la mira. Los márgenes son generosos: se apunta con un dedo
  const D = MANUAL[T.k], d = D.dano * NIVEL[T.niv - 1] * (1 + .2 * cuantos(m, 'fragatas')), lejos = (x, y) => Math.hypot((x - c.x) * c.e, y - c.y); c.n++;
  m.balas = m.balas.filter(q => { const [x, y, z] = vaBala(q); if (lejos(x, y) > .09 + .16 * tam(z) + (D.zona || 0) * .6) return true; ev(m, 'tirada', { x: r2(x), y: r2(y), z: r2(z) }); return false; });
  let l = vivos(m).map(b => { const [x, y, , r] = vuelo(m, b); return [b, lejos(x, y) - r * 1.2 - .12]; }).filter(q => q[1] < (D.zona || 0)).sort((a, b) => a[1] - b[1]); if (!D.zona) l = l.slice(0, 1);
  for (const [b] of l) {
    if (b.esc && (b.esc -= D.abre) > 0) continue; const roto = b.esc; if (T.k === 'freno') b.hielo = Math.min(1.2, b.hielo + (c.fin ? .06 : .2)); else if (T.k === 'canon' && !BICHOS[b.k].blin) b.av = 0; // el cañón le corta el disparo a los ligeros
    golpea(m, b, d, T.k === 'canon' ? 'canon' : 'mano', roto !== 0); empuja(b, D.emp); if (b.vida <= 0) { c.co++; c.coT = 2.2; if (!c.fin) m.oro += Math.min(5, c.co - 1); }
  }
}
function cabina(m, dt) {
  const c = m.man, T = m.torres[c.i]; if ((c.q -= dt) <= 0 && !c.fin) return sal(m, 'tiempo'); c.t -= dt; if ((c.coT -= dt) <= 0) c.co = 0; if (c.f && !m.alto && c.t <= 0) { c.t = MANUAL[T.k].cad * (c.fin ? .65 : 1); dispara(m, c, T); }
  if ((c.ata -= dt) <= 0) { // atacan por turnos, para que siempre dé tiempo a responder
    const l = vivos(m).filter(b => b.k !== 'kami' && b.k !== 'mina' && !b.av && !(b.hielo > 0) && b.w > .8 && vuelo(m, b)[2] > .06 && b.queda / SECTORES[m.n].largo[b.r] < .9); c.ata = [2.4, 1.7, 1.1][m.dif] * (.7 + azar(m) * .6); if (l.length) l[azar(m) * l.length | 0].av = .6;
  }
  for (const b of vivos(m)) if (b.av > 0) { if (b.hielo > 0) b.av = 0; else if ((b.av = Math.max(0, b.av - dt)) === 0) { const [x, y, z] = vuelo(m, b); for (const a of b.k === 'elite' || b.k === 'porta' ? [-.35, 0, .35] : [0]) m.balas.push({ id: m.id++, de: b.id, x, y, z, a, t: [1.9, 1.5, 1.2][m.dif], d: [1.9, 1.5, 1.2][m.dif] }); ev(m, 'tira'); } }
  for (const q of m.balas) if ((q.t -= dt) <= 0) {
    if (!m.alto) { herida(m, m.man.fin ? [5, 8, 10][m.dif] : 12); if (!m.man) return; } else if (m.altoT <= JUSTO) { const b = m.bichos.find(b => b.id === q.de && b.vida > 0); ev(m, 'devuelta'); sube(m); if (b) { b.esc = 0; golpea(m, b, 160, 'mano', true); } } else { gasta(m, 9); ev(m, 'para'); }
  }
  m.balas = m.balas.filter(q => q.t > 0);
}
function herida(m, d) { const c = m.man; c.vida -= d; c.co = 0; ev(m, 'cabina', { d }); if (c.vida <= 0 && c.fin) { m.vida = 0; m.fase = 'perdida'; sal(m, 'fin'); ev(m, 'fin', { gana: false }); } else if (c.vida <= 0) { m.torres[c.i].rota = 6; ev(m, 'tocada', { i: c.i }); sal(m, 'rota'); } }

// la última resistencia: una vez por sector, el golpe que hundiría la flota te mete en tu mejor torreta contra una horda. Aguantar la salva; caer es la derrota
const HORDA = { dron: 7, caza: 6, mina: 9, porta: 13, kami: 4.5 }; // segundos que tarda cada uno en llegar hasta ti
const APRIETA = { rafaga: [.2, .4], canon: [.16, .6], freno: [.14, .9] }; // con cada torreta: segundos entre enemigos y cuánta vida traen
function ultima(m) {
  const i = m.torres.flatMap((T, i) => T ? [i] : []).sort((a, b) => (m.torres[a].k === 'freno') - (m.torres[b].k === 'freno') || m.torres[b].niv - m.torres[a].niv)[0]; if (m.epica || i === undefined) return false;
  m.epica = true; m.vida = 1; m.bichos = []; m.cola = []; m.balas = []; m.carga = m.cad = null; m.alto = false; m.escudo = tope(m); m.torres[i].rota = 0; m.man = { i, x: 0, y: 0, e: 1, f: false, t: 0, n: 0, vida: 100, co: 0, coT: 0, ata: 3, q: ULTIMA, fin: true, sig: 1.4 }; ev(m, 'entra', { i, fin: 1 }); return true;
}
function horda(m, dt) {
  const c = m.man, L = SECTORES[m.n].largo[0], p = 1 - c.q / ULTIMA; cabina(m, dt); if (!m.man) return;
  if (c.q <= 0) { m.bichos = []; m.vida = [50, 40, 30][m.dif]; m.oro += 100; for (const T of m.torres) if (T) T.rota = 0; return sal(m, 'resiste'); }
  if ((c.sig -= dt) <= 0 && c.q > 1.5 && m.bichos.length < 60) {
    c.sig = APRIETA[m.torres[c.i].k][0] * [1.25, 1, .85][m.dif] * (1 - .6 * p); const r = azar(m), k = p > .5 && !c.porta ? 'porta' : p < .2 || r < .5 ? 'dron' : r < .8 ? 'caza' : r < .9 ? 'kami' : 'mina', vida = BICHOS[k].vida * APRIETA[m.torres[c.i].k][1] * NIVEL[m.torres[c.i].niv - 1] * DIF[m.dif].vida, [u, v] = enRuta(m.n, 0, 0); if (k === 'porta') c.porta = true;
    m.bichos.push({ id: m.id++, k, r: 0, d: 0, u, v, vida, max: vida, hielo: 0, lento: 1, queda: L, sale: 9, a: null, emp: 0, esc: 0, w: 0, tarda: HORDA[k] });
  }
  for (const b of m.bichos) {
    if (!(b.vida > 0)) continue; if (b.hielo > 0) { b.hielo -= dt; continue; } b.w += dt; b.queda = Math.min(L, b.queda + b.emp) - L / b.tarda * dt; b.emp = 0;
    if (b.queda <= 0) { b.vida = 0; if (m.alto) { gasta(m, 9); ev(m, 'para'); } else { herida(m, (b.k === 'dron' || b.k === 'caza' ? 5 : 10) * [.5, .75, 1][m.dif]); if (!m.man) return; } }
  }
  m.bichos = vivos(m);
}

export function crea({ n = 0, dif = 1, ref = [], vida = 100, semilla = 1 } = {}) {
  return { td: true, n, dif, ref, s: semilla >>> 0 || 1, t: 0, vida, escudo: 100 * (1 + .4 * ref.filter(x => x === 'escudo').length), alto: false, altoT: 9, sinEsc: 0, carga: null, cad: null, atasco: 0, racha: 0, mejor: 0, golpes: 0, perfectos: 0, bajas: 0, pod: 0, tanda: 1, epica: false, man: null, balas: [],
    oro: SECTORES[n].oro + (dif ? 0 : 40), torres: SECTORES[n].huecos.map(() => null), bichos: [], cola: [], ola: 0, espera: n ? 12 : 1e9, id: 1, escoltaT: 0, fase: 'lucha', ev: [] };
}
const vivos = m => m.bichos.filter(b => b.vida > 0), donde = (m, i) => SECTORES[m.n].huecos[i];
const cerca = (m, i, al) => { const [u, v] = donde(m, i); return vivos(m).filter(b => b.k !== 'kami' && Math.hypot(b.u - u, b.v - v) < al).sort((a, b) => a.queda - b.queda); }; // primero, el que está más cerca de llegar
function golpea(m, b, d, k, rompe) { // el escudo de la élite solo cae con un disparo perfecto
  if (b.esc) { if (!rompe) return; b.esc = 0; b.hielo = 1.5; return ev(m, 'quiebra', { u: Math.round(b.u), v: Math.round(b.v) }); }
  const B = BICHOS[b.k], roto = k === 'canon' && b.hielo > 0; b.vida -= Math.max(1, (d - (k === 'canon' ? 0 : B.blin || 0)) * (roto ? 2 : 1)); if (b.vida > 0) return;
  const w = m.man && vuelo(m, b).map(r2); b.vida = 0; m.bajas++; if (!m.man?.fin) m.oro += B.oro; if (!m.man && m.pod < 1 && (m.pod = Math.min(1, m.pod + 1 / m.tanda)) === 1) ev(m, 'cargada'); ev(m, 'muere', { ...(w && { w }), u: Math.round(b.u), v: Math.round(b.v), b: CLASES.indexOf(b.k), roto, o: m.man?.fin ? 0 : B.oro, ult: !m.man?.fin && !m.cola.length && !vivos(m).length });
}
const cubre = (m, b) => m.bichos.some(e => e.esc && e !== b && e.vida > 0 && Math.hypot(e.u - b.u, e.v - b.v) < AURA);
const empuja = (b, e) => { if (b.vida > 0 && b.a === null) b.emp = Math.max(b.emp, e * (BICHOS[b.k].blin ? .35 : 1)); };
function mando(m, q) { // el disparo que das tú: mucho más que el automático. Los perfectos seguidos en la torre dorada hacen cadena: ×2, ×3 y salva total
  const { p } = m.carga; m.carga = null; if (q < CARGA.toque) return; const z = blanca(m), perfecto = q >= CARGA.llena && q <= CARGA.llena + z, n = perfecto ? (m.cad?.p === p ? m.cad.n + 1 : 1) : 0;
  if (perfecto) { sube(m); m.perfectos++; } m.torres[p].frio = FRIO; m.cad = null; descarga(m, p, fuerza(q, z), perfecto, Math.max(1, Math.min(3, n)));
  if (n > 3) { ev(m, 'salva'); m.torres.forEach((T, i) => { if (T && i !== p && !(T.rota > 0)) descarga(m, i, 1.5, true, 1, true); }); }
  else if (n) { const l = m.torres.flatMap((T, i) => T && i !== p && !(T.rota > 0) ? [i] : []); if (l.length) { const s = l[azar(m) * l.length | 0]; m.torres[s].frio = 0; m.cad = { p: s, n, t: CADENA, de: p }; ev(m, 'cadena', { p: s, n: n + 1 }); } }
}
function descarga(m, p, F, perfecto, n, salva) {
  const T = m.torres[p], [u, v] = donde(m, p), d = F * n * MANDO[T.niv - 1] * (1 + .2 * cuantos(m, 'fragatas')) * (1 + Math.min(.5, m.racha * .1)); let l = [], en = null;
  const prim = l => perfecto ? l.sort((a, b) => (b.esc || 0) - (a.esc || 0)) : l, da = (b, x, e) => { golpea(m, b, x, T.k, perfecto); empuja(b, e * Math.min(2, F)); }; // el perfecto busca antes a la élite
  if (T.k === 'rafaga') { l = prim(cerca(m, p, 560)).slice(0, 6); for (const b of l) da(b, 40 * d, 22); }
  else if (T.k === 'canon') { const b = prim(cerca(m, p, 720))[0]; if (b) { en = [Math.round(b.u), Math.round(b.v)]; l = [b]; for (const x of vivos(m)) if (Math.hypot(x.u - b.u, x.v - b.v) < 180) da(x, 95 * d, 45); } }
  else { l = cerca(m, p, 460); for (const b of l) { if (b.esc && perfecto) golpea(m, b, 0, T.k, true); b.hielo = Math.max(b.hielo, Math.min(4, 1.6 * d)); } }
  ev(m, 'mando', { p, tipo: T.k, perfecto, n, salva, f: r2(F), l: l.map(b => [Math.round(b.u), Math.round(b.v)]), en, u, v });
}
const lanza = m => { if (m.ola >= SECTORES[m.n].olas.length) return; m.cola = SECTORES[m.n].olas[m.ola++].flatMap(([k, c, g, t0]) => Array.from({ length: c }, (_, i) => ({ k, t: t0 + i * g, r: i % SECTORES[m.n].rutas.length }))); m.espera = 0; m.tanda = m.cola.length; ev(m, 'ola', { n: m.ola }); };
function sale(m, k, r, d = 0) { const [u, v] = enRuta(m.n, r, d), vida = BICHOS[k].vida * SECTORES[m.n].vida * (.5 + [.15, .22, .3][m.dif] * m.ola) * DIF[m.dif].vida, b = { id: m.id++, k, r, d, u, v, vida, max: vida, hielo: 0, lento: 1, queda: SECTORES[m.n].largo[r] - d, sale: 4, a: null, emp: 0, esc: k === 'elite' ? 1 : 0 }; if (k === 'kami') { const l = m.torres.flatMap((t, i) => t ? [i] : []); if (!l.length) return; b.a = l[azar(m) * l.length | 0]; } m.bichos.push(b); return b; }

// dentro {i} · fuera · mira {x,y,e,f}: dónde apuntas, cuánto más ancha que alta es tu pantalla y si disparas
// órdenes: pon {i,k} · mejora {i} · ya (adelanta la oleada) · carga {p} · fuego {q} · suelta · toca {id} · escudo {v}
export function orden(m, o) {
  if (!o || m.fase !== 'lucha') return; const i = Math.trunc(Number(o.i ?? o.p));
  if (o.t === 'pon') { const c = Object.hasOwn(TORRES, o.k) && TORRES[o.k].coste; if (!c || m.torres[i] !== null || m.oro < c) return; m.oro -= c; m.torres[i] = { k: o.k, niv: 1, t: 0, frio: 0, rota: 0, obj: 0, tiro: 9 }; if (m.espera > 99) m.espera = 7; ev(m, 'pone', { i }); }
  else if (o.t === 'mejora') { const T = m.torres[i], c = T && sube$(T.k, T.niv); if (!c || m.oro < c) return; m.oro -= c; T.niv++; ev(m, 'pone', { i, niv: T.niv }); }
  else if (o.t === 'ya') { if (m.cola.length || vivos(m).length || m.espera > 99 || m.ola >= SECTORES[m.n].olas.length) return; m.oro += 20; lanza(m); }
  else if (o.t === 'dentro') { const T = m.torres[i]; if (!T || T.rota > 0 || m.man || m.pod < 1 || !vivos(m).length) return; m.pod = 0; m.carga = m.cad = null; m.alto = false; m.man = { i, x: 0, y: 0, e: 1, f: false, t: 0, n: 0, vida: 100, co: 0, coT: 0, ata: 1.6, q: TURNO }; ev(m, 'entra', { i }); }
  else if (o.t === 'fuera') { if (!m.man?.fin) sal(m, 'tu'); }
  else if (o.t === 'mira') { const c = m.man, [x, y, e] = [o.x, o.y, o.e].map(Number); if (!c || ![x, y, e].every(Number.isFinite)) return; c.x = Math.max(-1.2, Math.min(1.2, x)); c.y = Math.max(-1.2, Math.min(1.2, y)); c.e = Math.max(.3, Math.min(4, e)); c.f = !!o.f; }
  else if (o.t === 'carga') { const T = m.torres[i]; if (m.man || !T || T.frio > 0 || T.rota > 0 || m.atasco > 0) return; m.alto = false; m.carga = { p: i, t: 0 }; }
  else if (o.t === 'fuego') { if (!m.carga) return; const q = Number(o.q), t = m.carga.t; mando(m, Number.isFinite(q) && Math.abs(q - t) < .5 ? q : t); }
  else if (o.t === 'suelta') m.carga = null;
  else if (o.t === 'toca') { const b = m.bichos.find(b => b.id === o.id && b.k === 'kami' && b.vida > 0); if (b) golpea(m, b, 99, 'mano'); }
  else if (o.t === 'escudo') { const v = !!o.v && m.escudo > 5; if (v && !m.alto) { m.altoT = 0; m.carga = null; ev(m, 'escudo'); } m.alto = v; }
}
export function paso(m, dt) {
  m.t += dt; if (m.fase !== 'lucha') return; m.altoT += dt; if (m.atasco > 0) m.atasco -= dt;
  if (m.cad && m.carga?.p !== m.cad.p && (m.cad.t -= dt) <= 0) { m.cad = null; ev(m, 'corta'); }
  if (m.carga && (m.carga.t += dt) > CARGA.salta) { m.torres[m.carga.p].frio = FRIO; m.carga = m.cad = null; m.atasco = 1.1; m.racha = 0; ev(m, 'sobrecarga'); }
  if (m.alto) gasta(m, 26 * dt); else if ((m.sinEsc -= dt) <= 0) m.escudo = Math.min(tope(m), m.escudo + 24 * dt);
  if (m.man?.fin) return horda(m, dt);
  if (m.cola.length) { for (const c of m.cola) c.t -= dt; for (const c of m.cola.filter(c => c.t <= 0)) sale(m, c.k, c.r); m.cola = m.cola.filter(c => c.t > 0); }
  else if (!m.bichos.length) { if (m.ola >= SECTORES[m.n].olas.length) { m.fase = 'hecha'; m.carga = null; m.alto = false; sal(m, 'hecha'); return ev(m, 'hecha'); } if (m.espera === 0) { m.espera = 7; m.oro += 25; ev(m, 'calma'); } else if ((m.espera -= dt) <= 0) lanza(m); }
  const calma = m.man ? CALMA : 1; if (m.man) cabina(m, dt);
  for (const b of m.bichos) {
    if (!(b.vida > 0)) continue; if (m.man && !(b.hielo > 0)) b.w = (b.w || 0) + dt; if (m.man && b.k === 'kami') b.a = m.man.i; // quien está dentro atrae a los kamikazes
    const B = BICHOS[b.k]; if (b.emp > 0) { const e = Math.min(b.emp, 380 * dt, b.d); b.d -= e; b.queda += e; b.emp = e ? b.emp - e : 0; [b.u, b.v] = enRuta(m.n, b.r, b.d); continue; } if (b.hielo > 0) { b.hielo -= dt; continue; } const vel = B.vel * (SECTORES[m.n].prisa || 1) * b.lento * calma * dt;
    if (b.a !== null) { const [u, v] = donde(m, b.a), q = Math.hypot(u - b.u, v - b.v); if (q < 60) { b.vida = 0; if (m.man) { if (m.alto) { gasta(m, 25); ev(m, 'para'); } else herida(m, 45); continue; } const T = m.torres[b.a]; T.rota = 6; if (m.carga?.p === b.a) m.carga = null; if (m.cad?.p === b.a) m.cad = null; ev(m, 'tocada', { i: b.a }); } else { b.u += (u - b.u) / q * vel; b.v += (v - b.v) / q * vel; } continue; }
    b.d += vel; b.queda -= vel; [b.u, b.v] = enRuta(m.n, b.r, b.d); if (b.k === 'porta' && (b.sale -= dt) <= 0) { b.sale = 5; const x = sale(m, 'kami', b.r, 0); if (x) { x.u = b.u; x.v = b.v; } }
    if (b.queda <= 0) { b.vida = 0; if (m.alto) { const justo = m.altoT <= JUSTO * 1.6; ev(m, 'bloqueo', { justo, v: Math.round(b.v) }); if (justo) { sube(m); for (const x of vivos(m)) if (x.queda < 420) golpea(m, x, 70, 'mano'); } else gasta(m, B.dano * 1.2); } else if (B.dano * DIF[m.dif].dano >= m.vida && ultima(m)) return; else { dana(m, B.dano, 'bicho', Math.round(b.v)); if (m.fase !== 'lucha') return sal(m, 'fin'); } }
  }
  m.bichos = vivos(m); for (const b of m.bichos) b.lento = 1;
  if (cuantos(m, 'escolta') && (m.escoltaT += dt * cuantos(m, 'escolta')) > 3) { const b = m.bichos.find(b => b.k === 'kami'); if (b) { m.escoltaT = 0; golpea(m, b, 99, 'mano'); } }
  m.torres.forEach((T, i) => {
    if (!T) return; if (m.man?.i === i) { T.obj = 0; return; } T.frio = Math.max(0, T.frio - dt); T.tiro += dt; if (T.rota > 0) { T.rota -= dt; T.obj = 0; return; } const D = TORRES[T.k], al = D.al * (1 + .1 * (T.niv - 1));
    if (D.lento) { for (const b of cerca(m, i, al)) b.lento = Math.min(b.lento, D.lento - .1 * (T.niv - 1)); return; }
    const b = cerca(m, i, al).find(b => !b.esc); T.obj = b ? b.id : 0; if ((T.t -= dt) > 0 || !b) return; T.t = D.cad; T.tiro = 0; const d = D.dano * NIVEL[T.niv - 1];
    if (D.zona) for (const x of vivos(m)) { if (x.k !== 'kami' && Math.hypot(x.u - b.u, x.v - b.v) < D.zona) golpea(m, x, d * (cubre(m, x) ? .35 : 1), 'canon'); } else golpea(m, b, d * (cubre(m, b) ? .35 : 1), 'rafaga');
  });
}
// b: [id, clase, u, v, vida, 1 helado + 2 con escudo] · cd: la cadena, [torre dorada, cuánto valdrá, tiempo 0-1, de qué torre viene] · to: por hueco, 0 o [tipo, nivel, objetivo, ha disparado ahora, enfriado 0-1, rota]
export const foto = m => ({ td: 1, n: m.n, t: r2(m.t), fa: m.fase, v: r2(m.vida), e: r2(m.escudo / tope(m)), es: m.alto ? 1 : 0, ra: m.racha, at: m.atasco > 0 ? 1 : 0, z: r2(blanca(m)), o: m.oro, pod: r2(m.pod), ol: m.ola, es2: m.espera > 99 ? -1 : m.cola.length || m.bichos.length ? 0 : r2(m.espera), mi: [], p: [],
  c: m.carga && { p: m.carga.p, t: r2(m.carga.t) }, b: m.bichos.map(b => [b.id, CLASES.indexOf(b.k), Math.round(b.u), Math.round(b.v), r2(b.vida / b.max), (b.hielo > 0 ? 1 : 0) + (b.esc ? 2 : 0), ...(m.man ? [...vuelo(m, b).map(r2), b.av > 0 ? 1 : 0] : [])]), ...(m.man && { cab: [m.man.i, r2(m.man.x), r2(m.man.y), m.man.f ? 1 : 0, m.man.n, Math.round(m.man.vida), m.man.co, r2(Math.max(0, m.man.q)), m.man.fin ? 1 : 0], ba: m.balas.map(q => [q.id, ...vaBala(q).map(r2)]) }), cd: m.cad && [m.cad.p, m.cad.n + 1, r2(m.cad.t / CADENA), m.cad.de], to: m.torres.map(T => T ? [TIPOS.indexOf(T.k), T.niv, T.obj, T.tiro < .09 ? 1 : 0, r2(T.frio / FRIO), T.rota > 0 ? 1 : 0] : 0) });
export const reserva = m => m.torres.flatMap((T, i) => T ? [[TIPOS.indexOf(T.k), T.niv, i]] : []); // las que pelean luego: contra la nave capital, o cada una en su hueco en el contraataque

export function artillero(m, tino, dado) { // jugador automático dentro de la torreta: va a lo que más cerca está, con pulso y reflejos según su tino
  const c = m.man; if (!c) return; if ((c.piensa = (c.piensa || 0) - 1 / 60) <= 0) { c.piensa = .55 - tino * .4; const l = [...m.balas.map(q => [vaBala(q), .1]), ...vivos(m).map(b => [vuelo(m, b), b.k === 'kami' ? .15 : .3])].sort((a, b) => a[0][2] + a[1] - b[0][2] - b[1])[0]; c.va = l && [l[0][0] + (dado() - .5) * (1 - tino) * .3, l[0][1] + (dado() - .5) * (1 - tino) * .3]; }
  const [x, y] = c.va || [c.x, c.y], k = .06 + tino * .16; orden(m, { t: 'mira', x: c.x + (x - c.x) * k, y: c.y + (y - c.y) * k, e: 1.9, f: !!c.va });
}
// jugador automático: tino 0 (nada) a 1 (muy bueno). solo: usa un único tipo de torre, para ver si hay una que gane siempre
export function bot(m, tino, dado, solo) {
  if (!tino) return; if (m.man) return artillero(m, tino, dado); if (!m.quieto && m.pod === 1 && m.bichos.length > 5 && dado() < .02) { const l = m.torres.flatMap((T, i) => T && !(T.rota > 0) ? [i] : []); if (l.length) return orden(m, { t: 'dentro', i: l[dado() * l.length | 0] }); }
  const k = m.bichos.filter(b => b.k === 'kami')[0]; if (k && dado() < tino * .05) orden(m, { t: 'toca', id: k.id });
  const llega = m.bichos.some(b => b.k !== 'kami' && b.queda < 25); if (llega && !m.alto && dado() < tino * .3) orden(m, { t: 'escudo', v: 1 }); else if (m.alto && !m.bichos.some(b => b.queda < 90)) orden(m, { t: 'escudo', v: 0 });
  if (dado() < .02 + tino * .05) { const orden1 = solo ? [solo] : ['rafaga', 'canon', 'freno', 'canon', 'rafaga', 'canon', 'rafaga', 'freno'], n = m.torres.filter(Boolean).length, h = m.torres.indexOf(null), k2 = orden1[n % orden1.length]; if (h >= 0 && n < 5) orden(m, { t: 'pon', i: h, k: k2 }); else { const l = m.torres.flatMap((T, i) => T && T.niv < 3 ? [i] : []); if (l.length) orden(m, { t: 'mejora', i: l[dado() * l.length | 0] }); else if (h >= 0) orden(m, { t: 'pon', i: h, k: k2 }); } }
  if (m.quieto) return; if (m.carga) { if (m.carga.t > CARGA.llena + m.meta) { orden(m, { t: 'fuego' }); m.descansa = .3 + (1 - tino) * 2; } return; } if ((m.descansa = (m.descansa || 0) - 1 / 60) > 0 || m.alto || !m.bichos.length) return;
  const l = m.torres.flatMap((T, i) => T && !T.frio && !(T.rota > 0) ? [i] : []); if (l.length) { m.meta = (dado() - .5) * (1.6 - tino * 1.3) + .15; orden(m, { t: 'carga', p: m.cad && dado() < tino ? m.cad.p : l[dado() * l.length | 0] }); }
}
