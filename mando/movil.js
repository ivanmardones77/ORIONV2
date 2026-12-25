import { ANCHO, ALTO, TIPOS, PODERES, FRENTES, ESCUADRAS, SITIOS, COLOR, ROLES, CARGA } from './sim.js';
import { enlace } from './enlace.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = '../assets/';
const acoplada = new URLSearchParams(location.search).has('acoplada'); // dentro de la ventana del PC
const MAL = '#ff5a4d';
const DIBUJO = { misil: 'v113_sprites/pickup-missile', pem: 'v113_sprites/pickup-emp', suministro: 'v113_sprites/pickup-repair', escaner: 'v113_sprites/pickup-turbo', torre: 'v169_td/canon',
  caza: 'v114_art/mara', fragata: 'v114_art/frigate', crucero: 'v114_art/command', hospital: 'v114_art/medical', as: 'v114_art/hero', dron: 'v111_sprites/repair-drone', tanque: 'v107_art/tank', artilleria: 'v113_sprites/morph-1', reparador: 'v113_sprites/repair', mecha: 'v113_sprites/mecha-land' };
let F = null, sel = null, modo = 'atacar', apoyo = null, pestana = 'apoyo', dedo = null, toma = acoplada, pc = acoplada, marcas = [], esquivo = false, urge = 0, urgeP = 0, largo = 0; const pos = new Map(), mios = new Set();

const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const suena = n => { if (acoplada) return; const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = .5; a.play().catch(() => {}); };
let radioT = 0; const radio = (txt, tono = '', q = '') => { const r = $('#radio'); r.className = tono; r.lastElementChild.textContent = txt; r.firstElementChild.hidden = !q; if (q) r.firstElementChild.src = `${A}v91_assets/${q}.webp`; radioT = Date.now(); };

const red = enlace('movil', recibe, r => { if (r.corte) pc = false; else if ('pc' in r) pc = r.pc; if (!pc) F = null; espera(); }, acoplada);
function recibe(m) {
  if (m.menu) { F = null; return espera(); }
  pc = true; for (const a of m.av || []) if (a.n) { if (mios.delete(a.n)) { radio(a.txt, 'no'); vibra(60); suena('beep'); } } else if (a.tono === 'orden') { if (Date.now() > urge) radio(`${a.q}: ${a.txt}`); } else { if (a.tono === 'peligro' || Date.now() > urgeP) radio(a.txt, a.tono, a.q); urge = Date.now() + 2500; if (a.tono === 'peligro') urgeP = Date.now() + 3500; if (a.golpe) { vibra(Array.from({ length: Math.min(6, a.golpe) * 2 - 1 }, (_, i) => i % 2 ? 50 : 90)); suena(a.tono === 'peligro' ? 'hit' : 'achievement'); } else if (a.tono === 'peligro') { vibra([120, 60, 120]); suena('klaxon'); } }
  F = m; const vivos = new Set(m.u.map(u => u[0])); for (const k of pos.keys()) if (!vivos.has(k)) pos.delete(k);
  espera(); pinta();
}
function espera() {
  const fin = F?.fin; $('#espera').hidden = !!F && !fin && toma; $('#espera button').hidden = toma || !F;
  $('#estado').textContent = fin ? (fin === 'victoria' ? 'Victoria. La última orden del Coro ha callado.' : 'Hemos perdido la base. El Coro sigue en pie.') : !pc ? 'No veo el PC. Abre Alto Mando en el ordenador.' : !F ? 'Conectado. Empieza la batalla en el PC.' : 'Los dos ejércitos ya están luchando. Desde aquí mandas tú.';
}
$('#espera button').onclick = () => { toma = true; suena('ok'); vibra(30); document.documentElement.requestFullscreen?.().catch(() => {}); espera(); };
const manda = o => { o.n = Math.random().toString(36).slice(2); mios.add(o.n); vibra(20); suena('blip'); red.manda(o).then(ok => { if (!ok && mios.delete(o.n)) radio('La orden no ha llegado al PC', 'no'); }); };

