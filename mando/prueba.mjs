// Partidas automáticas para equilibrar: node mando/prueba.mjs [dificultad 0-2] [0 mira | 1 manda] [mapa 0-2 o -; con - o sin nada, uno distinto cada vez] [primera semilla]
// «mira»: el comandante no hace nada. «manda»: usa misil, PEM, suministros y torres, pelea el silo, carga con ORION, esquiva y lanza el asalto cuando cae el escudo.
import { crea, paso, orden, TIPOS, blindada, viva, tiene } from './sim.js';
const T0 = Date.now(), difs = process.argv[2] ? [+process.argv[2]] : [0, 1, 2];
function juega(dif, semilla, manda) {
  const m = crea({ dif, semilla, mapa: +process.argv[4] >= 0 ? +process.argv[4] : semilla % 3 });
  while (!m.fin && m.t < 1800) {
    paso(m); m.sucesos.length = m.radio.length = 0; if (!manda) continue;
    if (m.misiles.some(z => z.b && z.t < 2.5 && z.t > 2.4)) orden(m, 0, { t: 'esquivar' }); // segundo y medio en reaccionar
    if (m.u.some(u => u.b && u.carga && !u.carga.va && u.carga.en - m.t < 1 && u.carga.en - m.t > .95)) orden(m, 0, { t: 'esquivar' });
    if (m.n % 90) continue;
    const silo = m.p.find(p => p.rol === 'silo'), alfa = m.u.filter(u => !u.b && u.f === 'o' && !u.e && TIPOS[u.k].v && !u.ord); if (silo.b && alfa.length > 15) orden(m, 0, { t: 'atacar', f: 'o', ids: alfa.map(u => u.id), x: silo.x, y: silo.y });
    const ori = viva(m, 0, 'as'), presa = ori && m.u.filter(u => u.b && u.f === 'o' && u.ve && Math.hypot(u.x - ori.x, u.y - ori.y) < 600)[0]; if (presa && ori.vida > 250) orden(m, 0, { t: 'carga', f: 'o', x: presa.x, y: presa.y });
    if (m.t > 100 && m.u.filter(u => !u.b).length > 45 && !m.asalto) orden(m, 0, { t: 'ofensiva' });
    for (const f of ['o', 't']) {
      const cerca = (l, z) => l.filter(u => Math.hypot(u.x - z.x, u.y - z.y) < 200).length, gordo = l => l.sort((a, b) => cerca(l, b) - cerca(l, a))[0];
      const mal = m.u.filter(u => u.b && u.f === f && u.ve && !blindada(m, u)), z = gordo(mal), rotos = m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v && u.vida < TIPOS[u.k].vida * .5), y = gordo(rotos);
      if (z && cerca(mal, z) > (f === 'o' ? 18 : 6)) for (const k of !dif || m.ener[0] >= 100 ? ['pem', 'misil'] : m.ener[0] < 60 || tiene(m, 0, 'silo') ? [] : ['pem']) orden(m, 0, { t: 'poder', k, f, x: z.x, y: z.y });
      if (y && cerca(rotos, y) > (f === 'o' ? 15 : 5)) orden(m, 0, { t: 'poder', k: 'suministro', f, x: y.x, y: y.y });
      const casa = m.u.find(u => u.b && u.k === (f === 'o' ? 'capital' : 'base')), us = m.u.filter(u => !u.b && u.f === f && TIPOS[u.k].v);
      if (casa && !blindada(m, casa) && us.length > (f === 'o' ? 60 : 26)) orden(m, 0, { t: 'atacar', f, ids: us.map(u => u.id), x: casa.x, y: casa.y });
      const p = m.p.find(p => p.f === f && !p.b && !m.u.some(u => u.k === 'torre' && u.f === f && Math.hypot(u.x - p.x, u.y - p.y) < 300)); if (p && m.cred[0] > 450) orden(m, 0, { t: 'torre', f, x: p.x - 120, y: p.y + 100 });
    }
  }
  return `${(m.asalto ? m.asalto.b ? '-' : '+' : ' ')}${(m.fin || 'tablas').slice(0, 3)} ${(m.t / 60).toFixed(0).padStart(2)}m`;
}
for (const dif of difs) for (const manda of process.argv[3] ? [process.argv[3] === '1'] : [false, true]) { const r = []; /* - cayó antes su nave capital · + la nuestra */ for (let s = +process.argv[5] || 1; r.length < 12 && Date.now() - T0 < 40e3; s++) r.push(juega(dif, s, manda)); console.log('dif', dif, manda ? 'manda' : 'mira ', r.join('  ')); }
