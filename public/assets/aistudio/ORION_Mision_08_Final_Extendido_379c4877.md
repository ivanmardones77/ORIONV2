# ORION · Misión 8: «Tres luces»
### Final extendido de la campaña · Guía de integración para Google AI Studio

**Esta guía sustituye el documento anterior.**

**Decisión:** ORION II no entra en ORION como secuela separada, otro menú ni otro juego incrustado. Su batalla orbital es la **misión 8**, con entrada, briefing, checkpoints y cierre propios. Parte del estado narrativo que deja la misión 7, por el flujo de campaña que ya tenga ORION. **06B aporta el motor de vuelo, no la entrada ni la continuidad narrativa.** Pilotamos la Vector con Mara en radio y terminamos con Lince y Bruma volando a nuestro lado.

**La escena que queremos conseguir:** al comenzar la misión 8, Mara confirma el objetivo que quedó abierto al final del capítulo anterior. En el silencio aparecen dos luces amigas. Primero vemos las nodrizas como siluetas; instantes después, una ocupa toda la pantalla y estamos esquivando sus antenas. Al final no celebramos la cifra de enemigos derribados. Mara pide recuento y contestan los tres.

Este documento separa lo que ya funciona en el prototipo de lo que se propone para la campaña. **No se ha modificado ni probado el proyecto activo de Google AI Studio.**

---

## 1. Qué hace hoy ORION II

**Base jugable:** `ORION_II_A_Ras_de_Casco_Ajuste.html`, construida sobre la base técnica de la misión 06B. Esta es la referencia válida para el combate, no las versiones anteriores de hangar y núcleo.

- **Vuelo sobre raíles:** la nave avanza sola. El jugador mueve la Vector en horizontal y vertical, dispara hacia delante, esquiva y usa el pulso. No hay vuelo libre ni cambio de controles al pasar de espacio a cubierta. En el HTML: WASD o flechas, J/Z para disparar, Espacio para esquivar, X para pulso y P para pausa. En ORION deben mandar los controles y ajustes que ya use 06B.
- **Un ciclo por nodriza:** atravesar una oleada de naves Cuña, Tenaza y Ancla, aproximarse, volar a ras de casco, destruir la cuota de torretas evitando estructuras y contrafuego, y salir por proa. El enjambre aparece también durante la pasada. Es una ruta exterior continua; no se entra al hangar ni se frena para disparar a un núcleo.
- **Fallo con salida:** con la cuota cubierta, se abre la salida. Si acaba el primer recorrido con alguna torreta destruida, pero faltan objetivos, aparece un tramo de refuerzo por delante sin teletransporte. Si no se alcanza la cuota al final, se reintenta desde el último punto de control, no desde el briefing ni desde la misión 7.
- **Epílogo:** modo historia con Lince y Bruma dirigidos por IA, órdenes de escuadrón, radio y escenas breves antes de las oleadas y de las pasadas. Las órdenes vigentes duran unos cinco segundos y tienen un enfriamiento compartido de 6,25 s. Los aliados siguen actuando sin órdenes.
- **Arcade / Asalto directo:** Arcade es la variante sin historia. Asalto directo elimina oleadas previas y salta a las cubiertas; tampoco activa historia ni escuadrón. Es útil para probar cámara y colisiones, **no** para validar el final narrativo.
- **Render:** el prototipo usa Three.js con WebGL 2. El acabado Forge incluye AO y bloom en postprocesado; no usa WebGPU ni ray tracing. Esto no obliga a cambiar la versión de Three.js ni el render de la 06B de Google AI Studio.

| Nodriza | Identidad jugable | Cuota | Primera pasada nominal |
| --- | --- | ---: | ---: |
| **Referencia** | Enseña la regla: torretas a proa, primera antena y enjambre que corta la trayectoria. | 4 | 18,4 s |
| **Bastión** | Cubierta industrial: carga y grúas obligan a elegir carril mientras atacan las Tenazas. | 5 | 19,5 s |
| **Aguja** | Más velocidad y menos aire entre obstáculos; la pasada remata el combate, no lo alarga con otra barra de vida. | 6 | 20,0 s |

Los tiempos son de la pasada inicial, sin oleada, refuerzo, escena ni escape. La versión autónoma completó los tres jefes desde Asalto directo en Chromium/WebGL. Eso no certifica el estado de la rama de Google AI Studio ni el rendimiento de Mac, Safari o móvil.

## 2. Cómo engancharlo a la historia de ORION

