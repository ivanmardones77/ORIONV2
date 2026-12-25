// Simulación de Alto Mando. No dibuja ni sabe de red. Una IA lleva cada ejército; el comandante manda por orden() y su orden pesa más que la IA.
export const ANCHO = 3200, ALTO = 2000, PASO = 1 / 30, TOPE = 60, VISTA = 430, CALMA = .6, OLA = 22, REFUERZO = [.6, .25, .45]; // CALMA: cuánto daño hace cada tiro; por debajo de 1 los choques duran más y se juntan más tropas · REFUERZO: unidades de más, de media, en cada oleada del Coro según la dificultad · OLA: cada cuánto manda cada bando una oleada gratis a cada frente. // VISTA: lo que ve un punto capturado
export const FRENTES = ['o', 't']; // órbita y tierra
export const ESCUADRAS = { o: ['Alfa', 'Bravo'], t: ['Charlie', 'Delta'] };
export const COLOR = { o0: '#57d9ff', o1: '#ffd76a', t0: '#8dffb0', t1: '#ff9df0' }; // el mismo en el PC y en el móvil
// cada punto sirve para algo distinto, además de dar créditos
export const ROLES = {
  silo: { n: 'Silo', si: 'Silo nuestro. Ya puedes lanzar el misil orbital.', no: 'Perdemos el silo. Sin él no hay misil.' },
  radar: { n: 'Radar', si: 'Radar en marcha. Vemos más lejos y disparamos más lejos.', no: 'Nos quitan el radar. Volvemos a la niebla.' },
  astillero: { n: 'Astillero', si: 'Astillero nuestro. Las naves salen un 30% más baratas.', no: 'Perdemos el astillero. Las naves vuelven a su precio.' },
  taller: { n: 'Taller', si: 'Taller nuestro. Los vehículos salen un 30% más baratos.', no: 'Perdemos el taller. Los vehículos vuelven a su precio.' },
  reactor: { n: 'Reactor', si: 'Reactor nuestro. La energía sube el doble de rápido.', no: 'Perdemos el reactor. La energía irá más lenta.' },
};
export const FABRICA = { o: 'astillero', t: 'taller' }, REBAJA = .7;

// grupo: cuántas salen por compra; vida y daño son de cada una · c coste · t segundos de fábrica · v velocidad · alc alcance · d daño · cad segundos entre disparos · r radio · vis visión · gana: tipo al que hace el doble
export const TIPOS = {
  caza: { n: 'Caza', f: 'o', c: 100, t: 5, grupo: 3, vida: 37, v: 170, alc: 190, d: 3, cad: .45, r: 17, vis: 480, gana: 'crucero', p: 'Rápido. Gana al crucero' },
  fragata: { n: 'Fragata', f: 'o', c: 220, t: 9, grupo: 2, vida: 165, v: 95, alc: 260, d: 5, cad: .35, r: 29, vis: 440, gana: 'caza', p: 'Antiaérea. Gana al caza' },
  crucero: { n: 'Crucero', f: 'o', c: 450, t: 15, vida: 850, v: 55, alc: 380, d: 21, cad: .57, r: 62, vis: 460, gana: 'fragata', p: 'Lento y duro. Gana a la fragata' },
  hospital: { n: 'Nave médica', f: 'o', c: 200, t: 9, vida: 260, v: 100, alc: 240, cura: 20, r: 38, vis: 380, p: 'Repara naves cercanas' },
  as: { n: 'ORION', f: 'o', c: 600, t: 20, vida: 700, v: 190, alc: 240, d: 15, cad: .175, r: 30, vis: 560, unico: true, p: 'Tu heroína' },
  dron: { n: 'Dron', f: 't', c: 80, t: 4, grupo: 3, vida: 30, v: 160, alc: 170, d: 2.7, cad: .45, r: 16, vis: 500, gana: 'artilleria', p: 'Explora. Gana a la artillería' },
  tanque: { n: 'Tanque', f: 't', c: 200, t: 8, grupo: 3, vida: 127, v: 80, alc: 230, d: 8.7, cad: .9, r: 23, vis: 400, gana: 'dron', p: 'Aguanta. Gana al dron' },
  artilleria: { n: 'Artillería', f: 't', c: 320, t: 12, grupo: 2, vida: 95, v: 55, alc: 520, d: 30, cad: 2.4, r: 26, vis: 380, gana: 'tanque', area: 80, p: 'Lejos y en área. Gana al tanque' },
  reparador: { n: 'Reparador', f: 't', c: 180, t: 8, vida: 220, v: 90, alc: 200, cura: 18, r: 32, vis: 360, p: 'Repara vehículos cercanos' },
  mecha: { n: 'Mecha', f: 't', c: 600, t: 20, vida: 1100, v: 95, alc: 250, d: 16, cad: .233, r: 36, vis: 460, unico: true, p: 'ORION a pie. Solo uno' },
  torre: { n: 'Torre', c: 300, vida: 600, v: 0, alc: 370, d: 12, cad: .28, r: 42, vis: 460, p: 'Junto a tu base o a un punto tuyo' },
  capital: { n: 'Estación Céfiro', f: 'o', vida: 9000, v: 0, alc: 420, d: 15, cad: .3, r: 130, vis: 620 },
  base: { n: 'Base', f: 't', vida: 5000, v: 0, alc: 400, d: 13, cad: .3, r: 120, vis: 620 },
};
export const PODERES = {
  escaner: { n: 'Escáner', c: 20, r: 620, espera: 10, p: 'Ve a través de la niebla 12 s' },
  suministro: { n: 'Suministros', c: 30, r: 260, espera: 12, p: 'Repara la mitad de la vida' },
  pem: { n: 'PEM', c: 40, r: 280, espera: 20, p: 'Apaga al enemigo 7 s. Con el misil encima, combo' },
  misil: { n: 'Misil orbital', c: 60, r: 210, espera: 30, silo: true, p: 'Cae en 4 s y da a todos. Pide tener el silo' },
};
export const CARGA = { espera: 22, vuelve: 45, largo: 900, d: 240 }, ASALTO = 75, LARGA = 900, AMAGO = 1.8, GALON = [10, 25, 45], SUCESO = 45; // AMAGO: lo que tarda en salir el As del Coro, para que dé tiempo a responder // ORION: segundos entre cargas y hasta volver si cae · segundos de último asalto · derribos para cada galón · lo que dura un suceso
export const MAPAS = [ // el silo y el reactor, siempre a la misma distancia de los dos bandos · coro: ajuste de sus ingresos, medido con prueba.mjs para que los tres cuesten parecido
  { n: 'El corredor', coro: 1, cielo: 'v158/sky-nebula.jpg', planeta: true, suelo: 'mando_art/suelo-corredor.webp',
    o: { casas: [[360, 1000], [2840, 1000]], puntos: [[1250, 380, 'radar'], [1600, 1000, 'silo'], [1950, 1620, 'astillero']], rocas: [[800, 520, 90], [1180, 940, 80], [900, 1500, 110], [1550, 500, 70], [1500, 1700, 80]] },
    t: { casas: [[380, 1600], [2820, 400]], puntos: [[820, 640, 'taller'], [1600, 1000, 'reactor'], [2380, 1360, 'radar']], rocas: [[900, 1180, 100], [1230, 760, 85], [1300, 1500, 110], [420, 1020, 80], [1480, 300, 80], [1360, 1130, 60]] } },
  { n: 'El cinturón', coro: 1, cielo: 'v169_td/map-bg.webp', suelo: 'mando_art/suelo-cinturon.webp', // todo en una línea: un solo frente ancho
    o: { casas: [[360, 1000], [2840, 1000]], puntos: [[1600, 360, 'radar'], [1600, 1000, 'silo'], [1600, 1640, 'astillero']], rocas: [[1080, 700, 110], [1120, 1290, 100], [1330, 1000, 70], [760, 400, 80], [780, 1620, 90], [1380, 1420, 60]] },
    t: { casas: [[380, 1000], [2820, 1000]], puntos: [[1600, 360, 'taller'], [1600, 1000, 'reactor'], [1600, 1640, 'radar']], rocas: [[1100, 1000, 120], [1240, 520, 90], [1200, 1480, 90], [820, 330, 80], [800, 1680, 80]] } },
  { n: 'El casco muerto', coro: .85, cielo: 'v158/sky-orbit.jpg', suelo: 'mando_art/suelo-casco.webp', // cada bando tiene un punto cerca y el otro lejos
    o: { casas: [[360, 1000], [2840, 1000]], puntos: [[1000, 1560, 'radar'], [1600, 1000, 'silo'], [2200, 440, 'astillero']], rocas: [[1000, 700, 110], [1330, 1330, 90], [1400, 1720, 70], [720, 340, 70], [1500, 300, 90]] },
    t: { casas: [[380, 400], [2820, 1600]], puntos: [[1050, 1500, 'taller'], [1600, 1000, 'reactor'], [2150, 500, 'radar']], rocas: [[960, 980, 100], [1330, 640, 90], [1420, 1330, 80], [520, 1180, 90], [1150, 260, 80]] } },
];
for (const M of MAPAS) for (const f of FRENTES) M[f].rocas = M[f].rocas.flatMap(([x, y, r]) => [[x, y, r], [ANCHO - x, ALTO - y, r]]); // mapas simétricos: nadie sale con ventaja
export const terreno = m => MAPAS[m.mapa];

const lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const entre = (v, a, b) => Math.max(a, Math.min(b, v));
const azar = m => { m.s = (m.s + 0x6D2B79F5) | 0; let t = Math.imul(m.s ^ (m.s >>> 15), 1 | m.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const viva = (m, b, k) => m.u.find(u => u.b === b && u.k === k);
export const puntosDe = (m, b, f) => m.p.filter(p => p.b === b && (!f || p.f === f)).length;
export const tiene = (m, b, rol, f) => m.p.some(p => p.b === b && p.rol === rol && (!f || p.f === f));
export const precio = (m, b, k) => Math.round(TIPOS[k].c * (TIPOS[k].f && tiene(m, b, FABRICA[TIPOS[k].f]) ? REBAJA : 1));
export const ingreso = (m, b) => (5 + 4 * puntosDe(m, b)) * (b ? [1.6, 1.9, 2.3][m.dif] * terreno(m).coro : 1);
const grupo = k => TIPOS[k].grupo || 1;
export const tropa = (m, b, f) => m.u.filter(u => u.b === b && u.f === f && TIPOS[u.k].v).length;

const menor = (m, b, f) => { const n = [0, 0]; for (const u of m.u) if (u.b === b && u.f === f && TIPOS[u.k].v) n[u.e]++; return n[1] < n[0] ? 1 : 0; }; // la escuadra con menos gente

function nace(m, b, k, f, x, y, e = 0) {
  const u = { id: m.id++, k, b, f, x, y, a: b ? Math.PI : 0, vida: TIPOS[k].vida, rec: 0, pem: 0, e, ve: false, dx: null, dy: 0, blanco: 0, huye: false, anda: false, ord: '', hx: 0, hy: 0, lim: 0, esp: 0, marca: 0, carga: null, golpe: -9, tiro: -9 }; // ord: '' la lleva la IA · 'atacar' hasta limpiar la zona · 'defender' hasta nueva orden
  m.u.push(u); return u;
}

function peloton(m, b, f, k, e, mas = 0) { const [x, y] = terreno(m)[f].casas[b], s = b ? -1 : 1, dy = (azar(m) - .5) * 120; return Array.from({ length: grupo(k) + mas }, (_, i) => nace(m, b, k, f, x + (150 + i * 40) * s, y + dy + (i % 2) * 40, e)); }

/* ---------- el frente vivo ---------- */
// el punto por el que se pelea: donde más gente hay de los dos bandos; si no hay, el del centro o el que está sin dueño
export function disputado(m, f, suerte = 0) {
  let z = null, q = -1; for (const p of m.p) if (p.f === f) { const n = [0, 0]; for (const u of m.u) if (u.f === f && TIPOS[u.k].v && lejos(u, p) < 500) n[u.b]++; const v = Math.min(n[0], n[1]) + (p.b < 0 ? 2 : 0) + (p.rol === 'silo' || p.rol === 'reactor' ? 3 : 0) + suerte * azar(m); if (v > q) { q = v; z = p; } } return z;
}
// las dos oleadas van al mismo sitio y a la vez: siempre hay combate y las órdenes deciden quién lo gana
function oleada(m) {
  if (m.t < m.ola || enAsalto(m, 0) || enAsalto(m, 1)) return; m.ola = m.t + OLA; const r = REFUERZO[m.dif], mas = (++m.olas * r | 0) - ((m.olas - 1) * r | 0);
  for (const f of FRENTES) { const z = disputado(m, f, 6); for (const b of [0, 1]) if (viva(m, b, f === 'o' ? 'capital' : 'base') && tropa(m, b, f) < TOPE - 3 && m.cred[b] >= 0) manda(m, peloton(m, b, f, f === 'o' ? 'caza' : m.olas % 2 ? 'dron' : 'tanque', menor(m, b, f), b ? mas : 0), z.x + (b ? 90 : -90), z.y, ''); } // en números rojos no hay oleadas: solo pasa en las pruebas
}
// Duelo de ases, uno por batalla. m.duelo: 0 el As aún no ha salido · 1 busca a ORION · 2 se han encontrado y quien dibuja pone el vídeo · 3 resuelto. Si nadie lo resuelve, los dos siguen peleando
const DUELO = [130, 110, 90];
function acecha(m) {
  const a = viva(m, 0, 'as'), sale = !m.duelo && m.t > DUELO[m.dif] && a && viva(m, 1, 'capital') && !enAsalto(m, 0) && !enAsalto(m, 1);
  if (sale) { const [x, y] = terreno(m).o.casas[1]; if (!viva(m, 1, 'as')) nace(m, 1, 'as', 'o', x - 330, y); m.duelo = 1; habla(m, 'nilo', 'Su As ha despegado. Viene a por ORION.', 'aviso'); }
  if (m.duelo !== 1) return; const b = viva(m, 1, 'as'); if (!b) { m.duelo = 3; return; } if (b.pem > 0 || b.carga) return;
  if (!a) { b.huye = false; return; } // sin ORION, pelea como los demás hasta que ella vuelva
  if (b.ve && !a.carga && lejos(a, b) < 420) { m.duelo = 2; b.huye = false; b.dx = null; m.sucesos.push({ k: 'duelo', f: 'o', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); } else manda(m, [b], a.x, a.y, '', true);
}
export function duelo(m, gana) { // gana: true cae su As, false cae ORION, null nadie
  if (m.duelo !== 2 || m.fin) return; m.duelo = 3; const u = gana === null ? null : viva(m, gana ? 1 : 0, 'as'); if (!u) return;
  u.carga = null; hiere(m, u, u.vida, gana ? 'as' : ''); if (gana) habla(m, 'sora', 'ORION gana el duelo. Su As ya no vuela.', 'bien', 3);
}
// lo que la cámara tiene que enseñar: el mayor choque entre los nuestros y los enemigos a la vista, con los dos dentro. desde: lo que ya enseña, para no ir saltando
export function choque(m, f, desde) {
  const a = m.u.filter(u => u.f === f && !u.b), b = m.u.filter(u => u.f === f && u.b && u.ve), med = l => [l.reduce((s, u) => s + u.x, 0) / l.length, l.reduce((s, u) => s + u.y, 0) / l.length]; let r = null, q = 0;
  for (const v of b) {
    const mios = a.filter(u => lejos(u, v) < 520 && (TIPOS[u.k].v || u.tiro > m.t - 2)), ellos = mios.length ? b.filter(w => lejos(w, v) < 380) : []; if (!mios.length) continue;
    const tiran = [...mios, ...ellos].filter(u => u.tiro > m.t - 1.5).length, n = (Math.min(mios.length, ellos.length) * 2 + tiran * 1.5 + 1) * (desde && lejos(v, desde) < 450 ? 1.6 : 1); if (n <= q) continue;
    const [ax, ay] = med(mios), [bx, by] = med(ellos), x = (ax + bx) / 2, y = (ay + by) / 2; q = n; r = { x, y, n, l: Math.max(...[...mios, ...ellos].map(u => Math.max(Math.abs(u.x - x), Math.abs(u.y - y) * 1.6))) };
  }
  return r;
}
// línea del frente: de quién es cada trozo de mapa. us: [x, y, bando, peso]. Devuelve los segmentos de la frontera y la parte que es nuestra
export function linea(us) {
  const L = 100, W = ANCHO / L, H = ALTO / L, v = [], s = []; let n = 0;
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { let q = 0; for (const [x, y, b, p] of us) q += (b ? -p : p) / ((x - i * L) ** 2 + (y - j * L) ** 2 + 25e3); v.push(q); if (q > 0) n++; }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * (W + 1) + i, e = [[i, j, v[k]], [i + 1, j, v[k + 1]], [i + 1, j + 1, v[k + W + 2]], [i, j + 1, v[k + W + 1]]], c = [];
    for (let z = 0; z < 4; z++) { const [ax, ay, a] = e[z], [bx, by, b] = e[(z + 1) % 4]; if (a > 0 !== b > 0) { const t = a / (a - b); c.push([Math.round((ax + (bx - ax) * t) * L), Math.round((ay + (by - ay) * t) * L)]); } }
    for (let z = 0; z + 1 < c.length; z += 2) s.push([...c[z], ...c[z + 1]]);
  }
  return { s, parte: n / v.length };
}
export const PESO = { capital: 6, base: 6, torre: 2 }, pesa = (k, x, y, b) => [x, y, b, PESO[k] || .4 / (TIPOS[k].grupo || 1)], pesaPunto = (x, y, b) => [x, y, b, 5]; // el PC y el móvil pesan igual, y solo con lo que se ve
export const territorio = (f, m) => linea([...terreno(m)[f].casas.map(([x, y], b) => pesa('base', x, y, b)), ...m.p.filter(p => p.f === f && p.b >= 0).map(p => pesaPunto(p.x, p.y, p.b)), ...m.u.filter(u => u.f === f && (!u.b || u.ve) && !(u.k in PESO && u.k !== 'torre')).map(u => pesa(u.k, u.x, u.y, u.b))]);

export function crea({ dif = 1, semilla = 1, mapa = 0 } = {}) {
  const m = { mapa: entre(mapa | 0, 0, MAPAS.length - 1), t: 0, n: 0, s: semilla | 0, dif: entre(dif | 0, 0, 2), id: 1, u: [], balas: [], misiles: [], ojos: [], sucesos: [], radio: [], fin: null,
    cred: [500, 500], ener: [40, 20], cola: [{ o: [], t: [] }, { o: [], t: [] }], espera: [{}, {}], ia: [{ quiere: {} }, { quiere: {}, poder: 70 }], auto: true, alarma: -99, asalto: null, marca: [null, null], vuelve: 0, duelo: 0, ev: null, prox: 95, ola: 14, olas: 0, era: '', vet: { o0: { n: 0, g: 0 }, o1: { n: 0, g: 0 }, t0: { n: 0, g: 0 }, t1: { n: 0, g: 0 } }, hitos: { misil: 0, orion: 0, caida: 0, combo: 0, esquivos: 0, esc: { o0: 0, o1: 0, t0: 0, t1: 0 } } };
  m.p = FRENTES.flatMap(f => terreno(m)[f].puntos.map(([x, y, rol]) => ({ f, x, y, rol, cap: 0, b: -1 })));
  for (const b of [0, 1]) {
    const s = b ? -1 : 1;
    for (const f of FRENTES) {
      const [x, y] = terreno(m)[f].casas[b]; nace(m, b, f === 'o' ? 'capital' : 'base', f, x, y);
      nace(m, b, 'torre', f, x + 260 * s, y - (f === 'o' ? 170 : 190) * s);
      (f === 'o' ? ['caza', 'caza', 'fragata', 'fragata', 'caza', 'caza'] : ['dron', 'dron', 'tanque', 'tanque', 'tanque', 'tanque']).forEach((k, i) => { const px = 230 + azar(m) * 120, py = i * 74 - 90 + azar(m) * 50; for (let j = 0; j < grupo(k); j++) nace(m, b, k, f, x + (px + j * 46) * s, y + (py + (j % 2) * 34) * s, i % 2); });
    }
  }
  nace(m, 0, 'as', 'o', terreno(m).o.casas[0][0] + 330, terreno(m).o.casas[0][1]); mira(m); return m;
}

/* Veteranía: cada escuadra tuya suma derribos, sube hasta 3 galones y pega un 12% más por cada uno. Cada baja se lleva su parte de la experiencia. Las máquinas del Coro no aprenden. */
export const galones = (m, u) => u.b || u.k === 'as' || !TIPOS[u.k].v ? 0 : GALON.filter(n => m.vet[u.f + u.e].n >= n).length;
function aprende(m, k) { const v = m.vet[k]; v.n++; const g = GALON.filter(n => v.n >= n).length; if (g > v.g) { v.g = g; habla(m, 'sora', `${ESCUADRAS[k[0]][+k[1]]} gana ${['su primer galón', 'su segundo galón', 'el tercer galón. Son los mejores que tenemos'][g - 1]}. Pega un ${g * 12}% más.`, 'bien'); m.sucesos.push({ k: 'galon', esc: k, g }); } }
function olvida(m, u) { // v.g: el galón más alto ya anunciado; solo se borra si cae la escuadra entera
  const v = m.vet[u.f + u.e], n = m.u.filter(w => !w.b && w !== u && w.f === u.f && w.e === u.e && w.vida > 0 && w.k !== 'as' && TIPOS[w.k].v).length; v.n *= n / (n + 1);
  if (!n && v.g) { habla(m, 'kant', `Hemos perdido a ${ESCUADRAS[u.f][u.e]} entera, con ${v.g > 1 ? `sus ${v.g} galones` : 'su galón'}. Los que lleguen empiezan de cero.`, 'peligro', 1); v.g = 0; }
}

const habla = (m, q, txt, tono = '', golpe) => m.radio.push({ q, txt, tono, golpe }); // golpe: a cuántos ha dado; el móvil vibra según eso
const FRASES = { atacar: ['En marcha.', 'Al ataque.', 'Recibido, avanzamos.'], defender: ['Tomamos posición.', 'De aquí no pasa nadie.', 'Defendemos el sitio.'], replegar: ['Volvemos a casa.', 'Nos replegamos.'], libre: ['Decidimos nosotros.', 'A nuestro criterio.'], vet: ['Como en los viejos tiempos.', 'Dalo por hecho.', 'Sabemos lo que hacemos.'] };
const contesta = (m, b, us, t) => { if (b || !us.length) return; const s = new Set(us.map(u => ESCUADRAS[u.f][u.e])); const f = s.size === 1 && galones(m, us[0]) > 1 ? FRASES.vet : FRASES[t]; habla(m, s.size > 1 ? 'Escuadras' : [...s][0], f[m.n % f.length], 'orden'); };
const lista = us => { const c = {}; for (const u of us) { const n = !u.b ? TIPOS[u.k].n : { as: 'As', capital: 'Nave capital' }[u.k] || TIPOS[u.k].n; c[n] = (c[n] || 0) + 1; } return Object.entries(c).map(([n, i]) => (i > 1 ? i + ' × ' : '') + n).join(', '); };

const plazo = (m, u) => m.t + Math.hypot(u.dx - u.x, u.dy - u.y) / TIPOS[u.k].v * 1.5 + 4; // si el destino cae dentro de una torre o una roca no se llega nunca: se da por buena la marcha
function manda(m, us, x, y, ord, huye = false) {
  const c = Math.ceil(Math.sqrt(us.length)), h = 56;
  us.forEach((u, i) => { u.dx = u.hx = entre(x + (i % c - (c - 1) / 2) * h, 40, ANCHO - 40); u.dy = u.hy = entre(y + ((i / c | 0) - (Math.ceil(us.length / c) - 1) / 2) * h, 40, ALTO - 40); u.ord = ord; u.huye = huye; u.esp = u.marca = 0; u.lim = plazo(m, u); });
}

/* ---------- órdenes ----------
   Única puerta de entrada. Lo que llega del móvil no es de fiar: aquí se comprueba todo. Devuelve '' o el motivo del rechazo. */
export function orden(m, b, o) {
  if (m.fin) return 'La batalla ha terminado';
  if (!o || typeof o !== 'object') return 'Orden no válida';
  const mias = () => { const s = new Set(Array.isArray(o.ids) ? o.ids.slice(0, 200) : []); return m.u.filter(u => u.b === b && TIPOS[u.k].v && s.has(u.id)); };
  const hay = (T, k) => typeof k === 'string' && Object.hasOwn(T, k);
  const sitio = FRENTES.includes(o.f) && Number.isFinite(o.x) && Number.isFinite(o.y);
  const x = sitio ? entre(o.x, 40, ANCHO - 40) : 0, y = sitio ? entre(o.y, 40, ALTO - 40) : 0;
  switch (o.t) {
    case 'atacar': case 'defender': {
      const us = sitio ? mias().filter(u => u.f === o.f) : []; if (!us.length) return 'Elige una escuadra de ese frente';
      manda(m, us, x, y, o.t); contesta(m, b, us, o.t); return '';
    }
    case 'replegar': {
      const us = mias(); if (!us.length) return 'Elige una escuadra';
      for (const f of FRENTES) { const [cx, cy] = terreno(m)[f].casas[b]; manda(m, us.filter(u => u.f === f), cx + (b ? -230 : 230), cy, 'defender', true); } contesta(m, b, us, 'replegar'); return '';
    }
    case 'libre': { const us = mias(); for (const u of us) { u.ord = ''; u.marca = 0; if (!u.esp) u.huye = false; } contesta(m, b, us, 'libre'); return ''; }
    case 'esquivar': { // todas las que estén bajo un misil rival salen por el camino más corto y luego vuelven a lo suyo
      let n = 0;
      for (const z of m.misiles) if (z.b !== b) for (const u of m.u) {
        const T = TIPOS[u.k], d = lejos(u, z), fuera = z.r + T.r * .5 + 40; if (u.b !== b || u.f !== z.f || !T.v || u.esp || u.pem > 0 || d >= fuera) continue;
        const a = d > 5 ? Math.atan2(u.y - z.y, u.x - z.x) : u.id; u.dx = entre(z.x + Math.cos(a) * fuera, 40, ANCHO - 40); u.dy = entre(z.y + Math.sin(a) * fuera, 40, ALTO - 40); u.huye = 2; u.esp = u.lim = m.t + z.t + .3; n++;
      }
      for (const z of m.u) if (z.b !== b && z.carga && !z.carga.va) for (const u of m.u) {
        const c = z.carga, T = TIPOS[u.k]; if (u.b !== b || u.f !== z.f || !T.v || u.esp || u.pem > 0 || u.carga) continue; const l = enCalle(z.x, z.y, c.x, c.y, u.x, u.y), fuera = ancho(u.k) + 45; if (l === null || Math.abs(l) >= fuera) continue;
        const d = Math.hypot(c.x - z.x, c.y - z.y) || 1, s = (l < 0 ? -1 : 1) * (fuera - Math.abs(l)); u.dx = entre(u.x - (c.y - z.y) / d * s, 40, ANCHO - 40); u.dy = entre(u.y + (c.x - z.x) / d * s, 40, ALTO - 40); u.huye = 2; u.esp = u.lim = c.en + 1; n++;
      }
      if (n && !b) m.hitos.esquivos++; return n ? '' : 'Nadie en peligro';
    }
    case 'marcar': { // las dos escuadras de ese frente van a por un enemigo concreto y lo siguen
      const v = m.u.find(u => u.id === o.id && u.b !== b); if (!v || !v.ve) return 'Ese enemigo no está a la vista';
      if (blindada(m, v)) return 'Su base tiene escudo: derriba antes la nave capital';
      const us = m.u.filter(u => u.b === b && u.f === v.f && TIPOS[u.k].v && !u.esp && !u.carga); if (!us.length) return 'No queda nadie en ese frente';
      suelta(m, b); manda(m, us, v.x, v.y, 'atacar'); for (const u of us) u.marca = v.id; m.marca[b] = { id: v.id, f: v.f, x: v.x, y: v.y, t: m.t, fin: b ? m.t + 20 : Infinity };
      if (b) habla(m, 'nilo', `El Coro va a por ${v.k === 'as' ? 'ORION' : `${v.k === 'artilleria' ? 'una' : 'un'} ${TIPOS[v.k].n.toLowerCase()} de ${ESCUADRAS[v.f][v.e]}`}. Retira esa escuadra o cúbrela.`, 'aviso'); else habla(m, 'Escuadras', `Objetivo: ${lista([v])}. Vamos todos.`, 'orden'); return '';
    }
    case 'carga': { // ORION (o el As del Coro) atraviesa las líneas: intocable mientras dura
      const u = viva(m, b, 'as'); if (!sitio || o.f !== 'o') return 'ORION carga en órbita. Toca ese mapa'; if (!u) return 'ORION no está en combate'; if (u.pem > 0) return 'ORION está apagada'; if ((m.espera[b].carga || 0) > m.t) return 'ORION recarga';
      const a = Math.atan2(y - u.y, x - u.x), l = entre(Math.hypot(x - u.x, y - u.y), 300, CARGA.largo); m.espera[b].carga = m.t + CARGA.espera; u.a = a; u.esp = 0; u.huye = false; u.dx = null;
      u.carga = { x: entre(u.x + Math.cos(a) * l, 40, ANCHO - 40), y: entre(u.y + Math.sin(a) * l, 40, ALTO - 40), dados: [], caen: [], en: b ? m.t + AMAGO : m.t, va: false };
      if (b) { habla(m, 'nilo', 'Su As apunta para cargar. ¡Esquiva o apágalo con el PEM!', 'peligro'); m.sucesos.push({ k: 'amago', f: 'o', x: u.x, y: u.y }); } return '';
    }
    case 'auto': { m.auto = !!o.si; return ''; }
    case 'producir': {
      const T = hay(TIPOS, o.k) && TIPOS[o.k]; if (!T || !T.f || !T.v) return 'Eso no se fabrica';
      if (!b && o.k === 'as') return 'ORION vuelve sola';
      const q = m.cola[b][T.f];
      if (!viva(m, b, T.f === 'o' ? 'capital' : 'base')) return 'Sin Céfiro no hay más naves';
      if (T.unico && (viva(m, b, o.k) || q.some(i => i.k === o.k))) return 'Solo puede haber uno';
      if (tropa(m, b, T.f) + q.reduce((a, i) => a + grupo(i.k), grupo(o.k)) > TOPE) return 'Frente completo';
      if (q.length >= 8) return 'Cola llena';
      const c = precio(m, b, o.k); if (m.cred[b] < c) return 'Faltan créditos';
      m.cred[b] -= c; q.push({ k: o.k, c, q: T.t, e: o.e === 0 || o.e === 1 ? o.e : -1 }); return '';
    }
    case 'cancelar': {
      const T = hay(TIPOS, o.k) && TIPOS[o.k], q = T && T.f && m.cola[b][T.f], i = q ? q.findLastIndex(z => z.k === o.k) : -1; if (i < 0) return 'No está en la cola';
      m.cred[b] += q.splice(i, 1)[0].c; return ''; // se devuelve lo que costó, no el precio de ahora
    }
    case 'torre': {
      if (!sitio) return 'Sitio no válido';
      const T = TIPOS.torre, casa = viva(m, b, o.f === 'o' ? 'capital' : 'base'), z = { x, y };
      if (!(casa && lejos(casa, z) < 520) && !m.p.some(p => p.b === b && p.f === o.f && lejos(p, z) < 300)) return 'Solo junto a tu base o a un punto tuyo';
      if (m.u.some(u => u.f === o.f && !TIPOS[u.k].v && lejos(u, z) < T.r + TIPOS[u.k].r) || terreno(m)[o.f].rocas.some(([rx, ry, r]) => Math.hypot(rx - x, ry - y) < r + T.r) || m.p.some(p => p.f === o.f && lejos(p, z) < 90)) return 'Ahí no cabe';
      if (m.cred[b] < T.c) return 'Faltan créditos';
      m.cred[b] -= T.c; nace(m, b, 'torre', o.f, x, y); m.sucesos.push({ k: 'obra', f: o.f, x, y }); return '';
    }
    case 'poder': {
      const P = hay(PODERES, o.k) && PODERES[o.k]; if (!P || !sitio) return 'Orden no válida';
      if (P.silo && !tiene(m, b, 'silo')) return 'Captura antes el silo, en órbita';
      if ((m.espera[b][o.k] || 0) > m.t) return 'Recargando';
      if (m.ener[b] < P.c) return 'Falta energía';
      m.ener[b] -= P.c; m.espera[b][o.k] = m.t + P.espera;
      const cerca = u => u.f === o.f && Math.hypot(u.x - x, u.y - y) < P.r + TIPOS[u.k].r * .5;
      const dados = m.u.filter(u => cerca(u) && (o.k === 'suministro' ? u.b === b && TIPOS[u.k].v && u.vida < TIPOS[u.k].vida : u.b !== b && (o.k === 'pem' || !u.ve))).length;
      if (!b && o.k !== 'misil') habla(m, 'nilo', { escaner: dados ? `Escáner: ${dados} al descubierto.` : 'Escáner: nada nuevo.', pem: dados ? `PEM: ${dados} ${dados > 1 ? 'apagados' : 'apagado'}. ¡Ahora!` : 'PEM al vacío.', suministro: dados ? `Suministros: ${dados} ${dados > 1 ? 'reparadas' : 'reparada'}.` : 'Suministros: nadie los necesitaba.' }[o.k], dados ? 'bien' : '', dados);
      if (o.k === 'escaner') m.ojos.push({ b, f: o.f, x, y, r: P.r, t: 12 });
      if (o.k === 'suministro') for (const u of m.u) if (u.b === b && cerca(u) && TIPOS[u.k].v) u.vida = Math.min(TIPOS[u.k].vida, u.vida + TIPOS[u.k].vida * .5);
      if (o.k === 'pem') for (const u of m.u) if (u.b !== b && cerca(u)) u.pem = TIPOS[u.k].v ? 7 : 4;
      if (o.k === 'misil') lanza(m, b, o.f, x, y, !!b && o.combo === true);
      else m.sucesos.push({ k: o.k, f: o.f, x, y, r: P.r, b });
      return '';
    }
  }
  return 'Orden no válida';
}

export function lanza(m, b, f, x, y, combo = false) { m.misiles.push({ b, f, x, y, r: PODERES.misil.r, t: 4, combo, ojo: !b && azar(m) < [0, .5, .9][m.dif] ? [0, 2.4, 3][m.dif] : 0 }); // ojo: cuándo reacciona el Coro; lo apagado por el PEM no se mueve
  if (b) habla(m, 'nilo', combo ? `¡Combo del Coro ${f === 'o' ? 'en órbita' : 'en tierra'}! Tras el misil viene un PEM. ¡Esquiva ya!` : `Misil del Coro en camino, ${f === 'o' ? 'en órbita' : 'en tierra'}. ¡Esquiva!`, 'peligro'); }
export const enAsalto = (m, b) => m.asalto?.b === b && m.t < m.asalto.fin; // último asalto: quien pierde su nave capital lo lanza todo contra una base que se queda sin escudo
export const blindada = (m, u) => u.k === 'base' && !!viva(m, u.b, 'capital') && !enAsalto(m, 1 - u.b);
function suelta(m, b) { if (m.marca[b]) for (const u of m.u) if (u.b === b && u.marca === m.marca[b].id) { u.marca = 0; u.ord = ''; u.dx = null; } m.marca[b] = null; }
// a qué distancia lateral queda un punto de la calle de una carga; null si no está en ella
export function enCalle(ax, ay, bx, by, x, y) { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, q = ((x - ax) * dx + (y - ay) * dy) / l; return q > -60 && q < l + 60 ? ((y - ay) * dx - (x - ax) * dy) / l : null; }
export const ancho = k => TIPOS.as.r + TIPOS[k].r + 30; // media calle para una unidad de ese tipo
/* medalla: ganar, que ORION no caiga y terminar con más de media base */
export const MEDALLAS = ['', 'bronce', 'plata', 'oro'];
export const premio = m => [m.fin === 'victoria', !m.hitos.caida, (viva(m, 0, 'base')?.vida || 0) > TIPOS.base.vida / 2];

function hiere(m, u, d, de) { // de: quién dispara, para el resumen
  if (u.vida <= 0 || u.carga?.va) return;
  if (blindada(m, u)) { m.sucesos.push({ k: 'escudo', f: u.f, x: u.x, y: u.y }); return; }
  u.vida -= d; u.golpe = m.t;
  if (!u.b && (u.k === 'base' || u.k === 'capital') && m.t - m.alarma > 25) { m.alarma = m.t; habla(m, 'kant', u.k === 'base' ? 'Nos golpean la base. Todo lo que tengas, aquí.' : 'Céfiro bajo fuego. Trae la flota a casa.', 'peligro'); }
  if (u.vida > 0) return;
  if (de) { if (de === 'as') m.hitos.orion++; else { m.hitos.esc[de]++; aprende(m, de); } }
  if (!u.b && TIPOS[u.k].v && u.k !== 'as') olvida(m, u);
  m.sucesos.push({ k: 'bum', f: u.f, x: u.x, y: u.y, r: TIPOS[u.k].r, u: u.k, b: u.b, a: u.a, de });
  if (u.k === 'as' && !u.b) { m.hitos.caida++; m.vuelve = m.t + CARGA.vuelve; habla(m, 'sora', `ORION ha caído. Tardará ${CARGA.vuelve} segundos en volver.`, 'peligro', 1); }
  if (u.k === 'capital') { // refuerzos y aviso, en el paso siguiente: aquí se está recorriendo m.u y el parte del misil taparía a Kant
    m.cola[u.b].o.length = 0; m.asalto = { b: u.b, fin: m.t + ASALTO, llega: true };
  }
  if (u.k === 'base') { m.fin = u.b ? 'victoria' : 'derrota'; m.sucesos.push({ k: 'fin' }); }
}

export const tormenta = m => m.ev?.k === 'tormenta';
export const vista = (m, p) => tormenta(m) ? VISTA * .55 : p.rol === 'radar' ? 900 : VISTA;
export const alcanza = (m, k) => TIPOS[k].vis * (tormenta(m) ? .55 : 1); // lo que ve una unidad
export function mira(m) { // u.ve: si el bando contrario la ve
  for (const u of m.u) u.ve = m.u.some(v => v.b !== u.b && v.f === u.f && lejos(u, v) < alcanza(m, v.k)) || m.ojos.some(o => o.b !== u.b && o.f === u.f && lejos(u, o) < o.r) || m.p.some(p => p.b === 1 - u.b && p.f === u.f && lejos(u, p) < vista(m, p));
}

function elige(m, u, T) {
  let mejor = null, q = Infinity;
  for (const v of m.u) {
    if (v === u || v.f !== u.f || v.vida <= 0) continue;
    const d = lejos(u, v) - TIPOS[v.k].r; if (d > T.vis) continue;
    let n = d;
    if (T.cura) { if (v.b !== u.b || !TIPOS[v.k].v || v.vida >= TIPOS[v.k].vida) continue; }
    else { if (v.b === u.b || !v.ve || blindada(m, v)) continue; if (u.marca === v.id) n *= .2; else if (T.gana === v.k) n *= .6; else if (!TIPOS[v.k].v) n *= 1.4; }
    if (n < q) { q = n; mejor = v; }
  }
  return mejor;
}

function embiste(m, u) {
  const c = u.carga;
  if (!c.va) { // apuntando: aún se le puede parar
    if (u.pem > 0) { u.carga = null; if (u.b) habla(m, 'nilo', 'PEM a tiempo. Su As se queda sin carga.', 'bien', 1); return; }
    u.anda = false; if (m.t < c.en) return; c.va = true; m.sucesos.push({ k: 'carga', f: u.f, x: u.x, y: u.y, x2: c.x, y2: c.y, b: u.b });
  }
  const dx = c.x - u.x, dy = c.y - u.y, d = Math.hypot(dx, dy), p = Math.min(d, 1500 * PASO); if (d > 0) { u.x += dx / d * p; u.y += dy / d * p; } u.anda = true;
  for (const v of m.u) if (v.b !== u.b && v.f === u.f && v.vida > 0 && !c.dados.includes(v.id) && lejos(u, v) < ancho(v.k)) { c.dados.push(v.id); hiere(m, v, CARGA.d / grupo(v.k)); if (v.vida <= 0) c.caen.push(v); }
  if (d > p) return;
  const n = c.caen.length; u.carga = null; u.hx = u.x; u.hy = u.y; m.sucesos.push({ k: 'parte', f: u.f, x: u.x, y: u.y, n, b: u.b, txt: u.b ? (n ? `${n} perdidas` : c.dados.length ? '' : '¡Esquivado!') : n ? n + (n > 1 ? ' derribos' : ' derribo') : '' });
  if (u.b) return habla(m, 'nilo', n ? `Su As nos cuesta ${n}: ${lista(c.caen)}.` : c.dados.length ? `Su As golpea a ${c.dados.length}. Aguantan.` : 'Su As carga al vacío.', n ? 'peligro' : 'bien', n);
  m.hitos.orion += n;
  if (!u.b) habla(m, 'sora', n ? `ORION atraviesa sus líneas: ${lista(c.caen)}.` : c.dados.length ? `ORION golpea a ${c.dados.length}. Siguen en pie.` : 'ORION no encuentra a nadie.', n ? 'bien' : '', n);
}

function mueve(m, u, T, por) {
  if (u.carga) return embiste(m, u);
  if (T.cura && u.pem <= 0 && por.get(u.blanco)) { const v = por.get(u.blanco); if (lejos(u, v) < T.alc) v.vida = Math.min(TIPOS[v.k].vida, v.vida + T.cura * PASO); }
  if (u.pem > 0) { u.pem -= PASO; u.anda = false; return; }
  if (u.esp && m.t >= u.esp) { u.esp = 0; u.huye = false; u.dx = null; if (u.ord === 'atacar') { u.dx = u.hx; u.dy = u.hy; u.lim = plazo(m, u); } } // ya ha caído: cada uno a lo suyo
  u.rec -= PASO;
  if ((m.n + u.id) % 9 === 0 || (u.blanco && !por.has(u.blanco))) u.blanco = elige(m, u, T)?.id || 0;
  const ojo = por.get(u.blanco), v = ojo && lejos(u, ojo) < T.alc * (!tormenta(m) && tiene(m, u.b, 'radar', u.f) ? 1.12 : 1) + TIPOS[ojo.k].r ? ojo : null, casa = u.ord === 'defender' && Math.hypot(u.x - u.hx, u.y - u.hy);
  if (v && T.d && u.rec <= 0) {
    u.rec = T.cad; u.tiro = m.t; m.balas.push({ f: u.f, b: u.b, k: u.k, x: u.x, y: u.y, o: v.id, ox: v.x, oy: v.y, de: u.b || !T.v ? '' : u.k === 'as' ? 'as' : u.f + u.e, d: T.d * CALMA * (T.gana === v.k ? 2 : 1) * (1 + .12 * galones(m, u)), v: T.area ? 420 : 900 });
    m.sucesos.push({ k: 'tiro', f: u.f, x: u.x, y: u.y, u: u.k, b: u.b });
  }
  let gx = null, gy = 0; // hacia dónde
  if (u.huye && u.dx !== null) { gx = u.dx; gy = u.dy; }
  else if (u.esp) { /* fuera del círculo, esperando a que caiga */ }
  else if (u.dx !== null) { if (!v || T.cura || (u.marca && v.id !== u.marca)) { gx = u.dx; gy = u.dy; } } // tras una marca se dispara sin pararse
  else if (T.v && !v && ojo && !(casa > 260)) { gx = ojo.x; gy = ojo.y; } // quien defiende no persigue lejos
  else if (casa > 60 && !v) { gx = u.hx; gy = u.hy; }
  else if (u.ord === 'atacar' && !v && !u.marca && (m.n + u.id) % 90 === 0) u.ord = ''; // zona limpia: vuelve a decidir sola
  if (v && u.dx !== null) u.lim += PASO; // pararse a pelear no gasta plazo
  u.anda = false;
  if (gx !== null && T.v) {
    const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy);
    if (d < 14 || (u.dx !== null && m.t > u.lim)) { if (u.dx !== null && !u.esp) { u.hx = u.x; u.hy = u.y; } u.dx = null; u.huye = false; }
    else { const p = Math.min(d, T.v * (u.huye === 2 ? 2 : u.huye ? 1.15 : 1) * PASO); u.x += dx / d * p; u.y += dy / d * p; u.anda = true; if (!v) gira(u, Math.atan2(dy, dx), 5); }
  }
  if (v && !T.cura) gira(u, Math.atan2(v.y - u.y, v.x - u.x), 9);
}
const gira = (u, a, v) => { const d = Math.atan2(Math.sin(a - u.a), Math.cos(a - u.a)); u.a += entre(d, -v * PASO, v * PASO); };

function separa(m) {
  for (const f of FRENTES) for (let l = m.u.filter(u => u.f === f), i = 0; i < l.length; i++) {
    const u = l[i], T = TIPOS[u.k]; if (!T.v || u.carga) continue;
    for (let j = 0; j < l.length; j++) {
      const w = l[j], W = TIPOS[w.k], fijo = !W.v; if (j === i || (!fijo && j < i)) continue;
      const min = (T.r + W.r) * (fijo ? 1 : .85), dx = u.x - w.x, dy = u.y - w.y; if (dx >= min || dx <= -min || dy >= min || dy <= -min) continue; // casi todas caen aquí
      const d = Math.hypot(dx, dy) || .01; if (d >= min) continue;
      const e = (min - d) * (fijo ? 1 : .25), nx = dx / d, ny = dy / d;
      u.x += (nx - (fijo ? ny * .4 : 0)) * e; u.y += (ny + (fijo ? nx * .4 : 0)) * e; // el empujón lateral evita quedarse clavado de frente
      if (!fijo) { w.x -= nx * e; w.y -= ny * e; }
    }
    // shortcut: rocas redondas y sueltas que se rodean resbalando; si algún día hay muros o pasillos, hará falta buscar caminos
    for (const [x, y, r] of terreno(m)[u.f].rocas) { const dx = u.x - x, dy = u.y - y, d = Math.hypot(dx, dy) || .01, min = r + T.r * .8; if (d < min) { const e = min - d; u.x += (dx / d - dy / d * .6) * e; u.y += (dy / d + dx / d * .6) * e; } }
    u.x = entre(u.x, 30, ANCHO - 30); u.y = entre(u.y, 30, ALTO - 30);
  }
}

// quien está solo alrededor lo va ganando; vacío o con los dos bandos, se queda como está
function disputa(m, p) {
  const n = [0, 0]; for (const u of m.u) if (u.f === p.f && TIPOS[u.k].v && lejos(u, p) < 190) n[u.b]++;
  if (!n[0] === !n[1]) return false;
  p.cap = entre(p.cap + (n[0] ? 1 : -1) * PASO * Math.min(3, (n[0] + n[1]) / 2) / 12, -1, 1); return true;
}

/* ---------- sucesos: algo que disputar cada par de minutos ---------- */
export const PREMIO = 400;
export const SUCESOS = { convoy: { n: 'Convoy', f: 't' }, deriva: { n: 'Nave a la deriva', f: 'o' }, tormenta: { n: 'Tormenta magnética' } };
export function ocurre(m, k) {
  const s = azar(m) < .5 ? 1 : -1; m.era = k; m.ev = { k, f: SUCESOS[k].f || '', x: ANCHO / 2, y: 0, v: 0, cap: 0, t: k === 'tormenta' ? 30 : SUCESO };
  if (k === 'convoy') { m.ev.y = ALTO / 2 - s * 720; m.ev.v = s * 1440 / SUCESO; } if (k === 'deriva') m.ev.y = ALTO / 2 + s * (320 + azar(m) * 30);
  habla(m, 'nilo', { convoy: `Convoy de créditos en tierra, por el centro del mapa. Rodéalo antes que ellos: ${PREMIO} créditos.`, deriva: 'Nave a la deriva en órbita. Quien llegue antes se queda con un crucero.', tormenta: 'Tormenta magnética: 30 segundos sin radares y todos vemos la mitad.' }[k], 'aviso'); m.sucesos.push({ k: 'evento', que: k, f: m.ev.f, x: m.ev.x, y: m.ev.y });
}
function suceso(m) {
  const e = m.ev;
  if (!e) { if (m.t > m.prox && !enAsalto(m, 0) && !enAsalto(m, 1)) { const ks = Object.keys(SUCESOS).filter(k => k !== m.era); ocurre(m, ks[azar(m) * ks.length | 0]); } return; }
  e.t -= PASO; e.y += e.v * PASO; if (e.f) disputa(m, e); const b = e.cap >= 1 ? 0 : e.cap <= -1 ? 1 : -1; if (b < 0 && e.t > 0) return;
  m.ev = null; m.prox = m.t + 75 + azar(m) * 30;
  if (b < 0) return habla(m, 'nilo', { convoy: 'El convoy se ha ido. Nadie se lo queda.', deriva: 'La nave a la deriva se pierde en el vacío.', tormenta: 'Pasa la tormenta. Los radares vuelven.' }[e.k]);
  if (e.k === 'convoy') m.cred[b] += PREMIO; else { const l = menor(m, b, 'o'); nace(m, b, 'crucero', 'o', e.x, e.y, l); if (!b) habla(m, 'ilya', `La nave es nuestra. Un crucero más para ${ESCUADRAS.o[l]}.`, 'bien', 1); }
  if (b) habla(m, 'nilo', e.k === 'convoy' ? `El Coro se queda con el convoy y sus ${PREMIO} créditos.` : 'El Coro se queda con la nave. Tiene un crucero más.', 'aviso'); else if (e.k === 'convoy') habla(m, 'ilya', `Convoy nuestro: ${PREMIO} créditos.`, 'bien', 1);
  m.sucesos.push({ k: 'botin', f: e.f, x: e.x, y: e.y, b, txt: e.k === 'convoy' ? `+${PREMIO} créditos` : '+1 crucero' });
}

export function paso(m) {
  if (m.fin) return;
  m.t += PASO; m.n++;
  for (const b of [0, 1]) {
    m.cred[b] += ingreso(m, b) * PASO; m.ener[b] = Math.min(100, m.ener[b] + (tiene(m, b, 'reactor') ? 2.2 : 1.1) * PASO);
    for (const f of FRENTES) {
      const q = m.cola[b][f], c = q[0]; if (!c || (c.q -= PASO * (b && m.cred[1] > 700 ? 1.6 : 1)) > 0) continue; // con la caja llena, el Coro fabrica más deprisa: si no, el dinero se le queda sin gastar
      q.shift(); const [x, y] = terreno(m)[f].casas[b], s = b ? -1 : 1; manda(m, peloton(m, b, f, c.k, c.e < 0 ? menor(m, b, f) : c.e), x + (270 + azar(m) * 60) * s, y + (azar(m) - .5) * 320, ''); if (!b) m.sucesos.push({ k: 'listo', u: c.k });
    }
  }
  oleada(m);
  const A = m.asalto;
  if (A?.llega) {
    habla(m, 'kant', A.b ? `Nave capital destruida. El Coro lanza su último asalto y nuestro escudo cae ${ASALTO} segundos. ¡Aguanta o remata!` : `Hemos perdido Céfiro. Quedan ${ASALTO} segundos y todos los refuerzos: su escudo ha caído. ¡A por su base!`, 'peligro');
    A.llega = false; const [x, y] = terreno(m).t.casas[A.b], s = A.b ? -1 : 1; for (const u of m.u) if (u.b === A.b && u.f === 't' && !u.ord && !u.esp) u.dx = null;
    const ola = ['tanque', 'dron', 'tanque', 'artilleria', 'tanque', 'dron', 'artilleria']; for (let i = 0; i < (A.b ? [6, 10, 14][m.dif] : 10); i++) { const k = i === 7 && !viva(m, A.b, 'mecha') ? 'mecha' : ola[i % 7]; for (let j = 0; j < grupo(k); j++) nace(m, A.b, k, 't', x + (170 + (i / 4 | 0) * 80 + j * 45) * s, y + (i % 4 - 1.5) * 80 + (j % 2) * 30, i % 2); } m.sucesos.push({ k: 'asalto', f: 't', b: A.b });
  } else if (A && !A.dicho && m.t >= A.fin) { A.dicho = true; habla(m, 'kant', A.b ? 'Han gastado todo lo que tenían. La flota abre fuego sobre su base.' : 'Se acabó el asalto. Nos disparan desde órbita: remata ya.', A.b ? 'bien' : 'peligro'); }
  if (m.vuelve && m.t >= m.vuelve) { m.vuelve = 0; if (viva(m, 0, 'capital')) { const [x, y] = terreno(m).o.casas[0]; nace(m, 0, 'as', 'o', x + 240, y); m.sucesos.push({ k: 'listo', u: 'as' }); habla(m, 'sora', 'ORION vuelve al combate.', 'bien'); } }
  if (m.n % 6 === 0) for (const b of [0, 1]) if (m.marca[b]) {
    const k = m.marca[b], v = m.u.find(u => u.id === k.id);
    if (!v) { suelta(m, b); if (b) habla(m, 'nilo', 'Han derribado lo que buscaban.', 'aviso'); else habla(m, 'nilo', 'Objetivo abatido.', 'bien', 1); }
    else if (m.t > k.fin) { suelta(m, b); habla(m, 'nilo', 'El Coro desiste. La escuadra está a salvo.', 'bien'); }
    else if (v.ve) { for (const u of m.u) if (u.b === b && u.marca === k.id && !u.esp) { u.hx += v.x - k.x; u.hy += v.y - k.y; if (u.dx !== null || lejos(u, v) > TIPOS[u.k].alc) { u.dx = u.hx; u.dy = u.hy; u.lim = plazo(m, u); } } k.x = v.x; k.y = v.y; k.t = m.t; }
    else if (m.t - k.t > 8) { suelta(m, b); if (!b) habla(m, 'nilo', 'Hemos perdido el objetivo de vista.'); }
  }
  for (const z of m.misiles) if (z.combo && z.t < 1.6) { z.combo = false; orden(m, 1, { t: 'poder', k: 'pem', f: z.f, x: z.x, y: z.y }); } // su PEM llega tarde a propósito: quien esquiva pronto se libra
  for (const z of m.misiles) if (z.ojo && z.t < z.ojo) { z.ojo = 0; orden(m, 1, { t: 'esquivar' }); }
  if (m.t > LARGA && m.n % 30 === 0) { // batalla larga: las naves capitales se agotan y cae antes la más tocada
    if (m.t < LARGA + 1.01) habla(m, 'ilya', 'Quince minutos de batalla. Las dos naves capitales empiezan a ceder.', 'aviso');
    for (const b of [0, 1]) { const c = viva(m, b, 'capital'), d = TIPOS.capital.vida / 480; if (c) { if (c.vida > d) c.vida -= d; else hiere(m, c, d); } }
  }
  const por = new Map(m.u.map(u => [u.id, u]));
  for (const u of m.u) mueve(m, u, TIPOS[u.k], por);
  separa(m);
  for (const b of m.balas) {
    const o = por.get(b.o); if (o?.vida > 0) { b.ox = o.x; b.oy = o.y; }
    const dx = b.ox - b.x, dy = b.oy - b.y, d = Math.hypot(dx, dy), p = b.v * PASO;
    if (d > p + 6) { b.x += dx / d * p; b.y += dy / d * p; continue; }
    b.fuera = true; m.sucesos.push({ k: 'da', f: b.f, x: b.ox, y: b.oy, b: b.b, area: TIPOS[b.k].area });
    if (o) hiere(m, o, b.d, b.de);
    if (TIPOS[b.k].area) for (const u of m.u) if (u !== o && u.b !== b.b && u.f === b.f && Math.hypot(u.x - b.ox, u.y - b.oy) < TIPOS[b.k].area) hiere(m, u, b.d / grupo(u.k), b.de);
  }
  m.balas = m.balas.filter(b => !b.fuera);
  if (m.n % 30 === 0) for (const b of [0, 1]) { // sin nave capital rival, la flota bombardea su base: quien domina la órbita acaba ganando y no hay tablas
    const base = m.u.find(u => u.k === 'base' && u.b !== b), n = m.u.filter(u => u.b === b && u.f === 'o' && TIPOS[u.k].v && TIPOS[u.k].d).length; if (!base || !n || viva(m, 1 - b, 'capital') || enAsalto(m, 1 - b)) continue; // primero, su último asalto
    m.sucesos.push({ k: 'da', f: 't', x: base.x + (azar(m) - .5) * 180, y: base.y + (azar(m) - .5) * 180, b, area: 60 }); hiere(m, base, n * TIPOS.base.vida / 5400);
  }
  for (const z of m.misiles) if ((z.t -= PASO) <= 0) {
    const caen = [[], []]; let dados = 0, combo = 0; const salvo = m.u.filter(u => u.f === z.f && u.b !== z.b && u.esp && lejos(u, z) < z.r * 2).length;
    for (const u of m.u) { const d = lejos(u, z) - TIPOS[u.k].r * .5; if (u.f !== z.f || d >= z.r || u.vida <= 0) continue; if (u.b !== z.b && !blindada(m, u)) dados++; const c = u.b !== z.b && u.pem > 0; if (c) combo++; hiere(m, u, (c ? 740 : 460) / grupo(u.k) * (1 - .5 * Math.max(0, d) / z.r)); if (u.vida <= 0) caen[u.b].push(u); }
    const n = caen[1 - z.b].length, mias = caen[0].length;
    if (!z.b) { m.hitos.misil = Math.max(m.hitos.misil, n); if (combo && n) m.hitos.combo++; }
    m.sucesos.push({ k: 'misil', f: z.f, x: z.x, y: z.y, r: z.r, b: z.b, n: Math.max(n, mias), txt: z.b ? (mias ? `${mias} perdidas` : salvo ? '¡Esquivado!' : '') : (combo && n ? '¡COMBO! ' : '') + (n ? n + (n > 1 ? ' bajas' : ' baja') : salvo ? '¡Lo esquivan!' : dados ? 'Sin bajas' : 'Al vacío') });
    if (z.b) habla(m, 'nilo', mias ? `El misil nos cuesta ${mias}: ${lista(caen[0])}.` + (salvo ? ` ${salvo} lo esquivan.` : '') : salvo ? `Misil esquivado. ${salvo} a salvo.` : 'El misil del Coro no ha derribado a nadie.', mias ? 'peligro' : 'bien', mias);
    else habla(m, 'nilo', (n ? `${combo ? '¡Combo!' : 'Impacto.'} ${n} ${n > 1 ? 'bajas' : 'baja'}: ${lista(caen[1])}.${salvo ? ` ${salvo} lo esquivan.` : ''}` : salvo ? `El Coro esquiva el misil: ${salvo} a salvo. Apágalos antes con el PEM.` : dados ? `Impacto. ${dados} tocados, ninguna baja.` : 'Misil al vacío. No había nadie.') + (mias ? ` También caen ${mias} de los nuestros.` : ''), n ? 'bien' : '', n);
  }
  m.misiles = m.misiles.filter(z => z.t > 0);
  for (const o of m.ojos) o.t -= PASO; m.ojos = m.ojos.filter(o => o.t > 0);
  m.u = m.u.filter(u => u.vida > 0);
  suceso(m);
  for (const p of m.p) {
    if (!disputa(m, p)) continue;
    const b = p.cap >= 1 ? 0 : p.cap <= -1 ? 1 : p.b === 0 && p.cap <= 0 || p.b === 1 && p.cap >= 0 ? -1 : p.b;
    if (b !== p.b) { const de = p.b; p.b = b; m.sucesos.push({ k: 'punto', f: p.f, x: p.x, y: p.y, b }); if (b === 0) habla(m, 'nilo', ROLES[p.rol].si, 'bien'); else if (de === 0) habla(m, 'sora', ROLES[p.rol].no, 'aviso'); }
  }
  if (m.n % 6 === 0) { mira(m); acecha(m); }
  if (m.n % 45 === 0) { ia(m, 0); ia(m, 1); }
}

/* ---------- los dos ejércitos ----------
   La misma IA lleva las escuadras de ambos bandos, con las mismas reglas y la misma orden(). Solo toca unidades sin orden del comandante.
   Torres y poderes son del comandante: los nuestros los decide el jugador; los del Coro, el final de esta función. La IA no sufre la niebla. */
function ia(m, b) {
  const s = m.ia[b], mios = m.u.filter(u => u.b === b), rival = m.u.filter(u => u.b !== b);
  for (const f of FRENTES) {
    const ks = Object.keys(TIPOS).filter(k => TIPOS[k].f === f && TIPOS[k].v && !TIPOS[k].cura), casaK = f === 'o' ? 'capital' : 'base';
    if (b || m.auto) {
      if (!s.quiere[f]) { // responde a lo que más tiene el rival, o improvisa
        const cuenta = k => rival.filter(u => u.k === k).length, top = ks.filter(k => !TIPOS[k].unico).sort((x, y) => cuenta(y) - cuenta(x))[0];
        s.quiere[f] = b && f === 'o' && m.t > (s.as ?? [240, 150, 90][m.dif]) && !viva(m, 1, 'as') ? (s.as = m.t + 120, 'as') : b && f === 't' && m.t > 240 && azar(m) < .12 ? 'mecha' : azar(m) < .5 ? ks.find(k => TIPOS[k].gana === top) : ks.filter(k => !TIPOS[k].unico)[azar(m) * 3 | 0];
      }
      const r = m.cola[b][f].length ? 'espera' : orden(m, b, { t: 'producir', k: s.quiere[f] }); if (r !== 'espera' && r !== 'Faltan créditos') s.quiere[f] = null;
    }
    const casa = mios.find(u => u.k === casaK), meta = rival.find(u => u.k === casaK);
    for (const e of [0, 1]) {
      const libres = mios.filter(u => u.f === f && u.e === e && TIPOS[u.k].v && !u.ord && u.dx === null && !u.blanco && !u.esp); if (!libres.length) continue;
      const ve = (x, y) => { manda(m, libres, x, y, ''); }, ult = f === 't' && meta && enAsalto(m, b), intruso = !ult && casa && rival.find(u => u.f === f && lejos(u, casa) < 700);
      if (ult) { ve(meta.x, meta.y); continue; }
      if (intruso) { ve(intruso.x, intruso.y); continue; }
      if (m.ev?.f === f && e === 1 && libres.length > 3) { ve(m.ev.x, m.ev.y + m.ev.v * 5); continue; } // Bravo y Delta, a por el botín
      if (libres.length < Math.min(8, 3 + m.t / 90)) continue;
      const gana = p => lejos(p, libres[0]) - (p.rol === 'silo' ? 500 : 0); // el silo vale el rodeo
      const pts = m.p.filter(p => p.f === f && p.b !== b).sort((x, y) => gana(x) - gana(y)), asalta = meta && !blindada(m, meta) && (!pts.length || libres.length > 13);
      const z = asalta ? meta : pts[e] || pts[0] || m.p.filter(p => p.f === f)[azar(m) * 3 | 0]; ve(z.x, z.y);
    }
  }
  if (!b) return;
  if (m.cred[1] > 600) { const p = m.p.find(p => p.b === 1 && !mios.some(u => u.k === 'torre' && u.f === p.f && lejos(u, p) < 300)); if (p) orden(m, 1, { t: 'torre', f: p.f, x: p.x + 130, y: p.y - 90 }); }
  comandante(m, s, mios, rival);
}

/* El comandante del Coro juega con las armas del jugador. Todo lo avisa antes, y cuanto más difícil, más a menudo. */
function comandante(m, s, mios, rival) {
  const vale = u => rival.filter(v => v.f === u.f && TIPOS[v.k].v && lejos(u, v) < 200).length, as = viva(m, 1, 'as');
  if (m.t >= s.poder) {
    const gordo = rival.filter(u => TIPOS[u.k].v).sort((x, y) => vale(y) - vale(x))[0], silo = tiene(m, 1, 'silo');
    if (gordo && vale(gordo) >= 9) {
      const combo = m.dif > 0 && silo && azar(m) < .6; if (combo && m.ener[1] < 100) { /* ahorra para el golpe grande */ if (m.t < s.poder + 25) return; }
      if (!orden(m, 1, { t: 'poder', k: silo && azar(m) < .8 ? 'misil' : 'pem', f: gordo.f, x: gordo.x, y: gordo.y, combo: combo && m.ener[1] >= 100 })) s.poder = m.t + [80, 55, 38][m.dif];
    }
  }
  if (as && m.duelo !== 1 && !as.carga && as.pem <= 0 && m.t > (s.carga || 0)) {
    let mejor = null, q = 3; for (const v of rival) if (v.f === 'o' && v.ve && TIPOS[v.k].v && lejos(as, v) < 800) { const d = lejos(as, v) || 1, bx = as.x + (v.x - as.x) / d * 850, by = as.y + (v.y - as.y) / d * 850, n = rival.filter(w => w.f === 'o' && TIPOS[w.k].v && Math.abs(enCalle(as.x, as.y, bx, by, w.x, w.y) ?? 999) < ancho(w.k)).length; if (n > q) { q = n; mejor = { x: bx, y: by }; } }
    if (mejor && !orden(m, 1, { t: 'carga', f: 'o', ...mejor })) s.carga = m.t + [50, 34, 24][m.dif];
  }
  if (!m.marca[1] && m.t > (s.marca ?? 75) && !enAsalto(m, 1)) {
    const presa = rival.filter(u => u.ve && ['as', 'crucero', 'mecha', 'artilleria'].includes(u.k) && mios.filter(w => w.f === u.f && TIPOS[w.k].v).length > 8).sort((x, y) => TIPOS[y.k].c - TIPOS[x.k].c)[0];
    if (presa && !orden(m, 1, { t: 'marcar', id: presa.id })) s.marca = m.t + [110, 70, 45][m.dif];
  }
}

/* hacia dónde va cada escuadra con orden tuya, para pintar su línea */
export function rumbos(m) {
  const l = [], R = Math.round;
  for (const f of FRENTES) for (const e of [0, 1]) {
    const us = m.u.filter(u => !u.b && u.f === f && u.e === e && u.ord && u.dx !== null && !u.esp), n = us.length, med = c => R(us.reduce((a, u) => a + u[c], 0) / n); if (n) l.push([f, e, med('x'), med('y'), med('hx'), med('hy'), us[0].ord]);
  }
  return l;
}
/* Lo que ve el móvil: solo lo propio y lo descubierto */
export function foto(m) {
  const R = Math.round;
  return { map: m.mapa, ev: m.ev ? [m.ev.k, m.ev.f, R(m.ev.x), R(m.ev.y), R(m.ev.cap * 100), Math.ceil(m.ev.t)] : null, gal: Object.fromEntries(Object.entries(m.vet).map(([k, v]) => [k, GALON.filter(n => v.n >= n).length])), t: R(m.t), cr: R(m.cred[0]), en: R(m.ener[0]), ing: R(ingreso(m, 0)), fin: m.fin, auto: m.auto, pr: Object.fromEntries(Object.keys(TIPOS).map(k => [k, precio(m, 0, k)])),
    esp: Object.fromEntries(Object.keys(PODERES).map(k => [k, Math.max(0, Math.ceil((m.espera[0][k] || 0) - m.t))])),
    cola: Object.fromEntries(FRENTES.map(f => [f, m.cola[0][f].map(c => [c.k, R(100 - c.q / TIPOS[c.k].t * 100)])])),
    u: m.u.filter(u => !u.b || u.ve).map(u => [u.id, u.k, u.b, u.f, R(u.x), R(u.y), R(u.vida / TIPOS[u.k].vida * 100), u.e, blindada(m, u) ? 1 : 0, u.b ? '' : u.ord]),
    p: m.p.map(p => [p.f, p.x, p.y, p.b, R(p.cap * 100), p.rol]), rum: rumbos(m), mar: m.marca[0]?.id || 0, pre: m.marca[1]?.id || 0, pri: m.fin ? premio(m) : null, car: m.u.filter(u => u.b && u.carga && !u.carga.va).map(u => [R(u.x), R(u.y), R(u.carga.x), R(u.carga.y), u.carga.en - m.t])[0] || null, asa: enAsalto(m, 0) || enAsalto(m, 1) ? [m.asalto.b, Math.ceil(m.asalto.fin - m.t)] : null,
    ori: [viva(m, 0, 'as') ? 1 : 0, Math.max(0, Math.ceil((m.espera[0].carga || 0) - m.t)), Math.max(0, Math.ceil(m.vuelve - m.t))], ojos: m.ojos.filter(o => !o.b).map(o => [o.f, R(o.x), R(o.y), o.r]), mis: m.misiles.map(z => [z.f, R(z.x), R(z.y), z.r, z.t, z.b]) };
}
