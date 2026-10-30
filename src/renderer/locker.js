// Gamificación: fichas, coleccionables para el personaje, máquina de cápsulas,
// taquilla para equiparlo todo y secretos escondidos por la app.

const RARITY = {
  common: { label: 'COMÚN', color: '#b9bccb', w: 55 },
  rare: { label: 'RARO', color: '#3dc8ff', w: 30 },
  epic: { label: 'ÉPICO', color: '#c86bff', w: 12 },
  legendary: { label: 'LEGENDARIO', color: '#ffb547', w: 3 },
  reward: { label: 'RECOMPENSA', color: '#3ddc97' },
  season: { label: 'TEMPORADA', color: '#ff8a1f' },
  secret: { label: 'SECRETO', color: '#ff4d8d' },
};

const TITLES = {
  none: { label: 'SIN TÍTULO', text: '' },
  rookie: { label: 'Recién llegado', text: 'Recién llegado' },
  backlog: { label: 'Rey del backlog', text: 'Rey del backlog' },
  nofinish: { label: 'Nunca termina un juego', text: 'Nunca termina un juego' },
  menu: { label: 'Speedrunner de menús', text: 'Speedrunner de menús' },
  npc: { label: 'NPC con suerte', text: 'NPC con suerte' },
  boss: { label: 'Jefe final', text: 'Jefe final' },
  insert: { label: 'Insert Coin', text: 'Insert Coin' },
  pixel: { label: 'Más píxel que persona', text: 'Más píxel que persona' },
  toaster: { label: 'Tostadora con wifi', text: 'Tostadora con wifi' },
  lag: { label: 'Le echo la culpa al lag', text: 'Le echo la culpa al lag' },
  rage: { label: 'Rage quit profesional', text: 'Rage quit profesional' },
  onemore: { label: 'Solo una partida más', text: 'Solo una partida más' },
  save: { label: 'Guardo cada 5 minutos', text: 'Guardo cada 5 minutos' },
  tutorial: { label: 'Me salto los tutoriales', text: 'Me salto los tutoriales' },
  easy: { label: 'Modo fácil sin vergüenza', text: 'Modo fácil sin vergüenza' },
  owl: { label: 'Búho nocturno', text: 'Búho nocturno' },
  collector: { label: 'Acumulador de juegos', text: 'Acumulador de juegos' },
  critic: { label: 'Crítico exigente', text: 'Crítico exigente' },
  hunter: { label: 'Cazatrofeos', text: 'Cazatrofeos' },
  legend: { label: 'Leyenda del arcade', text: 'Leyenda del arcade' },
  loyal: { label: 'Fiel a la sala', text: 'Fiel a la sala' },
  konami: { label: '↑↑↓↓←→←→BA', text: '↑↑↓↓←→←→BA' },
  gacha: { label: 'Ludópata de cápsulas', text: 'Ludópata de cápsulas' },
  glitch: { label: 'Error 404', text: 'Error 404' },
  touch: { label: 'Toquetón', text: 'Toquetón' },
  dj: { label: 'DJ de 8 bits', text: 'DJ de 8 bits' },
  roll: { label: 'Piloto acrobático', text: 'Piloto acrobático' },
  credits: { label: 'Se lee los créditos', text: 'Se lee los créditos' },
  ghost: { label: 'Alma en pena', text: 'Alma en pena' },
  elf: { label: 'Elfo de Navidad', text: 'Elfo de Navidad' },
  snake: { label: 'Domador de serpientes', text: 'Domador de serpientes' },
  pause: { label: 'Pausa para merendar', text: 'Pausa para merendar' },
  pro: { label: 'Casi pro', text: 'Casi pro' },
  kb: { label: 'Teclado y ratón o nada', text: 'Teclado y ratón o nada' },
  sidequest: { label: 'Adicto a las secundarias', text: 'Adicto a las secundarias' },
  checkpoint: { label: 'Vive en el último checkpoint', text: 'Vive en el último checkpoint' },
  loading: { label: 'Cargando… 99 %', text: 'Cargando… 99 %' },
  achgod: { label: 'El 0,1 % de los jugadores', text: 'El 0,1 % de los jugadores' },
  potato: { label: 'Juega en una patata', text: 'Juega en una patata' },
};

const NAME_FX = {
  none: { label: 'NORMAL' },
  neon: { label: 'NEÓN' },
  gold: { label: 'ORO' },
  rainbow: { label: 'ARCOÍRIS' },
  glitch: { label: 'GLITCH' },
  fire: { label: 'FUEGO' },
};

// Lo que tiene todo el mundo desde el principio (las piezas de siempre).
const LK_BASE = {
  head: ['round', 'square', 'alien', 'slime'], eyes: ['dots', 'big', 'happy', 'angry', 'shades', 'visor', 'cyclops', 'sleepy'],
  mouth: ['smile', 'flat', 'open', 'grin', 'tongue', 'mustache', 'none'], hat: ['none', 'cap', 'spiky', 'long', 'crown', 'wizard', 'phones', 'antenna', 'band', 'horns', 'bob', 'ponytail', 'bun', 'curly', 'pigtails', 'fringe'],
  acc: ['none'], pet: ['none'], suit: ['none'], bgfx: ['plain', 'checker', 'stars', 'rays', 'grid'], frame: ['none', 'pixel', 'gold', 'neon', 'rainbow'],
  title: ['none', 'rookie'], nfx: ['none'],
};

