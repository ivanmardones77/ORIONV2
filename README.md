# ORION: Cosmic Saga

Juego HTML único (vuelo arcade, historia, sigilo a pie, mecha horizontal) de Iván Mardones.

- `index.html`: la portada con los tres juegos (ORION 1, Ecos y Alto Mando) y el primero de ellos.
- Ecos vive en el repositorio ORION-ECOS. Desde la portada se abre con `#historia` o `#fase-N`, y sus ajustes se cambian aquí porque comparte dominio.
- `assets/`: arte, sprites, VFX, UI, sonidos y banda sonora (Magnific).

Publicado con GitHub Pages desde la rama `main`.

## DLC Alto Mando (`mando/`)

Cinco sectores. En cada uno, un tower defense de tres oleadas y después su nave capital, en la misma pantalla y con el mismo dedo.

- Torres: toca un hueco y elige Ráfaga (rápida), Cañón (rompe blindaje) o Freno (ralentiza). Toca una torre para mejorarla.
- Disparo de mando: mantén pulsada una torre y suelta cuando el anillo se ponga blanco. La Ráfaga alcanza a seis, el Cañón revienta una zona y el Freno congela; lo congelado sufre el doble con el Cañón.
- Cadena de mando: tras un perfecto se enciende otra torre en dorado. Aciértala también y la cadena sube: ×2, ×3 y, a la cuarta, salva total con todas las torres.
- Élite: una por sector (dos en los últimos). Protege a los que lleva alrededor y su escudo solo cae con un disparo perfecto.
- A mano: toca los kamikazes antes de que averíen una torre, y levanta el escudo justo cuando algo llegue a tu línea para devolverlo. Tocar el portal adelanta la oleada y da suministros.
- Nave capital: tus torres se repliegan y pelean contigo. Mantén pulsada una de sus armas y suelta en blanco, dispara al arma que brilla para cortar su ataque, levanta el escudo contra el cañón, vira contra el rayo y toca los misiles. Al final, toda la flota embiste.
- Entre sectores se elige un refuerzo de tres. La campaña se guarda sola. Tras dos derrotas seguidas se puede pedir ayuda.

- Jugar: doble clic en `mando/JUGAR.cmd` (o `npm run mando`) y abrir `http://127.0.0.1:8773/mando/`. No necesita instalar nada.
- Móvil: `mando/movil.html` por la misma dirección. El servidor solo escucha en el equipo; al móvil se llega por Tailscale.
- Sin móvil se juega igual con el ratón (Espacio: escudo · W/S o flechas: virar · P: pausa) o en la web abierta en un móvil.
- En la web, «Conectar el móvil» enseña un código QR: el móvil se enlaza directamente con el PC dentro de la misma wifi. El servicio público de PeerJS solo los presenta.
- `torres.js` reglas de las oleadas · `sim.js` reglas de las naves capitales · `mapa.js` dibujo y gestos comunes · `pc.js` pantalla grande y campaña · `movil.js` móvil · `duelo.js` vídeos · `enlace.js`, `directo.js`, `qr.js` y `servidor.mjs` conexión.
- Pruebas: `node --test mando/` · equilibrio: `node mando/mide.mjs todo`.
