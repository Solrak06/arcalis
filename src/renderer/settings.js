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
    ],
  },
  {
    id: 'sound', icon: '🔊', label: 'SONIDO', title: 'Sonido y música',
    options: [
      { key: 'soundStyle', type: 'choice', label: 'Efectos de sonido', desc: 'Pitidos al moverte por los menús y la sala arcade.', values: [['retro', '8 BITS'], ['soft', 'SUAVES'], ['off', 'SIN SONIDO']] },
      { key: 'sfxVolume', type: 'slider', label: 'Volumen de efectos', min: 0, max: 1, step: 0.1 },
      { key: 'music', type: 'toggle', label: 'Música en la sala arcade', desc: 'Chiptune generado al momento. Tecla M para cortarla.' },
      { key: 'musicVolume', type: 'slider', label: 'Volumen de la música', min: 0, max: 1, step: 0.1 },
      { key: 'uiSounds', type: 'toggle', label: 'Sonido al pulsar en toda la app', desc: 'Un «blip» en cada botón, portada o filtro.' },
    ],
  },
  {
    id: 'player', icon: '👾', label: 'JUGADOR', title: 'Tu perfil de jugador',
    custom: () => playerEditor(),
    options: [],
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
      { key: 'startPage', type: 'choice', label: 'Al abrir Arcadia', desc: 'La primera pantalla que ves.', values: [['home', 'INICIO'], ['library', 'BIBLIOTECA'], ['bigscreen', 'PANTALLA GRANDE']] },
      { key: 'fullscreen', type: 'toggle', label: 'Pantalla completa', desc: 'Arcadia ocupa toda la pantalla siempre. Desactívalo para usar ventana.' },
      { key: 'bootIntro', type: 'toggle', label: 'Intro de arranque', desc: 'La pantalla retro con el logo al abrir.' },
      { key: 'achNotify', type: 'toggle', label: 'Avisos de logros mientras juegas', desc: 'Detecta los logros que consigues y te avisa con una notificación de Windows.' },
      { key: 'sessionSummary', type: 'toggle', label: 'Resumen al terminar de jugar', desc: 'Tiempo, experiencia y botones para puntuar el juego.' },
      { key: 'minimizeOnLaunch', type: 'toggle', label: 'Minimizar al jugar', desc: 'Arcadia vuelve cuando cierras el juego.' },
      { key: 'autoMetadata', type: 'toggle', label: 'Descargar información sola', desc: 'Portadas, logos, capturas y tráileres de los juegos nuevos.' },
      { key: 'showHidden', type: 'toggle', label: 'Mostrar juegos ocultos', desc: 'Inclúyelos en todas las secciones.' },
    ],
  },
  {
    id: 'data', icon: '💾', label: 'DATOS', title: 'Biblioteca y datos',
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

// Mini ventana de Arcadia que refleja tema, acento, fuente e iconos al momento.
function appearancePreview() {
  const p = playerProfile();
  return `<div class="op-preview">
    <div class="opp-side"><b>A</b><i></i><i class="on"></i><i></i><i></i></div>
    <div class="opp-main">
      <div class="opp-hero deco"><div><small>DESTACADO</small><b>ARCADIA</b><span class="opp-btn">▶ JUGAR</span></div></div>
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
      <div><b>ABRIR LA TAQUILLA</b><small>Trajes, gorros, mascotas, marcos, títulos y la máquina de cápsulas. Tienes ${collectionCount().owned} de ${collectionCount().total} coleccionables y 🪙 ${fmtCoins(coinBalance())} fichas.</small></div>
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
    <p class="op-muted">Tus datos se guardan en %APPDATA%\\Arcadia. Biblioteca: ${state.games.length} juegos · ${state.sessions.length} sesiones registradas.</p>`;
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
    const on = o.key === 'music' ? v !== false : !!v;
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
          <div class="op-ver">ARCADIA v1.9 · PRESS ESC</div>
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
    if (key === 'music' && !value) music.stop();
    if (key === 'font' || key === 'theme') document.body.style.transition = 'none';
    sfx.blip(880, 0.04);
  },

  async change(i, dir, explicit) {
    const o = OPTION_GROUPS[this.group].options[i];
    if (!o) return;
    const v = state.settings[o.key];
    if (o.type === 'toggle') await this.set(o.key, o.key === 'music' ? v === false : !v);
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