/* ---------- esquivar: un toque, solo mientras haya un misil del Coro encima de los nuestros ---------- */
function peligro() {
  const z = F.mis.filter(z => z[5]), n = F.u.filter(u => !u[2] && TIPOS[u[1]].v && z.some(q => q[0] === u[3] && Math.hypot(u[4] - q[1], u[5] - q[2]) < q[3] + TIPOS[u[1]].r * .5 + 40)).length, b = $('#esquiva'); if (!z.length) esquivo = false;
  b.hidden = esquivo || !n; if (!b.hidden) { pon(b, 'b', `¡Esquivar! ${Math.ceil(Math.min(...z.map(q => q[4])))} s`); pon(b, 'small', n > 1 ? `${n} unidades bajo el misil` : 'Una unidad bajo el misil'); }
}
$('#esquiva').onclick = () => { esquivo = true; $('#esquiva').hidden = true; manda({ t: 'esquivar' }); };

/* ---------- panel ---------- */
const gente = s => F ? F.u.filter(u => !u[2] && u[3] === s[0] && u[7] === +s[1] && TIPOS[u[1]].v) : [];
const boton = (padre, id, html) => { let b = padre.querySelector(`[data-id="${id}"]`); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; padre.append(b); b.innerHTML = html; } return b; };
const pon = (b, s, v) => { const e = s ? b.querySelector(s) : b; if (e.textContent !== v) e.textContent = v; };
function pinta() {
  if (!F) return;
  peligro();
  pon(document, '#cr', F.cr + ' cr'); pon(document, '#ing', `+${F.ing}/s`); pon(document, '#ener b', 'Energía ' + F.en); $('#ener i').style.transform = `scaleX(${F.en / 100})`; pon(document, '#reloj', F.asa ? `Asalto ${F.asa[1]} s` : `${F.t / 60 | 0}:${String(F.t % 60).padStart(2, '0')}`); $('#reloj').classList.toggle('asalto', !!F.asa);
  for (const f of FRENTES) for (const e of [0, 1]) {
    const s = f + e, b = boton($('#escuadras'), s, `<span>${ESCUADRAS[f][e]}</span><small></small><small class="o"></small>`), g = gente(s); b.className = 'esc'; b.style.setProperty('--c', COLOR[s]);
    const o = g.filter(u => u[9] === 'defender').length > g.length / 2 ? 'defiende' : g.filter(u => u[9]).length > g.length / 2 ? 'ataca' : 'libre';
    pon(b, 'small', g.length ? `${g.length} · ${Math.round(g.reduce((a, u) => a + u[6], 0) / g.length)}%` : 'vacía'); pon(b, '.o', g.length ? o : ''); b.setAttribute('aria-pressed', sel === s); b.onclick = () => { sel = sel === s ? null : s; apoyo = null; pinta(); };
  }
  for (const b of $$('#ordenes button')) { const o = b.dataset.o, fija = o === 'atacar' || o === 'defender'; if (fija) b.setAttribute('aria-pressed', !apoyo && !!sel && modo === o); b.disabled = !sel; }
  for (const b of $$('.pestanas button')) b.setAttribute('aria-selected', b.dataset.p === pestana);
  const c = $('#cosas'); if (c.dataset.p !== pestana) { c.replaceChildren(); c.dataset.p = pestana; }
  if (pestana === 'apoyo') {
    const [viva, e, v] = F.ori, b = boton(c, 'carga', `<img alt="" src="${A}${DIBUJO.as}.webp"><span>Carga de ORION</span><small></small>`); b.disabled = !viva || e > 0; if (b.disabled && apoyo === 'carga') apoyo = null; b.setAttribute('aria-pressed', apoyo === 'carga');
    pon(b, 'small', viva ? e ? `recarga ${e} s` : 'lista' : v ? `vuelve en ${v} s` : 'sin Céfiro no vuelve'); b.onclick = () => { apoyo = apoyo === 'carga' ? null : 'carga'; if (apoyo) radio('ORION: arrastra en la órbita para apuntar y suelta. Atraviesa todo lo que pille.'); pinta(); };
  }
  if (pestana === 'apoyo') for (const k of ['misil', 'pem', 'escaner', 'suministro', 'torre']) {
    const P = PODERES[k] || TIPOS.torre, b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${P.n}</span><small></small><em></em>`), e = F.esp[k] || 0; b.title = P.p;
    const falta = P.silo && !F.p.some(p => p[5] === 'silo' && p[3] === 0); pon(b, 'small', falta ? 'pide el silo' : k === 'torre' ? P.c + ' cr' : P.c + ' en.'); pon(b, 'em', e ? e + ' s' : ''); b.disabled = e > 0 || (k === 'torre' ? F.cr : F.en) < P.c || falta; b.setAttribute('aria-pressed', apoyo === k);
    if (b.disabled && apoyo === k) apoyo = null;
    b.onclick = () => { apoyo = apoyo === k ? null : k; if (apoyo) radio(`${P.n}: ${P.p}. Mantén el dedo en el mapa para apuntar y suelta.`); pinta(); };
  } else {
    for (const [k, T] of Object.entries(TIPOS)) if (T.f && T.v && k !== 'as') {
      const b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${T.n}</span><small></small><em></em><u></u>`), q = F.cola[T.f], n = q.filter(i => i[0] === k).length; b.title = T.p; pon(b, 'small', F.pr[k] + ' cr'); b.classList.toggle('rebaja', F.pr[k] < T.c); pon(b, 'em', n ? '×' + n : ''); b.querySelector('u').style.transform = `scaleX(${q[0]?.[0] === k ? q[0][1] / 100 : 0})`; b.disabled = F.cr < F.pr[k];
      b.onclick = () => { manda({ t: 'producir', k, e: sel?.[0] === T.f ? +sel[1] : -1 }); radio(`${T.n}: ${T.p}.`); };
    }
    const b = boton(c, 'auto', '<span>Fábrica automática</span><small></small>'); b.style.cssText = 'grid-column:1/-1;min-height:40px'; b.setAttribute('aria-pressed', F.auto); pon(b, 'small', F.auto ? 'La IA gasta los créditos por ti. Apágala para ahorrar' : 'Apagada: solo se fabrica lo que pidas'); b.onclick = () => manda({ t: 'auto', si: !F.auto });
  }
  for (const d of $$('.mapa')) d.classList.toggle('apunta', apoyo === 'carga' ? d.dataset.f === 'o' : !!apoyo || sel?.[0] === d.dataset.f);
}
for (const b of $$('#ordenes button')) b.onclick = () => { const o = b.dataset.o; if (o === 'atacar' || o === 'defender') { modo = o; apoyo = null; } else manda({ t: o, ids: gente(sel).map(u => u[0]) }); pinta(); };
for (const b of $$('.pestanas button')) b.onclick = () => { pestana = b.dataset.p; apoyo = null; pinta(); };