// Coleccionables: rareza (las de cápsula) o cómo se consiguen.
const LK_ITEMS = {
  'head:cat': { r: 'rare' }, 'head:bear': { r: 'common' }, 'head:robot': { r: 'reward', level: 10 },
  'eyes:wink': { r: 'common' }, 'eyes:tired': { r: 'common' }, 'eyes:hearts': { r: 'rare' }, 'eyes:stars': { r: 'rare' }, 'eyes:money': { r: 'epic' },
  'eyes:ko': { r: 'secret', secret: 'poke', hint: 'Al personaje no le gusta que le den tantos toques…' },
  'mouth:vampire': { r: 'rare' }, 'mouth:oh': { r: 'common' }, 'mouth:smirk': { r: 'common' }, 'mouth:drool': { r: 'rare' }, 'mouth:beard': { r: 'rare' },
  'hat:party': { r: 'common' }, 'hat:tophat': { r: 'rare' }, 'hat:halo': { r: 'epic' }, 'hat:viking': { r: 'rare' }, 'hat:propeller': { r: 'epic' },
  'hat:chef': { r: 'common' }, 'hat:cowboy': { r: 'common' }, 'hat:bunny': { r: 'rare' }, 'hat:afro': { r: 'rare' }, 'hat:mohawk': { r: 'common' },
  'hat:pirate': { r: 'common' }, 'hat:pumpkin': { r: 'season', season: 'halloween' }, 'hat:santa': { r: 'season', season: 'xmas' },
  'acc:blush': { r: 'common' }, 'acc:freckles': { r: 'common' }, 'acc:glasses': { r: 'common' }, 'acc:patch': { r: 'rare' }, 'acc:bandage': { r: 'common' },
  'acc:earrings': { r: 'rare' }, 'acc:gum': { r: 'rare' }, 'acc:flower': { r: 'common' }, 'acc:mic': { r: 'secret', secret: 'dj', hint: 'Escucha todas las pistas del reproductor.' },
  'acc:sweat': { r: 'rare' }, 'acc:scar': { r: 'epic' },
  'pet:cat': { r: 'rare' }, 'pet:slime': { r: 'common' }, 'pet:ghost': { r: 'rare' }, 'pet:duck': { r: 'common' }, 'pet:bot': { r: 'epic' },
  'pet:dragon': { r: 'legendary' }, 'pet:chick': { r: 'common' }, 'pet:invader': { r: 'secret', secret: 'konami', hint: 'Un código muy antiguo, de los de mando con cruceta.' },
  'pet:poop': { r: 'legendary' }, 'pet:pumpkin': { r: 'season', season: 'halloween' }, 'pet:bat': { r: 'season', season: 'halloween' }, 'pet:heart': { r: 'epic' }, 'pet:crab': { r: 'common' }, 'pet:penguin': { r: 'rare' }, 'pet:shroom': { r: 'rare' },
  'suit:banana': { r: 'legendary' }, 'suit:dino': { r: 'epic' }, 'suit:duck': { r: 'epic' }, 'suit:shark': { r: 'epic' }, 'suit:frog': { r: 'rare' },
  'suit:toast': { r: 'rare' }, 'suit:ghost': { r: 'season', season: 'halloween' }, 'suit:astro': { r: 'legendary' }, 'suit:robot': { r: 'reward', level: 15 },
  'suit:knight': { r: 'reward', ach: 'beaten10' }, 'suit:skeleton': { r: 'season', season: 'halloween' }, 'suit:jack': { r: 'season', season: 'halloween' },
  'suit:pizza': { r: 'epic' }, 'suit:avocado': { r: 'rare' }, 'suit:hotdog': { r: 'rare' }, 'suit:chicken': { r: 'legendary' }, 'suit:ninja': { r: 'epic' },
  'suit:box': { r: 'secret', secret: 'idle', hint: 'Quédate muy, muy quieto en la sala principal.' },
  'bgfx:sunset': { r: 'rare' }, 'bgfx:galaxy': { r: 'epic' }, 'bgfx:matrix': { r: 'rare' }, 'bgfx:hearts': { r: 'common' }, 'bgfx:clouds': { r: 'common' },
  'bgfx:pumpkins': { r: 'season', season: 'halloween' }, 'bgfx:snow': { r: 'season', season: 'xmas' },
  'frame:wood': { r: 'common' }, 'frame:ice': { r: 'rare' }, 'frame:fire': { r: 'epic' }, 'frame:candy': { r: 'common' }, 'frame:diamond': { r: 'legendary' },
  'frame:glitch': { r: 'secret', secret: 'logo', hint: 'El logo de arriba a la izquierda esconde algo si insistes.' },
  'title:backlog': { r: 'common' }, 'title:nofinish': { r: 'common' }, 'title:menu': { r: 'rare' }, 'title:npc': { r: 'common' }, 'title:boss': { r: 'epic' },
  'title:insert': { r: 'common' }, 'title:pixel': { r: 'rare' }, 'title:toaster': { r: 'rare' }, 'title:lag': { r: 'common' }, 'title:rage': { r: 'rare' },
  'title:onemore': { r: 'epic' }, 'title:pause': { r: 'common' }, 'title:pro': { r: 'common' }, 'title:kb': { r: 'rare' }, 'title:sidequest': { r: 'rare' }, 'title:checkpoint': { r: 'common' }, 'title:loading': { r: 'rare' }, 'title:achgod': { r: 'legendary' }, 'title:potato': { r: 'epic' }, 'title:save': { r: 'common' }, 'title:tutorial': { r: 'common' }, 'title:easy': { r: 'rare' },
  'title:owl': { r: 'secret', secret: 'night', hint: 'Abre Arcadia de madrugada, entre las 0 y las 5.' },
  'title:collector': { r: 'reward', ach: 'col50' }, 'title:critic': { r: 'reward', ach: 'critic' }, 'title:hunter': { r: 'reward', ach: 'hunter50' },
  'title:legend': { r: 'reward', level: 20 }, 'title:loyal': { r: 'reward', streak: 7 },
  'title:konami': { r: 'secret', secret: 'konami', hint: 'Un código muy antiguo, de los de mando con cruceta.' },
  'title:gacha': { r: 'reward', pulls: 25 }, 'title:glitch': { r: 'secret', secret: 'logo', hint: 'El logo de arriba a la izquierda esconde algo si insistes.' },
  'title:touch': { r: 'secret', secret: 'poke', hint: 'Al personaje no le gusta que le den tantos toques…' },
  'title:dj': { r: 'secret', secret: 'dj', hint: 'Escucha todas las pistas del reproductor.' },
  'title:roll': { r: 'secret', secret: 'roll', hint: 'Pídele al buscador una maniobra de piloto de nave.' },
  'title:credits': { r: 'secret', secret: 'credits', hint: 'Los créditos están donde pone la versión de Arcadia.' },
  'title:ghost': { r: 'season', season: 'halloween' }, 'title:elf': { r: 'season', season: 'xmas' },
  'nfx:neon': { r: 'common' }, 'nfx:gold': { r: 'rare' }, 'nfx:rainbow': { r: 'epic' }, 'nfx:fire': { r: 'legendary' },
  'title:snake': { r: 'secret', secret: 'snake', hint: 'Las recreativas esconden un minijuego: escribe en el buscador el nombre de un bicho que se arrastra.' },
  'nfx:glitch': { r: 'secret', secret: 'coin', hint: 'Escribe en el buscador lo que pone en todas las recreativas.' },
};

const SECRETS = {
  konami: '¡Código Konami!',
  logo: 'El logo glitcheado',
  poke: 'Toquetón',
  idle: 'Escondite en una caja',
  night: 'Búho nocturno',
  dj: 'DJ de 8 bits',
  roll: 'Tonel',
  credits: 'Créditos',
  coin: 'Insert coin',
  snake: 'Serpiente de neón',
};

const SEASONS = {
  halloween: { label: 'Halloween', icon: '🎃', test: (d) => (d.getMonth() === 9 && d.getDate() >= 24) || (d.getMonth() === 10 && d.getDate() <= 2) },
  xmas: { label: 'Navidad', icon: '🎄', test: (d) => (d.getMonth() === 11 && d.getDate() >= 15) || (d.getMonth() === 0 && d.getDate() <= 6) },
};

