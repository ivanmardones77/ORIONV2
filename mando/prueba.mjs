// Partidas automáticas para equilibrar: node mando/prueba.mjs [dificultad 0-2] [0 mira | 1 manda | 2 manda y cerca] [mapa 0-2 o -; con - o sin nada, uno distinto cada vez] [primera semilla]
// «mira»: el comandante no hace nada. «manda»: usa misil, PEM, suministros y torres, pelea el silo, carga con ORION, esquiva y lanza el asalto cuando cae el escudo.
import { alCierre, queda, crea, paso, orden, TIPOS, blindada, viva, tiene } from './sim.js';
const CER = { abre: 0, cierra: 0, bajas: 0, mejor: 0, perf: 0, cad: 0, cads: [] }, T0 = Date.now(), difs = process.argv[2] ? [+process.argv[2]] : [0, 1, 2];
function juega(dif, semilla, manda) {
  const m = crea({ dif, semilla, mapa: +process.argv[4] >= 0 ? +process.argv[4] : semilla % 3 });
  while (!m.fin && m.t < 1800) {
    paso(m); for (const s of m.sucesos) if (s.k === 'cadena') CER.cads.push(s.n); else if (s.k === 'cerco') { CER.cierra++; CER.perf += s.perfecto; CER.cad = Math.max(CER.cad, m.hitos.cadena); CER.bajas += s.n; CER.mejor = Math.max(CER.mejor, s.n); } m.sucesos.length = m.radio.length = 0; if (!manda) continue;
    if (m.misiles.some(z => z.b && z.t < 2.5 && z.t > 2.4)) orden(m, 0, { t: 'esquivar' }); // segundo y medio en reaccionar
    if (m.u.some(u => u.b && u.carga && !u.carga.va && u.carga.en - m.t < 1 && u.carga.en - m.t > .95)) orden(m, 0, { t: 'esquivar' });
    const cer = manda > 1 && alCierre(m); if (cer && queda(cer) < (CER.cierra % 2 ? .15 : .5)) orden(m, 0, { t: 'remate' }); // acierta uno de cada dos
    if (m.n % 90) continue;
    const silo = m.p.find(p => p.rol === 'silo'), alfa = m.u.filter(u => !u.b && u.f === 'o' && !u.e && TIPOS[u.k].v && !u.ord); if (silo.b && alfa.length > 15) orden(m, 0, { t: 'atacar', f: 'o', ids: alfa.map(u => u.id), x: silo.x, y: silo.y });
    const ori = viva(m, 0, 'as'), presa = ori && m.u.filter(u => u.b && u.f === 'o' && u.ve && Math.hypot(u.x - ori.x, u.y - ori.y) < 600)[0]; if (presa && ori.vida > 250) orden(m, 0, { t: 'carga', f: 'o', x: presa.x, y: presa.y });
    if (m.t > 100 && m.u.filter(u => !u.b).length > 45 && !m.asalto) orden(m, 0, { t: 'ofensiva' });
    if (manda > 1) for (const e of [0, 1]) { // un círculo a mano alzada alrededor de un grupo gordo que tenga cerca, sin pasar por encima de las naves grandes que ve
      const us = m.u.filter(u => !u.b && u.f === 'o' && u.e === e && TIPOS[u.k].v), n = us.length; if (n < 9 || (m.espera[0]['cerco' + e] || 0) > m.t) continue;
      const c = { x: us.reduce((s, u) => s + u.x, 0) / n, y: us.reduce((s, u) => s + u.y, 0) / n }, malos = m.u.filter(u => u.b && u.f === 'o' && u.ve), mal = malos.filter(u => TIPOS[u.k].v && Math.hypot(u.x - c.x, u.y - c.y) < 900), junto = z => mal.filter(u => Math.hypot(u.x - z.x, u.y - z.y) < 260).length;
      const vuelta = (z, r) => { const a0 = Math.atan2(c.y - z.y, c.x - z.x); return Array.from({ length: 30 }, (_, i) => [z.x + Math.cos(a0 + i * .21) * (r + 30 * Math.sin(i * 1.7)), z.y + Math.sin(a0 + i * .21) * (r + 30 * Math.cos(i * 1.3))]); }, libre = p => !malos.some(g => TIPOS[g.k].r >= 45 && p.some(q => Math.hypot(q[0] - g.x, q[1] - g.y) < TIPOS[g.k].r + 60));
      const p = mal.filter(z => junto(z) > 6).sort((a, b) => junto(b) - junto(a)).slice(0, 6).flatMap(z => [330, 260, 410].map(r => vuelta(z, r))).find(libre); if (p && !orden(m, 0, { t: 'cerco', f: 'o', alas: [{ ids: us.map(u => u.id), p }] })) CER.abre++;
    }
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
for (const dif of difs) for (const manda of process.argv[3] ? [+process.argv[3]] : [0, 1, 2]) { const r = []; /* - cayó antes su nave capital · + la nuestra */ for (let s = +process.argv[5] || 1; r.length < 12 && Date.now() - T0 < 40e3; s++) r.push(juega(dif, s, manda)); console.log('dif', dif, ['mira ', 'manda', 'cerca'][manda], r.join('  '), CER.abre ? `| cercos ${CER.abre}, cerrados ${CER.cierra}, bajas por cerco ${(CER.bajas / (CER.cierra || 1)).toFixed(1)}, el mejor ${CER.mejor}, perfectos ${CER.perf}, cadena más larga ${CER.cad}, cadenas de dos o más ${CER.cads.length}` : ''); }
