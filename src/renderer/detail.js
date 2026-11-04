// Ficha de juego (panel lateral y vista de detalles completa).

// Nota de 0 a 10. Se guarda en userScore (0-100) para que el orden, los grupos
// y las notas antiguas de estrellas sigan valiendo.
const SCORE_WORDS = ['Infumable', 'Horrible', 'Muy malo', 'Malo', 'Flojo', 'Pasable', 'Decente', 'Bueno', 'Muy bueno', 'Excelente', 'Obra maestra'];
function score10(userScore) {
  return userScore == null ? null : Math.round(userScore / 5) / 2;
}
function fmtScore10(v) {
  return v == null ? '—' : v.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}
function scoreHue(v) {
  return Math.round(Math.max(0, Math.min(10, v)) * 12);
}
function scoreWord(v) {
  return v == null ? 'Sin nota' : SCORE_WORDS[Math.round(v)];
}

function ratingHtml(score, { compact = false } = {}) {
  const v = score10(score);
  let html = `<div class="rating r10 ${compact ? 'compact' : ''}" data-rating>`;
  for (let i = 0; i <= 10; i++) {
    const on = v != null && i <= v && !(i === 0 && v > 0);
    html += `<button class="rnum ${on ? 'on' : ''} ${v != null && Math.round(v) === i ? 'cur' : ''}" data-score="${i}" style="--h:${scoreHue(i)}" title="${i} · ${SCORE_WORDS[i]}">${i}</button>`;
  }
  if (!compact) html += `<span class="rating-val" ${v != null ? `style="--h:${scoreHue(v)}"` : ''}>${v == null ? 'Sin nota' : `<b>${fmtScore10(v)}</b>/10 · ${scoreWord(v)}`}</span>`;
  if (score != null && !compact) html += '<button class="rating-clear" title="Quitar la nota">✕</button>';
  return html + '</div>';
}

// Nota en pequeño (insignia de color) para listas y portadas.
function scoreBadge(userScore) {
  const v = score10(userScore);
  return v == null ? '' : `<span class="score-badge" style="--h:${scoreHue(v)}">${fmtScore10(v)}</span>`;
}

function scoreRing(value, label) {
  if (value == null) return '';
  const c = value >= 75 ? '#3ddc97' : value >= 50 ? '#ffb547' : '#ff5c7a';
  return `<div class="ring" style="--v:${value};--c:${c}"><div><b>${Math.round(value)}</b></div><small>${label}</small></div>`;
}

function chips(values, facet) {
  if (!values || !values.length) return '<span class="muted">—</span>';
  return values.map((v) => `<button class="chip" data-filter="${facet}" data-value="${esc(v)}">${esc(v)}</button>`).join('');
}

function gameSessions(id) {
  return state.sessions.filter((s) => s.gameId === id);
}

