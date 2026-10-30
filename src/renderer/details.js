// Detallitos: subida de nivel a lo grande, novedades de la versión, adornos de
// temporada y consejos en el inicio.

const APP_VERSION = '2.0';

// --- ¡LEVEL UP! ---------------------------------------------------------------------
// Se celebra en cuanto el nivel sube, juegues desde donde juegues.
function watchLevel() {
  const lv = playerProfile().level;
  const last = state.settings.lastLevel;
  if (last == null) return saveSettings({ lastLevel: lv });
  if (lv <= last) return;
  saveSettings({ lastLevel: lv });
  // El resumen de la partida ya celebra la subida: no se repite encima.
  if (document.body.classList.contains('gaming') || $('#session-ov')) return;
  const p = playerProfile();
  const el = h(`<div class="lvup"><div class="lvup-in">
      <small>¡LEVEL UP!</small>
      <b>NV ${lv}</b>
      <span>${esc(pixelUpper(p.rank))}</span>
      <img src="${avatarUrl()}" alt="">
      <em>+${(lv - last) * 25} 🪙 FICHAS</em>
    </div></div>`);
  document.body.append(el);
  pixelBurst(innerWidth / 2, innerHeight / 2, 150);
  sfx.start8();
  const close = () => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
  };
  el.addEventListener('click', close);
  setTimeout(close, 3800);
}

// --- Novedades ----------------------------------------------------------------------
const WHATS_NEW = [
  ['🎵', 'Música al abrir Arcadia', 'Cinco estilos compuestos en directo. El ecualizador de arriba abre el reproductor.'],
  ['🧥', 'La taquilla', 'Pulsa tu perfil (arriba a la derecha) para vestir a tu personaje: trajes, gorros, mascotas, marcos, títulos…'],
  ['🎰', 'Máquina de cápsulas', 'Gasta las fichas que ganas jugando en objetos al azar. Hay comunes, raros, épicos y legendarios.'],
  ['🪙', 'Fichas', 'Las ganas jugando, desbloqueando logros, subiendo de nivel y cada día que abres Arcadia.'],
  ['📖', 'Guía en Opciones', 'Cómo se reconocen los logros, cómo funciona el analizador de virus y todos los números.'],
  ['🤫', 'Secretos', `Hay ${Object.keys(SECRETS).length} escondidos por la app (uno es un minijuego). Cada uno da fichas y algo exclusivo.`],
];

function whatsNew() {
  if (state.settings.seenVersion === APP_VERSION || !state.games.length) return saveSettings({ seenVersion: APP_VERSION });
  saveSettings({ seenVersion: APP_VERSION });
  const el = h(`<div class="wn-wrap"><div class="wn-bg"></div><div class="wn deco">
      <div class="wn-head"><small>ARCADIA v${APP_VERSION}</small><b>NOVEDADES</b></div>
      <div class="wn-list">${WHATS_NEW.map(([ic, t, d], i) => `<div class="wn-item" style="--i:${i}"><span>${ic}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div></div>`).join('')}</div>
      <div class="wn-btns"><button class="wn-go">🧥 ABRIR LA TAQUILLA</button><button class="wn-ok">¡A JUGAR!</button></div>
    </div></div>`);
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  sfx.select();
  const close = () => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  };
  el.addEventListener('click', (e) => {
    if (e.target.closest('.wn-go')) {
      close();
      locker.open();
    } else if (e.target.closest('.wn-ok') || e.target.classList.contains('wn-bg')) close();
  });
}

// --- Temporadas -----------------------------------------------------------------------
// En Halloween cruza algún murciélago y hay telarañas; en Navidad, nieve.
const seasonFx = {
  timer: null,
  start() {
    const s = seasonNow();
    document.body.classList.toggle('season-halloween', s === 'halloween' && state.settings.seasonFx !== false);
    document.body.classList.toggle('season-xmas', s === 'xmas' && state.settings.seasonFx !== false);
    clearInterval(this.timer);
    clearTimeout(this.first);
    if (s !== 'halloween' || state.settings.seasonFx === false) return;
    this.timer = setInterval(() => this.bat(), 75000);
    this.first = setTimeout(() => this.bat(), 9000);
  },
  bat() {
    if (state.settings.seasonFx === false || document.hidden || document.body.classList.contains('gaming') || document.body.classList.contains('console-on') || document.body.classList.contains('reduce-motion')) return;
    const y = 80 + Math.random() * (innerHeight * 0.5);
    const b = h(`<div class="bat" style="top:${y}px"><i></i></div>`);
    b.querySelector('i').style.backgroundImage = `url('${batSprite()}')`;
    document.body.append(b);
    setTimeout(() => b.remove(), 6200);
  },
};