const LK_SLOTS = [
  { id: 'suit', label: 'TRAJES', icon: '🦖', set: () => AV_SUITS },
  { id: 'head', label: 'CABEZA', icon: '🙂', set: () => AV_HEADS },
  { id: 'eyes', label: 'OJOS', icon: '👀', set: () => AV_EYES },
  { id: 'mouth', label: 'BOCA', icon: '👄', set: () => AV_MOUTHS },
  { id: 'hat', label: 'PELO Y GORROS', icon: '🎩', set: () => AV_HATS },
  { id: 'acc', label: 'ACCESORIOS', icon: '🕶️', set: () => AV_ACCS },
  { id: 'pet', label: 'MASCOTAS', icon: '🐾', set: () => AV_PETS },
  { id: 'bgfx', label: 'FONDOS', icon: '🌌', set: () => AV_BGFX },
  { id: 'frame', label: 'MARCOS', icon: '🖼️', set: () => AV_FRAMES },
  { id: 'colors', label: 'COLORES', icon: '🎨' },
  { id: 'title', label: 'TÍTULOS', icon: '🏷️', set: () => TITLES },
  { id: 'nfx', label: 'NOMBRE', icon: '✨', set: () => NAME_FX },
];

const GACHA_PRICE = 100;

function itemLabel(slot, id) {
  const set = LK_SLOTS.find((s) => s.id === slot)?.set?.() || {};
  const v = set[id];
  return v ? v.label || v : id;
}

function cosmeticOwned(slot, id) {
  if (LK_BASE[slot]?.includes(id)) return true;
  const key = `${slot}:${id}`;
  if (!LK_ITEMS[key]) return true;
  return !!(state.settings.owned || {})[key];
}

// --- Fichas -------------------------------------------------------------------
// Lo ganado sale de tus estadísticas (así nada se cuenta dos veces) más los
// extras guardados: visitas diarias y secretos. Lo gastado se guarda aparte.
// Se guarda el máximo alcanzado: si luego quitas juegos o desmarcas logros, lo
// ya ganado no baja (y el saldo no se queda «en deuda»).
const saveEarnedMax = debounce(() => saveSettings({ coinEarnedMax: state.settings.coinEarnedMax }), 3000);
function coinsEarned() {
  const s = playerStats();
  const lv = levelFromXp(playerXp(s)).level;
  const now = Math.floor(s.totalTime / 300) + s.sessions * 2 + s.played * 5 + s.beaten * 30 + s.completed * 60 + s.gameAch * 2 + unlockedCount() * 20 + (lv - 1) * 25 + (state.settings.coinBonus || 0);
  if (now > (state.settings.coinEarnedMax || 0)) {
    state.settings.coinEarnedMax = now;
    saveEarnedMax();
  }
  return state.settings.coinEarnedMax;
}
function coinBalance() {
  return Math.max(0, coinsEarned() - (state.settings.coinSpent || 0));
}
function fmtCoins(n) {
  return n.toLocaleString('es-ES');
}

async function addBonusCoins(n) {
  await saveSettings({ coinBonus: (state.settings.coinBonus || 0) + n });
  renderProfileChip();
}

// Al ganar fichas, un «+N» sale flotando del contador de la barra.
let coinSeen = null;
function coinFloat() {
  const now = coinBalance();
  if (coinSeen != null && now > coinSeen && state.settings.coinFloatOn !== false) {
    const chip = $('#profile-chip .pc-coin');
    if (chip) {
      const r = chip.getBoundingClientRect();
      const f = h(`<div class="coin-float" style="left:${r.left + r.width / 2}px;top:${r.bottom}px">+${fmtCoins(now - coinSeen)} 🪙</div>`);
      document.body.append(f);
      setTimeout(() => f.remove(), 1800);
    }
  }
  coinSeen = now;
}

// --- Desbloqueos ---------------------------------------------------------------
const rewardQueue = [];
async function grantItems(keys, why) {
  const owned = { ...(state.settings.owned || {}) };
  const fresh = keys.filter((k) => !owned[k]);
  if (!fresh.length) return [];
  const now = new Date().toISOString();
  for (const k of fresh) owned[k] = now;
  await saveSettings({ owned });
  if (why) {
    rewardQueue.push(...fresh.map((k) => ({ k, why })));
    showRewards();
  }
  return fresh;
}

function showRewards() {
  if (!rewardQueue.length || showRewards.busy) return;
  showRewards.busy = true;
  const list = rewardQueue.splice(0, rewardQueue.length);
  const names = list.map(({ k }) => {
    const [slot, id] = k.split(':');
    return itemLabel(slot, id);
  });
  const why = [...new Set(list.map((x) => x.why))].join(' · ');
  if (state.settings.rewardToasts !== false) toast(`🎁 ${why}: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` y ${names.length - 4} más` : ''}. Míralo en la taquilla.`, 'success', 6500);
  setTimeout(() => {
    showRewards.busy = false;
    showRewards();
  }, 1200);
}

function seasonNow() {
  const d = new Date();
  return Object.keys(SEASONS).find((k) => SEASONS[k].test(d));
}

// Recompensas por nivel, logros, racha de visitas, cápsulas y temporada.
async function checkRewards() {
  watchLevel();
  const p = playerProfile();
  const have = state.settings.achievements || {};
  const season = seasonNow();
  const due = [];
  const seasonal = [];
  for (const [k, it] of Object.entries(LK_ITEMS)) {
    if ((state.settings.owned || {})[k]) continue;
    if (it.level && p.level >= it.level) due.push(k);
    if (it.ach && have[it.ach]) due.push(k);
    if (it.streak && (state.settings.visitBest || 0) >= it.streak) due.push(k);
    if (it.pulls && (state.settings.gachaPulls || 0) >= it.pulls) due.push(k);
    if (it.season && it.season === season) seasonal.push(k);
  }
  if (due.length) await grantItems(due, 'Recompensa desbloqueada');
  if (seasonal.length) await grantItems(seasonal, `${SEASONS[season].icon} Regalo de ${SEASONS[season].label}`);
}
const checkRewardsSoon = debounce(() => checkRewards().catch(() => {}), 2000);

async function unlockSecret(key) {
  const found = { ...(state.settings.secrets || {}) };
  if (found[key]) return false;
  found[key] = new Date().toISOString();
  await saveSettings({ secrets: found });
  const items = Object.entries(LK_ITEMS).filter(([, it]) => it.secret === key).map(([k]) => k);
  await grantItems(items);
  await addBonusCoins(50);
  pixelBurst(innerWidth / 2, innerHeight / 3, 90);
  sfx.start8();
  const names = items.map((k) => itemLabel(...k.split(':')));
  toast(`🤫 ¡SECRETO ENCONTRADO! «${SECRETS[key]}» · +50 🪙${names.length ? ` · ${names.join(', ')}` : ''}`, 'success', 7000);
  checkAchievementsSoon();
  if (locker.el) locker.render();
  return true;
}

// Visita diaria: fichas cada día que abres Arcadia, más si llevas racha.
async function dailyVisit() {
  const today = new Date().toDateString();
  const s = state.settings;
  if (s.lastVisit === today) return;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = y.toDateString();
  const streak = s.lastVisit === yesterday ? (s.visitStreak || 0) + 1 : 1;
  const bonus = 20 + Math.min(streak - 1, 6) * 5;
  await saveSettings({ lastVisit: today, visitStreak: streak, visitBest: Math.max(streak, s.visitBest || 0), coinBonus: (s.coinBonus || 0) + bonus });
  setTimeout(() => toast(`🪙 +${bonus} fichas por tu visita diaria${streak > 1 ? ` · racha de ${streak} días 🔥` : ''}`, 'success', 5000), 1800);
  renderProfileChip();
}