function activityHtml(g) {
  const sessions = gameSessions(g.id);
  if (!sessions.length) return '';
  const weeks = 16;
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  const buckets = Array(weeks).fill(0);
  for (const s of sessions) {
    const w = Math.floor((now - new Date(s.end)) / (7 * 86400000));
    if (w >= 0 && w < weeks) buckets[weeks - 1 - w] += s.seconds;
  }
  const max = Math.max(...buckets, 1);
  const bars = buckets
    .map((v, i) => {
      const start = new Date(now - (weeks - i) * 7 * 86400000 + 1);
      return `<div class="abar" data-tip="Semana del ${start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: ${fmtTime(v, { short: false })}"><i style="height:${v ? Math.max(6, (v / max) * 100) : 0}%"></i></div>`;
    })
    .join('');
  const last = [...sessions].sort((a, b) => b.end.localeCompare(a.end)).slice(0, 5);
  const avg = sessions.reduce((n, s) => n + s.seconds, 0) / sessions.length;
  return `<div class="dsec">
    <h4>Actividad <small>últimas ${weeks} semanas · sesión media ${fmtTime(avg)}</small></h4>
    <div class="activity">${bars}</div>
    <div class="sessions">${last
      .map(
        (s) => `<div><span>${new Date(s.start).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${new Date(s.start).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span><b>${fmtTime(s.seconds)}</b>${s.manual ? '<em>manual</em>' : ''}</div>`
      )
      .join('')}</div>
  </div>`;
}

function mediaStripHtml(g) {
  const items = [...(g.trailer ? [{ thumb: g.trailer.thumb, video: true }] : []), ...(g.screenshots || [])];
  if (!items.length) return '';
  return `<div class="dsec"><h4>Capturas${g.trailer ? ' y tráiler' : ''} <small>${items.length}</small></h4>
    <div class="shots">${items
      .map((it, i) => `<button class="shot ${it.video ? 'video' : ''}" data-gallery="${g.id}" data-n="${i}"><img src="${esc(it.thumb)}" loading="lazy" alt="">${it.video ? '<span class="shot-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></span>' : ''}</button>`)
      .join('')}</div></div>`;
}

function renderDetail(el, g, mode = 'panel') {
  if (!el) return;
  if (!g) {
    el.innerHTML = '<div class="panel-empty">Selecciona un juego</div>';
    return;
  }
  const st = STATUS[g.status];
  const bg = g.background || g.cover;
  const info = [
    ['Desarrollador', chips(g.developers, 'developers')],
    ['Editor', g.publishers.length ? esc(g.publishers.join(', ')) : '<span class="muted">—</span>'],
    ['Lanzamiento', g.releaseDate ? esc(fmtDate(g.releaseDate)) : '<span class="muted">—</span>'],
    ['Géneros', chips(g.genres, 'genres')],
    ['Plataforma', chips(g.platforms, 'platforms')],
    ['Serie', chips(g.series, 'series')],
    ['Fuente', chips([g.source], 'source')],
    ['Añadido', esc(fmtDate(g.added))],
    ['Tamaño', esc(fmtSize(g.installSize))],
  ];
  if (mode === 'full') return renderGamePage(el, g, info);
  el.innerHTML = `<div class="detail ${mode}" data-id="${g.id}">
    <div class="dhero">
      <div class="dhero-bg" style="${bg ? `background-image:url('${mediaUrl(bg)}')` : `background:${placeholderCover(g)}`}"></div>
      ${mode === 'full' && g.trailer ? '<video class="dhero-video" muted loop playsinline></video>' : ''}
      <div class="dhero-shade"></div>
      <div class="dhero-inner">
        ${mode === 'full' ? `<div class="dcover">${g.cover ? `<img src="${mediaUrl(g.cover)}" alt="">` : `<div class="ph" style="background:${placeholderCover(g)}"><span>${esc(initials(g.name))}</span></div>`}</div>` : ''}
        <div class="dtitle">
          ${g.logo && mode === 'full' ? `<img class="dlogo" src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<h2>${esc(g.name)}</h2>`}
          <div class="dsub">${esc([g.developers[0], g.releaseDate?.slice(0, 4)].filter(Boolean).join(' · '))}</div>
          <div class="dactions">
            ${playButtonHtml(g)}
            <button class="btn glass icon ${g.favorite ? 'on' : ''}" data-fav="${g.id}" title="Favorito"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg></button>
            <button class="btn glass icon" data-edit="${g.id}" title="Editar"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m14 6 4 4"/></svg></button>
            <button class="btn glass icon" data-more="${g.id}" title="Más"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6" class="fill"/><circle cx="12" cy="12" r="1.6" class="fill"/><circle cx="19" cy="12" r="1.6" class="fill"/></svg></button>
          </div>
        </div>
      </div>
    </div>

    <div class="dbody">
      <div class="dstats">
        <div><small>Jugado</small><b title="${esc(playedLabel(g))}">${playedLabel(g)}</b></div>
        <div><small>Última vez</small><b title="${esc(fmtRelative(g.lastPlayed))}">${fmtRelative(g.lastPlayed)}</b></div>
        <div><small>Partidas</small><b>${g.playCount || 0}</b></div>
      </div>
      ${g.achTotal ? `<div class="dach"><small>🏆 Logros de Steam</small><b>${gameAchLabel(g)}</b><i><em style="width:${(Math.min(gameAchUnlocked(g), g.achTotal) / g.achTotal) * 100}%"></em></i></div>` : ''}

      <div class="dsec two">
        <div>
          <h4>Mi puntuación</h4>
          ${ratingHtml(g.userScore)}
        </div>
        <div>
          <h4>Estado</h4>
          <button class="status-btn" data-status-menu="${g.id}" style="--c:${st?.color}"><i></i>${esc(st?.label)}<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
        </div>
      </div>

      ${g.communityScore != null || g.criticScore != null ? `<div class="rings">${scoreRing(g.communityScore, 'Comunidad')}${scoreRing(g.criticScore, 'Crítica')}${scoreRing(g.userScore, 'Tú')}${g.reviewDesc ? `<div class="rev-note"><b>${esc(g.reviewDesc)}</b><small>${g.reviewCount ? `${g.reviewCount.toLocaleString('es-ES')} reseñas en Steam` : 'Reseñas de Steam'}</small></div>` : ''}</div>` : ''}

      ${mediaStripHtml(g)}

      ${activityHtml(g)}

      ${g.description ? `<div class="dsec"><h4>Descripción</h4><div class="desc collapsed">${sanitizeHtml(g.description)}</div><button class="link-btn" data-toggle-desc>Leer más</button></div>` : ''}

      <div class="dsec"><h4>Información</h4><div class="info-grid">${info.map(([k, v]) => `<div class="k">${k}</div><div class="v">${v}</div>`).join('')}</div></div>

      ${g.features.length ? `<div class="dsec"><h4>Características</h4><div class="chips">${chips(g.features, 'features')}</div></div>` : ''}

      <div class="dsec">
        <h4>Etiquetas</h4>
        <div class="chips tags">${g.tags.map((t) => `<span class="chip tag">${esc(t)}<button data-untag="${esc(t)}">✕</button></span>`).join('')}
          <input class="tag-input" placeholder="+ Añadir etiqueta" list="tag-suggestions" />
        </div>
        <datalist id="tag-suggestions">${[...new Set(state.games.flatMap((x) => x.tags))].map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
      </div>

      <div class="dsec"><h4>Notas personales</h4><textarea class="notes" placeholder="Apunta trucos, dónde lo dejaste, opiniones…">${esc(g.notes)}</textarea></div>

      ${g.links.length ? `<div class="dsec"><h4>Enlaces</h4><div class="links">${g.links.map((l) => `<a href="${esc(l.url)}" data-ext title="${esc(l.url)}">${esc(l.name)}</a>`).join('')}</div></div>` : ''}
    </div>
  </div>`;
  tickTimers();
  // En la vista de detalles, el tráiler se reproduce de fondo tras unos segundos.
  clearTimeout(detailTrailerTimer);
  const v = $('.dhero-video', el);
  if (v && state.settings.trailers !== false) {
    detailTrailerTimer = setTimeout(() => {
      if (document.contains(v) && !consoleMode.active && !arcadeMode.active && trailer.play(v, g.trailer)) v.onplaying = () => v.classList.add('on');
    }, 2500);
  }
}
let detailTrailerTimer = null;

function bindDetailEvents(root) {
  // Al pasar por encima se ilumina hasta esa nota.
  root.addEventListener('mouseover', (e) => {
    const n = e.target.closest('.rnum');
    const rating = n?.closest('[data-rating]');
    if (!rating) return;
    const k = +n.dataset.score;
    rating.classList.add('hovering');
    $$('.rnum', rating).forEach((b) => b.classList.toggle('hov', +b.dataset.score <= k && !(k > 0 && +b.dataset.score === 0)));
  });
  root.addEventListener('mouseout', (e) => {
    const rating = e.target.closest('[data-rating]');
    if (rating && !rating.contains(e.relatedTarget)) {
      rating.classList.remove('hovering');
      $$('.rnum', rating).forEach((b) => b.classList.remove('hov'));
    }
  });

  root.addEventListener('click', async (e) => {
    const detail = e.target.closest('.detail');
    const id = detail?.dataset.id;
    const num = e.target.closest('.rnum');
    if (num && id && !num.closest('[data-local-rating]')) {
      const score = +num.dataset.score * 10;
      await patchGame(id, { userScore: score });
      sfx.blip(500 + score * 8, 0.05);
      return refresh();
    }
    if (e.target.closest('.rating-clear') && id) {
      await patchGame(id, { userScore: null });
      return refresh();
    }
    if (e.target.closest('[data-toggle-desc]')) {
      const d = $('.desc', detail);
      d.classList.toggle('collapsed');
      e.target.textContent = d.classList.contains('collapsed') ? 'Leer más' : 'Leer menos';
      return;
    }
    const untag = e.target.closest('[data-untag]');
    if (untag && id) {
      const g = gameById(id);
      await patchGame(id, { tags: g.tags.filter((t) => t !== untag.dataset.untag) });
      return refresh();
    }
  });

  root.addEventListener('keydown', async (e) => {
    if (e.target.classList.contains('tag-input') && e.key === 'Enter') {
      const v = e.target.value.trim();
      const id = e.target.closest('.detail').dataset.id;
      const g = gameById(id);
      if (v && !g.tags.includes(v)) {
        await patchGame(id, { tags: [...g.tags, v] });
        refresh();
        $(`.detail[data-id="${id}"] .tag-input`)?.focus();
      }
    }
  });

  const saveNotes = debounce(async (id, value) => {
    await patchGame(id, { notes: value });
  }, 600);
  root.addEventListener('input', (e) => {
    if (e.target.classList.contains('notes')) saveNotes(e.target.closest('.detail').dataset.id, e.target.value);
  });
}

// Cronómetros "Jugando · 00:12:34"
function tickTimers() {
  for (const el of $$('.run-timer')) {
    const s = Math.floor((Date.now() - +el.dataset.start) / 1000);
    const hh = Math.floor(s / 3600);
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    el.textContent = hh ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`;
  }
}
setInterval(tickTimers, 1000);
