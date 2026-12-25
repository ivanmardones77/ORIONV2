// Los botones del mando: los mismos en el móvil y, si se juega sin él, debajo de la batalla. Trabajan con la foto que envía el PC, así que no enseñan nada que la niebla tape.
import { CERCO, CADENA, TIPOS, PODERES, FRENTES, ESCUADRAS, COLOR, enCalle, ancho } from './sim.js';
export const A = '../assets/', $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const S = { F: null, sel: null, modo: 'atacar', apoyo: null }; // foto · escuadra elegida · qué hace al tocar el mapa · poder a punto de lanzarse
const DIBUJO = { misil: 'v113_sprites/pickup-missile', pem: 'v113_sprites/pickup-emp', suministro: 'v113_sprites/pickup-repair', escaner: 'mando_art/icono-escaner', torre: 'v169_td/canon',
  caza: 'v114_art/mara', fragata: 'v114_art/frigate', crucero: 'v114_art/command', hospital: 'v114_art/medical', as: 'v114_art/hero', dron: 'mando_art/dron-orion', tanque: 'v107_art/tank', artilleria: 'v113_sprites/morph-1', reparador: 'v113_sprites/repair', mecha: 'mando_art/mecha-orion-2', acorazado: 'mando_art/acorazado-orion', portanaves: 'mando_art/portanaves-orion' };
export const pon = (b, s, v) => { const e = s ? b.querySelector(s) : b; if (e.textContent !== v) e.textContent = v; };
export const gente = s => S.F && s ? S.F.u.filter(u => !u[2] && u[3] === s[0] && u[7] === +s[1] && TIPOS[u[1]].v) : [];
const boton = (padre, id, html) => { let b = padre.querySelector(`[data-id="${id}"]`); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; padre.append(b); b.innerHTML = html; } return b; };
let H = null, esquivo = []; // H: lo que cambia de un aparato a otro · esquivo: las amenazas a las que ya he respondido
export function prepara(h) {
  H = h; $('#esquiva').onclick = () => { esquivo = amenazas(); $('#esquiva').hidden = true; H.manda({ t: 'esquivar' }); };
  for (const b of $$('#ordenes button')) b.onclick = () => { const o = b.dataset.o; if (o === 'atacar' || o === 'defender') { S.modo = o; S.apoyo = null; } else H.manda({ t: o, ids: H.ids() }); H.pinta(); };
}

/* esquivar: un toque, solo mientras haya un misil del Coro encima de los nuestros o su As vaya a cargar contra ellos */
const amenazas = () => [...S.F.mis.filter(z => z[5]).map(z => z.slice(0, 3).join()), ...(S.F.car ? ['as' + S.F.car.slice(2, 4)] : [])]; // cada una con su sitio
function peligro() {
  const F = S.F, z = F.mis.filter(z => z[5] && !esquivo.includes(z.slice(0, 3).join())), c = F.car && !esquivo.includes('as' + F.car.slice(2, 4)) ? F.car : null, mias = F.u.filter(u => !u[2] && TIPOS[u[1]].v), b = $('#esquiva');
  const bajo = mias.filter(u => z.some(q => q[0] === u[3] && Math.hypot(u[4] - q[1], u[5] - q[2]) < q[3] + TIPOS[u[1]].r * .5 + 40)).length, en = c ? mias.filter(u => u[3] === 'o' && Math.abs(enCalle(...c.slice(0, 4), u[4], u[5]) ?? 999) < ancho(u[1]) + 45).length : 0, n = bajo || en;
  b.hidden = !n; if (!b.hidden) { pon(b, 'b', bajo ? `¡Esquivar! ${Math.ceil(Math.min(...z.map(q => q[4])))} s` : '¡Esquivar!'); pon(b, 'small', `${n > 1 ? `${n} unidades` : 'Una unidad'} ${bajo ? 'bajo el misil' : c[5] ? 'en la línea de su rayo' : 'en el camino de su As'}`); }
}

/* rematar un cerco: rem son los segundos de batalla que faltan; en el tramo final el PC va a media velocidad (F.len) */
export const rematable = () => S.F?.rem != null && !S.F.fin && S.F.rem < CERCO.toque * 1.6;
export const cadena = c => c ? `Cadena ×${Math.min(CADENA.tope, c[0] + 1)} · ${c[1]} s` : '';

