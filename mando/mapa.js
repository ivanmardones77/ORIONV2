// El mapa de ataque: la nave enemiga, sus puntos, los avisos y los gestos. Lo usan igual la pantalla grande y el móvil.
import { NAVES, CARGA, LINEA, sitio, tapada } from './sim.js';
import { SECTORES, TORRES, MEDIDA, RADIO, AURA, sube$, enRuta, ULTIMA } from './torres.js';
export const A = '../assets/', PI = Math.PI;
export const carga = n => { const i = new Image(); i.src = A + n; return i; }, lista = i => i.complete && i.naturalWidth > 0;
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAVE = [['mando_art/acorazado-coro', 0], ['mando_art/portanaves-coro', 0], ['mando_art/base-coro', 0, 'mando_art/base-coro-mal'], ['v165/boss-body', PI], ['mando_art/capital-coro', PI, 'mando_art/capital-coro-mal']].map(([a, g, b]) => ({ i: carga(a + '.webp'), g, mal: b && carga(b + '.webp') }));
const PUNTOS = carga('pack_sheets/dread.webp'), TORRE = ['', '-mal'].map(x => carga(`mando_art/torre-coro${x}.webp`)), MISIL = [carga('v80_assets/missile-enemy.webp'), carga('v169_td/kami.webp')];
const BUM = [1, 2, 3, 4, 5, 6, 7, 8].map(n => carga(`mando_art/explosion-${n}.webp`)), ONDA = carga('v158/vfx-shockwave.jpg'); // fondo negro: se pinta sumando luz
const CIAN = '#57d9ff', ORO = '#ffd76a', ROJO = '#ff4a3d', VERDE = '#6dffa8';

