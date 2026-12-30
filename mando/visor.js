// La torreta por dentro: tu mira, los cañones y los enemigos de cara. La usan igual la pantalla grande y el móvil; las reglas están en torres.js.
import { A, PI, carga, lista, aro, texto, pintaFx } from './mapa.js';
import { TORRES, TURNO, ULTIMA, tam } from './torres.js';
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, CIAN = '#57d9ff', ORO = '#ffd76a', ROJO = '#ff4a3d';
const CARA = [['v80_assets/drone', 1], ['v80_assets/interceptor', 1.1], ['v80_assets/mine', 1.15], ['v80_assets/gunship', 1.05], ['v114_art/kamikaze', 1.1], ['v80_assets/boss-mecha', 1.15]].map(([n, k]) => [carga(n + '.webp'), k]);
const CIELO = ['orbit', 'nebula', 'orbit', 'nebula', 'orbit'].map(n => `v158/sky-${n}.jpg`), CABINA = ['', '-pie'].map(x => carga(`mando_art/cabina${x}.webp`)), TUBO = ['rafaga', 'canon', 'freno'].map(n => carga(`mando_art/tubo-${n}.webp`)), BALA = carga('v177_fx/threat-orb.jpg'), CHISPA = carga('v80_assets/impact.webp'), cielos = {};
let S = null; const nueva = () => ({ x: 0, y: 0, f: false, n: -1, abre: 0, gira: new Map(), fx: [], chispas: [], retro: 0, golpe: 0, boca: 0, px: 0, py: 0, manda: 0, sucia: false, dedo: null });
// medidas de la vista: ux y uy, lo que valen en pantalla una unidad a lo ancho y a lo alto
const mide = (W, H) => { const pie = H > W * 1.05; return { pie, w: W, h: H, cx: W / 2, cy: H * (pie ? .43 : .42), ux: W * .4, uy: pie ? Math.min(H * .27, W * .62) : H * .34 }; };

