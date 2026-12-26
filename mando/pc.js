import { CERCO, CADENA, alCierre, queda as faltan, trazo, camino, avance, dentro as rodea, ANCHO, ALTO, PASO, TIPOS, PODERES, FRENTES, MAPAS, SUCESOS, ESCUADRAS, COLOR, ROLES, vista, alcanza, tormenta, galones, terreno, crea, paso, orden, foto, rumbos, viva, blindada, enAsalto, ancho, premio, MEDALLAS, choque, disputado, territorio, duelo, tramo, tropa, CARGA } from './sim.js';
import { PASOS, creaGuia, avanza, anota } from './guia.js';
import { enlace } from './enlace.js';
import { A, $, $$, S, prepara as preparaPanel, pintaComun, pintaApoyo, pintaFabrica, ilumina } from './panel.js';
import { pintaQR } from './qr.js';
import { enEscena, foto as fotoDuelo, prepara, listos, escena, pulsa, tic, pideCine, cine } from './duelo.js';
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NOMBRE = { kant: 'Comandante Kant', nilo: 'Nilo', sora: 'Sora Delgado', ilya: 'Ilya Torres' }, C = $('#lienzo'), g = C.getContext('2d');

/* ---------- arte ---------- */
const carga = n => { const i = new Image(); i.src = A + n; return i; }, PI = Math.PI;
// [archivo, largo en el mapa, giro para que el morro mire a la derecha (null: no gira)]
const ARTE = {
  caza: [['v114_art/mara', 47, PI / 2], ['v169_td/drone', 48, PI / 2]], fragata: [['v114_art/frigate', 78, PI / 2], ['v169_td/porta', 90, PI / 2]], crucero: [['v114_art/command', 182, PI / 2], ['v114_art/carrier', 192, -PI / 2]],
  acorazado: [['mando_art/acorazado-orion', 360, 0], ['mando_art/acorazado-coro', 380, 0]], portanaves: [['mando_art/portanaves-orion', 330, 0], ['mando_art/portanaves-coro', 340, 0]], kami: [['v169_td/kami', 46, PI / 2]],
  hospital: [['v114_art/medical', 118, PI / 2]], as: [['v114_art/hero', 96, PI / 2], ['v169_td/ace', 100, PI / 2]], dron: [['mando_art/dron-orion', 62, PI / 2], ['v113_sprites/drone', 54, null]],
  tanque: [['v107_art/tank', 78, PI / 2], ['v113_sprites/armored', 78, PI / 2]], artilleria: [['v113_sprites/morph-1', 86, PI / 2], ['v113_sprites/boss-missiles', 86, PI / 2]], reparador: [['v113_sprites/repair', 98, PI / 2]],
  mecha: [['mando_art/mecha-orion-', 146, PI / 2, 4], ['mando_art/mecha-coro-', 156, PI / 2, 4]], torre: [['v169_td/canon', 104, 0], ['mando_art/torre-coro', 124, 0]], capital: [['mando_art/capital-orion', 500, null], ['mando_art/capital-coro', 560, null]], base: [['mando_art/base-orion', 340, null], ['mando_art/base-coro', 360, null]],
};
const ROTO = { // dibujo dañado propio, si lo hay: [nuestro, del Coro]
  caza: ['mando_art/caza-orion-mal'], fragata: ['mando_art/fragata-orion-mal'], crucero: ['v114_art/command-damaged', 'mando_art/crucero-coro-mal'], hospital: ['v114_art/medical-damaged'], as: ['mando_art/orion-mal'], tanque: ['mando_art/tanque-orion-mal', 'mando_art/tanque-coro-mal'],
  artilleria: [null, 'mando_art/artilleria-coro-mal'], torre: [null, 'mando_art/torre-coro-mal'], capital: ['mando_art/capital-orion-mal', 'mando_art/capital-coro-mal'], base: ['mando_art/base-orion-mal', 'mando_art/base-coro-mal'],
};
for (const par of Object.values(ARTE)) for (const a of par) a.img = a[3] ? Array.from({ length: a[3] }, (_, i) => carga(`${a[0]}${i + 1}.webp`)) : [carga(a[0] + '.webp')];
const ONDA = carga('v158/vfx-shockwave.jpg'); // fondo negro: se pinta sumando luz
const CIELO = MAPAS.map(M => carga(M.cielo)), SUELO = MAPAS.map(M => carga(M.suelo)), PUNTO = Object.fromEntries(Object.keys(ROLES).map(k => [k, carga(`mando_art/punto-${k}.webp`)]));
const I = { planeta: carga('total/planet.webp'), convoy: carga('v113_sprites/tanker.webp'), deriva: carga('v114_art/command-damaged.webp'), pad: carga('v169_td/pad.webp'), escudo: carga('v80_assets/shield-bubble.webp'), misil: carga('v80_assets/missile-player.webp'), misilM: carga('v80_assets/missile-enemy.webp') }, ORBITAL = ['orion', 'coro'].map(n => carga(`mando_art/misil-${n}.webp`)), FUEGO = [1, 2, 3, 4, 5, 6, 7, 8].map(n => carga(`mando_art/explosion-${n}.webp`));
const ROCA = ['massive-1', 'medium-1', 'massive-2', 'fractured', 'massive-3', 'medium-2'].map(n => carga(`v114_rock_art/${n}.webp`)), BUM = [1, 2, 3, 4].map(n => carga(`v114_burst_art/explosion-${n}.webp`));
const tinte = (img, w, pinta) => { const c = document.createElement('canvas'); img.addEventListener('load', () => { c.width = w; c.height = w * img.height / img.width | 0; pinta(c.getContext('2d'), c); }); return c; };
const BALA = [carga('v177_fx/ally-plasma.jpg'), carga('v177_fx/threat-orb.jpg')].map(i => tinte(i, 96, (x, c) => x.drawImage(i, 0, 0, c.width, c.height))); // fondo negro: se pintan sumando luz
const sco = carga('v177_fx/scorch-decal.jpg'), QUEMA = tinte(sco, 256, (x, c) => { x.drawImage(sco, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) { const l = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i + 3] = Math.max(0, Math.min(200, (235 - l) * 2)); } x.putImageData(d, 0, 0); });
const tizna = (img, w, col) => tinte(img, w, (x, c) => { x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, c.width, c.height); });
const forma = (img, w, col) => tinte(img, w, (x, c) => { x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); });
const HUMO = document.createElement('canvas'); { HUMO.width = HUMO.height = 128; const x = HUMO.getContext('2d'), q = x.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(20,16,20,.95)'); q.addColorStop(.55, 'rgba(26,22,28,.6)'); q.addColorStop(1, 'rgba(34,30,38,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }
// a.mal: medio rota · a.resto: lo que queda al caer. Lo que tiene dibujo dañado propio lo usa; lo demás se tizna aquí
for (const [k, par] of Object.entries(ARTE)) par.forEach((a, b) => { const i = a.img[0], suyo = ROTO[k]?.[b]; a.mal = suyo ? [carga(suyo + '.webp')] : a.img.map(q => tizna(q, 320, '#c4ae9f')); a.resto = tizna(i, 256, '#453c40'); if (TIPOS[k].f === 'o') { a.lejos = forma(i, 200, b ? 'rgba(58,16,34,.8)' : 'rgba(22,44,84,.8)'); a.sombra = forma(i, 200, '#000'); } });

/* ---------- sonido ---------- */
let mudo = false, callado = 0; const MUS = Object.fromEntries(Object.entries({ o: 'fleet', t: 'tank', asalto: 'boss', victoria: 'victory', derrota: 'defeat', menu: 'space' }).map(([k, n]) => { const a = new Audio(); a.preload = 'none'; a.src = `${A}music/${n}.mp3`; a.loop = !k.endsWith('a'); a.volume = .32; return [k, a]; }));
let tema = null; const musica = k => { tema = k; for (const [n, a] of Object.entries(MUS)) if (n === k && !mudo) a.play().catch(() => {}); else a.pause(); };
const ult = {}; const suena = (n, v = .4, cada = 90, grave = 1) => { const t = performance.now(); if (mudo || t < callado || t - (ult[n] || 0) < cada) return; ult[n] = t; const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = v; a.preservesPitch = false; a.playbackRate = grave; a.play().catch(() => {}); };

/* ---------- estado ---------- */
let m = null, F = 'o', pausa = false, auto = true, red = { moviles: 0, url: '' }, av = [], fx = [], quemas = { o: [], t: [] }, marcas = [], sacude = 0, fijo = 0, cambio = 0, acum = 0, antes = 0, bajas = 0, alerta = null, lento = 0, destello = 0, letras = [], restos = [], cita = null, guia = null, guiaT = 0;
const cam = { x: 600, y: 1000, z: 1, e: .85, cerca: 1, gx: 600, gy: 1000 }, pelea = { o: null, t: null }, linde = { o: null, t: null }; let mira2 = 0, linea2 = 0, ruinas = { o: [], t: [] }, lejano = [], flota = [], cruce = [], paso2 = [], fuego = 0, grito = 0, ronda = 0, cuenta = {}, cuentaT = 0;
const colorDe = q => COLOR[Object.keys(COLOR).find(k => ESCUADRAS[k[0]][+k[1]] === q)] || '#fff';
let radioT, urge = 0; const radio = (q, txt, tono = '') => { const r = $('#radio'), t = performance.now(); if (tono !== 'peligro' && t < urge) return; // lo urgente se lee entero
  urge = tono === 'peligro' ? t + 3500 : 0; r.className = tono; if (NOMBRE[q]) r.querySelector('img').src = `${A}v91_assets/${q}.webp`; else r.style.setProperty('--c', colorDe(q)); r.querySelector('b').textContent = NOMBRE[q] || q; r.querySelector('span').textContent = txt; delete r.dataset.off; clearTimeout(radioT); radioT = setTimeout(() => { r.dataset.off = ''; }, 5000); suena(tono === 'peligro' ? 'klaxon' : 'radio', .3, 400); };
const enfoca = (z, s = 5) => { if (F !== z.f) frente(z.f); cam.gx = z.x; cam.gy = z.y; fijo = antes + s * 1000; };
function frente(f) { F = f; caja = []; if (S.sel && S.sel[0] !== f) S.sel = null; cambio = antes; alerta = alerta === f ? null : alerta; for (const b of $$('#centro nav button')) { b.setAttribute('aria-pressed', b.dataset.f === f); b.classList.toggle('alerta', alerta === b.dataset.f); } const c = foco(f); cam.x = cam.gx = c.x; cam.y = cam.gy = c.y; if (m && !m.fin) musica(suenaA()); }
const suenaA = () => enAsalto(m, 0) || enAsalto(m, 1) ? 'asalto' : F;

/* ---------- móvil ---------- */
let pideMovil = location.hash === '#movil'; // desde el menú de ORION, «Conexión móvil»: el QR sale en cuanto se sabe la dirección
const hilo = enlace('pc', o => { const mal = obedece(o); if (mal && typeof o.n === 'string') av.push({ n: o.n.slice(0, 20), txt: mal }); }, r => { if (r.relevo) { pausa = true; return radio('nilo', 'Has abierto Alto Mando en otra ventana. El móvil obedece ahora a esa.', 'peligro'); } if (r.moviles > red.moviles) { $('#conecta').hidden = true; if (m) radio('nilo', 'Móvil de mando conectado.', 'bien'); } red = r; avisaEnlace(); if (pideMovil) { pideMovil = false; if (!r.moviles) conecta(); } });
if (hilo.invitado()) hilo.invita(); // la página se ha recargado con un móvil ya emparejado
function obedece(o, aqui) { // devuelve el motivo si no se puede · aqui: la orden viene del ratón y ya se está mirando el sitio
  if (!o || typeof o !== 'object') return;
  if (!m) return;
  if (o.t === 'duelo') { if ([-1, 0, 1].includes(o.lado)) pulsa(o.lado); return; }
  if (m.fin) return;
  if (enEscena()) return;
  if (o.t === 'mirar') { if (FRENTES.includes(o.f) && Number.isFinite(o.x) && Number.isFinite(o.y)) enfoca({ f: o.f, x: Math.max(0, Math.min(ANCHO, o.x)), y: Math.max(0, Math.min(ALTO, o.y)) }, 9); return; }
  const mal = orden(m, 0, o); if (mal) return mal;
  if (guia && anota(guia, m, o)) { guiaT = 0; suena('achievement', .5, 0); }
  if (!aqui && (o.t === 'poder' || o.t === 'torre')) enfoca(o, o.k === 'misil' ? 6 : 4);
  if (o.t === 'atacar' || o.t === 'defender') { marcas.push({ f: o.f, x: o.x, y: o.y, d: o.t === 'defender', t: 1 }); suena('ok', .4); }
}

function avisaEnlace() { const e = $('#enlace'); e.className = red.moviles ? 'si' : ''; $('#conectar').hidden = !!red.moviles; e.firstElementChild.textContent = red.moviles ? 'Móvil conectado. Elige dificultad y coge el mando.' : 'Manda aquí con el ratón o convierte tu móvil en el mando.'; mandos(); }
// el QR lleva a la página del mando: por Tailscale si este PC ya la sirve así y, si no, por la web con el código de esta partida
const WEB = 'https://ivanmardones77.github.io/ORIONV2/mando/';
function conecta() {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname), url = red.url || new URL('movil.html#' + hilo.invita(), local ? WEB : location.href).href, e = $('#conecta'), p = e.querySelector('p'), b = document.createElement('b'); if (m && !m.fin) { pausa = true; botones(); }
  pintaQR(e.querySelector('canvas'), url); b.textContent = url; p.replaceChildren('Abre la cámara del móvil y apunta al código. Ten los dos en la misma red wifi. También puedes escribir la dirección: ', b); e.hidden = false; e.querySelector('button').focus();
}
$('#conectar').onclick = $('#bMov').onclick = conecta; $('#conecta button').onclick = () => { $('#conecta').hidden = true; };
avisaEnlace();
const envia = () => { if (m) S.F = foto(m); pinta(); if (!hilo.libre()) return; const van = av; av = []; hilo.manda(m ? { ...S.F, len: F === 'o', av: van, due: fotoDuelo(), gui: guia?.paso ? { id: guia.paso.id, foco: guia.paso.foco, txt: guia.paso.txt } : null } : { menu: true }).then(ok => { if (!ok) av = [...van, ...av].slice(-20); }); }; setInterval(envia, 200);
// los dos ases frente a frente: la batalla se para, el vídeo va aquí y el botón, en la tableta
function abreDuelo(s) {
  if (!listos() || m.fin) return; const b = m; enfoca(s, 6);
  escena({ qt: 3.6, dura: [2.8, 2.2, 1.7][m.dif], fin: r => { if (m !== b) return; duelo(m, r); fijo = antes + 5000; envia(); },
    cambia: f => { envia(); suena({ entra: 'lock', pide: 'bossWarn', gana: 'saber', pierde: 'hit' }[f], .7, 0); if (f === 'gana' || f === 'pierde') setTimeout(() => suena('explodeBig', .8, 0), f === 'gana' ? 1100 : 500); } });
}
// cinemáticas: si el vídeo no ha llegado devuelve false y la partida sigue como sin él
pideCine('apertura'); let abierta = false;
const pelicula = (n, titulo, sigue = () => {}) => { const va = cine(n, titulo, (_, salta) => { envia(); sigue(salta); }); if (va) envia(); return va; };
function caeCapital() {
  const asalto = salta => { if (!salta && pelicula('asalto', 'Último asalto del Coro')) suena('bossWarn', .7, 0); };
  if (pelicula('caida', 'Nave capital destruida', asalto)) for (const t of [300, 1500, 2700]) setTimeout(() => suena('explodeBig', .7, 0), t); else asalto();
}
// sin móvil, los mandos van debajo de la batalla; con él, la pantalla es toda para la guerra
function mandos() { $('#panel').hidden = !m || !!m.fin || !!red.moviles; if (m) pinta(); }

