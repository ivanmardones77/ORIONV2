// Escena en vídeo con un botón a tiempo, como las de ORION: entrada, casi se congela al pedir el botón, y luego acierto o fallo.
// El reloj lo pone el bucle de la batalla con tic(), así que con la ventana oculta también espera.
// Las cinemáticas usan la misma pantalla, con un solo vídeo y sin botón.
const caja = document.querySelector('#duelo'), V = {}, C = {}; let D = null;
export const enEscena = () => D, foto = () => D && { f: D.f, lado: D.lado, titulo: D.titulo };
function pide(M, k, n) {
  const v = M[k] ||= caja.insertBefore(Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }), caja.firstChild), src = `../assets/mando_art/${n}.mp4`;
  if (v.getAttribute('src') !== src) { v.src = src; v.load(); }
}
export function prepara(n) { // n: prefijo de los vídeos. Se piden al empezar la batalla para que estén listos a los dos minutos
  for (const k of ['entra', 'gana', 'pierde']) pide(V, k, `${n}-${k}`);
}
export const pideCine = (...ns) => { for (const n of ns) pide(C, n, `cine-${n}`); };
// devuelve false si el vídeo aún no ha llegado: la partida sigue sin él · fin(null, si se ha saltado)
export function cine(n, titulo, fin) {
  const v = C[n]; if (D || !v || v.readyState < 3 || v.error) return false;
  D = { f: 'cine-' + n, t: 0, v, titulo, fin }; void caja.offsetWidth; caja.hidden = false; caja.dataset.f = 'cine'; caja.querySelector('b').textContent = titulo; // offsetWidth: el rótulo vuelve a animarse con dos seguidas
  v.classList.add('va'); v.currentTime = 0; v.play().catch(() => {}); return true;
}
export const listos = () => Object.values(V).length === 3 && Object.values(V).every(v => v.readyState >= 3 && !v.error);
// o: qt segundo en que pide el botón · dura lo que da para pulsarlo · cambia(fase) · fin(true acierto, false fallo, null saltada)
export function escena(o) { D = { ...o, lado: Math.random() < .5 ? -1 : 1, t: 0, f: '' }; caja.hidden = false; caja.style.setProperty('--d', o.dura + 's'); pon('entra'); }
function pon(f) {
  D.f = f; D.t = 0; caja.dataset.f = f;
  if (f === 'pide') V.entra.playbackRate = .12;
  else for (const [k, v] of Object.entries(V)) { v.classList.toggle('va', k === f); if (k === f) { v.playbackRate = 1; v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); }
  for (const b of caja.querySelectorAll('[data-l]')) b.classList.toggle('ya', f === 'pide' && +b.dataset.l === D.lado);
  caja.querySelector('b').textContent = { entra: 'Duelo de ases', pide: '¡Esquiva!', gana: '¡Derribado!', pierde: '¡Tocada!' }[f]; D.cambia(f);
}
export function pulsa(lado) { if (!D) return; if (!lado) return cierra(true); if (D.f === 'pide') pon(lado === D.lado ? 'gana' : 'pierde'); }
function cierra(salta = false) { const { f, fin } = D; D = null; for (const v of caja.querySelectorAll('video')) { v.pause(); v.classList.remove('va'); } caja.hidden = true; fin(f === 'gana' ? true : f === 'pierde' ? false : null, salta); }
export function tic(dt) {
  D.t += dt; const v = D.v || V[D.f];
  if (D.f === 'entra') { if (v.currentTime >= D.qt || v.ended || D.t > D.qt + 4) pon('pide'); }
  else if (D.f === 'pide') { if (D.t > D.dura) pon('pierde'); }
  else if (v.ended || D.t > 7) cierra();
}
for (const b of caja.querySelectorAll('button')) b.onclick = () => pulsa(+b.dataset.l || 0);
addEventListener('keydown', e => { // mientras dura, el teclado es suyo
  if (!D || e.ctrlKey || e.metaKey || e.code === 'Tab' || ((e.code === 'Enter' || e.code === 'Space') && e.target.tagName === 'BUTTON')) return;
  e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') pulsa(-1); else if (e.code === 'ArrowRight' || e.code === 'KeyD') pulsa(1); else if (e.code === 'Escape') pulsa(0);
}, true);
