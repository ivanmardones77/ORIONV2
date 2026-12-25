import { ANCHO, ALTO, TIPOS, PODERES, FRENTES, ESCUADRAS, MAPAS, SUCESOS, COLOR, ROLES, CARGA, MEDALLAS, enCalle, ancho, linea, pesa, pesaPunto, PESO } from './sim.js';
import { enlace } from './enlace.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = '../assets/';
const acoplada = new URLSearchParams(location.search).has('acoplada'); // dentro de la ventana del PC
const MAL = '#ff5a4d';
const DIBUJO = { misil: 'v113_sprites/pickup-missile', pem: 'v113_sprites/pickup-emp', suministro: 'v113_sprites/pickup-repair', escaner: 'mando_art/icono-escaner', torre: 'v169_td/canon',
  caza: 'v114_art/mara', fragata: 'v114_art/frigate', crucero: 'v114_art/command', hospital: 'v114_art/medical', as: 'v114_art/hero', dron: 'mando_art/dron-orion', tanque: 'v107_art/tank', artilleria: 'v113_sprites/morph-1', reparador: 'v113_sprites/repair', mecha: 'mando_art/mecha-orion-2', acorazado: 'mando_art/acorazado-orion', portanaves: 'mando_art/portanaves-orion' };
const MALO = { caza: 'v169_td/drone', fragata: 'v169_td/porta', crucero: 'v114_art/carrier', hospital: 'v114_art/medical', as: 'v169_td/ace', dron: 'v113_sprites/drone', tanque: 'v113_sprites/armored', artilleria: 'v113_sprites/boss-missiles', reparador: 'v113_sprites/repair', mecha: 'mando_art/mecha-coro-2', torre: 'mando_art/torre-coro', capital: 'mando_art/capital-coro', base: 'mando_art/base-coro', acorazado: 'mando_art/acorazado-coro', portanaves: 'mando_art/portanaves-coro', kami: 'v169_td/kami' };
const foto = n => { const i = new Image(); i.src = A + n; return i; }; for (const k in MALO) MALO[k] = foto(MALO[k] + '.webp');
const PUNTO = Object.fromEntries(Object.keys(ROLES).map(k => [k, foto(`mando_art/punto-${k}.webp`)])), CASA = { capital: [foto('mando_art/capital-orion.webp'), MALO.capital], base: [foto('mando_art/base-orion.webp'), MALO.base] };
let F = null, sel = null, modo = 'atacar', apoyo = null, pestana = 'apoyo', dedo = null, toma = acoplada, pc = acoplada, marcas = [], esquivo = [], lupa = null, paso = '', urge = 0, urgeP = 0, largo = 0, tira = null; const linde = {}, pos = new Map(), mios = new Set();

const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const suena = n => { if (acoplada) return; const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = .5; a.play().catch(() => {}); };
let radioT = 0; const radio = (txt, tono = '', q = '') => { const r = $('#radio'); r.className = tono; r.lastElementChild.textContent = txt; r.firstElementChild.hidden = !q; if (q) r.firstElementChild.src = `${A}v91_assets/${q}.webp`; radioT = Date.now(); };