/* ---------- partida ---------- */
function empieza(dif, conGuia) { guia = conGuia ? creaGuia() : null; guiaT = 0; m = crea({ dif, semilla: Date.now(), mapa: conGuia ? 0 : Math.random() * MAPAS.length | 0 }); av = []; fx = []; marcas = []; letras = []; restos = []; cita = null; lento = destello = 0; quemas = { o: [], t: [] }; bajas = 0; pausa = false; auto = true; alerta = null; pelea.o = pelea.t = linde.o = linde.t = null; mira2 = linea2 = 0; cuenta = {}; $('#caidas').replaceChildren(); siembra(); arma(); if (conGuia) m.duelo = 3; else prepara('duelo'); pideCine('caida', 'asalto'); $('#menu').hidden = $('#final').hidden = true; $('#alto').hidden = $('#pie').hidden = false; botones(); S.sel = S.apoyo = null; S.modo = 'atacar'; S.F = foto(m); frente('o'); mandos(); const saluda = () => radio('kant', `${terreno(m).n}. Dos frentes, comandante: tú diriges y ORION carga cuando se lo pidas. Derriba su nave capital.`); if (!guia) av.push({ q: 'kant', txt: 'Derriba su nave capital. Deja el dedo cerca de un enemigo para marcarlo y todos irán a por él.', tono: '' });
  if (!abierta && pelicula('apertura', 'Alto Mando', saluda)) abierta = true; else saluda(); } // la apertura, solo en la primera batalla de cada visita
const aprendida = v => { try { return v ? localStorage.setItem('mando_guia', '1') : localStorage.getItem('mando_guia'); } catch { return null; } }; // sin almacenamiento, la guía solo se ofrece otra vez
function menuGuia() { for (const b of $$('#dif button')) b.classList.toggle('va', aprendida() ? b.dataset.d === '1' : !!b.dataset.g); }
menuGuia();
function ensena(ya) { // una lección cada vez, la que sirva ahora
  if (guia && ya > guiaT) { guiaT = ya + 400; const era = guia.paso; if (avanza(guia, m)) { guia = null; aprendida(true); const r = { q: 'kant', txt: 'Ya sabes todo lo que yo sé. La batalla es tuya, comandante.', tono: 'bien' }; radio(r.q, r.txt, r.tono); av.push(r); } else if (guia.paso && guia.paso !== era) suena('radio', .3, 0); }
  const e = $('#guia'); e.hidden = !guia?.paso || !!m.fin; if (!e.hidden) { e.querySelector('b').textContent = `Kant · lección ${Math.min(PASOS.length, guia.hechos.size + 1)} de ${PASOS.length}`; e.querySelector('span').textContent = !red.moviles && guia.paso.pc || guia.paso.txt; }
  ilumina(e.hidden || red.moviles ? '' : guia.paso.foco);
}
$('#sinGuia').onclick = () => { guia = null; $('#guia').hidden = true; aprendida(true); };
function resumen(v) {
  const H = m.hitos, [e, n] = Object.entries(H.esc).sort((a, b) => b[1] - a[1])[0], P = premio(m), un = (k, s, p) => k ? `${k} ${k > 1 ? p : s}` : 'ninguno', caja = $('#resumen'), M = v ? MEDALLAS[P.filter(Boolean).length] : '';
  const fila = (a, b) => { const d = document.createElement('div'), t = document.createElement('dt'), q = document.createElement('dd'); t.textContent = a; q.textContent = b; d.append(t, q); return d; };
  caja.querySelector('dl').replaceChildren(fila('Mejor misil', un(H.misil, 'baja', 'bajas').replace('ninguno', 'sin bajas')), fila('Mejor cerco', un(H.cerco, 'baja', 'bajas') + (H.cadena > 1 ? `, cadena de ${H.cadena}` : '')), fila('Derribos de ORION', un(H.orion, 'enemigo', 'enemigos')), fila('Escuadra más valiosa', n ? `${ESCUADRAS[e[0]][+e[1]]}, ${un(n, 'derribo', 'derribos')}` : 'ninguna'), fila('Combos con PEM', un(H.combo, 'acierto', 'aciertos')), fila('Ataques esquivados', un(H.esquivos, 'vez', 'veces')));
  caja.querySelector('#medalla').className = M; caja.querySelector('b').textContent = M ? `Medalla de ${M}` : 'Sin medalla: hay que ganar';
  caja.querySelector('ul').replaceChildren(...['Ganar la batalla', 'Que ORION no caiga', 'Acabar con más de media base'].map((t, i) => { const l = document.createElement('li'); l.className = P[i] ? 'si' : ''; l.textContent = `${P[i] ? 'Hecho' : 'Falta'}: ${t}`; return l; }));
}
function acaba() { mandos(); $('#esquiva').hidden = true; musica(m.fin); const v = m.fin === 'victoria', e = $('#final'), sale = () => { e.hidden = false; e.style.setProperty('--f', `url(${A}mando_art/${m.fin}.webp)`); e.querySelector('h1').textContent = v ? 'Corredor abierto' : 'Base perdida'; e.querySelector('p').textContent = `${v ? 'La última orden del Coro ha dejado de sonar.' : 'El Coro sigue cumpliendo su orden. Kant ya prepara otra flota.'} Batalla de ${m.t / 60 | 0} min ${m.t % 60 | 0} s, ${bajas} unidades perdidas.`; resumen(v); $('#otra').focus(); };
  setTimeout(() => { if (!pelicula(m.fin, v ? 'Corredor abierto' : 'Base perdida', sale)) setTimeout(sale, 1300); }, 1300); }
function botones() { $('#bCam').setAttribute('aria-pressed', auto); $('#bCam').textContent = auto ? 'Cámara automática' : 'Cámara libre'; $('#bPau').textContent = pausa ? 'Seguir' : 'Pausa'; $('#bSon').textContent = mudo ? 'Sin sonido' : 'Sonido'; }
for (const b of $$('#dif button')) b.onclick = () => empieza(+b.dataset.d, !!b.dataset.g);
$('#otra').onclick = () => { $('#final').hidden = true; m = guia = null; menuGuia(); $('#guia').hidden = true; $('#menu').hidden = false; $('#alto').hidden = $('#pie').hidden = true; mandos(); musica('menu'); avisaEnlace(); }; $('#sale').onclick = () => { location.href = '../index.html'; };
for (const b of $$('#centro nav button')) b.onclick = () => { auto = false; frente(b.dataset.f); botones(); };
$('#bCam').onclick = () => { auto = !auto; fijo = 0; botones(); }; $('#bSon').onclick = () => { mudo = !mudo; musica(tema); botones(); }; $('#bPau').onclick = () => { pausa = !pausa; botones(); };
const teclas = new Set(); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
addEventListener('keydown', e => { if (!m || m.fin || e.ctrlKey || e.metaKey) return; if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#bPau').click(); } else if (e.code === 'KeyQ') { auto = false; frente(F === 'o' ? 't' : 'o'); botones(); } else if (e.code === 'KeyC') $('#bCam').click(); else if (e.code === 'Escape') { if (!$('#conecta').hidden) $('#conecta').hidden = true; else if (S.apoyo) S.apoyo = null; else { S.sel = null; caja = []; } pinta(); }
  else if (e.code === 'KeyE' && !$('#esquiva').hidden) $('#esquiva').click(); else if (e.code === 'KeyE' && !e.repeat && alCierre(m)) manda({ t: 'remate' }); else if (!$('#panel').hidden && ATAJO[e.code]) $(`#panel [data-id=${ATAJO[e.code]}]`)?.click(); else teclas.add(e.code); });
const libre = () => { if (auto) { auto = false; botones(); } fijo = 0; };

/* ---------- mandar sobre la batalla ----------
   Tocar una nave tuya elige su escuadra; arrastrarla la manda; tocar un enemigo o el campo, también. Arrastrar en vacío: con el ratón, un recuadro; con el dedo o el botón derecho, la cámara. */