// ratón: la mira va donde el puntero. Dedo: se desliza en cualquier parte, para no tapar lo que apuntas. Pulsar dispara
export function apunta(c, ve, manda) {
  const pon = (x, y) => { S.x = Math.max(-1.15, Math.min(1.15, x)); S.y = Math.max(-1.15, Math.min(1.15, y)); S.sucia = true; };
  const raton = e => { const r = c.getBoundingClientRect(), M = mide(r.width, r.height); pon((e.clientX - r.left - M.cx) / M.ux, (e.clientY - r.top - M.cy) / M.uy); };
  c.addEventListener('pointerdown', e => { if (!ve()?.f.cab || !S || e.button > 0) return; e.preventDefault(); if (S.dedo !== null) return; S.dedo = e.pointerId; S.f = S.sucia = true; S.px = e.clientX; S.py = e.clientY; if (e.pointerType === 'mouse') raton(e); try { c.setPointerCapture(e.pointerId); } catch { /* el dedo ya no está */ } });
  c.addEventListener('pointermove', e => { if (!ve()?.f.cab || !S) return; if (e.pointerType === 'mouse') return raton(e); if (S.dedo !== e.pointerId) return; const M = mide(c.clientWidth, c.clientHeight); pon(S.x + (e.clientX - S.px) * 1.7 / M.ux, S.y + (e.clientY - S.py) * 1.7 / M.uy); S.px = e.clientX; S.py = e.clientY; });
  const alza = e => { if (!S || S.dedo !== e.pointerId) return; S.dedo = null; S.f = false; S.sucia = true; }; c.addEventListener('pointerup', alza); c.addEventListener('pointercancel', alza);
  return () => { const t = performance.now(); if (!S?.sucia || t - S.manda < 38 || !ve()) return; S.manda = t; S.sucia = false; const M = mide(c.clientWidth, c.clientHeight); manda({ t: 'mira', x: +S.x.toFixed(3), y: +S.y.toFixed(3), e: +(M.ux / M.uy).toFixed(2), f: S.f }); }; // se llama en cada cuadro
}
const lugar = M => ({ w: M.w, h: M.h, pie: M.pie, s: M.uy / 330, pon: (x, y) => [M.cx + x * M.ux, M.cy + y * M.uy] }); // para usar los mismos efectos que el mapa
export function anadeVisor(e) { // lo que ha pasado, visto desde dentro
  if (!S) return; const pon = (k, u, v, x = {}) => S.fx.push({ k, u, v, t: 0, ...x }), dice = (txt, u, v, col, x) => pon('letra', u, v, { txt, col, dura: .9, tam: 1, ...x });
  if (e.k === 'muere' && e.w) { const [x, y, , r] = e.w, g = r * 420, n = e.b === 3 || e.b === 5 ? 7 : e.b === 2 ? 3 : 1; for (let i = 0; i < n; i++) pon('bum', x + (Math.random() - .5) * r * (i && 1.4), y + (Math.random() - .5) * r * (i && 1.4), { tam: g * (i ? .8 : 1.15), d: i * .06 }); pon('onda', x, y, { tam: g * 2 }); if (!calma) for (let q = 0; q < 4; q++) pon('trozo', x, y, { cara: CARA[e.b][0], b: e.b, n: 0, q, a: Math.random() * 6, w: (Math.random() - .5) * 14, x: (q % 2 ? 1 : -1) * (90 + Math.random() * 260) * (r + .4), y: (q > 1 ? 1 : -1) * (70 + Math.random() * 200) * (r + .4), dura: .6 + Math.random() * .3, g: r * 5 }); }
  else if (e.k === 'tirada') { pon('bum', e.x, e.y, { tam: 60 + 120 * tam(e.z) }); }
  else if (e.k === 'devuelta') { pon('onda', 0, .2, { tam: 900 }); dice('¡Devuelto!', 0, -.1, '#6dffa8', { tam: 1.3 }); }
  else if (e.k === 'para') pon('onda', 0, .25, { tam: 500 }); else if (e.k === 'quiebra') { pon('onda', 0, 0, { tam: 700 }); dice('¡Escudo roto!', 0, -.2, '#6dffa8', { tam: 1.3 }); }
  else if (e.k === 'entra' && e.fin) { S.abre = .55; S.golpe = 1; } else if (e.k === 'cabina') S.golpe = 1; else if (e.k === 'ola') dice('¡Oleada ' + e.n + '!', 0, -.2, '#ff8a5c', { tam: 1.7, dura: 1.4 });
}
export function cierra() { S = null; }
// devuelve cuántos disparos nuevos hay, para que quien llama ponga el sonido
export function pintaVisor(g, W, H, f, t, dt) {
  if (!S) S = nueva(); const [i, mx, my, , n, vida, co, queda, fin] = f.cab, [k, niv] = f.to[i], M = mide(W, H), L = lugar(M), pinta = (im, x, y, w, h = w, a = 0) => { if (!lista(im)) return; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
  if (performance.now() - S.manda > 400 && !S.sucia) { S.x += (mx - S.x) * .4; S.y += (my - S.y) * .4; } // si apunta la otra pantalla, esta la sigue
  const x = S.x, y = S.y, [rx, ry] = L.pon(x, y), nuevos = S.n < 0 ? 0 : Math.max(0, n - S.n); S.n = n; S.abre = Math.min(1, S.abre + dt * 2.6); S.golpe = Math.max(0, S.golpe - dt * 2.4); S.retro = Math.max(0, S.retro - dt * (k === 1 ? 3 : 14));
  if (nuevos) { S.retro = 1; S.boca = 1 - S.boca; }
  const tiembla = calma ? 0 : S.golpe * 22 + (k === 1 ? S.retro * 7 : 0), ox = (Math.random() - .5) * tiembla, oy = (Math.random() - .5) * tiembla;
  // el cielo se mueve al girar: es lo que da la sensación de estar dentro
  const cielo = cielos[f.n] ||= carga(CIELO[f.n]); g.save(); g.translate(ox, oy); g.fillStyle = '#050813'; g.fillRect(-40, -40, W + 80, H + 80); if (lista(cielo)) { const q = Math.max(W / cielo.naturalWidth, H / cielo.naturalHeight) * 1.24; pinta(cielo, W / 2 - x * W * .05, H / 2 - y * H * .05, cielo.naturalWidth * q, cielo.naturalHeight * q); g.fillStyle = 'rgba(5,8,19,.25)'; g.fillRect(-40, -40, W + 80, H + 80); }
  { const [px, py] = L.pon(0, -.1); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(px, py, 0, px, py, M.uy * .5); q.addColorStop(0, 'rgba(255,90,60,.4)'); q.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = q; g.fillRect(px - M.uy, py - M.uy, M.uy * 2, M.uy * 2); g.globalCompositeOperation = 'source-over'; } // de ahí salen
  if (fin) { g.fillStyle = `rgba(150,20,10,${calma ? .2 : .2 + Math.sin(t * 5) * .08})`; g.fillRect(-40, -40, W + 80, H + 80); } // alarma
  let cerca = false; const cola = [...f.b].filter(b => b.length > 6).sort((a, b) => b[8] - a[8]), vivo = new Map(cola.map(b => [b[0], b]));
  f.to.forEach((q, j) => { const b = q && j !== i && q[3] && vivo.get(q[2]); if (b) S.fx.push({ k: 'salva', u: b[6], v: b[7], bu: j % 2 ? -1.5 : 1.5, bv: .9, t: 0, dura: .12, an: .35, d: 0, su: 0, sv: 0 }); }); // tus otras torres también disparan
  for (const [id, c, , , v, est, bx, by, z, radio, avisa] of cola) {
    const R = radio * M.uy, [px, py] = L.pon(bx, by), [im, e] = CARA[c], w = R * 2 * e, h = lista(im) ? w * im.naturalHeight / im.naturalWidth : w, p = S.gira.get(id) || { x: bx, a: 0, v, t: -1 }; p.a += (Math.max(-.6, Math.min(.6, (bx - p.x) * 28)) - p.a) * .15; p.x = bx; if (v < p.v) p.t = t; p.v = v; S.gira.set(id, p);
    const bajo = Math.hypot(px - rx, py - ry) < R * 1.2 + M.uy * .05; cerca ||= bajo; g.globalAlpha = Math.min(1, (1.15 - z) * 5); const giro = c === 2 ? t + id : p.a; pinta(im, px, py, w, h, giro);
    if (t - p.t < .06) { g.globalCompositeOperation = 'lighter'; pinta(im, px, py, w, h, giro); pinta(im, px, py, w, h, giro); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1;
    if (est & 1) { g.fillStyle = 'rgba(130,215,255,.4)'; g.beginPath(); g.arc(px, py, R * 1.05, 0, PI * 2); g.fill(); aro(g, px, py, R * 1.05, '#dff7ff', 2); } if (est > 1) { aro(g, px, py, R * 1.2, '#ff5a4d', 7); aro(g, px, py, R * 1.2, '#ffe3dc', 2); }
    if (avisa) { const q = S.gira.get('a' + id) || t; S.gira.set('a' + id, q); const a = Math.min(1, (t - q) / .6); aro(g, px, py, R * (2.2 - a) + 6, ROJO, 4); g.globalCompositeOperation = 'lighter'; const o = g.createRadialGradient(px, py, 0, px, py, R * (.4 + a)); o.addColorStop(0, '#fff'); o.addColorStop(.3, 'rgba(255,80,40,.9)'); o.addColorStop(1, 'rgba(255,40,20,0)'); g.fillStyle = o; g.fillRect(px - R * 2, py - R * 2, R * 4, R * 4); g.globalCompositeOperation = 'source-over'; } else S.gira.delete('a' + id);
    if (c === 4) aro(g, px, py, R + 9, ORO, 4, t * 4, t * 4 + 4.6); else if (v < 1) { g.fillStyle = '#050813cc'; g.fillRect(px - R * .8, py - R * 1.2 - 5, R * 1.6, 5); g.fillStyle = v < .4 ? ROJO : '#6dffa8'; g.fillRect(px - R * .8, py - R * 1.2 - 5, R * 1.6 * v, 5); }
  }
  g.globalCompositeOperation = 'lighter'; for (const [, bx, by, z] of f.ba) { const [px, py] = L.pon(bx, by), r = (.1 + .5 * tam(z)) * M.uy; if (lista(BALA)) pinta(BALA, px, py, r * 1.7, r * 1.7, t * 9 % (PI * 2)); } g.globalCompositeOperation = 'source-over'; for (const [, bx, by, z] of f.ba) { const [px, py] = L.pon(bx, by); aro(g, px, py, (.06 + .2 * tam(z)) * M.uy, z < .35 ? ROJO : ORO, 3); }
  // tus cañones siguen a la mira y retroceden
  const lados = k ? [0] : [-1, 1], bocas = lados.map(l => [W / 2 + l * M.uy * (M.pie ? .45 : .62) + x * M.ux * .16, H * (M.pie ? .66 : .61) + y * M.uy * .07]);
  if (nuevos || (k === 2 && f.cab[3])) { const [bx, by] = bocas[k ? 0 : S.boca], T2 = [(bx - M.cx) / M.ux, (by - M.cy) / M.uy]; S.fx.push({ k: 'salva', u: x, v: y, bu: T2[0], bv: T2[1], t: 0, dura: k === 1 ? .22 : .08, an: [.8, 3, 1.6][k], d: 0, su: 0, sv: 0 }); if (nuevos && k === 1) { for (let q = 0; q < 4; q++) S.fx.push({ k: 'bum', u: x + (Math.random() - .5) * .22, v: y + (Math.random() - .5) * .3, t: 0, d: .03 + q * .04, tam: 105 }); S.fx.push({ k: 'onda', u: x, v: y, t: 0, tam: 260 }); } else if (nuevos && cerca) S.chispas.push({ u: x + (Math.random() - .5) * .05, v: y + (Math.random() - .5) * .07, t: 0, a: Math.random() * 6 }); }
  pintaFx(g, L, S.fx, dt); S.chispas = S.chispas.filter(q => (q.t += dt) < .09); for (const q of S.chispas) { const [px, py] = L.pon(q.u, q.v); pinta(CHISPA, px, py, M.uy * .3, M.uy * .3, q.a); }
  bocas.forEach(([bx, by], j) => { const im = TUBO[k], l = M.uy * (M.pie ? 1 : 1.25), w = lista(im) ? l * im.naturalWidth / im.naturalHeight * (k === 1 ? 1.6 : 1) : 0, yo = k || j === S.boca ? S.retro : 0, a = Math.atan2(rx - bx, (by + l * 1.6) - ry) * .55; g.save(); g.translate(bx, by); g.rotate(a); g.translate(0, yo * M.uy * (k === 1 ? .16 : .05)); if (lista(im)) g.drawImage(im, -w / 2, -l * .04, w, l); if (yo > .5 || (k === 2 && f.cab[3])) { g.globalCompositeOperation = 'lighter'; const r = M.uy * [.22, .5, .24][k] * (.8 + Math.random() * .4), q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, k === 2 ? 'rgba(190,130,255,.8)' : k ? 'rgba(255,190,90,.85)' : 'rgba(120,225,255,.85)'); q.addColorStop(1, 'rgba(40,120,255,0)'); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); } g.restore(); });
  // el marco de la cabina, un poco más grande que la pantalla para que pueda moverse
  const marco = CABINA[+M.pie]; if (lista(marco)) { const z = (M.pie ? 1.32 : 1.2) + (1 - S.abre) ** 2 * .5; pinta(marco, W / 2 - x * W * .014, H / 2 - y * H * .014 + S.retro * (k === 1 ? 6 : 1), W * z, H * z); }
  g.restore();
  if (f.es) { g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(M.cx, M.cy, M.uy * .3, M.cx, M.cy, Math.max(W, H) * .6); q.addColorStop(0, 'rgba(70,180,255,.04)'); q.addColorStop(1, `rgba(90,200,255,${.4 + Math.sin(t * 12) * .06})`); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  // la mira
  const r = M.uy * [.1, .26, .22][k] * (1 + S.retro * .18), col = cerca ? ROJO : k === 2 ? '#c99bff' : CIAN; for (const [an, c] of [[7, '#050813aa'], [3, col]]) { aro(g, rx, ry, r, c, an); g.strokeStyle = c; g.lineWidth = an; g.beginPath(); for (let q = 0; q < 4; q++) { const a = q * PI / 2 + (k ? PI / 4 : 0); g.moveTo(rx + Math.cos(a) * r * .72, ry + Math.sin(a) * r * .72); g.lineTo(rx + Math.cos(a) * r * 1.35, ry + Math.sin(a) * r * 1.35); } g.stroke(); } g.fillStyle = col; g.beginPath(); g.arc(rx, ry, 3, 0, PI * 2); g.fill();
  // el aguante de la torreta y tu cadena de derribos
  const bw = Math.min(260, W * .5), bm = M.pie ? bw / 2 + 14 : W / 2, by = H - (M.pie ? 118 : 34), late = vida < 35 && Math.sin(t * 12) > 0; g.fillStyle = '#050813dd'; g.fillRect(bm - bw / 2 - 3, by - 3, bw + 6, 16); g.fillStyle = vida < 35 ? late ? '#fff' : ROJO : CIAN; g.fillRect(bm - bw / 2, by, bw * vida / 100, 10); texto(g, `${TORRES[Object.keys(TORRES)[k]].n} · nivel ${niv}`, bm, by - 10, 15, '#dff4ff'); if (co > 1) texto(g, '×' + co, rx + r * 1.2 + 26, ry - r * .8, Math.min(46, 24 + co * 2), ORO);
  { const k = queda / (fin ? ULTIMA : TURNO), r = M.pie ? 25 : 30, [tx, ty] = M.pie ? [W / 2, H * .16] : [W * .22, H * .24], c = queda < 2 || fin ? ROJO : ORO; g.fillStyle = '#050813cc'; g.beginPath(); g.arc(tx, ty, r + 5, 0, PI * 2); g.fill(); aro(g, tx, ty, r, c, 6, -PI / 2, -PI / 2 + PI * 2 * k); texto(g, String(Math.ceil(queda)), tx, ty + r * .32, r, '#fff'); } // lo que queda dentro
  if (S.abre < 1) { g.fillStyle = '#050813'; g.globalAlpha = 1 - S.abre; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  return nuevos;
}