const red = enlace('movil', recibe, r => { if (r.corte) pc = false; else if ('pc' in r) pc = r.pc; if (!pc) F = null; espera(); }, acoplada);
function recibe(m) {
  if (m.menu) { F = null; escena(); return espera(); }
  pc = true; for (const a of m.av || []) if (a.n) { if (mios.delete(a.n)) { radio(a.txt, 'no'); vibra(60); suena('beep'); } } else if (a.tono === 'orden') { if (Date.now() > urge) radio(`${a.q}: ${a.txt}`); } else { if (a.tono === 'peligro' || Date.now() > urgeP) radio(a.txt, a.tono, a.q); urge = Date.now() + 2500; if (a.tono === 'peligro') urgeP = Date.now() + 3500; if (a.golpe) { vibra(Array.from({ length: Math.min(6, a.golpe) * 2 - 1 }, (_, i) => i % 2 ? 50 : 90)); suena(a.tono === 'peligro' ? 'hit' : 'achievement'); } else if (a.tono === 'peligro') { vibra([120, 60, 120]); suena('klaxon'); } }
  F = m; if (!m.fin) for (const f of FRENTES) { // la misma línea del frente que pinta el PC, sacada solo de lo que esta tableta ve
    linde[f] = linea([...MAPAS[m.map][f].casas.map(([x, y], b) => pesa('base', x, y, b)), ...m.p.filter(p => p[0] === f && p[3] >= 0).map(p => pesaPunto(p[1], p[2], p[3])), ...m.u.filter(u => u[3] === f && !(u[1] in PESO && u[1] !== 'torre')).map(u => pesa(u[1], u[4], u[5], u[2]))]);
    const n = Math.round(linde[f].parte * 100); pon($(`.mapa[data-f=${f}]`), 'span', `${f === 'o' ? 'Órbita' : 'Tierra'} · ${n}% nuestro`);
  }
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
  $('#estado').textContent = fin ? (fin === 'victoria' ? `Victoria. La última orden del Coro ha callado. Medalla de ${MEDALLAS[F.pri.filter(Boolean).length]}.` : 'Hemos perdido la base. El Coro sigue en pie.') : !pc ? 'No veo el PC. Abre Alto Mando en el ordenador.' : !F ? 'Conectado. Empieza la batalla en el PC.' : 'Los dos ejércitos ya están luchando. Desde aquí mandas tú.';
}
$('#espera button').onclick = () => { toma = true; suena('ok'); vibra(30); document.documentElement.requestFullscreen?.().catch(() => {}); espera(); };
const manda = o => { o.n = Math.random().toString(36).slice(2); mios.add(o.n); vibra(20); suena('blip'); red.manda(o).then(ok => { if (!ok && mios.delete(o.n)) radio('La orden no ha llegado al PC', 'no'); }); };

/* ---------- esquivar: un toque, solo mientras haya un misil del Coro encima de los nuestros o su As vaya a cargar contra ellos ---------- */
const amenazas = () => [...F.mis.filter(z => z[5]).map(z => z.slice(0, 3).join()), ...(F.car ? ['as' + F.car.slice(2, 4)] : [])]; // cada una con su sitio; esquivo: a las que ya he respondido
function peligro() {
  const z = F.mis.filter(z => z[5] && !esquivo.includes(z.slice(0, 3).join())), c = F.car && !esquivo.includes('as' + F.car.slice(2, 4)) ? F.car : null, mias = F.u.filter(u => !u[2] && TIPOS[u[1]].v), b = $('#esquiva');
  const bajo = mias.filter(u => z.some(q => q[0] === u[3] && Math.hypot(u[4] - q[1], u[5] - q[2]) < q[3] + TIPOS[u[1]].r * .5 + 40)).length, en = c ? mias.filter(u => u[3] === 'o' && Math.abs(enCalle(...c.slice(0, 4), u[4], u[5]) ?? 999) < ancho(u[1]) + 45).length : 0, n = bajo || en;
  b.hidden = !n; if (!b.hidden) { pon(b, 'b', bajo ? `¡Esquivar! ${Math.ceil(Math.min(...z.map(q => q[4])))} s` : '¡Esquivar!'); pon(b, 'small', `${n > 1 ? `${n} unidades` : 'Una unidad'} ${bajo ? 'bajo el misil' : c[5] ? 'en la línea de su rayo' : 'en el camino de su As'}`); }
}
$('#esquiva').onclick = () => { esquivo = amenazas(); $('#esquiva').hidden = true; manda({ t: 'esquivar' }); };