// de pie: la nave arriba y tú abajo. tumbado: la nave a la derecha y tú a la izquierda
export function encaja(w, h, n, { arriba = 0, abajo = 0, flota = 0, td = false } = {}) {
  const [L, V] = td ? MEDIDA : NAVES[n].mide, pie = h > w * 1.05, largo = L / 2 + LINEA + flota, ancho = Math.max(V * (td ? 1 : 1.04), 660), alto = h - arriba - abajo;
  const s = pie ? Math.min(w / ancho, alto / largo) : Math.min(w / largo, alto / ancho), cx = pie ? w / 2 : w - L / 2 * s - Math.max(0, w - largo * s) * (flota > 100 ? .3 : .04), cy = pie ? arriba + L / 2 * s + Math.max(0, alto - largo * s) * .5 : arriba + alto / 2;
  return { w, h, s, cx, cy, pie, ang: pie ? PI / 2 : PI, pon: pie ? (u, v) => [cx - v * s, cy + u * s] : (u, v) => [cx - u * s, cy - v * s], lee: pie ? (x, y) => [(y - cy) / s, (cx - x) / s] : (x, y) => [(cx - x) / s, (cy - y) / s] };
}
// lo que hay bajo el dedo: un misil, o la parte viva más cercana (con margen, que los dedos son gordos)
export function busca(T, f, x, y) {
  const [u, v] = T.lee(x, y), min = 34 / T.s; let b = null, d = Math.max(75, min);
  if (f.fa === 'remate') return { p: -1 };
  for (const [id, , mu, mv] of f.mi) { const q = Math.hypot(mu - u, mv - v); if (q < d) { d = q; b = { id }; } } if (b) return b;
  d = 1; for (let p = -1; p < f.p.length; p++) { if (p >= 0 && f.p[p] <= 0) continue; const [a, c, r] = sitio(f.n, p), q = Math.hypot(a - u, c - v) / Math.max(r * 1.5, min); if (q < d) { d = q; b = { p }; } } return b;
}
// mantener: cargar · soltar: fuego · tocar un misil: derribarlo · deslizar de lado, o tocar el lado libre: virar
export function maneja(c, ve, manda) {
  const dedos = new Map(), aqui = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => {
    const F = ve(); if (!F || F.f.gu || F.f.cab || e.button > 0) return; e.preventDefault(); const [x, y] = aqui(e), b = F.f.td ? buscaTorre(F.T, F.f, x, y, manda) : busca(F.T, F.f, x, y); if (F.f.td && !b) return; if (b?.id !== undefined) return manda({ t: 'toca', id: b.id });
    const d = { v: F.T.lee(x, y)[1], t: performance.now(), p: b ? b.p : null, ya: false }; dedos.set(e.pointerId, d); try { c.setPointerCapture(e.pointerId); } catch { /* el dedo ya no está */ }
    if (b) { if (!F.f.td || F.f.to[b.p]) manda({ t: 'carga', p: b.p }); } else if (F.f.a?.k === 'rayo') { d.ya = true; manda({ t: 'vira', l: d.v < 0 ? -1 : 1 }); }
  });
  c.addEventListener('pointermove', e => { const d = dedos.get(e.pointerId), F = ve(); if (!d || d.ya || !F || F.f.td) return; const dv = (F.T.lee(...aqui(e))[1] - d.v) * F.T.s; if (Math.abs(dv) > 55 && (d.p === null || performance.now() - d.t < 420)) { d.ya = true; if (d.p !== null) manda({ t: 'suelta' }); manda({ t: 'vira', l: Math.sign(dv) }); } });
  const alza = (e, vale) => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (vale && ve()?.f.td && performance.now() - d.t < 280) { menu.i = d.p; return manda({ t: 'suelta' }); } if (d.p !== null && !d.ya) manda(vale ? { t: 'fuego', q: (performance.now() - d.t) / 1000 } : { t: 'suelta' }); };
  c.addEventListener('pointerup', e => alza(e, true)); c.addEventListener('pointercancel', e => alza(e, false)); c.addEventListener('contextmenu', e => e.preventDefault());
}
export const menu = { i: -1 }; // el hueco o la torre con las opciones abiertas en esta pantalla
export function opciones(T, f) { // las torres que se pueden poner, o la mejora, en botones junto al hueco
  const i = menu.i, S = SECTORES[f.n].huecos[i]; if (!f.td || !S) return []; const q = f.to[i], l = q ? [[Object.keys(TORRES)[q[0]], sube$(Object.keys(TORRES)[q[0]], q[1])], ['dentro', 0]] : Object.entries(TORRES).map(([k, D]) => [k, D.coste]), r = Math.min(T.w, T.h) < 500 ? 36 : 44, [x, y] = T.pon(...S), paso = r * 2 + 16, medio = (l.length - 1) / 2 * paso, cx = Math.max(medio + r + 8, Math.min(T.w - medio - r - 8, x)), R = RADIO * T.s, arriba = y - R - r * 2 - 34 > 105;
  return l.map(([k, coste], j) => ({ k, coste, mejora: !!q && k !== 'dentro', dentro: k === 'dentro', x: cx + (j - (l.length - 1) / 2) * paso, y: arriba ? y - R - r - 32 : y + R + r + 14, r, puede: k === 'dentro' ? !q[5] && f.pod >= 1 && f.b.length > 0 : coste > 0 && f.o >= coste }));
}
function buscaTorre(T, f, x, y, manda) {
  const o = opciones(T, f).find(o => Math.hypot(o.x - x, o.y - y) < o.r + 7); if (o) { if (o.puede) { manda(o.dentro ? { t: 'dentro', i: menu.i } : o.mejora ? { t: 'mejora', i: menu.i } : { t: 'pon', i: menu.i, k: o.k }); menu.i = -1; } return null; } menu.i = -1;
  const [u, v] = T.lee(x, y), min = 34 / T.s, k = f.b.filter(b => b[1] === 4).map(b => [Math.hypot(b[2] - u, b[3] - v), b[0]]).sort((a, b) => a[0] - b[0])[0]; if (k && k[0] < Math.max(80, min)) { manda({ t: 'toca', id: k[1] }); return null; }
  let p = null, d = Math.max(RADIO * 1.2, min); SECTORES[f.n].huecos.forEach(([a, b], i) => { const q = Math.hypot(a - u, b - v); if (q < d) { d = q; p = i; } }); if (p !== null) return { p };
  if (f.es2 > 0 && SECTORES[f.n].rutas.some(r => Math.hypot(PUERTA - u, r[0][1] - v) < 110)) manda({ t: 'ya' }); return null;
}
const PUERTA = -500; let sabe = false; // ya ha disparado desde dentro: no hace falta repetirle cómo
function aviso(f, nuevo) {
  if (f.fa === 'hecha') return ['¡Sector limpio!', 'Tus torres se repliegan contigo', 'bien']; if (f.fa !== 'lucha') return null; if (f.at) return ['Sobrecarga', 'Has aguantado demasiado', 'mal'];
  if (f.cab?.[8]) return f.cab[7] > 24 ? ['¡Última resistencia!', 'Aguanta y salvas la flota', 'mal'] : f.cab[5] < 35 ? ['¡Torreta dañada!', 'Levanta el escudo', 'mal'] : f.cab[7] < 8 ? ['¡Ya casi!', 'No dejes de disparar', 'bien'] : null;
  if (f.cab) return f.cab[5] < 35 ? ['¡Torreta dañada!', 'Levanta el escudo o sal', 'mal'] : !(sabe ||= f.cab[4] > 12) ? [matchMedia('(pointer:coarse)').matches ? 'Desliza el dedo' : 'Mueve la mira', 'Mantén pulsado para disparar'] : f.ba.some(b => b[3] < .3) ? ['¡Te disparan!', 'Derriba el proyectil o levanta el escudo', 'mal'] : null;
  if (menu.i >= 0) return f.to[menu.i] ? null : ['Elige torre', 'Ráfaga: rápida · Cañón: blindaje · Freno: frena']; if (f.es2 < 0) return ['Toca un hueco', 'Pon tu primera torre'];
  if (f.cd) return [f.cd[1] > 3 ? '¡Salva total!' : `¡Cadena ×${f.cd[1]}!`, 'Carga la torre dorada', 'bien'];
  if (f.b.some(b => b[1] === 4)) return ['¡Kamikaze!', 'Tócalo antes de que alcance una torre', 'mal']; if (f.b.some(b => b[2] > 640 && !b[5])) return ['¡Están llegando!', 'Levanta el escudo justo al llegar', 'mal'];
  if (f.b.some(b => b[5] > 1)) return ['¡Élite!', 'Rompe su escudo con un disparo perfecto', 'mal'];
  if (f.pod >= 1 && f.b.length > 4 && f.to.some(q => q && !q[5])) return ['¡Torreta cargada!', 'Toca una torre y entra a disparar', 'bien']; if (nuevo && f.b.length > 2 && f.to.some(q => q && !q[4])) return ['Mantén pulsada una torre', 'Y suelta en blanco']; return f.es2 > 0 ? [`Oleada ${f.ol + 1} en ${Math.ceil(f.es2)} s`, f.ol ? 'Toca el portal para adelantarla: +20' : 'Prepara tus torres'] : null;
}
// las barras y el aviso de arriba: los mismos en las dos pantallas
let antesOro = 1e9;
export function hud(f, nuevo, pausa) {
  const $ = s => document.querySelector(s), olas = SECTORES[f.n].olas.length, vi = $('#vida'), B = $('#bEsc'); vi.firstElementChild.style.transform = `scaleX(${f.v / 100})`; vi.classList.toggle('baja', f.v < 35);
  $('#malo span').textContent = f.cab?.[8] ? `Aguanta ${Math.ceil(f.cab[7])} s` : f.td ? `Oleada ${Math.max(1, f.ol)} de ${olas}` : NAVES[f.n].n; $('#malo i').style.transform = `scaleX(${f.cab?.[8] ? f.cab[7] / ULTIMA : f.td ? (olas - f.ol + (f.b.length ? 1 : 0)) / olas : f.nu})`; $('#malo').classList.toggle('abierto', !!f.ab); const R = $('#racha'); if (f.td && f.o > antesOro && !calma) R.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], 140); antesOro = f.td ? f.o : 1e9; delete R.dataset.k; R.classList.remove('urge'); $('#vida span').textContent = 'Tu flota'; R.textContent = f.td ? '◆' + f.o : f.ra > 1 ? '×' + f.ra : '';
  B.firstElementChild.style.transform = `scaleX(${f.e})`; B.classList.toggle('alto', !!f.es); B.classList.toggle('urge', !f.es && (f.td ? f.b.some(b => b[2] > 700 && !b[5]) : f.a?.k === 'canon' && f.a.r < .6));
  grita(pausa || (f.td ? aviso(f, nuevo) : consejo(f, nuevo)));
}
export function grita(c) { // [grande, pequeño, tono]
  const e = document.querySelector('#grito'), k = c ? c.join('|') : ''; if (e.dataset.k === k) return; e.dataset.k = k; e.className = c?.[2] || ''; const s = document.createElement('small'); s.textContent = c?.[1] || ''; e.replaceChildren(...(c ? [c[0], s] : []));
}
function consejo(f, nuevo) {
  if (f.fa === 'remate') return ['¡Toda la flota!', 'Mantén hasta el final y suelta']; if (f.fa !== 'lucha') return null; if (f.at) return ['Sobrecarga', 'Has aguantado demasiado', 'mal'];
  if (f.a?.k === 'rayo') return ['¡Rayo!', 'Vira al lado verde justo antes', 'mal']; if (f.a?.k === 'canon') return ['¡Cañón!', f.a.p < 0 ? 'Levanta el escudo' : 'Dispárale antes o levanta el escudo', 'mal'];
  if (f.mi.length) return [f.mi[0][1] ? '¡Cazas!' : '¡Misiles!', 'Tócalos antes de que lleguen', 'mal']; if (f.ab) return ['¡Núcleo abierto!', 'Dispárale ahora', 'bien'];
  return nuevo ? ['Ataca sus torres', 'Mantén pulsada una y suelta en blanco'] : null;
}

