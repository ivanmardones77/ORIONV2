# ORION: Cosmic Saga

Juego HTML único (vuelo arcade, historia, sigilo a pie, mecha horizontal) de Iván Mardones.

- `index.html`: el juego (V2, assets externos).
- `assets/`: arte, sprites, VFX, UI, sonidos y banda sonora (Magnific).

Publicado con GitHub Pages desde la rama `main`.

## DLC Alto Mando (`mando/`)

Dos ejércitos llevados por IA pelean en órbita y en tierra. El jugador es el comandante: desde el móvil manda escuadras, levanta torres y lanza ataques orbitales, y el PC enseña la batalla.

Cada punto sirve para algo: el silo da el misil, los radares dan vista y alcance, el astillero y el taller abaratan, y el reactor acelera la energía. Si el Coro lanza un misil, el móvil enseña «¡Esquivar!». Al caer una nave capital, quien la pierde lanza un último asalto de 75 s contra una base sin escudo; después, la flota rival bombardea la suya. ORION carga a tu orden, el PEM con el misil encima hace combo y dejar el dedo cerca de un enemigo abre una lupa para marcarlo. El Coro usa las mismas armas, siempre con aviso. «Primera batalla» enseña todo esto paso a paso (`mando/guia.js`), y al acabar hay resumen y medalla.

- Jugar: doble clic en `mando/JUGAR.cmd` (o `npm run mando`) y abrir `http://127.0.0.1:8773/mando/`. No necesita instalar nada.
- Móvil: `mando/movil.html` por la misma dirección. El servidor solo escucha en el equipo; al móvil se llega por Tailscale.
- Sin móvil o publicado en la web: la tableta se acopla dentro de la ventana del PC.
- `sim.js` reglas e IA · `pc.js` imagen · `movil.js` tableta · `enlace.js` y `servidor.mjs` conexión.
- Pruebas: `node --test mando/` · equilibrio: `node mando/prueba.mjs`.