/* ---------- panel ---------- */
const gente = s => F ? F.u.filter(u => !u[2] && u[3] === s[0] && u[7] === +s[1] && TIPOS[u[1]].v) : [];
const boton = (padre, id, html) => { let b = padre.querySelector(`[data-id="${id}"]`); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; padre.append(b); b.innerHTML = html; } return b; };
const pon = (b, s, v) => { const e = s ? b.querySelector(s) : b; if (e.textContent !== v) e.textContent = v; };
function pinta() {
  if (!F) return;
  peligro();
  pon(document, '#cr', F.cr + ' cr'); pon(document, '#ing', `+${F.ing}/s`); pon(document, '#ener b', 'Energía ' + F.en); $('#ener i').style.transform = `scaleX(${F.en / 100})`; pon(document, '#reloj', F.asa ? `Asalto ${F.asa[1]} s` : `${F.t / 60 | 0}:${String(F.t % 60).padStart(2, '0')}`); $('#reloj').classList.toggle('asalto', !!F.asa);
  for (const f of FRENTES) for (const e of [0, 1]) {
    const s = f + e, b = boton($('#escuadras'), s, `<u style="--m:url(${A}mando_art/emblema-${ESCUADRAS[f][e].toLowerCase()}.webp)"></u><span>${ESCUADRAS[f][e]}</span> <i></i><small></small><small class="o"></small>`), g = gente(s); b.className = 'esc'; b.style.setProperty('--c', COLOR[s]);
    const o = g.filter(u => u[9] === 'defender').length > g.length / 2 ? 'defiende' : g.filter(u => u[9]).length > g.length / 2 ? 'ataca' : 'libre';
    pon(b, 'small', g.length ? `${g.length} · ${Math.round(g.reduce((a, u) => a + u[6], 0) / g.length)}%` : 'vacía'); pon(b, '.o', g.length ? o : ''); pon(b, 'i', '▲'.repeat(g.length ? F.gal[s] : 0)); b.setAttribute('aria-label', `${ESCUADRAS[f][e]}, ${g.length} unidades, ${F.gal[s]} galones`); b.setAttribute('aria-pressed', sel === s); b.onclick = () => { sel = sel === s ? null : s; apoyo = null; pinta(); };
  }
  for (const b of $$('#ordenes button')) { const o = b.dataset.o, fija = o === 'atacar' || o === 'defender'; if (fija) b.setAttribute('aria-pressed', !apoyo && !!sel && modo === o); b.disabled = !sel; }
  for (const b of $$('.pestanas button')) b.setAttribute('aria-selected', b.dataset.p === pestana);
  const c = $('#cosas'); if (c.dataset.p !== pestana) { c.replaceChildren(); c.dataset.p = pestana; }
  if (pestana === 'apoyo') {
    const [q, r] = F.ofe, o = boton(c, 'ofensiva', '<span>¡Ofensiva!</span><small></small>'); o.disabled = q > 0; o.classList.toggle('va', r > 0); pon(o, 'small', r ? `todos atacan ${r} s` : q ? `lista en ${q} s` : 'todo el ejército ataca a la vez'); o.onclick = () => { apoyo = null; vibra([60, 40, 60, 40, 200]); suena('bossWarn'); manda({ t: 'ofensiva' }); };
    const [viva, e, v] = F.ori, b = boton(c, 'carga', `<img alt="" src="${A}${DIBUJO.as}.webp"><span>Carga de ORION</span><small></small>`); b.disabled = !viva || e > 0; if (b.disabled && apoyo === 'carga') apoyo = null; b.setAttribute('aria-pressed', apoyo === 'carga');
    pon(b, 'small', viva ? e ? `recarga ${e} s` : 'lista' : v ? `vuelve en ${v} s` : 'sin Céfiro no vuelve'); b.onclick = () => { apoyo = apoyo === 'carga' ? null : 'carga'; if (apoyo) radio('ORION: arrastra en la órbita para apuntar y suelta. Atraviesa todo lo que pille.'); pinta(); };
  }
  if (pestana === 'apoyo') for (const k of ['misil', 'pem', 'escaner', 'suministro', 'torre']) {
    const P = PODERES[k] || TIPOS.torre, b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${P.n}</span><small></small><em></em>`), e = F.esp[k] || 0; b.title = P.p;
    const falta = P.silo && !F.p.some(p => p[5] === 'silo' && p[3] === 0); pon(b, 'small', falta ? 'pide el silo' : k === 'torre' ? P.c + ' cr' : P.c + ' en.'); pon(b, 'em', e ? e + ' s' : ''); b.disabled = e > 0 || (k === 'torre' ? F.cr : F.en) < P.c || falta; b.setAttribute('aria-pressed', apoyo === k);
    if (b.disabled && apoyo === k) apoyo = null;
    b.onclick = () => { apoyo = apoyo === k ? null : k; if (apoyo) radio(`${P.n}: ${P.p}. Mantén el dedo en el mapa para apuntar y suelta.`); pinta(); };
  } else {
    for (const [k, T] of Object.entries(TIPOS)) if (T.f && T.v && k !== 'as' && !T.solo) {
      const b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${T.n}</span><small></small><em></em><u></u>`), q = F.cola[T.f], n = q.filter(i => i[0] === k).length; b.title = T.p; pon(b, 'small', `${F.pr[k]}\u00a0cr${T.grupo ? ` ${T.grupo}\u00a0ud.` : ''}`); b.classList.toggle('rebaja', F.pr[k] < T.c); pon(b, 'em', n ? '×' + n : ''); b.querySelector('u').style.transform = `scaleX(${q[0]?.[0] === k ? q[0][1] / 100 : 0})`; b.disabled = F.cr < F.pr[k];
      b.onclick = () => { manda({ t: 'producir', k, e: sel?.[0] === T.f ? +sel[1] : -1 }); radio(`${T.n}: ${T.p}.`); };
    }
    const b = boton(c, 'auto', '<span>Fábrica automática</span><small></small>'); b.style.cssText = 'grid-column:1/-1;min-height:40px'; b.setAttribute('aria-pressed', F.auto); pon(b, 'small', F.auto ? 'La IA gasta los créditos por ti. Apágala para ahorrar' : 'Apagada: solo se fabrica lo que pidas'); b.onclick = () => manda({ t: 'auto', si: !F.auto });
  }
  const G = F.gui; // la lección de Kant: ilumina lo que hay que tocar y vuelve a salir cuando la radio calla
  const luz = G ? $$(G.foco) : [], luces = G && !luz.length ? $$('[data-p=apoyo]') : luz; for (const e of $$('.foco')) if (!luces.includes(e)) e.classList.remove('foco'); for (const e of luces) e.classList.add('foco');
  if (G && Date.now() > urgeP && (G.id !== paso || Date.now() - radioT > 4000)) radio(G.txt, 'guia', 'kant'); if ((G?.id || '') !== paso) { paso = G?.id || ''; if (G) vibra(40); }
  for (const d of $$('.mapa')) d.classList.toggle('apunta', apoyo === 'carga' ? d.dataset.f === 'o' : !!apoyo || sel?.[0] === d.dataset.f);
}
for (const b of $$('#ordenes button')) b.onclick = () => { const o = b.dataset.o; if (o === 'atacar' || o === 'defender') { modo = o; apoyo = null; } else manda({ t: o, ids: gente(sel).map(u => u[0]) }); pinta(); };
for (const b of $$('.pestanas button')) b.onclick = () => { pestana = b.dataset.p; apoyo = null; pinta(); };

