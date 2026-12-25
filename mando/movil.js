import { CERCO, trazo, camino, dentro, ANCHO, ALTO, TIPOS, PODERES, FRENTES, ESCUADRAS, MAPAS, SUCESOS, COLOR, ROLES, CARGA, MEDALLAS, ancho, linea, pesa, pesaPunto, PESO } from './sim.js';
import { rematable, cadena, A, $, $$, S, pon, gente, prepara, pintaComun, pintaApoyo, pintaFabrica, ilumina } from './panel.js';
import { enlace } from './enlace.js';
const MAL = '#ff5a4d';
const MALO = { caza: 'v169_td/drone', fragata: 'v169_td/porta', crucero: 'v114_art/carrier', hospital: 'v114_art/medical', as: 'v169_td/ace', dron: 'v113_sprites/drone', tanque: 'v113_sprites/armored', artilleria: 'v113_sprites/boss-missiles', reparador: 'v113_sprites/repair', mecha: 'mando_art/mecha-coro-2', torre: 'mando_art/torre-coro', capital: 'mando_art/capital-coro', base: 'mando_art/base-coro', acorazado: 'mando_art/acorazado-coro', portanaves: 'mando_art/portanaves-coro', kami: 'v169_td/kami' };
const foto = n => { const i = new Image(); i.src = A + n; return i; }; for (const k in MALO) MALO[k] = foto(MALO[k] + '.webp');
const PUNTO = Object.fromEntries(Object.keys(ROLES).map(k => [k, foto(`mando_art/punto-${k}.webp`)])), CASA = { capital: [foto('mando_art/capital-orion.webp'), MALO.capital], base: [foto('mando_art/base-orion.webp'), MALO.base] };
let F = null, pestana = 'apoyo', dedo = null, toma = false, pc = false, marcas = [], lupa = null, paso = '', urge = 0, urgeP = 0, largo = 0, tira = null, forma = null, vaCerco = 0, cierre = 0, aviso = false; const trazos = new Map(); // trazos: lo que dibuja cada dedo en la órbita · forma: el cerco que saldría al soltar · cierre: a qué hora se juntan las puntas
const linde = {}, pos = new Map(), mios = new Set();

const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const suena = n => { const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = .5; a.play().catch(() => {}); };
let radioT = 0; const radio = (txt, tono = '', q = '') => { const r = $('#radio'); r.className = tono; r.lastElementChild.textContent = txt; r.firstElementChild.hidden = !q; if (q) r.firstElementChild.src = `${A}v91_assets/${q}.webp`; radioT = Date.now(); };

