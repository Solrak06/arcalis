// Logros de cada juego: la lista oficial de Steam (nombre, descripción, icono y
// % de jugadores que lo tienen) y los que vas consiguiendo: los detecta el
// proceso principal en los archivos de los emuladores, o los marcas a mano.

const achData = new Map();

// Rareza según el porcentaje global, con los colores de los rangos del perfil.
function achRarity(pct) {
  if (pct < 5) return { label: 'ULTRA RARO', color: '#7df9ff' };
  if (pct < 15) return { label: 'RARO', color: '#ffd84d' };
  if (pct < 35) return { label: 'POCO COMÚN', color: '#c9d2e3' };
  return { label: 'COMÚN', color: '#d08a4c' };
}

function gameAchUnlocked(g) {
  return Object.keys(g.achUnlocked || {}).length;
}

// «12/45» para la pestaña, la sala arcade y las tarjetas.
function gameAchLabel(g) {
  if (!g.achTotal) return '';
  return `${Math.min(gameAchUnlocked(g), g.achTotal)}/${g.achTotal}`;
}

async function loadGameAch(g, box, force = false) {
  if (!g.steamAppId) {
    box.innerHTML = `<div class="gach-empty deco"><b>🏆</b><p>Este juego no está vinculado a Steam, así que no hay lista oficial de logros.</p>
      <p class="muted">Usa «Actualizar información» en el menú ⋯ para vincularlo y descargar sus logros.</p></div>`;
    return;
  }
  if (!achData.has(g.id) || force) {
    box.innerHTML = '<div class="gach-loading"><i></i><i></i><i></i><span>CARGANDO LOGROS DE STEAM…</span></div>';
    try {
      achData.set(g.id, await api.achievements(g.id, force));
    } catch (err) {
      box.innerHTML = `<div class="gach-empty deco"><b>📡</b><p>No se pudieron descargar los logros.</p><p class="muted">${esc(friendlyError(err))}</p><button class="btn sm" data-gach-reload="${g.id}">Reintentar</button></div>`;
      return;
    }
  }
  renderGameAch(gameById(g.id) || g, box);
  refreshAchPeek(gameById(g.id) || g);
}

// Resumen pequeño para la columna de la ficha: barra y los iconos destacados.
function achPeekHtml(g) {
  const list = achData.get(g.id)?.list;
  if (!list) return '<p class="muted">Cargando…</p>';
  if (!list.length) return '<p class="muted">Sin logros en Steam.</p>';
  const have = g.achUnlocked || {};
  const got = list.filter((a) => have[a.id]).length;
  const pick = [...list].sort((a, b) => (have[b.id] ? 1 : 0) - (have[a.id] ? 1 : 0) || a.pct - b.pct).slice(0, 8);
  return `<div class="gp-achpeek-top"><b>${got}<small>/${list.length}</small></b><div class="gach-bar"><i style="width:${(got / list.length) * 100}%"></i></div></div>
    <div class="gp-achpeek-icons">${pick.map((a) => `<img src="${esc(have[a.id] ? a.icon : a.iconGray || a.icon)}" class="${have[a.id] ? 'on' : ''}" data-tip="${esc(a.hidden && !have[a.id] ? 'Logro oculto' : a.name)} · ${a.pct.toLocaleString('es-ES')}%" alt="" loading="lazy">`).join('')}</div>`;
}

function refreshAchPeek(g) {
  const pk = $(`[data-achpeek="${g.id}"] .gp-achpeek-in`);
  if (pk) pk.innerHTML = achPeekHtml(g);
}

