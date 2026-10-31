// Página de estadísticas.

function hbarChart(rows, { valueFmt = fmtHours, clickable = false } = {}) {
  if (!rows.length) return '<div class="muted pad">Sin datos todavía.</div>';
  const max = Math.max(...rows.map((r) => r.value), 1);
  return `<div class="hbars">${rows
    .map(
      (r) => `<div class="hbar ${clickable ? 'click' : ''}" ${r.id ? `data-open="${r.id}"` : ''} data-tip="${esc(r.label)}: ${esc(valueFmt(r.value))}">
        <div class="hl">${r.icon || ''}<span>${esc(r.label)}</span></div>
        <div class="ht"><i style="width:${Math.max(1.5, (r.value / max) * 100)}%"></i></div>
        <div class="hv">${esc(valueFmt(r.value))}</div></div>`
    )
    .join('')}</div>`;
}

function heatmapHtml(sessions) {
  const days = new Map();
  for (const s of sessions) {
    const k = new Date(s.start).toLocaleDateString('sv-SE');
    days.set(k, (days.get(k) || 0) + s.seconds);
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 52 * 7 - ((today.getDay() + 6) % 7));
  const values = [...days.values()].sort((a, b) => a - b);
  const q = (p) => values[Math.floor(p * (values.length - 1))] || 1;
  const thresholds = [q(0.25), q(0.5), q(0.75)];
  let cols = '';
  let months = '';
  let lastMonth = -1;
  const d = new Date(start);
  let week = 0;
  while (d <= today) {
    let col = '';
    if (d.getMonth() !== lastMonth && d.getDate() <= 7) {
      months += `<span style="grid-column:${week + 1}">${d.toLocaleDateString('es-ES', { month: 'short' })}</span>`;
      lastMonth = d.getMonth();
    }
    for (let i = 0; i < 7; i++) {
      if (d > today) break;
      const k = d.toLocaleDateString('sv-SE');
      const v = days.get(k) || 0;
      const lvl = !v ? 0 : v <= thresholds[0] ? 1 : v <= thresholds[1] ? 2 : v <= thresholds[2] ? 3 : 4;
      col += `<i class="l${lvl}" data-tip="${d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}: ${v ? fmtTime(v) : 'sin jugar'}"></i>`;
      d.setDate(d.getDate() + 1);
    }
    cols += `<div class="hm-col">${col}</div>`;
    week++;
  }
  return `<div class="heatmap"><div class="hm-months" style="grid-template-columns:repeat(${week},1fr)">${months}</div>
    <div class="hm-body"><div class="hm-days"><span>L</span><span></span><span>X</span><span></span><span>V</span><span></span><span>D</span></div><div class="hm-grid">${cols}</div></div>
    <div class="hm-legend">Menos <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Más</div></div>`;
}

function monthlyHtml(sessions) {
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('es-ES', { month: 'short' }), full: d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }), v: 0 });
  }
  for (const s of sessions) {
    const d = new Date(s.start);
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (m) m.v += s.seconds;
  }
  const max = Math.max(...months.map((m) => m.v), 1);
  return `<div class="vbars">${months
    .map((m) => `<div class="vbar" data-tip="${esc(m.full)}: ${fmtTime(m.v)}"><div class="vt"><i style="height:${m.v ? Math.max(2, (m.v / max) * 100) : 0}%"></i></div><small>${m.label}</small></div>`)
    .join('')}</div>`;
}

function weekdayHtml(sessions) {
  const names = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const v = Array(7).fill(0);
  for (const s of sessions) v[(new Date(s.start).getDay() + 6) % 7] += s.seconds;
  const max = Math.max(...v, 1);
  return `<div class="vbars small">${v
    .map((x, i) => `<div class="vbar" data-tip="${names[i]}: ${fmtTime(x)}"><div class="vt"><i style="height:${x ? Math.max(2, (x / max) * 100) : 0}%"></i></div><small>${names[i]}</small></div>`)
    .join('')}</div>`;
}