let caja = [], gesto = null, raton = null, quieta = 0; const dedos = new Map(); // caja: naves sueltas elegidas con el recuadro · quieta: hasta cuándo no se mueve sola la cámara
const ATAJO = { Digit1: 'o0', Digit2: 'o1', Digit3: 't0', Digit4: 't1', Digit5: 'carga', Digit6: 'misil', Digit7: 'pem', Digit8: 'escaner', Digit9: 'suministro', Digit0: 'torre', KeyF: 'ofensiva' };
function elegidas() { return !m ? [] : S.sel ? m.u.filter(u => !u.b && TIPOS[u.k].v && u.f + u.e === S.sel) : caja.length ? m.u.filter(u => caja.includes(u.id)) : []; }
function guiada() { return auto && antes > quieta && !S.apoyo && !S.sel && !caja.length; } // mientras mandas tú, la cámara no se te va
const manda = o => { if (!m || m.fin || enEscena()) return; quieta = antes + 6000; const mal = obedece(o, true); if (mal) radio('nilo', mal); S.F = foto(m); pinta(); };
preparaPanel({ manda, vibra: () => {}, suena: n => suena(n, .5, 0), radio: txt => radio('kant', txt), pinta: () => pinta(), ids: () => elegidas().map(u => u.id), apunta: 'Toca el campo de batalla para lanzarlo.', apuntaCarga: 'ORION: toca hacia dónde carga. Atraviesa todo lo que pille.',
  elige(s) { caja = []; if (!s) return; if (F !== s[0]) frente(s[0]); const us = elegidas(); if (us.length) { cam.gx = us.reduce((a, u) => a + u.x, 0) / us.length; cam.gy = us.reduce((a, u) => a + u.y, 0) / us.length; } } });
function pinta() { // los botones, con la última foto
  C.classList.toggle('apunta', !!S.apoyo); if (!m || !S.F || $('#panel').hidden) return; const c = $('#fabrica'); if (c.dataset.f !== F) { c.replaceChildren(); c.dataset.f = F; }
  pintaComun(); pintaApoyo($('#apoyo')); pintaFabrica(c, [F]); for (const [k, id] of Object.entries(ATAJO)) { const b = $(`#panel [data-id=${id}]`); if (b) b.dataset.tecla = k.at(-1); }
}
const mundo = (x, y) => { const q = C.getBoundingClientRect(), k = devicePixelRatio / esc(); return { f: F, x: cam.x + (x - q.left - q.width / 2) * k, y: cam.y + (y - q.top - q.height / 2) * k }; };
const bajo = (p, px, vale = () => true) => { let v = null, max = px * devicePixelRatio / esc(); for (const u of m.u) if (u.f === F && (!u.b || u.ve) && vale(u)) { const d = Math.hypot(u.x - p.x, u.y - p.y) - TIPOS[u.k].r; if (d < max) { max = d; v = u; } } return v; };
const mia = u => !u.b && TIPOS[u.k].v;
function toca(p, px) { // ir allí o a por él
  const ids = elegidas().map(u => u.id), v = bajo(p, px, u => u.b); if (v) return manda({ t: 'marcar', id: v.id, ids }); if (ids.length) manda({ t: S.modo, ids, f: F, x: p.x, y: p.y });
}
function dispara(p) { const k = S.apoyo; S.apoyo = null; if (k === 'carga' && F !== 'o') return radio('nilo', 'ORION carga en órbita. Cambia de frente.'); manda(k === 'carga' ? { t: 'carga', ...p } : k === 'torre' ? { t: 'torre', ...p } : { t: 'poder', k, ...p }); }
const junta = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
C.oncontextmenu = e => e.preventDefault();
C.onpointerdown = e => {
  if (!m || m.fin || enEscena()) return; C.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); raton = [e.clientX, e.clientY];
  if (dedos.size === 2 && F === 'o' && gesto?.u && !gesto.boton) { // un dedo en cada escuadra: pinza
    const q = mundo(e.clientX, e.clientY), u = bajo(q, 22, u => mia(u) && u.e !== gesto.u.e); if (u) { gesto.dos = { id: e.pointerId, e: u.e, p: [[q.x, q.y]] }; if (gesto.que === 'toque') { gesto.que = 'orden'; S.sel = 'o' + gesto.u.e; caja = []; } return; }
  }
  const toca = !!alCierre(m), remata = F === 'o' && !S.apoyo && !e.button && (toca || m.cercos.some(c => !c.b && faltan(c) < CERCO.toque) || performance.now() - revento < 400); if (remata && toca) manda({ t: 'remate' }); // cuenta el instante de pulsar; si además arrastra, sigue siendo un trazo nuevo
  if (dedos.size > 1) { gesto = { que: 'zoom', d: junta(), z: cam.z }; return; }
  const tacto = e.pointerType === 'touch', p = mundo(e.clientX, e.clientY), ya = new Set(elegidas()); gesto = { que: 'toque', remata, trazo: [[p.x, p.y]], x: e.clientX, y: e.clientY, p, tacto, boton: e.button, px: tacto ? 26 : 14, u: S.apoyo || e.button ? null : bajo(p, tacto ? 22 : 8, mia) || bajo(p, 40, u => ya.has(u)) }; // la escuadra ya elegida se agarra también por los huecos
};
C.onpointermove = e => {
  raton = [e.clientX, e.clientY]; const G = gesto; if (!G || !m) return; const [ax, ay] = dedos.get(e.pointerId) || raton; dedos.set(e.pointerId, raton);
  if (G.que === 'zoom') { if (dedos.size > 1) cam.z = Math.max(.45, Math.min(1.8, G.z * junta() / G.d)); return; }
  if (G.dos?.id === e.pointerId) return apuntaTrazo(G, G.dos.p, e);
  if (G.que === 'toque' && Math.hypot(e.clientX - G.x, e.clientY - G.y) > (G.tacto ? 12 : 6)) {
    G.que = S.apoyo && !G.boton ? 'apunta' : G.boton || G.tacto && !G.u ? 'camara' : G.u ? 'orden' : 'caja';
    if (G.que === 'orden' && !elegidas().includes(G.u)) { S.sel = G.u.f + G.u.e; caja = []; pinta(); } quieta = antes + 6000;
  }
  if (G.que === 'orden') apuntaTrazo(G, G.trazo, e);
  if (G.que === 'camara') { libre(); const k = devicePixelRatio / esc(); cam.x = cam.gx -= (e.clientX - ax) * k; cam.y = cam.gy -= (e.clientY - ay) * k; }
};
// arrastrar en línea manda; si el arrastre rodea algo, es un cerco
function apuntaTrazo(G, p, e) { quieta = antes + 6000; if (F !== 'o') return; const q = mundo(e.clientX, e.clientY), [x, y] = p.at(-1); if (Math.hypot(q.x - x, q.y - y) < 28 || p.length > 400) return; p.push([q.x, q.y]); const habia = G.forma; G.forma = trazo(G.dos ? [G.trazo, G.dos.p] : [G.trazo]); if (G.forma && !habia) suena('lock', .3, 200); }
function cerca(G) { const us = elegidas(), ids = l => l.map(u => u.id), corto = p => camino(p, 90); manda({ t: 'cerco', f: 'o', alas: G.dos ? [{ ids: ids(us), p: corto(G.trazo) }, { ids: ids(m.u.filter(u => mia(u) && u.f === 'o' && u.e === G.dos.e)), p: corto(G.dos.p) }] : [{ ids: ids(us), p: corto(G.trazo) }] }); }
const suelta = e => { dedos.delete(e.pointerId); const G = gesto; if (dedos.size && (G?.que === 'zoom' || G?.dos)) return; gesto = null; if (e.pointerType === 'touch') raton = null; return G; };
C.onpointercancel = suelta; C.onpointerleave = () => { if (!gesto) raton = null; };
C.onpointerup = e => {
  const G = suelta(e); if (!G || !m || m.fin || enEscena()) return; const p = mundo(e.clientX, e.clientY), q = C.getBoundingClientRect(), dentro = e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom; // soltar fuera cancela
  if (G.que === 'toque' && G.remata) return;
  if (G.que === 'toque' || G.que === 'apunta') {
    if (S.apoyo) { if (G.boton) S.apoyo = null; else if (dentro) dispara(p); }
    else { const v = !G.boton && bajo(G.p, G.tacto ? 22 : 8, mia), malo = bajo(G.p, G.px, u => u.b); if (v && !(malo && Math.hypot(malo.x - p.x, malo.y - p.y) < Math.hypot(v.x - p.x, v.y - p.y))) { S.sel = v.f + v.e; caja = []; suena('blip', .3, 0); } else toca(G.p, G.px); }
  } else if (G.que === 'orden') { if (G.forma && dentro) cerca(G); else if (G.dos) radio('nilo', 'Para la pinza, las dos estelas tienen que juntarse por las puntas.'); else if (dentro) toca(p, G.px); }
  else if (G.que === 'caja') { const [x, x2] = [G.p.x, p.x].sort((a, b) => a - b), [y, y2] = [G.p.y, p.y].sort((a, b) => a - b), us = m.u.filter(u => mia(u) && u.f === F && u.x > x && u.x < x2 && u.y > y && u.y < y2), s = us.length && us[0].f + us[0].e; S.sel = s && us.length === m.u.filter(u => mia(u) && u.f + u.e === s).length && us.every(u => u.f + u.e === s) ? s : null; caja = S.sel ? [] : us.map(u => u.id); if (us.length) suena('blip', .3, 0); }
  pinta();
};
addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); }); // tras un clic, la barra espaciadora vuelve a ser la pausa
const mini = $('#mini'), iMini = e => { if (!m) return; const q = mini.getBoundingClientRect(); libre(); cam.gx = (e.clientX - q.left) / q.width * ANCHO; cam.gy = (e.clientY - q.top) / q.height * ALTO; };
mini.onpointerdown = e => { mini.setPointerCapture(e.pointerId); iMini(e); }; mini.onpointermove = e => { if (e.buttons) iMini(e); };
function pintaMini() { // el frente entero, en pequeño, con lo que la niebla deja ver
  const p = devicePixelRatio, W = mini.clientWidth * p | 0, H = mini.clientHeight * p | 0; if (!W) return; if (mini.width !== W || mini.height !== H) { mini.width = W; mini.height = H; }
  const x = mini.getContext('2d'), k = W / ANCHO, i = (F === 'o' ? CIELO : SUELO)[m.mapa]; x.setTransform(k, 0, 0, H / ALTO, 0, 0); if (lista(i)) x.drawImage(i, 0, 0, ANCHO, ALTO); x.fillStyle = 'rgba(6,14,34,.78)'; x.fillRect(0, 0, ANCHO, ALTO);
  for (const q of m.p) if (q.f === F) { x.strokeStyle = q.b === 0 ? '#57d9ff' : q.b === 1 ? '#ff5a4d' : '#9aa7bd'; x.lineWidth = 2 * p / k; x.beginPath(); x.arc(q.x, q.y, 130, 0, 7); x.stroke(); }
  if (linde[F]) { x.strokeStyle = '#ffe2aa'; x.lineWidth = 1.4 * p / k; x.beginPath(); for (const [a, b, c, d] of linde[F].s) { x.moveTo(a, b); x.lineTo(c, d); } x.stroke(); }
  for (const u of m.u) if (u.f === F && (!u.b || u.ve)) { const T = TIPOS[u.k], l = Math.max(2.4 * p / k, T.r * (T.v ? 1.6 : 2)); x.fillStyle = u.b ? '#ff5a4d' : T.v ? COLOR[u.f + u.e] : '#dff4ff'; x.fillRect(u.x - l / 2, u.y - l / 2, l, l); }
  for (const z of m.misiles) if (z.f === F) { x.strokeStyle = z.b ? '#ff5a4d' : '#ffd76a'; x.lineWidth = 2 * p / k; x.beginPath(); x.arc(z.x, z.y, z.r, 0, 7); x.stroke(); }
  const w = C.width / esc(), h = C.height / esc(); x.strokeStyle = '#fff'; x.lineWidth = 1.5 * p / k; x.strokeRect(cam.x - w / 2, cam.y - h / 2, w, h);
}
function pintaGesto() { // lo que estás a punto de hacer
  const k = devicePixelRatio / esc(), p = raton && mundo(...raton), G = gesto; if (!p) return; const linea = (x, y, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); };
  if (S.apoyo === 'carga') { const h = F === 'o' && viva(m, 0, 'as'); if (h) { const a = Math.atan2(p.y - h.y, p.x - h.x), l = Math.max(300, Math.min(CARGA.largo, Math.hypot(p.x - h.x, p.y - h.y))), x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l; linea(h.x, h.y, x, y, '#8fe6ff66', 130); aro(x, y, 70, '#fff', 3 * k); } }
  else if (S.apoyo) { const l = PODERES[S.apoyo]?.r || TIPOS.torre.alc; g.fillStyle = 'rgba(255,215,106,.16)'; g.beginPath(); g.arc(p.x, p.y, l, 0, 7); g.fill(); aro(p.x, p.y, l, '#ffd76a', 3 * k); }
  else if (G?.que === 'caja') { g.fillStyle = 'rgba(143,230,255,.12)'; g.fillRect(G.p.x, G.p.y, p.x - G.p.x, p.y - G.p.y); g.strokeStyle = '#8fe6ff'; g.lineWidth = 2 * k; g.strokeRect(G.p.x, G.p.y, p.x - G.p.x, p.y - G.p.y); }
  else if (G?.que === 'orden' && (G.forma || G.dos)) {
    g.lineCap = g.lineJoin = 'round'; if (G.forma) { const n = m.u.filter(u => u.b && u.f === F && u.ve && rodea(G.forma.poli, u.x, u.y)).length, P = G.forma.poli; g.fillStyle = 'rgba(255,215,106,.18)'; senda(P); g.closePath(); g.fill(); letra(`${n} dentro`, P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length, 40 * k, '#ffd76a'); }
    for (const [q, e] of [[G.trazo, elegidas()[0]?.e || 0], ...(G.dos ? [[G.dos.p, G.dos.e]] : [])]) if (q.length > 1) { senda(q); g.strokeStyle = COLOR['o' + e]; g.lineWidth = 6 * k; g.stroke(); }
  }
  else if (G?.que === 'orden') { if (G.trazo.length > 2) { senda(G.trazo); g.globalAlpha = .4; g.strokeStyle = '#ffd76a'; g.lineCap = 'round'; g.lineWidth = 4 * k; g.stroke(); g.globalAlpha = 1; } const us = elegidas(), n = us.length; if (n) { const c = COLOR[us[0].f + us[0].e], v = bajo(p, G.px, u => u.b), z = v || p; linea(us.reduce((a, u) => a + u.x, 0) / n, us.reduce((a, u) => a + u.y, 0) / n, z.x, z.y, c, 5 * k); aro(z.x, z.y, v ? TIPOS[v.k].r * 1.3 + 8 * k : 22 * k, v ? '#ff5a4d' : c, 4 * k); } }
}
C.addEventListener('wheel', e => { e.preventDefault(); cam.z = Math.max(.45, Math.min(1.8, cam.z * (e.deltaY < 0 ? 1.12 : .89))); }, { passive: false });
const esc = () => Math.max(C.width / 1900, C.height / 1150) * cam.z * cam.e * cam.cerca / .7;

