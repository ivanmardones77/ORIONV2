// Une la batalla (pc) con la tableta (movil). El móvil de verdad va por el servidor; la tableta acoplada en la misma ventana, por BroadcastChannel,
// así el juego también funciona publicado en una web estática, sin servidor.
export function enlace(rol, recibe, red, soloLocal = false) {
  const canal = new BroadcastChannel('orion-mando'), otro = rol === 'pc' ? 'movil' : 'pc'; let es = null, ocupado = false;
  canal.onmessage = e => e.data?.para === rol && recibe(e.data.m);
  if (!soloLocal) {
    es = new EventSource('../enlace/' + rol);
    es.onmessage = e => { const d = JSON.parse(e.data); if (!d.red) return recibe(d); if (d.red.relevo) es.close(); red(d.red); };
    es.onerror = () => red({ corte: true });
  }
  return {
    // devuelve false si no ha salido, para que quien llama no pierda los avisos
    async manda(m) {
      if (rol === 'pc' || soloLocal) canal.postMessage({ para: otro, m });
      if (es?.readyState !== 1) return rol === 'pc' || soloLocal;
      if (rol === 'pc') { if (ocupado) return true; ocupado = true; }
      try { return (await fetch('../enlace/' + rol, { method: 'POST', body: JSON.stringify(m) })).ok; } catch { return false; } finally { ocupado = false; }
    },
    libre: () => !ocupado,
  };
}