**Punto de entrada:** registrar la misión 8 en el flujo normal de campaña. Se desbloquea tras la misión 7 según las reglas del juego y arranca desde su propia entrada: si ORION vuelve al puente entre misiones, ofrecer allí «Misión 8»; si la progresión es automática, debe seguir pasando por la entrada de misión 8. No lanzar este contenido desde un evento de 06B ni modificar cómo termina 06B. La misión 7 conserva su desenlace; si hoy dispara créditos de campaña, en el final extendido éstos se disparan al concluir la 8.

**Por qué sucede ahora.** Abrir el briefing con una consecuencia concreta de lo que acaba de ocurrir en la misión 7: qué consiguió el equipo, qué falta asegurar y por qué las tres nodrizas lo impiden. Leer el guion y el resultado real de la 7 antes de fijar esa frase; no dar por hecho que Eclipse siga activo ni que el combate transcurra junto a Vesper. Mara interpreta la situación y marca las ventanas; Iván pilota. La misión 8 amplía el desenlace sin deshacer la victoria anterior. El bloqueo se rompe porque el jugador y el escuadrón lo abren juntos.

**Dirección de tono.** De *Star Wars*, el contraste entre una nave pequeña y la escala de la flota, el montaje entre voces y el silencio antes de entrar al casco. De *Top Gun*, la respiración, los indicativos, las órdenes de una frase y la confianza que se construye cuando alguien confirma «te cubro» y lo demuestra en pantalla. No copiar escenas, frases, música, voces ni iconografía. La identidad es ORION: conserva la Vector perlada con rojo, la flota grafito y las luces diferenciadas del escuadrón.

El arco del piloto cabe en una frase por encuentro: **Referencia: entramos los tres. Bastión: aquí nos necesitamos. Aguja: no sale uno solo.** La última intervención de Mara remata ese arco, no abre otra misión.

## 3. Escaleta de cutscenes y checkpoints

Las claves `wave0`–`boss2` y `ending` existen en el HTML autónomo; la tabla propone cómo dirigirlas e integrarlas. Los tiempos son objetivos de montaje, no tiempos medidos. **Una escena anuncia una decisión; nunca repite lo que ya mostró el HUD.**

| Escena y punto de control | Puesta en escena y radio | Entrega al jugador |
| --- | --- | --- |
| **wave0 · Tres luces**, al entrar en la misión 8 (6–8 s) | Plano lateral corto de la Vector al entrar en el teatro orbital. Entran las luces de Lince y Bruma por los bordes. El horizonte deja ver las tres siluetas. **Mara:** «Vector, tengo la ruta. Tres nodrizas nos cortan el paso». **Lince:** «A tu izquierda». **Bruma:** «Ya era hora». | La cámara vuelve detrás de la Vector antes del primer ataque. Guardar comienzo de oleada; controles y retícula listos. |
| **boss0 · Referencia**, tras romper el cordón (4–6 s) | Abrir de plano general a rasante: las luces de cubierta aceleran bajo las alas. Mostrar una torreta y la antena en el mismo eje que verá el jugador. **Mara:** «Te marco la primera torreta. La antena está en tu carril». **Iván:** «Pegados a mí. Entramos los tres». | Guardar inicio de cubierta. Entregar cámara de vuelo sin salto; señal de torreta desde el primer fotograma jugable. |
| **wave1 · Canal abierto**, al salir de Referencia (3–5 s) | Dejar respirar el escape antes de mostrar la sombra de Bastión cruzando la proa. **Bruma:** «Voy delante». **Lince:** «Deja un hueco. Voy contigo». | Guardar la nueva oleada cuando la formación está lista; sin enemigos disparando durante el corte. |
| **boss1 · Bastión**, tras la oleada (4–6 s) | Distinguir grúas y cargas por silueta. Se ve a Lince desviar una ráfaga antes de que Iván reciba el control. **Lince:** «Te compro unos segundos». **Mara:** «Usad los huecos de la cubierta». | Guardar cubierta. Primer gesto útil del jugador: elegir si pide cobertura o deja que Bruma barra el enjambre. |
| **wave2 · El último hueco**, al salir de Bastión (4–6 s) | Aguja tapa parte del planeta. Bajar música y dejar motor y respiración. **Bruma:** «Yo sola paso». **Iván:** «Entonces aún no es nuestro hueco». | Guardar la última oleada; volver a formación y devolver el mando sin encadenar otra escena. |
| **boss2 · Aguja**, antes del rasante final (3–5 s) | Cámara cerca, casco fuera del encuadre del piloto y vía de salida identificable desde la entrada. **Mara:** «Quiero tres luces al otro lado». **Lince:** «Veo a Vector». **Bruma:** «Y yo te veo a ti». | Guardar cubierta. La mayor intensidad llega **jugando**, no con un plano que roba la esquiva o ejecuta el disparo por ti. |
| **ending · Las tres**, tras salir de Aguja (8–12 s) | Soltar música y efectos un instante. Abrir cámara, ver las tres estelas y dejar el teatro orbital atrás. Adaptación del remate del prototipo: **Mara:** «El corredor está libre. Vector, dame recuento». **Iván:** «Tres luces, Mara. Las tres». **Mara:** «Las veo. Ya podéis respirar». | Mostrar cierre y créditos de ORION una sola vez. Saltar la escena debe producir el mismo resultado. |