/* cámara: enseña el mayor choque con los dos bandos dentro; si aún no se ven, los nuestros que van más cerca de donde va a ser */
function foco(f) { if (!m) return { x: 600, y: 1000, n: 0, l: 500 }; const z = choque(m, f, f === F ? cam : null), p = z || (() => { const q = disputado(m, f), d = u => Math.hypot(u.x - q.x, u.y - q.y); return m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v).sort((a, b) => d(a) - d(b))[0] || q; })(); return { x: p.x, y: p.y, n: z ? z.n : 0, l: z ? z.l : 420 }; }
function camara(dt, ya) {
  if (m && ya > mira2) { mira2 = ya + 250; for (const f of FRENTES) pelea[f] = foco(f); }
  if (guiada() && ya > fijo) { const a = pelea[F] || foco(F), otro = F === 'o' ? 't' : 'o', b = pelea[otro] || foco(otro); if (ya - cambio > (a.n ? 15000 : 4000) && b.n > a.n * 1.8 + (a.n ? 8 : 0)) return frente(otro); cam.gx = a.x; cam.gy = a.y; cam.e += (Math.max(.46, Math.min(.86, 665 / (a.l * 1.25 + 200 + a.n * 5))) - cam.e) * (1 - Math.exp(-dt * 1.2)); }
  if (cita && ya > cita.t) { if (guiada()) enfoca(cita, 5); cita = null; }
  const ori = F === 'o' && m?.u.find(u => u.carga?.va && !u.b); if (ori) { cam.gx = ori.x; cam.gy = ori.y; fijo = Math.max(fijo, ya + 900); } // la cámara persigue a ORION
  const v = 1100 * dt / cam.z / cam.e, dx = (teclas.has('KeyD') || teclas.has('ArrowRight')) - (teclas.has('KeyA') || teclas.has('ArrowLeft')), dy = (teclas.has('KeyS') || teclas.has('ArrowDown')) - (teclas.has('KeyW') || teclas.has('ArrowUp')); if (dx || dy) { libre(); cam.gx += dx * v; cam.gy += dy * v; }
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
    else if (s.k === 'duelo') abreDuelo(s);
    else if (s.k === 'listo') suena('module', .25, 500);
    else if (s.k === 'tiro') { if (aqui) suena(s.u === 'artilleria' || s.u === 'crucero' ? 'missile' : 'gun', .13, 110); }
    else if (s.k === 'da') { if (aqui && fx.length < 240) fx.push({ f: s.f, x: s.x + Math.random() * 24 - 12, y: s.y + Math.random() * 24 - 12, r: s.area ? 90 : 26, t: 0, v: 3.4 }); if (s.area && s.f === 't') quema(s, 70); if (aqui) suena(s.area ? 'explode' : 'hit', .16, 130); }
    else if (s.k === 'carga') { if (!s.b || guiada()) enfoca(s, 2.5); fx.push({ f: 'o', x: s.x, y: s.y, x2: s.x2, y2: s.y2, t: 0, v: .8, estela: true, b: s.b }); if (F === 'o') { suena('boost', .7, 0); suena('charged', .4, 0); } }
    else if (s.k === 'amago') { if (guiada() && (s.b || !s.rayo)) enfoca(s, 3); if (aqui || !s.rayo) suena(s.rayo ? 'charged' : 'lock', .6, 0, s.rayo ? .6 : 1); }
    else if (s.k === 'rayo') { fx.push({ f: s.f, x: s.x, y: s.y, x2: s.x2, y2: s.y2, t: 0, v: 1.1, rayo: true, b: s.b }); if (aqui) { golpe(3, 24); destello = calma ? 0 : Math.max(destello, .4); suena('explodeBig', .8, 0, .7); suena('boost', .6, 0, .6); } }
    else if (s.k === 'salto') { if (guiada() && (!s.b || F !== 'o')) enfoca(s, 4.5); letras.push({ f: 'o', x: s.x, y: s.y - 150, txt: `${s.b ? 'Salta el Coro' : '¡Llega la flota!'} +${s.n}`, c: s.b ? '#ff9a90' : '#8fe6ff', t: 0 }); if (F === 'o') { sacude = Math.max(sacude, 14); suena('charged', .6, 0, .7); suena('boost', .6, 0, .6); } }
    else if (s.k === 'llega') { fx.push({ f: 'o', x: s.x, y: s.y, a: s.a, r: s.r, b: s.b, t: 0, v: 1.7, llega: true }); if (F === 'o') { suena('dash', .3, 70, .7); if (s.r > 40) { fx.push({ f: 'o', x: s.x, y: s.y, r: s.r * 3.2, t: 0, v: 1.2, onda: true }); suena('explodeBig', .5, 200, .6); destello = calma ? destello : Math.max(destello, .3); sacude = Math.max(sacude, 12); } } }
    else if (s.k === 'despega') { if (aqui) suena('module', .2, 600); }
    else if (s.k === 'ofensiva') { suena(s.b ? 'bossWarn' : 'power', .8, 0); suena('klaxon', .35, 0); const u = m.u.filter(u => u.b === s.b && u.f === F && TIPOS[u.k].v), n = u.length || 1; letras.push({ f: F, x: s.b ? u.reduce((a, q) => a + q.x, 0) / n : cam.x, y: (s.b ? u.reduce((a, q) => a + q.y, 0) / n : cam.y) - 90, txt: s.b ? 'Ofensiva del Coro' : '¡OFENSIVA!', c: s.b ? '#ff8a7a' : '#ffd76a', t: 0 }); for (const q of u) if (Math.random() < .5) fx.push({ f: F, x: q.x, y: q.y, r: 90, t: -Math.random() * .4, v: 1.4, aro: s.b ? '#ff5a4d' : '#ffd76a' }); }
    else if (s.k === 'rompe') { if (!m.fin && guiada()) enfoca(s, 4); partes(s.n - 1).forEach(([dx, dy], i) => { fx.push({ f: s.f, x: s.x + dx, y: s.y + dy, r: 150, t: -i * .22, v: 1.3 }, { f: s.f, x: s.x + dx, y: s.y + dy, r: 260, t: -i * .22, v: 1.2, onda: true }); }); letras.push({ f: s.f, x: s.x, y: s.y + 270, txt: s.n > 1 ? 'Torretas destruidas' : 'Generadores destruidos', c: s.b ? '#ffd76a' : '#ff8a7a', t: 0 }); suena('explodeBig', .9, 0, .8); if (aqui) golpe(9, 26); }
    else if (s.k === 'parte') { if (s.txt) letras.push({ f: s.f, x: s.x, y: s.y - 70, txt: s.txt, c: !s.b ? '#8fe6ff' : s.n ? '#ff8a7a' : '#8dffb0', t: 0 }); if (aqui && s.n) golpe(s.n, 12); }
    else if (s.k === 'asalto') { suena('bossWarn', .7, 0); musica('asalto'); const c = terreno(m).t.casas[1 - s.b]; cita = { f: 't', x: c[0], y: c[1], t: antes + 3600 }; pideCine('victoria', 'derrota'); const b = m; if (s.b) setTimeout(() => { if (m === b && !m.fin && !pausa) caeCapital(); }, 1300); } // primero se ve caer la nave; luego, la base que hay que aguantar
    else if (s.k === 'bum') { if (s.r < 100 || s.f === 'o') { for (const lado of s.f === 'o' && s.r > 40 ? [-1, 1] : [0]) restos.push({ f: s.f, x: s.x, y: s.y, a: s.a, u: s.u, b: s.b, g: Math.random() - .5, t: 0, lado }); while (restos.length > 150) restos.shift(); } if (s.r > 40 && s.f === 'o') fx.push({ f: 'o', x: s.x, y: s.y, r: s.r > 100 ? 1100 : s.r * 4.5, t: 0, v: s.r > 100 ? .55 : 1, onda: true }); const gran = s.r > 100; if (!s.b) bajas++; if (TIPOS[s.u].v && s.u !== 'as' && !s.solo) { const q = s.b ? s.de && s.de !== 'as' ? ESCUADRAS[s.de[0]][+s.de[1]] : s.de ? 'ORION' : 'Defensas' : 'Perdemos', k = `${s.b}|${q}|${s.u}`; cuenta[k] = (cuenta[k] || 0) + 1; } for (let i = 0; i < (gran ? 14 : s.r > 80 ? 7 : s.r > 40 ? 3 : 1); i++) fx.push({ f: s.f, x: s.x + (s.r > 40 ? (Math.random() - .5) * s.r * 2.2 : 0), y: s.y + (s.r > 40 ? (Math.random() - .5) * s.r * 2.2 : 0), r: gran ? 170 : s.r > 40 ? s.r * 1.6 : s.r * 3.2, t: -i * .12, v: 1.5 }); if (s.f === 't') quema(s, s.r * 1.7); if (aqui) { suena(s.r > 40 ? 'explodeBig' : 'explode', .4); sacude = Math.max(sacude, gran ? 26 : s.r > 80 ? 16 : s.r > 40 ? 7 : 0); } if (gran && aqui) golpe(9, 30); if (gran && !m.fin) enfoca(s, 5); }
    else if (s.k === 'misil') { if (s.txt) letras.push({ f: s.f, x: s.x, y: s.y - 60, txt: s.txt, c: s.b ? (s.txt[0] === '¡' ? '#8dffb0' : '#ff8a7a') : '#ffd76a', t: 0 }); if (aqui) { golpe(s.n, 30); destello = calma ? 0 : s.n > 2 ? 1 : .45; } fx.push({ f: s.f, x: s.x, y: s.y, r: s.r, t: 0, v: .5, orbital: true }, { f: s.f, x: s.x, y: s.y, r: s.r * 1.3, t: 0, v: 1.2, aro: '#ffd76a' }); if (s.f === 't') quema(s, s.r * 1.5); if (aqui) { suena('explodeBig', .9, 0); if (s.n > 2) callado = performance.now() + 1100; } }
    else if (s.k === 'traza') { if (guiada() || red.moviles) { enfoca(s, s.dura + 1.6); cam.e = .62; } if (aqui) { suena('boost', .6, 0); suena('charged', .4, 0); } }
    else if (s.k === 'arde') { fx.push({ f: s.f, x: s.x, y: s.y, r: 46, t: 0, v: 2 }); if (aqui) suena('hit', .3, 60); }
    else if (s.k === 'corte') { letras.push({ f: s.f, x: s.x, y: s.y - 60, txt: '¡Estela cortada!', c: '#ff8a7a', t: 0 }); fx.push({ f: s.f, alas: s.alas, t: 0, v: 1.6, rota: true }, { f: s.f, x: s.x, y: s.y, r: 170, t: 0, v: 1.6, aro: '#ff5a4d' }); if (aqui) { suena('emp', .6, 0, .7); suena('hit', .6, 0, .6); sacude = Math.max(sacude, 10); } }
    else if (s.k === 'cierra') { if (aqui) callado = performance.now() + 1500; } // silencio hasta que reviente
    else if (s.k === 'remate') { fx.push({ f: s.f, x: s.x, y: s.y, r: s.bien ? 520 : 200, t: 0, v: 1.6, aro: s.bien ? '#fff' : '#9aa7bd' }); if (!s.bien) letras.push({ f: s.f, x: s.x, y: s.y - 110, txt: 'Demasiado pronto', c: '#dfe6f2', t: .4 }); if (aqui) { const q = callado; callado = 0; suena(s.bien ? 'parry' : 'beep', s.bien ? .8 : .25, 0, s.bien ? 1.3 : .8); callado = q; } }
    else if (s.k === 'cadena') { letras.push({ f: s.f, x: cam.x, y: cam.y - 60, txt: `Cadena de ${s.n}: ${s.bajas} bajas`, c: '#8dffb0', t: 0, g: 1.2 }); if (aqui) suena('achievement', .6, 0); }
    else if (s.k === 'cerco') { // el premio: cuantos más caen, más grande todo; con cada eslabón, más agudo y más restos
      revento = performance.now(); if (aqui) callado = 0; const agudo = 1 + (s.por - 1) * .14; if (s.por > 1 && s.n) letras.push({ f: s.f, x: s.x, y: s.y + 90, txt: `Cadena ×${s.por}`, c: '#fff3cf', t: 0, g: 1.3 }); for (let i = 1; i < s.por; i++) fx.push({ f: s.f, x: s.x, y: s.y, r: 620 + i * 220, t: -i * .16, v: 1.1, onda: true });
      letras.push({ f: s.f, x: s.x, y: s.y - 40, txt: s.n ? `${s.perfecto ? '¡PERFECTO!' : s.pinza ? '¡PINZA!' : '¡CERCO!'} ${s.n}` : 'Cerco vacío', c: s.n ? '#ffd76a' : '#dfe6f2', t: 0, g: s.n ? Math.min(2.8, 1.5 + s.n * .07) : 1 }); fx.push({ f: s.f, poli: s.poli, t: 0, v: .95, cerco: true }, { f: s.f, x: s.x, y: s.y, r: 620, t: 0, v: 1.1, onda: true });
      const xs = s.poli.map(q => q[0]), ys = s.poli.map(q => q[1]), [x0, y0, w, h] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; for (let i = 0; i < 26; i++) { const x = x0 + Math.random() * w, y = y0 + Math.random() * h; if (rodea(s.poli, x, y)) fx.push({ f: s.f, x, y, r: 60 + Math.random() * 90, t: -Math.random() * .5, v: 1.7 }); }
      for (let i = 0; i < Math.min(8, s.n) * (s.por - 1 + s.perfecto); i++) { const a = Math.random() * 7, d = 40 + Math.random() * w * .45; restos.push({ f: s.f, x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, a, u: 'caza', b: 1, g: Math.random() - .5, t: Math.random() * .3, lado: 0 }); } restos = restos.slice(-150);
      if (aqui) { golpe(s.n, 14 + Math.min(24, s.n * 2)); destello = calma ? 0 : s.n > 2 ? .8 : .35; suena('explodeBig', 1, 0, s.pinza ? .75 : 1); suena('saber', .6, 0, agudo); if (s.n > 5 || s.por > 1) { suena('achievement', .6, 0, agudo); callado = performance.now() + 700; } } }
    else if (s.k === 'evento') { suena(s.que === 'tormenta' ? 'emp' : 'radio', .5, 0); if (s.f && guiada() && antes > fijo) enfoca(s, 3); }
    else if (s.k === 'botin') { letras.push({ f: s.f, x: s.x, y: s.y - 80, txt: s.txt, c: s.b ? '#ff8a7a' : '#8dffb0', t: 0 }); fx.push({ f: s.f, x: s.x, y: s.y, r: 230, t: 0, v: 1, aro: s.b ? '#ff5a4d' : '#8dffb0' }); if (!s.b) suena('achievement', .5, 0); }
    else if (s.k === 'galon') { suena('achievement', .5, 0); const u = m.u.find(u => !u.b && u.f + u.e === s.esc && u.k !== 'as'); if (u) letras.push({ f: u.f, x: u.x, y: u.y - 60, txt: `¡${ESCUADRAS[u.f][u.e]} sube!`, c: '#ffd76a', t: 0 }); }
    else if (s.k === 'escudo') { if (Math.random() < .3) fx.push({ f: s.f, x: s.x, y: s.y, r: 210, t: 0, v: 3, aro: '#8dffd8' }); }
    else if (s.k === 'punto') { if (s.b === 0) suena('rescue', .4, 0); if (s.b === 1 && !aqui) { alerta = s.f; $(`#centro [data-f=${s.f}]`).classList.add('alerta'); } fx.push({ f: s.f, x: s.x, y: s.y, r: 230, t: 0, v: 1, aro: s.b ? '#ff5a4d' : '#57d9ff' }); }
    else { fx.push({ f: s.f, x: s.x, y: s.y, r: s.r || 120, t: 0, v: 1, aro: { pem: '#c79bff', suministro: '#8dffb0', escaner: '#8dffd8', obra: '#ffd76a' }[s.k], lleno: true }); if (aqui) suena({ pem: 'emp', suministro: 'power', escaner: 'lock', obra: 'land' }[s.k], .5, 0); }
  }
  m.sucesos.length = 0;
  for (const r of m.radio) { radio(r.q, r.txt, r.tono); av.push(r); } m.radio.length = 0;
}
// las bajas, contadas cada dos segundos y medio: «Alfa derriba 3 × Caza»
function caidas(ya) {
  if (ya < cuentaT) return; cuentaT = ya + 2500; const e = $('#caidas'); for (const l of [...e.children]) if (ya > l.fin) l.remove();
  for (const [k, n] of Object.entries(cuenta).sort((a, b) => b[1] - a[1]).slice(0, 3)) { const [b, q, u] = k.split('|'), l = document.createElement('li'); l.className = b === '1' ? 'bien' : ''; l.textContent = `${q}${b === '1' ? (q === 'Defensas' ? ' derriban' : ' derriba') : ''} ${n} × ${TIPOS[u].n}`; l.fin = ya + 5000; e.append(l); }
  cuenta = {}; while (e.children.length > 4) e.firstChild.remove();
}
// la guerra que no se ve: cañonazos y resplandores más allá del mapa, más seguidos cuanto más se dispara
function fondo(ya) {
  if (ya < ronda || m.fin) return; const n = m.balas.length; ronda = ya + (260 + Math.random() * 900) * (n > 12 ? .6 : 1);
  suena(['explode', 'gun', 'explodeBig', 'missile'][Math.random() * 4 | 0], .035 + Math.random() * .05, 0, .42 + Math.random() * .25); if (Math.random() < .6) lejano.push({ a: Math.random(), l: Math.random() * 4 | 0, r: .16 + Math.random() * .22, t: 0, b: Math.random() < .5 });
}
// la guerra hasta el horizonte: dos flotas enormes detrás de la batalla. x, y y tamaño van en partes de la pantalla
function arma() {
  let z = 11 + m.mapa * 17; const al = () => (z = z * 16807 % 2147483647) / 2147483647; flota = []; cruce = []; paso2 = [];
  for (const b of [0, 1]) for (let i = 0; i < 17; i++) { const k = ['acorazado', 'crucero', 'portanaves', 'crucero', 'fragata', 'fragata', 'crucero', 'fragata', 'caza'][i % 9], x = al() * .4, h = .35 + al() * .65; flota.push({ b, k, x: b ? 1.06 - x : x - .06, y: .06 + al() * .88, h, l: { acorazado: .15, portanaves: .13, crucero: .08, fragata: .032, caza: .016 }[k] * h, q: al() * 6 }); }
  flota.sort((a, b) => a.h - b.h);
}
const lugar = (z, W, H, ya) => [W * (z.x + (calma ? 0 : Math.sin(ya / 9000 + z.q) * .008) - (cam.x / ANCHO - .5) * .22 * z.h), H * (z.y - (cam.y / ALTO - .5) * .22 * z.h)];
function horizonte(W, H, ya, dt) {
  for (const z of flota) { const d = ARTE[z.k][z.b], [x, y] = lugar(z, W, H, ya); g.globalAlpha = .35 + z.h * .4; if (d.lejos.width) sprite(d.lejos, x, y, z.l * W, (z.b ? PI : 0) + d[2]); } g.globalAlpha = 1; if (calma) return;
  if (!pausa && Math.random() < dt * (5 + fuego * 16)) { const de = flota[Math.random() * flota.length | 0], a = flota.filter(z => z.b !== de.b)[Math.random() * 17 | 0]; cruce.push({ de, a, t: 0, dx: Math.random() - .5, dy: Math.random() - .5, gordo: Math.random() < .12 }); }
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const z of cruce) { const [x, y] = lugar(z.de, W, H, ya), [x1, y1] = lugar(z.a, W, H, ya), x2 = x1 + z.dx * z.a.l * W * .8, y2 = y1 + z.dy * z.a.l * W * .3, k = Math.min(1, z.t * 2), j = Math.max(0, k - (z.gordo ? 1 : .14)); if (z.t < .5) { g.strokeStyle = z.de.b ? `rgba(255,96,60,${z.gordo ? .55 : .8})` : `rgba(110,200,255,${z.gordo ? .55 : .8})`; g.lineWidth = W * (z.gordo ? .0032 : .0011); g.beginPath(); g.moveTo(x + (x2 - x) * j, y + (y2 - y) * j); g.lineTo(x + (x2 - x) * k, y + (y2 - y) * k); g.stroke(); } else { g.globalAlpha = (1 - z.t) * 1.5 * .7; sprite(BUM[Math.min(3, (z.t - .5) * 8 | 0)], x2, y2, W * (z.gordo ? .06 : .02), 0); g.globalAlpha = 1; } if (!pausa) z.t += dt * (z.gordo ? .7 : .9); }
  g.globalCompositeOperation = 'source-over'; cruce = cruce.filter(z => z.t < 1);
}
// en tierra, la sombra de la flota que domina la órbita pasa por encima
function sombras(dt) {
  if (!pausa && !calma && paso2.length < 4 && Math.random() < dt * .35) { const b = tropa(m, 0, 'o') >= tropa(m, 1, 'o') ? 0 : 1, k = ['crucero', 'fragata', 'fragata', 'acorazado', 'caza', 'portanaves'][Math.random() * 6 | 0]; for (let i = 0, n = TIPOS[k].r > 40 ? 1 : 5, y = Math.random() * ALTO; i < n; i++) paso2.push({ b, k, x: (b ? ANCHO + 400 : -400) - (b ? -1 : 1) * ((i + 1) >> 1) * 130, y: y + ((i + 1) >> 1) * (i % 2 ? 110 : -110), v: (b ? -1 : 1) * (k === 'caza' ? 330 : k === 'fragata' ? 190 : 90) }); }
  g.globalAlpha = .3; for (const z of paso2) { if (!pausa) z.x += z.v * dt; const d = ARTE[z.k][z.b]; if (d.sombra.width) sprite(d.sombra, z.x, z.y, d[1] * 1.7, (z.b ? PI : 0) + d[2]); } g.globalAlpha = 1; paso2 = paso2.filter(z => z.x > -1100 && z.x < ANCHO + 1100);
}
// cuanto más se dispara, más sube todo: música, temblor y voces por la radio
const GRITOS = { o: [['sora', '¡Hay cazas por todas partes! ¡No os separéis!'], ['nilo', 'Los sensores no dan abasto. Es la flota entera.'], ['ilya', '¡Cañones al rojo! ¡Seguid disparando!'], ['kant', 'Que nadie rompa la línea. ¡Aguantad la línea!'], ['sora', '¡Uno en la cola! ¡Que alguien me lo quite!']], t: [['ilya', '¡Fuego por todos lados! ¡No cedáis ni un metro!'], ['kant', 'Todo el frente está ardiendo. Seguid empujando.'], ['nilo', 'Contactos en toda la línea. He dejado de contarlos.'], ['ilya', '¡Munición! ¡Traed más munición!']] };
function sube(real, ya) {
  let n = 0; for (const u of m.u) if (u.f === F && m.t - u.tiro < .6 && (!u.b || u.ve)) n += 1 / (F === 'o' ? 3 : 1); fuego += (Math.min(1, n / 15) - fuego) * (1 - Math.exp(-real * .9)); if (fuego > .5 && !calma) sacude = Math.max(sacude, (fuego - .4) * 4);
  if (fuego > .62 && ya > grito && $('#radio').dataset.off !== undefined && !guia && !m.fin) { grito = ya + 32000; const l = GRITOS[F], [q, txt] = l[Math.random() * l.length | 0]; radio(q, txt); }
}
// restos de batallas anteriores: siempre los mismos en cada mapa, sin tapar puntos, rocas ni bases, y sin estorbar el paso
function siembra() {
  let z = 7 + m.mapa * 31; const al = () => (z = z * 16807 % 2147483647) / 2147483647;
  for (const f of FRENTES) { const { casas, puntos, rocas } = terreno(m)[f], ks = f === 't' ? ['torre', 'tanque', 'artilleria', 'mecha', 'tanque'] : ['fragata', 'caza', 'crucero', 'caza', 'fragata'], l = ruinas[f] = [];
    for (let i = 0; i < 400 && l.length < 24; i++) { const x = 120 + al() * (ANCHO - 240), y = 100 + al() * (ALTO - 200), d = (q, r) => Math.hypot(q[0] - x, q[1] - y) > r; if (casas.every(q => d(q, 330)) && puntos.every(q => d(q, 170)) && rocas.every(q => d(q, q[2] + 60)) && l.every(q => d(q, 190))) { const k = ks[l.length % 5]; l.push([x, y, k, k === 'mecha' ? 1 : al() * 2 | 0, al() * 6.28, .8 + al() * .5, al()]); } } }
}
const quema = (s, r) => { const q = quemas[s.f]; q.push([s.x, s.y, r, Math.random() * 6]); if (q.length > 90) q.shift(); };

