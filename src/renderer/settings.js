// Menú de opciones a pantalla completa, al estilo de los menús de un videojuego:
// categorías a la izquierda y opciones con selectores ◀ ▶, barras y ON/OFF.

const ACCENTS = ['#7c5cff', '#3d8bff', '#00c2a8', '#3ddc97', '#ffb547', '#ff6b4a', '#ff4d8d', '#c86bff', '#fcee0a', '#ffffff'];
const AVATAR_WORDS = ['pixel', 'koopa', 'neon', 'turbo', 'ninja', 'astro', 'bit', 'combo', 'boss', 'joy', 'retro', 'mega'];

// Cada opción: clave de ajustes, tipo y valores posibles.
const OPTION_GROUPS = [
  {
    id: 'theme', icon: '🎨', label: 'APARIENCIA', title: 'Apariencia',
    custom: () => appearancePreview() + themeGrid(),
    options: [
      { key: 'decoPattern', type: 'tiles', label: 'Iconos de fondo', desc: 'Iconos de un color que adornan paneles, tarjetas y logros.',
        values: [['off', 'NO', () => decoPrev({ o: 0 })], ['soft', 'SUTIL', () => decoPrev({ o: 0.12 })], ['strong', 'MARCADO', () => decoPrev({ o: 0.28 })]] },
      { key: 'decoSet', type: 'tiles', label: 'Estilo de los iconos', desc: 'Qué dibujos salen en el patrón.',
        get values() { return Object.keys(decoSets()).map((id) => [id, decoSetLabel(id), () => decoPrev({ set: id, o: 0.45 })]); } },
      { key: 'decoColor', type: 'tiles', label: 'Color de los iconos', desc: 'El acento del tema, el secundario o blanco.',
        values: [['accent', 'ACENTO', () => decoPrev({ c: 'var(--accent)', o: 0.5 })], ['accent2', 'SECUNDARIO', () => decoPrev({ c: 'var(--accent-2)', o: 0.5 })], ['white', 'BLANCO', () => decoPrev({ c: '#fff', o: 0.4 })]] },
      { key: 'decoSize', type: 'tiles', label: 'Tamaño de los iconos', desc: 'Más pequeños = más iconos.',
        values: [['s', 'CHICOS', () => decoPrev({ size: '80px', o: 0.4 })], ['m', 'MEDIANOS', () => decoPrev({ size: '120px', o: 0.4 })], ['l', 'GRANDES', () => decoPrev({ size: '170px', o: 0.4 })]] },
      { key: 'tintImages', type: 'toggle', label: 'Teñir portadas con el tema', desc: 'En Game Boy, ámbar y fósforo verde las imágenes toman la paleta del tema.' },
      { key: 'squareCovers', type: 'toggle', label: 'Portadas con esquinas rectas', desc: 'Más pixel, menos móvil. Afecta a portadas, tarjetas y cartuchos.' },
      { key: 'coverTilt', type: 'toggle', def: true, label: 'Inclinación 3D de las portadas', desc: 'Las portadas se inclinan siguiendo al ratón, con un brillo de holograma.' },
    ],
  },
  {
    id: 'screen', icon: '📺', label: 'PANTALLA', title: 'Pantalla y efectos',
    options: [
      { key: 'font', type: 'tiles', label: 'Tipografía', desc: 'Cómo se escriben títulos y textos.',
        values: [['pixel', 'PIXEL', () => '<b class="op-font pixel">Aa</b>'], ['terminal', 'TERMINAL', () => '<b class="op-font terminal">Aa</b>'], ['modern', 'MODERNA', () => '<b class="op-font modern">Aa</b>']] },
      { key: 'crt', type: 'tiles', label: 'Efecto CRT', desc: 'Líneas de escaneo y viñeta de tele de tubo.',
        values: [['off', 'NO', () => '<i class="op-crt"></i>'], ['soft', 'SUAVE', () => '<i class="op-crt soft"></i>'], ['strong', 'FUERTE', () => '<i class="op-crt strong"></i>']] },
      { key: 'pixelCursor', type: 'toggle', label: 'Cursor pixelado', desc: 'Una flecha de 8 bits en vez del cursor de Windows.' },
      { key: 'stars', type: 'toggle', label: 'Estrellas de fondo', desc: 'Un campo de estrellas pixeladas detrás de todo.' },
      { key: 'ambient', type: 'toggle', label: 'Fondo ambiental', desc: 'La imagen del juego elegido difuminada de fondo.' },
      { key: 'uiScale', type: 'choice', label: 'Tamaño de la interfaz', desc: 'Útil en pantallas grandes o en la tele.', values: [[0.85, '85%'], [0.9, '90%'], [1, '100%'], [1.1, '110%'], [1.25, '125%']] },
      { key: 'showTitles', type: 'toggle', label: 'Títulos bajo las portadas', desc: 'En la cuadrícula y los cartuchos.' },
      { key: 'toastStyle', type: 'choice', label: 'Avisos', desc: 'Cómo aparecen las notificaciones.', values: [['rpg', 'DIÁLOGO RPG'], ['modern', 'MODERNOS']] },
      { key: 'ambientLevel', type: 'choice', label: 'Brillo del fondo ambiental', desc: 'Cuánto se ve la imagen del juego elegido detrás de todo.', values: [['dim', 'TENUE'], ['normal', 'NORMAL'], ['vivid', 'VIVO']] },
      { key: 'clock', type: 'toggle', label: 'Reloj en la barra superior', desc: 'Para saber cuánto llevas jugando… o cuánto deberías dormir.' },
      { key: 'seasonFx', type: 'toggle', def: true, label: 'Adornos de temporada', desc: 'Telarañas y murciélagos en Halloween, nieve en Navidad.' },
      { key: 'perfMode', type: 'choice', label: 'Rendimiento', desc: '«Fluido» quita el efecto CRT, el fondo difuminado, las estrellas y la inclinación 3D: va mucho más suelto en equipos modestos. «Auto» lo elige según tu PC.', values: [['auto', 'AUTO'], ['quality', 'CALIDAD'], ['fast', 'FLUIDO']] },
      { key: 'reduceMotion', type: 'toggle', label: 'Menos animaciones', desc: 'Quita casi todos los movimientos de la interfaz. Útil en equipos lentos o si te marean.' },
    ],
  },
  {
    id: 'sound', icon: '🔊', label: 'SONIDO', title: 'Sonido y música',
    options: [
      { key: 'launcherMusic', type: 'toggle', def: true, label: 'Música al abrir Arcalis', desc: 'Suena en el inicio, la biblioteca y las estadísticas. Se calla sola mientras juegas y vuelve al cerrar el juego.' },
      { key: 'musicTrack', type: 'choice', label: 'Canción del launcher', desc: '«Todas» va cambiando de canción cada pocos minutos.', get values() { return [['auto', 'TODAS'], ...MUSIC_TRACKS.map((t) => [t.id, t.name.toUpperCase()])]; } },
      { key: 'music', type: 'toggle', label: 'Música en la sala arcade', desc: 'Chiptune generado al momento. Tecla M para cortarla.' },
      { key: 'arcadeTrack', type: 'choice', label: 'Canción de la sala arcade', desc: 'La que suena con la máquina recreativa.', get values() { return [['auto', 'TODAS'], ...MUSIC_TRACKS.map((t) => [t.id, t.name.toUpperCase()])]; } },
      { key: 'musicVolume', type: 'slider', label: 'Volumen de la música', min: 0, max: 1, step: 0.1 },
      { key: 'musicToast', type: 'toggle', def: true, label: 'Avisar al cambiar de canción', desc: 'Un aviso pequeño con el nombre de la canción nueva.' },
      { key: 'musicChip', type: 'toggle', def: true, label: 'Reproductor en la barra superior', desc: 'El ecualizador junto a tu perfil: pausa, siguiente y lista de canciones.' },
      { key: 'soundStyle', type: 'choice', label: 'Efectos de sonido', desc: 'Pitidos al moverte por los menús y la sala arcade.', values: [['retro', '8 BITS'], ['soft', 'SUAVES'], ['off', 'SIN SONIDO']] },
      { key: 'sfxVolume', type: 'slider', label: 'Volumen de efectos', min: 0, max: 1, step: 0.1 },
      { key: 'uiSounds', type: 'toggle', label: 'Sonido al pulsar en toda la app', desc: 'Un «blip» en cada botón, portada o filtro.' },
    ],
  },
  {
    id: 'player', icon: '👾', label: 'JUGADOR', title: 'Tu perfil de jugador',
    custom: () => playerEditor(),
    options: [
      { key: 'avatarAnim', type: 'toggle', def: true, label: 'Personaje animado en la taquilla', desc: 'Respira y bota sobre su foco. Pulsa encima para darle un toque.' },
      { key: 'npcWalks', type: 'toggle', def: true, label: 'Visitantes por el launcher', desc: 'De vez en cuando un personaje cualquiera cruza por abajo diciendo alguna tontería. Haz clic para molestarlo.' },
      { key: 'petWalks', type: 'toggle', def: true, label: 'Tu mascota se pasea', desc: 'De vez en cuando la mascota que llevas cruza por abajo. Acaríciala con un clic.' },
      { key: 'unlockAll', type: 'toggle', label: 'Desbloquear todos los coleccionables', desc: 'Modo revisión: puedes ponerte cualquier traje, mascota, gorro o título aunque no lo tengas. Al apagarlo vuelves a tu colección de verdad (lo que no tengas se quita al cambiarte).' },
      { key: 'showCoins', type: 'toggle', def: true, label: 'Fichas en la barra superior', desc: 'El contador 🪙 junto a tu nivel.' },
    ],
  },
  {
    id: 'progress', icon: '🏆', label: 'PROGRESO', title: 'Logros, experiencia y recompensas',
    info: '🏆 Subes de nivel con la experiencia (XP): jugando, estrenando juegos, puntuándolos, pasándotelos y desbloqueando logros. Además ganas 🪙 fichas para las tragaperras de la taquilla. En «Guía» tienes todos los números.',
    custom: () => progressPanel(),
    options: [
      { key: 'achSound', type: 'toggle', def: true, label: 'Fanfarria al desbloquear un logro', desc: 'La musiquilla de 8 bits que suena con cada medalla.' },
      { key: 'coinFloatOn', type: 'toggle', def: true, label: 'Animación al ganar fichas', desc: 'Un «+N 🪙» que sale del contador de la barra.' },
      { key: 'dailyQuests', type: 'toggle', def: true, label: 'Misiones diarias en el inicio', desc: 'Tres retos al día que dan fichas. Si lo apagas, la tarjeta desaparece del inicio.' },
      { key: 'gachaAnim', type: 'toggle', def: true, label: 'Animación de las tragaperras', desc: 'Los rodillos girando un buen rato. Apágalo para ver el resultado casi al momento.' },
      { key: 'secretHints', type: 'toggle', def: true, label: 'Pistas de los secretos en la guía', desc: 'Para los que prefieren encontrarlos sin ayuda.' },
      { key: 'rewardToasts', type: 'toggle', def: true, label: 'Avisos de objetos nuevos', desc: 'Cuando una recompensa o un regalo de temporada llega a tu taquilla.' },
    ],
  },
  {
    id: 'arcade', icon: '🕹️', label: 'ARCADE', title: 'Sala arcade y pantalla grande',
    options: [
      { key: 'bigScreen', type: 'choice', label: 'Pantalla grande', desc: 'Lo que se abre con F11, el botón Start o «Modo arcade».', values: [['arcade', 'SALA ARCADE'], ['ps5', 'CONSOLA MODERNA']] },
      { key: 'cabinetStyle', type: 'choice', label: 'Neón de la máquina', desc: 'Del color de cada juego o siempre el mismo.', values: [['dynamic', 'COLOR DEL JUEGO'], ['classic', 'MAGENTA CLÁSICO']] },
      { key: 'attractDelay', type: 'choice', label: 'Modo attract', desc: 'Tras cuánto tiempo sin tocar nada la ruleta gira sola.', values: [[45, '45 S'], [90, '90 S'], [180, '3 MIN'], [0, 'NUNCA']] },
      { key: 'trailers', type: 'toggle', label: 'Tráileres de fondo', desc: 'En la sala, el escaparate, la ficha y al pasar el ratón.' },
    ],
  },
  {
    id: 'start', icon: '🚀', label: 'INICIO', title: 'Arranque y comportamiento',
    options: [
      { key: 'greeting', type: 'toggle', def: true, label: 'Bienvenida con tu personaje', desc: 'Al abrir Arcalis tu personaje cae al escenario, te saluda por tu nombre y te enseña tu nivel, racha y fichas.' },
      { key: 'homeTips', type: 'toggle', def: true, label: 'Consejos en el inicio', desc: 'Una frase con un truco de Arcalis bajo tu nombre. Cambia cada día.' },
      { key: 'startPage', type: 'choice', label: 'Al abrir Arcalis', desc: 'La primera pantalla que ves.', values: [['home', 'INICIO'], ['library', 'BIBLIOTECA'], ['bigscreen', 'PANTALLA GRANDE']] },
      { key: 'fullscreen', type: 'toggle', label: 'Pantalla completa', desc: 'Arcalis ocupa toda la pantalla siempre. Desactívalo para usar ventana.' },
      { key: 'bootIntro', type: 'toggle', label: 'Intro de arranque', desc: 'La pantalla retro con el logo al abrir.' },
      { key: 'achNotify', type: 'toggle', label: 'Avisos de logros mientras juegas', desc: 'Detecta los logros que consigues y te avisa con una notificación de Windows.' },
      { key: 'sessionSummary', type: 'toggle', label: 'Resumen al terminar de jugar', desc: 'Tiempo, experiencia y botones para puntuar el juego.' },
      { key: 'minimizeOnLaunch', type: 'toggle', label: 'Minimizar al jugar', desc: 'Arcalis vuelve cuando cierras el juego.' },
      { key: 'autoMetadata', type: 'toggle', label: 'Descargar información sola', desc: 'Portadas, logos, capturas y tráileres de los juegos nuevos.' },
      { key: 'showHidden', type: 'toggle', label: 'Mostrar juegos ocultos', desc: 'Inclúyelos en todas las secciones.' },
    ],
  },
  {
    id: 'timer', icon: '⏰', label: 'TEMPORIZADOR', title: 'Temporizadores',
    info: '⏰ Pon una cuenta atrás y Arcalis te avisa al acabar con una notificación de Windows, aunque estés dentro del juego. 5 minutos antes te avisa para que busques dónde guardar.',
    custom: () => gameTimer.panel(),
    options: [
      { key: 'autoTimer', type: 'choice', label: 'Temporizador automático al jugar', desc: 'Cada vez que abres un juego empieza una cuenta atrás (si no hay otra en marcha). Se cancela sola al cerrar el juego.', values: [[0, 'NO'], [30, '30 MIN'], [45, '45 MIN'], [60, '1 HORA'], [90, '1 H 30'], [120, '2 HORAS'], [180, '3 HORAS']] },
      { key: 'timerAction', type: 'choice', label: 'Al terminar', desc: '«Traer Arcalis» pone el launcher delante del juego para que no se te pase (en el modo no molestar lo hace siempre).', values: [['notify', 'SOLO AVISAR'], ['front', 'TRAER ARCALIS']] },
      { key: 'timerWarn', type: 'toggle', def: true, label: 'Aviso antes de acabar', desc: '5 minutos antes (1 si el temporizador es corto).' },
      { key: 'breakEvery', type: 'choice', label: 'Recordatorio de descanso', desc: 'Una notificación cada cierto tiempo seguido jugando para estirar y descansar la vista.', values: [[0, 'NO'], [30, 'CADA 30 MIN'], [45, 'CADA 45 MIN'], [60, 'CADA HORA'], [90, 'CADA 1 H 30'], [120, 'CADA 2 H']] },
    ],
  },
  {
    id: 'focus', icon: '🌙', label: 'NO MOLESTAR', title: 'Modo no molestar',
    custom: () => focusMode.panel(),
    options: [
      { key: 'startPage', type: 'choice', label: 'Al abrir Arcalis', desc: 'Con el modo no molestar queda muy bien empezar en la pantalla grande.', values: [['home', 'INICIO'], ['library', 'BIBLIOTECA'], ['bigscreen', 'PANTALLA GRANDE']] },
      { key: 'autoTimer', type: 'choice', label: 'Temporizador automático al jugar', desc: 'Para no pasarte de la hora sin salir de los juegos.', values: [[0, 'NO'], [30, '30 MIN'], [45, '45 MIN'], [60, '1 HORA'], [90, '1 H 30'], [120, '2 HORAS'], [180, '3 HORAS']] },
    ],
  },
  {
    id: 'data', icon: '💾', label: 'DATOS', title: 'Biblioteca y datos',
    info: '💾 Todo se guarda solo en tu PC (%APPDATA%\\Arcalis). Cada vez que guardas se hace una copia de seguridad automática de la biblioteca.',
    custom: () => dataPanel(),
    options: [
      { key: 'autoScan', type: 'toggle', label: 'Análisis de virus semanal', desc: 'Una vez por semana, Microsoft Defender revisa las carpetas de tus juegos en segundo plano. Se pausa mientras juegas.' },
    ],
  },
  {
    id: 'keys', icon: '⌨️', label: 'CONTROLES', title: 'Atajos y mando',
    custom: () => keysPanel(),
    options: [],
  },
  {
    id: 'guide', icon: '📖', label: 'GUIA', title: 'Cómo funciona Arcalis',
    custom: () => guidePanel(),
    options: [],
  },
];

