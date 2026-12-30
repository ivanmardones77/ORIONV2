// El móvil: el mapa de ataque llena la pantalla y se manda tocándolo. La batalla vive en el PC; aquí llegan fotos y salen órdenes.
import { LINEA } from './sim.js';
import { A, encaja, maneja, menu, hud, pintaNave, pintaCampo, anade, pintaFx } from './mapa.js';
import { camara, pintaGuerra, anadeGuerra, gestos, barra, hudGuerra } from './frente.js';
import { apunta, pintaVisor, anadeVisor, cierra } from './visor.js';
import { enlace } from './enlace.js';
const $ = s => document.querySelector(s), C = $('#lienzo'), g = C.getContext('2d'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const suena = (n, v = .4) => { const a = new Audio(`${A}sfx/${n}.mp3`); a.volume = v; a.play().catch(() => {}); };
let F = null, llego = 0, mano = null, pan = null, pausa = 0, nuevo = 0, toma = false, pc = true, escena = '', fx = [], golpe = 0, herida = 0, T = null, marco = null, W = 0, H = 0, antes = 0, blanco = false, ultima = 0, mudo = 0;

const red = enlace('movil', recibe, r => { if (r.corte) pc = false; else if ('pc' in r) pc = r.pc; if (!pc) F = pan = null; capa(); });
const lista = q => q && !q[4] && !q[5]; // torre que puede disparar ya
const manda = o => { // lo que se nota en la mano, sin esperar a la red
  if (o.t === 'mira') return red.manda(o); if (o.t === 'dentro' || o.t === 'fuera') { mano = null; vibra([30, 30, 60]); return red.manda(o); }
  if (F?.gu) { if (o.t === 'carga') { mano = { u: o.u, v: o.v, s: o.s, t: performance.now() }; vibra(o.s ? [30, 30, 30] : 15); } else if (o.t === 'fuego') { if (mano) vibra(o.q > 1.05 ? [70, 30, 120] : 45); mano = null; } else if (o.t === 'suelta') mano = null; else if (o.t === 'flecha') vibra([25, 25, 60]); else if (o.t === 'columna') vibra(30); else if (o.t === 'escudo' && o.v) { mano = null; vibra(30); } }
  else if (o.t === 'carga') { if (F?.at || (F?.td && !lista(F.to[o.p]))) return vibra(F.to?.[o.p] ? 60 : 0); mano = { p: o.p, t: performance.now() }; if (o.p >= 0) ultima = o.p; vibra(15); } else if (o.t === 'fuego') { if (!mano) return; mano = null; vibra(o.q > 1.05 ? [70, 30, 120] : 45); } else if (o.t === 'suelta') mano = null; else if (o.t === 'toca') { vibra(25); if (F) { F.mi = F.mi.filter(x => x[0] !== o.id); if (F.td) F.b = F.b.filter(x => x[0] !== o.id); } } else if (o.t === 'pon' || o.t === 'mejora') vibra([20, 40, 60]); else if (o.t === 'vira') { mano = null; vibra(40); } else if (o.t === 'escudo' && o.v) { mano = null; vibra(30); }
  red.manda(o);
};
function recibe(m) {
  pc = true; const clase = F => F.n + '' + F.td + F.gu, habia = F && clase(F); pan = m.pan || null; pausa = m.pa; nuevo = m.nu; F = m.f || null; llego = performance.now(); if (F && clase(F) !== habia) { mide(); fx = []; menu.i = -1; }
  if (F) for (const e of m.av || []) { if (F.gu) { anadeGuerra(fx, e, F); guerra(e); } anadeVisor(e); if (e.k === 'entra' && e.fin) { vibra([120, 60, 120, 60, 400]); suena('klaxon', .6); } else if (e.k === 'sale') { mano = null; vibra(e.por === 'resiste' ? [80, 40, 80, 40, 300] : [30, 30, 60]); if (e.por === 'resiste') suena('achievement', .6); } else if (e.k === 'cargada') { vibra([30, 40, 90]); suena('power', .4); } if (e.k === 'cabina') { herida = Math.max(herida, .7); vibra([120, 40, 80]); suena('hit', .5); } else if (e.k === 'devuelta') { vibra([30, 30, 160]); suena('parry', .5); } else if (e.k === 'muere' && e.w) vibra(e.b === 3 || e.b === 5 ? [60, 30, 140] : 22); if (!F.cab) anade(fx, e, F, BOCAS); if (e.k === 'mando') m.av.some(x => x.k === 'salva' || x.k === 'quiebra') || vibra({ rafaga: [18, 22, 18, 22, 18, 22, 18], canon: e.perfecto ? [30, 20, 170] : 90, freno: [12, 12, 12, 12, 12, 12, 12, 12, 60] }[e.tipo]); else if (e.k === 'cadena') suena('charged', .4); else if (e.k === 'salva') vibra([60, 40, 60, 40, 60, 40, 260]); else if (e.k === 'quiebra') vibra([30, 30, 140]); else if (e.k === 'tocada') { vibra([90, 40, 90]); suena('hit', .4); } else if (e.k === 'ola') { vibra([60, 60, 60]); suena('klaxon', .3); } if (e.k === 'fuego') golpe = Math.max(golpe, e.perfecto ? 1 : .4); if (e.k === 'dano') { herida = 1; vibra([140, 50, 140]); suena('hit', .5); } else if (e.k === 'aviso') { vibra(e.tipo === 'rayo' ? [60, 40, 60, 40, 60] : 35); suena(e.tipo === 'rayo' ? 'bossWarn' : 'lock', .35); } else if (e.k === 'bloqueo') { vibra(e.justo ? [30, 30, 160] : 50); suena(e.justo ? 'parry' : 'land', .5); } else if (e.k === 'roto') { vibra([60, 30, 60, 30, 200]); suena('explodeBig', .5); } else if (e.k === 'sobrecarga') { mano = null; vibra(300); } else if (e.k === 'remate') vibra([80, 60, 80, 60, 300]); }
  if (!F?.cab) cierra(); document.body.classList.toggle('cabina', !!F?.cab);
  if (F && F.fa !== 'lucha' && F.fa !== 'remate') mano = null; capa(); duelo(m.due);
}
const guerra = e => { const [v, s] = { orbital: [e.perfecto ? [30, 20, 170] : 80, 0], estalla: [[260, 60, 200], 'explodeBig'], alarma: [[90, 60, 90, 60, 90], 'klaxon'], lista: [[40, 40, 120], 'power'], toma: [e.b ? [90, 40, 90] : [30, 30, 90], e.b ? 'hit' : 'achievement'], cruje: [[60, 30, 220], 'explodeBig'], aterriza: [[300, 50, 120], 'explodeBig'], tajo: [35, 0], pinza: [[40, 40, 40, 40, 160], 'charged'], asalto: [[80, 60, 80, 60, 300], 'klaxon'], fin: [e.gana ? [100, 50, 100, 50, 400] : 500, 0] }[e.k] || []; if (v) vibra(v); if (s) suena(s, .45); if (['estalla', 'aterriza', 'cruje', 'fin'].includes(e.k)) golpe = 1; };
const BOCAS = [-260, -130, 0, 130, 260].map(v => [LINEA + 330, v]);

/* ---------- menús: los mismos botones que en el PC ---------- */
let visto = null; function capa() {
  const e = $('#menu'), k = !pc ? 'corte' : !toma ? 'toma' : pan ? pan.id : F ? '' : 'espera'; for (const x of ['#alto', '#bEsc', '#bPau']) $(x).hidden = !!k || !F; $('#mandos').hidden = !!k || !F?.gu; $('#bSal').hidden = !!k || !F?.cab || !!F.cab[8]; document.body.classList.toggle('guerra', !!F?.gu); $('#bBrazo').hidden = !!k || !F || !!F.gu || !puedeBrazo || !pausa; $('#bPau').textContent = pausa ? 'Seguir' : 'II';
  if (k === visto) return; visto = k; e.hidden = !k; if (!k) return; const P = k === pan?.id ? pan : { s: 'ORION 3', t: 'Alto Mando', x: { corte: 'Sin conexión con el PC. Abre Alto Mando allí y vuelvo a intentarlo solo.', toma: 'El campo de batalla llenará esta pantalla.\nToca un hueco para poner una torre. Mantén el dedo en una torre, espera al anillo blanco y suelta: disparas tú.', espera: 'Mira el PC…' }[k], o: k === 'toma' ? [['Tomar el mando', '']] : [] };
  e.querySelector('small').textContent = P.s; e.querySelector('h1 span').textContent = P.t; e.querySelector('p').textContent = P.x; const id = P.id;
  $('#ops').replaceChildren(...P.o.map(([n, s], i) => { const b = document.createElement('button'), q = document.createElement('small'); b.type = 'button'; b.className = i ? '' : 'va'; b.textContent = n; q.textContent = s; b.append(q); b.onclick = () => { vibra(30); suena('ok'); if (k === 'toma') { toma = true; document.documentElement.requestFullscreen?.().catch(() => {}); capa(); } else red.manda({ t: 'op', i, id }); }; return b; }));
}
function duelo(d) {
  const e = $('#duelo'), f = d?.f || ''; if (f === escena) return; escena = f; e.hidden = !f || !toma; if (!f) return; mano = null; const c = f.startsWith('cine'); e.classList.toggle('cine', c); for (const b of e.querySelectorAll('[data-l]')) { const l = +b.dataset.l; b.classList.toggle('ya', f === 'pide' && l === d.lado); b.disabled = !!l && f !== 'pide'; }
  e.querySelector('span').textContent = c ? d.titulo : { entra: 'Duelo de ases', pide: '¡Esquiva!', gana: '¡Derribado!', pierde: '¡Tocada!' }[f]; e.querySelector('b small').textContent = c || f === 'entra' ? 'Mira el PC' : ''; vibra({ pide: [120, 50, 120], gana: [40, 40, 40, 40, 160], pierde: 420 }[f] || 60);
}
for (const b of document.querySelectorAll('#duelo button')) b.onpointerdown = () => { vibra(30); red.manda({ t: 'duelo', l: +b.dataset.l }); };
$('#bPau').onclick = () => red.manda({ t: 'pausa' });

/* ---------- mandos ---------- */
const ahora = () => { // la foto llega 25 veces por segundo; entre una y otra, el reloj sigue aquí
  if (!F) return null; const d = pausa ? 0 : Math.min(.4, (performance.now() - llego) / 1000), q = mano && (performance.now() - mano.t) / 1000; if (F.gu) return { ...F, c: q === null || q === undefined ? null : { u: mano.u, v: mano.v, s: mano.s, t: q } }; return { ...F, a: F.a && { ...F.a, r: Math.max(0, F.a.r - d) }, mi: F.mi.map(([i, k, u, v]) => [i, k, u + 250 * d, v]), c: q !== null && q !== undefined && (F.td ? lista(F.to[mano.p]) : F.fa === 'remate' || mano.p < 0 || F.p[mano.p] > 0) ? { p: mano.p, t: q } : null };
};
const aqui = () => { const f = !pausa && !pan && toma && ahora(); return f && T ? { T, f } : null; }; maneja(C, aqui, manda); gestos(C, aqui, manda); const mira = apunta(C, aqui, manda); $('#bSal').onclick = () => manda({ t: 'fuera' }); barra($('#mandos'), o => aqui() && manda(o));
const B = $('#bEsc'); B.onpointerdown = e => { B.setPointerCapture(e.pointerId); manda({ t: 'escudo', v: 1 }); }; B.onpointerup = B.onpointercancel = () => manda({ t: 'escudo', v: 0 }); B.oncontextmenu = e => e.preventDefault();

// el gesto de Kant: móvil en alto, la flota carga; se baja de golpe, dispara. Apunta a la última torre tocada
const puedeBrazo = isSecureContext && 'DeviceOrientationEvent' in window && navigator.maxTouchPoints > 0; let brazo = false;
const inclina = e => { if (!brazo || !F || F.td || F.gu || pausa || pan || e.beta === null) return; const alto = Math.abs(e.beta); if (alto > 70 && !mano) { const p = F.fa === 'remate' || F.ab ? -1 : F.a?.k === 'canon' && F.a.p >= 0 ? F.a.p : F.p[ultima] > 0 ? ultima : F.p.findIndex(v => v > 0); manda({ t: 'carga', p }); } else if (alto < 45 && mano) manda({ t: 'fuego', q: (performance.now() - mano.t) / 1000 }); };
$('#bBrazo').onclick = async () => { if (!brazo) { try { if (await (DeviceOrientationEvent.requestPermission?.() ?? 'granted') !== 'granted') return; } catch { return; } addEventListener('deviceorientation', inclina); } else removeEventListener('deviceorientation', inclina); brazo = !brazo; $('#bBrazo').setAttribute('aria-pressed', brazo); };

/* ---------- dibujo ---------- */
function mide() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; C.width = W * d; C.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (F) T = encaja(W, H, F.n, marco = H > W * 1.05 ? { arriba: 100, abajo: F.td ? 98 : 64, td: F.td, guerra: { arriba: 92, abajo: 172 } } : { arriba: 44, abajo: 6, flota: 40, td: F.td, guerra: { arriba: 40, abajo: 82 } }); }
addEventListener('resize', mide);
function cuadro(ms) {
  requestAnimationFrame(cuadro); const dt = Math.min(.05, (ms - antes) / 1000), t = ms / 1000; antes = ms; const f = ahora(); if (!f || !T || !toma || pan) return; if (mano && f.c && f.c.t > 2.15) mano = null;
  if (f.c?.t >= 1.1 && !blanco) { blanco = true; vibra(35); suena('charged', .4); } else if (!f.c) blanco = false; golpe = Math.max(0, golpe - dt * 4); herida = Math.max(0, herida - dt * 2);
  { const q = g.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .35, Math.max(W, H) * .75); q.addColorStop(0, '#173a6b'); q.addColorStop(1, '#070d1f'); g.fillStyle = q; g.fillRect(0, 0, W, H); } g.strokeStyle = 'rgba(87,217,255,.09)'; g.lineWidth = 1; g.beginPath(); for (let x = W / 2 % 44; x < W; x += 44) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 44) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  if (f.gu) { T = camara(W, H, marco, f, dt); g.save(); if (golpe > .3 && !calma) g.translate((Math.random() - .5) * 14 * golpe, (Math.random() - .5) * 14 * golpe); pintaGuerra(g, T, f, t, dt); pintaFx(g, T, fx, dt); g.restore(); hudGuerra(f, pausa ? ['Pausa'] : null); $('#herida').style.opacity = herida * .8; return; }
  if (f.cab) { mira(); const n = pintaVisor(g, W, H, f, t, pausa ? 0 : dt); if (n) vibra(f.to[f.cab[0]][0] === 1 ? 45 : 8); hud(f, false, pausa ? ['Pausa'] : null); $('#herida').style.opacity = herida * .8; return; }
  if (!f.td) { const [a, b] = T.pon(LINEA, -900), [c, e] = T.pon(LINEA, 900); g.strokeStyle = f.es ? '#57d9ff' : 'rgba(87,217,255,.4)'; g.lineWidth = f.es ? 9 : 3; g.beginPath(); g.moveTo(a, b); g.lineTo(c, e); g.stroke(); }
  if (f.td) pintaCampo(g, T, f, t, fx); else pintaNave(g, T, f, t, { golpe: calma ? 0 : golpe, partida: f.fa === 'ganada' ? .001 + (mudo += dt) : (mudo = 0) }); pintaFx(g, T, fx, dt);
  hud(f, nuevo, pausa ? ['Pausa', puedeBrazo ? 'Contra las naves capitales puedes mandar con el brazo: móvil en alto para cargar, bájalo para disparar' : ''] : null); $('#herida').style.opacity = herida * .8;
}
mide(); capa(); requestAnimationFrame(cuadro);