**Radio en combate.** Mara tiene prioridad para una alerta útil. Después, confirmaciones de escuadrón y por último conversación de color. Una voz a la vez; las frases informativas caducan si ya pasó el peligro. Evitar repetir diálogos en cada reintento; mantener alertas y subtítulos de control. Las confirmaciones sólo se disparan cuando la acción ocurre:

| Orden del HTML | Acción que tiene que verse | Ejemplo de radio |
| --- | --- | --- |
| **1 · Cubridme** | Cobertura: Lince se acerca y puede interceptar proyectiles reales del juego. | «Cubro tu izquierda». Después de interceptar: «Limpio. Sigue». |
| **2 · Romped filas** | Barrido: Bruma se abre y concentra su acción en el enjambre. La apertura se distingue desde la cámara del jugador. | «Me abro. El enjambre viene conmigo». |
| **3 · Concentrad fuego** | Foco: los aliados atacan el objetivo de cubierta válido junto a Vector, sin sustituir el pase del jugador. | «A tu señal, Vector». Si aún no hay objetivo válido: «Esperando tu marca». |

**QTE:** el prototipo incluye sincronización opcional y modo asistido. Acertar da una breve cobertura extra; fallar no daña ni bloquea. Para el montaje final, usar como máximo uno en la primera coordinación importante y hacerlo fácil de saltar. El clímax de Aguja es una maniobra jugable; no otro QTE. Todas las escenas deben admitir subtítulos, volumen de radio independiente si el mezclador lo permite y una transición sin sacudida con movimiento reducido.

## 4. Integración en Google AI Studio: añadir la misión 8 y reutilizar el motor de 06B

El usuario confirma que ambos parten del mismo motor. **Eso permite reutilizar la base, pero no garantiza que coincidan nombres, estados, módulos o recursos de la rama actual.** El HTML autónomo es una referencia de comportamiento y contenido; no se pega entero en el proyecto activo.

1. **Reconocer la rama real.** Localizar el registro de misiones, el cierre real de la 7, el disparador del final actual y la persistencia. En 06B, localizar el bucle de vuelo, cámara, input, HUD, mezclador, recursos y su liberación. Registrar archivos y símbolos reales antes de editarlos. Confirmar cómo la campaña trata victoria, vuelta al puente, muerte y reintento.
2. **Hacer un enlace reversible.** Un flag de desarrollo habilita la misión 8 y su cierre extendido. La 8 tiene un punto inicial, rumbo, formación y equipamiento definidos por su propio briefing. Hereda dificultad, preferencias y sólo los datos de campaña que el juego ya persista entre misiones; no importa coordenadas, velocidad, casco temporal o carga de 06B. Guardar desbloqueo y progreso con las reglas del juego; con el flag apagado se conserva el final anterior.
3. **Portar contenido, no duplicar infraestructura.** Reutilizar simulación, renderer, cámara base, controles, armas ficticias, HUD, audio y modelos de 06B. Del HTML autónomo localizar `DECKS` / `enterDeck` / `advanceDeck` / `finishDeck` para rutas, torretas, obstáculos, enjambre y refuerzo; `createGame` / `step` / `retry` como referencia de contrato; `orderSquad` y `storyScenes` para escuadrón y escenas. Son **símbolos del prototipo**, no una API que necesariamente exista en AI Studio. No añadir una segunda instancia de Three.js, otro canvas, otro bucle o controles globales duplicados. No recuperar los estados antiguos de hangar/núcleo que aún puedan aparecer en el fichero.
4. **Unificar coordenadas y autoridad.** El prototipo usa +X derecha, +Y arriba y −Z hacia delante; una estructura fija tiene `z = distanciaDePasada − estación`. Adaptar unidades y ejes al 06B actual sin invertir dos veces. Render, marcas, impactos y colisiones deben leer la misma posición y el mismo volumen de simulación. La cámara no decide impactos ni modifica la trayectoria. Cuando un obstáculo se retira, deja de colisionar al mismo tiempo.
5. **Separar guion de progreso.** Regla conceptual: `misión 7 completada → desbloqueo de misión 8 → briefing propio → [oleada → aproximación → cubierta → escape] × 3 → desenlace extendido`. La campaña guarda el comienzo de cada bloque jugable (incluido casco/carga y sector) antes de devolver control. Conservar el estado persistente que el host requiera, no serializar la escena 3D ni cronómetros de una cutscene. Finalizar una escena normalmente o con «Saltar» llama al mismo método una sola vez; devuelve cámara, FOV, HUD, input y mezcla de audio. Un reintento no vuelve a entregar premios ni reproduce escenas ya vistas por obligación. El último escape, no una línea de diálogo, confirma el final de campaña.
6. **Primera integración: desde la entrada de misión 8 hasta la primera salida de Referencia.** Cerrar ese recorrido con cámara, primera torreta, antena, escoltas, skip y reintento. Después añadir Bastión y Aguja por datos y conectar el final. Mantener `Asalto directo` como acceso de QA separado, no como punto de entrada de la historia.

