import { ANCHO, ALTO, PASO, TIPOS, PODERES, FRENTES, MAPAS, SUCESOS, ESCUADRAS, COLOR, ROLES, vista, alcanza, tormenta, galones, terreno, crea, paso, orden, foto, rumbos, viva, blindada, enAsalto, ancho, premio, MEDALLAS } from './sim.js';
import { PASOS, creaGuia, avanza, anota } from './guia.js';
import { enlace } from './enlace.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], A = '../assets/', calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NOMBRE = { kant: 'Comandante Kant', nilo: 'Nilo', sora: 'Sora Delgado', ilya: 'Ilya Torres' }, C = $('#lienzo'), g = C.getContext('2d');

/* ---------- arte ---------- */
const carga = n => { const i = new Image(); i.src = A + n; return i; }, PI = Math.PI;
// [archivo, largo en el mapa, giro para que el morro mire a la derecha (null: no gira)]
const ARTE = {
  caza: [['v114_art/mara', 74, PI / 2], ['v169_td/drone', 74, PI / 2]], fragata: [['v114_art/frigate', 112, PI / 2], ['v169_td/porta', 132, PI / 2]], crucero: [['v114_art/command', 215, PI / 2], ['v114_art/carrier', 225, -PI / 2]],
  hospital: [['v114_art/medical', 118, PI / 2]], as: [['v114_art/hero', 96, PI / 2], ['v169_td/ace', 100, PI / 2]], dron: [['mando_art/dron-orion', 78, PI / 2], ['v113_sprites/drone', 66, null]],
  tanque: [['v107_art/tank', 98, PI / 2], ['v113_sprites/armored', 98, PI / 2]], artilleria: [['v113_sprites/morph-1', 104, PI / 2], ['v113_sprites/boss-missiles', 104, PI / 2]], reparador: [['v113_sprites/repair', 98, PI / 2]],
  mecha: [['mando_art/mecha-orion-', 146, PI / 2, 4], ['mando_art/mecha-coro-', 156, PI / 2, 4]], torre: [['v169_td/canon', 104, 0], ['mando_art/torre-coro', 124, 0]], capital: [['mando_art/capital-orion', 390, null], ['mando_art/capital-coro', 420, null]], base: [['mando_art/base-orion', 340, null], ['mando_art/base-coro', 360, null]],
};
const ROTO = { // dibujo dañado propio, si lo hay: [nuestro, del Coro]
  caza: ['mando_art/caza-orion-mal'], fragata: ['mando_art/fragata-orion-mal'], crucero: ['v114_art/command-damaged', 'mando_art/crucero-coro-mal'], hospital: ['v114_art/medical-damaged'], as: ['mando_art/orion-mal'], tanque: ['mando_art/tanque-orion-mal', 'mando_art/tanque-coro-mal'],
  artilleria: [null, 'mando_art/artilleria-coro-mal'], torre: [null, 'mando_art/torre-coro-mal'], capital: ['mando_art/capital-orion-mal', 'mando_art/capital-coro-mal'], base: ['mando_art/base-orion-mal', 'mando_art/base-coro-mal'],
};
for (const par of Object.values(ARTE)) for (const a of par) a.img = a[3] ? Array.from({ length: a[3] }, (_, i) => carga(`${a[0]}${i + 1}.webp`)) : [carga(a[0] + '.webp')];
const CIELO = MAPAS.map(M => carga(M.cielo)), SUELO = MAPAS.map(M => carga(M.suelo)), PUNTO = Object.fromEntries(Object.keys(ROLES).map(k => [k, carga(`mando_art/punto-${k}.webp`)]));
const I = { planeta: carga('total/planet.webp'), convoy: carga('v113_sprites/tanker.webp'), deriva: carga('v114_art/command-damaged.webp'), pad: carga('v169_td/pad.webp'), escudo: carga('v80_assets/shield-bubble.webp'), misil: carga('v80_assets/missile-player.webp'), misilM: carga('v80_assets/missile-enemy.webp') };
const ROCA = ['massive-1', 'medium-1', 'massive-2', 'fractured', 'massive-3', 'medium-2'].map(n => carga(`v114_rock_art/${n}.webp`)), BUM = [1, 2, 3, 4].map(n => carga(`v114_burst_art/explosion-${n}.webp`));
const tinte = (img, w, pinta) => { const c = document.createElement('canvas'); img.addEventListener('load', () => { c.width = w; c.height = w * img.height / img.width | 0; pinta(c.getContext('2d'), c); }); return c; };
const BALA = [carga('v177_fx/ally-plasma.jpg'), carga('v177_fx/threat-orb.jpg')].map(i => tinte(i, 96, (x, c) => x.drawImage(i, 0, 0, c.width, c.height))); // fondo negro: se pintan sumando luz
const sco = carga('v177_fx/scorch-decal.jpg'), QUEMA = tinte(sco, 256, (x, c) => { x.drawImage(sco, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) { const l = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i + 3] = Math.max(0, Math.min(200, (235 - l) * 2)); } x.putImageData(d, 0, 0); });
const tizna = (img, w, col) => tinte(img, w, (x, c) => { x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, c.width, c.height); });
// a.mal: medio rota · a.resto: lo que queda al caer. Lo que tiene dibujo dañado propio lo usa; lo demás se tizna aquí
for (const [k, par] of Object.entries(ARTE)) par.forEach((a, b) => { const i = a.img[0], suyo = ROTO[k]?.[b]; a.mal = suyo ? [carga(suyo + '.webp')] : a.img.map(q => tizna(q, 320, '#c4ae9f')); a.resto = tizna(i, 256, '#453c40'); });