function themeGrid() {
  const s = state.settings;
  const cur = s.theme || 'neon';
  return `<div class="op-themes">${THEMES.filter((t) => !t.secret || s.konami || t.id === cur)
    .map((t) => {
      const v = { ...THEME.neon.vars, ...t.vars };
      const bg = v['--bg'] || '#0b0c12';
      const tx = v['--text'] || '#eef0f8';
      return `<button class="op-theme ${t.id === cur ? 'on' : ''} t-${t.id}" data-theme="${t.id}" style="--tb:${bg};--tt:${tx};--ta:${t.accent}">
        <div class="op-theme-prev"><i></i><i></i><i></i><b>Aa</b></div>
        <span>${esc(t.name)}${t.secret ? ' ★' : ''}</span><small>${esc(t.desc)}</small></button>`;
    })
    .join('')}</div>
    <div class="op-row"><div class="op-lbl"><b>Color de acento</b><small>Sobrescribe el del tema. «Auto» usa el del tema.</small></div>
      <div class="op-accents"><button class="op-sw auto ${!s.accent ? 'on' : ''}" data-accent="">AUTO</button>${ACCENTS.map((c) => `<button class="op-sw ${s.accent === c ? 'on' : ''}" data-accent="${c}" style="background:${c}"></button>`).join('')}
      <label class="op-sw custom" title="Color personalizado"><input type="color" id="op-accent" value="${s.accent || THEME[cur]?.accent || '#7c5cff'}"></label></div></div>`;
}