### Puerta de aceptación

- **Continuidad:** comprobar que completar 06B no lanza la 8 ni cambia su propio cierre. Verificar desbloqueo desde la 7, lanzamiento por el flujo normal, reentrada con partida existente y final antiguo con el flag apagado. Daño o carga de otra misión no deben filtrarse por accidente.
- **Se lee y se juega:** que un piloto nuevo detecte y alinee la primera torreta en los primeros cinco segundos, esquive la antena sin mirar al HUD y entienda qué compañero le cubrió. En el HTML actual la primera torreta comparte cian con disparos y luces de cubierta y se ve pequeña al comienzo. Primero probar una silueta y señal de alineación más claras; mantener velocidad y ventana de impacto para saber qué cambió. No usar la posición aparente en pantalla como única pista vertical: la perspectiva puede engañar.
- **No se rompe:** recorrer los extremos de vuelo; ninguna nave propia debe quedar oculta por el casco ni por la cámara. Probar cuota completa, opción de refuerzo, fallo total y reintento. Las torretas, obstáculos y enjambre han de golpear lo que se ve, no volúmenes desfasados.
- **Historia y cierre:** ver y saltar cada corte; pausar y volver; probar QTE acertado, fallado y asistido; usar las tres órdenes en Epílogo. Probar muerte en cada sector, salida al puente y última victoria sin duplicar logros, créditos, audio ni controles. Revisar teclado, mando y táctil si están en 06B; distinguir emulación de pruebas en dispositivos reales.

## 5. Encargo listo para pegar en Google AI Studio

> Integra ORION II «A ras de casco — Ajuste» como **misión 8 de ORION: un final extendido con entrada y briefing propios**. No es continuación de 06B: usa su motor de vuelo, no su transición ni sus estados. Lee esta guía y usa el HTML como referencia, no como iframe ni como segundo juego. Antes de editar, identifica los archivos y símbolos reales de la transición, el bucle, los controles y el guardado. Conserva la versión de Three.js, el renderer, los modelos, los controles y la campaña existentes. Implementa en una rama o copia reversible el desbloqueo desde la misión 7 y, ya desde la entrada de la 8, briefing → formación con Mara, Lince y Bruma → Referencia (oleada, pasada exterior y escape). Valida saltar escena y reintentar. Cuando ese tramo funcione, añade Bastión y Aguja con el mismo sistema, sus radios y cutscenes, y cierra con «Tres luces». No restaures el hangar ni el núcleo, no migres a WebGPU y no inventes eventos de canon ausentes en la campaña; toma el cierre real de la misión 7 como referencia narrativa. El final tiene que sentirse como un escuadrón entrando y saliendo junto: escala de ópera espacial, radio de pilotos y el clímax bajo control del jugador. Entrega archivos modificados, pruebas hechas y pendientes, y forma de volver al final anterior. No publiques.

**Material que se debe compartir con AI Studio:** este Markdown y `ORION_II_A_Ras_de_Casco_Ajuste.html` tal como se entregó, junto a la rama actual de ORION. Si se usa también `ORION_06B_Mision_Completa_Vesper.html` como referencia histórica, la 06B activa es referencia técnica de vuelo; el controlador de campaña manda sobre progresión y persistencia, y el desenlace de la misión 7 manda sobre continuidad narrativa. Conservar el panel de créditos y los avisos de licencia de los assets reutilizados.