/* ---------- sonido ---------- */
let mudo = false, callado = 0; const MUS = Object.fromEntries(Object.entries({ o: 'fleet', t: 'tank', asalto: 'boss', victoria: 'victory', derrota: 'defeat', menu: 'space' }).map(([k, n]) => { const a = new Audio(); a.preload = 'none'; a.src = `${A}music/${n}.mp3`; a.loop = !k.endsWith('a'); a.volume = .32; return [k, a]; }));
let tema = null; const musica = k => { tema = k; for (const [n, a] of Object.entries(MUS)) if (n === k && !mudo) a.play().catch(() => {}); else a.pause(); };
const ult = {}; const suena = (n, v = .4, cada = 90) => { const t = performance.now(); if (mudo || t < callado || t - (ult[n] || 0) < cada) return; ult[n] = t; const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = v; a.play().catch(() => {}); };

/* ---------- estado ---------- */
let m = null, F = 'o', pausa = false, auto = true, red = { moviles: 0, url: '' }, av = [], fx = [], quemas = { o: [], t: [] }, marcas = [], sacude = 0, fijo = 0, cambio = 0, acum = 0, antes = 0, bajas = 0, alerta = null, lento = 0, destello = 0, letras = [], restos = [], cita = null, guia = null, guiaT = 0;
const cam = { x: 600, y: 1000, z: .85, cerca: 1, gx: 600, gy: 1000 }, B = 400, calor = { o: new Float32Array(40), t: new Float32Array(40) };
const calienta = (s, n) => { calor[s.f][Math.min(4, s.y / B | 0) * 8 + Math.min(7, s.x / B | 0)] += n; };
const colorDe = q => COLOR[Object.keys(COLOR).find(k => ESCUADRAS[k[0]][+k[1]] === q)] || '#fff';
let radioT, urge = 0; const radio = (q, txt, tono = '') => { const r = $('#radio'), t = performance.now(); if (tono !== 'peligro' && t < urge) return; // lo urgente se lee entero
  urge = tono === 'peligro' ? t + 3500 : 0; r.className = tono; if (NOMBRE[q]) r.querySelector('img').src = `${A}v91_assets/${q}.webp`; else r.style.setProperty('--c', colorDe(q)); r.querySelector('b').textContent = NOMBRE[q] || q; r.querySelector('span').textContent = txt; delete r.dataset.off; clearTimeout(radioT); radioT = setTimeout(() => { r.dataset.off = ''; }, 6500); suena(tono === 'peligro' ? 'klaxon' : 'radio', .3, 400); };
const enfoca = (z, s = 5) => { if (F !== z.f) frente(z.f); cam.gx = z.x; cam.gy = z.y; fijo = antes + s * 1000; };
function frente(f) { F = f; cambio = antes; alerta = alerta === f ? null : alerta; for (const b of $$('#centro nav button')) { b.setAttribute('aria-pressed', b.dataset.f === f); b.classList.toggle('alerta', alerta === b.dataset.f); } const c = foco(f); cam.x = cam.gx = c.x; cam.y = cam.gy = c.y; if (m && !m.fin) musica(suenaA()); }
const suenaA = () => enAsalto(m, 0) || enAsalto(m, 1) ? 'asalto' : F;

/* ---------- móvil ---------- */
const hilo = enlace('pc', o => {
  if (!o || typeof o !== 'object' || o.t === 'hola') return;
  if (!m || m.fin) return;
  if (o.t === 'mirar') { if (FRENTES.includes(o.f) && Number.isFinite(o.x) && Number.isFinite(o.y)) enfoca({ f: o.f, x: Math.max(0, Math.min(ANCHO, o.x)), y: Math.max(0, Math.min(ALTO, o.y)) }, 9); return; }
  const mal = orden(m, 0, o);
  if (mal) { if (typeof o.n === 'string') av.push({ n: o.n.slice(0, 20), txt: mal }); return; }
  if (guia && anota(guia, m, o)) { guiaT = 0; suena('achievement', .5, 0); }
  if (o.t === 'poder' || o.t === 'torre') enfoca(o, o.k === 'misil' ? 6 : 4);
  if (o.t === 'atacar' || o.t === 'defender') { marcas.push({ f: o.f, x: o.x, y: o.y, d: o.t === 'defender', t: 1 }); suena('ok', .4); }
}, r => { if (r.relevo) { pausa = true; return radio('nilo', 'Has abierto Alto Mando en otra ventana. El móvil obedece ahora a esa.', 'peligro'); } if (r.corte) red.moviles = 0; else { if (r.moviles > red.moviles && m) radio('nilo', 'Tableta de mando conectada.', 'bien'); red = r; } avisaEnlace(); });

function avisaEnlace() { const e = $('#enlace'); e.className = red.moviles ? 'si' : ''; e.replaceChildren(); const b = document.createElement('b');
  if (red.moviles) e.textContent = 'Móvil conectado. Elige dificultad y coge la tableta.'; else if (red.url) { b.textContent = red.url; e.append('Abre esto en el móvil: ', b); } else e.textContent = 'Sin móvil: la tableta de mando se abrirá aquí, a la derecha.'; }
avisaEnlace();
setInterval(() => { if (!hilo.libre()) return; const van = av; av = []; hilo.manda(m ? { ...foto(m), av: van, gui: guia?.paso ? { id: guia.paso.id, foco: guia.paso.foco, txt: guia.paso.txt } : null } : { menu: true }).then(ok => { if (!ok) av = [...van, ...av].slice(-20); }); }, 200);
function tableta(si) { let t = $('#tableta'); if (si && !t) { t = document.createElement('iframe'); t.id = 'tableta'; t.title = 'Tableta de mando'; t.src = 'movil.html?acoplada'; document.body.append(t); } else if (!si) t?.remove(); $('#bTab').setAttribute('aria-pressed', !!si); }