// Mini ventana de Arcalis que refleja tema, acento, fuente e iconos al momento.
function appearancePreview() {
  const p = playerProfile();
  return `<div class="op-preview">
    <div class="opp-side"><b>A</b><i></i><i class="on"></i><i></i><i></i></div>
    <div class="opp-main">
      <div class="opp-hero deco"><div><small>DESTACADO</small><b>ARCALIS</b><span class="opp-btn">▶ JUGAR</span></div></div>
      <div class="opp-row">
        <div class="opp-cards"><i></i><i class="on"></i><i></i><i></i></div>
        <div class="opp-box deco"><img src="${avatarUrl()}" alt=""><div><b>${esc(playerName())}</b><small>NV ${p.level} · ${esc(p.rank)}</small><i><em style="width:${p.pct}%"></em></i></div></div>
      </div>
    </div>
    <span class="opp-tag">VISTA PREVIA</span>
  </div>`;
}

// Muestra del patrón con otros valores (conjunto, opacidad, color, tamaño).
function decoPrev({ set, o = 0.3, c, size = '130px' } = {}) {
  size = `${(parseInt(size, 10) * decoGrid(set || state.settings.decoSet || 'all')) / 4}px`;
  const st = [set ? `--deco-mask:${decoMask(set)}` : '', `--deco-o:${o}`, c ? `--deco-c:${c}` : '', `--deco-size:${size}`].filter(Boolean).join(';');
  return `<i class="op-deco deco" style='${st}'></i>`;
}

