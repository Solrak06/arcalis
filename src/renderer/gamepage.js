// Página completa de un juego (vista «Detalles»): cabecera cinematográfica,
// barra de acciones fija y pestañas.

const GP_TABS = [
  ['summary', 'Resumen'],
  ['achievements', 'Logros'],
  ['media', 'Capturas'],
  ['activity', 'Actividad'],
  ['notes', 'Notas'],
  ['info', 'Información'],
];

function renderGamePage(el, g, info) {
  const st = STATUS[g.status];
  const bg = g.background || g.cover;
  const tab = state.detailTab || 'summary';
  const sessions = gameSessions(g.id);
  const media = [...(g.trailer ? [{ thumb: g.trailer.thumb, video: true, name: g.trailer.name }] : []), ...(g.screenshots || [])];
  const meta = [g.releaseDate?.slice(0, 4), ...g.genres.slice(0, 3), g.developers[0]].filter(Boolean);
  const avg = sessions.length ? sessions.reduce((n, s) => n + s.seconds, 0) / sessions.length : 0;
  const first = sessions.length ? sessions.reduce((a, s) => (s.start < a ? s.start : a), sessions[0].start) : null;
  const kpi = (label, value, sub = '') => `<div class="gp-kpi"><small>${label}</small><b>${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;

  const panels = {
    summary: `<div class="gp-cols">
      <div class="gp-main">
        ${g.description ? `<div class="gp-desc desc">${sanitizeHtml(g.description)}</div>` : '<p class="muted">Este juego no tiene descripción. Usa «Actualizar información» en el menú ⋯ para descargarla.</p>'}
      </div>
      <aside class="gp-side">
        <div class="gp-box">
          <h4>Tu valoración</h4>
          ${ratingHtml(g.userScore)}
          ${g.communityScore != null || g.criticScore != null ? `<div class="rings">${scoreRing(g.communityScore, 'Steam')}${scoreRing(g.criticScore, 'Metacritic')}${scoreRing(g.userScore, 'Tú')}</div>` : ''}
          ${g.reviewDesc ? `<p class="gp-rev">${esc(g.reviewDesc)}${g.reviewCount ? ` · ${g.reviewCount.toLocaleString('es-ES')} reseñas` : ''}</p>` : ''}
        </div>
        ${g.steamAppId ? `<div class="gp-box gp-achpeek" data-achpeek="${g.id}"><h4>Logros <button class="link-btn" data-gptab="achievements">Ver todos</button></h4><div class="gp-achpeek-in">${achPeekHtml(g)}</div></div>` : ''}
        ${media.length ? `<div class="gp-box gp-peek"><h4>Capturas <button class="link-btn" data-gptab="media">Ver todas (${media.length})</button></h4>
          <div class="gp-peek-grid">${media.slice(0, 4).map((m, i) => `<button class="shot ${m.video ? 'video' : ''}" data-gallery="${g.id}" data-n="${i}"><img src="${esc(m.thumb)}" loading="lazy" alt="">${m.video ? '<span class="shot-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></span>' : ''}</button>`).join('')}</div></div>` : ''}
        ${g.features.length ? `<div class="gp-box"><h4>Características</h4><div class="chips">${chips(g.features, 'features')}</div></div>` : ''}
        ${g.links.length ? `<div class="gp-box"><h4>Enlaces</h4><div class="links">${g.links.map((l) => `<a href="${esc(l.url)}" data-ext title="${esc(l.url)}">${esc(l.name)}</a>`).join('')}</div></div>` : ''}
      </aside>
    </div>`,
    achievements: `<div class="gach-box" data-gach="${g.id}"></div>`,
    media: media.length
      ? `<div class="gp-gallery">${media
          .map((m, i) => `<button class="gp-shot ${m.video ? 'video' : ''}" data-gallery="${g.id}" data-n="${i}"><img src="${esc(m.thumb)}" loading="lazy" alt="">${m.video ? `<span class="shot-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></span><small>${esc(m.name || 'Tráiler')}</small>` : ''}</button>`)
          .join('')}</div>`
      : '<p class="muted">No hay capturas. Prueba «Actualizar información» en el menú ⋯.</p>',
    activity: `<div class="gp-kpis-row">
        ${kpi('Sesiones', sessions.length)}
        ${kpi('Sesión media', avg ? fmtTime(avg) : '—')}
        ${kpi('Primera sesión', first ? fmtDate(first) : '—')}
        ${kpi('Añadido', fmtDate(g.added))}
      </div>
      ${activityHtml(g) || '<p class="muted">Aún no hay sesiones registradas desde Arcadia. Juega y aquí verás tu actividad semana a semana.</p>'}
      <button class="btn sm" data-addtime="${g.id}">+ Añadir tiempo manualmente</button>`,
    notes: `<div class="gp-notes">
      <div class="dsec"><h4>Notas personales</h4><textarea class="notes big" placeholder="Apunta trucos, dónde lo dejaste, opiniones…">${esc(g.notes)}</textarea></div>
      <div class="dsec"><h4>Etiquetas</h4>
        <div class="chips tags">${g.tags.map((t) => `<span class="chip tag">${esc(t)}<button data-untag="${esc(t)}">✕</button></span>`).join('')}
          <input class="tag-input" placeholder="+ Añadir etiqueta" list="tag-suggestions" /></div>
        <datalist id="tag-suggestions">${[...new Set(state.games.flatMap((x) => x.tags))].map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
      </div>
    </div>`,
    info: `<div class="gp-info info-grid">${info.map(([k, v]) => `<div class="k">${k}</div><div class="v">${v}</div>`).join('')}
      <div class="k">Ejecutable</div><div class="v"><code class="gp-path">${esc(g.exePath || g.launchUrl || '—')}</code></div></div>`,
  };

  el.innerHTML = `<div class="detail full gp" data-id="${g.id}" style="--gc:${gameColor(g) || 'var(--accent)'}">
    <div class="gp-hero">
      <div class="dhero-bg" style="${bg ? `background-image:url('${mediaUrl(bg)}')` : `background:${placeholderCover(g)}`}"></div>
      ${g.trailer ? '<video class="dhero-video" muted loop playsinline></video>' : ''}
      <div class="gp-shade"></div>
      <div class="gp-hero-in">
        <div class="gp-id">
          ${g.logo ? `<img class="gp-logo" src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<h2 class="gp-title">${esc(g.name)}</h2>`}
          <div class="gp-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}${g.favorite ? '<span class="fav">♥ Favorito</span>' : ''}</div>
        </div>
        <div class="gp-kpis">
          ${kpi('Tiempo jugado', g.playtime ? fmtTime(g.playtime) : 'Sin estrenar')}
          ${kpi('Última vez', fmtRelative(g.lastPlayed))}
          ${kpi('Partidas', g.playCount || 0)}
          ${g.achTotal ? kpi('Logros', gameAchLabel(g), `${Math.round((Math.min(gameAchUnlocked(g), g.achTotal) / g.achTotal) * 100)}% completado`) : ''}
          ${g.scan ? kpi('Antivirus', ...scanKpiLabel(g)) : ''}
          ${g.communityScore != null ? kpi('Steam', `${g.communityScore}%`, esc(g.reviewDesc || '')) : g.criticScore != null ? kpi('Metacritic', g.criticScore) : ''}
        </div>
      </div>
    </div>
    <div class="gp-bar">
      ${playButtonHtml(g, 'gp-play')}
      <button class="btn glass icon ${g.favorite ? 'on' : ''}" data-fav="${g.id}" title="Favorito"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg></button>
      <button class="btn glass icon" data-edit="${g.id}" title="Editar (F2)"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m14 6 4 4"/></svg></button>
      <button class="btn glass icon" data-more="${g.id}" title="Más opciones"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6" class="fill"/><circle cx="12" cy="12" r="1.6" class="fill"/><circle cx="19" cy="12" r="1.6" class="fill"/></svg></button>
      <button class="status-btn" data-status-menu="${g.id}" style="--c:${st?.color}"><i></i>${esc(st?.label)}<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
      <nav class="gp-tabs">${GP_TABS.map(([id, label]) => `<button data-gptab="${id}" class="${id === tab ? 'on' : ''}">${label}${id === 'media' && media.length ? ` <em>${media.length}</em>` : ''}${id === 'achievements' && g.achTotal ? ` <em>${gameAchLabel(g)}</em>` : ''}</button>`).join('')}</nav>
    </div>
    <div class="gp-body">${GP_TABS.map(([id]) => `<section class="gp-panel ${id === tab ? 'on' : ''}" data-panel="${id}">${panels[id]}</section>`).join('')}</div>
  </div>`;
  tickTimers();
  const achBox = $('.gach-box', el);
  if (achBox) loadGameAch(g, achBox);
  // El tráiler se reproduce de fondo tras unos segundos.
  clearTimeout(detailTrailerTimer);
  const v = $('.dhero-video', el);
  if (v && state.settings.trailers !== false) {
    detailTrailerTimer = setTimeout(() => {
      if (document.contains(v) && !consoleMode.active && !arcadeMode.active && trailer.play(v, g.trailer)) v.onplaying = () => v.classList.add('on');
    }, 2500);
  }
}

// Cambio de pestaña sin volver a pintar (así no se corta el tráiler).
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-gptab]');
  if (!t) return;
  const page = t.closest('.gp');
  if (!page) return;
  state.detailTab = t.dataset.gptab;
  $$('.gp-tabs button', page).forEach((b) => b.classList.toggle('on', b.dataset.gptab === state.detailTab));
  $$('.gp-panel', page).forEach((p) => p.classList.toggle('on', p.dataset.panel === state.detailTab));
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-addtime]');
  if (a) addTimeDialog(a.dataset.addtime);
});
