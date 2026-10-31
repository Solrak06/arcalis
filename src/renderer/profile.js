// Perfil de jugador: nivel, experiencia y logros que se desbloquean jugando.

const RANKS = [
  [1, 'NOVATO'],
  [3, 'APRENDIZ'],
  [6, 'CRACK'],
  [10, 'VETERANO'],
  [15, 'MAESTRO'],
  [22, 'LEYENDA'],
  [30, 'DIOS ARCADE'],
];

// Resumen de la actividad que usan el nivel y los logros.
function playerStats() {
  const games = state.games;
  const sessions = state.sessions;
  const played = games.filter((g) => g.playtime > 0 || g.playCount > 0);
  const days = new Set(sessions.map((s) => new Date(s.start).toDateString()));
  let streak = 0;
  // Racha más larga de días seguidos con alguna sesión.
  const sorted = [...days].map((d) => new Date(d).getTime()).sort((a, b) => a - b);
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i && Math.round((sorted[i] - sorted[i - 1]) / 86400000) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
  }
  return {
    games: games.length,
    played: played.length,
    totalTime: games.reduce((n, g) => n + (g.playtime || 0), 0),
    maxGameTime: Math.max(0, ...games.map((g) => g.playtime || 0)),
    longestSession: Math.max(0, ...sessions.map((s) => s.seconds || 0)),
    nightOwl: sessions.some((s) => {
      const h = new Date(s.start).getHours();
      return h >= 2 && h < 5;
    }),
    rated: games.filter((g) => g.userScore != null).length,
    favs: games.filter((g) => g.favorite).length,
    beaten: games.filter((g) => g.status === 'beaten' || g.status === 'completed').length,
    completed: games.filter((g) => g.status === 'completed').length,
    genres: new Set(played.flatMap((g) => g.genres)).size,
    sessions: sessions.length,
    streak,
    gameAch: games.reduce((n, g) => n + Object.keys(g.achUnlocked || {}).length, 0),
    perfect: games.filter((g) => g.achTotal && Object.keys(g.achUnlocked || {}).length >= g.achTotal).length,
    secrets: Object.keys(state.settings.secrets || {}).length,
    items: Object.keys(state.settings.owned || {}).length,
    pulls: state.settings.gachaPulls || 0,
    quests: state.settings.questsDone || 0,
  };
}

