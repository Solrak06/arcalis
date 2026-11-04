// Detallitos: subida de nivel a lo grande, novedades de la versión, adornos de
// temporada y consejos en el inicio.

const APP_VERSION = '2.3';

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
  ['🌙', 'Modo no molestar', 'Arcalis a pantalla completa sin escritorio ni barra de tareas: abres los juegos desde aquí y al cerrarlos vuelves al launcher. Botón 🌙 de arriba o Ctrl+Mayús+Q.'],
  ['⏰', 'Temporizadores', 'Opciones → Temporizador: cuenta atrás que te avisa aunque estés jugando, temporizador automático al abrir un juego y recordatorio de descanso.'],
  ['🩺', 'Diagnóstico de juegos', 'Si un juego no arranca, Arcalis revisa el acceso directo, el .exe, las DLL que faltan, permisos y bloqueos de Windows, y te da el botón para arreglarlo.'],
  ['🔟', 'Notas de 0 a 10', 'Adiós estrellas: puntúa cada juego del 0 al 10. Tus notas antiguas se han convertido solas.'],
  ['🏆', 'Ranking personal', 'Pestaña nueva con podio, lista y tier list. Puedes añadir juegos que no tienes en la biblioteca solo para puntuarlos.'],
  ['👋', 'Bienvenida nueva', 'Tu personaje cae al escenario, te saluda por tu nombre y te enseña tu nivel, racha y fichas.'],
  ['⚡', 'Más fluido', 'Rasterizado por GPU, animaciones que se paran solas cuando no miras y modo «Fluido» en Opciones → Pantalla para equipos modestos.'],
];