/* ---------- partida ---------- */
function empieza(dif, conGuia) { guia = conGuia ? creaGuia() : null; guiaT = 0; m = crea({ dif, semilla: Date.now(), mapa: conGuia ? 0 : Math.random() * MAPAS.length | 0 }); av = []; fx = []; marcas = []; letras = []; restos = []; cita = null; lento = destello = 0; quemas = { o: [], t: [] }; bajas = 0; pausa = false; auto = true; alerta = null; calor.o.fill(0); calor.t.fill(0); $('#menu').hidden = $('#final').hidden = true; $('#alto').hidden = $('#pie').hidden = false; botones(); frente('o'); tableta(!red.moviles); radio('kant', `${terreno(m).n}. Dos frentes, comandante: tú diriges y ORION carga cuando se lo pidas. Derriba su nave capital.`); if (!guia) av.push({ q: 'kant', txt: 'Derriba su nave capital. Deja el dedo cerca de un enemigo para marcarlo y todos irán a por él.', tono: '' }); }
const aprendida = v => { try { return v ? localStorage.setItem('mando_guia', '1') : localStorage.getItem('mando_guia'); } catch { return null; } }; // sin almacenamiento, la guía solo se ofrece otra vez
function menuGuia() { for (const b of $$('#dif button')) b.classList.toggle('va', aprendida() ? b.dataset.d === '1' : !!b.dataset.g); }
menuGuia();
function ensena(ya) { // una lección cada vez, la que sirva ahora
  if (guia && ya > guiaT) { guiaT = ya + 400; const era = guia.paso; if (avanza(guia, m)) { guia = null; aprendida(true); const r = { q: 'kant', txt: 'Ya sabes todo lo que yo sé. La batalla es tuya, comandante.', tono: 'bien' }; radio(r.q, r.txt, r.tono); av.push(r); } else if (guia.paso && guia.paso !== era) suena('radio', .3, 0); }
  const e = $('#guia'); e.hidden = !guia?.paso || !!m.fin; if (!e.hidden) { e.querySelector('b').textContent = `Kant · lección ${Math.min(PASOS.length, guia.hechos.size + 1)} de ${PASOS.length}`; e.querySelector('span').textContent = guia.paso.txt; }
}
$('#sinGuia').onclick = () => { guia = null; $('#guia').hidden = true; aprendida(true); };
function resumen(v) {
  const H = m.hitos, [e, n] = Object.entries(H.esc).sort((a, b) => b[1] - a[1])[0], P = premio(m), un = (k, s, p) => k ? `${k} ${k > 1 ? p : s}` : 'ninguno', caja = $('#resumen'), M = v ? MEDALLAS[P.filter(Boolean).length] : '';
  const fila = (a, b) => { const d = document.createElement('div'), t = document.createElement('dt'), q = document.createElement('dd'); t.textContent = a; q.textContent = b; d.append(t, q); return d; };
  caja.querySelector('dl').replaceChildren(fila('Mejor misil', un(H.misil, 'baja', 'bajas').replace('ninguno', 'sin bajas')), fila('Derribos de ORION', un(H.orion, 'enemigo', 'enemigos')), fila('Escuadra más valiosa', n ? `${ESCUADRAS[e[0]][+e[1]]}, ${un(n, 'derribo', 'derribos')}` : 'ninguna'), fila('Combos con PEM', un(H.combo, 'acierto', 'aciertos')), fila('Ataques esquivados', un(H.esquivos, 'vez', 'veces')));
  caja.querySelector('#medalla').className = M; caja.querySelector('b').textContent = M ? `Medalla de ${M}` : 'Sin medalla: hay que ganar';
  caja.querySelector('ul').replaceChildren(...['Ganar la batalla', 'Que ORION no caiga', 'Acabar con más de media base'].map((t, i) => { const l = document.createElement('li'); l.className = P[i] ? 'si' : ''; l.textContent = `${P[i] ? 'Hecho' : 'Falta'}: ${t}`; return l; }));
}
function acaba() { musica(m.fin); const v = m.fin === 'victoria', e = $('#final'); setTimeout(() => { e.hidden = false; e.style.setProperty('--f', `url(${A}v70_assets/art-${v ? 'victory' : 'defeat'}.webp)`); e.querySelector('h1').textContent = v ? 'Corredor abierto' : 'Base perdida'; e.querySelector('p').textContent = `${v ? 'La última orden del Coro ha dejado de sonar.' : 'El Coro sigue cumpliendo su orden. Kant ya prepara otra flota.'} Batalla de ${m.t / 60 | 0} min ${m.t % 60 | 0} s, ${bajas} unidades perdidas.`; resumen(v); $('#otra').focus(); }, 2600); }
function botones() { $('#bCam').setAttribute('aria-pressed', auto); $('#bCam').textContent = auto ? 'Cámara automática' : 'Cámara libre'; $('#bPau').textContent = pausa ? 'Seguir' : 'Pausa'; $('#bSon').textContent = mudo ? 'Sin sonido' : 'Sonido'; }
for (const b of $$('#dif button')) b.onclick = () => empieza(+b.dataset.d, !!b.dataset.g);
$('#otra').onclick = () => { $('#final').hidden = true; m = guia = null; menuGuia(); $('#guia').hidden = true; $('#menu').hidden = false; $('#alto').hidden = $('#pie').hidden = true; tableta(false); musica('menu'); avisaEnlace(); }; $('#sale').onclick = () => { location.href = '../index.html'; };
for (const b of $$('#centro nav button')) b.onclick = () => { auto = false; frente(b.dataset.f); botones(); };
$('#bCam').onclick = () => { auto = !auto; fijo = 0; botones(); }; $('#bTab').onclick = () => tableta(!$('#tableta')); $('#bSon').onclick = () => { mudo = !mudo; musica(tema); botones(); }; $('#bPau').onclick = () => { pausa = !pausa; botones(); };
const teclas = new Set(); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
addEventListener('keydown', e => { if (!m || m.fin || e.ctrlKey || e.metaKey) return; if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#bPau').click(); } else if (e.code === 'KeyQ') { auto = false; frente(F === 'o' ? 't' : 'o'); botones(); } else if (e.code === 'KeyC') $('#bCam').click(); else teclas.add(e.code); });
const libre = () => { if (auto) { auto = false; botones(); } fijo = 0; };
C.onpointerdown = e => { C.setPointerCapture(e.pointerId); }; C.onpointermove = e => { if (!e.buttons || !m) return; libre(); const p = devicePixelRatio / esc(); cam.x = cam.gx -= e.movementX * p; cam.y = cam.gy -= e.movementY * p; };
C.addEventListener('wheel', e => { e.preventDefault(); cam.z = Math.max(.45, Math.min(1.8, cam.z * (e.deltaY < 0 ? 1.12 : .89))); }, { passive: false });
const esc = () => C.width / 1900 * cam.z * cam.cerca / .7;

/* cámara: va a donde más se pelea; si no hay tiros, con el grueso de la tropa */
function foco(f) {
  const h = calor[f]; let i = 0; for (let j = 1; j < 40; j++) if (h[j] > h[i]) i = j;
  if (h[i] > 6) { let x = 0, y = 0, n = 0; for (let j = 0; j < 40; j++) if (Math.abs(j % 8 - i % 8) < 2 && Math.abs((j / 8 | 0) - (i / 8 | 0)) < 2) { x += (j % 8 + .5) * B * h[j]; y += ((j / 8 | 0) + .5) * B * h[j]; n += h[j]; } return { x: x / n, y: y / n, n: h[i] }; }
  const us = m ? m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v) : [], c = (m ? terreno(m) : MAPAS[0])[f].casas[0]; if (!us.length) return { x: c[0], y: c[1], n: 0 };
  return { x: us.reduce((a, u) => a + u.x, 0) / us.length, y: us.reduce((a, u) => a + u.y, 0) / us.length, n: 0 };
}
function camara(dt, ya) {
  for (const f of FRENTES) for (let i = 0; i < 40; i++) calor[f][i] *= Math.exp(-dt * .5);
  if (auto && ya > fijo) { const a = foco(F), otro = F === 'o' ? 't' : 'o', b = foco(otro); if (ya - cambio > 15000 && b.n > a.n * 1.8 + 8) return frente(otro); cam.gx = a.x; cam.gy = a.y; }
  if (cita && ya > cita.t) { if (auto) enfoca(cita, 5); cita = null; }
  const ori = F === 'o' && m?.u.find(u => u.carga && !u.b); if (ori) { cam.gx = ori.x; cam.gy = ori.y; fijo = Math.max(fijo, ya + 900); } // la cámara persigue a ORION
  const v = 1100 * dt / cam.z, dx = (teclas.has('KeyD') || teclas.has('ArrowRight')) - (teclas.has('KeyA') || teclas.has('ArrowLeft')), dy = (teclas.has('KeyS') || teclas.has('ArrowDown')) - (teclas.has('KeyW') || teclas.has('ArrowUp')); if (dx || dy) { libre(); cam.gx += dx * v; cam.gy += dy * v; }
  const s = esc(), w = C.width / s / 2, h = C.height / s / 2, topa = (x, l, max) => l * 2 > max ? max / 2 : Math.max(l - 60, Math.min(max - l + 60, x)); cam.gx = topa(cam.gx, w, ANCHO); cam.gy = topa(cam.gy, h, ALTO);
  const k = 1 - Math.exp(-dt * (ya < fijo ? 5 : 2)); cam.x += (cam.gx - cam.x) * k; cam.y += (cam.gy - cam.y) * k;
}

/* ---------- lo que pasa en la simulación, en imagen y sonido ---------- */
// lo grande se para a mirarlo; lo pequeño solo da un tirón, para que lo grande siga siendo especial
const golpe = (n, s) => { sacude = Math.max(sacude, n > 2 ? s : s * .5); if (!calma) lento = Math.max(lento, n > 2 ? 1 : n ? .28 : .15); };
function sucesos() {
  for (const s of m.sucesos) {
    const aqui = s.f === F;
    if (s.k === 'fin') acaba();
    else if (s.k === 'listo') suena('module', .25, 500);
    else if (s.k === 'tiro') { calienta(s, .25); if (aqui) suena(s.u === 'artilleria' || s.u === 'crucero' ? 'missile' : 'gun', .13, 110); }
    else if (s.k === 'da') { calienta(s, .5); fx.push({ f: s.f, x: s.x + Math.random() * 24 - 12, y: s.y + Math.random() * 24 - 12, r: s.area ? 90 : 26, t: 0, v: 3.4 }); if (s.area && s.f === 't') quema(s, 70); if (aqui) suena(s.area ? 'explode' : 'hit', .16, 130); }
    else if (s.k === 'carga') { if (!s.b || auto) enfoca(s, 2.5); fx.push({ f: 'o', x: s.x, y: s.y, x2: s.x2, y2: s.y2, t: 0, v: .8, estela: true, b: s.b }); if (F === 'o') { suena('boost', .7, 0); suena('charged', .4, 0); } }
    else if (s.k === 'amago') { if (auto) enfoca(s, 3); suena('lock', .6, 0); }
    else if (s.k === 'parte') { if (s.txt) letras.push({ f: s.f, x: s.x, y: s.y - 70, txt: s.txt, c: !s.b ? '#8fe6ff' : s.n ? '#ff8a7a' : '#8dffb0', t: 0 }); if (aqui && s.n) golpe(s.n, 12); }
    else if (s.k === 'asalto') { suena('bossWarn', .7, 0); musica('asalto'); const c = terreno(m).t.casas[1 - s.b]; cita = { f: 't', x: c[0], y: c[1], t: antes + 3600 }; } // primero se ve caer la nave; luego, la base que hay que aguantar
    else if (s.k === 'bum') { if (s.r < 100) { restos.push({ f: s.f, x: s.x, y: s.y, a: s.a, u: s.u, b: s.b, g: Math.random() - .5, t: 0 }); if (restos.length > 45) restos.shift(); } const gran = s.r > 100; calienta(s, gran ? 60 : 5); if (!s.b) bajas++; for (let i = 0; i < (gran ? 14 : 1); i++) fx.push({ f: s.f, x: s.x + (gran ? Math.random() * 300 - 150 : 0), y: s.y + (gran ? Math.random() * 300 - 150 : 0), r: gran ? 170 : s.r * 2.6, t: -i * .12, v: 1.5 }); if (s.f === 't') quema(s, s.r * 2.4); if (aqui) { suena(s.r > 40 ? 'explodeBig' : 'explode', .4); sacude = Math.max(sacude, gran ? 26 : s.r > 40 ? 7 : 0); } if (gran && aqui) golpe(9, 30); if (gran && !m.fin) enfoca(s, 5); }
    else if (s.k === 'misil') { calienta(s, 20); if (s.txt) letras.push({ f: s.f, x: s.x, y: s.y - 60, txt: s.txt, c: s.b ? (s.txt[0] === '¡' ? '#8dffb0' : '#ff8a7a') : '#ffd76a', t: 0 }); if (aqui) { golpe(s.n, 30); destello = calma ? 0 : s.n > 2 ? 1 : .45; } fx.push({ f: s.f, x: s.x, y: s.y, r: s.r * 1.5, t: 0, v: .9 }, { f: s.f, x: s.x, y: s.y, r: s.r * 1.3, t: 0, v: 1.2, aro: '#ffd76a' }); if (s.f === 't') quema(s, s.r * 1.5); if (aqui) { suena('explodeBig', .9, 0); if (s.n > 2) callado = performance.now() + 1100; } }
    else if (s.k === 'evento') { suena(s.que === 'tormenta' ? 'emp' : 'radio', .5, 0); if (s.f && auto && antes > fijo) enfoca(s, 3); }
    else if (s.k === 'botin') { letras.push({ f: s.f, x: s.x, y: s.y - 80, txt: s.txt, c: s.b ? '#ff8a7a' : '#8dffb0', t: 0 }); fx.push({ f: s.f, x: s.x, y: s.y, r: 230, t: 0, v: 1, aro: s.b ? '#ff5a4d' : '#8dffb0' }); if (!s.b) suena('achievement', .5, 0); }
    else if (s.k === 'galon') { suena('achievement', .5, 0); const u = m.u.find(u => !u.b && u.f + u.e === s.esc && u.k !== 'as'); if (u) letras.push({ f: u.f, x: u.x, y: u.y - 60, txt: `¡${ESCUADRAS[u.f][u.e]} sube!`, c: '#ffd76a', t: 0 }); }
    else if (s.k === 'escudo') { if (Math.random() < .3) fx.push({ f: s.f, x: s.x, y: s.y, r: 210, t: 0, v: 3, aro: '#8dffd8' }); }
    else if (s.k === 'punto') { if (s.b === 0) suena('rescue', .4, 0); if (s.b === 1 && !aqui) { alerta = s.f; $(`#centro [data-f=${s.f}]`).classList.add('alerta'); } fx.push({ f: s.f, x: s.x, y: s.y, r: 230, t: 0, v: 1, aro: s.b ? '#ff5a4d' : '#57d9ff' }); }
    else { fx.push({ f: s.f, x: s.x, y: s.y, r: s.r || 120, t: 0, v: 1, aro: { pem: '#c79bff', suministro: '#8dffb0', escaner: '#8dffd8', obra: '#ffd76a' }[s.k], lleno: true }); if (aqui) suena({ pem: 'emp', suministro: 'power', escaner: 'lock', obra: 'land' }[s.k], .5, 0); }
  }
  m.sucesos.length = 0;
  for (const r of m.radio) { radio(r.q, r.txt, r.tono); av.push(r); } m.radio.length = 0;
}
const quema = (s, r) => { const q = quemas[s.f]; q.push([s.x, s.y, r, Math.random() * 6]); if (q.length > 90) q.shift(); };

/* ---------- dibujo ---------- */
const niebla = document.createElement('canvas'); niebla.width = 320; niebla.height = 200; const n2 = niebla.getContext('2d');
function pintaNiebla() {
  n2.globalCompositeOperation = 'source-over'; n2.clearRect(0, 0, 320, 200); n2.fillStyle = F === 'o' ? 'rgba(3,5,16,.6)' : 'rgba(6,6,14,.62)'; n2.fillRect(0, 0, 320, 200); n2.globalCompositeOperation = 'destination-out';
  const luz = (x, y, r) => { x /= 10; y /= 10; r /= 10; const q = n2.createRadialGradient(x, y, r * .6, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); n2.fillStyle = q; n2.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const u of m.u) if (!u.b && u.f === F) luz(u.x, u.y, alcanza(m, u.k)); for (const o of m.ojos) if (!o.b && o.f === F) luz(o.x, o.y, o.r); for (const q of m.p) if (q.b === 0 && q.f === F) luz(q.x, q.y, vista(m, q));
}
const lista = i => i.width > 0 && i.complete !== false;
function sprite(img, x, y, largo, a) { if (!lista(img)) return; const h = img.height >= img.width || a !== null ? largo : largo * img.height / img.width, w = h * img.width / img.height, l = a !== null && img.width > img.height ? largo / w : 1; g.save(); g.translate(x, y); if (a !== null) g.rotate(a); g.drawImage(img, -w * l / 2, -h * l / 2, w * l, h * l); g.restore(); }
const aro = (x, y, r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };

const letra = (txt, x, y, t, c) => { g.font = `700 ${t}px OrionUI`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = t / 5; g.strokeStyle = '#050813d0'; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); };

