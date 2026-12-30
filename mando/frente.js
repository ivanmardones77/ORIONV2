// El Contraataque en pantalla: cámara, campo, ejércitos, gestos y botones. Lo usan igual el PC y el móvil. Las reglas están en guerra.js.
import { MUNDO, CASA, INTRO, COGE, PILOTO, FUEGO, PUNTOS, FORTALEZA } from './guerra.js';
import { SECTORES } from './torres.js';
import { A, PI, carga, lista, encaja, grita, torre, aro, texto } from './mapa.js';
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, CIAN = '#57d9ff', ORO = '#ffd76a', ROJO = '#ff4a3d', VERDE = '#6dffa8', lim = (x, a, b) => Math.max(a, Math.min(b, x));
const uno = n => [carga(n + '.webp')], cuatro = n => [1, 2, 3, 4].map(i => carga(`${n}${i}.webp`));
const ARTE = [[uno('v107_art/tank'), 92], [cuatro('mando_art/mecha-orion-'), 124], [uno('v114_art/mara'), 84], [uno('v113_sprites/armored'), 92], [cuatro('mando_art/mecha-coro-'), 132], [uno('v169_td/drone'), 88]], RESTO = ['mando_art/tanque-orion-mal', 'mando_art/mecha-orion-1', 'mando_art/caza-orion-mal', 'mando_art/tanque-coro-mal', 'mando_art/mecha-coro-1', 'v169_td/drone'].map(n => carga(n + '.webp'));
const PUNTO = PUNTOS.map(([k]) => carga(`mando_art/punto-${k}.webp`)), NOMBRE = { silo: 'Silo', reactor: 'Reactor', taller: 'Taller' }, BASE = ['orion', 'coro'].map(b => ['', '-mal'].map(x => carga(`mando_art/base-${b}${x}.webp`))), TORRETA = ['', '-mal'].map(x => carga(`mando_art/torre-coro${x}.webp`)), MISIL = ['orion', 'coro'].map(n => carga(`mando_art/misil-${n}.webp`)), PAD = carga('v169_td/pad.webp'), SUELO = carga('mando_art/suelo-corredor.webp'), CASCO = carga('mando_art/suelo-casco.webp'), BURBUJA = carga('v80_assets/shield-bubble.webp'), NAVES = ['mando_art/acorazado-orion', 'mando_art/portanaves-orion', 'mando_art/acorazado-coro'].map(n => carga(n + '.webp'));
const lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
// los dibujos grandes se guardan ya reducidos: con cien unidades, reducirlos en cada cuadro cuesta demasiado
const MINI = new Map(); function mini(i, w, pinta) { if (!lista(i)) return null; const n = Math.ceil(2 ** (Math.ceil(Math.log2(Math.max(8, w)) * 3) / 3)), k = i.src + n + (pinta || ''); let c = MINI.get(k); if (!c) { if (MINI.size > 220) MINI.clear(); const e = n / Math.max(i.naturalWidth, i.naturalHeight); c = lienzo(i.naturalWidth * e, i.naturalHeight * e); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); if (pinta) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = pinta; x.fillRect(0, 0, c.width, c.height); } MINI.set(k, c); } return c; }
const pon = (g, i, x, y, w, an, pinta) => { const c = mini(i, w * (g.getTransform().a || 1), pinta); if (!c) return; const e = w / Math.max(c.width, c.height); g.save(); g.translate(x, y); g.rotate(an); g.drawImage(c, -c.width * e / 2, -c.height * e / 2, c.width * e, c.height * e); g.restore(); };
const HUMO = lienzo(64, 64); { const x = HUMO.getContext('2d'), q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(38,30,34,.75)'); q.addColorStop(1, 'rgba(38,30,34,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }

/* ---------- la cámara: empieza donde estaban las oleadas y se aleja hasta que se ve todo ---------- */
const S = { giro: new Map(), humo: [], naves: [], trazos: new Map(), foco: null, destello: 0, luz: 0, t: 0, suelo: null, sig: 3, paso: -1, cambia: 0 };
const META = [['Toma el silo', 'Alimenta su muralla y su superarma'], ['Rompe la muralla', 'Mantén el fuego sobre ella'], ['Destruye las torretas', 'Protegen el núcleo'], ['¡Al núcleo!', 'Dispárale con todo']];
export function camara(w, h, op, f, dt) {
  const { arriba, abajo } = op.guerra, pie = h > w * 1.05, L = MUNDO.u1 - MUNDO.u0, V = MUNDO.v * 2, alto = h - arriba - abajo, a = encaja(w, h, f.n, { ...op, td: true }), s = pie ? Math.min(w / V, alto / L) : Math.min(w / L, alto / V), um = (MUNDO.u0 + MUNDO.u1) / 2 * s, B = { s, cx: pie ? w / 2 : w / 2 + um, cy: pie ? arriba + alto / 2 - um : arriba + alto / 2 };
  let k = lim((f.t - .7) / (INTRO - 1), 0, 1); k = calma ? 1 : k * k * (3 - 2 * k); let e = Math.exp(Math.log(a.s) * (1 - k) + Math.log(B.s) * k), cx = a.cx + (B.cx - a.cx) * k, cy = a.cy + (B.cy - a.cy) * k;
  const F = S.foco; if (F && !calma) { F.t += dt; const q = F.t / F.dura; if (q >= 1) S.foco = null; else { const z = 1 + F.z * Math.sin(PI * Math.min(1, q * 1.15)) ** 2, X = pie ? cx - F.v * e : cx - F.u * e, Y = pie ? cy + F.u * e : cy - F.v * e; cx = X + (cx - X) * z; cy = Y + (cy - Y) * z; e *= z; } }
  return { w, h, s: e, cx, cy, pie, k, ang: pie ? PI / 2 : PI, pon: pie ? (u, v) => [cx - v * e, cy + u * e] : (u, v) => [cx - u * e, cy - v * e], lee: pie ? (x, y) => [(y - cy) / e, (cx - x) / e] : (x, y) => [(cx - x) / e, (cy - y) / e] };
}

/* ---------- el suelo guarda cráteres y restos ---------- */
const MU = 2300, MV = 1200, LARGO = 5600; // lo que cubre, desde el centro del mapa
function nuevoSuelo(n, w) {
  if (!lista(SUELO)) return null; const e = w < 900 ? .42 : .6, c = lienzo(LARGO * e, MV * 2 * e), x = c.getContext('2d'); x.scale(e, e); x.save(); x.scale(.72, .72); x.fillStyle = x.createPattern(SUELO, 'repeat'); x.fillRect(0, 0, 7800, 3400); x.restore();
  x.globalCompositeOperation = 'multiply'; const q = x.createLinearGradient(MU - CASA[0][0], 0, MU - CASA[1][0], 0); q.addColorStop(0, '#a9a4c4'); q.addColorStop(.5, '#b99fa0'); q.addColorStop(1, '#54486e'); x.fillStyle = q; x.fillRect(0, 0, LARGO, 2400); x.globalCompositeOperation = 'source-over';
  S.suelo = { c, x, e, n }; for (let i = 0; i < 26; i++) crater(MUNDO.u0 + Math.random() * 2700, (Math.random() - .5) * 1500, 40 + Math.random() * 90, .4); return S.suelo;
}
function crater(u, v, r, alfa = .8) { const x = S.suelo?.x; if (!x) return; const X = MU - u, Y = MV - v, q = x.createRadialGradient(X, Y, r * .1, X, Y, r); q.addColorStop(0, `rgba(20,10,16,${alfa})`); q.addColorStop(.55, `rgba(34,16,18,${alfa * .75})`); q.addColorStop(1, 'rgba(34,16,18,0)'); x.fillStyle = q; x.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 9 * PI, p = r * (.72 + Math.random() * .4); x.lineTo(X + Math.cos(a) * p, Y + Math.sin(a) * p); } x.fill(); }
function resto(u, v, k) { const x = S.suelo?.x, w = ARTE[k][1] * .95; if (!x) return; x.globalAlpha = .85; pon(x, RESTO[k], MU - u, MV - v, w, Math.random() * 6.3, 'rgba(12,8,14,.68)'); x.globalAlpha = 1; }
const humea = (u, v, dura = 14, tam = 1) => { S.humo.push({ u, v, t: 0, dura, tam, f: Math.random() * 9 }); if (S.humo.length > 24) S.humo.shift(); };