function playerTitle() {
  const t = TITLES[state.settings.playerTitle];
  return t && t.text ? t.text : '';
}
function nameFxClass() {
  const fx = state.settings.nameFx;
  return fx && fx !== 'none' && NAME_FX[fx] ? `nfx nfx-${fx}` : '';
}
// Nombre con su efecto y título para usar en cualquier sitio.
function playerNameHtml() {
  return `<span class="${nameFxClass()}" data-text="${esc(playerName())}">${esc(playerName())}</span>`;
}

function collectionCount() {
  const keys = Object.keys(LK_ITEMS);
  const owned = keys.filter((k) => (state.settings.owned || {})[k]).length;
  return { owned, total: keys.length };
}

// Tarjeta de estadísticas: colección por rareza, lo último conseguido y récords.
function collectionStatsHtml() {
  const owned = state.settings.owned || {};
  const byR = ['common', 'rare', 'epic', 'legendary', 'reward', 'season', 'secret'].map((r) => {
    const all = Object.entries(LK_ITEMS).filter(([, it]) => it.r === r);
    return { r, have: all.filter(([k]) => owned[k]).length, total: all.length };
  });
  const last = Object.entries(owned).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 8);
  const { owned: n, total } = collectionCount();
  const s = state.settings;
  return `<div class="card-box full lk-stats">
    <h3>Colección de la taquilla <small>${n} de ${total} objetos · <a href="#" data-locker>abrir la taquilla</a></small></h3>
    <div class="lks-row">
      <img class="lks-av" src="${avatarUrl()}" alt="" data-locker>
      <div class="lks-rar">${byR.map(({ r, have, total: t }) => `<div style="--rc:${RARITY[r].color}"><span>${pixelUpper(RARITY[r].label)}</span><i><em style="width:${t ? (have / t) * 100 : 0}%"></em></i><b>${have}/${t}</b></div>`).join('')}</div>
      <div class="lks-nums">
        <div><b>${fmtCoins(coinBalance())}</b><small>🪙 fichas</small></div>
        <div><b>${s.gachaPulls || 0}</b><small>🎰 cápsulas abiertas</small></div>
        <div><b>${s.questsDone || 0}</b><small>📜 misiones</small></div>
        <div><b>${Object.keys(s.secrets || {}).length}/${Object.keys(SECRETS).length}</b><small>🤫 secretos</small></div>
        <div><b>${s.visitBest || 0}</b><small>🔥 mejor racha</small></div>
        ${s.snakeHi ? `<div><b>${s.snakeHi}</b><small>🐍 récord serpiente</small></div>` : ''}
      </div>
    </div>
    ${last.length ? `<div class="lks-last"><small>LO ÚLTIMO QUE HAS CONSEGUIDO</small><div>${last.map(([k]) => {
      const [sl, id] = k.split(':');
      const it = LK_ITEMS[k];
      return `<span class="lks-it" style="--rc:${RARITY[it?.r || 'common'].color}" data-tip="${esc(itemLabel(sl, id))} · ${RARITY[it?.r || 'common'].label}">${itemPreview(sl, id)}</span>`;
    }).join('')}</div></div>` : ''}
  </div>`;
}

// --- Máquina de cápsulas ---------------------------------------------------------
const GACHA5_PRICE = 450;
// Épico asegurado: tras 9 cápsulas seguidas sin épico ni legendario, la
// siguiente solo puede traer uno de los dos (si quedan).
const GACHA_PITY = 10;
const isHighRarity = (k) => ['epic', 'legendary'].includes(LK_ITEMS[k]?.r);
function gachaRoll(exclude = new Set(), high = false) {
  let pool = Object.entries(LK_ITEMS).filter(([k, it]) => RARITY[it.r].w && !(state.settings.owned || {})[k] && !exclude.has(k));
  if (high && pool.some(([k]) => isHighRarity(k))) pool = pool.filter(([k]) => isHighRarity(k));
  if (!pool.length) return null;
  const weights = pool.map(([, it]) => RARITY[it.r].w);
  let x = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= weights[i]) <= 0) return pool[i][0];
  return pool[pool.length - 1][0];
}

function itemPreview(slot, id, cell = 4) {
  if (slot === 'title') return `<span class="lk-tt">${esc(TITLES[id]?.text || '—')}</span>`;
  if (slot === 'nfx') return `<span class="lk-nfx ${id !== 'none' ? `nfx nfx-${id}` : ''}" data-text="${esc(playerName())}">${esc(playerName())}</span>`;
  const cfg = avConfig(state.settings.avatar);
  const prev = { ...cfg, [slot]: id, frame: slot === 'frame' ? id : 'none' };
  if (slot !== 'suit' && cfg.suit !== 'none' && ['head', 'hat'].includes(slot)) prev.suit = 'none';
  return `<img src="${heroAvatarUrl(prev, cell)}" alt="">`;
}