function renderGameAch(g, box) {
  const data = achData.get(g.id);
  const list = data?.list || [];
  if (!list.length) {
    box.innerHTML = `<div class="gach-empty deco"><b>🏆</b><p>${esc(g.name)} no tiene logros en Steam.</p></div>`;
    return;
  }
  const have = g.achUnlocked || {};
  const filter = box.dataset.filter || 'all';
  const got = list.filter((a) => have[a.id]).length;
  const pct = Math.round((got / list.length) * 100);
  const rarest = [...list].sort((a, b) => a.pct - b.pct)[0];
  const shown = list
    .filter((a) => (filter === 'got' ? have[a.id] : filter === 'todo' ? !have[a.id] : true))
    .sort(filter === 'rare' ? (a, b) => a.pct - b.pct : (a, b) => (have[b.id] ? 1 : 0) - (have[a.id] ? 1 : 0) || b.pct - a.pct);
  const revealed = box._revealed || (box._revealed = new Set());
  const tabs = [['all', 'Todos', list.length], ['got', 'Conseguidos', got], ['todo', 'Pendientes', list.length - got], ['rare', 'Más raros', null]];
  box.innerHTML = `<div class="gach-head deco">
      <div class="gach-ring" style="--p:${pct}"><b>${pct}%</b><small>${got}/${list.length}</small></div>
      <div class="gach-sum">
        <h3>${pct === 100 ? '¡JUEGO COMPLETADO AL 100%!' : 'LOGROS DE STEAM'}</h3>
        <div class="gach-bar"><i style="width:${pct}%"></i></div>
        <p>${got ? `Llevas ${got} de ${list.length}.` : (g.achSource ? 'Aún no has conseguido ninguno.' : 'Aún no has marcado ninguno.')} El más raro: <b>${esc(rarest.hidden && !have[rarest.id] ? 'Logro oculto' : rarest.name)}</b> (${rarest.pct.toLocaleString('es-ES')}% de jugadores).</p>
        ${g.achSource
          ? `<small class="gach-auto">● DETECCION AUTOMATICA · ${esc(g.achSource)}</small><small class="muted">Los logros se marcan solos mientras juegas. También puedes marcar alguno a mano.</small>`
          : '<small class="muted">Pulsa un logro para marcarlo como conseguido. Datos y porcentajes oficiales de Steam.</small>'}
      </div>
      <div class="gach-acts"><button class="btn sm glass" data-gach-detect="${g.id}" title="Buscar logros conseguidos en los archivos del juego">🔍 Detectar</button><button class="btn sm glass" data-gach-reload="${g.id}" title="Volver a descargar">↻ Actualizar</button></div>
    </div>
    <div class="gach-tabs">${tabs.map(([id, label, n]) => `<button class="${filter === id ? 'on' : ''}" data-gach-filter="${id}">${label}${n != null ? ` <em>${n}</em>` : ''}</button>`).join('')}</div>
    <div class="gach-grid">${shown
      .map((a) => {
        const on = !!have[a.id];
        const r = achRarity(a.pct);
        const secret = a.hidden && !on && !revealed.has(a.id);
        return `<button class="gach ${on ? 'on' : ''} ${secret ? 'secret' : ''} ${box._just === a.id ? 'just' : ''}" style="--rc:${r.color}" data-gach-toggle="${esc(a.id)}">
          <span class="gach-ic"><img src="${esc(on ? a.icon : a.iconGray || a.icon)}" alt="" loading="lazy">${on ? '<i>✔</i>' : ''}</span>
          <span class="gach-txt"><b>${secret ? 'Logro oculto' : esc(a.name)}</b><small>${secret ? '<span data-gach-reveal="' + esc(a.id) + '">Ver descripción (spoiler)</span>' : esc(a.desc)}</small>
            ${on ? `<em class="gach-date">Conseguido el ${new Date(have[a.id]).toLocaleDateString('es-ES')}</em>` : ''}</span>
          <span class="gach-pct"><b>${a.pct.toLocaleString('es-ES', { maximumFractionDigits: 1 })}%</b><small>${r.label}</small><i><em style="width:${Math.max(2, a.pct)}%"></em></i></span>
        </button>`;
      })
      .join('')}</div>`;
}

// Estadísticas: progreso de logros en cada juego vinculado a Steam.
function gameAchStatsHtml() {
  const games = state.games.filter((g) => g.achTotal).map((g) => ({ g, got: Math.min(gameAchUnlocked(g), g.achTotal) }));
  if (!games.length) return '';
  games.sort((a, b) => b.got / b.g.achTotal - a.got / a.g.achTotal || b.g.achTotal - a.g.achTotal);
  const total = games.reduce((n, x) => n + x.g.achTotal, 0);
  const got = games.reduce((n, x) => n + x.got, 0);
  return `<div class="card-box full"><h3>Logros de tus juegos <small>${got} de ${total} en ${games.length} juegos · se detectan solos mientras juegas</small></h3>
    <div class="gach-stats">${games.slice(0, 12).map(({ g, got: n }) => {
      const pct = (n / g.achTotal) * 100;
      return `<div class="gach-stat" data-open="${g.id}">${iconHtml(g)}<span>${esc(g.name)}</span><i><em style="width:${pct}%"></em></i><b>${n}/${g.achTotal}</b>${pct === 100 ? '<u>100%</u>' : ''}</div>`;
    }).join('')}</div></div>`;
}