function renderStats() {
  const el = $('#page-stats');
  const games = state.games.filter((g) => !g.hidden);
  const sessions = state.sessions;
  const total = games.reduce((n, g) => n + (g.playtime || 0), 0);
  const played = games.filter((g) => g.playtime > 0);
  const finished = games.filter((g) => ['beaten', 'completed'].includes(g.status));
  const scored = games.filter((g) => g.userScore != null);
  const avgScore = scored.length ? scored.reduce((n, g) => n + g.userScore, 0) / scored.length : null;
  const last30 = sessions.filter((s) => Date.now() - new Date(s.start) < 30 * 86400000).reduce((n, s) => n + s.seconds, 0);

  const top = [...played].sort((a, b) => b.playtime - a.playtime).slice(0, 10).map((g) => ({ id: g.id, label: g.name, value: g.playtime, icon: iconHtml(g) }));
  const genreMap = new Map();
  for (const g of played) for (const ge of g.genres.length ? g.genres : ['Sin género']) genreMap.set(ge, (genreMap.get(ge) || 0) + g.playtime);
  const genres = [...genreMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));

  const statusCounts = STATUSES.map((s) => ({ ...s, n: games.filter((g) => g.status === s.id).length })).filter((s) => s.n);
  const statusBar = `<div class="stack">${statusCounts.map((s) => `<i style="flex:${s.n};background:${s.color}" data-tip="${esc(s.label)}: ${s.n} juegos"></i>`).join('')}</div>
    <div class="legend">${statusCounts.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)} <b>${s.n}</b></span>`).join('')}</div>`;

  const recent = [...sessions].sort((a, b) => b.start.localeCompare(a.start)).slice(0, 12);
  // Los números suben como en un marcador recreativo (ver countUp()).
  const kpi = (label, value, sub = '', num = null, unit = '') =>
    `<div class="kpi"><small>${label}</small><b ${num != null ? `data-countup="${num}" data-unit="${esc(unit)}"` : ''}>${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const prof = playerProfile();

  el.innerHTML = `<div class="stats">
    <div class="st-banner">
      <img class="st-av" src="${avatarUrl(undefined, 10)}" alt="" data-locker title="Abrir la taquilla">
      <div class="st-who"><small>ESTADISTICAS DE${playerTitle() ? ` · «${esc(playerTitle().toUpperCase())}»` : ''}</small><h1>${playerNameHtml()}</h1>
        <div class="st-lv"><b>NV ${prof.level}</b><span>${esc(prof.rank)}</span><i><em style="width:${prof.pct}%"></em></i><span>${prof.xp.toLocaleString('es-ES')} XP · faltan ${(prof.next - prof.xp).toLocaleString('es-ES')} para el nivel ${prof.level + 1}</span></div></div>
      <div class="st-hi"><small>HI-SCORE</small><b data-countup="${Math.floor(prof.xp * 10)}" data-unit="">${String(Math.floor(prof.xp * 10)).padStart(7, '0')}</b></div>
    </div>
    <div class="kpis">
      ${kpi('Tiempo total', fmtHours(total), total >= 86400 ? `${(total / 86400).toLocaleString('es-ES', { maximumFractionDigits: 1 })} días de juego` : `en ${sessions.length} ${sessions.length === 1 ? 'sesión' : 'sesiones'}`, total >= 3600 ? Math.round(total / 3600) : null, ' h')}
      ${kpi('Últimos 30 días', fmtHours(last30), `${sessions.filter((s) => Date.now() - new Date(s.start) < 30 * 86400000).length} sesiones`, last30 >= 3600 ? Math.round(last30 / 3600) : null, ' h')}
      ${kpi('Juegos', games.length, `${played.length} jugados · ${games.length - played.length} sin estrenar`, games.length)}
      ${kpi('Terminados', finished.length, games.length ? `${Math.round((finished.length / games.length) * 100)}% de la biblioteca` : '', finished.length)}
      ${kpi('Nota media', avgScore == null ? '—' : `${(avgScore / 20).toLocaleString('es-ES', { maximumFractionDigits: 1 })} ★`, `${scored.length} juegos puntuados`)}
    </div>
    ${achievementsHtml()}
    ${gameAchStatsHtml()}
    ${collectionStatsHtml()}
    <div class="card-box full"><h3>Actividad del último año <small>${sessions.length ? `${sessions.length} sesiones registradas` : 'se llena a medida que juegas desde Arcalis'}</small></h3>${heatmapHtml(sessions)}</div>
    <div class="stats-grid">
      <div class="card-box"><h3>Más jugados</h3>${hbarChart(top, { clickable: true })}</div>
      <div class="card-box"><h3>Tiempo por género</h3>${hbarChart(genres)}</div>
      <div class="card-box"><h3>Tiempo por mes</h3>${monthlyHtml(sessions)}</div>
      <div class="card-box"><h3>¿Qué días juegas más?</h3>${weekdayHtml(sessions)}</div>
      <div class="card-box"><h3>Estado de la biblioteca</h3>${statusBar}</div>
      <div class="card-box"><h3>Últimas sesiones</h3>${
        recent.length
          ? `<div class="recent">${recent
              .map((s) => {
                const g = gameById(s.gameId);
                if (!g) return '';
                return `<div class="rs" data-open="${g.id}">${iconHtml(g)}<span>${esc(g.name)}</span><small>${fmtRelative(s.end)}</small><b>${fmtTime(s.seconds)}</b></div>`;
              })
              .join('')}</div>`
          : '<div class="muted pad">Aún no hay sesiones. Lanza un juego desde Arcalis y el tiempo se registrará automáticamente.</div>'
      }</div>
    </div>
  </div>`;
  countUp(el);
}

// Animación de marcador: los números cuentan desde cero.
function countUp(root) {
  for (const el of $$('[data-countup]', root)) {
    const target = +el.dataset.countup;
    const unit = el.dataset.unit || '';
    const pad = el.closest('.st-hi') ? 7 : 0;
    const t0 = performance.now();
    const dur = 900 + Math.min(900, target * 4);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const v = Math.round(target * (1 - (1 - k) ** 3));
      el.textContent = `${pad ? String(v).padStart(pad, '0') : v.toLocaleString('es-ES')}${unit}`;
      if (k < 1 && document.contains(el)) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