const gacha = {
  el: null,
  busy: false,
  open() {
    if (this.el) return;
    const caps = Array.from({ length: 18 }, (_, i) => {
      const col = ['#ff4d5a', '#3dc8ff', '#ffe14a', '#3ddc97', '#c86bff', '#ff8ad8', '#ffb547'][i % 7];
      return `<i style="--c:${col};--x:${(i * 37) % 86}%;--y:${48 + ((i * 53) % 44)}%;--r:${(i * 47) % 360}deg"></i>`;
    }).join('');
    this.el = h(`<div class="gc-wrap"><div class="gc-bg"></div><div class="gc">
      <div class="gc-machine">
        <div class="gc-sign">CAPSULAS<small>ARCADIA</small></div>
        <div class="gc-dome"><div class="gc-caps">${caps}</div><div class="gc-glare"></div></div>
        <div class="gc-body">
          <div class="gc-slot"><b>${GACHA_PRICE}</b><small>FICHAS</small></div>
          <button class="gc-crank" title="Girar"><i></i></button>
          <div class="gc-tray"><div class="gc-cap"></div></div>
        </div>
      </div>
      <div class="gc-side">
        <h3>MAQUINA DE CAPSULAS</h3>
        <p>Cada cápsula trae un objeto que aún no tienes para tu personaje. Nunca repite.</p>
        <div class="gc-bal">🪙 <b></b> fichas</div>
        <div class="gc-odds">${['common', 'rare', 'epic', 'legendary'].map((r) => `<span style="--rc:${RARITY[r].color}"><i></i>${pixelUpper(RARITY[r].label)}<b>${RARITY[r].w}%</b></span>`).join('')}</div>
        <div class="gc-left"></div>
        <button class="gc-go">🎰 GIRAR · ${GACHA_PRICE} 🪙</button>
        <button class="gc-go5">×5 CAPSULAS · ${GACHA5_PRICE} 🪙 <small>-10%</small></button>
        <button class="gc-close">VOLVER</button>
      </div>
      <div class="gc-reveal hidden"></div>
    </div></div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    this.update();
    this.el.addEventListener('click', (e) => this.onClick(e));
    sfx.coin();
  },
  update() {
    $('.gc-bal b', this.el).textContent = fmtCoins(coinBalance());
    const left = Object.entries(LK_ITEMS).filter(([k, it]) => RARITY[it.r].w && !(state.settings.owned || {})[k]).length;
    const pity = GACHA_PITY - (state.settings.gachaPity || 0);
    $('.gc-left', this.el).innerHTML = left ? `Quedan ${left} objetos dentro de la máquina<br><b>${pity <= 1 ? '¡La próxima es épica o legendaria seguro!' : `Épico asegurado como mucho en ${pity} cápsulas`}</b>` : '¡Has vaciado la máquina! Lo tienes todo.';
    $('.gc-go', this.el).disabled = !left;
    $('.gc-go5', this.el).disabled = left < 5;
    if (locker.el) locker.renderSide();
  },
  close() {
    if (!this.el || this.busy) return;
    const el = this.el;
    this.el = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
    sfx.back();
    locker.render();
  },
  async onClick(e) {
    const t = e.target;
    if (t.closest('.gc-close') || t.classList.contains('gc-bg')) return this.close();
    if (t.closest('.gc-go5') || t.closest('[data-gc-again5]')) return this.pull(5);
    if (t.closest('.gc-go') || t.closest('.gc-crank') || t.closest('[data-gc-again]')) return this.pull();
    const eq = t.closest('[data-gc-equip]');
    if (eq) {
      await locker.equip(...eq.dataset.gcEquip.split(':'));
      sfx.select();
      if (eq.classList.contains('gc-mini')) {
        $$('.gc-mini', this.el).forEach((m) => m.classList.toggle('on', m === eq));
        return;
      }
      eq.textContent = '✔ EQUIPADO';
      eq.disabled = true;
      return;
    }
    if (t.closest('[data-gc-ok]')) {
      $('.gc-reveal', this.el).classList.add('hidden');
      $('.gc-cap', this.el).className = 'gc-cap';
    }
  },
  async pull(n = 1) {
    if (this.busy) return;
    const root = this.el;
    const price = n === 5 ? GACHA5_PRICE : GACHA_PRICE;
    if (coinBalance() < price) {
      root.querySelector('.gc').classList.remove('nope');
      void root.offsetWidth;
      root.querySelector('.gc').classList.add('nope');
      sfx.error();
      return toast(`Te faltan ${price - coinBalance()} fichas. Juega, desbloquea logros o vuelve mañana.`, 'info', 4500);
    }
    const keys = [];
    let pity = state.settings.gachaPity || 0;
    for (let i = 0; i < n; i++) {
      const k = gachaRoll(new Set(keys), pity >= GACHA_PITY - 1);
      if (!k) continue;
      keys.push(k);
      pity = isHighRarity(k) ? 0 : pity + 1;
    }
    if (keys.length < n) {
      sfx.error();
      return toast(keys.length ? `Solo quedan ${keys.length} objetos en la máquina: abre las cápsulas de una en una.` : '¡Has vaciado la máquina! Ya lo tienes todo.', 'info', 4000);
    }
    await saveSettings({ gachaPity: pity });
    this.busy = true;
    try {
      await this.spin(keys, n, price);
    } finally {
      this.busy = false;
    }
    checkRewardsSoon();
  },

  async spin(keys, n, price) {
    const root = this.el;
    const key = keys[0];
    $('.gc-reveal', root).classList.add('hidden');
    await saveSettings({ coinSpent: (state.settings.coinSpent || 0) + price, gachaPulls: (state.settings.gachaPulls || 0) + n });
    await grantItems(keys);
    this.update();
    renderProfileChip();
    // En la tirada múltiple manda la mejor rareza.
    const order = ['common', 'rare', 'epic', 'legendary'];
    const best = keys.reduce((a, k) => (order.indexOf(LK_ITEMS[k].r) > order.indexOf(LK_ITEMS[a].r) ? k : a), key);
    const it = LK_ITEMS[best];
    const rar = RARITY[it.r];
    sfx.coin();
    if (state.settings.gachaAnim !== false) {
      root.classList.add('turning');
      [0, 1, 2, 3, 4, 5].forEach((i) => setTimeout(() => sfx.blip(300 + i * 60, 0.05), 250 + i * 120));
      await new Promise((r) => setTimeout(r, 1200));
      root.classList.remove('turning');
      const cap = $('.gc-cap', root);
      cap.style.setProperty('--cc', rar.color);
      cap.className = 'gc-cap drop';
      sfx.blip(220, 0.12);
      await new Promise((r) => setTimeout(r, 750));
    }
    const [slot, id] = key.split(':');
    const slotLabel = LK_SLOTS.find((s) => s.id === slot)?.label || '';
    const rev = $('.gc-reveal', root);
    rev.style.setProperty('--rc', rar.color);
    if (n > 1) {
      rev.innerHTML = `<div class="gc-card multi ${it.r}">
        <small>¡${n} OBJETOS NUEVOS!</small>
        <div class="gc-multi">${keys.map((k, i) => {
          const [s, d] = k.split(':');
          const rr = RARITY[LK_ITEMS[k].r];
          return `<button class="gc-mini" data-gc-equip="${k}" style="--rc:${rr.color};--i:${i}" title="Pulsa para equipar"><span>${itemPreview(s, d, 4)}</span><b>${esc(pixelUpper(itemLabel(s, d)))}</b><em>${pixelUpper(rr.label)}</em></button>`;
        }).join('')}</div>
        <span>Pulsa uno para ponértelo</span>
        <div class="gc-btns"><button data-gc-again5>OTRAS 5 · ${GACHA5_PRICE} 🪙</button><button data-gc-ok>VALE</button></div>
      </div>`;
    } else rev.innerHTML = `<div class="gc-card ${it.r}">
        <div class="gc-halves"><i></i><i></i></div>
        <small>¡NUEVO! · ${pixelUpper(rar.label)}</small>
        <div class="gc-prev">${itemPreview(slot, id, 8)}</div>
        <b>${esc(pixelUpper(itemLabel(slot, id)))}</b><span>${esc(slotLabel)}</span>
        <div class="gc-btns"><button data-gc-equip="${key}">EQUIPAR</button><button data-gc-again>OTRA · ${GACHA_PRICE} 🪙</button><button data-gc-ok>VALE</button></div>
      </div>`;
    rev.classList.remove('hidden');
    const r = rev.getBoundingClientRect();
    pixelBurst(r.left + r.width / 2, r.top + r.height / 2, it.r === 'legendary' ? 160 : it.r === 'epic' ? 110 : 60);
    if (it.r === 'epic' || it.r === 'legendary') sfx.fanfare();
    else sfx.select();
  },
};

// --- Taquilla ---------------------------------------------------------------------
const POKE_LINES = ['¡Eh!', '¡Ay!', 'Pulsa START', '¿Jugamos?', 'Hmm…', '¡Que me mareo!', '¡Para ya!', 'Insert coin', '¡Cosquillas!', '…zzz', 'GG', '¿Otra partida?'];

const locker = {
  el: null,
  slot: 'suit',
  pokes: 0,

  open(slot) {
    if (this.el) return;
    if (slot) this.slot = slot;
    this.el = h(`<div class="lk-wrap"><div class="lk-bg"></div><div class="lk">
      <aside class="lk-side"></aside>
      <section class="lk-main"><nav class="lk-tabs"></nav><div class="lk-grid"></div></section>
      <button class="lk-x" title="Cerrar (Esc)">✕</button>
    </div></div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    this.render();
    this.el.addEventListener('click', (e) => this.onClick(e));
    this._key = (e) => {
      if (gacha.el) {
        if (e.key === 'Escape') gacha.close();
        e.stopPropagation();
        return;
      }
      if (e.key === 'Escape') this.close();
      else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) this.moveFocus(e.key);
      else if (e.key === 'Tab') {
        const i = LK_SLOTS.findIndex((s) => s.id === this.slot);
        this.slot = LK_SLOTS[(i + (e.shiftKey ? -1 : 1) + LK_SLOTS.length) % LK_SLOTS.length].id;
        sfx.tab();
        this.render();
      } else {
        // Enter y Espacio siguen pulsando el botón con el foco.
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener('keydown', this._key, true);
    sfx.select();
    // Parpadeo: cada pocos segundos se cambia un instante por el mismo personaje con los ojos cerrados.
    this._blink = setInterval(() => this.blink(), 3600);
  },

  // Flechas: se mueve entre los objetos de la pestaña; Enter los equipa.
  moveFocus(key) {
    const items = $$('.lk-item, .lk-crow .op-sw', this.el);
    if (!items.length) return;
    const cur = items.indexOf(document.activeElement);
    if (cur < 0) return items[0].focus();
    const r = items[cur].getBoundingClientRect();
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    let best = null;
    let score = Infinity;
    for (const it of items) {
      if (it === items[cur]) continue;
      const b = it.getBoundingClientRect();
      const x = b.left + b.width / 2 - (r.left + r.width / 2);
      const y = b.top + b.height / 2 - (r.top + r.height / 2);
      const along = x * dx + y * dy;
      if (along <= 2) continue;
      const s = along + Math.abs(dx ? y : x) * 3;
      if (s < score) (score = s), (best = it);
    }
    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest' });
      sfx.move();
    }
  },

  blink() {
    const img = this.el && $('.lk-hero', this.el);
    const cfg = avConfig(state.settings.avatar);
    if (!img || state.settings.avatarMode === 'invader' || (cfg.suit !== 'none' && !AV_SUITS[cfg.suit]?.hole) || ['sleepy', 'visor', 'shades'].includes(cfg.eyes) || document.hidden) return;
    const open = img.src;
    img.src = heroAvatarUrl({ ...cfg, eyes: 'sleepy' });
    setTimeout(() => {
      if (img.isConnected && img.src !== open) img.src = avatarUrl();
    }, 150);
  },

  close() {
    if (!this.el) return;
    document.removeEventListener('keydown', this._key, true);
    clearInterval(this._blink);
    const el = this.el;
    this.el = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
    sfx.back();
    refresh();
  },

  render() {
    if (!this.el) return;
    this.renderSide();
    $('.lk-tabs', this.el).innerHTML = LK_SLOTS.map((s) => {
      const set = s.set?.();
      const all = set ? Object.keys(set) : [];
      const own = all.filter((id) => cosmeticOwned(s.id, id)).length;
      const fresh = all.some((id) => this.isNew(s.id, id));
      return `<button class="${s.id === this.slot ? 'on' : ''}" data-lk-slot="${s.id}"><span>${s.icon}</span>${pixelUpper(s.label)}${set ? `<small>${own}/${all.length}</small>` : ''}${fresh ? '<em class="lk-dot"></em>' : ''}</button>`;
    }).join('');
    const grid = $('.lk-grid', this.el);
    const top = grid.scrollTop;
    grid.innerHTML = this.slot === 'colors' ? this.colorsHtml() : this.itemsHtml();
    grid.scrollTop = top;
  },

  isNew(slot, id) {
    const when = (state.settings.owned || {})[`${slot}:${id}`];
    return when && !(state.settings.seenItems || {})[`${slot}:${id}`];
  },

  current(slot) {
    if (slot === 'title') return state.settings.playerTitle || 'none';
    if (slot === 'nfx') return state.settings.nameFx || 'none';
    return String(avConfig(state.settings.avatar)[slot]);
  },

  renderSide() {
    const p = playerProfile();
    const { owned, total } = collectionCount();
    const found = Object.keys(state.settings.secrets || {}).length;
    const title = playerTitle();
    $('.lk-side', this.el).innerHTML = `
      <div class="lk-head">TAQUILLA</div>
      <div class="lk-stage ${state.settings.avatarAnim === false ? '' : 'anim'}">
        <div class="lk-spot"></div>
        <img class="lk-hero" src="${avatarUrl()}" alt="" title="¿Le das un toque?">
        <div class="lk-shadow"></div>
        <div class="lk-bubble hidden"></div>
      </div>
      <div class="lk-name">${playerNameHtml()}</div>
      <div class="lk-title">${title ? `«${esc(title)}»` : '<span class="muted">Sin título</span>'}</div>
      <div class="lk-lv">NV ${p.level} · ${esc(p.rank)}</div>
      <div class="lk-coins"><span>🪙</span><b>${fmtCoins(coinBalance())}</b><small>FICHAS</small></div>
      <button class="lk-gacha">🎰 MAQUINA DE CAPSULAS<small>${GACHA_PRICE} fichas por tirada</small></button>
      <div class="lk-col"><div><small>COLECCION</small><b>${owned}/${total}</b></div><i><em style="width:${(owned / total) * 100}%"></em></i></div>
      <div class="lk-sec">🤫 Secretos: <b>${found}/${Object.keys(SECRETS).length}</b></div>
      <div class="lk-outfits"><small>CONJUNTOS GUARDADOS</small><div>${[0, 1, 2].map((i) => {
        const o = (state.settings.outfits || [])[i];
        return `<div class="lk-of">${o ? `<button class="lk-of-img" data-lk-outfit="${i}" title="Ponerte este conjunto"><img src="${heroAvatarUrl(o.avatar, 4)}" alt=""></button>` : `<span class="lk-of-img blank">${i + 1}</span>`}<button class="lk-of-save" data-lk-save="${i}" title="Guardar aquí lo que llevas puesto">💾</button></div>`;
      }).join('')}</div></div>
      <div class="lk-btns"><button data-lk-random>🎲 AL AZAR</button><button data-lk-reset>↺ POR DEFECTO</button></div>
      <button class="lk-png" data-lk-png title="Guarda tu personaje en grande, por ejemplo para usarlo de foto de perfil">📷 GUARDAR IMAGEN</button>`;
  },

  itemsHtml() {
    const slot = LK_SLOTS.find((s) => s.id === this.slot);
    const set = slot.set();
    const cur = this.current(slot.id);
    const seen = { ...(state.settings.seenItems || {}) };
    let changed = false;
    const items = Object.keys(set)
      .map((id) => {
        const key = `${slot.id}:${id}`;
        const it = LK_ITEMS[key];
        const own = cosmeticOwned(slot.id, id);
        const rar = it ? RARITY[it.r] : null;
        const fresh = this.isNew(slot.id, id);
        if (fresh) {
          seen[key] = 1;
          changed = true;
        }
        let how = '';
        if (it && !own) {
          if (rar.w) how = 'En la máquina de cápsulas';
          else if (it.level) how = `Llega al nivel ${it.level}`;
          else if (it.ach) how = `Logro «${ACHIEVEMENTS.find((a) => a.id === it.ach)?.name || it.ach}»`;
          else if (it.streak) how = `Abre Arcadia ${it.streak} días seguidos`;
          else if (it.pulls) how = `Abre ${it.pulls} cápsulas`;
          else if (it.season) how = `Solo en ${SEASONS[it.season].label} ${SEASONS[it.season].icon}`;
          else if (it.secret) how = it.hint;
        }
        return { id, own, rar, how, fresh, order: own ? 0 : 1 };
      })
      .sort((a, b) => a.order - b.order);
    if (changed) saveSettings({ seenItems: seen });
    const intro = {
      suit: 'Los trajes tapan la cabeza y el pelo. Algunos dejan ver tu cara (con tus ojos y tu boca).',
      title: 'Sale bajo tu nombre en el inicio, las estadísticas y la sala arcade.',
      nfx: 'Cómo se ve tu nombre en el inicio, la taquilla y las estadísticas.',
      pet: 'Te acompaña en la esquina del retrato.',
    }[slot.id];
    return `${intro ? `<p class="lk-intro">${intro}</p>` : ''}<div class="lk-items ${slot.id === 'title' || slot.id === 'nfx' ? 'wide' : ''}">${items
      .map(({ id, own, rar, how, fresh }) => `<button class="lk-item ${own ? '' : 'locked'} ${cur === id ? 'on' : ''}" ${own ? `data-lk-equip="${slot.id}:${id}"` : `data-tip="${esc(how)}"`} style="${rar ? `--rc:${rar.color}` : ''}">
          <span class="lk-prev">${itemPreview(slot.id, id)}</span>
          <b>${own ? esc(pixelUpper(itemLabel(slot.id, id))) : '???'}</b>
          ${rar ? `<small class="lk-rar">${pixelUpper(rar.label)}</small>` : ''}
          ${!own ? `<em class="lk-how">🔒 ${esc(how)}</em>` : ''}
          ${fresh ? '<i class="lk-new">NUEVO</i>' : ''}
        </button>`)
      .join('')}</div>`;
  },

  colorsHtml() {
    const cfg = avConfig(state.settings.avatar);
    const row = (label, part, colors) => `<div class="lk-crow"><b>${label}</b><div class="av-colors">${colors
      .map((c, i) => {
        const val = part === 'bg' ? c : i;
        const bg = c === 'accent' ? 'var(--accent)' : c;
        return `<button class="op-sw ${String(cfg[part]) === String(val) ? 'on' : ''}" data-lk-color="${part}:${val}" style="background:${bg}">${c === 'accent' ? '<span>AUTO</span>' : ''}</button>`;
      })
      .join('')}</div></div>`;
    return `<p class="lk-intro">Los colores son gratis: combínalos como quieras.</p>
      ${row('Piel', 'skin', AV_SKINS)}${row('Ropa', 'shirt', AV_CLOTH)}${row('Pelo y gorro', 'hatc', AV_CLOTH)}${row('Fondo', 'bg', AV_BGS)}`;
  },

  async equip(slot, id) {
    if (!cosmeticOwned(slot, id)) return;
    markDay('dress');
    if (slot === 'title') await saveSettings({ playerTitle: id });
    else if (slot === 'nfx') await saveSettings({ nameFx: id });
    else {
      const cfg = avConfig(state.settings.avatar);
      cfg[slot] = ['skin', 'shirt', 'hatc'].includes(slot) ? +id : id;
      // Ponerse una cabeza o un gorro quita el traje (si no, no se vería).
      if ((slot === 'head' || slot === 'hat') && cfg.suit !== 'none') cfg.suit = 'none';
      await saveSettings({ avatar: cfg, avatarMode: 'hero' });
    }
    renderProfileChip();
    if (this.el) {
      this.render();
      this.react();
    }
  },

  // Al ponerse algo, el personaje da un saltito y opina.
  react() {
    const img = $('.lk-hero', this.el);
    const bubble = $('.lk-bubble', this.el);
    if (!img || !bubble) return;
    img.classList.remove('boing');
    void img.offsetWidth;
    img.classList.add('boing');
    const lines = ['¡Me encanta!', '¡Qué estilo!', 'Mmm… ¿seguro?', '¡Así sí!', '¡Guapísimo!', 'Me queda bien, ¿no?', '¡A la moda!', '¡Nivel de fachero: 100!'];
    bubble.textContent = lines[Math.floor(Math.random() * lines.length)];
    bubble.classList.remove('hidden');
    clearTimeout(this._bub);
    this._bub = setTimeout(() => bubble.classList.add('hidden'), 1300);
  },

  poke() {
    const img = $('.lk-hero', this.el);
    const bubble = $('.lk-bubble', this.el);
    if (!img) return;
    img.classList.remove('boing');
    void img.offsetWidth;
    img.classList.add('boing');
    this.pokes++;
    bubble.textContent = this.pokes >= 12 ? '¡¡BASTA YA!!' : POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)];
    bubble.classList.remove('hidden');
    clearTimeout(this._bub);
    this._bub = setTimeout(() => bubble.classList.add('hidden'), 1400);
    sfx.blip(500 + Math.random() * 500, 0.06);
    if (this.pokes >= 15) unlockSecret('poke');
  },

  async onClick(e) {
    const t = e.target;
    if (t.closest('.lk-x') || t.classList.contains('lk-bg')) return this.close();
    if (t.closest('.lk-hero')) return this.poke();
    if (t.closest('.lk-gacha')) return gacha.open();
    const tab = t.closest('[data-lk-slot]');
    if (tab) {
      this.slot = tab.dataset.lkSlot;
      sfx.tab();
      $('.lk-grid', this.el).scrollTop = 0;
      return this.render();
    }
    const eq = t.closest('[data-lk-equip]');
    if (eq) {
      sfx.blip(990, 0.04);
      return this.equip(...eq.dataset.lkEquip.split(':'));
    }
    const col = t.closest('[data-lk-color]');
    if (col) {
      const [part, val] = col.dataset.lkColor.split(':');
      const cfg = avConfig(state.settings.avatar);
      cfg[part] = part === 'bg' ? val : +val;
      sfx.blip(880, 0.04);
      await saveSettings({ avatar: cfg, avatarMode: 'hero' });
      renderProfileChip();
      return this.render();
    }
    if (t.closest('[data-lk-png]')) {
      const a = document.createElement('a');
      a.href = state.settings.avatarMode === 'invader' ? avatarUrl(state.settings.avatarSeed || 'arcadia', 32) : heroAvatarUrl(state.settings.avatar, 32);
      a.download = `${playerName().replace(/[^\w-]+/g, '_') || 'jugador'}-arcadia.png`;
      a.click();
      sfx.coin();
      return;
    }
    const sv = t.closest('[data-lk-save]');
    if (sv) {
      const list = [...(state.settings.outfits || [null, null, null])];
      list[+sv.dataset.lkSave] = { avatar: avConfig(state.settings.avatar), title: state.settings.playerTitle || 'none', nfx: state.settings.nameFx || 'none' };
      await saveSettings({ outfits: list });
      sfx.coin();
      toast('💾 Conjunto guardado', 'success', 1800);
      return this.renderSide();
    }
    const of = t.closest('[data-lk-outfit]');
    if (of) {
      const o = (state.settings.outfits || [])[+of.dataset.lkOutfit];
      if (!o) return;
      await saveSettings({ avatar: { ...o.avatar }, avatarMode: 'hero', playerTitle: o.title, nameFx: o.nfx });
      markDay('dress');
      renderProfileChip();
      this.render();
      return this.react();
    }
    if (t.closest('[data-lk-random]')) {
      sfx.blip(520, 0.05);
      await saveSettings({ avatar: randomHero(), avatarMode: 'hero' });
      renderProfileChip();
      return this.render();
    }
    if (t.closest('[data-lk-reset]')) {
      sfx.back();
      await saveSettings({ avatar: { ...AV_DEFAULT }, avatarMode: 'hero' });
      renderProfileChip();
      return this.render();
    }
    if (t.closest('.lk-item.locked')) sfx.error();
  },
};