// Fila de piezas: cada opción se ve como un personaje en miniatura.
function avPartRow(label, part, opts) {
  const cfg = avConfig(state.settings.avatar);
  return `<div class="op-row col av-row"><div class="op-lbl"><b>${label}</b></div><div class="av-opts">${Object.entries(opts)
    .map(([id, o]) => {
      const name = o.label || o;
      return `<button class="av-opt ${String(cfg[part]) === id ? 'on' : ''}" data-av-part="${part}" data-av-val="${id}"><img src="${heroAvatarUrl({ ...cfg, [part]: id, frame: part === 'frame' ? id : 'none' }, 4)}" alt=""><small>${esc(name)}</small></button>`;
    })
    .join('')}</div></div>`;
}

function avColorRow(label, part, colors) {
  const cfg = avConfig(state.settings.avatar);
  return `<div class="op-row av-row"><div class="op-lbl"><b>${label}</b></div><div class="av-colors">${colors
    .map((c, i) => {
      const val = part === 'bg' ? c : i;
      const bg = c === 'accent' ? 'var(--accent)' : c;
      return `<button class="op-sw ${String(cfg[part]) === String(val) ? 'on' : ''}" data-av-part="${part}" data-av-val="${val}" style="background:${bg}">${c === 'accent' ? '<span>AUTO</span>' : ''}</button>`;
    })
    .join('')}</div></div>`;
}

function playerEditor() {
  const p = playerProfile();
  const hero = (state.settings.avatarMode || 'hero') === 'hero';
  return `<div class="op-player">
    <div class="op-card deco">
      <img class="op-avatar" src="${avatarUrl()}" alt="">
      <div><small>JUGADOR</small><b class="op-pname">${esc(playerName())}</b><span>NV ${p.level} · ${esc(p.rank)} · 🏆 ${p.unlocked}</span></div>
    </div>
    <div class="op-row"><div class="op-lbl"><b>Nombre</b><small>Sale en la sala arcade, el inicio y la barra superior.</small></div>
      <input class="op-input" id="op-name" maxlength="14" value="${esc(s_(state.settings.playerName) || 'PLAYER 1')}" spellcheck="false"></div>
    <div class="op-row"><div class="op-lbl"><b>Tipo de avatar</b><small>Un personaje hecho a tu gusto o un invasor generado al azar.</small></div>
      <div class="op-seg"><button class="${hero ? 'on' : ''}" data-avmode="hero">PERSONAJE</button><button class="${hero ? '' : 'on'}" data-avmode="invader">INVASOR</button></div></div>
    ${hero ? `
    <button class="op-locker deco" data-op-locker>
      <span class="op-locker-ic">🧥</span>
      <div><b>ABRIR LA TAQUILLA</b><small>Trajes, peinados, gorros, ropa, mascotas, títulos y las tragaperras. Tienes ${collectionCount().owned} de ${collectionCount().total} coleccionables y 🪙 ${fmtCoins(coinBalance())} fichas.</small></div>
      <span class="op-locker-go">▶</span>
    </button>
    <div class="op-btns"><button class="op-btn" data-av-random>🎲 PERSONAJE AL AZAR</button><button class="op-btn" data-av-reset>↺ POR DEFECTO</button></div>` : `
    <div class="op-row"><div class="op-lbl"><b>Invasor pixelado</b><small>Generado al azar. Pulsa hasta que te guste.</small></div>
      <div class="op-avatars">${[0, 1, 2, 3, 4, 5].map((i) => {
        const seed = i === 0 ? state.settings.avatarSeed || 'arcadia' : `${AVATAR_WORDS[Math.floor(Math.random() * AVATAR_WORDS.length)]}-${Math.random().toString(36).slice(2, 7)}`;
        return `<button class="op-av ${i === 0 ? 'on' : ''}" data-avatar="${esc(seed)}"><img src="${avatarUrl(seed, 6)}" alt=""></button>`;
      }).join('')}<button class="op-btn" data-reroll>🎲 OTROS</button></div></div>`}
  </div>`;
}

function s_(v) {
  return v == null ? '' : String(v);
}

function dataPanel() {
  const folders = state.settings.libraryFolders || [];
  return `<div class="op-row col"><div class="op-lbl"><b>Carpetas vigiladas</b><small>Si añades un acceso directo nuevo, el juego aparece solo.</small></div>
      <div class="op-folders">${folders.map((f) => `<div class="op-folder">📁 <span title="${esc(f)}">${esc(f)}</span><button class="op-btn sm" data-rmfolder="${esc(f)}">QUITAR</button></div>`).join('') || '<p class="op-muted">Aún no hay carpetas.</p>'}</div></div>
    <div class="op-btns">
      <button class="op-btn" data-op="addfolder">＋ NUEVA CARPETA</button>
      <button class="op-btn" data-op="rescan">🔍 BUSCAR JUEGOS NUEVOS</button>
      <button class="op-btn" data-op="import">📥 IMPORTAR (PLAYNITE, STEAM…)</button>
      <button class="op-btn" data-op="meta">☁️ COMPLETAR PORTADAS</button>
      <button class="op-btn" data-op="export">💾 EXPORTAR BIBLIOTECA</button>
      <button class="op-btn" data-op="dir">📂 ABRIR CARPETA DE DATOS</button>
      <button class="op-btn" data-op="scan">🛡️ ANALIZAR VIRUS</button>
      <button class="op-btn" data-op="achsync">🏆 DETECTAR LOGROS</button>
    </div>
    <p class="op-muted">🛡️ ${esc(autoScanText())}</p>
    <p class="op-muted">Tus datos se guardan en %APPDATA%\\Arcalis. Biblioteca: ${state.games.length} juegos · ${state.sessions.length} sesiones registradas.</p>`;
}