const red = enlace('movil', recibe, r => { if (r.corte) pc = false; else if ('pc' in r) pc = r.pc; if (!pc) F = S.F = null; espera(); });
function recibe(m) {
  if (m.menu) { F = S.F = null; escena(); return espera(); }
  pc = true; for (const a of m.av || []) if (a.n) { if (mios.delete(a.n)) { radio(a.txt, 'no'); vibra(60); suena('beep'); } } else if (a.tono === 'orden') { if (Date.now() > urge) radio(`${a.q}: ${a.txt}`); } else { if (a.tono === 'peligro' || Date.now() > urgeP) radio(a.txt, a.tono, a.q); urge = Date.now() + 2500; if (a.tono === 'peligro') urgeP = Date.now() + 3500; if (a.golpe) { vibra(Array.from({ length: Math.min(6, a.golpe) * 2 - 1 }, (_, i) => i % 2 ? 50 : 90)); suena(a.tono === 'peligro' ? 'hit' : 'achievement'); } else if (a.tono === 'peligro') { vibra([120, 60, 120]); suena('klaxon'); } }
  if (m.rem != null) cierre = performance.now() + (Math.max(0, m.rem - CERCO.toque) + Math.min(m.rem, CERCO.toque) * (m.len ? 2 : 1)) * 1000;
  if (m.cer?.[0]?.[2] > 0) vibra(8 + m.cer[0][2] * .55 | 0); // late más fuerte cuanto menos falta para cerrar
  F = S.F = m; if (!m.fin) for (const f of FRENTES) { // la misma línea del frente que pinta el PC, sacada solo de lo que esta tableta ve
    linde[f] = linea([...MAPAS[m.map][f].casas.map(([x, y], b) => pesa('base', x, y, b)), ...m.p.filter(p => p[0] === f && p[3] >= 0).map(p => pesaPunto(p[1], p[2], p[3])), ...m.u.filter(u => u[3] === f && !(u[1] in PESO && u[1] !== 'torre')).map(u => pesa(u[1], u[4], u[5], u[2]))]);
    const n = Math.round(linde[f].parte * 100); pon($(`.mapa[data-f=${f}]`), 'span', `${f === 'o' ? 'Órbita' : 'Tierra'} · ${n}% nuestro`);
  }
  if (m.cad) pon($('.mapa[data-f=o]'), 'span', cadena(m.cad)); $('.mapa[data-f=o] span').classList.toggle('cadena', !!m.cad);
  const vivos = new Set(m.u.map(u => u[0])); for (const k of pos.keys()) if (!vivos.has(k)) pos.delete(k);
  espera(); pinta(); escena(m.due);
}
// el duelo se ve en el PC; aquí, medio mando para cada lado, que se acierta sin mirar
let fase = '';
function escena(d) {
  const e = $('#duelo'), f = d?.f || ''; if (f === fase) return; fase = f; e.hidden = !d; if (!d) return;
  const cine = f.startsWith('cine'); e.classList.toggle('cine', cine); if (cine) { e.querySelector('span').textContent = d.titulo; e.querySelector('small').textContent = 'Mira el PC'; return vibra(60); }
  e.querySelector('span').textContent = { entra: 'Duelo de ases', pide: '¡Esquiva!', gana: '¡Derribado!', pierde: '¡Tocada!' }[f];
  e.querySelector('small').textContent = { entra: 'Mira el PC. Pulsa el lado que se encienda', pide: d.lado < 0 ? 'A la izquierda' : 'A la derecha', gana: 'Su As ya no vuela', pierde: 'ORION tardará 45 segundos en volver' }[f];
  for (const b of e.querySelectorAll('button:not(.salta)')) { b.disabled = f !== 'pide'; b.classList.toggle('ya', f === 'pide' && +b.dataset.l === d.lado); }
  vibra({ entra: 60, pide: [120, 50, 120], gana: [40, 40, 40, 40, 160], pierde: 420 }[f]); suena({ entra: 'lock', pide: 'bossWarn', gana: 'achievement', pierde: 'hit' }[f]);
}
for (const b of $$('#duelo button')) b.onclick = () => red.manda({ t: 'duelo', lado: +b.dataset.l });
function espera() {
  const fin = F?.fin; $('#espera').hidden = !!F && !fin && toma; $('#espera button').hidden = toma || !F;
  $('#estado').textContent = fin ? (fin === 'victoria' ? `Victoria. La última orden del Coro ha callado. Medalla de ${MEDALLAS[F.pri.filter(Boolean).length]}.` : 'Hemos perdido la base. El Coro sigue en pie.') : !pc ? location.hash ? 'Buscando el PC… Deja Alto Mando abierto en el ordenador y ten los dos en la misma red wifi.' : 'No veo el PC. Abre Alto Mando en el ordenador, pulsa «Conectar el móvil» y escanea el código.' : !F ? 'Conectado. Empieza la batalla en el PC.' : 'Los dos ejércitos ya están luchando. Desde aquí mandas tú.';
}
$('#espera button').onclick = () => { toma = true; suena('ok'); vibra(30); document.documentElement.requestFullscreen?.().catch(() => {}); espera(); };
const manda = o => { o.n = Math.random().toString(36).slice(2); mios.add(o.n); vibra(20); suena('blip'); red.manda(o).then(ok => { if (!ok && mios.delete(o.n)) radio('La orden no ha llegado al PC', 'no'); }); };

