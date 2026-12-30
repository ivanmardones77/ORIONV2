// La pantalla grande: tu flota y la partida de cinco sectores. En cada uno, oleadas (torres.js) y luego su nave capital (sim.js). El dibujo común está en mapa.js.
import * as SIM from './sim.js'; import * as TD from './torres.js'; import * as GU from './guerra.js';
import { A, PI, carga, lista, encaja, maneja, menu, hud, pintaNave, pintaCampo, anade, pintaFx } from './mapa.js';
import { camara, pintaGuerra, anadeGuerra, gestos, barra, arma, hudGuerra } from './frente.js';
import { apunta, pintaVisor, anadeVisor, cierra } from './visor.js';
import { enlace } from './enlace.js'; import { pintaQR } from './qr.js';
import { enEscena, foto as fotoDuelo, prepara, listos, escena, pulsa, tic, pideCine, cine } from './duelo.js';
const { NAVES, REFUERZOS, oferta, trasDuelo } = SIM, de = m => m.td ? TD : m.gu ? GU : SIM, orden = (m, o) => de(m).orden(m, o), jefe = n => n ? { n: NAVES[n].n, truco: NAVES[n].truco } : { n: 'El Contraataque', truco: 'Dibuja flechas y todo tu ejército carga. Su silo blinda la muralla: tómalo primero.' }; // el primer sector no acaba en una nave, sino en una guerra
const $ = s => document.querySelector(s), C = $('#lienzo'), g = C.getContext('2d'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- sonido ---------- */
let mudo = false, tema = null; const ult = {};
const MUS = Object.fromEntries(Object.entries({ menu: 'space', lucha: 'fleet', jefe: 'boss', guerra: 'tank', victoria: 'victory', derrota: 'defeat' }).map(([k, n]) => { const a = new Audio(); a.preload = 'none'; a.src = `${A}music/${n}.mp3`; a.loop = !k.endsWith('a') || k === 'lucha'; a.volume = .34; return [k, a]; }));
const musica = k => { tema = k; for (const [n, a] of Object.entries(MUS)) if (n === k && !mudo) a.play().catch(() => {}); else a.pause(); };
const suena = (n, v = .4, tono = 1, cada = 60) => { const t = performance.now(); if (mudo || t - (ult[n] || 0) < cada) return; ult[n] = t; const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = v; a.preservesPitch = false; a.playbackRate = tono; a.play().catch(() => {}); };

/* ---------- partida ---------- */
const CASA = 'mando_fuego', lee = () => { try { return JSON.parse(localStorage.getItem(CASA)) || {}; } catch { return {}; } }, guarda = d => { try { localStorage.setItem(CASA, JSON.stringify(d)); } catch { /* sin almacenamiento, no se guarda */ } };
let V = null, m = null, f = null, pausa = false, pan = null, fx = [], cola = [], golpe = 0, quieto = 0, herida = 0, partida = 0, embiste = 0, lento = 0, seguidas = 0, ultBaja = 0, antes = 0, nuevo = true, sinMando = true, blanco = false, red = { moviles: 0, url: '' }, T = null, marco = null, W = 0, H = 0, lado = 0, llega = 0;
const nueva = dif => { V = { dif, n: 0, ref: [], torres: [], vida: 100, t: 0, racha: 0, perfectos: 0, golpes: 0 }; };
let radioT; const radio = txt => { const r = $('#radio'); r.querySelector('span').textContent = txt; delete r.dataset.off; clearTimeout(radioT); radioT = setTimeout(() => { r.dataset.off = ''; }, 5000); suena('radio', .3); };

// una pantalla de menú: la misma sale en el móvil, con los mismos botones
let vez = 0; function pantalla(p) {
  pan = { ...p, id: ++vez }; const e = $('#menu'); e.style.setProperty('--f', `url(${A}${p.f || 'mando_art/menu.webp'})`); e.querySelector('h1 small').textContent = p.s; e.querySelector('h1 span').textContent = p.t; e.querySelector('p').textContent = p.x;
  $('#ops').replaceChildren(...p.o.map((o, i) => { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.className = i ? '' : 'va'; b.textContent = o.n; s.textContent = o.s || ''; b.append(s); b.onclick = () => elige(i); return b; }));
  e.hidden = false; for (const x of ['#alto', '#bEsc', '#pie', '#mandos', '#bSal']) $(x).hidden = true; $('#grito').textContent = ''; $('#ops button')?.focus({ preventScroll: true }); envia(true);
}
function elige(i) { const o = pan?.o[i]; if (!o) return; suena('ok'); pan = null; $('#menu').hidden = true; o.f(); }
function inicio() {
  const d = lee(), o = [{ n: 'Empezar', s: 'Normal: cinco sectores', f: () => arranca(1) }, { n: 'Fácil', s: 'Más tiempo para responder', f: () => arranca(0) }, { n: 'Difícil', s: 'No perdona', f: () => arranca(2) }];
  if ((d.V?.n > 0 || d.V?.jefe) && NAVES[d.V.n]) o.unshift({ n: 'Continuar', s: `Sector ${d.V.n + 1} de 5${d.V.jefe ? ' · ' + jefe(d.V.n).n : ''}`, f: () => { V = d.V; V.jefe ? combate() : sector(); } });
  m = f = null; musica('menu'); pantalla({ s: 'ORION 3', t: 'Alto Mando', x: 'El Coro ha cerrado el corredor a la Tierra en cinco sectores. Levanta tus torres, dispara con ellas y revienta la nave capital que cierra cada uno.', o });
}
function arranca(dif) { nueva(dif); if (!cine('apertura', 'Alto Mando', sector)) sector(); }
function sector() { V.jefe = false; V.torres = []; empieza(TD, `Sector ${V.n + 1} de 5`, ['Órbita', 'Nebulosa', 'Anillo', 'Pinza', 'La puerta'][V.n], TD.TRUCOS[V.n]); }
function combate() { V.jefe = true; const J = jefe(V.n); empieza(V.n ? SIM : GU, V.n ? 'Nave capital' : 'Ahora atacas tú', J.n, J.truco); }
function empieza(R, sobre, titulo, truco) {
  m = R.crea({ n: V.n, dif: V.dif, ref: V.ref, vida: V.vida, torres: V.torres, semilla: Date.now() }); f = R.foto(m); menu.i = -1; fx = []; golpe = quieto = herida = partida = embiste = lento = 0; pausa = false; llega = 1; guarda({ ...lee(), V }); if (NAVES[V.n].as) prepara('duelo'); if (!V.n) pideCine('asalto'); if (V.n === 4) pideCine('caida', 'victoria'); pideCine('derrota');
  for (const x of ['#alto', '#bEsc', '#pie']) $(x).hidden = false; $('#mandos').hidden = !m.gu; $('#bSal').hidden = true; document.body.classList.remove('cabina'); cierra(); document.body.classList.toggle('guerra', !!m.gu); mide(); musica(m.td ? 'lucha' : m.gu ? 'guerra' : 'jefe'); suena(m.td ? 'radio' : 'bossWarn', .45);
  const c = $('#cartel'), s = document.createElement('small'), p = document.createElement('p'); s.textContent = sobre; p.textContent = truco; c.replaceChildren(s, titulo, p); delete c.dataset.off; setTimeout(() => { c.dataset.off = ''; }, m.td ? 3400 : m.gu ? 2200 : 2600); botones();
}
const ESPERA = new Set(); const tras = (s, fn) => { const x = { s, fn }; ESPERA.add(x); }; // cuenta con el reloj del bucle, para que la pausa también lo pare
const suma = () => { V.t += m.t; V.racha = Math.max(V.racha, m.mejor); V.perfectos += m.perfectos; V.golpes += m.golpes; }; // las caídas seguidas cuentan para ofrecer ayuda
function alJefe() { suma(); V.vida = Math.min(100, Math.round(m.vida) + 15); V.torres = TD.reserva(m); if (V.n || !cine('asalto', 'El Contraataque', combate)) combate(); }
function gana() {
  suma(); V.caidas = 0; V.jefe = false; V.torres = []; const taller = V.ref.includes('taller') ? 30 : 0; V.vida = Math.min(100, Math.round(m.vida + 40 + taller)); V.n++;
  if (V.n >= NAVES.length) { const fin = () => { const d = lee(), t = Math.round(V.t), r = !d.mejor || t < d.mejor; guarda({ mejor: r ? t : d.mejor }); musica('victoria'); pantalla({ s: 'El corredor está abierto', t: 'Victoria', f: 'mando_art/victoria.webp', x: `Tiempo de combate: ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}${r ? ' · ¡tu mejor marca!' : ''}\nDisparos perfectos: ${V.perfectos} · Mejor racha: ${V.racha} · Impactos recibidos: ${V.golpes}`, o: [{ n: 'Otra campaña', s: 'Vuelve al principio', f: inicio }] }); }; return cine('caida', '¡Núcleo roto!', () => cine('victoria', 'Victoria', fin) || fin()) || fin(); }
  guarda({ ...lee(), V }); musica('menu'); const k = V.n - 1;
  pantalla({ s: k ? `${NAVES[k].n} destruida` : 'Fortaleza destruida', t: 'Refuerzos', f: 'v91_assets/bridge.webp', x: `Quedan ${NAVES.length - V.n} sectores. La flota está al ${V.vida}%. Elige quién se une a ti.`, o: oferta(V.ref, V.n).map(r => ({ n: REFUERZOS[r].n, s: REFUERZOS[r].s, f: () => { V.ref.push(r); if (r === 'taller') V.vida = 100; sector(); } })) });
}
function pierde() { V.caidas = (V.caidas || 0) + 1; const otra = m.td ? sector : combate, ayuda = V.caidas < 2 ? [] : [{ n: 'Pedir ayuda', s: 'Se te unen dos fragatas y los artilleros veteranos', f: () => { V.caidas = 0; V.ref.push('fragatas', 'artilleros'); otra(); } }], fin = () => { musica('derrota'); V.vida = 100; guarda({ ...lee(), V }); pantalla({ s: m.td ? `Sector ${V.n + 1} · oleada ${m.ola} de 3` : m.gu ? 'La base ha caído' : `${NAVES[V.n].n} al ${Math.round(m.nucleo / m.nucleoMax * 100)}%`, t: m.epica ? 'Caíste luchando' : 'Flota perdida', f: 'mando_art/derrota.webp', x: m.td ? TD.TRUCOS[V.n] : jefe(V.n).truco, o: [...ayuda, m.td ? { n: 'Otra vez', s: 'El mismo sector, con la flota entera', f: sector } : { n: 'Otra vez', s: m.gu ? 'El contraataque, con tus torres' : 'Contra la misma nave, con tus torres', f: combate }, ...(m.td ? [] : [{ n: 'Rehacer el sector', s: 'Vuelve a colocar las torres', f: sector }]), { n: 'Dejarlo aquí', s: 'Tu campaña queda guardada', f: inicio }] }); }; if (!cine('derrota', 'Hemos caído', fin)) fin(); }

/* ---------- lo que pasa en la batalla ---------- */
const SON = { mando: e => e.tipo === 'freno' ? ['emp', .6, 1.3] : e.tipo === 'canon' ? ['explodeBig', .65] : ['gun', .7, .9], muere: e => e.b === 3 || e.b === 5 ? ['explodeBig', .7] : ['explode', .24, .85 + Math.min(14, seguidas) * .07], cadena: e => ['charged', .5, .9 + e.n * .13], quiebra: () => ['parry', .7], salva: () => ['klaxon', .5, 1.4], ola: () => ['klaxon', .45], tocada: () => ['hit', .6], pone: e => [e.niv ? 'power' : 'module', .5], hecha: () => ['achievement', .5], apoyo: () => ['gun', .25, 1.2], aviso: e => e.tipo === 'canon' ? ['lock', .5] : e.tipo === 'rayo' ? ['bossWarn', .5] : ['missile', .4], amago: () => ['lock', .6, 1.3], roto: () => ['explodeBig', .6], derribo: () => ['explode', .35, 1.3], dano: () => ['hit', .6, .8], bloqueo: e => e.justo ? ['parry', .7] : ['land', .5], sobrecarga: () => ['emp', .5], vira: () => ['dash', .45], abierto: () => ['spot', .45], escudo: () => ['servo', .3], rayo: () => ['boost', .6, .6], remate: () => ['klaxon', .5], sinEscudo: () => ['emp', .4, 1.4], lanza: () => ['missile', .5], furia: () => ['bossWarn', .5, .8],
  entra: e => e.fin ? ['klaxon', .8, .8] : ['module', .6, .8], sale: e => e.por === 'resiste' ? ['achievement', .7] : ['module', .5, 1.2], cargada: () => ['power', .5], tira: () => ['missile', .35, 1.3], tirada: () => ['explode', .3, 1.6], cabina: () => ['hit', .7, .8], para: () => ['land', .5], devuelta: () => ['parry', .7],
  cae: () => ['explode', .22, .7 + Math.random() * .5, 90], orbital: e => ['explodeBig', e.perfecto ? .75 : .45, 1.1], flecha: () => ['dash', .5, .8], columna: () => ['module', .4], lote: e => e.b ? null : ['servo', .25], toma: e => e.b ? ['hit', .5] : ['achievement', .45], pinza: () => ['charged', .6], roja: () => ['lock', .35, .8], lista: () => ['power', .6], lanzada: () => ['missile', .6, .7], alarma: () => ['klaxon', .6], estalla: () => ['explodeBig', .95, .55, 0], cruje: () => ['explodeBig', .75, .8], asalto: () => ['klaxon', .5, 1.3], cayendo: () => ['boost', .6, .7], aterriza: () => ['explodeBig', .9, .7, 0], tajo: () => ['saber', .35], despega: () => ['boost', .45] };
const DICE = { quiebra: '¡Escudo abajo! Rematadlo.', salva: '¡Fuego todas las torres!', tocada: 'Han inutilizado una torre. Vuelve en unos segundos.', hecha: 'Nave capital en camino. Replegad las torres.', furia: 'No le quedan armas. ¡Al núcleo, con todo!', remate: 'Toda la flota espera tu orden.', sobrecarga: 'Demasiado. Suelta en cuanto se ponga blanco.', sinEscudo: 'Sin escudo. Dale un respiro.', lista: 'Superarma cargada. Tú eliges dónde.', aterriza: 'ORION en tierra. ¡Seguidla!', asalto: 'Han caído sus torretas. ¡Todos al núcleo!', pinza: 'Los tenemos rodeados.' };
function vive(e) {
  if (m.gu) { anadeGuerra(fx, e, f); if (e.k === 'toma' && e.i === 1 && !e.b) radio('Su silo es nuestro. La muralla ya no aguanta.'); if (['estalla', 'aterriza', 'cruje'].includes(e.k) || (e.k === 'fin')) { golpe = 1; if (!calma) { quieto = .09; if (e.k !== 'cruje' || e.prim) lento = e.k === 'fin' ? 2.6 : .7; } } else if (e.k === 'orbital') golpe = Math.max(golpe, e.perfecto ? .9 : .5); else if (e.k === 'asalto') { musica('jefe'); if (!calma) lento = 1.3; } }
  if (e.k === 'fuego') { suena(e.perfecto ? 'explodeBig' : 'gun', e.perfecto ? .7 : .5, e.rebota ? 1.6 : 1, 0); if (e.perfecto) suena('gun', .6, .7, 0); nuevo = false; golpe = Math.max(golpe, e.rebota ? .2 : e.perfecto ? 1 : .45); if (e.perfecto && !calma) quieto = .07; if (e.final) { embiste = .001; quieto = .25; } }
  if (e.k === 'muere') { seguidas = m.t - ultBaja < 1.3 ? seguidas + 1 : 0; ultBaja = m.t; if (e.ult && !calma) lento = .8; } if (e.k === 'salva') { golpe = 1; herida = 0; if (!calma) quieto = .16; } if (e.k === 'quiebra' && !calma) quieto = .1;
  if (e.k === 'mando') { sinMando = false; if (e.perfecto && !calma) quieto = .05; } if (e.k === 'hecha') tras(2.2, alJefe); const s = SON[e.k]?.(e); if (s) suena(...s); if (DICE[e.k]) radio(DICE[e.k]);
  if (['entra', 'sale'].includes(e.k)) { menu.i = -1; $('#bSal').hidden = e.k === 'sale' || !!e.fin; if (e.fin) { golpe = 1; herida = 1; musica('jefe'); radio('La flota se hunde. ¡Eres su última torreta!'); if (!calma) { quieto = .2; lento = 1; } } if (e.por === 'resiste') { golpe = 1; herida = 0; musica('lucha'); radio('¡Lo has conseguido! La flota sigue en pie.'); if (!calma) lento = .9; } document.body.classList.toggle('cabina', e.k === 'entra'); if (e.k === 'sale') cierra(); if (e.k === 'entra') sinMando = false; } if (e.k === 'cabina') { herida = Math.max(herida, .7); if (!calma) quieto = e.d > 20 ? .09 : .05; } if (e.k === 'devuelta' && !calma) lento = .35;
  anadeVisor(e); if (e.k === 'dano') { herida = 1; if (!calma) quieto = .06; } if (e.k === 'roto' && !calma) quieto = .1;
  if (e.k === 'duelo') { if (listos()) escena({ qt: 4.2, dura: V.n > 2 ? 1 : 1.35, cambia: x => suena({ entra: 'lock', pide: 'bossWarn', gana: 'achievement', pierde: 'hit' }[x], .5), fin: b => trasDuelo(m, b) }); else trasDuelo(m, true); }
  if (e.k === 'fin') { if (e.gana) { musica(null); tras(3.4, gana); } else tras(1.6, pierde); }
  if (!f.cab) anade(fx, e, f, bocas()); if (!['abierto', 'lanza', 'calma', 'corta', 'lote'].includes(e.k)) cola.push(e);
}
const obedece = o => { if (!o || typeof o !== 'object') return; if (o.t === 'op') { if (pan && o.id === pan.id) elige(o.i); } else if (o.t === 'duelo') pulsa(Math.sign(o.l) || 0); else if (o.t === 'pausa') $('#bPau').click(); else if (m && !pausa && !enEscena()) orden(m, o); };

/* ---------- móvil ---------- */
let pideMovil = location.hash === '#movil', enviado = 0; // desde el menú de ORION, «Conexión móvil»: el QR sale en cuanto se sabe la dirección
const hilo = enlace('pc', obedece, r => { if (r.relevo) { pausa = true; return radio('Has abierto Alto Mando en otra ventana. El móvil obedece ahora a esa.'); } if (r.moviles > red.moviles) { $('#conecta').hidden = true; suena('achievement', .4); envia(true); } red = r; botones(); if (pideMovil) { pideMovil = false; if (!r.moviles) conecta(); } });
if (hilo.invitado()) hilo.invita(); // la página se ha recargado con un móvil ya emparejado
function envia(ya) { // 25 veces por segundo; los avisos esperan si la red va llena
  const t = performance.now(); if (!red.moviles || (!ya && t - enviado < 40) || !hilo.libre()) return; enviado = t; const q = cola; cola = [];
  hilo.manda({ pan: pan && { id: pan.id, s: pan.s, t: pan.t, x: pan.x, o: pan.o.map(o => [o.n, o.s]) }, f: pan ? null : f, due: fotoDuelo(), pa: pausa ? 1 : 0, nu: primeriza() ? 1 : 0, av: q }).then(ok => { if (ok === false) cola = [...q, ...cola].slice(-40); });
}
const primeriza = () => m && (m.td ? sinMando : nuevo || (V.n === 0 && m.t < 14));
const WEB = 'https://ivanmardones77.github.io/ORIONV2/mando/';
function conecta() {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname), url = red.url || new URL('movil.html#' + hilo.invita(), local ? WEB : location.href).href, e = $('#conecta'), p = e.querySelector('p'), b = document.createElement('b'); if (m && !pan) { pausa = true; botones(); }
  pintaQR(e.querySelector('canvas'), url); b.textContent = url; p.replaceChildren('Abre la cámara del móvil y apunta al código. Ten los dos en la misma red wifi. También puedes escribir la dirección: ', b); e.hidden = false; e.querySelector('button').focus();
}
$('#conectar').onclick = $('#bMov').onclick = conecta; $('#conecta button').onclick = () => { $('#conecta').hidden = true; };
const botones = () => { $('#bPau').textContent = pausa ? 'Seguir' : 'Pausa'; $('#bSon').textContent = mudo ? 'Sin sonido' : 'Sonido'; $('#conectar').firstChild.textContent = red.moviles ? 'Móvil conectado' : 'Conectar el móvil'; $('#bMov').hidden = red.moviles > 0; };
$('#bPau').onclick = () => { pausa = !pausa; botones(); envia(true); }; $('#bSon').onclick = () => { mudo = !mudo; musica(tema); botones(); };