// Resumen de progreso dentro de las opciones: nivel, fichas, colección y secretos.
function progressPanel() {
  const p = playerProfile();
  const { owned, total } = collectionCount();
  const found = Object.keys(state.settings.secrets || {}).length;
  const box = (ic, big, small, pct) => `<div class="op-stat"><span>${ic}</span><b>${big}</b><small>${small}</small>${pct != null ? `<i><em style="width:${pct}%"></em></i>` : ''}</div>`;
  return `<div class="op-stats">
    ${box('⭐', `NV ${p.level}`, `${esc(p.rank)} · faltan ${(p.next - p.xp).toLocaleString('es-ES')} XP`, p.pct)}
    ${box('🏆', `${p.unlocked}/${p.total}`, 'logros de jugador', (p.unlocked / p.total) * 100)}
    ${box('🪙', fmtCoins(coinBalance()), `fichas · ${state.settings.gachaPulls || 0} tiradas`)}
    ${box('🧥', `${owned}/${total}`, 'coleccionables', (owned / total) * 100)}
    ${box('🔥', state.settings.visitStreak || 0, `días seguidos (récord ${state.settings.visitBest || 0})`)}
    ${box('🤫', `${found}/${Object.keys(SECRETS).length}`, 'secretos encontrados', (found / Object.keys(SECRETS).length) * 100)}
  </div>
  <div class="op-btns"><button class="op-btn" data-op-locker>🧥 ABRIR LA TAQUILLA</button><button class="op-btn" data-op="stats">📊 VER ESTADISTICAS</button></div>`;
}

// Guía: cuadros que explican cómo funciona cada cosa por dentro.
const GUIDE = [
  {
    icon: '🏆', title: 'Logros de tus juegos', tag: 'COMO SE RECONOCEN',
    body: [
      'Arcalis descarga de Steam la <b>lista oficial de logros</b> de cada juego que tiene ficha en Steam: nombre, descripción, icono y el % de jugadores que lo tiene (de ahí sale la rareza: común, poco común, raro y ultra raro).',
      '<b>Detección automática:</b> algunos juegos guardan en tu PC un archivo con los logros que consigues (carpetas de GSE/Goldberg, CODEX, RUNE, OnlineFix o EMPRESS). Arcalis lee esos archivos al abrirse, los vigila mientras juegas y te avisa con una notificación de Windows en cuanto desbloqueas uno.',
      '<b>A mano:</b> si un juego no deja ese archivo (por ejemplo, los de Steam normales), pulsa un logro en la pestaña «Logros» de su ficha para marcarlo. Al 100 % hay confeti.',
      'La lista se guarda una semana y funciona sin conexión. Desde Datos → «Detectar logros» lo puedes forzar.',
    ],
  },
  {
    icon: '🛡️', title: 'Analizador de virus', tag: 'MICROSOFT DEFENDER',
    body: [
      'Arcalis no trae antivirus propio: usa el <b>Microsoft Defender</b> que ya tiene Windows (MpCmdRun.exe) para analizar la carpeta de cada juego.',
      '<b>Solo informa.</b> No borra ni mueve nada a cuarentena por su cuenta: si encuentra algo te lo enseña y decides tú.',
      '<b>Análisis semanal:</b> una vez por semana revisa tus juegos en segundo plano, poco a poco. Si abres un juego, se pausa y sigue en otro rato libre. Lo que ya se analizó esa semana no se repite.',
      'Si usas otro antivirus, Defender puede estar desactivado y el análisis no estará disponible.',
    ],
  },
  {
    icon: '⭐', title: 'Experiencia, nivel y rango', tag: 'XP',
    body: [
      'Ganas XP con: <b>1 por minuto jugado</b>, 25 por cada juego que estrenas, 15 por puntuar uno, 120 por pasártelo, 200 por completarlo al 100 %, 10 por cada logro de un juego y 50 por cada logro de jugador.',
      'Cada nivel pide algo más que el anterior. Los rangos van de NOVATO a DIOS ARCADE (nivel 30).',
      'Los logros de jugador tienen rango: bronce, plata, oro y platino. Hay algunos secretos que no se ven hasta que los consigues.',
    ],
  },
  {
    icon: '🪙', title: 'Fichas y tragaperras', tag: 'TAQUILLA',
    body: [
      'Las fichas salen de lo que haces: <b>1 cada 5 minutos jugados</b>, 2 por partida, 5 por estrenar un juego, 30 por pasarlo, 60 por completarlo, 2 por logro de un juego, 20 por logro de jugador y 25 por cada nivel que subes.',
      '<b>Visita diaria:</b> 20 fichas cada día que abres Arcalis, hasta 50 si llevas una racha de días seguidos. Cada secreto encontrado da 50 más.',
      '<b>Tirada del día:</b> gratis una vez al día. Premios básicos: fichas o algún objeto común o raro. Un 35 % de las veces no toca nada.',
      '<b>La Gorda:</b> 100 fichas la tirada. Puede no dar nada (44 %), devolverte fichas o darte un objeto que <b>todavía no tienes</b>: común, raro, épico o legendario. Con tres caras tuyas te llevas el <b>bote</b>, que crece 25 fichas con cada tirada, y además un legendario.',
      'Hay objetos que no salen de las tragaperras: recompensas por nivel o logros, regalos de temporada (Halloween, Navidad) y secretos.',
    ],
  },
  {
    icon: '🌙', title: 'Modo no molestar', tag: 'SOLO JUEGOS',
    body: [
      'Arcalis se pone a <b>pantalla completa sin barra de tareas</b> y deja de minimizarse al jugar: el juego se abre encima y, al cerrarlo, vuelves directamente al launcher. Nunca ves el escritorio.',
      'Alt+F4 no cierra Arcalis y, si algo la manda al fondo sin un juego abierto, vuelve delante sola. Si abres una web o una carpeta a propósito, espera a que vuelvas tú.',
      'Para salir: el botón 🌙 de la barra superior, Opciones → No molestar o <b>Ctrl + Mayús + Q</b>. Se queda activado aunque cierres Arcalis.',
    ],
  },
  {
    icon: '⏰', title: 'Temporizadores', tag: 'CUENTA ATRÁS',
    body: [
      'Desde Opciones → Temporizador eliges cuánto vas a jugar. La cuenta atrás va en la barra superior y sigue aunque estés dentro del juego: al acabar llega una <b>notificación de Windows</b> y, al volver, una alarma con tu personaje.',
      '<b>Automático:</b> puede empezar solo cada vez que lanzas un juego, y se cancela al cerrarlo.',
      '<b>Descansos:</b> un recordatorio cada cierto tiempo seguido jugando.',
      'Ojo: algunos juegos a pantalla completa exclusiva tapan las notificaciones. Con «Traer Arcalis» el launcher se pone delante del juego para que no se te pase.',
    ],
  },
  {
    icon: '🩺', title: 'Diagnóstico de juegos', tag: 'NO ARRANCA',
    body: [
      'Si un juego no abre o se cierra al momento, Arcalis lo revisa solo: el acceso directo, que el .exe exista y no esté dañado, si es de 32 o 64 bits, <b>las DLL que necesita</b> (Visual C++, DirectX, PhysX…), si Windows lo bloquea por venir de internet, permisos, espacio en disco y el código de error con el que se cerró.',
      'Cada problema trae su botón: descargar lo que falta, desbloquear los archivos, abrirlo como administrador, usar la ruta nueva si lo has movido…',
      'También lo puedes lanzar a mano: clic derecho en el juego → «Diagnosticar: no arranca».',
    ],
  },
  {
    icon: '🏆', title: 'Notas y ranking', tag: 'DE 0 A 10',
    body: [
      'Pon nota de <b>0 a 10</b> a cada juego desde su ficha, desde el resumen al terminar de jugar o en la pestaña <b>Ranking</b>. Las notas antiguas de estrellas se han convertido solas.',
      'El ranking ordena tus notas con podio, lista y tier list (S, A, B, C, D y F). Puedes <b>añadir juegos que no tienes</b> en la biblioteca (de otra consola, de hace años…) solo para puntuarlos: se buscan en Steam para ponerles portada.',
    ],
  },
  {
    icon: '⏱️', title: 'Tiempo jugado', tag: 'SESIONES',
    body: [
      'Al pulsar Jugar, Arcalis vigila el proceso del juego cada pocos segundos (también si se ejecuta como administrador). Cuando se cierra, guarda la sesión.',
      'Las partidas de menos de 5 segundos no cuentan. Si juegas más de un minuto, al volver ves un resumen con el tiempo, la experiencia y los logros de esa sesión.',
      'Mientras juegas, Arcalis se queda quieta (sin animaciones ni música) para no quitarle rendimiento al juego.',
    ],
  },
  {
    icon: '☁️', title: 'Portadas e información', tag: 'METADATOS',
    body: [
      'Portadas, logos, fondos, capturas, tráileres, géneros y notas se buscan en la tienda de Steam por el nombre del juego (o su número de Steam si lo tiene).',
      'Todo se guarda en tu PC: una vez descargado, se ve sin conexión. Si algo sale mal, edita el juego (F2) y cambia la imagen.',
    ],
  },
  {
    icon: '🎵', title: 'Música', tag: 'SIN ARCHIVOS',
    body: [
      'La música no son canciones grabadas: se <b>compone en directo</b> con osciladores, así que nunca suena exactamente igual. Hay doce canciones: synthwave, lo-fi, chiptune, ambient, jefe final, lluvia synth, fiesta house, tienda RPG, caverna, carreras, bossa de playa y una de terror que solo entra en la rotación por Halloween.',
      'El ecualizador de la barra superior abre el reproductor. En la sala arcade, la tecla M la corta.',
    ],
  },
  {
    icon: '🔒', title: 'Privacidad', tag: 'TUS DATOS',
    body: [
      'Tu biblioteca, sesiones, ajustes y personaje se guardan solo en tu PC, en %APPDATA%\\Arcalis. No hay cuentas ni nada se sube a internet.',
      'Lo único que sale de tu equipo son las consultas a Steam para descargar portadas y listas de logros.',
    ],
  },
];