/* ---------- mapas ---------- */
const fondo = {}; for (const [f, n] of [['o', 'v158/sky-nebula.jpg'], ['t', 'v158/tex-canyon.webp']]) { fondo[f] = new Image(); fondo[f].src = A + n; }
for (const d of $$('.mapa')) {
  const c = d.querySelector('canvas'), f = d.dataset.f, donde = e => { const r = c.getBoundingClientRect(); return { f, x: Math.round((e.clientX - r.left) / r.width * ANCHO), y: Math.round((e.clientY - r.top) / r.height * ALTO) }; };
  c.onpointerdown = e => { if (!F) return; c.setPointerCapture(e.pointerId); dedo = donde(e); clearTimeout(largo); if (!apoyo) { const x = e.clientX, y = e.clientY, cx = ANCHO / c.getBoundingClientRect().width; c.ini = [x, y]; largo = setTimeout(() => marca(f, cx), 420); } };
  c.onpointermove = e => { if (!dedo) return; dedo = donde(e); if (c.ini && Math.hypot(e.clientX - c.ini[0], e.clientY - c.ini[1]) > 12) clearTimeout(largo); }; c.onpointercancel = () => { dedo = null; clearTimeout(largo); };
  c.onpointerup = () => {
    const z = dedo; dedo = null; clearTimeout(largo); if (!z || !F || z.x < 0 || z.y < 0 || z.x > ANCHO || z.y > ALTO) return; // soltar fuera del mapa cancela
    if (apoyo === 'carga' && f !== 'o') return radio('ORION vuela en órbita. Apunta en el otro mapa.', 'no');
    if (apoyo) { manda(apoyo === 'carga' ? { t: 'carga', ...z } : apoyo === 'torre' ? { t: 'torre', ...z } : { t: 'poder', k: apoyo, ...z }); marcas.push({ ...z, c: '#ffd76a', t: 1 }); apoyo = null; }
    else if (sel) { if (sel[0] !== f) return radio(`${ESCUADRAS[sel[0]][+sel[1]]} lucha ${sel[0] === 'o' ? 'en órbita' : 'en tierra'}. Toca el otro mapa.`, 'no'); if (!gente(sel).length) return radio('Esa escuadra no tiene unidades', 'no'); manda({ t: modo, ids: gente(sel).map(u => u[0]), ...z }); marcas.push({ ...z, c: COLOR[sel], t: 1 }); }
    else { manda({ t: 'mirar', ...z }); marcas.push({ ...z, c: '#fff', t: 1 }); }
    pinta();
  };
}
// dedo quieto sobre un enemigo: las dos escuadras de ese frente van a por él. Si no hay ninguno cerca, sigue siendo un toque normal
function marca(f, cx) {
  if (!dedo || !F) return; let v = null, q = 30 * cx; for (const u of F.u) if (u[2] && u[3] === f) { const d = Math.hypot(u[4] - dedo.x, u[5] - dedo.y) - TIPOS[u[1]].r; if (d < q) { q = d; v = u; } }
  if (!v) return; dedo = null; vibra([30, 40, 60]); manda({ t: 'marcar', id: v[0] });
}
function dibuja() {
  requestAnimationFrame(dibuja); if (!F || document.hidden) return;
  marcas = marcas.filter(z => (z.t -= .02) > 0);
  for (const d of $$('.mapa')) {
    const c = d.querySelector('canvas'), f = d.dataset.f, W = c.clientWidth * devicePixelRatio | 0, H = c.clientHeight * devicePixelRatio | 0; if (!W) continue; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'), s = W / ANCHO, px = devicePixelRatio; g.setTransform(s, 0, 0, H / ALTO, 0, 0);
    if (fondo[f].complete) g.drawImage(fondo[f], 0, 0, ANCHO, ALTO); g.fillStyle = 'rgba(6,14,34,.78)'; g.fillRect(0, 0, ANCHO, ALTO);
    g.strokeStyle = 'rgba(120,170,230,.13)'; g.lineWidth = px / s; g.beginPath(); for (let i = 400; i < ANCHO; i += 400) { g.moveTo(i, 0); g.lineTo(i, ALTO); } for (let i = 400; i < ALTO; i += 400) { g.moveTo(0, i); g.lineTo(ANCHO, i); } g.stroke();
    const aro = (x, y, r, col, w = 2) => { g.strokeStyle = col; g.lineWidth = w * px / s; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }, disco = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const [x, y, r] of SITIOS[f].rocas) disco(x, y, r, 'rgba(150,140,150,.3)');
    for (const o of F.ojos) if (o[0] === f) { disco(o[1], o[2], o[3], 'rgba(141,255,216,.08)'); aro(o[1], o[2], o[3], 'rgba(141,255,216,.5)', 1); }
    const letra = (txt, x, y, col) => { g.font = `700 ${11.5 * px / s}px OrionUI`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3 * px / s; g.strokeStyle = '#050813'; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); };
    for (const [pf, x, y, b, cap, rol] of F.p) if (pf === f) { const col = b === 0 ? '#57d9ff' : b === 1 ? MAL : '#9aa7bd'; disco(x, y, 190, col + '22'); aro(x, y, 190, col + '88', 1); g.strokeStyle = cap > 0 ? '#57d9ff' : MAL; g.lineWidth = 3 * px / s; g.beginPath(); g.arc(x, y, 130, -1.57, -1.57 + Math.abs(cap) / 100 * 6.283); g.stroke(); disco(x, y, 45, col); letra(ROLES[rol].n, x, y + 190 + 9 * px / s, b === 0 ? '#8fe6ff' : b === 1 ? '#ff9a90' : '#dfe6f2'); }
    for (const [rf, e, x, y, hx, hy] of F.rum) if (rf === f) { g.strokeStyle = COLOR[f + e]; g.lineWidth = 2 * px / s; g.setLineDash([7 * px / s, 5 * px / s]); g.beginPath(); g.moveTo(x, y); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]); aro(hx, hy, 5 * px / s, COLOR[f + e], 2); }
    const min = 3.2 * px / s;
    for (const [id, k, b, uf, x, y, v, e, esc] of F.u) {
      if (uf !== f) continue; const p = pos.get(id) || { x, y }; p.x += (x - p.x) * .16; p.y += (y - p.y) * .16; pos.set(id, p);
      const T = TIPOS[k], r = Math.max(min, T.r * (T.v ? 1.15 : .85)); g.fillStyle = b ? MAL : T.v ? COLOR[f + e] : '#dff4ff'; g.beginPath();
      if (b) { g.moveTo(p.x, p.y - r * 1.25); g.lineTo(p.x + r * 1.25, p.y); g.lineTo(p.x, p.y + r * 1.25); g.lineTo(p.x - r * 1.25, p.y); } else if (T.v) g.arc(p.x, p.y, r, 0, 7); else g.rect(p.x - r, p.y - r, r * 2, r * 2); g.fill();
      if (!b && T.v && sel === f + e) aro(p.x, p.y, r + 1.8 * px / s, '#fff', 1.4); if (esc) aro(p.x, p.y, r * 1.7, '#8dffd8', 1.5); if (id === F.mar) { aro(p.x, p.y, r + 5 * px / s, '#ffd76a', 2.5); aro(p.x, p.y, r + 9 * px / s, '#ffd76a', 1); } if (k === 'as' && !b) aro(p.x, p.y, r + 3.5 * px / s, '#fff', 1);
      if (!T.v && k !== 'torre') { g.fillStyle = '#000a'; g.fillRect(p.x - 170, p.y + r + 34, 340, 34); g.fillStyle = b ? MAL : '#57d9ff'; g.fillRect(p.x - 170, p.y + r + 34, 3.4 * v, 34); }
    }
    for (const [mf, x, y, r, t, b] of F.mis) if (mf === f) { disco(x, y, r, b ? 'rgba(255,60,40,.35)' : 'rgba(255,215,106,.3)'); aro(x, y, r * Math.max(.08, t / 4), b ? '#ff8a7a' : '#ffd76a', 2); }
    for (const z of marcas) if (z.f === f) aro(z.x, z.y, 60 + 160 * (1 - z.t), z.c, 2);
    if (dedo?.f === f && apoyo === 'carga') { // hasta dónde llegará
      const h = F.u.find(u => u[1] === 'as' && !u[2]); if (h && f === 'o') { const a = Math.atan2(dedo.y - h[5], dedo.x - h[4]), l = Math.max(300, Math.min(CARGA.largo, Math.hypot(dedo.x - h[4], dedo.y - h[5]))), x = h[4] + Math.cos(a) * l, y = h[5] + Math.sin(a) * l; g.strokeStyle = '#8fe6ff88'; g.lineWidth = 130; g.lineCap = 'round'; g.beginPath(); g.moveTo(h[4], h[5]); g.lineTo(x, y); g.stroke(); g.lineCap = 'butt'; aro(x, y, 70, '#fff', 2); }
    } else if (dedo?.f === f) { const P = PODERES[apoyo], r = P ? P.r : apoyo ? TIPOS.torre.alc : 110; disco(dedo.x, dedo.y, r, 'rgba(255,215,106,.16)'); aro(dedo.x, dedo.y, r, '#ffd76a', 2); g.beginPath(); g.moveTo(dedo.x - 3000, dedo.y); g.lineTo(dedo.x + 3000, dedo.y); g.moveTo(dedo.x, dedo.y - 3000); g.lineTo(dedo.x, dedo.y + 3000); g.lineWidth = px / s; g.stroke(); }
  }
}
espera(); dibuja(); if (acoplada) red.manda({ t: 'hola' });