/* ---------- mandos aquí ---------- */
const escudo = v => m && !pausa && !enEscena() && orden(m, { t: 'escudo', v });
const aqui = () => m && f && !pausa && !pan && T && { T, f }; maneja(C, aqui, o => orden(m, o)); gestos(C, aqui, o => orden(m, o)); const mira = apunta(C, aqui, o => orden(m, o)); $('#bSal').onclick = () => m && orden(m, { t: 'fuera' }); barra($('#mandos'), o => aqui() && orden(m, o));
const B = $('#bEsc'); B.onpointerdown = e => { B.setPointerCapture(e.pointerId); escudo(1); }; B.onpointerup = B.onpointercancel = () => escudo(0); B.oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => { if (!m || pan || e.repeat || e.ctrlKey || e.metaKey || !$('#conecta').hidden) return; if (e.code === 'Space') { e.preventDefault(); escudo(1); } else if (['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'].includes(e.code)) orden(m, { t: 'vira', l: 1 }); else if (['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD'].includes(e.code)) orden(m, { t: 'vira', l: -1 }); else if (e.code === 'Escape' || e.code === 'KeyP') $('#bPau').click(); else if (m.td && e.code === 'KeyE' && !pausa) { if (m.man) orden(m, { t: 'fuera' }); else { const l = m.torres.flatMap((T, i) => T && !(T.rota > 0) && m.pod >= 1 ? [i] : []).sort((a, b) => m.torres[b].niv - m.torres[a].niv), i = m.torres[menu.i] ? menu.i : l[0]; if (i !== undefined) orden(m, { t: 'dentro', i }); } } else if (m.gu && !pausa) { const k = GU.CLASES[['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)]; if (k) orden(m, { t: 'columna', k }); else if (e.code === 'KeyQ') arma('super'); else if (e.code === 'KeyE') arma('orion'); } });
addEventListener('keyup', e => { if (e.code === 'Space') { if (m && !pan) e.preventDefault(); escudo(0); } });

/* ---------- dibujo ---------- */
const NOS = { insignia: [carga('mando_art/acorazado-orion.webp'), 560, 228, 0], crucero: [carga('v114_art/command.webp'), 250, 121, PI / 2], fragata: [carga('v114_art/frigate.webp'), 165, 126, PI / 2], caza: [carga('v114_art/mara.webp'), 86, 80, PI / 2], medica: [carga('v114_art/medical.webp'), 190, 132, PI / 2], as: [carga('v114_art/hero.webp'), 100, 92, PI / 2] };
const CIELO = ['v158/sky-orbit.jpg', 'v158/sky-nebula.jpg', 'v158/sky-orbit.jpg', 'v158/sky-nebula.jpg', 'v158/sky-orbit.jpg'].map(carga), BURBUJA = carga('v80_assets/shield-bubble.webp');
const POLVO = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .3 + Math.random()]);
// [nave, u, v]: tu flota crece con los refuerzos
function flota() {
  const r = V?.ref || [], l = [['insignia', 1130, 0], ['fragata', 960, -270], ['fragata', 960, 270], ['caza', 850, -150], ['caza', 850, 150], ['caza', 905, -390], ['caza', 905, 390], ['as', 815, 0]]; let k = 0;
  for (const x of r) { if (x === 'fragatas') l.push(['fragata', 1120 + k * 30, -380 + k * 20], ['fragata', 1120 + k++ * 30, 380 - k * 20]); if (x === 'escolta') l.push(['caza', 790, -260], ['caza', 790, 260]); if (x === 'taller') l.push(['medica', 1300, 240]); if (x === 'artilleros') l.push(['crucero', 1010, -140]); if (x === 'escudo') l.push(['crucero', 1010, 140]); if (x === 'temple') l.push(['caza', 760, 90], ['caza', 760, -90]); } return l;
}
const bocas = () => flota().map(([k, u, v]) => [u - NOS[k][1] * .45, v + lado]);
function mide() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; C.width = W * d; C.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); const pie = H > W * 1.05; marco = pie ? { arriba: 104, abajo: 96, td: m?.td, guerra: { arriba: 92, abajo: 172 } } : { arriba: 56, abajo: 20, flota: m?.td || m?.gu ? 300 : 430, td: m?.td, guerra: H < 500 ? { arriba: 40, abajo: 82 } : { arriba: 62, abajo: 106 } }; T = encaja(W, H, m?.n || 0, marco); }
addEventListener('resize', mide);
function fondo(t, n) {
  const i = CIELO[n], k = Math.max(W / (i.naturalWidth || 1), H / (i.naturalHeight || 1)) * 1.12; if (lista(i)) g.drawImage(i, (W - i.naturalWidth * k) / 2 + Math.sin(t * .03) * W * .04, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); else { g.fillStyle = '#050813'; g.fillRect(0, 0, W, H); }
  g.fillStyle = 'rgba(5,8,19,.34)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#dff4ff'; for (const [x, y, z] of POLVO) { const q = (x + t * .05 * z * (T.pie ? 0 : -1) + 9) % 1, w = (y + (T.pie ? t * .05 * z : 0)) % 1; g.globalAlpha = .16 * z; g.lineWidth = z; g.beginPath(); g.moveTo(q * W, w * H); g.lineTo(q * W + (T.pie ? 0 : 16 * z), w * H + (T.pie ? 16 * z : 0)); g.stroke(); } g.globalAlpha = 1;
}
function nuestros(t) {
  const c = f.c ? Math.min(1, f.c.t / 1.1) : 0, avanza = embiste ? Math.pow(Math.max(0, embiste - .35), 2) * 1500 : 0;
  g.save(); g.translate(T.cx, T.cy); g.rotate(T.ang); g.scale(T.s, T.s);
  flota().forEach(([k, u, v], i) => {
    const [img, L, A2, gi] = NOS[k]; if (!lista(img)) return; const x = u - avanza * (1 + i % 3 * .2) + (1 - Math.min(1, (m?.t || 0) / 1.4)) * 700, y = v + lado + Math.sin(t * .9 + i * 1.7) * 9; g.save(); g.translate(x, y); g.rotate(PI + (lado ? -Math.sign(lado) * Math.min(.12, Math.abs(lado) / 1600) : 0));
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(90,190,255,.55)'; g.beginPath(); g.ellipse(-L * .5, 0, L * (.16 + Math.random() * .05 + (embiste ? .3 : 0)), A2 * .12, 0, 0, PI * 2); g.fill(); g.globalCompositeOperation = 'source-over';
    g.save(); g.rotate(gi); gi ? g.drawImage(img, -A2 / 2, -L / 2, A2, L) : g.drawImage(img, -L / 2, -A2 / 2, L, A2); g.restore();
    if (c) { g.globalCompositeOperation = 'lighter'; const r = (k === 'insignia' ? 95 : 45) * c * (1 + Math.random() * .2), q = g.createRadialGradient(L * .47, 0, 0, L * .47, 0, r); q.addColorStop(0, c >= 1 ? '#fff' : 'rgba(150,230,255,.95)'); q.addColorStop(1, 'rgba(40,140,255,0)'); g.fillStyle = q; g.fillRect(L * .47 - r, -r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }
    g.restore();
  });
  if (f.es && lista(BURBUJA)) { g.globalAlpha = .55 + Math.sin(t * 12) * .08; g.drawImage(BURBUJA, 700, lado - 500, 820, 1000); g.globalAlpha = 1; }
  g.restore();
}
function cuadro(ms) {
  requestAnimationFrame(cuadro); const dt = Math.min(.05, (ms - antes) / 1000); antes = ms; const t = ms / 1000;
  if (enEscena()) { tic(dt); return envia(); } if (!m || !f) return envia();
  const despacio = lento > 0 && !m.carga && !pausa, dv = despacio ? dt * .22 : dt; lento -= dt; // el último de la oleada cae a cámara lenta, salvo que estés cargando
  if (!pausa) {
    quieto -= dt; if (quieto <= 0) { for (let r = dv; r > 0; r -= 1 / 60) de(m).paso(m, Math.min(r, 1 / 60)); if (embiste) { embiste += dt; if (embiste > 1.1) { if (!partida) { suena('explodeBig', .9, .6, 0); golpe = 1; for (let i = 0; i < 26; i++) fx.push({ k: 'bum', u: (Math.random() - .5) * 900, v: (Math.random() - .5) * 340, t: 0, tam: 150 + Math.random() * 190, d: i * .07 }); fx.push({ k: 'onda', u: 0, v: 0, t: 0, tam: 1700 }); } partida += dt; } } }
    f = de(m).foto(m); const l = m.ev; m.ev = []; for (const e of l) vive(e); if (f.c && f.c.t >= 1.1 && !blanco) { blanco = true; suena('charged', .5); } else if (!f.c) blanco = false;
    for (const x of [...ESPERA]) if ((x.s -= dt) <= 0) { ESPERA.delete(x); x.fn(); } if (pan || enEscena()) return envia();
    golpe = Math.max(0, golpe - dt * 4); herida = Math.max(0, herida - dt * 2); lado += ((f.vi || 0) * 330 - lado) * Math.min(1, dt * 11); llega = Math.max(0, llega - dt * .55);
  }
  if (f.cab) { mira(); const n = pintaVisor(g, W, H, f, t, pausa ? 0 : dv); if (n) { const k = f.to[f.cab[0]][0]; suena(...[['gun', .22, 1.5, 70], ['explodeBig', .5, 1.2, 0], ['emp', .12, 1.8, 240]][k]); if (k === 1 && !calma) quieto = Math.max(quieto, .03); } if (golpe > 0) golpe = 0; hud(f, false, pausa ? ['Pausa', 'Pulsa Seguir'] : null); $('#herida').style.opacity = herida * .8; return envia(); }
  if (m.gu) { T = camara(W, H, marco, f, pausa ? 0 : dt); MUS[tema === 'jefe' ? 'jefe' : 'guerra'].volume = .2 + Math.min(.3, f.u.filter(x => x[5]).length * .02); } fondo(t, m.n); g.save(); if (herida > .3 && !calma) g.translate((Math.random() - .5) * 26 * herida, (Math.random() - .5) * 26 * herida); if (!m.gu && (!T.pie || embiste)) nuestros(t); if (m.gu) { if (golpe > .3 && !calma) g.translate((Math.random() - .5) * 22 * golpe, (Math.random() - .5) * 22 * golpe); pintaGuerra(g, T, f, t, pausa ? 0 : dv); } else if (m.td) pintaCampo(g, T, f, t, fx); else pintaNave(g, T, f, t, { golpe, du: -llega * llega * 1500, partida }); if (golpe > .6 && m.td && !calma) g.translate((Math.random() - .5) * 16 * golpe, (Math.random() - .5) * 16 * golpe); pintaFx(g, T, fx, pausa ? 0 : dv); g.restore(); (m.gu ? (a, b, c) => hudGuerra(a, c) : hud)(f, primeriza(), pausa ? ['Pausa', red.moviles ? 'Pulsa Seguir, aquí o en el móvil' : 'Pulsa Seguir'] : !m.td && !m.gu && m.t < 2.6 ? [''] : null); $('#herida').style.opacity = herida * .8; envia();
}
if (/^(localhost|127\.)/.test(location.hostname)) window.__mando = { m: () => m, f: () => f, pan: () => pan, ve: (n, ref = [], td = false, torres = [[0, 2], [1, 2], [1, 1], [2, 1], [0, 1]]) => { V.n = n; V.ref = ref; V.torres = torres; td ? sector() : combate(); }, cosa: () => T }; // para las pruebas
if (matchMedia('(pointer:coarse)').matches) $('#bEsc small').textContent = 'Mantén pulsado';
mide(); pideCine('apertura'); inicio(); requestAnimationFrame(cuadro);
