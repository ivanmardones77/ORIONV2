// Código QR de un solo tamaño (versión 5, corrección L): 37 × 37 y hasta 106 letras, de sobra para la dirección del mando.
// shortcut: siempre la misma máscara y el mismo tamaño; si la dirección crece, hará falta elegir versión
export function qr(txt) {
  const N = 37, D = 108, E = 26, b = new TextEncoder().encode(txt), bits = []; if (b.length > 106) return null;
  const mete = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  mete(4, 4); mete(b.length, 8); for (const x of b) mete(x, 8); mete(0, 4); for (let r = 236; bits.length < D * 8; r ^= 236 ^ 17) mete(r, 8);
  const w = Array.from({ length: D }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2)), exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 285; }
  const por = (a, c) => a && c ? exp[(log[a] + log[c]) % 255] : 0; let gen = [1];
  for (let i = 0; i < E; i++) { const n = Array(gen.length + 1).fill(0); gen.forEach((g, j) => { n[j] ^= g; n[j + 1] ^= por(g, exp[i]); }); gen = n; }
  const r = [...w, ...Array(E).fill(0)]; for (let i = 0; i < D; i++) { const c = r[i]; gen.forEach((g, j) => { r[i + j] ^= por(g, c); }); }
  for (const x of r.slice(D)) mete(x, 8);
  const m = Array.from({ length: N }, () => Array(N).fill(null)), pon = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = v ? 1 : 0; };
  for (let i = 0; i < N; i++) { pon(i, 6, i % 2 === 0); pon(6, i, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); pon(cx + x, cy + y, d !== 2 && d !== 4); }
  for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) pon(30 + x, 30 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const F = i => 0x77C4 >> i & 1; // corrección L con la máscara 0
  for (let i = 0; i < 6; i++) pon(8, i, F(i)); pon(8, 7, F(6)); pon(8, 8, F(7)); pon(7, 8, F(8)); for (let i = 9; i < 15; i++) pon(14 - i, 8, F(i));
  for (let i = 0; i < 8; i++) pon(N - 1 - i, 8, F(i)); for (let i = 8; i < 15; i++) pon(8, N - 15 + i, F(i)); pon(8, N - 8, 1);
  let k = 0; for (let d = N - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let v = 0; v < N; v++) for (const x of [d, d - 1]) { const y = (d + 1 & 2) === 0 ? N - 1 - v : v; if (m[y][x] === null) m[y][x] = (bits[k++] || 0) ^ ((x + y) % 2 === 0 ? 1 : 0); } }
  return m;
}
export function pintaQR(c, txt) { // con su borde blanco, que los lectores lo necesitan
  const m = qr(txt); c.hidden = !m; if (!m) return; const L = 6; c.width = c.height = 45 * L; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; m.forEach((f, y) => f.forEach((v, x) => { if (v) g.fillRect((x + 4) * L, (y + 4) * L, L, L); }));
}