/* ---------- dibujo ---------- */
const niebla = document.createElement('canvas'); niebla.width = 320; niebla.height = 200; const n2 = niebla.getContext('2d');
function pintaNiebla() {
  n2.globalCompositeOperation = 'source-over'; n2.clearRect(0, 0, 320, 200); n2.fillStyle = F === 'o' ? 'rgba(3,5,16,.45)' : 'rgba(6,6,14,.42)'; n2.fillRect(0, 0, 320, 200); n2.globalCompositeOperation = 'destination-out';
  const luz = (x, y, r) => { x /= 10; y /= 10; r /= 10; const q = n2.createRadialGradient(x, y, r * .6, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); n2.fillStyle = q; n2.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const u of m.u) if (!u.b && u.f === F) luz(u.x, u.y, alcanza(m, u.k)); for (const o of m.ojos) if (!o.b && o.f === F) luz(o.x, o.y, o.r); for (const q of m.p) if (q.b === 0 && q.f === F) luz(q.x, q.y, vista(m, q));
}
const lista = i => i.width > 0 && i.complete !== false;
function sprite(img, x, y, largo, a) { if (!lista(img)) return; const h = img.height >= img.width || a !== null ? largo : largo * img.height / img.width, w = h * img.width / img.height, l = a !== null && img.width > img.height ? largo / w : 1; g.save(); g.translate(x, y); if (a !== null) g.rotate(a); g.drawImage(img, -w * l / 2, -h * l / 2, w * l, h * l); g.restore(); }
// media nave: la parte de proa o la de popa (lado -1 o 1), para las que se parten en dos
function media(img, x, y, largo, a, lado, abre, gira) {
  if (!lista(img)) return; const alta = img.height >= img.width, e = largo / Math.max(img.width, img.height), w = img.width * e, h = img.height * e, q = lado > 0 ? .5 : 0; g.save(); g.translate(x, y); g.rotate(a);
  if (alta) { g.translate(0, lado * (abre + h / 4)); g.rotate(lado * gira); g.drawImage(img, 0, img.height * q, img.width, img.height / 2, -w / 2, -h / 4, w, h / 2); } else { g.translate(lado * (abre + w / 4), 0); g.rotate(lado * gira); g.drawImage(img, img.width * q, 0, img.width / 2, img.height, -w / 4, -h / 2, w / 2, h); } g.restore();
}
const partes = n => n ? [[-105, -92], [105, -92], [-105, 92], [105, 92]] : [[0, -158], [0, 158]]; // dónde van los generadores (0) y las torretas (1) de una nave capital
const aro = (x, y, r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };

const letra = (txt, x, y, t, c) => { g.font = `700 ${t}px OrionUI`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = t / 5; g.strokeStyle = '#050813d0'; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); };

// columna de humo sin partículas guardadas: cada bocanada sale solo del reloj
function columna(x, y, r, q, v, ya) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = v * (calma ? .6 : .5 + .2 * Math.sin(ya / 130 + q * 9)); sprite(BUM[1], x, y, r * .8, 0); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 8; i++) { const k = calma ? i / 8 : (ya / 6400 + i / 8 + q) % 1, d = r * (.55 + k * 1.9); g.globalAlpha = Math.min(1, v * 1.3) * Math.min(1, k * 8) * (1 - k); g.drawImage(HUMO, x + k * 120 - d / 2, y - k * 270 - d / 2, d, d); } g.globalAlpha = 1; }
const senda = p => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length; i++) g.lineTo(...p[i]); };
// la estela: por delante, el camino que falta; por detrás, el fuego, que se vuelve rojo y se afina según la van desgastando
function pintaCerco(c, alfa, ya) {
  if (c.presa) { // cerrado: se apaga todo, el lazo se encoge y el centro se enciende
    const q = Math.max(0, Math.min(1, (c.t - c.dura + (alfa - 1) * PASO) / CERCO.cae)), e = 1 - q * .5, P = c.poli.map(([x, y]) => [c.x + (x - c.x) * e, c.y + (y - c.y) * e]); g.fillStyle = `rgba(5,8,19,${.3 + .4 * q})`; g.fillRect(-1700, -1700, ANCHO + 3400, ALTO + 3400);
    g.globalCompositeOperation = 'lighter'; senda(P); g.closePath(); g.fillStyle = `rgba(255,214,130,${.12 + .4 * q * q})`; g.fill(); g.strokeStyle = '#ff9a2a'; g.globalAlpha = .5; g.lineWidth = 46; g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 10 + 12 * q; g.stroke(); sprite(BALA[0], c.x, c.y, 120 + 620 * q * q, null); g.globalCompositeOperation = 'source-over'; return;
  }
  const k = Math.max(0, Math.min(1, (c.t + (alfa - 1) * PASO) / c.dura)), v = Math.max(0, c.res / c.res0), [a, b] = v > .7 ? ['#ff9a2a', '#fff3cf'] : v > .4 ? ['#ff7a1a', '#ffd9a0'] : ['#ff2f1f', '#ffb0a0'], late = calma ? 1 : .88 + Math.random() * .24;
  g.fillStyle = `rgba(255,200,90,${.05 + .16 * k * k})`; senda(c.poli); g.closePath(); g.fill(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const { p } of c.alas) {
    g.setLineDash([10, 26]); g.strokeStyle = '#ffd76a88'; g.lineWidth = 5; senda(p); g.stroke(); g.setLineDash([]); if (!k) continue;
    const q = k * (p.length - 1), i = Math.min(p.length - 2, q | 0), t = q - i, punta = [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; g.globalCompositeOperation = 'lighter';
    senda([...p.slice(0, i + 1), punta]); for (const [w, col, al] of [[64, a, .22], [28, a, .6], [9, b, 1]]) { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w * (.45 + .55 * v) * late; g.stroke(); } g.globalAlpha = 1; sprite(BALA[0], ...punta, 150 * late, null); g.globalCompositeOperation = 'source-over';
  }
}
let pintado = 0, revento = 0; // revento: cuándo estalló el último cerco; un toque que llegue tarde no debe dar una orden
function dibuja(alfa, ya) {
  const p = devicePixelRatio, W = C.clientWidth * p | 0, H = C.clientHeight * p | 0; if (C.width !== W || C.height !== H) { C.width = W; C.height = H; }
  const s = esc(), sx = calma ? 0 : (Math.random() - .5) * sacude, sy = calma ? 0 : (Math.random() - .5) * sacude, ox = W / 2 - cam.x * s + sx * p, oy = H / 2 - cam.y * s + sy * p;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050813'; g.fillRect(0, 0, W, H);
  if (F === 'o') { // el cielo se mueve menos que las naves
    const N = CIELO[m.mapa]; if (lista(N)) { const k = Math.max(W / N.width, H / N.height) * 1.25; g.drawImage(N, (W - N.width * k) * (cam.x / ANCHO), (H - N.height * k) * (cam.y / ALTO), N.width * k, N.height * k); g.fillStyle = 'rgba(5,8,19,.35)'; g.fillRect(0, 0, W, H); }
    if (terreno(m).planeta && lista(I.planeta)) { const d = 1100 * s; g.globalAlpha = .75; g.drawImage(I.planeta, W * .62 - cam.x * s * .25, H * .5 - cam.y * s * .25, d, d); g.globalAlpha = 1; }
    horizonte(W, H, ya, Math.min(.1, (ya - pintado) / 1000));
  }
  g.setTransform(s, 0, 0, s, ox, oy);
  if (F === 't' && lista(SUELO[m.mapa])) { for (let x = -1600; x < ANCHO + 1600; x += 1600) for (let y = -1600; y < ALTO + 1600; y += 1600) g.drawImage(SUELO[m.mapa], x, y, 1602, 1602); g.fillStyle = 'rgba(20,16,40,.24)'; g.fillRect(-1700, -1700, ANCHO + 3400, ALTO + 3400); if (QUEMA.width === 256) { g.globalAlpha = .4; for (const [x, y, , , a, e] of ruinas.t) sprite(QUEMA, x, y, 170 * e, a); g.globalAlpha = .5; for (const [x, y, r, a] of quemas.t) sprite(QUEMA, x, y, r * 2, a); g.globalAlpha = 1; } }
  g.strokeStyle = 'rgba(141,200,255,.22)'; g.lineWidth = 4; g.strokeRect(0, 0, ANCHO, ALTO);
  const sombra = (x, y, r) => { g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(x + r * .22, y + r * .3, r, r * .85, 0, 0, 7); g.fill(); };
  for (const [x, y, k, b, a, e] of ruinas[F]) { const d = ARTE[k][b] || ARTE[k][0]; g.globalAlpha = F === 't' ? .8 : .4; sprite(d.resto, x, y, d[1] * e * (k === 'torre' ? 1.2 : 1), a); } g.globalAlpha = 1;
  if (ya > linea2) { linea2 = ya + 120; for (const f of FRENTES) linde[f] = territorio(f, m); }
  if (linde[F]) { g.lineCap = 'round'; g.beginPath(); for (const [x, y, x2, y2] of linde[F].s) { g.moveTo(x, y); g.lineTo(x2, y2); } g.strokeStyle = 'rgba(255,90,60,.13)'; g.lineWidth = 32; g.stroke(); g.strokeStyle = 'rgba(255,226,170,.6)'; g.lineWidth = 5; g.stroke(); } // el frente: a un lado mandamos nosotros; al otro, ellos
  for (const q of m.p) if (q.f === F) { if (Math.abs(q.cap) < 1) { g.setLineDash([20, 18]); aro(q.x, q.y, 190, '#ffffff40', 3); g.setLineDash([]); } g.strokeStyle = q.cap > 0 ? '#57d9ff' : '#ff5a4d'; g.lineWidth = 9; g.beginPath(); g.arc(q.x, q.y, 108, -PI / 2, -PI / 2 + Math.abs(q.cap) * PI * 2); g.stroke(); if (F === 't') sombra(q.x, q.y, 88); sprite(PUNTO[q.rol], q.x, q.y, 200, null); }
  const E = m.ev; if (E?.f === F) { // lo que se disputa ahora
    const c = E.cap > 0 ? '#57d9ff' : '#ff5a4d', y = E.y + E.v * PASO * (alfa - 1); g.fillStyle = '#ffd76a14'; g.beginPath(); g.arc(E.x, y, 190, 0, 7); g.fill(); g.setLineDash([22, 16]); g.lineDashOffset = calma ? 0 : -ya / 30; aro(E.x, y, 190, '#ffd76aaa', 4); g.setLineDash([]); g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(E.x, y, 108, -PI / 2, -PI / 2 + Math.abs(E.cap) * PI * 2); g.stroke();
    if (E.k === 'convoy') for (const d of [-62, 62]) { sombra(E.x, y + d, 34); sprite(I.convoy, E.x, y + d, 104, E.v < 0 ? 0 : PI); } else sprite(I.deriva, E.x, y, 215, calma ? .6 : ya / 14000);
  }
  terreno(m)[F].rocas.forEach(([x, y, r], i) => { if (F === 't') sombra(x, y, r); sprite(ROCA[i % ROCA.length], x, y, r * 2.5, i); });
  for (const z of restos) if (z.f === F) { const d = ARTE[z.u][z.b] || ARTE[z.u][0], v = F === 'o' ? z.t * 60 : 0; g.globalAlpha = Math.min(.85, (1 - z.t) * 2); if (z.lado) { media(d.resto, z.x, z.y, d[1], (d[2] === null ? 0 : z.a + d[2]), z.lado, 12 + z.t * d[1] * .9, z.t * .9); if (z.t < .4) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - z.t * 2.5) * (.6 + Math.random() * .3); sprite(BUM[1], z.x, z.y, d[1] * .5, 0); g.globalCompositeOperation = 'source-over'; } } else sprite(d.resto, z.x + v * Math.cos(z.a), z.y + v * Math.sin(z.a), d[1], d[2] === null ? null : z.a + d[2] + z.g * (F === 'o' ? 1 + z.t * 4 : .6)); g.globalAlpha = 1; }
  if (F === 't') for (const [x, y, k, , , e, q] of ruinas.t) if (k === 'torre' || k === 'mecha') columna(x, y, 95 * e, q, .75, ya);
  if (F === 't') restos.forEach((z, i) => { if (z.f === 't' && z.t < .5 && i % 2) columna(z.x, z.y, 60, z.g + .5, 1 - z.t * 2, ya); });
  for (const c of m.cercos) if (c.f === F) pintaCerco(c, alfa, ya);
  const elegida = new Set(elegidas()), conGalon = new Set(), us = m.u.filter(u => u.f === F && (!u.b || u.ve)).sort((a, b) => TIPOS[a.k].v - TIPOS[b.k].v || a.y - b.y), en = u => [u.px + (u.x - u.px) * alfa, u.py + (u.y - u.py) * alfa];
  for (const u of us) {
    u.px ??= u.x; u.py ??= u.y; const T = TIPOS[u.k], d = ARTE[u.k][u.b] || ARTE[u.k][0], fijoS = d[2] === null, v = u.vida / T.vida, dib = v < .5 ? d.mal : d.img, img = dib[u.anda && dib.length > 1 ? (ya / 110 + u.id | 0) % dib.length : 0], tira = T.r > 100 ? 0 : Math.max(0, 1 - (m.t - u.tiro) / .16) * T.r * .24; let [x, y] = en(u); x -= Math.cos(u.a) * tira; y -= Math.sin(u.a) * tira; // retroceso al disparar
    if (elegida.has(u)) aro(x, y, T.r * 1.1 + 7, COLOR[u.f + u.e], 2.4 * devicePixelRatio / s);
    if (F === 't' && T.v) sombra(x, y, T.r * 1.05); if (u.k === 'torre') sprite(I.pad, x, y, 112, null);
    if (F === 'o' && u.anda && T.v) { const l = T.r * (1.1 + Math.random() * .4), a = u.a + PI, q = g.createLinearGradient(x + Math.cos(a) * T.r, y + Math.sin(a) * T.r, x + Math.cos(a) * (T.r + l), y + Math.sin(a) * (T.r + l)); q.addColorStop(0, u.b ? '#ff8a5acc' : '#7de3ffcc'); q.addColorStop(1, '#0000'); g.strokeStyle = q; g.lineWidth = T.r * .5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.cos(a) * T.r, y + Math.sin(a) * T.r); g.lineTo(x + Math.cos(a) * (T.r + l), y + Math.sin(a) * (T.r + l)); g.stroke(); }
    const giro = fijoS ? (d[3] || !T.v ? null : 0) : u.a + d[2]; sprite(img, x, y, d[1], giro);
    if (m.t - u.golpe < .07 && !calma) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = T.r > 100 ? .25 : .7; sprite(img, x, y, d[1], giro); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (u.k === 'capital') { const n = tramo(u), L = u.b ? '#ff5a4d' : '#6fd8ff'; for (const q of [0, 1]) for (const [i, [dx, dy]] of partes(q).entries()) { // lo que le queda por romper brilla; lo roto arde
      if (n > q) { g.globalAlpha = .85; g.drawImage(HUMO, x + dx - 48, y + dy - 48, 96, 96); g.globalCompositeOperation = 'lighter'; g.globalAlpha = calma ? .6 : .55 + .3 * Math.sin(ya / 90 + i * 2 + q); sprite(BUM[1], x + dx, y + dy, 74, 0); g.globalCompositeOperation = 'source-over'; } else { g.globalCompositeOperation = 'lighter'; g.globalAlpha = calma ? .7 : .55 + .3 * Math.sin(ya / 260 + i); sprite(BALA[u.b], x + dx, y + dy, q ? 46 : 78, null); g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1; }
      if (!n) aro(x, y, 268, L + '66', 5); if (n > 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = calma ? .7 : .6 + .35 * Math.sin(ya / 120); sprite(BALA[u.b], x, y, 190, null); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    if (u.carga?.rayo) { const k = Math.min(1, 1 - (u.carga.en - m.t) / 2.2), r = T.r * 1.9; g.globalCompositeOperation = 'lighter'; sprite(BALA[u.b], x + Math.cos(u.a) * r, y + Math.sin(u.a) * r, 40 + 190 * k * (calma ? 1 : .85 + Math.random() * .3), null); g.globalCompositeOperation = 'source-over'; if (!u.b) { g.setLineDash([18, 22]); g.strokeStyle = `rgba(143,230,255,${.25 + .5 * k})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(u.carga.x, u.carga.y); g.stroke(); g.setLineDash([]); } }
    if (v < .35 && T.r > 20 && !pausa && fx.length < 200 && Math.random() < .09) fx.push({ f: F, x: x + (Math.random() - .5) * T.r, y: y + (Math.random() - .5) * T.r, r: T.r * .8, t: 0, v: .7, humo: true });
    if (u.id === m.marca[1]?.id) { g.setLineDash([26, 15]); g.lineDashOffset = calma ? 0 : -ya / 16; aro(x, y, T.r * 1.25 + 14, '#ff5a4d', 6); g.setLineDash([]); letra('Van a por él', x, y + T.r * 1.25 + 52, 28, '#ff9a90'); }
    if (u.id === m.marca[0]?.id) { g.setLineDash([26, 15]); g.lineDashOffset = calma ? 0 : ya / 16; aro(x, y, T.r * 1.25 + 14, '#ffd76a', 6); g.setLineDash([]); letra('Objetivo', x, y + T.r * 1.25 + 52, 28, '#ffd76a'); }
    if (blindada(m, u)) { g.globalAlpha = .15 + Math.sin(ya / 400) * .04; sprite(I.escudo, x, y, 430, null); g.globalAlpha = 1; aro(x, y, 206, '#8dffd866', 3); }
    if (u.pem > 0) aro(x, y, T.r * (1.1 + Math.random() * .25), '#c79bff', 4);
  }
  for (const u of us) { const T = TIPOS[u.k], v = u.vida / T.vida, [x, y] = en(u); if (!T.v || v < 1 && T.r > 20) { const w = T.r * 1.5, h = T.v ? 4 : 10, yy = y - T.r - (T.v ? 14 : 30); g.fillStyle = '#000a'; g.fillRect(x - w / 2 - 2, yy - 2, w + 4, h + 4); g.fillStyle = u.b ? '#ff5a4d' : v > .35 ? '#57d9ff' : '#ffd76a'; g.fillRect(x - w / 2, yy, w * v, h); }
    for (let i = 0, n = u.b || conGalon.has(u.f + u.e) ? 0 : galones(m, u); i < n; i++) { conGalon.add(u.f + u.e); const a = x + T.r * .85 + 12, b = y - T.r * .5 + i * 9; g.strokeStyle = '#050813'; g.lineWidth = 8; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(a - 9, b + 6); g.lineTo(a, b); g.lineTo(a + 9, b + 6); g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 4; } } }
  g.globalCompositeOperation = 'lighter';
  for (const q of [0, 1]) for (const [col, w] of [[q ? '#ff4a2a88' : '#2aa4ff88', 9], [q ? '#ffb070' : '#a8ecff', 3]]) { g.setLineDash([26, 13]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (const b of m.balas) if (b.f === F && b.b === q && !TIPOS[b.k].area) { const d = Math.hypot(b.ox - b.x, b.oy - b.y) || 1, l = TIPOS[b.k].r > 40 ? 150 : 100, x = b.x + (b.ox - b.x) / d * l, y = b.y + (b.oy - b.y) / d * l; g.moveTo(b.x, b.y); g.lineTo(d < l ? b.ox : x, d < l ? b.oy : y); } g.stroke(); g.setLineDash([]); } // ráfagas trazadoras
  for (const u of us) if (m.t - u.tiro < .07) { const [x, y] = en(u), T = TIPOS[u.k], r = T.r; if (T.salva) for (let i = 0; i < T.salva; i++) { const q = (i / (T.salva - 1) - .5) * r * 1.5; sprite(BALA[u.b], x + Math.cos(u.a) * q, y + Math.sin(u.a) * q, 54, null); } else sprite(BALA[u.b], x + Math.cos(u.a) * r, y + Math.sin(u.a) * r, Math.min(110, 30 + r * 1.4), u.a); } // fogonazo; en las grandes, uno por cañón
  g.globalCompositeOperation = 'source-over';
  for (const b of m.balas) if (b.f === F && TIPOS[b.k].area) sprite(b.b ? I.misilM : I.misil, b.x, b.y, 58, Math.atan2(b.oy - b.y, b.ox - b.x) + (b.b ? PI : 0));
  for (const e of fx) if (e.f === F && e.t >= 0) {
    if (e.cerco) { const k = 1 - e.t; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,90,${.75 * k ** 2})`; senda(e.poli); g.closePath(); g.fill(); for (const [w, col] of [[60, '#ff8a2a'], [22, '#ffe9b0']]) { g.globalAlpha = k; g.strokeStyle = col; g.lineWidth = w * k; g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.rota) { g.globalAlpha = 1 - e.t; g.setLineDash([26 * (1 - e.t) + 2, 20 + e.t * 40]); g.strokeStyle = '#ff5a4d'; g.lineCap = 'butt'; g.lineWidth = 12 * (1 - e.t); for (const p of e.alas) { senda(p); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; continue; }
    if (e.humo) { g.fillStyle = `rgba(38,36,44,${.5 * (1 - e.t)})`; g.beginPath(); g.arc(e.x, e.y - e.t * 46, e.r * (.35 + e.t * .8), 0, 7); g.fill(); continue; }
    if (e.onda) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - e.t) ** 1.3; sprite(ONDA, e.x, e.y, e.r * 2.2 * (.12 + .88 * Math.sqrt(e.t)), null); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.llega) { const k = 1 - e.t, l = (300 + e.r * 9) * k, q = g.createLinearGradient(e.x, e.y, e.x - Math.cos(e.a) * l, e.y - Math.sin(e.a) * l); q.addColorStop(0, e.b ? '#ffd0c0' : '#e8fbff'); q.addColorStop(1, '#0000'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.strokeStyle = q; g.lineCap = 'round'; g.lineWidth = e.r * 1.3 * k; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x - Math.cos(e.a) * l, e.y - Math.sin(e.a) * l); g.stroke(); sprite(BALA[e.b], e.x, e.y, e.r * 6 * k, null); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.rayo) { const k = 1 - e.t; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, col, al] of e.b ? [[150, '#ff2a1a', .3], [74, '#ff5a3a', .6], [26, '#ffe6d8', 1]] : [[150, '#1a8cff', .3], [74, '#49c4ff', .6], [26, '#f0fdff', 1]]) { g.globalAlpha = al * Math.min(1, k * 1.6); g.strokeStyle = col; g.lineWidth = w * k * (calma ? 1 : .85 + Math.random() * .3); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x2, e.y2); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.estela) { const q = g.createLinearGradient(e.x, e.y, e.x2, e.y2); q.addColorStop(0, e.b ? '#ff3a2a00' : '#57d9ff00'); q.addColorStop(1, e.b ? '#ffb09a' : '#dff8ff'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - e.t) * .8; g.strokeStyle = q; g.lineCap = 'round'; g.lineWidth = 62 * (1 - e.t); const k = Math.min(1, e.t * 2.1); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + (e.x2 - e.x) * k, e.y + (e.y2 - e.y) * k); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; continue; }
    if (e.aro) { g.globalAlpha = 1 - e.t; if (e.lleno) { g.fillStyle = e.aro + '33'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); } aro(e.x, e.y, e.r * (.35 + .65 * Math.sqrt(e.t)), e.aro, 8 * (1 - e.t) + 2); } else if (e.orbital) { g.globalAlpha = e.t > .85 ? (1 - e.t) / .15 : 1; sprite(FUEGO[Math.min(7, e.t ** .8 * 8 | 0)], e.x, e.y, e.r * 2.6, null); } else { g.globalAlpha = e.t > .75 ? (1 - e.t) * 4 : 1; sprite(BUM[Math.min(3, e.t * 4 | 0)], e.x, e.y, e.r * (1.3 + e.t * .7), 0); } g.globalAlpha = 1; }
  if (F === 't') sombras(Math.min(.1, (ya - pintado) / 1000));
  pintaNiebla(); g.drawImage(niebla, 0, 0, ANCHO, ALTO); if (tormenta(m)) { g.fillStyle = `rgba(150,110,255,${calma ? .1 : .08 + .06 * Math.sin(ya / 260) * Math.sin(ya / 90)})`; g.fillRect(0, 0, ANCHO, ALTO); }
  for (const u of m.u) if (u.b && u.f === F && u.carga && !u.carga.va) { // por aquí va a pasar su As
    const c = u.carga; g.strokeStyle = `rgba(255,70,50,${calma ? .3 : .22 + .14 * Math.sin(ya / 70)})`; g.lineCap = 'butt'; g.lineWidth = ancho('caza') * 2; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(c.x, c.y); g.stroke(); letra(c.rayo ? '¡Rayo del acorazado!' : '¡Su As carga!', (u.x + c.x) / 2, (u.y + c.y) / 2 - 110, 40, '#ff9a90');
  }
  for (const z of m.misiles) if (z.f === F) { const c = z.b ? '#ff5a4d' : '#ffd76a', k = z.t / 4; g.fillStyle = c + '2b'; g.beginPath(); g.arc(z.x, z.y, z.r, 0, 7); g.fill(); aro(z.x, z.y, z.r, c, 5); aro(z.x, z.y, z.r * k, c, 3); if (k < .3) { const y = z.y - k * 3600, q = g.createLinearGradient(0, y - 1100, 0, y - 290); q.addColorStop(0, c + '00'); q.addColorStop(1, '#fff3dc'); g.fillStyle = q; g.beginPath(); g.moveTo(z.x - 4, y - 1100); g.lineTo(z.x + 4, y - 1100); g.lineTo(z.x + 14, y - 250); g.lineTo(z.x - 14, y - 250); g.fill(); sprite(ORBITAL[z.b], z.x, y - 150, 330, null); // la punta, en y
    } }
  for (const q of m.p) if (q.f === F) letra(ROLES[q.rol].n, q.x, q.y + 132, 30, q.b === 0 ? '#8fe6ff' : q.b === 1 ? '#ff9a90' : '#dfe6f2');
  if (E?.f === F) letra(`${SUCESOS[E.k].n} · ${Math.ceil(E.t)} s`, E.x, E.y < 500 ? E.y + 225 : E.y - 132, 32, '#ffd76a');
  for (const [f, e, x, y, hx, hy, o] of rumbos(m)) if (f === F) { // la orden, a la vista: de la escuadra a su destino
    const c = COLOR[f + e], a = Math.atan2(hy - y, hx - x), d = Math.hypot(hx - x, hy - y); if (d < 90) continue;
    g.globalAlpha = .85; g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'butt'; g.setLineDash([34, 22]); g.lineDashOffset = calma ? 0 : -ya / 14; g.beginPath(); g.moveTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.lineTo(hx - Math.cos(a) * 34, hy - Math.sin(a) * 34); g.stroke(); g.setLineDash([]);
    g.fillStyle = c; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - Math.cos(a - .45) * 52, hy - Math.sin(a - .45) * 52); g.lineTo(hx - Math.cos(a + .45) * 52, hy - Math.sin(a + .45) * 52); g.fill(); g.globalAlpha = 1; if (m.marca[0]?.f !== f) letra(`${ESCUADRAS[f][e]} ${o === 'defender' ? 'defiende' : 'ataca'}`, hx, hy - 34, 32, c);
  }
  for (const z of marcas) if (z.f === F) { const c = z.d ? '#8dffb0' : '#ffd76a'; g.globalAlpha = z.t; aro(z.x, z.y, 40 + 90 * z.t, c, 6); aro(z.x, z.y, 14, c, 6); g.globalAlpha = 1; }
  for (const l of letras) if (l.f === F) { g.globalAlpha = Math.min(1, (1 - l.t) * 3); letra(l.txt, l.x, l.y - l.t * 90, 50 * (l.g || 1) * (l.t < .06 ? 1.6 - l.t * 10 : 1), l.c); g.globalAlpha = 1; }
  const cz = F === 'o' && alCierre(m); if (cz && !cz.presa) { // el aro que se cierra: tocar cuando entra en la banda
    const q = Math.max(0, faltan(cz) - alfa * PASO), ya = q <= CERCO.ya, r = 130 + q * 560, R = 130 + CERCO.ya * 560; g.lineCap = 'butt'; aro(cz.x, cz.y, (R + 130) / 2, ya ? '#ffd76a66' : '#ffffff30', R - 130); aro(cz.x, cz.y, r, ya ? '#fff' : '#ffd76a', ya ? 20 : 12); if (ya) letra('¡YA!', cz.x, cz.y - 70, 100, '#fff');
  }
  for (const c of m.cercos) if (c.f === F && c.t > 0 && !c.presa) letra(`${c.n} dentro`, c.x, c.y + 24, 60 + 20 * avance(c), c.res / c.res0 < .4 ? '#ff8a7a' : '#ffd76a');
  pintaGesto(); if (!$('#panel').hidden) pintaMini();
  pintado = ya;
  if (lejano.length && !calma) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; for (const z of lejano) { const x = z.l < 2 ? z.a * W : z.l === 2 ? 0 : W, y = z.l > 1 ? z.a * H : z.l ? H : 0, r = z.r * W, q = g.createRadialGradient(x, y, 0, x, y, r), v = Math.sin(Math.min(1, z.t * 1.2) * PI) * .34; q.addColorStop(0, z.b ? `rgba(255,120,60,${v})` : `rgba(90,170,255,${v})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; }
  if (destello > .01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,240,214,${destello * .8})`; g.fillRect(0, 0, W, H); }
}
function marcador() {
  for (const [id, b] of [['#nos', 0], ['#coro', 1]]) for (const d of $$(id + ' div')) { const u = viva(m, b, d.dataset.k); d.firstElementChild.style.transform = `scaleX(${u ? u.vida / TIPOS[u.k].vida : 0})`; d.classList.toggle('blindada', !!u && blindada(m, u)); }
  for (const b of $$('#centro nav button')) { const p = linde[b.dataset.f]; if (p) { b.style.setProperty('--p', `${p.parte * 100 | 0}%`); b.title = `${b.textContent}: ${p.parte * 100 | 0}% del mapa es nuestro`; } }
  const A = enAsalto(m, 0) || enAsalto(m, 1), e = $('#asalto'); e.hidden = !A || !!m.fin; if (A) e.textContent = `${m.asalto.b ? 'Último asalto del Coro' : 'Nuestro último asalto'} · ${Math.ceil(m.asalto.fin - m.t)} s`; else if (tema === 'asalto') musica(F);
  const K = m.cadena, l = $('#cadena'), vuela = m.cercos.some(c => !c.b), sg = Math.max(0, K.hasta - m.t); l.hidden = !K.n || !!m.fin; if (K.n) { const t = `Cadena ×${Math.min(CADENA.tope, K.n + 1)}${vuela ? '' : ` · ${Math.ceil(sg)} s`}`; if (l.textContent !== t) l.textContent = t; l.style.setProperty('--p', `${vuela ? 100 : Math.round(sg / CADENA.dura * 100)}%`); }
  $('#reloj').textContent = pausa ? 'En pausa' : (tormenta(m) ? `Tormenta ${Math.ceil(m.ev.t)} s · ` : '') + `${m.t / 60 | 0}:${String(m.t % 60 | 0).padStart(2, '0')}`;
}
function bucle(ya) {
  requestAnimationFrame(bucle); const real = Math.min(.1, (ya - antes) / 1000 || 0); let dt = real; antes = ya; if (!m) return; if (enEscena()) return tic(real);
  if (!pausa) {
    // el misil manda: la cámara baja con él, el tiempo se frena al caer y la música se calla un momento
    const z = m.misiles.find(z => z.f === F && z.t < 1.4); for (const q of m.misiles) { if (q.b && !q.visto) { q.visto = true; if (guiada()) enfoca(q, 5.5); } if (q.t < 1.2 && !q.oido && q.f === F) { q.oido = true; suena('missile', .6, 0); } }
    const cer = m.cercos.filter(c => c.f === F && c.t > 0).sort((a, b) => faltan(a) - faltan(b))[0], queda = cer ? faltan(cer) : 9; if (cer && Math.floor(avance(cer) * 9) !== cer.toc) { cer.toc = Math.floor(avance(cer) * 9); suena('tick', .5, 0, .8 + cer.toc * .13); } // cada vez más agudo
    cam.cerca += ((z || lento > .3 ? calma ? 1 : 1.5 : 1) - cam.cerca) * (1 - Math.exp(-real * (z ? 2.6 : 2))); lento = Math.max(0, lento - real / 1.1); destello *= Math.exp(-real * 4.5);
    dt = real * (lento ? 1 - .85 * Math.min(1, lento * 1.6) : z && z.t < .25 ? .4 : queda < CERCO.toque ? .5 : 1) * (guia?.paso?.id === 'esquivar' ? .35 : 1); const vol = performance.now() < callado ? .02 : .2 + .28 * fuego; for (const a of Object.values(MUS)) if (Math.abs(a.volume - vol) > .005) a.volume += (vol - a.volume) * (1 - Math.exp(-real * (vol < .1 ? 20 : 1.5)));
    for (const z of restos) z.t += dt / 20; restos = restos.filter(z => z.t < 1); for (const z of lejano) z.t += real * 1.7; lejano = lejano.filter(z => z.t < 1); fondo(ya); caidas(ya); sube(real, ya); for (const l of letras) l.t += real / 2.6; letras = letras.filter(l => l.t < 1);
    acum += dt; while (acum >= PASO) { acum -= PASO; for (const u of m.u) { u.px = u.x; u.py = u.y; } paso(m); } sucesos(); for (const e of fx) e.t += dt * e.v; fx = fx.filter(e => e.t < 1); for (const z of marcas) z.t -= dt * .7; marcas = marcas.filter(z => z.t > 0); sacude *= Math.exp(-dt * 6); }
  if (!pausa) ensena(ya); camara(real, ya); dibuja(acum / PASO, ya); marcador();
}
requestAnimationFrame(bucle); addEventListener('pointerdown', () => { if (!m) musica('menu'); }, { once: true });