function guidePanel() {
  const found = state.settings.secrets || {};
  const left = Object.keys(SECRETS).filter((k) => !found[k]);
  const hints = { logo: 'El logo de arriba a la izquierda no aguanta tantos clics.', poke: 'Al personaje de la taquilla no le gusta que le den toques.', idle: 'Si te quedas muy quieto, alguien se esconde.', night: 'Hay cosas que solo pasan de madrugada.', dj: 'Un buen DJ se sabe todas las canciones.', roll: 'Pídele al buscador una maniobra de piloto.', credits: 'Todo juego que se precie tiene créditos. ¿Dónde pone la versión?', coin: 'Escribe lo que dicen todas las recreativas.', konami: 'Arriba, arriba, abajo, abajo…', snake: 'Las recreativas esconden un minijuego. Pista: se arrastra.' };
  return `<div class="op-guide">${GUIDE.map((g, i) => `<details class="og-card deco" ${i < 2 ? 'open' : ''}><summary><span class="og-ic">${g.icon}</span><div><small>${g.tag}</small><b>${g.title}</b></div><i class="og-chev">▼</i></summary>${g.body.map((p) => `<p>${p}</p>`).join('')}</details>`).join('')}
    <details class="og-card deco secret"><summary><span class="og-ic">🤫</span><div><small>${Object.keys(found).length} DE ${Object.keys(SECRETS).length} ENCONTRADOS</small><b>Secretos</b></div><i class="og-chev">▼</i></summary>
      <p>Arcalis tiene secretos escondidos. Cada uno da 50 fichas y algún objeto exclusivo para la taquilla.</p>
      ${!left.length ? '<p><b>¡Los has encontrado todos!</b> Eres un auténtico detective.</p>' : state.settings.secretHints === false ? `<p>Te quedan ${left.length}. Las pistas están apagadas en Progreso.</p>` : `<ul>${left.map((k) => `<li>❓ ${esc(hints[k] || '???')}</li>`).join('')}</ul>`}
    </details>
  </div>`;
}

