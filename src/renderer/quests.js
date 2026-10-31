// Misiones diarias: tres retos cada día (uno fácil y dos de jugar) que dan
// fichas al reclamarlos. Se eligen según la fecha, así no cambian al reabrir.

const QUESTS = {
  play30: { icon: '⏱️', name: 'Juega 30 minutos', reward: 40, kind: 'play', prog: (c) => [Math.floor(c.secs / 60), 30], unit: ' min' },
  play60: { icon: '🔥', name: 'Juega 1 hora en total', reward: 60, kind: 'play', prog: (c) => [Math.floor(c.secs / 60), 60], unit: ' min' },
  two: { icon: '🎮', name: 'Juega a 2 juegos distintos', reward: 40, kind: 'play', prog: (c) => [c.games, 2] },
  fresh: { icon: '✨', name: 'Estrena un juego de tu biblioteca', reward: 60, kind: 'play', prog: (c) => [c.fresh, 1] },
  revive: { icon: '🕰️', name: 'Vuelve a un juego que no tocabas desde hace un mes', reward: 50, kind: 'play', prog: (c) => [c.revived, 1] },
  ach: { icon: '🏆', name: 'Consigue un logro en un juego', reward: 50, kind: 'play', prog: (c) => [c.ach, 1] },
  long: { icon: '🏃', name: 'Juega una sesión de 45 minutos seguidos', reward: 50, kind: 'play', prog: (c) => [Math.floor(c.longest / 60), 45], unit: ' min' },
  daygame: { icon: '🎲', name: 'Juega al «juego del día» del inicio', reward: 45, kind: 'play', prog: (c) => [c.dayGame, 1] },
  arcade: { icon: '🕹️', name: 'Date una vuelta por la sala arcade', reward: 20, kind: 'easy', prog: (c) => [c.log.arcade ? 1 : 0, 1] },
  dress: { icon: '🧥', name: 'Cambia algo de tu personaje en la taquilla', reward: 20, kind: 'easy', prog: (c) => [c.log.dress ? 1 : 0, 1] },
  music: { icon: '🎵', name: 'Cambia de canción en el reproductor', reward: 15, kind: 'easy', prog: (c) => [c.log.music ? 1 : 0, 1] },
  spin: { icon: '🎰', name: 'Usa la tirada gratis de la tragaperras', reward: 15, kind: 'easy', prog: (c) => [c.log.spin ? 1 : 0, 1] },
};
const QUEST_BONUS = 50;

function todayKey() {
  return new Date().toDateString();
}

function todaysQuests() {
  const rnd = seededRng(`quests|${todayKey()}`);
  const pick = (ids, n) => {
    const pool = [...ids];
    const out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  };
  const ids = Object.keys(QUESTS);
  return [...pick(ids.filter((k) => QUESTS[k].kind === 'easy'), 1), ...pick(ids.filter((k) => QUESTS[k].kind === 'play'), 2)];
}

function dayLog() {
  const l = state.settings.dayLog;
  return l && l.date === todayKey() ? l : { date: todayKey() };
}
function markDay(what) {
  const l = dayLog();
  if (l[what]) return;
  saveSettings({ dayLog: { ...l, [what]: 1 } }).then(() => {
    if (state.page === 'home') home.render();
  });
}

function questContext() {
  const today = todayKey();
  const start = new Date(today).getTime();
  const sess = state.sessions.filter((s) => new Date(s.start).getTime() >= start);
  const before = state.sessions.filter((s) => new Date(s.start).getTime() < start);
  const lastBefore = new Map();
  for (const s of before) {
    const t = new Date(s.start).getTime();
    if (t > (lastBefore.get(s.gameId) || 0)) lastBefore.set(s.gameId, t);
  }
  const played = new Set(sess.map((s) => s.gameId));
  const day = typeof gameOfTheDay === 'function' ? gameOfTheDay() : null;
  return {
    secs: sess.reduce((n, s) => n + (s.seconds || 0), 0),
    games: played.size,
    longest: Math.max(0, ...sess.map((s) => s.seconds || 0)),
    fresh: [...played].filter((id) => !lastBefore.has(id)).length,
    revived: [...played].filter((id) => lastBefore.has(id) && start - lastBefore.get(id) > 30 * 86400000).length,
    ach: state.games.reduce((n, g) => n + Object.values(g.achUnlocked || {}).filter((at) => at && new Date(at).getTime() >= start).length, 0),
    dayGame: day && played.has(day.id) ? 1 : 0,
    log: dayLog(),
  };
}

function questClaims() {
  const c = state.settings.questClaims;
  return c && c.date === todayKey() ? c.ids : [];
}

function questState() {
  const c = questContext();
  const claimed = questClaims();
  return todaysQuests().map((id) => {
    const q = QUESTS[id];
    const [cur, max] = q.prog(c);
    return { id, q, cur: Math.min(cur, max), max, done: cur >= max, claimed: claimed.includes(id) };
  });
}

async function claimQuest(id) {
  const list = questState();
  const it = list.find((x) => x.id === id);
  if (!it || !it.done || it.claimed) return;
  const ids = [...questClaims(), id];
  const all = list.every((x) => ids.includes(x.id));
  const bonus = it.q.reward + (all ? QUEST_BONUS : 0);
  await saveSettings({ questClaims: { date: todayKey(), ids }, questsDone: (state.settings.questsDone || 0) + 1, coinBonus: (state.settings.coinBonus || 0) + bonus });
  sfx.coin();
  if (all) {
    setTimeout(() => sfx.fanfare(), 300);
    toast(`🌟 ¡Día perfecto! Todas las misiones de hoy completadas · +${bonus} 🪙`, 'success', 5000);
  } else toast(`✔ Misión completada · +${bonus} 🪙`, 'success', 3000);
  renderProfileChip();
  checkAchievementsSoon();
  if (state.page === 'home') home.render();
}

// Tarjeta del inicio.
function questsCardHtml() {
  const list = questState();
  const left = new Date();
  left.setHours(24, 0, 0, 0);
  const hrs = Math.max(1, Math.ceil((left - Date.now()) / 3600000));
  const doneAll = list.every((x) => x.claimed);
  return `<div class="hm-card hm-quests ${doneAll ? 'all' : ''}">
    <h4>Misiones de hoy <small>${doneAll ? '¡completadas!' : `se renuevan en ${hrs} h`}</small></h4>
    ${list
      .map(({ id, q, cur, max, done, claimed }) => `<div class="hq ${done ? 'done' : ''} ${claimed ? 'claimed' : ''}">
        <span class="ic">${q.icon}</span>
        <div><b>${esc(q.name)}</b><i><em style="width:${(cur / max) * 100}%"></em></i><small>${cur}${q.unit || ''} / ${max}${q.unit || ''}</small></div>
        ${claimed ? '<span class="hq-ok">✔</span>' : done ? `<button class="hq-claim" data-quest-claim="${id}">+${q.reward} 🪙</button>` : `<span class="hq-rw">${q.reward} 🪙</span>`}
      </div>`)
      .join('')}
    <div class="hq-bonus">${doneAll ? '🌟 Bonus de día perfecto conseguido' : `Completa las tres: +${QUEST_BONUS} 🪙 extra`}</div>
  </div>`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-quest-claim]');
  if (!b) return;
  e.stopPropagation();
  const r = b.getBoundingClientRect();
  pixelBurst(r.left + r.width / 2, r.top + r.height / 2, 40);
  claimQuest(b.dataset.questClaim);
}, true);
