# ORION: Cosmic Saga

Juego HTML único (vuelo arcade, historia, sigilo a pie, mecha horizontal) de Iván Mardones.

- `index.html`: la portada con los tres juegos (ORION 1, Ecos y Alto Mando) y el primero de ellos.
- Ecos vive en el repositorio ORION-ECOS. Desde la portada se abre con `#historia` o `#fase-N`, y sus ajustes se cambian aquí porque comparte dominio.
- `assets/`: arte, sprites, VFX, UI, sonidos y banda sonora (Magnific).

Publicado con GitHub Pages desde la rama `main`.

## DLC Alto Mando (`mando/`)

Dos ejércitos llevados por IA pelean en órbita y en tierra. El jugador es el comandante: desde el móvil manda escuadras, levanta torres y lanza ataques orbitales, y el PC enseña la batalla.

Cada punto sirve para algo: el silo da el misil, los radares dan vista y alcance, el astillero y el taller abaratan, y el reactor acelera la energía. Si el Coro lanza un misil, el móvil enseña «¡Esquivar!». Al caer una nave capital, quien la pierde lanza un último asalto de 75 s contra una base sin escudo; después, la flota rival bombardea la suya. ORION carga a tu orden, el PEM con el misil encima hace combo y dejar el dedo cerca de un enemigo abre una lupa para marcarlo. El Coro usa las mismas armas, siempre con aviso. En Difícil esquiva casi todos los misiles: solo caen de lleno sobre lo que esté apagado con PEM. Cada par de minutos media flota de cada bando llega por salto, con su acorazado (un rayo que cruza el campo y se puede esquivar) o su portanaves (suelta cazas). Las naves capitales caen por partes: generadores, torretas y núcleo. «¡Ofensiva!» lanza las cuatro escuadras a la vez durante 20 s. Cada par de minutos hay algo que disputar (convoy, nave a la deriva o tormenta que apaga los radares), las escuadras ganan galones con los derribos y los pierden si caen, y hay tres mapas al azar. «Primera batalla» enseña lo básico paso a paso (`mando/guia.js`), y al acabar hay resumen y medalla.

- Jugar: doble clic en `mando/JUGAR.cmd` (o `npm run mando`) y abrir `http://127.0.0.1:8773/mando/`. No necesita instalar nada.
- Móvil: `mando/movil.html` por la misma dirección. El servidor solo escucha en el equipo; al móvil se llega por Tailscale.
- Sin móvil se manda directamente sobre la batalla: tocar o arrastrar tus naves, recuadro para elegir varias, y poderes y fábrica debajo. En la web abierta en un móvil, la batalla va arriba y los mandos abajo.
- En la web, «Conectar el móvil» enseña un código QR: el móvil se enlaza directamente con el PC dentro de la misma wifi. El servicio público de PeerJS solo los presenta.
- El Cerco (solo en órbita): dibuja con una escuadra un círculo alrededor de los enemigos, sobre la batalla o en el mapa del móvil. Al cerrarse, revienta lo de dentro y da energía. Una nave grande corta la estela, salvo que esté apagada con el PEM. Con dos dedos, o con un recuadro que coja a Alfa y Bravo, es una pinza y pega el doble.
- Cierre perfecto: toca (o pulsa E) justo cuando se juntan las puntas y el cerco pega más. Un intento por cerco; fallar no quita nada.
- Cadena de cercos: con 3 bajas o más, la estela recarga en 3 segundos y el siguiente cerco vale ×2, luego ×3 y ×4, y acerca la ¡Ofensiva!. Se pierde si pasan 12 segundos sin trazar o si te cortan la estela.
- En Fácil, el Coro aprieta si llevas un rato sin mandar.
- `sim.js` reglas e IA · `pc.js` imagen · `movil.js` mando del móvil · `panel.js` botones comunes · `enlace.js`, `directo.js`, `qr.js` y `servidor.mjs` conexión.
- Pruebas: `node --test mando/` · equilibrio: `node mando/prueba.mjs`.