function keysPanel() {
  const rows = [
    ['Ctrl + K', 'Lanzador rápido'], ['Ctrl + F', 'Buscar'], ['Ctrl + R', 'Juego aleatorio'], ['F11', 'Pantalla grande'],
    ['Enter', 'Jugar al seleccionado'], ['F2', 'Editar juego'], ['Supr', 'Quitar de la biblioteca'], ['1 – 5', 'Cambiar de vista'],
    ['M', 'Música en la sala arcade'], ['R', 'Ruleta al azar (arcade)'], ['Q / E', 'Saltar de letra (arcade)'], ['↑↑↓↓←→←→ B A', '???'],
  ];
  const pad = [['A', 'Jugar / aceptar'], ['B', 'Volver'], ['X', 'Ficha'], ['Y', 'Favorito'], ['LB / RB', 'Letra o sección'], ['LT / RT', 'Al azar'], ['START', 'Pantalla grande']];
  return `<div class="op-keys"><div><h4>TECLADO</h4>${rows.map(([k, v]) => `<div class="op-key"><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div>
    <div><h4>MANDO</h4>${pad.map(([k, v]) => `<div class="op-key"><kbd class="pad">${k}</kbd><span>${v}</span></div>`).join('')}</div></div>`;
}

function optionRowHtml(o, i) {
  const v = state.settings[o.key];
  let ctl = '';
  if (o.type === 'toggle') {
    const on = o.def || o.key === 'music' ? v !== false : !!v;
    ctl = `<button class="op-toggle ${on ? 'on' : ''}" data-act="toggle"><span>ON</span><span>OFF</span></button>`;
  } else if (o.type === 'choice') {
    const idx = Math.max(0, o.values.findIndex(([val]) => String(val) === String(v ?? o.values[0][0])));
    ctl = `<div class="op-choice"><button data-act="prev">◀</button><b>${o.values[idx][1]}</b><button data-act="next">▶</button></div>`;
  } else if (o.type === 'tiles') {
    const idx = Math.max(0, o.values.findIndex(([val]) => String(val) === String(v ?? o.values[0][0])));
    ctl = `<div class="op-tiles">${o.values.map(([, label, prev], k) => `<button class="op-tile ${k === idx ? 'on' : ''}" data-tile="${k}"><span class="op-tile-prev">${prev ? prev() : ''}</span><small>${label}</small></button>`).join('')}</div>`;
  } else if (o.type === 'slider') {
    const val = v ?? 0.7;
    const n = Math.round((val - o.min) / o.step);
    const total = Math.round((o.max - o.min) / o.step);
    ctl = `<div class="op-slider">${Array.from({ length: total }, (_, k) => `<i class="${k < n ? 'on' : ''}" data-seg="${k + 1}"></i>`).join('')}<b>${Math.round(val * 100)}%</b></div>`;
  }
  return `<div class="op-row opt ${o.type === 'tiles' ? 'tiles' : ''}" data-opt="${i}" tabindex="-1"><div class="op-lbl"><b>${o.label}</b>${o.desc ? `<small>${o.desc}</small>` : ''}</div>${ctl}</div>`;
}

const optionsMenu = {
  el: null,
  group: 0,
  row: -1,

  open(groupId) {
    if (this.el) return;
    if (groupId) this.group = Math.max(0, OPTION_GROUPS.findIndex((g) => g.id === groupId));
    this.el = h(`<div class="op-wrap">
      <div class="op-bg"></div>
      <div class="op">
        <aside class="op-nav">
          <div class="op-logo">OPCIONES</div>
          <div class="op-cats"></div>
          <div class="op-ver" title="¿Quién hizo esto?">ARCALIS v${APP_VERSION} · PRESS ESC</div>
        </aside>
        <section class="op-main"></section>
        <button class="op-x" title="Cerrar (Esc)">✕</button>
      </div>
    </div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    sfx.select();
    this.render();
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('input', (e) => this.onInput(e));
    this.el.addEventListener('change', (e) => this.onInput(e, true));
    this._key = (e) => this.onKey(e);
    document.addEventListener('keydown', this._key, true);
  },

  close() {
    if (!this.el) return;
    document.removeEventListener('keydown', this._key, true);
    const el = this.el;
    this.el = null;
    el.classList.remove('show');
    sfx.back();
    setTimeout(() => el.remove(), 250);
    refresh();
  },

  render() {
    const g = OPTION_GROUPS[this.group];
    $('.op-cats', this.el).innerHTML = OPTION_GROUPS.map((c, i) => `<button class="${i === this.group ? 'on' : ''}" data-group="${i}"><span class="op-arrow">▶</span><span class="op-ic">${c.icon}</span>${c.label}</button>`).join('');
    $('.op-main', this.el).innerHTML = `<h2>${g.title}</h2>
      ${g.info ? `<div class="op-info">${esc(g.info)}</div>` : ''}
      ${g.custom ? g.custom() : ''}
      ${g.options.map((o, i) => optionRowHtml(o, i)).join('')}`;
    this.highlightRow();
  },

  // Repinta el editor de personaje sin perder la posición del scroll.
  refreshPlayer() {
    const main = $('.op-main', this.el);
    const top = main.scrollTop;
    this.render();
    main.scrollTop = top;
    renderProfileChip();
  },

  highlightRow() {
    $$('.op-row.opt', this.el).forEach((r) => r.classList.toggle('focus', +r.dataset.opt === this.row));
  },

  async set(key, value) {
    await saveSettings({ [key]: value });
    applyTheme();
    if (key === 'musicVolume') music.setVolume(value);
    if (key === 'autoScan') await refreshScanStatus();
    if (['music', 'launcherMusic', 'musicTrack', 'arcadeTrack'].includes(key)) {
      if (key === 'musicTrack' && MUSIC_TRACK[value] && music.playing) music.play(value);
      else music.sync();
    }
    if (key === 'musicChip') musicChip.render();
    if (key === 'seasonFx') seasonFx.start();
    if (key === 'perfMode' || key === 'stars') perf.apply();
    if (key === 'font' || key === 'theme') document.body.style.transition = 'none';
    sfx.blip(880, 0.04);
  },

  async change(i, dir, explicit) {
    const o = OPTION_GROUPS[this.group].options[i];
    if (!o) return;
    const v = state.settings[o.key];
    if (o.type === 'toggle') await this.set(o.key, o.def || o.key === 'music' ? v === false : !v);
    else if (o.type === 'choice' || o.type === 'tiles') {
      const idx = Math.max(0, o.values.findIndex(([val]) => String(val) === String(v ?? o.values[0][0])));
      const next = explicit != null ? explicit : (idx + dir + o.values.length) % o.values.length;
      await this.set(o.key, o.values[next][0]);
    } else if (o.type === 'slider') {
      const next = explicit != null ? explicit : Math.round(Math.min(o.max, Math.max(o.min, (v ?? 0.7) + dir * o.step)) * 10) / 10;
      await this.set(o.key, next);
    }
    const row = $(`.op-row[data-opt="${i}"]`, this.el);
    if (row) row.outerHTML = optionRowHtml(o, i);
    this.highlightRow();
  },

  async onClick(e) {
    const t = e.target;
    if (gameTimer.onPanelClick(e)) return;
    if (await focusMode.onPanelClick(e)) return;
    if (t.closest('.op-x') || t.classList.contains('op-bg')) return this.close();
    const grp = t.closest('[data-group]');
    if (grp) {
      this.group = +grp.dataset.group;
      this.row = -1;
      sfx.blip(660, 0.05);
      return this.render();
    }
    const th = t.closest('[data-theme]');
    if (th) {
      await saveSettings({ theme: th.dataset.theme, accent: null });
      applyTheme();
      sfx.select();
      return this.render();
    }
    const ac = t.closest('[data-accent]');
    if (ac) {
      await this.set('accent', ac.dataset.accent || null);
      return this.render();
    }
    const av = t.closest('[data-avatar]');
    if (av) {
      await this.set('avatarSeed', av.dataset.avatar);
      $$('.op-av', this.el).forEach((x) => x.classList.toggle('on', x === av));
      $('.op-avatar', this.el).src = avatarUrl();
      renderProfileChip();
      return;
    }
    if (t.closest('[data-op-locker]')) {
      this.close();
      return locker.open();
    }
    if (t.closest('.op-ver')) {
      this._verClicks = (this._verClicks || 0) + 1;
      sfx.blip(400 + this._verClicks * 120, 0.04);
      if (this._verClicks >= 5) {
        this._verClicks = 0;
        this.close();
        return showCredits();
      }
      return;
    }
    const avm = t.closest('[data-avmode]');
    if (avm) {
      await this.set('avatarMode', avm.dataset.avmode);
      return this.refreshPlayer();
    }
    const part = t.closest('[data-av-part]');
    if (part || t.closest('[data-av-random]') || t.closest('[data-av-reset]')) {
      let cfg = avConfig(state.settings.avatar);
      if (part) {
        const k = part.dataset.avPart;
        const val = part.dataset.avVal;
        cfg[k] = ['skin', 'shirt', 'hatc'].includes(k) ? +val : val;
      } else cfg = t.closest('[data-av-random]') ? randomHero() : { ...AV_DEFAULT };
      await this.set('avatar', cfg);
      return this.refreshPlayer();
    }
    if (t.closest('[data-reroll]')) {
      sfx.blip(520, 0.05);
      return this.render();
    }
    const rm = t.closest('[data-rmfolder]');
    if (rm) {
      state.settings.libraryFolders = await api.removeFolder(rm.dataset.rmfolder);
      return this.render();
    }
    const op = t.closest('[data-op]');
    if (op) {
      const a = op.dataset.op;
      if (a === 'addfolder') {
        this.close();
        return welcome.open({ folder: '' });
      }
      if (a === 'rescan') {
        const n = await api.rescan();
        return toast(n ? `${n} juegos nuevos añadidos` : 'No hay juegos nuevos en tus carpetas', n ? 'success' : 'info');
      }
      if (a === 'import' || a === 'meta') {
        this.close();
        return importDialog();
      }
      if (a === 'export') {
        const p = await api.exportLibrary();
        return p && toast(`Exportado a ${p}`, 'success');
      }
      if (a === 'dir') return api.openDataDir();
      if (a === 'stats') {
        this.close();
        return switchPage('stats');
      }
      if (a === 'scan') {
        this.close();
        return virusScan.open();
      }
      if (a === 'achsync') {
        const n = await api.achSync();
        return toast(n ? `🏆 ${n} logros nuevos detectados` : 'No hay logros nuevos en los archivos de tus juegos', n ? 'success' : 'info');
      }
    }
    const row = t.closest('.op-row.opt');
    if (row) {
      const i = +row.dataset.opt;
      this.row = i;
      const seg = t.closest('[data-seg]');
      const o = OPTION_GROUPS[this.group].options[i];
      if (seg) return this.change(i, 0, Math.round((o.min + +seg.dataset.seg * o.step) * 10) / 10);
      const tile = t.closest('[data-tile]');
      if (tile) return this.change(i, 0, +tile.dataset.tile);
      if (t.closest('[data-act="prev"]')) return this.change(i, -1);
      if (t.closest('[data-act="next"]') || t.closest('[data-act="toggle"]')) return this.change(i, 1);
      this.highlightRow();
    }
  },

  async onInput(e, final) {
    if (e.target.id === 'op-name') {
      const name = e.target.value.trim().toUpperCase() || 'PLAYER 1';
      state.settings.playerName = name;
      $('.op-pname', this.el).textContent = name;
      renderProfileChip();
      if (final) await saveSettings({ playerName: name });
    }
    if (e.target.id === 'op-accent' && final) {
      await this.set('accent', e.target.value);
      this.render();
    }
  },

  // Teclado / mando: ↑↓ opciones, ←→ cambiar valor, Tab o RB categoría.
  onKey(e) {
    if (e.target.closest('input')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    const opts = OPTION_GROUPS[this.group].options;
    const k = e.key;
    if (k === 'Escape' || k === 'Backspace') this.close();
    else if (k === 'ArrowDown' || k === 'ArrowUp') {
      if (!opts.length) return;
      this.row = Math.max(0, Math.min(opts.length - 1, this.row + (k === 'ArrowDown' ? 1 : -1)));
      sfx.move();
      this.highlightRow();
      $(`.op-row[data-opt="${this.row}"]`, this.el)?.scrollIntoView({ block: 'nearest' });
    } else if ((k === 'ArrowLeft' || k === 'ArrowRight') && this.row >= 0) this.change(this.row, k === 'ArrowRight' ? 1 : -1);
    else if (k === 'Enter' && this.row >= 0) this.change(this.row, 1);
    else if (k === 'Tab' || k === 'PageDown' || k === 'PageUp') {
      this.group = (this.group + (e.shiftKey || k === 'PageUp' ? -1 : 1) + OPTION_GROUPS.length) % OPTION_GROUPS.length;
      this.row = -1;
      sfx.tab();
      this.render();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  },
};

function settingsDialog(groupId) {
  optionsMenu.open(groupId);
}