/* ---------- mapas ---------- */
const fondo = MAPAS.map(M => ({ o: foto(M.cielo), t: foto(M.suelo) })), tierra = () => MAPAS[F?.map || 0], ataca = (s, z) => { manda({ t: modo, ids: gente(s).map(u => u[0]), ...z }); marcas.push({ ...z, c: COLOR[s], t: 1 }); };
/* arrastrar una escuadra desde su botón hasta el mapa y soltar: la orden de un solo gesto */
{
  const E = $('#escuadras'), R = $('#tira'), fin = () => { const t = tira; tira = dedo = null; R.hidden = true; return t; };
  E.onpointerdown = e => { const b = e.target.closest('.esc'); if (b && F) tira = { s: b.dataset.id, x: e.clientX, y: e.clientY, va: false }; };
  E.onpointermove = e => {
    if (!tira) return; if (!tira.va) { if (Math.hypot(e.clientX - tira.x, e.clientY - tira.y) < 12) return; if (!gente(tira.s).length) { radio('Esa escuadra no tiene unidades', 'no'); return fin(); } tira.va = true; apoyo = null; E.setPointerCapture(e.pointerId); vibra(20); } // capturar aquí evita que al soltar cuente también como toque
    const d = $$('.mapa').find(d => { const r = d.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }), c = d?.querySelector('canvas').getBoundingClientRect(); tira.f = d?.dataset.f;
    dedo = tira.f === tira.s[0] ? { f: tira.f, x: Math.round((e.clientX - c.left) / c.width * ANCHO), y: Math.round((e.clientY - c.top) / c.height * ALTO) } : null;
    R.hidden = false; R.textContent = `${ESCUADRAS[tira.s[0]][+tira.s[1]]} ${dedo ? modo === 'defender' ? 'defiende' : 'ataca' : tira.f ? 'no llega ahí' : ''}`; R.style.setProperty('--c', COLOR[tira.s]); R.style.left = Math.max(60, Math.min(innerWidth - 60, e.clientX)) + 'px'; R.style.top = Math.max(4, e.clientY - 64) + 'px';
  };
  E.onpointerup = () => { const z = dedo, t = fin(); if (!t?.va || !F) return; if (z) ataca(t.s, z); else if (t.f) radio(`${ESCUADRAS[t.s[0]][+t.s[1]]} lucha ${t.s[0] === 'o' ? 'en órbita' : 'en tierra'}. Suéltala en el otro mapa.`, 'no'); pinta(); };
  E.onpointercancel = fin;
}
for (const d of $$('.mapa')) {
  const c = d.querySelector('canvas'), f = d.dataset.f, donde = e => { const r = c.getBoundingClientRect(); return { f, x: Math.round((e.clientX - r.left) / r.width * ANCHO), y: Math.round((e.clientY - r.top) / r.height * ALTO) }; };
  c.onpointerdown = e => { if (!F) return; c.setPointerCapture(e.pointerId); dedo = donde(e); clearTimeout(largo); if (!apoyo) { const x = e.clientX, y = e.clientY; c.ini = [x, y]; largo = setTimeout(() => abre(f, x, y), 350); } };
  c.onpointermove = e => { if (lupa) { const k = ANCHO / c.getBoundingClientRect().width / 2, p = donde(e); lupa.x = lupa.x0 + (e.clientX - lupa.cx) * k; lupa.y = lupa.y0 + (e.clientY - lupa.cy) * k; lupa.fuera = p.x < 0 || p.y < 0 || p.x > ANCHO || p.y > ALTO; return; } if (!dedo) return; dedo = donde(e); if (c.ini && Math.hypot(e.clientX - c.ini[0], e.clientY - c.ini[1]) > 12) clearTimeout(largo); }; c.onpointercancel = () => { dedo = lupa = null; clearTimeout(largo); };
  c.onpointerup = () => {
    if (lupa) { const v = presa(), fuera = lupa.fuera; lupa = null; if (v && !fuera) { vibra([30, 40, 60]); manda({ t: 'marcar', id: v[0] }); } return; }
    const z = dedo; dedo = null; clearTimeout(largo); if (!z || !F || z.x < 0 || z.y < 0 || z.x > ANCHO || z.y > ALTO) return; // soltar fuera del mapa cancela
    if (apoyo === 'carga' && f !== 'o') return radio('ORION vuela en órbita. Apunta en el otro mapa.', 'no');
    if (apoyo) { manda(apoyo === 'carga' ? { t: 'carga', ...z } : apoyo === 'torre' ? { t: 'torre', ...z } : { t: 'poder', k: apoyo, ...z }); marcas.push({ ...z, c: '#ffd76a', t: 1 }); apoyo = null; }
    else if (sel) { if (sel[0] !== f) return radio(`${ESCUADRAS[sel[0]][+sel[1]]} lucha ${sel[0] === 'o' ? 'en órbita' : 'en tierra'}. Toca el otro mapa.`, 'no'); if (!gente(sel).length) return radio('Esa escuadra no tiene unidades', 'no'); ataca(sel, z); }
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
function dibuja() {
  requestAnimationFrame(dibuja); pintaLupa(); if (!F || document.hidden) return;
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
      if (!b && T.v && sel === f + e) aro(p.x, p.y, r + 1.8 * px / s, '#fff', 1.4); if (esc) aro(p.x, p.y, r * 1.7, '#8dffd8', 1.5); if (id === F.mar) { aro(p.x, p.y, r + 5 * px / s, '#ffd76a', 2.5); aro(p.x, p.y, r + 9 * px / s, '#ffd76a', 1); } if (id === F.pre) { aro(p.x, p.y, r + 5 * px / s, MAL, 2.5); aro(p.x, p.y, r + 9 * px / s, MAL, 1); } if (k === 'as' && !b) aro(p.x, p.y, r + 3.5 * px / s, '#fff', 1);
      if (!T.v && k !== 'torre') { g.fillStyle = '#000a'; g.fillRect(p.x - 170, p.y + 190, 340, 34); g.fillStyle = b ? MAL : '#57d9ff'; g.fillRect(p.x - 170, p.y + 190, 3.4 * v, 34); }
    }
    for (const [mf, x, y, r, t, b] of F.mis) if (mf === f) { disco(x, y, r, b ? 'rgba(255,60,40,.35)' : 'rgba(255,215,106,.3)'); aro(x, y, r * Math.max(.08, t / 4), b ? '#ff8a7a' : '#ffd76a', 2); }
    if (F.car && f === 'o') { const [x, y, x2, y2] = F.car; g.strokeStyle = 'rgba(255,70,50,.45)'; g.lineWidth = ancho('caza') * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
    for (const z of marcas) if (z.f === f) aro(z.x, z.y, 60 + 160 * (1 - z.t), z.c, 2);
    if (tira?.va && dedo?.f === f) { const us = gente(tira.s), n = us.length; if (n) { g.strokeStyle = COLOR[tira.s]; g.lineWidth = 3 * px / s; g.beginPath(); g.moveTo(us.reduce((a, u) => a + u[4], 0) / n, us.reduce((a, u) => a + u[5], 0) / n); g.lineTo(dedo.x, dedo.y); g.stroke(); } }
    if (dedo?.f === f && apoyo === 'carga') { // hasta dónde llegará
      const h = F.u.find(u => u[1] === 'as' && !u[2]); if (h && f === 'o') { const a = Math.atan2(dedo.y - h[5], dedo.x - h[4]), l = Math.max(300, Math.min(CARGA.largo, Math.hypot(dedo.x - h[4], dedo.y - h[5]))), x = h[4] + Math.cos(a) * l, y = h[5] + Math.sin(a) * l; g.strokeStyle = '#8fe6ff88'; g.lineWidth = 130; g.lineCap = 'round'; g.beginPath(); g.moveTo(h[4], h[5]); g.lineTo(x, y); g.stroke(); g.lineCap = 'butt'; aro(x, y, 70, '#fff', 2); }
    } else if (dedo?.f === f) { const P = PODERES[apoyo], r = P ? P.r : apoyo ? TIPOS.torre.alc : 110; disco(dedo.x, dedo.y, r, 'rgba(255,215,106,.16)'); aro(dedo.x, dedo.y, r, '#ffd76a', 2); g.beginPath(); g.moveTo(dedo.x - 3000, dedo.y); g.lineTo(dedo.x + 3000, dedo.y); g.moveTo(dedo.x, dedo.y - 3000); g.lineTo(dedo.x, dedo.y + 3000); g.lineWidth = px / s; g.stroke(); }
  }
}
espera(); dibuja(); if (acoplada) red.manda({ t: 'hola' });