const ACHIEVEMENTS = [
  { id: 'first', tier: 'bronze', icon: '🪙', name: 'Primera moneda', desc: 'Juega tu primera partida desde Arcalis', test: (s) => s.sessions >= 1 },
  { id: 'col10', tier: 'bronze', icon: '📦', name: 'Coleccionista', desc: 'Ten 10 juegos en la biblioteca', test: (s) => s.games >= 10 },
  { id: 'col25', tier: 'silver', icon: '🗃️', name: 'Gran colección', desc: 'Ten 25 juegos en la biblioteca', test: (s) => s.games >= 25 },
  { id: 'col50', tier: 'gold', icon: '🏛️', name: 'Museo del videojuego', desc: 'Ten 50 juegos en la biblioteca', test: (s) => s.games >= 50 },
  { id: 'h10', tier: 'bronze', icon: '⏱️', name: 'Calentando', desc: 'Juega 10 horas en total', test: (s) => s.totalTime >= 36000 },
  { id: 'h50', tier: 'silver', icon: '🔥', name: 'Viciado', desc: 'Juega 50 horas en total', test: (s) => s.totalTime >= 180000 },
  { id: 'h100', tier: 'gold', icon: '💯', name: 'Centurión', desc: 'Juega 100 horas en total', test: (s) => s.totalTime >= 360000 },
  { id: 'obsess', tier: 'silver', icon: '🌀', name: 'Obsesión', desc: 'Pasa 20 horas en un mismo juego', test: (s) => s.maxGameTime >= 72000 },
  { id: 'marathon', tier: 'silver', icon: '🏃', name: 'Maratón', desc: 'Juega una sesión de 3 horas seguidas', test: (s) => s.longestSession >= 10800 },
  { id: 'owl', tier: 'silver', icon: '🦉', name: 'Noctámbulo', desc: 'Empieza a jugar entre las 2 y las 5 de la madrugada', test: (s) => s.nightOwl },
  { id: 'streak', tier: 'bronze', icon: '📅', name: 'En racha', desc: 'Juega 3 días seguidos', test: (s) => s.streak >= 3 },
  { id: 'streak7', tier: 'silver', icon: '🗓️', name: 'Semana perfecta', desc: 'Juega 7 días seguidos', test: (s) => s.streak >= 7 },
  { id: 'critic', tier: 'bronze', icon: '⭐', name: 'Crítico', desc: 'Puntúa 10 juegos', test: (s) => s.rated >= 10 },
  { id: 'fav', tier: 'bronze', icon: '❤️', name: 'Corazoncito', desc: 'Marca 5 juegos como favoritos', test: (s) => s.favs >= 5 },
  { id: 'beaten', tier: 'bronze', icon: '🏁', name: 'Fin del juego', desc: 'Marca un juego como pasado', test: (s) => s.beaten >= 1 },
  { id: 'beaten10', tier: 'silver', icon: '🏆', name: 'Matajuegos', desc: 'Pasa 10 juegos', test: (s) => s.beaten >= 10 },
  { id: 'completed', tier: 'silver', icon: '👑', name: '100%', desc: 'Completa un juego al 100%', test: (s) => s.completed >= 1 },
  { id: 'variety', tier: 'bronze', icon: '🎨', name: 'De todo un poco', desc: 'Juega a 5 géneros distintos', test: (s) => s.genres >= 5 },
  { id: 'konami', tier: 'plat', icon: '🎮', name: 'Código secreto', desc: '↑↑↓↓←→←→ B A', test: () => !!state.settings.konami },
  { id: 'explorer', tier: 'bronze', icon: '🧭', name: 'Explorador', desc: 'Estrena 10 juegos distintos', test: (s) => s.played >= 10 },
  { id: 'explorer25', tier: 'silver', icon: '🗺️', name: 'Trotamundos', desc: 'Estrena 25 juegos distintos', test: (s) => s.played >= 25 },
  { id: 'col100', tier: 'gold', icon: '🏰', name: 'Archivo infinito', desc: 'Ten 100 juegos en la biblioteca', test: (s) => s.games >= 100 },
  { id: 'h250', tier: 'gold', icon: '🌋', name: 'Sin vida social', desc: 'Juega 250 horas en total', test: (s) => s.totalTime >= 900000 },
  { id: 'h500', tier: 'plat', icon: '🌌', name: 'Leyenda viviente', desc: 'Juega 500 horas en total', test: (s) => s.totalTime >= 1800000 },
  { id: 'obsess50', tier: 'gold', icon: '🧿', name: 'Monotema', desc: 'Pasa 50 horas en un mismo juego', test: (s) => s.maxGameTime >= 180000 },
  { id: 'marathon6', tier: 'gold', icon: '🥵', name: 'Ultramaratón', desc: 'Juega una sesión de 6 horas seguidas', test: (s) => s.longestSession >= 21600 },
  { id: 'streak30', tier: 'plat', icon: '⛓️', name: 'Rutina de hierro', desc: 'Juega 30 días seguidos', test: (s) => s.streak >= 30 },
  { id: 'critic25', tier: 'silver', icon: '📝', name: 'Crítico profesional', desc: 'Puntúa 25 juegos', test: (s) => s.rated >= 25 },
  { id: 'fav15', tier: 'silver', icon: '💖', name: 'Lista VIP', desc: 'Marca 15 juegos como favoritos', test: (s) => s.favs >= 15 },
  { id: 'beaten25', tier: 'gold', icon: '⚔️', name: 'Exterminador', desc: 'Pasa 25 juegos', test: (s) => s.beaten >= 25 },
  { id: 'completed5', tier: 'gold', icon: '💎', name: 'Perfeccionista', desc: 'Completa 5 juegos al 100%', test: (s) => s.completed >= 5 },
  { id: 'variety10', tier: 'silver', icon: '🌈', name: 'Todoterreno', desc: 'Juega a 10 géneros distintos', test: (s) => s.genres >= 10 },
  { id: 'sessions100', tier: 'silver', icon: '🎟️', name: 'Cliente habitual', desc: 'Juega 100 partidas desde Arcalis', test: (s) => s.sessions >= 100 },
  { id: 'hunter10', tier: 'bronze', icon: '🎯', name: 'Cazador de logros', desc: 'Consigue 10 logros de tus juegos', test: (s) => s.gameAch >= 10 },
  { id: 'hunter50', tier: 'silver', icon: '🏹', name: 'Coleccionista de trofeos', desc: 'Consigue 50 logros de tus juegos', test: (s) => s.gameAch >= 50 },
  { id: 'hunter250', tier: 'gold', icon: '🐉', name: 'Leyenda de los logros', desc: 'Consigue 250 logros de tus juegos', test: (s) => s.gameAch >= 250 },
  { id: 'perfect1', tier: 'gold', icon: '🌟', name: 'Platino', desc: 'Consigue todos los logros de un juego', test: (s) => s.perfect >= 1 },
  { id: 'perfect5', tier: 'plat', icon: '🎖️', name: 'Vitrina de platinos', desc: 'Consigue todos los logros de 5 juegos', test: (s) => s.perfect >= 5 },
  { id: 'sessions500', tier: 'gold', icon: '🎰', name: 'Inquilino de la sala', desc: 'Juega 500 partidas desde Arcalis', test: (s) => s.sessions >= 500 },
  { id: 'quests10', tier: 'silver', icon: '📜', name: 'Mercenario', desc: 'Completa 10 misiones diarias', test: (s) => s.quests >= 10 },
  { id: 'quests50', tier: 'gold', icon: '🗡️', name: 'Héroe del tablón', desc: 'Completa 50 misiones diarias', test: (s) => s.quests >= 50 },
  { id: 'gacha1', tier: 'bronze', icon: '🥚', name: 'Primera tirada', desc: 'Juega una tirada en las tragaperras de la taquilla', test: (s) => s.pulls >= 1 },
  { id: 'gacha10', tier: 'silver', icon: '🎰', name: 'Palanca caliente', desc: 'Juega 10 tiradas en las tragaperras', test: (s) => s.pulls >= 10 },
  { id: 'items25', tier: 'silver', icon: '🧥', name: 'Armario lleno', desc: 'Consigue 25 objetos para tu personaje', test: (s) => s.items >= 25 },
  { id: 'items60', tier: 'gold', icon: '👑', name: 'Fondo de armario', desc: 'Consigue 60 objetos para tu personaje', test: (s) => s.items >= 60 },
  { id: 'secret1', tier: 'bronze', icon: '🤫', name: 'Curioso', desc: 'Encuentra un secreto escondido en Arcalis', secret: true, test: (s) => s.secrets >= 1 },
  { id: 'secret5', tier: 'gold', icon: '🕵️', name: 'Detective', desc: 'Encuentra 5 secretos', secret: true, test: (s) => s.secrets >= 5 },
  { id: 'secretAll', tier: 'plat', icon: '🗝️', name: 'Nada se te escapa', desc: 'Encuentra todos los secretos', secret: true, test: (s) => s.secrets >= Object.keys(SECRETS).length },
];