// --- Secretos repartidos por la app ------------------------------------------------
(function bindSecrets() {
  // Siete clics seguidos en el logo: la app «se rompe» un momento.
  let logoClicks = 0;
  let logoTimer = null;
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#titlebar .brand')) return;
    logoClicks++;
    clearTimeout(logoTimer);
    logoTimer = setTimeout(() => (logoClicks = 0), 1200);
    sfx.blip(300 + logoClicks * 90, 0.04);
    if (logoClicks >= 7) {
      logoClicks = 0;
      document.body.classList.add('glitching');
      setTimeout(() => document.body.classList.remove('glitching'), 1300);
      setTimeout(() => unlockSecret('logo'), 1300);
    }
  });

  // Palabras mágicas en el buscador.
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'search') return;
    const q = e.target.value.trim().toLowerCase();
    if (q === 'insert coin') {
      sfx.coin();
      unlockSecret('coin');
    }
    // Palabras divertidas sin premio: solo por el detalle.
    const fun = {
      '42': ['info', 'La respuesta a la vida, el universo y todo lo demás. Ahora solo falta la pregunta.'],
      xyzzy: ['info', 'Nada ocurre.'],
      hola: ['success', `¡Hola, ${playerName()}! 👋 ¿A qué jugamos hoy?`],
      gg: ['success', 'GG WP 🤝'],
      'game over': ['info', '¿Continue? 10… 9… 8…'],
    }[q];
    if (fun) toast(fun[1], fun[0], 4000);
    if (q === 'matrix' || q === 'fiesta' || q === 'party') {
      const cls = q === 'matrix' ? 'matrix-mode' : 'party-mode';
      document.body.classList.add(cls);
      if (cls === 'party-mode') {
        sfx.start8();
        [0, 400, 800, 1200].forEach((t) => setTimeout(() => pixelBurst(Math.random() * innerWidth, Math.random() * innerHeight * 0.6, 60), t));
      }
      setTimeout(() => document.body.classList.remove(cls), 6000);
    }
    if (q === 'serpiente' || q === 'snake') {
      e.target.value = '';
      e.target.dispatchEvent(new Event('input', { bubbles: true }));
      e.target.blur();
      unlockSecret('snake');
      return snakeGame.open();
    }
    if (q === 'do a barrel roll' || q === 'haz un tonel' || q === 'barrel roll') {
      document.body.classList.remove('barrel');
      void document.body.offsetWidth;
      document.body.classList.add('barrel');
      setTimeout(() => document.body.classList.remove('barrel'), 1600);
      unlockSecret('roll');
    }
  });

  // Quedarse quieto tres minutos en el launcher.
  let idleTimer = null;
  const resetIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (document.hidden || document.body.classList.contains('gaming') || arcadeMode.active || consoleMode.active) return resetIdle();
      if ((state.settings.secrets || {}).idle) return;
      const box = h('<div class="idle-box"><img alt=""><span>…</span></div>');
      $('img', box).src = heroAvatarUrl({ ...avConfig(state.settings.avatar), suit: 'box', pet: 'none' }, 6);
      document.body.append(box);
      setTimeout(() => box.remove(), 5200);
      unlockSecret('idle');
    }, 180000);
  };
  for (const ev of ['pointermove', 'keydown', 'wheel', 'pointerdown']) document.addEventListener(ev, resetIdle, { passive: true });
  resetIdle();

  // Madrugada: también si Arcadia ya estaba abierta al pasar la medianoche.
  setInterval(() => {
    if (new Date().getHours() < 5 && !document.hidden && !document.body.classList.contains('gaming')) unlockSecret('night');
  }, 600000);

  // Escuchar todas las pistas.
  music.on(() => {
    if (!music.playing) return;
    const heard = { ...(state.settings.heardTracks || {}) };
    if (heard[music.track.id]) return;
    heard[music.track.id] = 1;
    saveSettings({ heardTracks: heard }).then(() => {
      if (MUSIC_TRACKS.every((t) => heard[t.id])) unlockSecret('dj');
    });
  });
})();