/* ---------- lo que ha pasado, en efectos ---------- */
export function anadeGuerra(fx, e, f) {
  const p = (k, u, v, x = {}) => fx.push({ k, u, v, t: 0, ...x }), dice = (txt, u, v, col = '#fff', x = {}) => p('letra', u, v, { txt, col, dura: 1.1, tam: 1, ...x }), lio = (u, v, n, R, tam, paso) => { for (let i = 0; i < n; i++) p('bum', u + (Math.random() - .5) * R, v + (Math.random() - .5) * R, { tam: tam * (.7 + Math.random() * .6), d: i * paso }); }, zoom = (u, v, z, dura) => { S.foco = { u, v, z, dura, t: 0 }; };
  if (e.k === 'cae') { p('bum', e.u, e.v, { tam: e.c === 2 ? 75 : 105 }); crater(e.u, e.v, 55, .5); resto(e.u, e.v, e.b * 3 + e.c); if (Math.random() < .22) humea(e.u, e.v, 9, .8); }
  else if (e.k === 'orbital') { p('salva', e.u, e.v, { bu: 1300, bv: e.v * .4 + (Math.random() - .5) * 520, dura: .16, an: 2, d: 0, su: 0, sv: 0 }); lio(e.u, e.v, 3, 130, 150, .03); p('onda', e.u, e.v, { tam: 300 }); crater(e.u, e.v, 75, .45); if (Math.random() < .12) humea(e.u, e.v, 6); if (e.n > 2) dice('×' + e.n, e.u, e.v, ORO, { tam: Math.min(1.7, .8 + e.n * .12), dura: .8 }); }
  else if (e.k === 'estalla') { S.destello = 1; lio(e.u, e.v, 26, 640, 270, .035); for (const d of [0, .12, .26]) p('onda', e.u, e.v, { tam: 1500, d }); crater(e.u, e.v, 360, .95); for (let i = 0; i < 4; i++) humea(e.u + (Math.random() - .5) * 380, e.v + (Math.random() - .5) * 380, 26, 1.9); zoom(e.u, e.v, .16, 1.5); }
  else if (e.k === 'cruje') { lio(e.u, e.v, 11, 280, 190, .06); p('onda', e.u, e.v, { tam: 820 }); crater(e.u, e.v, 170); humea(e.u, e.v, 60, 1.5); if (e.prim) dice('¡Brecha!', e.u, e.v, ORO, { tam: 1.9, dura: 1.5 }); if (e.prim) zoom(e.u, e.v, .3, 1.8); }
  else if (e.k === 'toma') { p('onda', e.u, e.v, { tam: 520 }); dice(`${NOMBRE[PUNTOS[e.i][0]]} ${e.b ? 'perdido' : 'nuestro'}`, e.u, e.v, e.b ? '#ff8a7a' : VERDE, { tam: 1.1 }); }
  else if (e.k === 'aterriza') { S.destello = .5; lio(e.u, e.v, 14, 460, 200, .03); p('onda', e.u, e.v, { tam: 1100 }); p('onda', e.u, e.v, { tam: 700, d: .12 }); crater(e.u, e.v, 260, .95); humea(e.u, e.v, 20, 1.6); zoom(e.u, e.v, .5, 2); dice('¡ORION!', e.u, e.v, ORO, { tam: 2, dura: 1.4 }); }
  else if (e.k === 'despega') { p('onda', e.u, e.v, { tam: 600 }); dice('ORION se retira', e.u, e.v, ORO); }
  else if (e.k === 'tajo') for (const [a, b] of e.l) { p('salva', a, b, { bu: e.u, bv: e.v, dura: .16, an: 1.6, d: 0, su: 0, sv: 0 }); p('bum', a, b, { tam: 48, d: .03 }); }
  else if (e.k === 'asalto') { zoom(...CASA[1], .35, 2.4); dice('¡Asalto final!', CASA[1][0] + 200, 0, ORO, { tam: 2, dura: 2 }); }
  else if (e.k === 'fin' && e.gana) { S.destello = 1; lio(...CASA[1], 60, 760, 280, .05); for (let i = 0; i < 6; i++) p('onda', ...CASA[1], { tam: 1300 + i * 260, d: i * .45 }); crater(...CASA[1], 420, 1); for (let i = 0; i < 6; i++) humea(CASA[1][0] + (Math.random() - .5) * 420, (Math.random() - .5) * 420, 60, 2); zoom(...CASA[1], .7, 3.6); }
  else if (e.k === 'fin') { lio(...CASA[0], 34, 460, 230, .04); S.destello = .8; zoom(...CASA[0], .5, 1.8); }
  if (['estalla', 'aterriza', 'fin'].includes(e.k)) S.luz = performance.now(); // el destello va con el reloj de verdad: a cámara lenta taparía la pantalla
}