/* ---------- panel: los botones son los de panel.js; aquí, lo que solo tiene el móvil ---------- */
prepara({ manda, vibra, suena, radio, pinta: () => pinta(), ids: () => gente(S.sel).map(u => u[0]), apunta: 'Mantén el dedo en el mapa para apuntar y suelta.', apuntaCarga: 'ORION: arrastra en la órbita para apuntar y suelta. Atraviesa todo lo que pille.' });
function pinta() {
  if (!F) return;
  pintaComun(); pon(document, '#reloj', F.asa ? `Asalto ${F.asa[1]} s` : `${F.t / 60 | 0}:${String(F.t % 60).padStart(2, '0')}`); $('#reloj').classList.toggle('asalto', !!F.asa);
  for (const b of $$('.pestanas button')) b.setAttribute('aria-selected', b.dataset.p === pestana);
  const c = $('#cosas'); if (c.dataset.p !== pestana) { c.replaceChildren(); c.dataset.p = pestana; }
  if (pestana === 'apoyo') pintaApoyo(c); else pintaFabrica(c, FRENTES);
  const G = F.gui; // la lección de Kant: ilumina lo que hay que tocar y vuelve a salir cuando la radio calla
  ilumina(G?.foco, '[data-p=apoyo]');
  if (G && Date.now() > urgeP && (G.id !== paso || Date.now() - radioT > 4000)) radio(G.txt, 'guia', 'kant'); if ((G?.id || '') !== paso) { paso = G?.id || ''; if (G) vibra(40); }
  for (const d of $$('.mapa')) d.classList.toggle('apunta', S.apoyo === 'carga' ? d.dataset.f === 'o' : !!S.apoyo || S.sel?.[0] === d.dataset.f);
}
for (const b of $$('.pestanas button')) b.onclick = () => { pestana = b.dataset.p; S.apoyo = null; pinta(); };

