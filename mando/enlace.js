// Une la batalla (pc) con el móvil. Con servidor propio (servidor.mjs), por él; en la web, que es estática, de aparato a aparato con el código del QR (directo.js).
import { anfitrion, invitado, nuevo } from './directo.js';
export function enlace(rol, recibe, red) {
  const codigo = location.hash.slice(1);
  if (rol === 'movil' && /^[0-9a-f]{16}$/.test(codigo)) { const t = invitado(codigo, recibe, si => red({ pc: si })); return { manda: async m => t.manda(m) }; }
  let ocupado = false, propio = { moviles: 0, url: '' }, directos = 0, casa = null, id = '';
  const avisa = () => red({ moviles: propio.moviles + directos, url: propio.url }), es = new EventSource('../enlace/' + rol);
  es.onmessage = e => { const d = JSON.parse(e.data); if (!d.red) return recibe(d); if (d.red.relevo) es.close(); if (rol === 'movil' || d.red.relevo) return red(d.red); propio = d.red; avisa(); };
  es.onerror = () => { if (rol === 'movil') return red({ corte: true }); propio = { ...propio, moviles: 0 }; avisa(); };
  return {
    // devuelve false si no ha salido, para que quien llama no pierda los avisos
    async manda(m) {
      casa?.manda(m); if (es.readyState !== 1) return rol === 'pc';
      if (rol === 'pc') { if (ocupado) return true; ocupado = true; }
      try { return (await fetch('../enlace/' + rol, { method: 'POST', body: JSON.stringify(m) })).ok; } catch { return false; } finally { ocupado = false; }
    },
    libre: () => !ocupado,
    // abre la puerta al móvil y devuelve el código del QR. El mismo en toda la visita, para que recargar la página no deje fuera al móvil
    invita() {
      if (casa) return id; let q; try { q = JSON.parse(sessionStorage.getItem('mando_codigo')); } catch { /* sin almacenamiento, código nuevo */ }
      q ||= [nuevo(), nuevo()]; try { sessionStorage.setItem('mando_codigo', JSON.stringify(q)); } catch { /* lo mismo */ }
      id = q[0]; casa = anfitrion(q[0], q[1], recibe, n => { directos = n; avisa(); }); return id;
    },
    invitado: () => { try { return !!sessionStorage.getItem('mando_codigo'); } catch { return false; } },
  };
}