function whatsNew() {
  if (state.settings.seenVersion === APP_VERSION || !state.games.length) return saveSettings({ seenVersion: APP_VERSION });
  saveSettings({ seenVersion: APP_VERSION });
  const el = h(`<div class="wn-wrap"><div class="wn-bg"></div><div class="wn deco">
      <div class="wn-head"><small>ARCALIS v${APP_VERSION}</small><b>NOVEDADES</b></div>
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
  'Cada día que abres Arcalis ganas fichas. Si vienes días seguidos, más.',
  'En la ficha de un juego, la pestaña «Logros» tiene la lista oficial de Steam.',
  'Arrastra un .exe o un acceso directo a la ventana para añadir un juego.',
  'Haz clic derecho en una portada para cambiar su estado, editarla o analizarla.',
  'En la sala arcade, R hace girar la ruleta y M corta la música.',
  'Con F2 editas el juego seleccionado: nombre, portada, argumentos…',
  'En Opciones → Guía se explica cómo funciona todo por dentro.',
  'Hay secretos escondidos por Arcalis. ¿Ya has probado a hacerle caso a las recreativas?',
  'Puntuar tus juegos da experiencia (y te ayuda a acordarte de cuáles te gustaron).',
  'La música se calla sola mientras juegas y vuelve cuando cierras el juego.',
];
function homeTip() {
  const day = Math.floor(Date.now() / 86400000);
  const i = (day + (homeTip.n = (homeTip.n ?? Math.floor(Math.random() * TIPS.length)))) % TIPS.length;
  return TIPS[i];
}

// --- Emotes del personaje -----------------------------------------------------------
// Cada emote cambia la cara (fotogramas) y mueve la imagen con CSS.
const EMOTES = {
  dance: { icon: '💃', label: 'Bailar', css: 'em-dance', ms: 2600, frames: [{ eyes: 'happy', mouth: 'open' }, { eyes: 'closed', mouth: 'bigsmile' }], say: ['¡A bailar!', '♪ ♫ ♪', '¡Eso es!'] },
  wave: { icon: '👋', label: 'Saludar', css: 'em-wave', ms: 1600, frames: [{ eyes: 'happy', mouth: 'smile' }], say: ['¡Holaaa!', '¡Ey!', '¡Buenas!'] },
  laugh: { icon: '🤣', label: 'Reír', css: 'em-laugh', ms: 1800, frames: [{ eyes: 'closed', mouth: 'bigsmile' }, { eyes: 'happy', mouth: 'bigsmile' }], say: ['¡JAJAJA!', '¡JUAS!', 'XD'] },
  jump: { icon: '🤸', label: 'Voltereta', css: 'em-flip', ms: 1100, frames: [{ eyes: 'surprised', mouth: 'oh' }], say: ['¡Hop!', '¡Uiii!'] },
  flex: { icon: '🗿', label: 'Mewing', css: 'em-flex', ms: 2200, frames: [{ eyes: 'hunter', brows: 'mewing', mouth: 'flat', fx: 'jawline' }], say: ['*mewing*', '*mandíbula activada*', '🤫🧏'] },
  cry: { icon: '😭', label: 'Llorar', css: 'em-cry', ms: 2000, frames: [{ eyes: 'cry', brows: 'sad', mouth: 'sadopen' }, { eyes: 'cry', brows: 'sad', mouth: 'frown' }], say: ['¡Buaaa!', 'Snif…'] },
  rage: { icon: '😡', label: 'Rabiar', css: 'em-shake', ms: 1500, frames: [{ eyes: 'angry2', brows: 'angry', mouth: 'zigzag' }], say: ['¡GRRR!', '¡RAGE QUIT!'] },
  sleep: { icon: '😴', label: 'Dormir', css: 'em-sleep', ms: 2600, frames: [{ eyes: 'sleepy', brows: 'normal', mouth: 'drool' }], say: ['Zzz…', 'Zzz… cinco minutitos más…'] },
};

// Pone un emote en una imagen del personaje. owner.emoting evita que otras
// animaciones (el parpadeo) le cambien la imagen mientras dura.
function playEmote(img, id, { cell = 10, owner = null, ms, bubble } = {}) {
  const e = EMOTES[id];
  if (!img || !e) return;
  const cfg = avConfig(state.settings.avatar);
  const hero = state.settings.avatarMode !== 'invader';
  const frames = e.frames.map((f) => (hero ? heroAvatarUrl({ ...cfg, ...f }, cell) : img.src));
  const dur = ms || e.ms;
  if (owner) owner.emoting = true;
  clearInterval(img._emote);
  clearTimeout(img._emoteEnd);
  for (const k of Object.keys(EMOTES)) img.classList.remove(EMOTES[k].css);
  void img.offsetWidth;
  img.classList.add(e.css);
  let i = 0;
  img.src = frames[0];
  img._emote = setInterval(() => (img.src = frames[++i % frames.length]), 280);
  img._emoteEnd = setTimeout(() => {
    clearInterval(img._emote);
    img.classList.remove(e.css);
    if (hero) img.src = heroAvatarUrl(cfg, cell);
    if (owner) owner.emoting = false;
  }, dur);
  if (bubble) {
    bubble.textContent = e.say[Math.floor(Math.random() * e.say.length)];
    bubble.classList.remove('hidden');
    clearTimeout(bubble._t);
    bubble._t = setTimeout(() => bubble.classList.add('hidden'), Math.min(dur, 2200));
  }
  ({ dance: () => sfx.start8(), laugh: () => sfx.blip(1200, 0.06), jump: () => sfx.blip(900, 0.08), cry: () => sfx.back8(), rage: () => sfx.error(), sleep: () => sfx.blip(300, 0.2), wave: () => sfx.blip(1000, 0.05), flex: () => sfx.blip(200, 0.15) })[id]?.();
}

// Personaje cualquiera (sin mirar lo que tengas): para visitantes y la conga.
function randomAnyHero() {
  const pick = (o) => {
    const k = Object.keys(o);
    return k[Math.floor(Math.random() * k.length)];
  };
  const idx = (a) => Math.floor(Math.random() * a.length);
  return {
    head: pick(AV_HEADS), eyes: pick(AV_EYES), eyec: idx(AV_EYECOL), brows: pick(AV_BROWS), nose: pick(AV_NOSES), mouth: pick(AV_MOUTHS),
    fx: Math.random() < 0.3 ? pick(AV_FX) : 'none', hair: pick(AV_HAIR), hairc: idx(AV_HAIRC), hat: Math.random() < 0.5 ? pick(AV_HATS) : 'none',
    hatc: idx(AV_CLOTH), top: pick(AV_TOPS), skin: idx(AV_SKINS), shirt: idx(AV_CLOTH), shirt2: idx(AV_CLOTH), acc: Math.random() < 0.4 ? pick(AV_ACCS) : 'none',
    pet: 'none', suit: Math.random() < 0.18 ? pick(AV_SUITS) : 'none', bg: '#000000', bgfx: 'plain', frame: 'none',
  };
}

// Recorta el fondo del retrato: los paseantes van sin cuadro detrás.
function cutoutHeroUrl(cfg, cell = 6) {
  const img = new Image();
  const cv = document.createElement('canvas');
  const src = heroAvatarUrl({ ...cfg, bg: '#000000', bgfx: 'plain', frame: 'none', pet: 'none' }, cell);
  return new Promise((resolve) => {
    img.onload = () => {
      cv.width = img.width;
      cv.height = img.height;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, cv.width, cv.height);
      for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === 0 && d.data[i + 1] === 0 && d.data[i + 2] === 0) d.data[i + 3] = 0;
      ctx.putImageData(d, 0, 0);
      resolve(cv.toDataURL());
    };
    img.src = src;
  });
}

// ¡Conga! Cuando toca el bote cruza la pantalla una fila de personajes bailando.
async function conga() {
  if (document.body.classList.contains('reduce-motion')) return;
  const line = h('<div class="conga"></div>');
  document.body.append(line);
  const people = [{ ...avConfig(state.settings.avatar), eyes: 'happy', mouth: 'open' }, ...Array.from({ length: 7 }, () => ({ ...randomAnyHero(), eyes: 'happy', mouth: Math.random() < 0.5 ? 'open' : 'bigsmile' }))];
  for (const [i, cfg] of people.entries()) {
    const im = new Image();
    im.src = await cutoutHeroUrl(cfg, 6);
    im.style.setProperty('--i', i);
    line.append(im);
  }
  setTimeout(() => line.remove(), 9000);
}

// Visitantes: de vez en cuando alguien cruza por abajo diciendo una tontería.
const NPC_LINES = ['¿Alguien ha visto mi mando?', 'Voy a por pizza 🍕', 'Solo una partida más…', '¡Ese juego es buenísimo!', '¿Esto era el baño?', 'Me he perdido en el menú', '¡GG!', 'Tengo 300 juegos sin estrenar', '¿Has probado a reiniciar?', 'Afk, vuelvo en 5', 'Busco party para la mazmorra', '¡Que no cunda el pánico!', '*hace mewing*', 'Mi gato ha pisado el teclado', '¿Dónde está la sala arcade?'];
const npcWalk = {
  timer: null,
  start() {
    clearInterval(this.timer);
    clearTimeout(this.first);
    this.timer = setInterval(() => this.walk(), 240000);
    this.first = setTimeout(() => this.walk(), 70000);
  },
  async walk() {
    const b = document.body.classList;
    if (state.settings.npcWalks === false || document.hidden || b.contains('gaming') || b.contains('console-on') || b.contains('reduce-motion') || $('.npc-walk')) return;
    const rtl = Math.random() < 0.5;
    const style = ['walk', 'moonwalk', 'hop', 'run'][Math.floor(Math.random() * 4)];
    const el = h(`<div class="npc-walk ${rtl ? 'rtl' : ''} ${style}"><img alt=""><span class="npc-say"></span></div>`);
    $('img', el).src = await cutoutHeroUrl(randomAnyHero(), 5);
    $('.npc-say', el).textContent = style === 'moonwalk' ? 'Hee-hee! 🕺' : NPC_LINES[Math.floor(Math.random() * NPC_LINES.length)];
    document.body.append(el);
    el.addEventListener('click', () => {
      el.classList.add('poked');
      $('.npc-say', el).textContent = ['¡Ey!', '¡Ay!', '¡Que voy con prisa!', '¿Qué pasa?'][Math.floor(Math.random() * 4)];
      sfx.blip(700, 0.06);
    });
    setTimeout(() => el.remove(), 15000);
  },
};