async function toggleGameAch(gameId, achId, box) {
  const g = gameById(gameId);
  const data = achData.get(gameId);
  if (!g || !data) return;
  const next = { ...(g.achUnlocked || {}) };
  const was = !!next[achId];
  if (was) delete next[achId];
  else next[achId] = new Date().toISOString();
  g.achUnlocked = next;
  box._just = was ? null : achId;
  await api.updateGame(gameId, { achUnlocked: next });
  sfx.blip(was ? 520 : 1180, 0.06);
  renderGameAch(g, box);
  refreshAchPeek(g);
  const tab = $(`.gp[data-id="${gameId}"] [data-gptab="achievements"] em`);
  if (tab) tab.textContent = gameAchLabel(g);
  if (!was && Object.keys(next).length === data.list.length) {
    pixelBurst(innerWidth / 2, innerHeight / 3, 160);
    sfx.fanfare();
    toast(`¡100% en ${g.name}! Todos los logros conseguidos.`, 'success', 6000);
  }
  checkAchievements();
  renderProfileChip();
}

document.addEventListener('click', (e) => {
  const box = e.target.closest('.gach-box');
  if (!box) return;
  const gameId = box.dataset.gach;
  const reveal = e.target.closest('[data-gach-reveal]');
  if (reveal) {
    e.stopPropagation();
    (box._revealed || (box._revealed = new Set())).add(reveal.dataset.gachReveal);
    return renderGameAch(gameById(gameId), box);
  }
  const f = e.target.closest('[data-gach-filter]');
  if (f) {
    box.dataset.filter = f.dataset.gachFilter;
    sfx.blip(660, 0.04);
    return renderGameAch(gameById(gameId), box);
  }
  if (e.target.closest('[data-gach-reload]')) return loadGameAch(gameById(gameId), box, true);
  if (e.target.closest('[data-gach-detect]')) return detectGameAch(gameId, box);
  const t = e.target.closest('[data-gach-toggle]');
  if (t) toggleGameAch(gameId, t.dataset.gachToggle, box);
});

// Desde estadísticas, un juego se abre directamente en su pestaña de logros.
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('.gach-stat, .hm-tro')) state.detailTab = 'achievements';
  },
  true
);

// Logros que el detector acaba de encontrar en los archivos del juego.
function onGameAchUnlocked(gameId, gameName, items) {
  const g = gameById(gameId);
  for (const a of items) achievementQueue.push({ img: a.icon, game: gameName, name: a.name, desc: a.desc, color: a.pct != null ? achRarity(a.pct).color : '#ffd84d' });
  showNextAchievement();
  if (g) {
    const box = $(`.gach-box[data-gach="${gameId}"]`);
    if (box) {
      box._just = items[0]?.id;
      renderGameAch(g, box);
    }
    refreshAchPeek(g);
    if (g.achTotal && gameAchUnlocked(g) >= g.achTotal) {
      pixelBurst(innerWidth / 2, innerHeight / 3, 160);
      toast(`¡100% en ${g.name}! Todos los logros conseguidos.`, 'success', 6000);
    }
  }
  checkAchievements();
  renderProfileChip();
  refresh();
  if (sessionSummary.current?.gameId === gameId) sessionSummary.fillAchs();
}

async function detectGameAch(gameId, box) {
  const btn = $('[data-gach-detect]', box);
  if (btn) btn.disabled = true;
  try {
    const n = await api.achSync();
    const g = gameById(gameId);
    if (!n) toast(g?.achSource ? 'No hay logros nuevos: ya está todo al día' : 'No se han encontrado archivos de logros de este juego', 'info');
    if (g) renderGameAch(g, box);
  } catch (err) {
    toast(friendlyError(err), 'error');
  }
}