// Rangos de los logros: color del marco de la medalla y nombre.
const TIERS = {
  bronze: { label: 'BRONCE', color: '#d08a4c', order: 0 },
  silver: { label: 'PLATA', color: '#c9d2e3', order: 1 },
  gold: { label: 'ORO', color: '#ffd84d', order: 2 },
  plat: { label: 'PLATINO', color: '#7df9ff', order: 3 },
};

// Experiencia: un punto por minuto jugado, más extras por hitos.
// Progreso numérico de los logros que lo tienen (para «próximos logros»).
const hrs = (sec) => `${(sec / 3600).toLocaleString('es-ES', { maximumFractionDigits: 1 })} h`;
const PROGRESS = {
  first: [(s) => [s.sessions, 1]],
  col10: [(s) => [s.games, 10]],
  col25: [(s) => [s.games, 25]],
  col50: [(s) => [s.games, 50]],
  h10: [(s) => [s.totalTime, 36000], hrs],
  h50: [(s) => [s.totalTime, 180000], hrs],
  h100: [(s) => [s.totalTime, 360000], hrs],
  obsess: [(s) => [s.maxGameTime, 72000], hrs],
  marathon: [(s) => [s.longestSession, 10800], hrs],
  streak: [(s) => [s.streak, 3]],
  streak7: [(s) => [s.streak, 7]],
  critic: [(s) => [s.rated, 10]],
  fav: [(s) => [s.favs, 5]],
  beaten: [(s) => [s.beaten, 1]],
  beaten10: [(s) => [s.beaten, 10]],
  completed: [(s) => [s.completed, 1]],
  variety: [(s) => [s.genres, 5]],
  explorer: [(s) => [s.played, 10]],
  explorer25: [(s) => [s.played, 25]],
  col100: [(s) => [s.games, 100]],
  h250: [(s) => [s.totalTime, 900000], hrs],
  h500: [(s) => [s.totalTime, 1800000], hrs],
  obsess50: [(s) => [s.maxGameTime, 180000], hrs],
  marathon6: [(s) => [s.longestSession, 21600], hrs],
  streak30: [(s) => [s.streak, 30]],
  critic25: [(s) => [s.rated, 25]],
  fav15: [(s) => [s.favs, 15]],
  beaten25: [(s) => [s.beaten, 25]],
  completed5: [(s) => [s.completed, 5]],
  variety10: [(s) => [s.genres, 10]],
  sessions100: [(s) => [s.sessions, 100]],
  sessions500: [(s) => [s.sessions, 500]],
  hunter10: [(s) => [s.gameAch, 10]],
  hunter50: [(s) => [s.gameAch, 50]],
  hunter250: [(s) => [s.gameAch, 250]],
  perfect1: [(s) => [s.perfect, 1]],
  perfect5: [(s) => [s.perfect, 5]],
  quests10: [(s) => [s.quests, 10]],
  quests50: [(s) => [s.quests, 50]],
  gacha1: [(s) => [s.pulls, 1]],
  gacha10: [(s) => [s.pulls, 10]],
  items25: [(s) => [s.items, 25]],
  items60: [(s) => [s.items, 60]],
  secret1: [(s) => [s.secrets, 1]],
  secret5: [(s) => [s.secrets, 5]],
  secretAll: [(s) => [s.secrets, Object.keys(SECRETS).length]],
};
for (const a of ACHIEVEMENTS) if (PROGRESS[a.id]) [a.prog, a.fmt] = PROGRESS[a.id];