// Créditos (secreto): pantalla con texto que sube, como al final de un juego.
function showCredits() {
  const lines = [
    ['ARCADIA', 'big'], ['', ''], ['DIRECCIÓN', 'h'], [playerName(), ''], ['', ''], ['PROGRAMACIÓN NOCTURNA', 'h'], ['Un montón de café', ''], ['y algún bug que se convirtió en feature', ''], ['', ''],
    ['MÚSICA', 'h'], ['Osciladores cuadrados de segunda mano', ''], ['', ''], ['PRUEBAS', 'h'], ['Un gato que pisó el teclado', ''], ['', ''],
    ['AGRADECIMIENTOS', 'h'], ['A todos los juegos de tu biblioteca', ''], ['(sí, también a los que no has estrenado)', ''], ['', ''], ['', ''], ['GRACIAS POR JUGAR', 'big'], ['', ''], ['PRESS ESC', 'blink'],
  ];
  const el = h(`<div class="credits"><div class="cr-roll">${lines.map(([t, c]) => `<p class="${c}">${esc(c && c !== 'blink' ? pixelUpper(t) : t) || '&nbsp;'}</p>`).join('')}</div></div>`);
  document.body.append(el);
  const close = () => {
    el.remove();
    document.removeEventListener('keydown', key, true);
  };
  const key = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  document.addEventListener('keydown', key, true);
  el.addEventListener('click', close);
  setTimeout(close, 26000);
  unlockSecret('credits');
}