/* ---------- el campo ---------- */
function raya(g, l, col, an, alfa, t, punta = true) { // flecha de avance: banda, galones que corren y punta
  if (l.length < 2) return; g.save(); g.globalAlpha = alfa; g.lineCap = g.lineJoin = 'round'; const camino = () => { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); }; camino(); g.strokeStyle = '#050813'; g.lineWidth = an * 1.45; g.stroke(); camino(); g.strokeStyle = col; g.lineWidth = an; g.stroke(); camino(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = an * .32; g.setLineDash([an * .9, an * 1.5]); g.lineDashOffset = -t * an * 5; g.stroke(); g.setLineDash([]);
  if (punta) { const [x, y] = l.at(-1); let i = l.length - 2; while (i > 0 && Math.hypot(l[i][0] - x, l[i][1] - y) < an * 1.5) i--; g.translate(x, y); g.rotate(Math.atan2(y - l[i][1], x - l[i][0])); g.beginPath(); g.moveTo(an * 2.1, 0); g.lineTo(-an * .5, -an * 1.6); g.lineTo(-an * .5, an * 1.6); g.closePath(); g.lineWidth = an * .5; g.strokeStyle = '#050813'; g.stroke(); g.fillStyle = col; g.fill(); } g.restore();
}
function muro(g, T, u, v, vida, t, blindada) {
  const [x, y] = T.pon(u, v), a = 118 * T.s, l = 262 * T.s; g.save(); g.translate(x, y); g.rotate(T.ang); if (vida <= 0) { g.globalAlpha = .9; g.fillStyle = '#1a1018'; for (let i = 0; i < 9; i++) { g.save(); g.translate((i % 3 - 1) * a * .32, (i / 9 - .45) * l); g.rotate(i * 2.3); g.fillRect(-a * .14, -a * .1, a * .3, a * .2); g.restore(); } g.restore(); return; }
  g.beginPath(); g.moveTo(-a / 2, -l / 2); g.lineTo(a * .28, -l / 2); g.lineTo(a / 2, -l * .36); g.lineTo(a / 2, l * .36); g.lineTo(a * .28, l / 2); g.lineTo(-a / 2, l / 2); g.closePath(); g.shadowColor = '#000a'; g.shadowBlur = 14 * T.s; g.shadowOffsetY = 12 * T.s; g.fillStyle = '#2a2230'; g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip(); if (lista(CASCO)) g.drawImage(CASCO, 0, 0, 500, 900, -a / 2, -l / 2, a, l); g.fillStyle = `rgba(20,6,14,${.25 + (1 - vida) * .4})`; g.fillRect(-a, -l, a * 2, l * 2); g.fillStyle = `rgba(255,60,45,${.55 + .35 * Math.sin(t * 4 + v)})`; g.fillRect(a * .2, -l * .42, a * .09, l * .84);
  if (vida < .66) { g.strokeStyle = '#0a0508'; g.lineWidth = 6 * T.s; g.beginPath(); for (let i = 0; i < (vida < .33 ? 5 : 3); i++) { g.moveTo(a / 2, (i / 4 - .5) * l * .8); g.lineTo(a * .05, (i / 4 - .42) * l * .8); g.lineTo(-a * .3, (i / 4 - .5) * l * .7); } g.stroke(); } g.restore(); g.strokeStyle = '#ff6a52'; g.lineWidth = 4 * T.s; g.stroke(); g.restore();
  if (vida < 1) barrita(g, x, y - (T.pie ? a * .75 : l * .58), 90 * T.s, vida); if (blindada) aro(g, x, y, l * .5, 'rgba(255,120,90,.25)', 4);
}
const barrita = (g, x, y, w, v) => { g.fillStyle = '#050813cc'; g.fillRect(x - w, y, w * 2, 6); g.fillStyle = v < .4 ? ROJO : ORO; g.fillRect(x - w, y, w * 2 * v, 6); };
const sombra = (g, x, y, r, alfa = .35) => { g.fillStyle = `rgba(8,4,14,${alfa})`; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, PI * 2); g.fill(); };

