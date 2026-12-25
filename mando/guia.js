// Primera batalla guiada: qué enseña Kant y cuándo. Sin dibujo: pc.js lo enseña y lo manda al móvil.
import { TIPOS, PODERES, tiene, viva, lanza } from './sim.js';
const aLaVista = m => m.u.some(u => u.b && u.ve && TIPOS[u.k].v);
export const PASOS = [ // el primero sin hacer que venga a cuento; foco: lo que se ilumina en el mando · pc: lo que dice si se juega sin móvil
  { id: 'esquivar', foco: '#esquiva', txt: '¡Misil del Coro! He frenado el tiempo: pulsa ¡Esquivar! antes de que caiga.', pc: '¡Misil del Coro! He frenado el tiempo: pulsa ¡Esquivar! o la tecla E antes de que caiga.', si: m => m.misiles.some(z => z.b && m.u.some(u => !u.b && TIPOS[u.k].v && u.f === z.f && Math.hypot(u.x - z.x, u.y - z.y) < z.r)) },
  { id: 'mandar', foco: '#escuadras', txt: 'Tus tropas pelean solas. Para mandar, arrastra una escuadra hasta el mapa y suelta. También vale tocarla y luego tocar el mapa.', pc: 'Tus tropas pelean solas. Para mandar, agarra una de tus naves, arrastra hasta el enemigo y suelta: va toda su escuadra.', si: () => true },
  { id: 'cerco', foco: '.mapa[data-f=o]', txt: 'Dibuja en la órbita un círculo alrededor de los rojos. Al cerrarlo, todo lo de dentro revienta; si tocas justo al juntarse las puntas, pega más. Con dos dedos a la vez, en pinza, el doble.', pc: 'Agarra una nave en órbita y, sin soltar, rodea a los enemigos hasta volver al principio. Al cerrarse, todo lo de dentro revienta; si haces clic justo al juntarse las puntas, pega más.', si: m => m.t > 6 && [0, 1].some(e => (m.espera[0]['cerco' + e] || 0) <= m.t) && m.u.filter(u => u.b && u.f === 'o' && u.ve && TIPOS[u.k].v).length > 5 },
  { id: 'silo', foco: '.mapa[data-f=o]', txt: 'Manda a Alfa al Silo, en el centro de la órbita. Sin él no hay misil.', si: m => m.t < 120 },
  { id: 'carga', foco: '[data-id=carga]', txt: 'ORION está lista. Pulsa su carga, apunta en la órbita hacia el enemigo y suelta.', pc: 'ORION está lista. Pulsa su carga y luego toca hacia donde haya más enemigos.', si: m => { const o = viva(m, 0, 'as'); return o && (m.espera[0].carga || 0) <= m.t && m.u.some(u => u.b && u.f === 'o' && u.ve && Math.hypot(u.x - o.x, u.y - o.y) < 900); } },
  { id: 'misil', foco: '[data-id=misil]', txt: 'Ya puedes lanzar el misil. Púlsalo y toca donde haya más rojos juntos.', pc: 'Ya puedes lanzar el misil. Púlsalo y toca donde haya más enemigos juntos.', si: m => tiene(m, 0, 'silo') && m.ener[0] >= PODERES.misil.c && aLaVista(m) },
  { id: 'marcar', foco: '#mapas', txt: 'Deja el dedo quieto cerca de un enemigo hasta que salga la lupa. Suelta y todos irán a por él.', pc: 'Toca un enemigo y tus tropas irán a por él.', si: aLaVista },
  { id: 'combo', foco: '[data-id=pem]', txt: 'Energía llena. Lanza el misil y, en el mismo sitio, el PEM: es un combo y pega mucho más.', si: m => tiene(m, 0, 'silo') && m.ener[0] >= PODERES.misil.c + PODERES.pem.c || m.misiles.some(z => !z.b) },
];
export const creaGuia = () => ({ hechos: new Set(), paso: null, desde: 0, prox: 70, intentos: 0 });
// se llama con cada orden aceptada
export function anota(g, m, o) {
  const antes = g.hechos.size;
  if (['atacar', 'defender', 'cerco'].includes(o.t)) g.hechos.add('mandar');
  if (['esquivar', 'carga', 'marcar', 'cerco'].includes(o.t)) g.hechos.add(o.t);
  if (o.t === 'poder' && o.k === 'misil') g.hechos.add('misil');
  if (o.t === 'poder' && o.k === 'pem' && m.misiles.some(z => !z.b && z.f === o.f && Math.hypot(z.x - o.x, z.y - o.y) < PODERES.pem.r) || o.t === 'poder' && o.k === 'misil' && m.u.some(u => u.b && u.pem > 0 && u.f === o.f && Math.hypot(u.x - o.x, u.y - o.y) < PODERES.misil.r)) g.hechos.add('combo');
  return g.hechos.size > antes;
}
// elige el paso; si toca aprender a esquivar y no llega ningún misil, el simulacro lo pone la guía
export function avanza(g, m) {
  if (tiene(m, 0, 'silo')) g.hechos.add('silo');
  if (!g.hechos.has('esquivar') && g.hechos.has('mandar') && m.t > g.prox && !m.misiles.length) {
    if (g.intentos++ > 1) g.hechos.add('esquivar');
    else { const us = m.u.filter(u => !u.b && u.f === 't' && TIPOS[u.k].v), n = u => us.filter(v => Math.hypot(u.x - v.x, u.y - v.y) < 200).length, z = us.sort((a, b) => n(b) - n(a))[0]; if (z) lanza(m, 1, 't', z.x, z.y); g.prox = m.t + 40; }
  }
  const falta = p => !g.hechos.has(p.id), nuevo = PASOS.find(p => falta(p) && p.si(m)) || PASOS.find(p => p.id === 'silo' && falta(p)) || null;
  if (nuevo !== g.paso && (nuevo?.id === 'esquivar' || g.paso?.id === 'esquivar' || !g.paso || !falta(g.paso) || m.t - g.desde > 5)) { g.paso = nuevo; g.desde = m.t; } // cada lección dura en pantalla lo bastante para leerla
  return g.hechos.size >= PASOS.length;
}