export const texto = (g, t, x, y, tam, col, alfa = 1) => { g.globalAlpha = alfa; g.font = `italic 900 ${tam}px OrionDisplay,Impact,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = '#050813'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.globalAlpha = 1; };
export const aro = (g, x, y, r, col, an, a0 = 0, a1 = PI * 2) => { g.beginPath(); g.arc(x, y, Math.max(0, r), a0, a1); g.strokeStyle = col; g.lineWidth = an; g.stroke(); };
const punto = (g, col, fila, x, y, r) => { if (lista(PUNTOS)) g.drawImage(PUNTOS, col * 384, fila * 384, 384, 384, x - r, y - r, r * 2, r * 2); };

export function pintaNave(g, T, f, t, { golpe = 0, du = 0, partida = 0 } = {}) {
  const N = NAVES[f.n], a = NAVE[f.n], img = a.mal && f.nu < .5 && lista(a.mal) ? a.mal : a.i, [L, V] = N.mide, late = .5 + .5 * Math.sin(t * 9);
  const cuerpo = (x0, x1) => { g.save(); g.rotate(a.g); if (a.g) [x0, x1] = [1 - x1, 1 - x0]; const w = img.naturalWidth, h = img.naturalHeight; g.drawImage(img, w * x0, 0, w * (x1 - x0), h, -L / 2 + L * x0, -V / 2, L * (x1 - x0), V); g.restore(); };
  g.save(); g.translate(T.cx, T.cy); g.rotate(T.ang); g.scale(T.s, T.s); g.translate(du + (golpe && !calma ? (Math.random() - .5) * 26 * golpe : 0), golpe && !calma ? (Math.random() - .5) * 18 * golpe : 0);
  if (lista(img)) {
    if (partida) { g.globalAlpha = Math.max(0, 1.4 - partida * .5); g.save(); g.translate(-partida * 60, partida * 22); g.rotate(-partida * .1); cuerpo(0, .5); g.restore(); g.save(); g.translate(partida * 60, -partida * 26); g.rotate(partida * .12); cuerpo(.5, 1); g.restore(); g.restore(); return; }
    cuerpo(0, 1); if (golpe > .5) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = golpe * .45; cuerpo(0, 1); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  if (f.a?.k === 'rayo') { // media pantalla en rojo y la otra libre
    const [pu, pv] = sitio(f.n, f.a.p), k = 1 - f.a.r / f.a.d, l = f.a.l, q = g.createLinearGradient(0, 0, LINEA + 500, 0); q.addColorStop(0, `rgba(255,50,40,${.1 + k * .22})`); q.addColorStop(1, `rgba(255,50,40,${.22 + k * .4})`);
    g.fillStyle = q; g.beginPath(); g.moveTo(pu, pv); g.lineTo(L / 2 + 40, 0); g.lineTo(LINEA + 700, 0); g.lineTo(LINEA + 700, l * 900); g.lineTo(L / 2, l * 900); g.fill();
    g.fillStyle = `rgba(109,255,168,${.1 + late * .1})`; g.fillRect(L / 2 + 40, l > 0 ? -900 : 0, LINEA + 700, 900);
    g.strokeStyle = VERDE; g.lineWidth = 16; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const v = -l * (110 + i * 62 + (t * 120 % 62)), u = (L / 2 + LINEA) / 2 + 60; g.globalAlpha = .9 - i * .25; g.beginPath(); g.moveTo(u - 60, v); g.lineTo(u, v - l * 44); g.lineTo(u + 60, v); g.stroke(); } g.globalAlpha = 1;
  }
  N.partes.forEach(([tipo, u, v, r], p) => {
    const vida = f.p[p], roto = vida <= 0, ataca = f.a?.p === p; g.save(); g.translate(u, v);
    if (tipo === 'canon') { const i = TORRE[roto || vida < .5 ? 1 : 0]; if (roto) g.globalAlpha = .45; if (lista(i)) g.drawImage(i, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5); g.globalAlpha = 1; } else punto(g, roto ? 2 : vida < .5 ? 1 : 0, tipo === 'lente' ? 0 : 1, 0, 0, r * 1.3);
    if (!roto) { const tapa = tapada(f.n, f.co, p); aro(g, 0, 0, r * 1.18, tapa ? '#7c8aa855' : ataca ? ROJO : '#dfe9f799', ataca ? 9 : 5); if (vida < 1) aro(g, 0, 0, r * 1.18, ORO, 9, -PI / 2, -PI / 2 + PI * 2 * vida); if (ataca && f.a.k !== 'rayo') { g.globalAlpha = .2 + late * .25; g.fillStyle = ROJO; g.beginPath(); g.arc(0, 0, r * 1.15, 0, PI * 2); g.fill(); g.globalAlpha = 1; } }
    g.restore();
  });
  const [cu, cv, cr] = N.centro, remate = f.fa === 'remate';
  if (f.ab || remate) { g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(cu, cv, 5, cu, cv, cr * 2.4); q.addColorStop(0, `rgba(255,190,90,${.55 + late * .4})`); q.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = q; g.fillRect(cu - cr * 2.5, cv - cr * 2.5, cr * 5, cr * 5); g.globalCompositeOperation = 'source-over'; punto(g, f.nu < .5 ? 1 : 0, 0, cu, cv, cr * (1.15 + late * .06)); aro(g, cu, cv, cr * 1.3, VERDE, 9); } else { g.fillStyle = '#0a1020aa'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(cu + Math.cos(i * PI / 3) * cr * .8, cv + Math.sin(i * PI / 3) * cr * .8); g.closePath(); g.fill(); g.strokeStyle = '#7c8aa8'; g.lineWidth = 7; g.stroke(); }
  if (N.coraza) { g.save(); g.rotate(f.co); const R = 418, M = PI / 2.6; g.beginPath(); g.arc(0, 0, R, -M, M); g.arc(0, 0, R * .42, M, -M, true); g.closePath(); g.fillStyle = 'rgba(255,90,60,.16)'; g.fill(); aro(g, 0, 0, R, '#ff8a5c', 20, -M, M); aro(g, 0, 0, R * .42, '#ff8a5c88', 8, -M, M); g.restore(); }
  g.restore();
  for (const [, caza, u, v] of f.mi) { const [x, y] = T.pon(u, v), i = MISIL[caza], r = 46 * T.s; g.save(); g.translate(x, y); if (u > LINEA * .6) { g.fillStyle = 'rgba(255,60,40,.3)'; g.beginPath(); g.arc(0, 0, r * 1.5, 0, PI * 2); g.fill(); } g.rotate(caza ? T.ang + PI / 2 : T.ang + PI); if (lista(i)) caza ? g.drawImage(i, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2) : g.drawImage(i, -r * 1.5, -r * .75, r * 3, r * 1.5); g.restore(); aro(g, x, y, Math.max(24, r * 1.4), ORO, 3, t * 3, t * 3 + 4.6); }
  if (f.a && f.a.k !== 'rayo') { const [u, v, r] = sitio(f.n, f.a.p), [x, y] = T.pon(u, v), k = f.a.r / f.a.d; aro(g, x, y, r * T.s * (1.25 + k * 1.9), f.a.k === 'canon' ? k < .3 ? ROJO : ORO : '#ff9a3d', f.a.k === 'canon' ? 6 : 3); }
  f.tt?.forEach(([k, niv], i) => { const [x, y] = T.pon(...puesto(i, f.tt.length)); torre(g, k, niv, x, y, T.s * .75 * Math.min(1, 6 / f.tt.length), T.ang + PI); });
  if (f.c) anillo(g, T, f, ...sitio(f.n, f.c.p));
}
export const puesto = (i, n) => [650, (i - (n - 1) / 2) * Math.min(135, 680 / n)]; // dónde se repliega cada torre contra la nave capital
export function anillo(g, T, f, u, v, r) { // tu carga: el anillo se llena, se pone blanco y, si aguantas, rojo
    const [x, y] = T.pon(u, v), R = Math.max(46, r * T.s * 1.75), k = Math.min(1, f.c.t / CARGA.llena), pasa = f.c.t > CARGA.llena + f.z, blanco = k >= 1 && !pasa, col = blanco ? '#fff' : pasa ? ROJO : CIAN;
    aro(g, x, y, R, '#050813aa', 16); aro(g, x, y, R, col, blanco ? 14 : 10, -PI / 2, -PI / 2 + PI * 2 * k); if (blanco) { g.globalCompositeOperation = 'lighter'; aro(g, x, y, R + 9, 'rgba(120,220,255,.5)', 12); g.globalCompositeOperation = 'source-over'; }
    if (blanco || pasa) texto(g, blanco ? '¡Suelta!' : '¡Ya!', x, y - R - 12, T.pie ? 25 : 30, col);
}

/* ---------- las oleadas: portal, ruta, torres y enemigos ---------- */
const CHICA = .66; // las torres, a escala con los enemigos; el hueco sigue siendo igual de grande para el dedo
const RUTA = carga('mando_art/ruta.webp'), NUDO = carga('mando_art/ruta-nudo.webp'), PAD = carga('v169_td/pad.webp'), PORTAL = carga('v169_td/gate.webp'), CUERPO = [carga('v169_td/rafaga.webp'), carga('v169_td/canon.webp'), carga('v169_td/freno.webp')], BICHO = [['drone', 88], ['ace', 96], ['mina', 128], ['porta', 190], ['kami', 92]].map(([n, w]) => [carga(`v169_td/${n}.webp`), w]);
const ELITE = ['turrets', 'hangar', 'core', 'turrets', 'core'].map(n => carga(`v169_td/boss-${n}.webp`)), dibujo = (k, n) => k === 5 ? [ELITE[n], 215] : BICHO[k]; // una élite por sector
const giro = new Map(); // hacia dónde mira cada cosa, recordado entre cuadros
const gira = (k, a) => { const b = giro.get(k) ?? a, d = Math.atan2(Math.sin(a - b), Math.cos(a - b)), r = b + d * .22; giro.set(k, r); return r; };
export function torre(g, k, niv, x, y, s, an) {
  const i = CUERPO[k], w = (k === 2 ? 158 : 205) * s * (1 + .07 * (niv - 1)); g.save(); g.translate(x, y); g.rotate(an); if (lista(i)) g.drawImage(i, -w * (k === 2 ? .5 : .333), -w / 2, w, w); g.restore();
  g.fillStyle = ORO; for (let j = 0; j < niv - 1; j++) { g.beginPath(); g.arc(x + (j - (niv - 2) / 2) * 24 * s, y + 66 * s, 8 * s, 0, PI * 2); g.fill(); }
}
const BRASA = document.createElement('canvas'); { BRASA.width = BRASA.height = 64; const g = BRASA.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,96,70,.62)'); q.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const ANCHO = 116; let calle = null; // los caminos se pintan una vez por tamaño y sector, con piezas dibujadas: tramos y nudos en los giros
function camino(T, n) {
  const k = [n, T.w, T.h, T.s, T.cx, T.cy].join(); if (calle?.k === k) return calle.c; if (!lista(RUTA) || !lista(NUDO)) return null;
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), s = T.s, an = ANCHO * s, la = an * RUTA.naturalWidth / RUTA.naturalHeight; c.width = T.w * d; c.height = T.h * d; const g = c.getContext('2d'); g.scale(d, d);
  const R = SECTORES[n].rutas.map(r => r.map(p => T.pon(...p))), nudos = new Map();
  g.lineJoin = 'round'; for (const [w, col] of [[an * 1.5, 'rgba(70,150,255,.05)'], [an * 1.3, 'rgba(70,150,255,.09)']]) { g.strokeStyle = col; g.lineWidth = w; for (const r of R) { g.beginPath(); for (const p of r) g.lineTo(...p); g.stroke(); } }
  g.shadowColor = '#000c'; g.shadowBlur = 16 * s * d; g.shadowOffsetY = 12 * s * d; g.strokeStyle = '#050813'; g.lineWidth = an * .96; for (const r of R) { g.beginPath(); for (const p of r) g.lineTo(...p); g.stroke(); } g.shadowColor = 'transparent';
  for (const r of R) r.slice(1).forEach(([x, y], i) => { const [a, b] = r[i], l = Math.hypot(x - a, y - b); g.save(); g.translate(a, b); g.rotate(Math.atan2(y - b, x - a)); for (let q = 0, o = (i * .37 % 1) * la; q < l;) { const t = Math.min(la - o, l - q), z = RUTA.naturalWidth / la; g.drawImage(RUTA, o * z, 0, t * z, RUTA.naturalHeight, q, -an / 2, t + .6, an); q += t; o = 0; } g.restore(); if (i) nudos.set([a, b].map(Math.round).join(), [a, b]); });
  const tr = SECTORES[n].rutas.flatMap(r => r.slice(1).map((p, i) => [r[i], p])); for (const [[a, b], [c1, d1]] of tr) for (const [[e, f], [h, i]] of tr) if (b === d1 && e === h && (e - a) * (e - c1) < 0 && (b - f) * (b - i) < 0) { const p = T.pon(e, b); nudos.set(p.map(Math.round).join(), p); } // y donde dos caminos se cruzan
  for (const [x, y] of nudos.values()) g.drawImage(NUDO, x - an * .62, y - an * .62, an * 1.24, an * 1.24);
  const alto = RUTA.naturalHeight, abre = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(RUTA, 60, alto * .13, alto * .3, alto * .74, an * .4, -an * .37, an * .3, an * .74); g.restore(); }; // la calzada entra en el nudo sin barandilla
  for (const [x, y] of nudos.values()) for (const [p, q] of tr) { const [a, b] = T.pon(...p), [c1, d1] = T.pon(...q), l = Math.hypot(c1 - a, d1 - b), en = ((x - a) * (c1 - a) + (y - b) * (d1 - b)) / l, fuera = Math.abs((x - a) * (d1 - b) - (y - b) * (c1 - a)) / l, h = Math.atan2(d1 - b, c1 - a); if (fuera > 2) continue; if (en > -2 && en < l - 2) abre(x, y, h); if (en > 2 && en < l + 2) abre(x, y, h + PI); }
  calle = { k, c }; return c;
}
function flechas(g, T, n, t) { // por dónde vienen: balizas que corren por el suelo
  const s = T.s; g.globalCompositeOperation = 'lighter'; g.lineWidth = 6 * s; g.lineCap = g.lineJoin = 'round'; SECTORES[n].rutas.forEach((r, i) => { const L = SECTORES[n].largo[i]; for (let d = t * 120 % 230; d < L - 20; d += 230) { const [x, y] = T.pon(...enRuta(n, i, d)), [a, b] = T.pon(...enRuta(n, i, d + 14)), q = Math.atan2(b - y, a - x); g.strokeStyle = 'rgba(255,120,80,.42)'; g.save(); g.translate(x, y); g.rotate(q); g.beginPath(); for (const o of [0, 22]) { g.moveTo((o - 8) * s, -15 * s); g.lineTo((o + 6) * s, 0); g.lineTo((o - 8) * s, 15 * s); } g.stroke(); g.restore(); } }); g.globalCompositeOperation = 'source-over';
}
export function pintaCampo(g, T, f, t, fx) {
  const S = SECTORES[f.n], s = T.s, R = RADIO * s * CHICA, late = .5 + .5 * Math.sin(t * 6); if (f.t < .2) giro.clear(); g.lineCap = g.lineJoin = 'round';
  const [ax, ay] = T.pon(LINEA, -900), [bx, by] = T.pon(LINEA, 900); g.strokeStyle = f.es ? '#bff1ff' : 'rgba(87,217,255,.55)'; g.lineWidth = f.es ? 12 : 4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  const suelo = camino(T, f.n); if (suelo) g.drawImage(suelo, 0, 0, T.w, T.h); flechas(g, T, f.n, t);
  for (const r of S.rutas) { const [x, y] = T.pon(PUERTA, r[0][1]), w = 105 * s; g.save(); g.translate(x, y); g.rotate(t * .4); if (lista(PORTAL)) g.drawImage(PORTAL, -w, -w, w * 2, w * 2); g.restore(); if (f.es2 > 0) aro(g, x, y, w * 1.08, ORO, 5 + late * 3, -PI / 2, -PI / 2 + PI * 2 * Math.min(1, f.es2 / 7)); }
  const vivo = new Map(f.b.map(b => [b[0], b])); S.huecos.forEach(([u, v], i) => {
    const [x, y] = T.pon(u, v), q = f.to[i]; if (lista(PAD)) { g.globalAlpha = q ? 1 : .85; g.drawImage(PAD, x - R * 1.15, y - R * 1.15, R * 2.3, R * 2.3); g.globalAlpha = 1; }
    if (!q) { if (f.o >= 60) { g.globalAlpha = .55 + late * .45; g.strokeStyle = VERDE; g.lineWidth = Math.max(3, 11 * s); g.beginPath(); g.moveTo(x - 24 * s, y); g.lineTo(x + 24 * s, y); g.moveTo(x, y - 24 * s); g.lineTo(x, y + 24 * s); g.stroke(); g.globalAlpha = 1; } return; }
    const [k, niv, obj, tiro, frio, rota] = q, D = Object.values(TORRES)[k], b = vivo.get(obj), al = D.al * (1 + .1 * (niv - 1)) * s; if (k === 2 && !rota) { g.fillStyle = `rgba(170,120,255,${.07 + late * .05})`; g.beginPath(); g.arc(x, y, al, 0, PI * 2); g.fill(); } if (menu.i === i || f.c?.p === i) { g.fillStyle = 'rgba(87,217,255,.08)'; g.beginPath(); g.arc(x, y, al, 0, PI * 2); g.fill(); aro(g, x, y, al, '#57d9ff88', 2); }
    let an = giro.get('t' + i) ?? -PI / 2; if (k === 2) an = t * .8; else if (b) { const [ox, oy] = T.pon(b[2], b[3]); an = gira('t' + i, Math.atan2(oy - y, ox - x)); if (tiro) { const m = R * 1.55, X = x + Math.cos(an) * m, Y = y + Math.sin(an) * m; g.globalCompositeOperation = 'lighter'; g.strokeStyle = k ? '#ffb45c' : '#8fe6ff'; g.lineWidth = Math.max(2, (k ? 15 : 7) * s); g.beginPath(); g.moveTo(X, Y); g.lineTo(ox, oy); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, (k ? 24 : 13) * s, 0, PI * 2); g.fill(); g.globalCompositeOperation = 'source-over'; if (k && !giro.get('d' + i)) fx.push({ k: 'bum', u: b[2], v: b[3], t: 0, tam: 80 }); } } giro.set('d' + i, tiro);
    if (f.cd?.[0] === i && f.c?.p !== i) { const [dx, dy] = T.pon(...S.huecos[f.cd[3]]); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,215,106,.55)'; g.lineWidth = 9 * s; g.setLineDash([22 * s, 16 * s]); g.lineDashOffset = -t * 260 * s; g.beginPath(); g.moveTo(dx, dy); g.lineTo(x, y); g.stroke(); g.setLineDash([]); const q = g.createRadialGradient(x, y, R * .3, x, y, R * 2.2); q.addColorStop(0, 'rgba(255,215,106,.75)'); q.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = q; g.fillRect(x - R * 2.2, y - R * 2.2, R * 4.4, R * 4.4); g.globalCompositeOperation = 'source-over'; aro(g, x, y, R * 1.6, ORO, 7, -PI / 2, -PI / 2 + PI * 2 * f.cd[2]); }
    if (rota) g.globalAlpha = .4; torre(g, k, niv, x, y, s * CHICA, an); g.globalAlpha = 1; if (rota) return texto(g, 'Averiada', x, y + 6, 15, ROJO); aro(g, x, y, R * 1.12, '#050813aa', 6); aro(g, x, y, R * 1.12, frio ? '#4b6b99' : '#dff7ff', frio ? 4 : 3 + late * 2, -PI / 2, -PI / 2 + PI * 2 * (1 - frio)); if (f.pod >= 1 && f.b.length) aro(g, x, y, R * (1.34 + late * .1), ORO, 4); // cargada: se puede entrar
  });
  for (const [, k, u, v, , e] of f.b) if (k === 5 && e > 1) { const [x, y] = T.pon(u, v), q = g.createRadialGradient(x, y, AURA * s * .4, x, y, AURA * s); q.addColorStop(0, 'rgba(255,70,60,.05)'); q.addColorStop(1, `rgba(255,70,60,${.2 + late * .12})`); g.fillStyle = q; g.beginPath(); g.arc(x, y, AURA * s, 0, PI * 2); g.fill(); aro(g, x, y, AURA * s, '#ff8a7a', 3); }
  for (const [id, k, u, v, vida, est] of f.b) {
    const hielo = est & 1, [x, y] = T.pon(u, v), [i, w0] = dibujo(k, f.n), w = w0 * s, a = giro.get('p' + id); let an = giro.get(id) ?? T.ang + PI / 2; if (a && (a[0] !== u || a[1] !== v)) { const [px, py] = T.pon(...a); an = gira(id, Math.atan2(y - py, x - px) + PI / 2); } giro.set('p' + id, [u, v]);
    const h = giro.get('h' + id) || [vida, -1]; if (vida < h[0]) h[1] = t; h[0] = vida; giro.set('h' + id, h);
    g.globalCompositeOperation = 'lighter'; g.drawImage(BRASA, x - w * .8, y - w * .8, w * 1.6, w * 1.6); g.globalCompositeOperation = 'source-over'; // resplandor: son naves oscuras sobre calzada oscura
    g.save(); g.translate(x, y); g.rotate(an + (k === 5 ? PI : 0)); if (lista(i)) { g.drawImage(i, -w / 2, -w / 2, w, w); if (t - h[1] < .07) { g.globalCompositeOperation = 'lighter'; g.drawImage(i, -w / 2, -w / 2, w, w); g.drawImage(i, -w / 2, -w / 2, w, w); g.globalCompositeOperation = 'source-over'; } } g.restore(); if (est > 1) { aro(g, x, y, w * .56, '#ff5a4d', 9); aro(g, x, y, w * .56, '#ffe3dc', 3); } if (hielo) { g.fillStyle = 'rgba(130,215,255,.45)'; g.beginPath(); g.arc(x, y, w * .5, 0, PI * 2); g.fill(); aro(g, x, y, w * .5, '#dff7ff', 2); }
    if (k === 4) aro(g, x, y, Math.max(24, w * .7), ORO, 4, t * 4, t * 4 + 4.6); else if (vida < 1) { g.fillStyle = '#050813cc'; g.fillRect(x - w * .4, y - w * .62, w * .8, 5); g.fillStyle = vida < .4 ? ROJO : VERDE; g.fillRect(x - w * .4, y - w * .62, w * .8 * vida, 5); }
  }
  if (f.c) anillo(g, T, f, ...S.huecos[f.c.p], RADIO * CHICA);
  for (const o of opciones(T, f)) { const D = TORRES[o.k], k = Object.keys(TORRES).indexOf(o.k); g.globalAlpha = o.puede ? 1 : .55; g.fillStyle = o.dentro ? '#8c2a1c' : '#142346'; g.beginPath(); g.arc(o.x, o.y, o.r, 0, PI * 2); g.fill(); aro(g, o.x, o.y, o.r, o.puede ? VERDE : '#7c8aa8', 4); if (o.dentro) { const q = o.r * .42; if (f.pod < 1) aro(g, o.x, o.y, o.r, ORO, 6, -PI / 2, -PI / 2 + PI * 2 * f.pod); aro(g, o.x, o.y, q, '#fff', 3); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 6; a += PI / 2) { g.moveTo(o.x + Math.cos(a) * q * .55, o.y + Math.sin(a) * q * .55); g.lineTo(o.x + Math.cos(a) * q * 1.4, o.y + Math.sin(a) * q * 1.4); } g.stroke(); } else if (o.mejora) texto(g, o.coste ? '▲' : '★', o.x, o.y + 3, o.r * .8, ORO); else torre(g, k, 1, o.x - (k === 2 ? 0 : o.r * .22), o.y - o.r * .15, o.r / 118, 0); if (!o.dentro) texto(g, o.coste ? '◆' + o.coste : 'Máx.', o.x, o.y + o.r * .78, 17, o.puede ? ORO : '#ff8a7a'); texto(g, o.dentro ? 'Entrar' : o.mejora ? 'Mejorar' : D.n, o.x, o.y + o.r + 19, 16, '#fff'); g.globalAlpha = 1; }
}

/* ---------- efectos: explosiones, salvas y letras ---------- */
export function anade(fx, e, f, bocas) { // convierte lo que ha pasado en efectos. bocas: desde dónde dispara tu flota
  const en = p => sitio(f.n, p), pon = (k, u, v, x = {}) => fx.push({ k, u, v, t: 0, ...x }), dice = (txt, u, v, col = '#fff3dc', x = {}) => pon('letra', u, v, { txt, col, dura: 1, tam: 1, ...x });
  if (e.k === 'mando') {
    if (e.perfecto || e.tipo === 'freno') pon('onda', e.u, e.v, { tam: 300 }); for (const [a, b] of e.en ? [e.en] : e.l) { pon('salva', a, b, { bu: e.u, bv: e.v, dura: .25, an: .6 + e.f * .6, d: 0, su: 0, sv: 0 }); if (!e.en) pon('bum', a, b, { tam: 44 + e.f * 16, d: .04 }); }
    if (e.en) { for (let i = 0; i < 3 + e.f * 2; i++) pon('bum', e.en[0] + (Math.random() - .5) * 230, e.en[1] + (Math.random() - .5) * 230, { tam: 85 + Math.random() * 45, d: i * .04 }); pon('onda', ...e.en, { tam: 420 }); } if (!e.salva) dice(!e.l.length ? 'Sin blanco' : e.n > 1 ? `¡Perfecto ×${e.n}!` : e.perfecto ? '¡Perfecto!' : '', e.u, e.v, e.l.length ? '#fff' : '#b9cbe0', { tam: 1.1 });
  }
  else if (e.k === 'muere') { pon('bum', e.u, e.v, { tam: [70, 75, 120, 230, 95, 250][e.b] }); if (!calma && fx.length < 160) { for (let q = 0; q < 4; q++) pon('trozo', e.u, e.v, { b: e.b, n: f.n, q, a: Math.random() * 6, w: (Math.random() - .5) * 14, x: (q % 2 ? 1 : -1) * (60 + Math.random() * 130), y: (q > 1 ? 1 : -1) * (60 + Math.random() * 130), dura: .55 + Math.random() * .3 }); pon('oro', e.u, e.v, { txt: '◆', dura: .55, d: .12, g: e.o > 15 ? 1.5 : 1 }); } if (e.b === 3 || e.b === 5) { pon('onda', e.u, e.v, { tam: 520 }); for (let i = 0; i < 5; i++) pon('bum', e.u + (Math.random() - .5) * 170, e.v + (Math.random() - .5) * 170, { tam: 130, d: i * .07 }); } if (e.roto) dice('¡Añicos!', e.u, e.v, '#bff1ff', { tam: .7, dura: .6 }); }
  else if (e.k === 'quiebra') { pon('onda', e.u, e.v, { tam: 560 }); pon('bum', e.u, e.v, { tam: 150 }); dice('¡Escudo roto!', e.u, e.v, VERDE, { tam: 1.3 }); }
  else if (e.k === 'sale' && e.por === 'resiste') { for (let i = 0; i < 3; i++) pon('onda', 120, 0, { tam: 900 + i * 500 }); dice('¡Salvados!', 120, 0, '#6dffa8', { tam: 1.7, dura: 2 }); }
  else if (e.k === 'salva') { pon('onda', 120, 0, { tam: 1100 }); dice('¡Salva total!', 120, 0, ORO, { tam: 2, dura: 1.5 }); }
  else if (e.k === 'tocada') { const [u, v] = SECTORES[f.n].huecos[e.i]; pon('bum', u, v, { tam: 190 }); pon('onda', u, v, { tam: 300 }); }
  else if (e.k === 'pone') { const [u, v] = SECTORES[f.n].huecos[e.i]; pon('onda', u, v, { tam: 230 }); if (e.niv) dice('Nivel ' + e.niv, u, v, ORO); }
  else if (e.k === 'ola') dice('¡Oleada ' + e.n + '!', 100, 0, '#ff8a5c', { tam: 1.7, dura: 1.4 });
  else if (e.k === 'apoyo') { const [bu, bv] = puesto(e.i, f.tt?.length || 1); pon('salva', e.u, e.v, { bu, bv, dura: .2, an: .6, d: 0, su: 0, sv: 0 }); pon('bum', e.u, e.v, { tam: 80, d: .04 }); }
  else if (e.k === 'fuego') { const [u, v] = en(e.p), F = e.f || 2; for (const b of bocas) pon('salva', u, v, { bu: b[0], bv: b[1], dura: .22, an: e.perfecto ? 1.7 : F, d: Math.random() * .05, su: (Math.random() - .5) * 60, sv: (Math.random() - .5) * 60 }); if (e.rebota) return dice('Rebota', u, v, '#ff8a5c'); const n = e.perfecto ? 4 : F > .5 ? 2 : 1; for (let i = 0; i < n; i++) pon('bum', u + (Math.random() - .5) * 110 * (i > 0), v + (Math.random() - .5) * 110 * (i > 0), { tam: e.perfecto ? 150 : 60 + F * 60, d: .05 + i * .05 }); if (e.perfecto) pon('onda', u, v, { tam: 420, d: .05 }); if (!e.final) dice(e.corta ? '¡Cortado!' : e.perfecto ? '¡Perfecto!' : '', u, v, e.corta ? VERDE : '#fff', { tam: 1.25 }); }
  else if (e.k === 'blindado') { const [u, v] = en(-1); dice('Blindado', u, v, '#b9cbe0'); }
  else if (e.k === 'roto') { const [u, v] = en(e.p); for (let i = 0; i < 6; i++) pon('bum', u + (Math.random() - .5) * 190, v + (Math.random() - .5) * 190, { tam: 130 + Math.random() * 90, d: i * .09 }); pon('onda', u, v, { tam: 700 }); dice('¡Destruida!', u, v, ORO, { tam: 1.3, d: .12 }); }
  else if (e.k === 'derribo') pon('bum', e.u, e.v, { tam: 95 });
  else if (e.k === 'rayo') { const [u, v] = en(e.p); pon('rayo', u, v, { l: e.lado, dura: .55 }); if (e.libre) dice('¡Esquivado!', LINEA * .75, -e.lado * 200, VERDE, { tam: 1.3 }); }
  else if (e.k === 'dano') { if (e.de === 'canon') pon('bala', LINEA, 0, { dura: .3 }); for (let i = 0; i < 3; i++) pon('bum', LINEA + 40 + Math.random() * 120, (e.v || 0) + (Math.random() - .5) * 200, { tam: 120, d: i * .06 }); }
  else if (e.k === 'bloqueo') { pon('onda', LINEA + 60, e.v || 0, { tam: e.justo ? 640 : 300 }); if (e.justo && e.p === undefined) dice('¡Devuelto!', LINEA * .8, e.v || 0, VERDE, { tam: 1.3 }); else if (e.justo) { const [u, v] = en(e.p); pon('salva', u, v, { bu: LINEA, bv: 0, dura: .3, an: 2, d: 0, su: 0, sv: 0 }); pon('bum', u, v, { tam: 170, d: .1 }); dice('¡Devuelto!', LINEA * .75, 0, VERDE, { tam: 1.3 }); } }
}
export function pintaFx(g, T, fx, dt) {
  for (const x of [...fx]) {
    x.t += dt; const t = x.t - (x.d || 0); if (t < 0) continue; const [X, Y] = T.pon(x.u, x.v), fuera = () => fx.splice(fx.indexOf(x), 1);
    if (x.k === 'bum') { const n = t / .055 | 0; if (n > 7) { fuera(); continue; } const i = BUM[n], r = x.tam * T.s * (1 + t); if (lista(i)) g.drawImage(i, X - r, Y - r, r * 2, r * 2); }
    else if (x.k === 'onda') { const k = t / .45; if (k > 1) { fuera(); continue; } const r = x.tam * T.s * (.2 + k * .8); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; if (lista(ONDA)) g.drawImage(ONDA, X - r, Y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (x.k === 'salva') { const k = t / x.dura; if (k > 1) { fuera(); continue; } const [a, b] = T.pon(x.bu, x.bv), [c, d] = T.pon(x.u + x.su, x.v + x.sv); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [an, col] of [[26, 'rgba(40,140,255,.35)'], [11, 'rgba(110,220,255,.8)'], [4, '#fff']]) { g.globalAlpha = 1 - k * k; g.strokeStyle = col; g.lineWidth = Math.max(1, an * x.an * T.s); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (x.k === 'bala') { if (t > x.dura) { fuera(); continue; } g.fillStyle = `rgba(255,70,50,${.4 * (1 - t / x.dura)})`; g.fillRect(0, 0, T.w, T.h); }
    else if (x.k === 'rayo') { const k = t / x.dura; if (k > 1) { fuera(); continue; } g.save(); g.translate(T.cx, T.cy); g.rotate(T.ang); g.scale(T.s, T.s); g.globalCompositeOperation = 'lighter'; const an = Math.sin(k * PI); for (const [w, col] of [[430, 'rgba(255,40,30,.4)'], [280, 'rgba(255,90,60,.6)'], [110, '#fff']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x.u, x.v - 20 * an); g.lineTo(2400, x.l * 330 - w * an); g.lineTo(2400, x.l * 330 + w * an); g.lineTo(x.u, x.v + 20 * an); g.fill(); } g.restore(); }
    else if (x.k === 'trozo') { const k = t / x.dura, [i, w0] = x.cara ? [x.cara, x.g * 90] : dibujo(x.b, x.n); if (k > 1) { fuera(); continue; } if (!lista(i)) continue; const a = i.naturalWidth / 2, b = i.naturalHeight / 2, w = w0 * T.s * .5, e = 1 - (1 - k) ** 2; g.save(); g.globalAlpha = Math.min(1, (1 - k) * 2); g.translate(X + x.x * T.s * e * 1.4, Y + x.y * T.s * e * 1.4); g.rotate(x.a + x.w * e); g.drawImage(i, x.q % 2 * a, (x.q >> 1) * b, a, b, -w / 2, -w / 2, w, w); g.restore(); }
    else if (x.k === 'oro') { const k = t / x.dura; if (k > 1) { fuera(); continue; } const e = k * k; g.globalAlpha = .95; g.fillStyle = ORO; const r = (T.pie ? 7 : 9) * x.g, px = X + (T.w / 2 - X) * e, py = Y + (22 - Y) * e - Math.sin(k * PI) * 30; g.beginPath(); g.moveTo(px, py - r); g.lineTo(px + r, py); g.lineTo(px, py + r); g.lineTo(px - r, py); g.fill(); g.globalAlpha = 1; }
    else if (x.k === 'letra') { const k = t / x.dura; if (k > 1 || !x.txt) { fuera(); continue; } const e = Math.min(1, t / .1), mw = Math.min(T.w / 2, (T.pie ? 30 : 42) * x.tam * x.txt.length * .3); texto(g, x.txt, Math.min(T.w - mw, Math.max(mw, X)), Math.max(80, Y - (T.pie ? 40 : 60) - t * 40), (T.pie ? 30 : 42) * x.tam * (1.6 - e * .6), x.col, Math.min(1, (1 - k) * 3)); }
  }
}