export function pintaGuerra(g, T, f, t, dt) {
  const s = T.s, k = T.k, late = .5 + .5 * Math.sin(t * 6), gr = T.pie || T.h < 500 ? 1.4 : 1.12; if (f.t < S.t || S.suelo?.n !== f.n) { S.giro.clear(); S.humo = []; S.naves = []; S.trazos.clear(); S.foco = S.suelo = null; S.paso = -1; S.sig = 3; } S.t = f.t;
  const M = S.suelo || nuevoSuelo(f.n, T.w); g.lineCap = g.lineJoin = 'round';
  if (M) { const e = s / M.e; g.save(); g.globalAlpha = .25 + .75 * k; T.pie ? g.transform(0, -e, e, 0, T.cx - MV * s, T.cy + MU * s) : g.transform(e, 0, 0, e, T.cx - MU * s, T.cy - MV * s); g.drawImage(M.c, 0, 0); g.restore(); }
  for (const [id, h] of S.giro) if (h.v !== f.t && f.t - h.v > 3) S.giro.delete(id);

  // la fortaleza, y lo que alimenta su muralla
  const [fx, fy] = T.pon(...CASA[1]), viva = f.s[7][0], blindada = f.p[0][0] === 1 && !f.br;
  if (blindada) { const [a, b] = T.pon(...PUNTOS[0].slice(1, 3)); g.strokeStyle = `rgba(255,90,70,${.35 + late * .3})`; g.lineWidth = 9 * s; g.setLineDash([24 * s, 18 * s]); g.lineDashOffset = -t * 120 * s; for (const [, u, v] of FORTALEZA.slice(0, 3)) { g.beginPath(); g.moveTo(a, b); g.lineTo(...T.pon(u, v)); g.stroke(); } g.setLineDash([]); }
  if (viva > 0) { sombra(g, fx, fy, 290 * s, .5); pon(g, BASE[1][viva < .5 || f.fi ? 1 : 0], fx, fy, 540 * s, 0); if (f.fi) { const r = (170 + late * 40) * s, q = g.createRadialGradient(fx, fy, 0, fx, fy, r); q.addColorStop(0, 'rgba(255,220,140,.95)'); q.addColorStop(1, 'rgba(255,60,30,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(fx - r, fy - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; aro(g, fx, fy, 230 * s, VERDE, 5); barrita(g, fx, fy - 270 * s, 170 * s, viva); } }
  if (!f.br) { g.save(); g.strokeStyle = blindada ? `rgba(255,80,60,${.4 + late * .3})` : 'rgba(255,80,60,.18)'; g.lineWidth = 26 * s; g.beginPath(); for (let a = -1.35; a <= 1.36; a += .15) g.lineTo(...T.pon(CASA[1][0] + Math.cos(a) * 480, Math.sin(a) * 480)); g.stroke(); g.restore(); }
  FORTALEZA.forEach(([tipo, u, v, r], i) => { const [vida] = f.s[i], [x, y] = T.pon(u, v); if (tipo === 'muralla') return muro(g, T, u, v, vida, t, blindada); if (tipo !== 'torreta') return; const o = f.s[i][1] && blanco(f, f.s[i][1]); let h = S.giro.get('e' + i); if (!h) S.giro.set('e' + i, h = { an: T.ang + PI, v: 1e9 }); if (o) { const [a, b] = T.pon(...o); h.an = Math.atan2(b - y, a - x); } if (vida > 0) sombra(g, x + 6 * s, y + 8 * s, 64 * s, .5); g.globalAlpha = vida > 0 ? 1 : .55; pon(g, TORRETA[vida < .5 ? 1 : 0], x, y, 138 * s, h.an); g.globalAlpha = 1; if (vida > 0 && vida < 1) barrita(g, x, y - 82 * s, 55 * s, vida); });


  // tu base y las torres que ya tenías
  const [bx, by] = T.pon(...CASA[0]); sombra(g, bx, by, 180 * s, .45); pon(g, BASE[0][f.v < 40 ? 1 : 0], bx, by, 350 * s, 0);
  SECTORES[f.n].huecos.forEach(([u, v], i) => { const q = f.to[i]; if (!q) return; const [x, y] = T.pon(u, v), o = q[2] && blanco(f, q[2]); if (lista(PAD)) g.drawImage(PAD, x - 60 * s, y - 60 * s, 120 * s, 120 * s); let h = S.giro.get('t' + i); if (!h) S.giro.set('t' + i, h = { an: T.ang + PI, v: 1e9 }); if (q[0] === 2) h.an = t * .8; else if (o) { const [a, b] = T.pon(...o); h.an = Math.atan2(b - y, a - x); if (q[3]) rayo(g, x, y, a, b, 8 * s, '#8fe6ff'); } torre(g, q[0], q[1], x, y, s * .75, h.an); });

  // los puntos que dan ventaja
  PUNTOS.forEach(([tipo, u, v], i) => { const [b, c] = f.p[i], [x, y] = T.pon(u, v), col = b === 0 ? CIAN : b === 1 ? ROJO : '#cfd6e6', r = 108 * s; g.fillStyle = b === 0 ? 'rgba(87,217,255,.13)' : b === 1 ? 'rgba(255,74,61,.13)' : 'rgba(207,214,230,.09)'; g.beginPath(); g.arc(x, y, 200 * s, 0, PI * 2); g.fill(); aro(g, x, y, 200 * s, col + '66', 2); sombra(g, x, y + 8 * s, r, .5); pon(g, PUNTO[i], x, y, r * 2, 0); aro(g, x, y, r * 1.12, '#050813aa', 9); aro(g, x, y, r * 1.12, c > 0 ? CIAN : ROJO, 6, -PI / 2, -PI / 2 + PI * 2 * Math.abs(c)); if (k === 1) texto(g, NOMBRE[tipo], x, y + r * 1.12 + (T.pie ? 15 : 22), T.pie ? 13 : 18, b === 0 ? '#bff1ff' : b === 1 ? '#ffb3a8' : '#fff'); });

  // las flechas: las dos últimas tuyas y la del Coro
  let n = 0; for (const [b, edad, p] of f.fl) { const viejo = lim((edad - 2.5) / 2, 0, 1); raya(g, p.map(q => T.pon(...q)), b ? ROJO : n++ ? ORO : CIAN, (b ? 26 : 34) * s * (1 - viejo * .5) + 2, b ? .75 - viejo * .35 : .8 - viejo * .58, t); }

  // tierra, ORION y aire
  const orion = Array.isArray(f.or) ? f.or : null, tiros = [[], []], pinta = aire => { for (const [id, c, u, v, vida, obj, bri] of f.u) {
    if ((c % 3 === 2) !== aire) continue; const [x, y] = T.pon(u, v), [im, w0] = ARTE[c], w = Math.max(T.pie ? 19 : 22, w0 * s * gr), b = c > 2 ? 1 : 0; let h = S.giro.get(id); if (!h) S.giro.set(id, h = { u, v, an: T.ang + (b ? PI : 0) + PI, anda: 0 }); h.v = f.t; const du = u - h.u, dv = v - h.v2, mov = h.v2 !== undefined && Math.hypot(du, dv) > .4; let an = h.an;
    if (obj) { const o = blanco(f, obj); if (o) { const [a, q] = T.pon(...o); an = Math.atan2(q - y, a - x); tiros[b].push([x + Math.cos(an) * w * .45, y + Math.sin(an) * w * .45, a, q, c % 3]); h.mira = t; } } else if (mov && t - (h.mira || 0) > .7) { const [a, q] = T.pon(h.u, h.v2); an = Math.atan2(y - q, x - a); } if (mov) h.anda += Math.hypot(du, dv); h.u = u; h.v2 = v; h.an += Math.atan2(Math.sin(an - h.an), Math.cos(an - h.an)) * .2;
    if (bri && mov && !aire) { g.globalAlpha = .5; const r = w * .55; g.drawImage(HUMO, x - Math.cos(h.an) * w * .6 - r / 2, y - Math.sin(h.an) * w * .6 - r / 2, r, r); g.globalAlpha = 1; }
    aire ? sombra(g, x + w * .28, y + w * .42, w * .34, .3) : sombra(g, x + 2, y + w * .1, w * .46, .4); g.fillStyle = b ? 'rgba(24,4,14,.5)' : 'rgba(87,217,255,.24)'; g.beginPath(); g.ellipse(x, y + (aire ? 0 : w * .06), w * .56, w * .48, 0, 0, PI * 2); g.fill(); if (b) { g.strokeStyle = 'rgba(255,84,64,.75)'; g.lineWidth = 1.5; g.stroke(); }
    pon(g, im[im.length > 1 ? (h.anda / 26 | 0) % 4 : 0], x, y, w, h.an + PI / 2, b ? 'rgba(255,186,160,.36)' : ''); if (vida < 6) { g.fillStyle = '#050813bb'; g.fillRect(x - w * .35, y - w * .6, w * .7, 3); g.fillStyle = b ? ROJO : VERDE; g.fillRect(x - w * .35, y - w * .6, w * .7 * vida / 9, 3); } } };
  pinta(false); if (orion) robot(g, T, orion, t, late); pinta(true);
  g.globalCompositeOperation = 'lighter'; tiros.forEach((l, b) => { for (const [an, col] of [[7, b ? 'rgba(255,60,40,.4)' : 'rgba(70,170,255,.4)'], [2.4, b ? '#ffd0b0' : '#e6fbff']]) { g.strokeStyle = col; g.lineWidth = Math.max(1, an * s * 1.6); g.beginPath(); for (const [x, y, a, q] of l) { g.moveTo(x, y); g.lineTo(a, q); } g.stroke(); } g.fillStyle = b ? '#ff9a6a' : '#bff1ff'; g.beginPath(); for (const [x, y, a, q, c] of l) { const r = (c ? 7 : 13) * s + 1; g.moveTo(x + r, y); g.arc(x, y, r, 0, PI * 2); g.moveTo(a + r, q); g.arc(a, q, r, 0, PI * 2); } g.fill(); });
  FORTALEZA.forEach(([, u, v], i) => { const o = f.s[i][1] && blanco(f, f.s[i][1]); if (o) rayo(g, ...T.pon(u, v), ...T.pon(...o), 12 * s, '#ff8a5c'); }); g.globalCompositeOperation = 'source-over';
  if (f.es && lista(BURBUJA)) { g.globalAlpha = .75; const r = 250 * s; g.drawImage(BURBUJA, bx - r, by - r, r * 2, r * 2); g.globalAlpha = 1; aro(g, bx, by, 215 * s, '#bff1ff', 5); }

  // humo, y las naves de la flota que cruzan por encima
  for (const h of [...S.humo]) { h.t += dt; if (h.t > h.dura) { S.humo.splice(S.humo.indexOf(h), 1); continue; } const [x, y] = T.pon(h.u, h.v), a = Math.min(1, h.t * 2, (h.dura - h.t) / 3); for (let i = 0; i < 5; i++) { const q = (h.t * .22 + i / 5 + h.f) % 1, r = (46 + q * 150) * h.tam * s; g.globalAlpha = a * (1 - q) * .8; g.drawImage(HUMO, x + q * 95 * h.tam * s + Math.sin(h.f + q * 5) * 14 * s - r, y - q * 210 * h.tam * s - r, r * 2, r * 2); } } g.globalAlpha = 1;
  if (!calma && f.t > INTRO) { if ((S.sig -= dt) <= 0) { S.sig = 7 + Math.random() * 5; const suya = Math.random() < .25; S.naves.push({ i: suya ? 2 : Math.random() * 2 | 0, u: suya ? -2500 : 1700, v: (Math.random() - .5) * 1100, d: suya ? 1 : -1 }); } for (const q of [...S.naves]) { q.u += q.d * 270 * dt; if (Math.abs(q.u + 450) > 2400) { S.naves.splice(S.naves.indexOf(q), 1); continue; } const [x, y] = T.pon(q.u, q.v); g.globalAlpha = .3; pon(g, NAVES[q.i], x, y, 900 * s, T.ang + (q.d < 0 ? PI : 0) + PI + (q.d < 0 ? PI : 0), '#0a0410'); g.globalAlpha = 1; } }

  for (const c of f.ca) cayendo(g, T, c, t, late);
  // adónde hay que ir ahora, y dónde dispara la flota
  if (f.t > INTRO && f.fa === 'lucha') { const [paso, u, v, r] = f.ob, [x, y] = T.pon(u, v), R = Math.max(26, (r + 60) * s) + late * 6, a = Math.max(16, 60 * s), Y = y - R - a * (.5 + late * .5); if (S.paso !== paso) { S.paso = paso; S.cambia = t; } const nace = Math.min(1, (t - S.cambia) * 2.5); aro(g, x, y, R * (3 - nace * 2), '#050813aa', 10); aro(g, x, y, R * (3 - nace * 2), ORO, 5, t, t + 5.2); g.fillStyle = ORO; g.strokeStyle = '#050813'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, Y); g.lineTo(x - a * .7, Y - a); g.lineTo(x + a * .7, Y - a); g.closePath(); g.stroke(); g.fill(); }
  const tuyo = [...S.trazos.values()].find(d => d.c), mira = tuyo ? [tuyo.u, tuyo.v] : f.af; if (mira && !f.es) { const [x, y] = T.pon(...mira), r = Math.max(24, FUEGO.r * s) * (1 + .12 * Math.sin(t * 16)); aro(g, x, y, r, '#050813aa', 8); aro(g, x, y, r, CIAN, 4); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let q = 0; q < 4; q++) { const a = q * PI / 2; g.moveTo(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6); g.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); } g.stroke(); }
  for (const d of S.trazos.values()) if (d.fl) { const [a, b] = d.pts[0]; let l = f.u.filter(q => q[1] < 3 && Math.hypot(q[2] - a, q[3] - b) < COGE); if (l.length < 3) l = f.u.filter(q => q[1] < 3); for (const q of l) { const [x, y] = T.pon(q[2], q[3]); aro(g, x, y, Math.max(12, 58 * s), VERDE, 3); } raya(g, d.pts.map(q => T.pon(...q)), VERDE, 38 * s + 3, .9, t); }
  if (S.destello > 0) { const q = 1 - (performance.now() - S.luz) / 320; if (q <= 0) S.destello = 0; g.globalAlpha = Math.max(0, q) * S.destello * (calma ? .2 : .6); g.fillStyle = '#fff6e0'; g.fillRect(0, 0, T.w, T.h); g.globalAlpha = 1; }
}
const rayo = (g, x, y, a, b, w, col) => { g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.lineWidth = Math.max(1.5, w); g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); g.globalCompositeOperation = 'source-over'; };
let cuadroF = null, indice = null; function blanco(f, id) { // dónde está ese objetivo ahora
  if (id === -20) return CASA[0]; if (id === -30) return Array.isArray(f.or) ? f.or : null; if (id < 0) return FORTALEZA[-1 - id]?.slice(1, 3); if (cuadroF !== f) { cuadroF = f; indice = new Map(f.u.map(x => [x[0], x])); } const x = indice.get(id); return x && [x[2], x[3]];
}
function robot(g, T, [u, v, q, pega], t, late) { // ORION: tres veces más grande que un mecha
  const [x, y] = T.pon(u, v), s = T.s * (T.pie ? 1.35 : 1); let h = S.giro.get('orion'); if (!h) S.giro.set('orion', h = { u, v2: v, an: T.ang + PI, anda: 0 }); h.v = 1e9; const mov = Math.hypot(u - h.u, v - h.v2); if (mov > .5) { const [a, b] = T.pon(h.u, h.v2), an = Math.atan2(y - b, x - a); h.an += Math.atan2(Math.sin(an - h.an), Math.cos(an - h.an)) * .2; h.anda += mov; } h.u = u; h.v2 = v;
  const alto = q < 0 ? -q / 1.2 : 0; sombra(g, x, y + 20 * s, (150 - alto * 90) * s, .55); if (alto) aro(g, x, y, (90 + alto * 520) * s, ORO, 6); const r = 330 * s, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(255,215,106,${.4 + late * .2})`); l.addColorStop(1, 'rgba(255,160,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
  pon(g, ARTE[1][0][(h.anda / 60 | 0) % 4], x, y - alto * 900 * s, 330 * s * (1 + alto * 1.6), h.an + PI / 2); if (pega) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(150,235,255,.85)'; g.lineWidth = 26 * s; g.beginPath(); const a = t * 14 % (PI * 2); g.arc(x, y, 225 * s, a, a + 1.9); g.stroke(); g.globalCompositeOperation = 'source-over'; } if (q >= 0) aro(g, x, y, 205 * s, ORO, 6, -PI / 2, -PI / 2 + PI * 2 * (1 - q / PILOTO));
}
function cayendo(g, T, [b, u, v, q, de], t, late) { // superarma en vuelo: el círculo se cierra según cae
  const [x, y] = T.pon(u, v), R = (b ? 330 : 380) * T.s, col = b ? ROJO : CIAN; g.fillStyle = b ? `rgba(255,50,40,${.12 + late * .2})` : `rgba(87,217,255,${.1 + late * .12})`; g.beginPath(); g.arc(x, y, R, 0, PI * 2); g.fill(); aro(g, x, y, R, col, 4); aro(g, x, y, R * (.1 + q * 1.6), '#fff', 5);
  const [a, c] = de ? T.pon(...de) : [x + 260 * T.s, y - 1500 * T.s], k = 1 - q, X = a + (x - a) * k, Y = c + (y - c) * k - (de ? Math.sin(k * PI) * 260 * T.s : 0), q2 = k + .02, X2 = a + (x - a) * q2, Y2 = c + (y - c) * q2 - (de ? Math.sin(q2 * PI) * 260 * T.s : 0), an = Math.atan2(Y2 - Y, X2 - X), w = 230 * T.s * (de ? 1 + Math.sin(k * PI) * .8 : 1 + q * 1.4);
  g.globalCompositeOperation = 'lighter'; const l = g.createLinearGradient(X, Y, X - Math.cos(an) * w * 3, Y - Math.sin(an) * w * 3); l.addColorStop(0, b ? 'rgba(255,170,90,.95)' : 'rgba(170,235,255,.95)'); l.addColorStop(1, 'rgba(255,60,30,0)'); g.strokeStyle = l; g.lineWidth = w * .26; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - Math.cos(an) * w * 3, Y - Math.sin(an) * w * 3); g.stroke(); g.globalCompositeOperation = 'source-over'; pon(g, MISIL[b], X, Y, w, an + PI / 2);
}

/* ---------- mandar: mantener el dedo es fuego de la flota; arrastrar desde tus tropas es llevarlas ---------- */
export function gestos(c, ve, manda) {
  const dedos = S.trazos, aqui = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, en = (T, x, y) => { const [u, v] = T.lee(x, y); return [Math.round(lim(u, MUNDO.u0, MUNDO.u1)), Math.round(lim(v, -MUNDO.v, MUNDO.v))]; };
  c.addEventListener('pointerdown', e => {
    const F = ve(); if (!F?.f.gu || e.button > 0 || F.f.t < INTRO || F.f.fa !== 'lucha' || dedos.size) return; e.preventDefault(); const [x, y] = aqui(e), [u, v] = en(F.T, x, y), d = { x, y, u, v, pts: [[u, v]], ult: performance.now() }, junto = (mal, R) => F.f.u.some(q => q[1] > 2 === mal && Math.hypot(q[2] - u, q[3] - v) < R); try { c.setPointerCapture(e.pointerId); } catch { /* el dedo ya no está */ }
    dedos.set(e.pointerId, d); if (junto(false, 90) && !junto(true, 330)) d.fl = true; else { d.c = true; manda({ t: 'apunta', u, v }); } // sobre tus tropas y sin Coro cerca: flecha
  });
  c.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId), F = ve(); if (!d || !F?.f.gu) return; const [x, y] = aqui(e), q = en(F.T, x, y);
    if (d.c) { [d.u, d.v] = q; if (performance.now() - d.ult > 45) { d.ult = performance.now(); manda({ t: 'apunta', u: d.u, v: d.v }); } } else if (Math.hypot(x - d.x, y - d.y) > 13) { d.x = x; d.y = y; d.pts.push(q); }
  });
  const alza = (e, vale) => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (d.c) return manda({ t: 'apunta' }); const l = d.pts, n = Math.ceil(l.length / 20), p = l.filter((_, i) => i % n === 0 || i === l.length - 1); if (vale && p.length > 1 && Math.hypot(p.at(-1)[0] - p[0][0], p.at(-1)[1] - p[0][1]) > 90) manda({ t: 'flecha', p }); };
  c.addEventListener('pointerup', e => alza(e, true)); c.addEventListener('pointercancel', e => alza(e, false));
}
// los dos botones de abajo: un toque y van solos al objetivo
export function barra(e, manda) {
  for (const [id, img, n] of [['super', 'mando_art/misil-orion.webp', 'Superarma'], ['orion', 'v114_art/hero.webp', 'ORION']]) { const q = document.createElement('button'), i = document.createElement('i'), im = document.createElement('img'), t = document.createElement('span'), p = document.createElement('small'); q.type = 'button'; q.dataset.b = id; im.src = A + img; im.alt = ''; t.textContent = n; t.append(p); q.append(i, im, t); q.onclick = () => manda({ t: id }); e.append(q); }
}
export function hudGuerra(f, pausa) {
  const $ = s => document.querySelector(s), vi = $('#vida'), B = $('#bEsc'), cae = f.ca.find(c => c[0]); vi.firstElementChild.style.transform = `scaleX(${f.v / 100})`; vi.classList.toggle('baja', f.v < 35); vi.querySelector('span').textContent = 'Tu base';
  const media = l => l.reduce((a, x) => a + x[0], 0) / l.length, paso = f.ob[0]; $('#malo span').textContent = ['Silo', 'Muralla', 'Torretas', 'Núcleo'][paso]; $('#malo i').style.transform = `scaleX(${[(1 - f.p[0][1]) / 2, Math.min(...f.s.slice(0, 3).map(x => x[0])), media(f.s.slice(3, 7)), f.s[7][0]][paso]})`; $('#malo').classList.toggle('abierto', paso === 3);
  const R = $('#racha'), s = document.createElement('small'); s.textContent = 'Objetivo'; const txt = `${paso + 1} de 4`; if (R.dataset.k !== txt) { R.dataset.k = txt; R.replaceChildren(s, txt); } R.classList.remove('urge');
  B.firstElementChild.style.transform = `scaleX(${f.e})`; B.classList.toggle('alto', !!f.es); B.classList.toggle('urge', !f.es && !!cae);
  for (const b of document.querySelectorAll('#mandos button')) { const sup = b.dataset.b === 'super', a = Array.isArray(f.or), lista = sup ? f.ar[0] >= 1 : f.or === 0, p = b.querySelector('small'), x = lista ? '¡Lista! Pulsa'.replace('Lista', sup ? 'Lista' : 'Listo') : sup ? `${f.se[0]} s` : a ? `${Math.max(0, Math.ceil(PILOTO - f.or[2]))} s` : 'Ya ha caído'; if (p.textContent !== x) p.textContent = x; b.firstElementChild.style.transform = `scaleX(${sup ? f.ar[0] : a ? lim(1 - f.or[2] / PILOTO, 0, 1) : f.or ? 0 : 1})`; b.classList.toggle('va', lista); b.classList.toggle('fija', !sup && a); b.disabled = !lista; }
  grita(pausa || consejo(f, cae));
}
function consejo(f, cae) { // siempre dice qué toca hacer
  if (f.fa === 'ganada') return ['¡Fortaleza destruida!', '', 'bien']; if (f.fa !== 'lucha') return null; if (f.t < INTRO) return ['¡Contraataque!', 'Ahora atacamos nosotros']; if (cae) return ['¡Misil enemigo!', 'Mantén el escudo', 'mal'];
  if (f.nt < 4) return ['Mantén pulsado', 'Tu flota dispara donde señales']; return META[f.ob[0]];
}