function dibuja(alfa, ya) {
  const p = devicePixelRatio, W = C.clientWidth * p | 0, H = C.clientHeight * p | 0; if (C.width !== W || C.height !== H) { C.width = W; C.height = H; }
  const s = esc(), sx = calma ? 0 : (Math.random() - .5) * sacude, sy = calma ? 0 : (Math.random() - .5) * sacude, ox = W / 2 - cam.x * s + sx * p, oy = H / 2 - cam.y * s + sy * p;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050813'; g.fillRect(0, 0, W, H);
  if (F === 'o') { // el cielo se mueve menos que las naves
    const N = CIELO[m.mapa]; if (lista(N)) { const k = Math.max(W / N.width, H / N.height) * 1.25; g.drawImage(N, (W - N.width * k) * (cam.x / ANCHO), (H - N.height * k) * (cam.y / ALTO), N.width * k, N.height * k); g.fillStyle = 'rgba(5,8,19,.35)'; g.fillRect(0, 0, W, H); }
    if (terreno(m).planeta && lista(I.planeta)) { const d = 1100 * s; g.globalAlpha = .75; g.drawImage(I.planeta, W * .62 - cam.x * s * .25, H * .5 - cam.y * s * .25, d, d); g.globalAlpha = 1; }
  }
  g.setTransform(s, 0, 0, s, ox, oy);
  if (F === 't' && lista(SUELO[m.mapa])) { for (let x = -800; x < ANCHO + 800; x += 800) for (let y = -800; y < ALTO + 800; y += 800) g.drawImage(SUELO[m.mapa], x, y, 801, 801); g.fillStyle = 'rgba(20,16,40,.42)'; g.fillRect(-900, -900, ANCHO + 1800, ALTO + 1800); if (QUEMA.width === 256) { g.globalAlpha = .75; for (const [x, y, r, a] of quemas.t) sprite(QUEMA, x, y, r * 2, a); g.globalAlpha = 1; } }
  g.strokeStyle = 'rgba(141,200,255,.22)'; g.lineWidth = 4; g.strokeRect(0, 0, ANCHO, ALTO);
  const sombra = (x, y, r) => { g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(x + r * .22, y + r * .3, r, r * .85, 0, 0, 7); g.fill(); };
  for (const q of m.p) if (q.f === F) { const c = q.b === 0 ? '#57d9ff' : q.b === 1 ? '#ff5a4d' : '#b8c2d4'; g.fillStyle = c + '18'; g.beginPath(); g.arc(q.x, q.y, 190, 0, 7); g.fill(); aro(q.x, q.y, 190, c + '77', 3); g.strokeStyle = q.cap > 0 ? '#57d9ff' : '#ff5a4d'; g.lineWidth = 9; g.beginPath(); g.arc(q.x, q.y, 108, -PI / 2, -PI / 2 + Math.abs(q.cap) * PI * 2); g.stroke(); if (F === 't') sombra(q.x, q.y, 88); sprite(PUNTO[q.rol], q.x, q.y, 200, null); }
  const E = m.ev; if (E?.f === F) { // lo que se disputa ahora
    const c = E.cap > 0 ? '#57d9ff' : '#ff5a4d', y = E.y + E.v * PASO * (alfa - 1); g.fillStyle = '#ffd76a14'; g.beginPath(); g.arc(E.x, y, 190, 0, 7); g.fill(); g.setLineDash([22, 16]); g.lineDashOffset = calma ? 0 : -ya / 30; aro(E.x, y, 190, '#ffd76aaa', 4); g.setLineDash([]); g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(E.x, y, 108, -PI / 2, -PI / 2 + Math.abs(E.cap) * PI * 2); g.stroke();
    if (E.k === 'convoy') for (const d of [-62, 62]) { sombra(E.x, y + d, 34); sprite(I.convoy, E.x, y + d, 104, E.v < 0 ? 0 : PI); } else sprite(I.deriva, E.x, y, 215, calma ? .6 : ya / 14000);
  }
  terreno(m)[F].rocas.forEach(([x, y, r], i) => { if (F === 't') sombra(x, y, r); sprite(ROCA[i % ROCA.length], x, y, r * 2.5, i); });
  for (const z of restos) if (z.f === F) { const d = ARTE[z.u][z.b] || ARTE[z.u][0], v = F === 'o' ? z.t * 60 : 0; g.globalAlpha = Math.min(.85, (1 - z.t) * 2); sprite(d.resto, z.x + v * Math.cos(z.a), z.y + v * Math.sin(z.a), d[1], d[2] === null ? null : z.a + d[2] + z.g * (F === 'o' ? 1 + z.t * 4 : .6)); g.globalAlpha = 1; }
  const us = m.u.filter(u => u.f === F && (!u.b || u.ve)).sort((a, b) => TIPOS[a.k].v - TIPOS[b.k].v || a.y - b.y), en = u => [u.px + (u.x - u.px) * alfa, u.py + (u.y - u.py) * alfa];
  for (const u of us) {
    u.px ??= u.x; u.py ??= u.y; const T = TIPOS[u.k], d = ARTE[u.k][u.b] || ARTE[u.k][0], fijoS = d[2] === null, v = u.vida / T.vida, dib = v < .5 ? d.mal : d.img, img = dib[u.anda && dib.length > 1 ? (ya / 110 + u.id | 0) % dib.length : 0], tira = T.r > 100 ? 0 : Math.max(0, 1 - (m.t - u.tiro) / .16) * T.r * .24; let [x, y] = en(u); x -= Math.cos(u.a) * tira; y -= Math.sin(u.a) * tira; // retroceso al disparar
    if (F === 't' && T.v) sombra(x, y, T.r * 1.05); if (u.k === 'torre') sprite(I.pad, x, y, 112, null);
    if (F === 'o' && u.anda && T.v) { const l = T.r * (1.1 + Math.random() * .4), a = u.a + PI, q = g.createLinearGradient(x + Math.cos(a) * T.r, y + Math.sin(a) * T.r, x + Math.cos(a) * (T.r + l), y + Math.sin(a) * (T.r + l)); q.addColorStop(0, u.b ? '#ff8a5acc' : '#7de3ffcc'); q.addColorStop(1, '#0000'); g.strokeStyle = q; g.lineWidth = T.r * .5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.cos(a) * T.r, y + Math.sin(a) * T.r); g.lineTo(x + Math.cos(a) * (T.r + l), y + Math.sin(a) * (T.r + l)); g.stroke(); }
    const giro = fijoS ? (d[3] || !T.v ? null : 0) : u.a + d[2]; sprite(img, x, y, d[1], giro);
    if (m.t - u.golpe < .07 && !calma) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = T.r > 100 ? .25 : .7; sprite(img, x, y, d[1], giro); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (v < .35 && !pausa && fx.length < 260 && Math.random() < .09) fx.push({ f: F, x: x + (Math.random() - .5) * T.r, y: y + (Math.random() - .5) * T.r, r: T.r * .8, t: 0, v: .7, humo: true });
    if (u.id === m.marca[1]?.id) { g.setLineDash([26, 15]); g.lineDashOffset = calma ? 0 : -ya / 16; aro(x, y, T.r * 1.25 + 14, '#ff5a4d', 6); g.setLineDash([]); letra('Van a por él', x, y + T.r * 1.25 + 52, 28, '#ff9a90'); }
    if (u.id === m.marca[0]?.id) { g.setLineDash([26, 15]); g.lineDashOffset = calma ? 0 : ya / 16; aro(x, y, T.r * 1.25 + 14, '#ffd76a', 6); g.setLineDash([]); letra('Objetivo', x, y + T.r * 1.25 + 52, 28, '#ffd76a'); }
    if (blindada(m, u)) { g.globalAlpha = .15 + Math.sin(ya / 400) * .04; sprite(I.escudo, x, y, 430, null); g.globalAlpha = 1; aro(x, y, 206, '#8dffd8aa', 4); }
    if (u.pem > 0) aro(x, y, T.r * (1.1 + Math.random() * .25), '#c79bff', 4);
  }
  for (const u of us) { const T = TIPOS[u.k], v = u.vida / T.vida, [x, y] = en(u); if (!T.v || v < 1) { const w = T.r * 1.7, h = T.v ? 6 : 10, yy = y - T.r - (T.v ? 20 : 30); g.fillStyle = '#000a'; g.fillRect(x - w / 2 - 2, yy - 2, w + 4, h + 4); g.fillStyle = u.b ? '#ff5a4d' : v > .35 ? '#57d9ff' : '#ffd76a'; g.fillRect(x - w / 2, yy, w * v, h); } if (u.ord && !u.b) { g.fillStyle = u.ord === 'defender' ? '#8dffb0' : '#ffd76a'; g.beginPath(); g.moveTo(x - 9, y + T.r + 20); g.lineTo(x + 9, y + T.r + 20); g.lineTo(x, y + T.r + 8); g.fill(); }
    for (let i = 0, n = galones(m, u); i < n; i++) { const a = x + T.r * .85 + 12, b = y - T.r * .5 + i * 9; g.strokeStyle = '#050813'; g.lineWidth = 8; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(a - 9, b + 6); g.lineTo(a, b); g.lineTo(a + 9, b + 6); g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 4; } } }
  g.globalCompositeOperation = 'lighter';
  for (const b of m.balas) if (b.f === F && !TIPOS[b.k].area) sprite(BALA[b.b], b.x, b.y, b.k === 'crucero' ? 120 : 62, Math.atan2(b.oy - b.y, b.ox - b.x));
  g.globalCompositeOperation = 'source-over';
  for (const b of m.balas) if (b.f === F && TIPOS[b.k].area) sprite(b.b ? I.misilM : I.misil, b.x, b.y, 58, Math.atan2(b.oy - b.y, b.ox - b.x) + (b.b ? PI : 0));
  for (const e of fx) if (e.f === F && e.t >= 0) {
    if (e.humo) { g.fillStyle = `rgba(38,36,44,${.5 * (1 - e.t)})`; g.beginPath(); g.arc(e.x, e.y - e.t * 46, e.r * (.35 + e.t * .8), 0, 7); g.fill(); continue; }
    if (e.estela) { const q = g.createLinearGradient(e.x, e.y, e.x2, e.y2); q.addColorStop(0, e.b ? '#ff3a2a00' : '#57d9ff00'); q.addColorStop(1, e.b ? '#ffb09a' : '#dff8ff'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - e.t) * .8; g.strokeStyle = q; g.lineCap = 'round'; g.lineWidth = 62 * (1 - e.t); const k = Math.min(1, e.t * 2.1); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + (e.x2 - e.x) * k, e.y + (e.y2 - e.y) * k); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.aro) { g.globalAlpha = 1 - e.t; if (e.lleno) { g.fillStyle = e.aro + '33'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); } aro(e.x, e.y, e.r * (.35 + .65 * Math.sqrt(e.t)), e.aro, 8 * (1 - e.t) + 2); } else { g.globalAlpha = e.t > .75 ? (1 - e.t) * 4 : 1; sprite(BUM[Math.min(3, e.t * 4 | 0)], e.x, e.y, e.r * (1.3 + e.t * .7), 0); } g.globalAlpha = 1; }
  pintaNiebla(); g.drawImage(niebla, 0, 0, ANCHO, ALTO); if (tormenta(m)) { g.fillStyle = `rgba(150,110,255,${calma ? .1 : .08 + .06 * Math.sin(ya / 260) * Math.sin(ya / 90)})`; g.fillRect(0, 0, ANCHO, ALTO); }
  for (const u of m.u) if (u.b && u.f === F && u.carga && !u.carga.va) { // por aquí va a pasar su As
    const c = u.carga; g.strokeStyle = `rgba(255,70,50,${calma ? .3 : .22 + .14 * Math.sin(ya / 70)})`; g.lineCap = 'butt'; g.lineWidth = ancho('caza') * 2; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(c.x, c.y); g.stroke(); letra('¡Su As carga!', (u.x + c.x) / 2, (u.y + c.y) / 2 - 110, 40, '#ff9a90');
  }
  for (const z of m.misiles) if (z.f === F) { const c = z.b ? '#ff5a4d' : '#ffd76a', k = z.t / 4; g.fillStyle = c + '2b'; g.beginPath(); g.arc(z.x, z.y, z.r, 0, 7); g.fill(); aro(z.x, z.y, z.r, c, 5); aro(z.x, z.y, z.r * k, c, 3); if (k < .3) { const y = z.y - k * 3600, q = g.createLinearGradient(0, y - 900, 0, y); q.addColorStop(0, c + '00'); q.addColorStop(1, '#fff3dc'); g.fillStyle = q; g.beginPath(); g.moveTo(z.x - 6, y - 900); g.lineTo(z.x + 6, y - 900); g.lineTo(z.x + 26, y); g.lineTo(z.x - 26, y); g.fill(); sprite(z.b ? I.misilM : I.misil, z.x, y, 190, z.b ? -PI / 2 : PI / 2); // el dibujo del Coro mira a la izquierda
    } }
  for (const q of m.p) if (q.f === F) letra(ROLES[q.rol].n, q.x, q.y + 132, 30, q.b === 0 ? '#8fe6ff' : q.b === 1 ? '#ff9a90' : '#dfe6f2');
  if (E?.f === F) letra(`${SUCESOS[E.k].n} · ${Math.ceil(E.t)} s`, E.x, E.y < 500 ? E.y + 225 : E.y - 132, 32, '#ffd76a');
  for (const [f, e, x, y, hx, hy, o] of rumbos(m)) if (f === F) { // la orden, a la vista: de la escuadra a su destino
    const c = COLOR[f + e], a = Math.atan2(hy - y, hx - x), d = Math.hypot(hx - x, hy - y); if (d < 90) continue;
    g.globalAlpha = .85; g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'butt'; g.setLineDash([34, 22]); g.lineDashOffset = calma ? 0 : -ya / 14; g.beginPath(); g.moveTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.lineTo(hx - Math.cos(a) * 34, hy - Math.sin(a) * 34); g.stroke(); g.setLineDash([]);
    g.fillStyle = c; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - Math.cos(a - .45) * 52, hy - Math.sin(a - .45) * 52); g.lineTo(hx - Math.cos(a + .45) * 52, hy - Math.sin(a + .45) * 52); g.fill(); g.globalAlpha = 1; if (m.marca[0]?.f !== f) letra(`${ESCUADRAS[f][e]} ${o === 'defender' ? 'defiende' : 'ataca'}`, hx, hy - 34, 32, c);
  }
  for (const z of marcas) if (z.f === F) { const c = z.d ? '#8dffb0' : '#ffd76a'; g.globalAlpha = z.t; aro(z.x, z.y, 40 + 90 * z.t, c, 6); aro(z.x, z.y, 14, c, 6); g.globalAlpha = 1; }
  for (const l of letras) if (l.f === F) { g.globalAlpha = Math.min(1, (1 - l.t) * 3); letra(l.txt, l.x, l.y - l.t * 90, 62 * (l.t < .06 ? 1.6 - l.t * 10 : 1), l.c); g.globalAlpha = 1; }
  if (destello > .01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,240,214,${destello * .8})`; g.fillRect(0, 0, W, H); }
}
function marcador() {
  for (const [id, b] of [['#nos', 0], ['#coro', 1]]) for (const d of $$(id + ' div')) { const u = viva(m, b, d.dataset.k); d.firstElementChild.style.transform = `scaleX(${u ? u.vida / TIPOS[u.k].vida : 0})`; d.classList.toggle('blindada', !!u && blindada(m, u)); }
  const A = enAsalto(m, 0) || enAsalto(m, 1), e = $('#asalto'); e.hidden = !A || !!m.fin; if (A) e.textContent = `${m.asalto.b ? 'Último asalto del Coro' : 'Nuestro último asalto'} · ${Math.ceil(m.asalto.fin - m.t)} s`; else if (tema === 'asalto') musica(F);
  $('#reloj').textContent = pausa ? 'En pausa' : (tormenta(m) ? `Tormenta ${Math.ceil(m.ev.t)} s · ` : '') + `${m.t / 60 | 0}:${String(m.t % 60 | 0).padStart(2, '0')}`;
}
function bucle(ya) {
  requestAnimationFrame(bucle); const real = Math.min(.1, (ya - antes) / 1000 || 0); let dt = real; antes = ya; if (!m) return;
  if (!pausa) {
    // el misil manda: la cámara baja con él, el tiempo se frena al caer y la música se calla un momento
    const z = m.misiles.find(z => z.f === F && z.t < 1.4); for (const q of m.misiles) { if (q.b && !q.visto) { q.visto = true; if (auto) enfoca(q, 5.5); } if (q.t < 1.2 && !q.oido && q.f === F) { q.oido = true; suena('missile', .6, 0); } }
    cam.cerca += ((z || lento > .3 ? calma ? 1 : 1.5 : 1) - cam.cerca) * (1 - Math.exp(-real * (z ? 2.6 : 2))); lento = Math.max(0, lento - real / 1.1); destello *= Math.exp(-real * 4.5);
    dt = real * (lento ? 1 - .85 * Math.min(1, lento * 1.6) : z && z.t < .25 ? .4 : 1) * (guia?.paso?.id === 'esquivar' ? .35 : 1); const vol = performance.now() < callado ? .02 : .32; for (const a of Object.values(MUS)) if (Math.abs(a.volume - vol) > .005) a.volume += (vol - a.volume) * (1 - Math.exp(-real * (vol < .1 ? 20 : 1.5)));
    for (const z of restos) z.t += dt / 20; restos = restos.filter(z => z.t < 1); for (const l of letras) l.t += real / 2.6; letras = letras.filter(l => l.t < 1);
    acum += dt; while (acum >= PASO) { acum -= PASO; for (const u of m.u) { u.px = u.x; u.py = u.y; } paso(m); } sucesos(); for (const e of fx) e.t += dt * e.v; fx = fx.filter(e => e.t < 1); for (const z of marcas) z.t -= dt * .7; marcas = marcas.filter(z => z.t > 0); sacude *= Math.exp(-dt * 6); }
  if (!pausa) ensena(ya); camara(real, ya); dibuja(acum / PASO, ya); marcador();
}
requestAnimationFrame(bucle); addEventListener('pointerdown', () => { if (!m) musica('menu'); }, { once: true });