let batUrl = null;
function batSprite() {
  if (batUrl) return batUrl;
  // Dos fotogramas de 12×8 (alas arriba y abajo) en una tira.
  const frames = [
    ['K..........K', 'KK........KK', 'KKK.KKKK.KKK', '.KKKKRKRKKK.', '..KKKKKKKK..', '....K..K....', '............', '............'],
    ['............', '............', '....KKKK....', 'KKKKKRKRKKKK', 'KKKKKKKKKKKK', 'K..K.KK.K..K', '.....KK.....', '............'],
  ];
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 8;
  const ctx = c.getContext('2d');
  frames.forEach((rows, f) => rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === 'R' ? '#ff4d5a' : '#140a1f';
    ctx.fillRect(f * 12 + x, y, 1, 1);
  })));
  batUrl = c.toDataURL();
  return batUrl;
}

// --- La mascota se da un paseo -----------------------------------------------------------
// De vez en cuando la mascota que llevas cruza por abajo. Si la acaricias
// (clic), suelta un corazón y, una vez al día, unas fichas.
const petWalk = {
  timer: null,
  start() {
    clearInterval(this.timer);
    clearTimeout(this.first);
    this.timer = setInterval(() => this.walk(), 150000);
    this.first = setTimeout(() => this.walk(), 20000);
  },
  walk() {
    const id = avConfig(state.settings.avatar).pet;
    const b = document.body.classList;
    if (!id || id === 'none' || state.settings.avatarMode === 'invader' || state.settings.petWalks === false || document.hidden || b.contains('gaming') || b.contains('console-on') || b.contains('reduce-motion') || $('.pet-walk')) return;
    const url = petSpriteUrl(id, 6);
    if (!url) return;
    const rtl = Math.random() < 0.5;
    const el = h(`<button class="pet-walk ${rtl ? 'rtl' : ''}" title="¡Acaríciame!"><img src="${url}" alt=""></button>`);
    document.body.append(el);
    el.addEventListener('click', () => this.pet(el));
    setTimeout(() => el.remove(), 16500);
  },
  async pet(el) {
    sfx.blip(1200, 0.05);
    sfx.blip(1600, 0.08);
    const r = el.getBoundingClientRect();
    const heart = h(`<div class="pet-heart" style="left:${r.left + r.width / 2}px;top:${r.top}px">❤</div>`);
    document.body.append(heart);
    setTimeout(() => heart.remove(), 1200);
    el.classList.add('happy');
    const today = new Date().toDateString();
    if (state.settings.petDay === today) return;
    await saveSettings({ petDay: today, coinBonus: (state.settings.coinBonus || 0) + 10 });
    renderProfileChip();
    toast(`🐾 ¡A tu ${itemLabel('pet', avConfig(state.settings.avatar).pet).toLowerCase()} le encanta! +10 🪙 (una vez al día)`, 'success', 3500);
  },
};

// --- Consejos del inicio -----------------------------------------------------------------
const TIPS = [
  'Pulsa Ctrl+K para abrir el lanzador: busca juegos, acciones y ajustes escribiendo.',
  'Ctrl+R elige un juego al azar si no sabes a qué jugar.',
  'F11 o el botón Start del mando abren la sala arcade.',
  'Pulsa tu perfil de arriba a la derecha para abrir la taquilla.',
  'Cada día que abres Arcadia ganas fichas. Si vienes días seguidos, más.',
  'En la ficha de un juego, la pestaña «Logros» tiene la lista oficial de Steam.',
  'Arrastra un .exe o un acceso directo a la ventana para añadir un juego.',
  'Haz clic derecho en una portada para cambiar su estado, editarla o analizarla.',
  'En la sala arcade, R hace girar la ruleta y M corta la música.',
  'Con F2 editas el juego seleccionado: nombre, portada, argumentos…',
  'En Opciones → Guía se explica cómo funciona todo por dentro.',
  'Hay secretos escondidos por Arcadia. ¿Ya has probado a hacerle caso a las recreativas?',
  'Puntuar tus juegos da experiencia (y te ayuda a acordarte de cuáles te gustaron).',
  'La música se calla sola mientras juegas y vuelve cuando cierras el juego.',
];
function homeTip() {
  const day = Math.floor(Date.now() / 86400000);
  const i = (day + (homeTip.n = (homeTip.n ?? Math.floor(Math.random() * TIPS.length)))) % TIPS.length;
  return TIPS[i];
}