export function pintaComun() { // dinero, energía, escuadras y órdenes
  const F = S.F; peligro();
  pon(document, '#cr', F.cr + ' cr'); pon(document, '#ing', `+${F.ing}/s`); pon(document, '#ener b', 'Energía ' + F.en); $('#ener i').style.transform = `scaleX(${F.en / 100})`;
  for (const f of FRENTES) for (const e of [0, 1]) {
    const s = f + e, b = boton($('#escuadras'), s, `<u style="--m:url(${A}mando_art/emblema-${ESCUADRAS[f][e].toLowerCase()}.webp)"></u><span>${ESCUADRAS[f][e]}</span> <i></i><small></small><small class="o"></small>`), g = gente(s); b.classList.add('esc'); b.style.setProperty('--c', COLOR[s]);
    const o = g.filter(u => u[9] === 'defender').length > g.length / 2 ? 'defiende' : g.filter(u => u[9]).length > g.length / 2 ? 'ataca' : 'libre';
    pon(b, 'small', g.length ? `${g.length} · ${Math.round(g.reduce((a, u) => a + u[6], 0) / g.length)}%` : 'vacía'); const est = f === 'o' ? F.est[e] : 0; pon(b, '.o', !g.length ? '' : est < 0 ? 'cercando' : est ? `estela ${est} s` : o); pon(b, 'i', '▲'.repeat(g.length ? F.gal[s] : 0)); b.setAttribute('aria-label', `${ESCUADRAS[f][e]}, ${g.length} unidades, ${F.gal[s]} galones`); b.setAttribute('aria-pressed', S.sel === s); b.onclick = () => { S.sel = S.sel === s ? null : s; S.apoyo = null; H.elige?.(S.sel); H.pinta(); };
  }
  const hay = H.ids().length > 0; for (const b of $$('#ordenes button')) { const o = b.dataset.o; if (o === 'atacar' || o === 'defender') b.setAttribute('aria-pressed', !S.apoyo && hay && S.modo === o); b.disabled = !hay; }
}

export function pintaApoyo(c) {
  const F = S.F, [q, r] = F.ofe, o = boton(c, 'ofensiva', '<span>¡Ofensiva!</span><small></small>'); o.disabled = q > 0; o.classList.toggle('va', r > 0); pon(o, 'small', r ? `todos atacan ${r} s` : q ? `lista en ${q} s` : 'todo el ejército ataca a la vez'); o.onclick = () => { S.apoyo = null; H.vibra([60, 40, 60, 40, 200]); H.suena('bossWarn'); H.manda({ t: 'ofensiva' }); };
  const [viva, e, v] = F.ori, b = boton(c, 'carga', `<img alt="" src="${A}${DIBUJO.as}.webp"><span>Carga de ORION</span><small></small>`); b.disabled = !viva || e > 0; if (b.disabled && S.apoyo === 'carga') S.apoyo = null; b.setAttribute('aria-pressed', S.apoyo === 'carga');
  pon(b, 'small', viva ? e ? `recarga ${e} s` : 'lista' : v ? `vuelve en ${v} s` : 'sin Céfiro no vuelve'); b.onclick = () => { S.apoyo = S.apoyo === 'carga' ? null : 'carga'; if (S.apoyo) H.radio(H.apuntaCarga); H.pinta(); };
  for (const k of ['misil', 'pem', 'escaner', 'suministro', 'torre']) {
    const P = PODERES[k] || TIPOS.torre, b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${P.n}</span><small></small><em></em>`), e = F.esp[k] || 0; b.title = P.p;
    const falta = P.silo && !F.p.some(p => p[5] === 'silo' && p[3] === 0); pon(b, 'small', falta ? 'pide el silo' : k === 'torre' ? P.c + ' cr' : P.c + ' en.'); pon(b, 'em', e ? e + ' s' : ''); b.disabled = e > 0 || (k === 'torre' ? F.cr : F.en) < P.c || falta; b.setAttribute('aria-pressed', S.apoyo === k);
    if (b.disabled && S.apoyo === k) S.apoyo = null;
    b.onclick = () => { S.apoyo = S.apoyo === k ? null : k; if (S.apoyo) H.radio(`${P.n}: ${P.p}. ${H.apunta}`); H.pinta(); };
  }
}
export function pintaFabrica(c, frentes) {
  const F = S.F; for (const [k, T] of Object.entries(TIPOS)) if (frentes.includes(T.f) && T.v && k !== 'as' && !T.solo) {
    const b = boton(c, k, `<img alt="" src="${A}${DIBUJO[k]}.webp"><span>${T.n}</span><small></small><em></em><u></u>`), q = F.cola[T.f], n = q.filter(i => i[0] === k).length; b.title = T.p; pon(b, 'small', `${F.pr[k]}\u00a0cr${T.grupo ? ` ${T.grupo}\u00a0ud.` : ''}`); b.classList.toggle('rebaja', F.pr[k] < T.c); pon(b, 'em', n ? '×' + n : ''); b.querySelector('u').style.transform = `scaleX(${q[0]?.[0] === k ? q[0][1] / 100 : 0})`; b.disabled = F.cr < F.pr[k];
    b.onclick = () => { H.radio(`${T.n}: ${T.p}.`); H.manda({ t: 'producir', k, e: S.sel?.[0] === T.f ? +S.sel[1] : -1 }); };
  }
  const b = boton(c, 'auto', '<span>Fábrica automática</span><small></small>'); b.setAttribute('aria-pressed', F.auto); pon(b, 'small', F.auto ? 'gasta por ti; apágala para ahorrar' : 'apagada: solo lo que pidas'); b.onclick = () => H.manda({ t: 'auto', si: !F.auto });
}
export function ilumina(foco, si = '') { const l = foco ? $$(foco) : [], luces = foco && si && !l.length ? $$(si) : l; for (const e of $$('.foco')) if (!luces.includes(e)) e.classList.remove('foco'); for (const e of luces) e.classList.add('foco'); }