/* ---------- mapas ---------- */
const fondo = MAPAS.map(M => ({ o: foto(M.cielo), t: foto(M.suelo) })), tierra = () => MAPAS[F?.map || 0], ataca = (s, z) => { manda({ t: S.modo, ids: gente(s).map(u => u[0]), ...z }); marcas.push({ ...z, c: COLOR[s], t: 1 }); };
/* El Cerco: rodear enemigos con un dedo, o con dos a la vez para la pinza */
const olvida = () => { trazos.clear(); forma = null; };
function cierra(l) {
  const med = (e, c) => { const us = gente('o' + e); return us.reduce((s, u) => s + u[c], 0) / (us.length || 1); }, lejos = e => gente('o' + e).length ? Math.hypot(med(e, 4) - l[0].p[0][0], med(e, 5) - l[0].p[0][1]) : Infinity, e = S.sel?.[0] === 'o' ? +S.sel[1] : +(lejos(1) < lejos(0));
  vibra([30, 30, 30]); manda({ t: 'cerco', f: 'o', alas: l.map((t, i) => ({ ids: gente('o' + (i ? 1 - e : e)).map(u => u[0]), p: camino(t.p, 90).map(q => q.map(Math.round)) })) });
}
/* arrastrar una escuadra desde su botón hasta el mapa y soltar: la orden de un solo gesto */
{
  const E = $('#escuadras'), R = $('#tira'), fin = () => { const t = tira; tira = dedo = null; R.hidden = true; return t; };
  E.onpointerdown = e => { const b = e.target.closest('.esc'); if (b && F) tira = { s: b.dataset.id, x: e.clientX, y: e.clientY, va: false }; };
  E.onpointermove = e => {
    if (!tira) return; if (!tira.va) { if (Math.hypot(e.clientX - tira.x, e.clientY - tira.y) < 12) return; if (!gente(tira.s).length) { radio('Esa escuadra no tiene unidades', 'no'); return fin(); } tira.va = true; S.apoyo = null; E.setPointerCapture(e.pointerId); vibra(20); } // capturar aquí evita que al soltar cuente también como toque
    const d = $$('.mapa').find(d => { const r = d.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }), c = d?.querySelector('canvas').getBoundingClientRect(); tira.f = d?.dataset.f;
    dedo = tira.f === tira.s[0] ? { f: tira.f, x: Math.round((e.clientX - c.left) / c.width * ANCHO), y: Math.round((e.clientY - c.top) / c.height * ALTO) } : null;
    R.hidden = false; R.textContent = `${ESCUADRAS[tira.s[0]][+tira.s[1]]} ${dedo ? S.modo === 'defender' ? 'defiende' : 'ataca' : tira.f ? 'no llega ahí' : ''}`; R.style.setProperty('--c', COLOR[tira.s]); R.style.left = Math.max(60, Math.min(innerWidth - 60, e.clientX)) + 'px'; R.style.top = Math.max(4, e.clientY - 64) + 'px';
  };
  E.onpointerup = () => { const z = dedo, t = fin(); if (!t?.va || !F) return; if (z) ataca(t.s, z); else if (t.f) radio(`${ESCUADRAS[t.s[0]][+t.s[1]]} lucha ${t.s[0] === 'o' ? 'en órbita' : 'en tierra'}. Suéltala en el otro mapa.`, 'no'); pinta(); };
  E.onpointercancel = fin;
}
for (const d of $$('.mapa')) {
  const c = d.querySelector('canvas'), f = d.dataset.f, donde = e => { const r = c.getBoundingClientRect(); return { f, x: Math.round((e.clientX - r.left) / r.width * ANCHO), y: Math.round((e.clientY - r.top) / r.height * ALTO) }; };
  c.onpointerdown = e => { if (!F || lupa) return; c.setPointerCapture(e.pointerId); clearTimeout(largo); c.rem = f === 'o' && !S.apoyo && remata(); const z = donde(e); if (f === 'o' && !S.apoyo && trazos.size < 2) trazos.set(e.pointerId, { p: [[z.x, z.y]] }); if (trazos.size > 1) { dedo = null; return; } dedo = z; if (!S.apoyo) { const x = e.clientX, y = e.clientY; c.ini = [x, y]; largo = setTimeout(() => abre(f, x, y), 350); } };
  c.onpointermove = e => { if (lupa) { const k = ANCHO / c.getBoundingClientRect().width / 2, p = donde(e); lupa.x = lupa.x0 + (e.clientX - lupa.cx) * k; lupa.y = lupa.y0 + (e.clientY - lupa.cy) * k; lupa.fuera = p.x < 0 || p.y < 0 || p.x > ANCHO || p.y > ALTO; return; } const t = trazos.get(e.pointerId); if (t) { const z = donde(e), [x, y] = t.p.at(-1); if (Math.hypot(z.x - x, z.y - y) > 40 && t.p.length < 400) { t.p.push([z.x, z.y]); const habia = forma; forma = trazo([...trazos.values()].map(t => t.p)); if (forma && !habia) vibra(25); } } if (!dedo) return; dedo = donde(e); if (c.ini && Math.hypot(e.clientX - c.ini[0], e.clientY - c.ini[1]) > 12) clearTimeout(largo); }; c.onpointercancel = () => { dedo = lupa = null; olvida(); clearTimeout(largo); };
  c.onpointerup = e => {
    const t = trazos.get(e.pointerId); if (t && trazos.size > 1) { t.fin = true; const l = [...trazos.values()]; if (l.some(t => !t.fin)) return; const T = forma; olvida(); if (!F) return; if (T) cierra(l); else radio('Para la pinza, las dos estelas tienen que juntarse por las puntas.', 'no'); return; }
    if (t && forma && !lupa && F) { olvida(); dedo = null; clearTimeout(largo); cierra([t]); return pinta(); } if (t) olvida();
    if (lupa) { const v = presa(), fuera = lupa.fuera; lupa = null; if (v && !fuera) { vibra([30, 40, 60]); manda({ t: 'marcar', id: v[0] }); } return; }
    const z = dedo; dedo = null; clearTimeout(largo); if (c.rem || !z || !F || z.x < 0 || z.y < 0 || z.x > ANCHO || z.y > ALTO) return; // soltar fuera del mapa cancela
    if (S.apoyo === 'carga' && f !== 'o') return radio('ORION vuela en órbita. Apunta en el otro mapa.', 'no');
    if (S.apoyo) { manda(S.apoyo === 'carga' ? { t: 'carga', ...z } : S.apoyo === 'torre' ? { t: 'torre', ...z } : { t: 'poder', k: S.apoyo, ...z }); marcas.push({ ...z, c: '#ffd76a', t: 1 }); S.apoyo = null; }
    else if (S.sel) { if (S.sel[0] !== f) return radio(`${ESCUADRAS[S.sel[0]][+S.sel[1]]} lucha ${S.sel[0] === 'o' ? 'en órbita' : 'en tierra'}. Toca el otro mapa.`, 'no'); if (!gente(S.sel).length) return radio('Esa escuadra no tiene unidades', 'no'); ataca(S.sel, z); }
    else { manda({ t: 'mirar', ...z }); marcas.push({ ...z, c: '#fff', t: 1 }); }
    pinta();
  };
}
// dedo quieto cerca de un enemigo: sale la lupa. Se desliza a media velocidad para afinar y al soltar se marca el del aro; fuera del mapa, se cancela
const cerca = (f, x, y, max) => { let v = null; for (const u of F?.u || []) if (u[2] && u[3] === f) { const d = Math.hypot(u[4] - x, u[5] - y) - TIPOS[u[1]].r; if (d < max) { max = d; v = u; } } return v; };
const presa = () => lupa && cerca(lupa.f, lupa.x, lupa.y, 330);
function abre(f, cx, cy) { if (!dedo || !cerca(f, dedo.x, dedo.y, 330)) return; const v = cerca(f, dedo.x, dedo.y, 330); lupa = { f, x: dedo.x, y: dedo.y, vx: v[4], vy: v[5], x0: dedo.x, y0: dedo.y, cx, cy }; dedo = null; vibra(30); }
function pintaLupa() {
  const c = $('#lupa'); if (lupa && (!F || F.fin)) lupa = null; c.hidden = !lupa; if (!lupa) return;
  const D = 210, px = devicePixelRatio, g = c.getContext('2d'), k = D / 560, v = presa(), a = v ? [v[4], v[5]] : [lupa.x, lupa.y]; lupa.vx += (a[0] - lupa.vx) * .2; lupa.vy += (a[1] - lupa.vy) * .2; if (c.width !== (D * px | 0)) c.width = c.height = D * px | 0;
  c.style.left = Math.max(6, Math.min(innerWidth - D - 6, lupa.cx - D / 2)) + 'px'; c.style.top = (lupa.cy > D + 50 ? lupa.cy - D - 44 : lupa.cy + 50) + 'px';
  g.setTransform(px, 0, 0, px, 0, 0); g.fillStyle = '#0a1732'; g.fillRect(0, 0, D, D); g.translate(D / 2, D / 2); g.scale(k, k); g.translate(-lupa.vx, -lupa.vy); // el elegido, en el centro
  for (const [x, y, r] of tierra()[lupa.f].rocas) { g.fillStyle = 'rgba(150,140,150,.3)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (const u of F.u) if (u[3] === lupa.f) {
    const T = TIPOS[u[1]], i = MALO[u[1]], r = Math.max(T.r, 34) * 1.35; if (!u[2]) { g.fillStyle = COLOR[u[3] + u[7]] || '#dff4ff'; g.beginPath(); g.arc(u[4], u[5], T.r * .6, 0, 7); g.fill(); continue; }
    if (i.complete && i.width) { const q = 2 * r / Math.max(i.width, i.height); g.drawImage(i, u[4] - i.width * q / 2, u[5] - i.height * q / 2, i.width * q, i.height * q); } g.strokeStyle = u === v ? '#ffd76a' : MAL; g.lineWidth = u === v ? 12 : 4; g.beginPath(); g.arc(u[4], u[5], r + 10, 0, 7); g.stroke();
  }
  g.setTransform(px, 0, 0, px, 0, 0); g.fillStyle = '#050813d8'; g.fillRect(0, D - 50, D, 50); g.fillStyle = '#ffd76a'; g.textAlign = 'center'; g.font = '700 15px OrionUI'; g.fillText(lupa.fuera ? 'Suelta: cancelar' : v ? `${{ capital: 'Nave capital', base: 'Base', as: 'Su As' }[v[1]] || TIPOS[v[1]].n} · ${v[6]}%` : 'Nadie aquí', D / 2, D - 31);
}
const remata = () => { if (!rematable()) return false; F.rem = null; manda({ t: 'remate' }); return true; };
$('#remata').onpointerdown = remata; $('#remata').onclick = remata; // al bajar el dedo: aquí cuenta el instante
function dibuja() {
  requestAnimationFrame(dibuja); pintaLupa(); if (!F || document.hidden) return;
  const R = $('#remata'), falta = (cierre - performance.now()) / 1000 / (F.len ? 2 : 1); R.hidden = !rematable() || falta < -CERCO.cae; if (!R.hidden) { const ya = falta <= CERCO.ya; if (ya && !aviso) vibra(110); aviso = ya; R.classList.toggle('ya', ya); R.style.setProperty('--p', `${Math.round(Math.min(1, Math.max(0, 1 - (falta - CERCO.ya) / (CERCO.toque * 1.6 - CERCO.ya))) * 100)}%`); if (R.textContent !== (ya ? '¡Ahora!' : 'Toca al cerrarse')) R.textContent = ya ? '¡Ahora!' : 'Toca al cerrarse'; } else aviso = false;
  marcas = marcas.filter(z => (z.t -= .02) > 0);
  for (const d of $$('.mapa')) {
    const c = d.querySelector('canvas'), f = d.dataset.f, W = c.clientWidth * devicePixelRatio | 0, H = c.clientHeight * devicePixelRatio | 0; if (!W) continue; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'), s = W / ANCHO, px = devicePixelRatio; g.setTransform(s, 0, 0, H / ALTO, 0, 0);
    const cielo = fondo[F.map][f]; if (cielo.complete && cielo.width) g.drawImage(cielo, 0, 0, ANCHO, ALTO); g.fillStyle = 'rgba(6,14,34,.78)'; g.fillRect(0, 0, ANCHO, ALTO);
    g.strokeStyle = 'rgba(120,170,230,.13)'; g.lineWidth = px / s; g.beginPath(); for (let i = 400; i < ANCHO; i += 400) { g.moveTo(i, 0); g.lineTo(i, ALTO); } for (let i = 400; i < ALTO; i += 400) { g.moveTo(0, i); g.lineTo(ANCHO, i); } g.stroke();
    const aro = (x, y, r, col, w = 2) => { g.strokeStyle = col; g.lineWidth = w * px / s; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }, disco = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const [x, y, r] of tierra()[f].rocas) disco(x, y, r, 'rgba(150,140,150,.3)');
    for (const o of F.ojos) if (o[0] === f) { disco(o[1], o[2], o[3], 'rgba(141,255,216,.08)'); aro(o[1], o[2], o[3], 'rgba(141,255,216,.5)', 1); }
    const letra = (txt, x, y, col) => { g.font = `700 ${11.5 * px / s}px OrionUI`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3 * px / s; g.strokeStyle = '#050813'; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); };
    const dib = (i, x, y, l) => { if (i.complete && i.width) g.drawImage(i, x - l / 2, y - l / 2, l, l); };
    for (const [pf, x, y, b, cap, rol] of F.p) if (pf === f) { const col = b === 0 ? '#57d9ff' : b === 1 ? MAL : '#9aa7bd'; disco(x, y, 190, col + '22'); aro(x, y, 190, col + '88', 1); g.strokeStyle = cap > 0 ? '#57d9ff' : MAL; g.lineWidth = 3 * px / s; g.beginPath(); g.arc(x, y, 130, -1.57, -1.57 + Math.abs(cap) / 100 * 6.283); g.stroke(); dib(PUNTO[rol], x, y, 230); letra(ROLES[rol].n, x, y + 190 + 9 * px / s, b === 0 ? '#8fe6ff' : b === 1 ? '#ff9a90' : '#dfe6f2'); }
    for (const [rf, e, x, y, hx, hy] of F.rum) if (rf === f) { g.strokeStyle = COLOR[f + e]; g.lineWidth = 2 * px / s; g.setLineDash([7 * px / s, 5 * px / s]); g.beginPath(); g.moveTo(x, y); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]); aro(hx, hy, 5 * px / s, COLOR[f + e], 2); }
    if (F.ev) { const [k, ef, x, y, cap, t] = F.ev; if (ef === f) { disco(x, y, 190, 'rgba(255,215,106,.25)'); aro(x, y, 190, '#ffd76a', 2); g.strokeStyle = cap > 0 ? '#57d9ff' : MAL; g.lineWidth = 4 * px / s; g.beginPath(); g.arc(x, y, 130, -1.57, -1.57 + Math.abs(cap) / 100 * 6.283); g.stroke(); disco(x, y, 50, '#ffd76a'); letra(`${SUCESOS[k].n} ${t} s`, x, y - 210, '#ffd76a'); } else if (!ef) { g.fillStyle = 'rgba(150,110,255,.22)'; g.fillRect(0, 0, ANCHO, ALTO); letra(`Tormenta: sin radares ${t} s`, ANCHO / 2, 130, '#d9c8ff'); } }
    if (linde[f]) { g.beginPath(); for (const [x, y, x2, y2] of linde[f].s) { g.moveTo(x, y); g.lineTo(x2, y2); } g.lineCap = 'round'; g.strokeStyle = 'rgba(255,90,60,.28)'; g.lineWidth = 7 * px / s; g.stroke(); g.strokeStyle = '#ffe2aa'; g.lineWidth = 1.6 * px / s; g.stroke(); g.lineCap = 'butt'; }
    const min = 2.6 * px / s;
    for (const [id, k, b, uf, x, y, v, e, esc] of F.u) {
      if (uf !== f) continue; const p = pos.get(id) || { x, y }; p.x += (x - p.x) * .16; p.y += (y - p.y) * .16; pos.set(id, p);
      const T = TIPOS[k], r = Math.max(min, T.r * (T.v ? 1.15 : .85)); g.fillStyle = b ? MAL : T.v ? COLOR[f + e] : '#dff4ff'; g.beginPath();
      if (CASA[k]) { disco(p.x, p.y, 175, (b ? MAL : '#57d9ff') + '3a'); aro(p.x, p.y, 175, b ? MAL : '#57d9ff', 1.5); dib(CASA[k][b], p.x, p.y, 360); } else if (b) { g.moveTo(p.x, p.y - r * 1.25); g.lineTo(p.x + r * 1.25, p.y); g.lineTo(p.x, p.y + r * 1.25); g.lineTo(p.x - r * 1.25, p.y); } else if (T.v) g.arc(p.x, p.y, r, 0, 7); else g.rect(p.x - r, p.y - r, r * 2, r * 2); if (!CASA[k]) g.fill();
      if (!b && T.v && S.sel === f + e) aro(p.x, p.y, r + 1.8 * px / s, '#fff', 1.4); if (esc) aro(p.x, p.y, r * 1.7, '#8dffd8', 1.5); if (id === F.mar) { aro(p.x, p.y, r + 5 * px / s, '#ffd76a', 2.5); aro(p.x, p.y, r + 9 * px / s, '#ffd76a', 1); } if (id === F.pre) { aro(p.x, p.y, r + 5 * px / s, MAL, 2.5); aro(p.x, p.y, r + 9 * px / s, MAL, 1); } if (k === 'as' && !b) aro(p.x, p.y, r + 3.5 * px / s, '#fff', 1);
      if (!T.v && k !== 'torre') { g.fillStyle = '#000a'; g.fillRect(p.x - 170, p.y + 190, 340, 34); g.fillStyle = b ? MAL : '#57d9ff'; g.fillRect(p.x - 170, p.y + 190, 3.4 * v, 34); }
    }
    for (const [mf, x, y, r, t, b] of F.mis) if (mf === f) { disco(x, y, r, b ? 'rgba(255,60,40,.35)' : 'rgba(255,215,106,.3)'); aro(x, y, r * Math.max(.08, t / 4), b ? '#ff8a7a' : '#ffd76a', 2); }
    if (F.car && f === 'o') { const [x, y, x2, y2] = F.car; g.strokeStyle = 'rgba(255,70,50,.45)'; g.lineWidth = ancho('caza') * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
    const senda = (p, col, w) => { g.beginPath(); g.moveTo(...p[0]); for (const q of p) g.lineTo(...q); g.lineCap = g.lineJoin = 'round'; if (col) { g.strokeStyle = col; g.lineWidth = w * px / s; g.stroke(); } };
    if (f === 'o') {
      vaCerco = F.cer[0] ? vaCerco + (F.cer[0][2] / 100 - vaCerco) * (F.cer[0][2] / 100 < vaCerco ? 1 : .12) : 0;
      for (const [i, [n, res, k, alas]] of F.cer.entries()) { const col = res > 40 ? '#ffd76a' : MAL; for (const [, p] of alas) { g.setLineDash([3 * px / s, 7 * px / s]); senda(p, '#ffd76a88', 1.5); g.setLineDash([]); const h = p.slice(0, Math.ceil((i ? k / 100 : vaCerco) * (p.length - 1)) + 1); if (k) { senda(h, col + '55', 10); senda(h, col, 4); disco(...h.at(-1), 5 * px / s, '#fff'); } } const l = alas.flatMap(a => a[1]); if (k) letra(`${n} dentro`, l.reduce((a, q) => a + q[0], 0) / l.length, l.reduce((a, q) => a + q[1], 0) / l.length, col); }
      if (forma) { senda(forma.poli); g.fillStyle = 'rgba(255,215,106,.28)'; g.fill(); const P = forma.poli; letra(`${F.u.filter(u => u[2] && u[3] === 'o' && dentro(P, u[4], u[5])).length} dentro`, P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length, '#ffd76a'); }
      for (const t of trazos.values()) if (t.p.length > 2) senda(t.p, forma ? '#ffd76a' : '#ffd76a77', 4); g.lineCap = 'butt';
    }
    for (const z of marcas) if (z.f === f) aro(z.x, z.y, 60 + 160 * (1 - z.t), z.c, 2);
    if (tira?.va && dedo?.f === f) { const us = gente(tira.s), n = us.length; if (n) { g.strokeStyle = COLOR[tira.s]; g.lineWidth = 3 * px / s; g.beginPath(); g.moveTo(us.reduce((a, u) => a + u[4], 0) / n, us.reduce((a, u) => a + u[5], 0) / n); g.lineTo(dedo.x, dedo.y); g.stroke(); } }
    if (dedo?.f === f && S.apoyo === 'carga') { // hasta dónde llegará
      const h = F.u.find(u => u[1] === 'as' && !u[2]); if (h && f === 'o') { const a = Math.atan2(dedo.y - h[5], dedo.x - h[4]), l = Math.max(300, Math.min(CARGA.largo, Math.hypot(dedo.x - h[4], dedo.y - h[5]))), x = h[4] + Math.cos(a) * l, y = h[5] + Math.sin(a) * l; g.strokeStyle = '#8fe6ff88'; g.lineWidth = 130; g.lineCap = 'round'; g.beginPath(); g.moveTo(h[4], h[5]); g.lineTo(x, y); g.stroke(); g.lineCap = 'butt'; aro(x, y, 70, '#fff', 2); }
    } else if (dedo?.f === f && !forma) { const P = PODERES[S.apoyo], r = P ? P.r : S.apoyo ? TIPOS.torre.alc : 110; disco(dedo.x, dedo.y, r, 'rgba(255,215,106,.16)'); aro(dedo.x, dedo.y, r, '#ffd76a', 2); g.beginPath(); g.moveTo(dedo.x - 3000, dedo.y); g.lineTo(dedo.x + 3000, dedo.y); g.moveTo(dedo.x, dedo.y - 3000); g.lineTo(dedo.x, dedo.y + 3000); g.lineWidth = px / s; g.stroke(); }
  }
}
espera(); dibuja();