function playerXp(s = playerStats()) {
  return Math.floor(s.totalTime / 60) + s.beaten * 120 + s.completed * 200 + s.rated * 15 + s.played * 25 + s.gameAch * 10 + unlockedCount() * 50;
}

function levelFromXp(xp) {
  const level = Math.floor(Math.sqrt(xp / 80)) + 1;
  const base = (level - 1) ** 2 * 80;
  const next = level ** 2 * 80;
  return { level, xp, base, next, pct: Math.min(100, ((xp - base) / (next - base)) * 100) };
}

function rankFor(level) {
  return [...RANKS].reverse().find(([l]) => level >= l)[1];
}

function unlockedCount() {
  return Object.keys(state.settings.achievements || {}).length;
}

function playerProfile() {
  const s = playerStats();
  const lv = levelFromXp(playerXp(s));
  return { ...lv, rank: rankFor(lv.level), stats: s, unlocked: unlockedCount(), total: ACHIEVEMENTS.length };
}

// Comprueba logros nuevos y los anuncia (en cola, para no taparse).
const achievementQueue = [];
let achievementShowing = false;
function checkAchievements() {
  if (!state.games.length) return;
  const have = state.settings.achievements || {};
  const s = playerStats();
  const fresh = ACHIEVEMENTS.filter((a) => !have[a.id] && a.test(s));
  if (!fresh.length) return;
  const now = new Date().toISOString();
  const next = { ...have };
  for (const a of fresh) next[a.id] = now;
  saveSettings({ achievements: next });
  // Al importar una biblioteca grande no se lanzan diez avisos seguidos.
  if (fresh.length > 3) {
    achievementQueue.push({ icon: '🏆', name: `${fresh.length} logros desbloqueados`, desc: fresh.map((a) => a.name).join(' · ') });
  } else achievementQueue.push(...fresh);
  showNextAchievement();
  renderProfileChip();
}

function showNextAchievement() {
  if (achievementShowing || !achievementQueue.length) return;
  achievementShowing = true;
  const a = achievementQueue.shift();
  const t = TIERS[a.tier] || TIERS.gold;
  // Los logros de un juego traen la imagen de Steam y el nombre del juego.
  const ic = a.img ? `<img src="${esc(a.img)}" alt="">` : a.icon;
  const head = a.game ? `${esc(a.game)} · LOGRO` : `¡LOGRO DESBLOQUEADO!${a.tier ? ` · ${t.label}` : ''}`;
  const el = h(`<div class="achv deco ${a.img ? 'game' : ''}" style="--tc:${a.color || t.color}"><div class="achv-ic">${ic}</div><div><small>${head}</small><b>${esc(a.name)}</b><span>${esc(a.desc)}</span>${a.tier ? '<em class="achv-rw">+50 XP · +20 🪙</em>' : ''}</div></div>`);
  document.body.append(el);
  if (state.settings.achSound !== false) sfx.fanfare();
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => {
      el.remove();
      achievementShowing = false;
      showNextAchievement();
    }, 400);
  }, 4200);
}

