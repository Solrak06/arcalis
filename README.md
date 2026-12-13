# Arcalis

Launcher y gestor de biblioteca de juegos para Windows, hecho con Electron. Reúne todos tus juegos en un sitio, les pone portada, logo, tráiler y descripción solo, y los lanza contando el tiempo que juegas.

## Qué hace

- **Biblioteca automática.** Elige la carpeta donde tienes los accesos directos (`.lnk` / `.url`) o las carpetas de tus juegos y Arcalis los reconoce. También importa desde Playnite y Steam.
- **Información descargada sola.** Limpia el nombre de cada juego (quita versiones, builds, etiquetas de repack…), lo busca en la tienda de Steam y descarga portada, fondo, logo, capturas, tráiler, descripción, géneros y reseñas. Si no está en Steam, prueba con Wikipedia. El icono sale del propio ejecutable; si este no trae icono propio, se usa el oficial de Steam.
- **Inicio** con carrusel de destacados, «continúa donde lo dejaste», juego del día, tu semana y tus últimos logros.
- **Cinco vistas de biblioteca**: escaparate, cuadrícula, detalles, cartuchos y lista, con filtros, grupos, colecciones y búsqueda (Ctrl+F, Ctrl+K).
- **Tiempo de juego** registrado automáticamente, con estadísticas, rachas y un resumen al terminar cada sesión (con los logros conseguidos en ella).
- **Logros de cada juego** con la lista oficial de Steam (icono, descripción y % de jugadores). Se detectan solos leyendo los archivos que guardan los emuladores de Steam (Goldberg / GSE, CODEX, RUNE, OnlineFix, EMPRESS) y avisa con una notificación de Windows en cuanto consigues uno. También se pueden marcar a mano.
- **Perfil de jugador** con nivel, experiencia, rangos y logros propios (algunos secretos).
- **Personaje pixel y taquilla.** Tu avatar se compone por piezas y se sombrea solo: cabezas, ojos, bocas, gorros, accesorios, mascotas, trajes completos (plátano, dino, tiburón, astronauta…), fondos, marcos, títulos y efectos para el nombre. Más de 100 coleccionables con rareza, tres conjuntos guardados y un personaje que parpadea y reacciona.
- **Fichas y máquina de cápsulas.** Ganas fichas jugando, subiendo de nivel, con logros, cada día que abres Arcalis y con las **misiones diarias**; las gastas en cápsulas (de una en una o de cinco en cinco) que nunca repiten objeto.
- **Secretos.** Diez easter eggs escondidos por la app, uno de ellos un minijuego, con premios exclusivos. Y adornos de temporada en Halloween y Navidad.
- **Analizador de virus** con Microsoft Defender: analiza un juego, toda la biblioteca o cualquier carpeta. Por defecto hace un análisis semanal en segundo plano, que avanza por partes y se pausa mientras juegas. Solo informa, no borra nada.
- **Música** compuesta en directo con WebAudio (sin archivos): doce canciones (synthwave, lo-fi, chiptune, ambient, jefe final, lluvia synth, house, tienda RPG, caverna, carreras, bossa y terror 8 bits), suena al abrir Arcalis, tiene reproductor en la barra superior y se calla sola mientras juegas.
- **Modo arcade y modo consola** a pantalla completa, manejables con mando.
- **Modo no molestar.** Arcalis a pantalla completa sin escritorio ni barra de tareas: lanzas los juegos desde aquí y al cerrarlos vuelves al launcher, nunca al escritorio. Alt+F4 no la cierra y, si algo la manda al fondo sin un juego abierto, vuelve sola. Se sale con el botón 🌙 o Ctrl+Mayús+Q.
- **Temporizadores.** Cuenta atrás que avisa con una notificación de Windows aunque estés dentro del juego (y 5 minutos antes), temporizador automático al lanzar cada juego y recordatorio de descanso.
- **Diagnóstico de juegos que no arrancan.** Revisa el acceso directo, el ejecutable (cabecera, 32/64 bits), las DLL que importa y faltan (Visual C++, DirectX, PhysX…), el bloqueo de archivos descargados, permisos, espacio en disco y el código de salida, con un botón para arreglar cada cosa.
- **Notas de 0 a 10 y ranking personal** con podio, lista y tier list, orden por nota, año o diferencia con la comunidad, filtro por género y tus gustos (géneros favoritos, juego infravalorado). Se pueden añadir juegos que no están en la biblioteca (otra consola, hace años): se les busca la misma información que a la biblioteca (Steam y, si no está, Wikipedia y Wikidata) y tienen ficha propia. Si después lo instalas, la nota pasa sola a la biblioteca.
- **Bienvenida** con tu nombre y tu personaje animado, tu nivel, racha y fichas.
- **Temas** (neón, Game Boy, ámbar, fósforo verde…), efecto CRT, fuentes pixel y fondos de iconos.
- **Opciones** por secciones (apariencia, pantalla, sonido, jugador, progreso, arcade, inicio, datos, controles) y una **guía** que explica cómo se reconocen los logros, cómo funciona el analizador de virus, la experiencia, las fichas y la privacidad.

## Rendimiento

Pensado para bibliotecas grandes y equipos modestos: rasterizado por GPU, animaciones decorativas que se paran solas con la ventana sin foco o tras un minuto sin tocar nada, un modo «Fluido» que quita lo más caro de pintar, y además lo que queda fuera de pantalla no se maqueta ni se pinta, las portadas se sirven como miniaturas cacheadas en disco y, mientras se descarga información, solo se repinta la tarjeta del juego que cambia. Probado con más de 500 juegos sin bloqueos.

## Requisitos

- Windows 10 u 11.
- [Node.js](https://nodejs.org/) 18 o superior (solo para ejecutarlo desde el código o empaquetarlo).

## Ejecutarlo desde el código

```bash
git clone <url-de-este-repositorio>
cd arcalis
npm install
npm start
```

Al abrirlo por primera vez te pide la carpeta de tus juegos; a partir de ahí todo se rellena solo.

## Crear el ejecutable

```bash
npm run package
```

Genera `dist/Arcalis-win32-x64/Arcalis.exe`. Esa carpeta se puede copiar a cualquier sitio: es la app completa.

## Dónde guarda los datos

Todo lo tuyo (biblioteca, portadas descargadas, tiempos de juego, logros y ajustes) se guarda en `%APPDATA%\Arcalis`, nunca en la carpeta del programa. Desde Ajustes → Datos se puede exportar la biblioteca o abrir esa carpeta.

## Estructura

```
src/
  main.js        proceso principal: biblioteca, lanzamiento y seguimiento, descarga
                 de información de Steam, detector de logros, analizador de virus
  preload.js     puente seguro entre el proceso principal y la interfaz
  renderer/      la interfaz (HTML, CSS y JavaScript sin frameworks)
scripts/
  playnite-export.ps1   exportación de la biblioteca de Playnite
```

## Notas

- La información y las imágenes de los juegos vienen de las API públicas de Steam y de Wikipedia; pertenecen a sus respectivos dueños.
- El analizador de virus usa `MpCmdRun.exe` de Microsoft Defender. Si usas otro antivirus, Defender puede no estar disponible.

## Licencia

[MIT](LICENSE)
