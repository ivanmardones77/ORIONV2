// Enlace directo entre el PC y el móvil (WebRTC), para la web, donde no hay servidor propio.
// El servicio público de PeerJS solo los presenta: ve el código de la partida y las direcciones de los dos aparatos. Las órdenes y la batalla van del uno al otro, cifradas.
// shortcut: solo dentro de la misma red. Para jugar con el móvil fuera de ella haría falta otro servicio (STUN) que diga a cada uno su dirección pública
export const nuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

function buzon(id, clave, llega, abierto) { // se rehace solo si se corta
  let ws, late, fin = false;
  const abre = () => {
    ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${clave}&version=1.5.4`);
    ws.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } if (d.type === 'OPEN') abierto(true); else if ((d.type === 'OFFER' || d.type === 'ANSWER') && typeof d.payload?.sdp?.sdp === 'string') llega(d.src, d.type, { type: d.type.toLowerCase(), sdp: d.payload.sdp.sdp }); };
    ws.onclose = () => { clearInterval(late); if (fin) return; abierto(false); setTimeout(() => fin || abre(), 3000); };
    late = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); // sin latido, el servicio cierra al minuto
  };
  abre(); return { manda: (dst, type, sdp) => { if (ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload: { sdp, type: 'data', connectionId: 'dc_mando', label: 'mando', reliable: true, serialization: 'json' } })); }, cierra() { fin = true; clearInterval(late); ws.close(); } };
}
// las direcciones van todas juntas en un solo mensaje
const completa = p => new Promise(r => { if (p.iceGatheringState === 'complete') return r(); p.addEventListener('icegatheringstatechange', () => p.iceGatheringState === 'complete' && r()); setTimeout(r, 2500); });
const lee = (e, recibe) => { let d; try { d = JSON.parse(e.data); } catch { return; } recibe(d); };
const suelta = (c, txt) => { if (c.readyState !== 'open') return false; if (c.bufferedAmount < 256 * 1024) c.send(txt); return true; }; // un móvil atascado pierde fotos, no memoria

/* el PC: espera con su código a que lo llamen */
export function anfitrion(id, clave, recibe, cambia) {
  const canales = new Set(), casas = new Set();
  const b = buzon(id, clave, async (de, tipo, oferta) => {
    if (tipo !== 'OFFER' || casas.size >= 6) return; const p = new RTCPeerConnection(); casas.add(p); let c = null;
    const cae = () => { casas.delete(p); p.close(); if (canales.delete(c)) cambia(canales.size); };
    setTimeout(() => canales.has(c) || cae(), 20000); p.onconnectionstatechange = () => p.connectionState === 'failed' && cae();
    p.ondatachannel = e => { if (c) return; c = e.channel; const entra = () => { canales.add(c); cambia(canales.size); }; if (c.readyState === 'open') entra(); else c.onopen = entra; c.onclose = cae; c.onmessage = q => { if (typeof q.data === 'string' && q.data.length < 16384) lee(q, recibe); }; };
    try { await p.setRemoteDescription(oferta); await p.setLocalDescription(); await completa(p); b.manda(de, 'ANSWER', p.localDescription); } catch { cae(); }
  }, () => {});
  return { manda(m) { if (!canales.size) return; const txt = JSON.stringify(m); for (const c of canales) suelta(c, txt); } };
}

/* el móvil: llama hasta que contesten, y vuelve a llamar si se corta */
export function invitado(codigo, recibe, cambia) {
  let canal = null, p = null, reloj;
  (function busca() {
    const b = buzon(nuevo(), nuevo(), (de, tipo, r) => { if (tipo === 'ANSWER' && de === codigo && p?.signalingState === 'have-local-offer') p.setRemoteDescription(r).catch(() => {}); }, si => { clearInterval(reloj); if (si && !canal) { llama(); reloj = setInterval(llama, 12000); } });
    async function llama() {
      p?.close(); const q = p = new RTCPeerConnection(), c = q.createDataChannel('mando');
      const cae = () => { if (canal !== c) return; canal = null; q.close(); cambia(false); busca(); };
      c.onopen = () => { if (p !== q) return; clearInterval(reloj); b.cierra(); canal = c; cambia(true); }; c.onclose = cae; c.onmessage = e => lee(e, recibe); q.onconnectionstatechange = () => q.connectionState === 'failed' && cae();
      try { await q.setLocalDescription(); await completa(q); if (p === q) b.manda(codigo, 'OFFER', q.localDescription); } catch { /* lo intenta otra vez con el reloj */ }
    }
  })();
  return { manda: m => !!canal && suelta(canal, JSON.stringify(m)) };
}