// Chip de la barra de título: nivel, rango y barra de experiencia.
function renderProfileChip() {
  const el = $('#profile-chip');
  if (!el) return;
  const p = playerProfile();
  el.innerHTML = `<img class="pc-av" src="${avatarUrl(undefined, 4)}" alt=""><span class="pc-lv rank-${RANKS.filter(([l]) => p.level >= l).length - 1}">NV ${p.level}</span><span class="pc-txt"><b>${esc(playerName())} · ${esc(p.rank)}</b><i><em style="width:${p.pct}%"></em></i></span><span class="pc-tr">🏆 ${p.unlocked}</span><span class="pc-coin">🪙 ${fmtCoins(coinBalance())}</span>${(state.settings.visitStreak || 0) >= 2 && state.settings.lastVisit === new Date().toDateString() ? `<span class="pc-streak" title="${state.settings.visitStreak} días seguidos abriendo Arcalis">🔥${state.settings.visitStreak}</span>` : ''}`;
  el.title = `${p.xp - p.base} / ${p.next - p.base} XP para el nivel ${p.level + 1} · ${p.unlocked} de ${p.total} logros · ${fmtCoins(coinBalance())} fichas · clic para abrir la taquilla`;
  coinFloat();
}

function achievementsHtml() {
  const have = state.settings.achievements || {};
  const p = playerProfile();
  const s = p.stats;
  const items = ACHIEVEMENTS.map((a) => {
    const [cur, max] = a.prog ? a.prog(s) : [have[a.id] ? 1 : 0, 1];
    return { a, when: have[a.id], cur, max, pct: Math.min(100, (cur / max) * 100) };
  }).sort((x, y) => (x.when && y.when ? y.when.localeCompare(x.when) : x.when ? -1 : y.when ? 1 : y.pct - x.pct));
  const byTier = Object.entries(TIERS).map(([id, t]) => {
    const all = ACHIEVEMENTS.filter((a) => a.tier === id);
    return `<span class="ach-count" style="--tc:${t.color}"><i></i>${t.label} <b>${all.filter((a) => have[a.id]).length}/${all.length}</b></span>`;
  });
  const done = Math.round((p.unlocked / p.total) * 100);
  return `<div class="card-box full ach-box">
    <div class="ach-head">
      <div class="ach-info"><h3>Logros de jugador <small>${p.unlocked} de ${p.total} desbloqueados · cada uno da experiencia</small></h3>
        <div class="ach-counts">${byTier.join('')}</div></div>
      <div class="ach-ring" style="--p:${done}"><b>${done}%</b><small>${p.unlocked}/${p.total}</small></div>
    </div>
    <div class="ach-grid">${items
      .map(({ a, when, cur, max, pct }, k) => {
        const t = TIERS[a.tier] || TIERS.bronze;
        const secret = (a.id === 'konami' || a.secret) && !when;
        const fmt = (v) => (a.fmt ? a.fmt(v) : v.toLocaleString('es-ES'));
        return `<div class="ach deco ${when ? 'on' : ''}" style="--tc:${t.color};--i:${Math.min(k, 24)}" data-tip="${when ? `Desbloqueado el ${new Date(when).toLocaleDateString('es-ES')}` : 'Bloqueado'}">
        <span class="ach-medal"><span class="ach-ic">${secret ? '❓' : a.icon}</span>${when ? '' : '<i class="ach-lock">🔒</i>'}</span>
        <div class="ach-body"><b>${secret ? '???' : esc(a.name)}</b><small>${secret ? (a.id === 'konami' ? 'Un truco muy antiguo…' : 'Logro secreto: sigue explorando Arcalis') : esc(a.desc)}</small>
          ${when ? `<em class="ach-date">✔ ${new Date(when).toLocaleDateString('es-ES')}</em>` : a.prog ? `<div class="ach-prog"><i style="width:${pct}%"></i></div><em>${fmt(Math.min(cur, max))} / ${fmt(max)}</em>` : ''}
        </div>
        <span class="ach-tier">${t.label}</span>
      </div>`;
      })
      .join('')}</div>
  </div>`;
}
