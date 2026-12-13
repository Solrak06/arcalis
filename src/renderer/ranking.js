// Ranking personal: tus notas de 0 a 10 ordenadas, con podio, lista y tier list.
// Además de la biblioteca, admite juegos que no tienes (los que jugaste en otra
// consola, en casa de un amigo, hace años…). Esos viven en state.rankGames y el
// proceso principal les busca la misma información que a la biblioteca
// (portada, fondo, logo, capturas, descripción, géneros, reseñas de Steam).

const STEAM_IMG = 'https://shared.steamstatic.com/store_item_assets/steam/apps';
const RK_TIERS = [
  { id: 'S', min: 9, color: '#ff4d6d' },
  { id: 'A', min: 8, color: '#ff9f43' },
  { id: 'B', min: 7, color: '#ffd84d' },
  { id: 'C', min: 6, color: '#3ddc97' },
  { id: 'D', min: 5, color: '#5aa9ff' },
  { id: 'F', min: -1, color: '#9b8cff' },
];
const RK_SORTS = [
  ['score', 'Por nota'],
  ['above', 'Te gusta más que a la gente'],
  ['below', 'Te gusta menos que a la gente'],
  ['year', 'Año de salida'],
  ['recent', 'Añadidos hace poco'],
  ['name', 'Nombre'],
];
const RK_PLATFORMS = ['PC', 'PS5', 'PS4', 'PS3', 'PS2', 'PS1', 'PSP', 'PS Vita', 'Switch', 'Wii U', 'Wii', 'GameCube', 'N64', 'SNES', 'NES', 'Xbox Series', 'Xbox One', 'Xbox 360', 'Xbox', 'Game Boy', 'GBA', 'Nintendo DS', '3DS', 'Mega Drive', 'Móvil', 'Recreativa'];

function rkNorm(s) {
  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
}
function rkSame(a, b) {
  const appA = a.steamAppId || a.appId;
  const appB = b.steamAppId || b.appId;
  return (appA && appB && String(appA) === String(appB)) || (!!rkNorm(a.name) && rkNorm(a.name) === rkNorm(b.name));
}
// Estado en el ranking: 'rated' (con nota), 'notrec' (jugado y no lo
// recomiendas) o 'pending' (por jugar). En la biblioteca, la nota manda.
function rkStatusOf(x) {
  if (x.userScore !== undefined || x.exePath !== undefined) return x.userScore != null ? 'rated' : x.rankStatus || null;
  return x.status || (x.score == null ? 'pending' : 'rated');
}
const RK_STATUS = { rated: '🏆 Con nota', notrec: '👎 No recomendado', pending: '📋 Pendiente' };
function rkStatusHtml(cur, attr) {
  return `<div class="seg rk-status">${Object.entries(RK_STATUS).map(([k, l]) => `<button class="${cur === k ? 'active' : ''}" ${attr}="${k}">${l}</button>`).join('')}</div>`;
}
function rkExactHtml(score) {
  return `<label class="rk-exact">Nota exacta<input type="number" min="0" max="10" step="0.1" value="${score ?? ''}" placeholder="7,8" data-rk-exact></label>`;
}
function rkYear(date) {
  return /^\d{4}/.exec(date || '')?.[0] || '';
}
// Si una imagen no carga (la CSP no deja usar onerror en línea): prueba la
// cabecera de Steam y, si tampoco, se queda el dibujo con las iniciales.
function rkImgError(e) {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.closest('.rk-cover')) return;
  if (img.dataset.fallback) {
    img.src = img.dataset.fallback;
    img.classList.add('wide');
    delete img.dataset.fallback;
  } else img.remove();
}

const ranking = {
  section: 'rated', // rated | pending | notrec
  view: 'list', // list | tiers
  filter: 'all', // all | library | extra
  sort: 'score',
  genre: '',
  open: null, // ficha abierta de un juego añadido: { id, m }
  timer: 0,

  extras() {
    return state.rankGames || [];
  },
  extraById(id) {
    return this.extras().find((r) => r.id === id);
  },

  libEntry(g) {
    return {
      key: g.id, lib: true, g, id: g.id, name: g.name, score: score10(g.userScore), note: g.rankNote || '',
      img: g.cover ? mediaUrl(g.cover, 320) : g.background ? mediaUrl(g.background, 480) : '',
      wide: !!g.coverWide || (!g.cover && !!g.background),
      genres: g.genres || [], year: rkYear(g.releaseDate), community: g.communityScore, critic: g.criticScore, added: g.added || '',
    };
  },

  extraEntry(r) {
    const steam = r.steamAppId && !r.cover && !r.background;
    return {
      key: `x:${r.id}`, lib: false, r, id: r.id, name: r.name, score: r.score, note: r.note || '', platform: r.platform || '', playedYear: r.playedYear,
      // Mientras se descarga la información se enseña la portada directa de Steam.
      img: r.cover ? mediaUrl(r.cover, 320) : r.background ? mediaUrl(r.background, 480) : steam ? `${STEAM_IMG}/${r.steamAppId}/library_600x900.jpg` : '',
      wide: !r.cover && !!r.background,
      fallback: steam ? `${STEAM_IMG}/${r.steamAppId}/header.jpg` : '',
      loading: r.metaState === 'pending' || r.metaState === 'loading',
      genres: r.genres || [], year: rkYear(r.releaseDate), community: r.communityScore, critic: r.criticScore, added: r.added || '',
    };
  },

  allEntries(status = 'rated') {
    const lib = state.games.filter((g) => rkStatusOf(g) === status && (!g.hidden || state.settings.showHidden)).map((g) => this.libEntry(g));
    return [...lib, ...this.extras().filter((r) => rkStatusOf(r) === status).map((r) => this.extraEntry(r))];
  },

  // Nota de referencia de la gente: reseñas de Steam y, si no hay, Metacritic.
  ref(e) {
    if (e.community != null) return { v: e.community / 10, label: 'Steam' };
    if (e.critic != null) return { v: e.critic / 10, label: 'Metacritic' };
    return null;
  },
  delta(e) {
    const r = this.ref(e);
    return r ? e.score - r.v : null;
  },

  byScore(a, b) {
    return b.score - a.score || a.name.localeCompare(b.name, 'es', { numeric: true });
  },

  entries() {
    let list = this.allEntries();
    if (this.filter === 'library') list = list.filter((e) => e.lib);
    if (this.filter === 'extra') list = list.filter((e) => !e.lib);
    if (this.genre) list = list.filter((e) => e.genres.includes(this.genre));
    return list.sort((a, b) => this.byScore(a, b));
  },

  sorted(list) {
    const d = (e) => this.delta(e);
    const out = [...list];
    if (this.sort === 'above') return out.filter((e) => d(e) != null).sort((a, b) => d(b) - d(a));
    if (this.sort === 'below') return out.filter((e) => d(e) != null).sort((a, b) => d(a) - d(b));
    if (this.sort === 'year') return out.sort((a, b) => (b.year || '0').localeCompare(a.year || '0') || this.byScore(a, b));
    if (this.sort === 'recent') return out.sort((a, b) => String(b.added).localeCompare(String(a.added)));
    if (this.sort === 'name') return out.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
    return out;
  },

  coverHtml(e, cls = '') {
    const ph = `<div class="rk-ph" style="background:${placeholderCover({ name: e.name })}"><span>${esc(initials(e.name))}</span></div>`;
    const img = e.img ? `<img class="${e.wide ? 'wide' : ''}" src="${esc(e.img)}" loading="lazy" decoding="async" alt="" ${e.fallback ? `data-fallback="${esc(e.fallback)}"` : ''}>` : '';
    return `<div class="rk-cover ${cls} ${e.loading ? 'loading' : ''}">${ph}${img}${e.loading ? '<i class="rk-spin"></i>' : ''}</div>`;
  },

  deltaHtml(e) {
    const r = this.ref(e);
    if (!r) return '<span class="rk-delta none" data-tip="Sin nota de la comunidad">·</span>';
    const d = e.score - r.v;
    const cls = Math.abs(d) < 0.5 ? 'eq' : d > 0 ? 'up' : 'down';
    const txt = cls === 'eq' ? '=' : `${d > 0 ? '▲' : '▼'}${fmtScore10(Math.round(Math.abs(d) * 10) / 10)}`;
    return `<span class="rk-delta ${cls}" data-tip="${r.label}: ${fmtScore10(Math.round(r.v * 10) / 10)} · tú: ${fmtScore10(e.score)}">${txt}</span>`;
  },

  subLine(e) {
    if (e.loading) return 'Buscando portada e información…';
    const where = e.lib ? `En tu biblioteca · ${playedLabel(e.g)}` : `${e.platform ? `Jugado en ${e.platform}` : 'Fuera de tu biblioteca'}${e.playedYear ? ` en ${e.playedYear}` : ''}`;
    return [where, e.genres.slice(0, 2).join(', '), e.note ? `«${e.note}»` : ''].filter(Boolean).map(esc).join(' · ');
  },

  insightsHtml() {
    const all = this.allEntries();
    if (all.length < 3) return '';
    const byGenre = new Map();
    for (const e of all) for (const g of e.genres) byGenre.set(g, [...(byGenre.get(g) || []), e.score]);
    const genres = [...byGenre]
      .filter(([, s]) => s.length >= 2)
      .map(([g, s]) => ({ g, n: s.length, avg: s.reduce((a, b) => a + b, 0) / s.length }))
      .sort((a, b) => b.avg - a.avg || b.n - a.n)
      .slice(0, 4);
    const withRef = all.filter((e) => this.delta(e) != null);
    const gem = withRef.sort((a, b) => this.delta(b) - this.delta(a))[0];
    const clash = [...withRef].sort((a, b) => this.delta(a) - this.delta(b))[0];
    const cards = [];
    if (genres.length) {
      cards.push(`<div class="rk-ins"><small>TUS GÉNEROS FAVORITOS</small><div class="rk-gchips">${genres
        .map((x) => `<button class="${this.genre === x.g ? 'on' : ''}" data-rk-genre="${esc(x.g)}" style="--h:${scoreHue(x.avg)}">${esc(x.g)} <b>${fmtScore10(Math.round(x.avg * 10) / 10)}</b><em>${x.n}</em></button>`)
        .join('')}</div></div>`);
    }
    const pick = (e, label, txt) => `<button class="rk-ins rk-insg" data-rk-open="${esc(e.key)}">${this.coverHtml(e, 'xs')}<span><small>${label}</small><b>${esc(e.name)}</b><em>${txt}</em></span></button>`;
    if (gem && this.delta(gem) >= 1) cards.push(pick(gem, 'TU JOYA INCOMPRENDIDA', `Le das ${fmtScore10(Math.round(this.delta(gem) * 10) / 10)} más que ${this.ref(gem).label}`));
    if (clash && clash !== gem && this.delta(clash) <= -1) cards.push(pick(clash, 'DONDE NO COINCIDES', `Le das ${fmtScore10(Math.round(-this.delta(clash) * 10) / 10)} menos que ${this.ref(clash).label}`));
    return cards.length ? `<div class="rk-insights">${cards.join('')}</div>` : '';
  },

  render({ quiet = false } = {}) {
    const root = $('#page-ranking');
    if (!root) return;
    if (this.section !== 'rated') return this.renderShelf(root, quiet);
    const all = this.entries();
    const everything = this.allEntries();
    const libN = everything.filter((e) => e.lib).length;
    const extN = everything.length - libN;
    const avg = all.length ? all.reduce((n, e) => n + e.score, 0) / all.length : null;
    const pending = state.games.filter((g) => g.userScore == null && (g.playtime || 0) >= 600 && !g.hidden).sort((a, b) => (b.playtime || 0) - (a.playtime || 0));
    const genres = [...new Set(everything.flatMap((e) => e.genres))].sort((a, b) => a.localeCompare(b, 'es'));
    if (this.genre && !genres.includes(this.genre)) this.genre = '';
    const podium = this.view === 'list' && this.sort === 'score' && all.length >= 3;
    const pos = new Map(all.map((e, i) => [e.key, i + 1]));
    const list = this.sorted(all);
    const seg = (key, val, label) => `<button class="${this[key] === val ? 'active' : ''}" data-rk-${key}="${val}">${label}</button>`;
    const scroll = root.scrollTop;

    root.innerHTML = `<div class="rk ${quiet ? 'quiet' : ''}">
      <header class="rk-head">
        <div><small>TU RANKING PERSONAL</small><h1>RANKING</h1>
          <p>${all.length ? `${all.length} ${all.length === 1 ? 'juego' : 'juegos'}${this.genre ? ` de ${esc(this.genre)}` : ''} · nota media <b style="color:hsl(${scoreHue(avg)} 80% 62%)">${fmtScore10(Math.round(avg * 10) / 10)}</b>` : everything.length ? 'Ningún juego con este filtro.' : 'Puntúa tus juegos de 0 a 10 y aparecerán aquí, ordenados.'}</p></div>
        <div class="rk-tools">
          ${this.sectionSeg()}
          <div class="seg">${seg('filter', 'all', `Todos <em>${libN + extN}</em>`)}${seg('filter', 'library', `Biblioteca <em>${libN}</em>`)}${seg('filter', 'extra', `Añadidos <em>${extN}</em>`)}</div>
          <div class="seg">${seg('view', 'list', '🏆 Lista')}${seg('view', 'tiers', '🔠 Tier list')}</div>
          ${this.view === 'list' ? `<select class="rk-sel" data-rk-sort title="Ordenar">${RK_SORTS.map(([v, l]) => `<option value="${v}" ${this.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
          ${genres.length ? `<select class="rk-sel" data-rk-gsel title="Género"><option value="">Todos los géneros</option>${genres.map((g) => `<option ${this.genre === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
          <button class="btn" data-rk-copy title="Copiar el ranking como texto">📋</button>
          <button class="btn primary" data-rk-add>＋ Añadir juego</button>
        </div>
      </header>
      ${!everything.length ? `<div class="rk-empty deco"><span>🏆</span><b>Aún no hay nada que rankear</b><small>Pon nota a tus juegos desde su ficha, desde el resumen al terminar de jugar o aquí abajo. También puedes añadir juegos que no tienes: los que jugaste en otra consola o hace años. Arcalis les busca portada, capturas y descripción igual que a los tuyos.</small><button class="btn primary" data-rk-add>＋ Añadir un juego al ranking</button></div>` : ''}
      ${this.insightsHtml()}
      ${all.length && this.view === 'list' ? `
        ${podium ? `<div class="rk-podium">${[1, 0, 2].map((i) => this.podiumHtml(all[i], i)).join('')}</div>` : ''}
        ${this.sort !== 'score' && list.length < all.length ? `<p class="muted rk-hint">Solo salen los ${list.length} juegos que tienen nota de la comunidad (Steam o Metacritic).</p>` : ''}
        <div class="rk-list">${(podium ? list.slice(3) : list).map((e, i) => this.rowHtml(e, pos.get(e.key), i)).join('')}</div>` : ''}
      ${all.length && this.view === 'tiers' ? this.tiersHtml(all) : ''}
      ${pending.length && !this.genre && this.filter !== 'extra' ? `<section class="rk-pending">
        <h3>🎯 Jugados sin nota <em>${pending.length}</em></h3>
        <p>Juegos a los que has jugado al menos 10 minutos y todavía no tienen nota.</p>
        <div class="rk-pgrid">${pending.slice(0, 12).map((g) => `<div class="rk-pcard detail" data-id="${g.id}">${this.coverHtml({ name: g.name, img: g.cover ? mediaUrl(g.cover, 200) : '' })}<div><b>${esc(g.name)}</b><small>${playedLabel(g)}</small>${ratingHtml(null, { compact: true })}</div></div>`).join('')}</div>
      </section>` : ''}
    </div>`;
    if (quiet) root.scrollTop = scroll;
  },

  // Repintado agrupado y sin animaciones de entrada (llegan datos por detrás).
  renderSoon() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => state.page === 'ranking' && this.render({ quiet: true }), 200);
  },

  sectionSeg() {
    const n = (st) => this.allEntries(st).length;
    const b = (st, label) => `<button class="${this.section === st ? 'active' : ''}" data-rk-section="${st}">${label} <em>${n(st)}</em></button>`;
    return `<div class="seg rk-sections">${b('rated', '🏆 Ranking')}${b('pending', '📋 Pendientes')}${b('notrec', '👎 No recomendados')}</div>`;
  },

  // Pendientes y no recomendados: estantería de portadas, sin nota.
  renderShelf(root, quiet) {
    const pend = this.section === 'pending';
    let list = this.allEntries(this.section).sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
    const genres = [...new Set(list.flatMap((e) => e.genres))].sort((a, b) => a.localeCompare(b, 'es'));
    if (this.genre && !genres.includes(this.genre)) this.genre = '';
    if (this.genre) list = list.filter((e) => e.genres.includes(this.genre));
    root.innerHTML = `<div class="rk ${quiet ? 'quiet' : ''}">
      <header class="rk-head">
        <div><small>${pend ? 'TU LISTA DE PENDIENTES' : 'JUGADOS Y NO RECOMENDADOS'}</small><h1>${pend ? 'PENDIENTES' : 'NO RECOMENDADOS'}</h1>
          <p>${list.length} ${list.length === 1 ? 'juego' : 'juegos'}${pend ? ' por jugar. Cuando juegues uno, ábrelo y ponle nota: pasará al ranking.' : ' que jugaste y no recomendarías.'}</p></div>
        <div class="rk-tools">
          ${this.sectionSeg()}
          ${genres.length ? `<select class="rk-sel" data-rk-gsel title="Género"><option value="">Todos los géneros</option>${genres.map((g) => `<option ${this.genre === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
          <button class="btn primary" data-rk-add>＋ Añadir juego</button>
        </div>
      </header>
      ${list.length ? `<div class="rk-shelf">${list.map((e, i) => `<button class="rk-sc ${e.loading ? 'loading' : ''}" data-rk-open="${esc(e.key)}" style="--d:${Math.min(i, 40) * 15}ms">${this.coverHtml(e)}<b>${esc(e.name)}</b><small>${e.lib ? '📚 En tu biblioteca' : esc([e.year, e.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ')) || '&nbsp;'}</small></button>`).join('')}</div>`
        : `<div class="rk-empty deco"><span>${pend ? '📋' : '👎'}</span><b>${pend ? 'No tienes pendientes' : 'Nada por aquí'}</b><small>Al añadir un juego o desde su ficha puedes marcarlo como ${pend ? 'pendiente' : 'no recomendado'}.</small></div>`}
    </div>`;
  },

  podiumHtml(e, i) {
    const medal = ['🥇', '🥈', '🥉'][i];
    return `<button class="rk-pod p${i + 1}" data-rk-open="${esc(e.key)}" style="--h:${scoreHue(e.score)};--i:${i}">
      <span class="rk-medal">${medal}</span>
      ${this.coverHtml(e)}
      <b class="rk-pname">${esc(e.name)}</b>
      <span class="rk-pscore">${fmtScore10(e.score)}<small>/10</small></span>
      <span class="rk-step"><i>${i + 1}</i></span>
    </button>`;
  },

  rowHtml(e, pos, i) {
    return `<button class="rk-row ${e.loading ? 'loading' : ''}" data-rk-open="${esc(e.key)}" style="--h:${scoreHue(e.score)};--d:${Math.min(i, 30) * 25}ms">
      <span class="rk-pos">${pos}</span>
      ${this.coverHtml(e, 'sm')}
      <span class="rk-name"><b>${esc(e.name)}${e.lib ? '' : ' <i class="rk-tag">AÑADIDO</i>'}</b><small>${this.subLine(e)}</small></span>
      ${this.deltaHtml(e)}
      <span class="rk-bar"><i style="width:${e.score * 10}%"></i></span>
      <span class="rk-score">${fmtScore10(e.score)}</span>
    </button>`;
  },

  tiersHtml(all) {
    return `<div class="rk-tiers">${RK_TIERS.map((t, k) => {
      const items = all.filter((e) => e.score >= t.min && (k === 0 || e.score < RK_TIERS[k - 1].min));
      return `<div class="rk-tier" style="--tc:${t.color}"><span class="rk-tl">${t.id}<small>${k === RK_TIERS.length - 1 ? '< 3' : `${t.min}+`}</small></span>
        <div class="rk-ti">${items.map((e) => `<button class="rk-tc" data-rk-open="${esc(e.key)}" data-tip="${esc(e.name)} · ${fmtScore10(e.score)}">${this.coverHtml(e)}<em>${fmtScore10(e.score)}</em></button>`).join('') || '<span class="muted">—</span>'}</div></div>`;
    }).join('')}</div>`;
  },

  // Guarda cambios de un juego añadido y actualiza el estado local.
  async update(id, patch) {
    try {
      const r = await api.rankUpdate(id, patch);
      const i = state.rankGames.findIndex((x) => x.id === id);
      if (i >= 0) state.rankGames[i] = r;
      return r;
    } catch (err) {
      toast(err.message, 'error');
      return null;
    }
  },

  openEntry(key) {
    if (key.startsWith('x:')) return this.ficha(key.slice(2));
    const g = gameById(key);
    if (!g) return;
    const m = openModal(
      `<div class="mhead"><h3>${esc(g.name)}</h3></div>
       <div class="mbody detail rk-edit" data-id="${g.id}">
         ${rkStatusHtml(rkStatusOf(g) || 'rated', 'data-rk-lstatus')}
         ${ratingHtml(g.userScore)}
         ${rkExactHtml(score10(g.userScore))}
         <label class="rk-lbl">Comentario para el ranking<input id="rk-note" maxlength="80" value="${esc(g.rankNote || '')}" placeholder="Opcional: «el mejor final que he visto»"></label>
       </div>
       <div class="mfoot"><button class="btn ghost" data-rk-sheet>Ver ficha</button><button class="btn primary" data-close>Hecho</button></div>`,
      { cls: 'small', onClose: () => this.render({ quiet: true }) }
    );
    $('#rk-note', m.el).addEventListener('change', (e) => patchGame(g.id, { rankNote: e.target.value.trim() }));
    const redraw = () => {
      const cur = gameById(g.id);
      $('.rating', m.el).outerHTML = ratingHtml(cur?.userScore);
      $('.rk-status', m.el).outerHTML = rkStatusHtml(rkStatusOf(cur) || 'rated', 'data-rk-lstatus');
      $('[data-rk-exact]', m.el).value = score10(cur?.userScore) ?? '';
    };
    m.el.addEventListener('change', async (e) => {
      if (!e.target.matches('[data-rk-exact]')) return;
      const v = e.target.value === '' ? null : Math.max(0, Math.min(10, Math.round(+e.target.value * 10) / 10));
      await patchGame(g.id, { userScore: v == null ? null : Math.round(v * 10), rankStatus: null });
      redraw();
    });
    m.el.addEventListener('click', async (e) => {
      if (e.target.closest('.rnum, .rating-clear')) setTimeout(redraw, 150);
      const st = e.target.closest('[data-rk-lstatus]');
      if (st) {
        const v = st.dataset.rkLstatus;
        if (v !== 'rated') await patchGame(g.id, { userScore: null, rankStatus: v });
        else await patchGame(g.id, { rankStatus: null });
        return redraw();
      }
      if (e.target.closest('[data-rk-sheet]')) {
        m.close();
        if (state.settings.view === 'showcase') await saveSettings({ view: 'details' });
        selectGame(g.id, { scroll: true });
      }
    });
  },

  // Ficha de un juego que no está en la biblioteca.
  ficha(id) {
    const r = this.extraById(id);
    if (!r) return;
    const m = openModal(
      `<div class="rkf-dyn"></div>
       <div class="mbody rkf-form">
         ${rkStatusHtml(rkStatusOf(r), 'data-rkf-status')}
         <div class="rk-lbl">Tu nota<div data-local-rating>${ratingHtml(r.score != null ? r.score * 10 : null)}</div></div>
         ${rkExactHtml(r.score)}
         <div class="rkf-row">
           <label class="rk-lbl">Dónde lo jugaste<input data-f="platform" maxlength="30" value="${esc(r.platform || '')}" placeholder="PS2, Switch, PC…" list="rk-plats"></label>
           <label class="rk-lbl">Cuándo (año)<input data-f="playedYear" type="number" min="1970" max="${new Date().getFullYear()}" value="${r.playedYear || ''}" placeholder="${new Date().getFullYear()}"></label>
         </div>
         <label class="rk-lbl">Comentario<input data-f="note" maxlength="120" value="${esc(r.note || '')}" placeholder="Opcional: «el mejor final que he visto»"></label>
         ${this.platformList()}
       </div>
       <div class="mfoot"><button class="btn danger" data-rkf-del>Quitar</button><span style="flex:1"></span><button class="btn" data-rkf-change title="Buscarlo con otro nombre o elegir otro juego de Steam">🔎 Cambiar juego</button><button class="btn" data-rkf-refresh title="Volver a descargar portada e información">↻</button><button class="btn primary" data-close>Hecho</button></div>`,
      { cls: 'rk-ficha', onClose: () => ((this.open = null), state.page === 'ranking' && this.render({ quiet: true })) }
    );
    this.open = { id, m };
    this.fillFicha();
    m.el.addEventListener('error', rkImgError, true);
    m.el.addEventListener('change', async (e) => {
      const f = e.target.closest('[data-f]');
      if (f) await this.update(id, { [f.dataset.f]: f.value });
      if (e.target.matches('[data-rk-exact]') && e.target.value !== '') {
        const r2 = await this.update(id, { score: e.target.value, status: 'rated' });
        if (r2) this.syncFichaForm(r2);
      }
    });
    m.el.addEventListener('click', async (e) => {
      const t = e.target;
      const n = t.closest('[data-local-rating] .rnum');
      if (n) {
        const score = +n.dataset.score;
        $('[data-local-rating]', m.el).innerHTML = ratingHtml(score * 10);
        sfx.blip(500 + score * 80, 0.05);
        const r2 = await this.update(id, { score, status: 'rated' });
        if (r2) this.syncFichaForm(r2);
        return this.fillFicha();
      }
      const st = t.closest('[data-rkf-status]');
      if (st) {
        const r2 = await this.update(id, { status: st.dataset.rkfStatus, ...(st.dataset.rkfStatus !== 'rated' ? { score: null } : {}) });
        if (r2) this.syncFichaForm(r2);
        if (st.dataset.rkfStatus === 'rated' && r2?.score == null) toast('Ponle una nota para que entre en el ranking', 'info');
        return this.fillFicha();
      }
      const shot = t.closest('[data-rkf-shot]');
      if (shot) return openGallery(this.extraById(id), +shot.dataset.rkfShot);
      const link = t.closest('[data-rkf-link]');
      if (link) return api.openExternal(link.dataset.rkfLink);
      if (t.closest('[data-rkf-refresh]')) {
        await this.update(id, { refresh: true });
        return this.fillFicha();
      }
      if (t.closest('[data-rkf-change]')) {
        m.close();
        return this.dialog(this.extraById(id));
      }
      if (t.closest('[data-rkf-del]')) {
        const cur = this.extraById(id);
        if (!(await confirmDialog('Quitar del ranking', `¿Quitar <b>${esc(cur.name)}</b> de tu ranking?`, 'Quitar', true))) return;
        await api.rankDelete(id);
        state.rankGames = state.rankGames.filter((x) => x.id !== id);
        m.close();
      }
    });
  },

  syncFichaForm(r) {
    const m = this.open?.m;
    if (!m) return;
    $('.rk-status', m.el).outerHTML = rkStatusHtml(rkStatusOf(r), 'data-rkf-status');
    $('[data-local-rating]', m.el).innerHTML = ratingHtml(r.score != null ? r.score * 10 : null);
    $('[data-rk-exact]', m.el).value = r.score ?? '';
  },

  // Parte de la ficha que cambia cuando llega la información descargada.
  fillFicha() {
    if (!this.open) return;
    const { id, m } = this.open;
    const r = this.extraById(id);
    if (!r) return m.close();
    const e = this.extraEntry(r);
    const ref = this.ref(e);
    const d = e.score != null ? this.delta(e) : null;
    const media = [...(r.trailer ? [{ thumb: r.trailer.thumb, video: true }] : []), ...(r.screenshots || [])];
    const state_ = e.loading
      ? '<span class="rkf-state"><i class="rk-spin"></i> Buscando portada, capturas e información…</span>'
      : r.metaState === 'none'
        ? '<span class="rkf-state warn">No lo he encontrado en Steam ni en Wikipedia. Prueba «Cambiar juego» con otro nombre.</span>'
        : r.metaState === 'offline'
          ? '<span class="rkf-state warn">Sin conexión: la información se buscará más tarde.</span>'
          : '';
    const meta = [rkYear(r.releaseDate), (r.developers || []).slice(0, 2).join(', ')].filter(Boolean);
    $('.rkf-dyn', m.el).innerHTML = `
      <div class="rkf-hero" style="--gc:${r.color || 'var(--accent)'}">
        ${r.background ? `<div class="rkf-bg" style="background-image:url(&quot;${mediaUrl(r.background, 900)}&quot;)"></div>` : r.steamAppId ? `<div class="rkf-bg" style="background-image:url(&quot;${STEAM_IMG}/${r.steamAppId}/library_hero.jpg&quot;)"></div>` : ''}
        <div class="rkf-shade"></div>
        <div class="rkf-head">
          ${this.coverHtml({ ...e, img: r.cover ? mediaUrl(r.cover, 360) : e.img }, 'rkf-cover')}
          <div class="rkf-title">
            <small class="rkf-kicker">FUERA DE TU BIBLIOTECA${r.platform ? ` · ${esc(r.platform.toUpperCase())}` : ''}</small>
            ${r.logo ? `<img class="rkf-logo" src="${mediaUrl(r.logo, 520)}" alt="${esc(r.name)}">` : `<h2>${esc(r.name)}</h2>`}
            ${meta.length ? `<div class="rkf-meta">${meta.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
            ${r.genres?.length ? `<div class="rkf-genres">${r.genres.slice(0, 5).map((g) => `<span>${esc(g)}</span>`).join('')}</div>` : ''}
            ${state_}
          </div>
          ${rkStatusOf(r) === 'rated' && r.score != null ? `<div class="rkf-big" style="--h:${scoreHue(r.score)}"><b>${fmtScore10(r.score)}</b><small>/10</small><em>${scoreWord(r.score)}</em></div>` : `<div class="rkf-big st"><em>${RK_STATUS[rkStatusOf(r)] || 'Sin nota'}</em></div>`}
        </div>
      </div>
      <div class="rkf-info">
        ${ref && d != null && r.score != null ? `<div class="rkf-cmp">${scoreRing(r.communityScore, 'Steam')}${scoreRing(r.criticScore, 'Metacritic')}<p>${Math.abs(d) < 0.5 ? `Opinas casi lo mismo que ${ref.label}.` : d > 0 ? `Le das <b>${fmtScore10(Math.round(d * 10) / 10)}</b> puntos más que ${ref.label}: te gustó más que a la mayoría.` : `Le das <b>${fmtScore10(Math.round(-d * 10) / 10)}</b> puntos menos que ${ref.label}: no te convenció tanto como a la mayoría.`}${r.reviewDesc ? `<small>Reseñas de Steam: ${esc(r.reviewDesc)}${r.reviewCount ? ` (${r.reviewCount.toLocaleString('es-ES')})` : ''}</small>` : ''}</p></div>` : ''}
        ${r.shortDescription ? `<p class="rkf-desc">${esc(r.shortDescription)}</p>` : ''}
        ${media.length ? `<div class="rkf-shots">${media.slice(0, 6).map((it, n) => `<button data-rkf-shot="${n}" class="${it.video ? 'video' : ''}"><img src="${esc(it.thumb)}" loading="lazy" alt="">${it.video ? '<span class="shot-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></span>' : ''}</button>`).join('')}</div>` : ''}
        ${r.links?.length ? `<div class="rkf-links">${r.links.map((l) => `<button class="btn ghost sm" data-rkf-link="${esc(l.url)}">${esc(l.name)} ↗</button>`).join('')}</div>` : ''}
      </div>`;
  },

  platformList() {
    return `<datalist id="rk-plats">${RK_PLATFORMS.map((p) => `<option value="${p}">`).join('')}</datalist>`;
  },

  // Añadir (o cambiar) un juego que no está en la biblioteca. La búsqueda es la
  // de Steam; si no está, se guarda con el nombre escrito y se prueba Wikipedia.
  dialog(edit = null) {
    let pick = edit?.steamAppId ? { appId: edit.steamAppId, name: edit.name } : null;
    let score = edit ? edit.score : null;
    let status = edit ? rkStatusOf(edit) : 'rated';
    let results = [];
    const year = new Date().getFullYear();
    const m = openModal(
      `<div class="mhead"><h3>${edit ? 'Cambiar juego' : 'Añadir al ranking'}</h3></div>
       <div class="mbody rk-add">
         ${edit ? '' : '<p class="muted">Para juegos que no tienes en la biblioteca: los que jugaste en otra consola, en casa de un amigo, hace años… Arcalis les busca portada, capturas y descripción igual que a los tuyos.</p>'}
         <label class="rk-lbl">Nombre del juego<input id="rk-q" value="${esc(edit?.name || '')}" placeholder="Busca en Steam o escribe el nombre" spellcheck="false" autocomplete="off"></label>
         <div class="rk-results"></div>
         <div class="rk-lbl">¿Lo has jugado?${rkStatusHtml(status, 'data-rk-dstatus')}</div>
         <div class="rk-lbl rk-dscore ${status !== 'rated' ? 'hidden' : ''}">Tu nota<div data-local-rating>${ratingHtml(score != null ? score * 10 : null)}</div>${rkExactHtml(score)}</div>
         ${edit ? '' : `<div class="rkf-row">
           <label class="rk-lbl">Dónde lo jugaste<input id="rk-plat" maxlength="30" placeholder="PS2, Switch, PC…" list="rk-plats" value="${esc(this.lastPlatform || '')}"></label>
           <label class="rk-lbl">Cuándo (año)<input id="rk-year" type="number" min="1970" max="${year}" placeholder="${year}"></label>
         </div>
         <label class="rk-lbl">Comentario<input id="rk-note" maxlength="120" placeholder="Opcional"></label>`}
         ${this.platformList()}
       </div>
       <div class="mfoot"><button class="btn" data-close>Cancelar</button>${edit ? '' : '<button class="btn" data-rk-save="more" title="Añadir y dejar la ventana abierta para el siguiente">Añadir y otro</button>'}<button class="btn primary" data-rk-save>${edit ? 'Guardar' : 'Añadir'}</button></div>`,
      { cls: 'rk-modal', onClose: () => state.page === 'ranking' && this.render({ quiet: true }) }
    );
    const q = $('#rk-q', m.el);
    const box = $('.rk-results', m.el);
    m.el.addEventListener('error', (e) => e.target instanceof HTMLImageElement && e.target.closest('.rk-picked, .rk-res') && (e.target.style.visibility = 'hidden'), true);

    const libMatch = (c) => state.games.find((g) => rkSame(g, c));
    const extraMatch = (c) => this.extras().find((r) => r.id !== edit?.id && rkSame(r, c));
    // Aviso si ya lo tienes (en la biblioteca o en el ranking), con atajo.
    const dupHtml = (c) => {
      const g = libMatch(c);
      if (g) return `<div class="rk-dup">📚 <span><b>${esc(g.name)}</b> ya está en tu biblioteca${g.userScore != null ? ` con un ${fmtScore10(score10(g.userScore))}` : ''}.</span><button class="btn sm" data-rk-golib="${g.id}">Puntuarlo allí</button></div>`;
      const r = extraMatch(c);
      if (r) return `<div class="rk-dup">🏆 <span><b>${esc(r.name)}</b> ya está en tu ${rkStatusOf(r) === 'rated' ? `ranking con un ${fmtScore10(r.score)}` : rkStatusOf(r) === 'pending' ? 'lista de pendientes' : 'lista de no recomendados'}.</span><button class="btn sm" data-rk-goext="${r.id}">Abrirlo</button></div>`;
      return '';
    };
    const showPicked = () => {
      box.innerHTML = `<div class="rk-picked"><img src="${STEAM_IMG}/${pick.appId}/header.jpg" alt=""><span>✔ ${esc(pick.name)}<small>Se descargarán portada, fondo, logo, capturas y descripción</small></span></div>${dupHtml({ name: pick.name, appId: pick.appId })}`;
    };
    const search = debounce(async () => {
      const term = q.value.trim();
      if (term.length < 2 || (pick && pick.name === term)) return pick ? showPicked() : (box.innerHTML = '');
      box.innerHTML = '<div class="muted rk-searching">Buscando en Steam…</div>';
      try {
        const res = (await api.metaSearch(term)).filter((x) => !/soundtrack|\bost\b|artbook|season pass/i.test(x.name));
        if (q.value.trim() !== term) return;
        results = res.slice(0, 6);
        box.innerHTML = results.length
          ? results.map((x, i) => {
            const tag = libMatch({ name: x.name, appId: x.id }) ? '<em>📚 En tu biblioteca</em>' : extraMatch({ name: x.name, appId: x.id }) ? '<em>🏆 Ya en el ranking</em>' : '';
            return `<button class="rk-res ${i === 0 ? 'first' : ''}" data-app="${esc(x.id)}" data-name="${esc(x.name)}"><img src="${STEAM_IMG}/${esc(x.id)}/capsule_184x69.jpg" alt=""><span>${esc(x.name)}</span>${tag}</button>`;
          }).join('') + '<small class="muted rk-searching">Intro elige el primero. ¿No sale? Escribe el nombre completo y se buscará también en Wikipedia.</small>'
          : `<div class="muted rk-searching">No está en Steam: se añadirá con este nombre y se buscará en Wikipedia.</div>${dupHtml({ name: term })}`;
      } catch {
        box.innerHTML = '<div class="muted rk-searching">Sin conexión: se añadirá con este nombre y se buscará la información más tarde.</div>';
      }
    }, 350);
    const choose = (el) => {
      pick = { appId: el.dataset.app, name: el.dataset.name.replace(/[™®©]/g, '').trim() };
      q.value = pick.name;
      showPicked();
    };
    m.el.addEventListener('change', (e) => {
      if (!e.target.matches('[data-rk-exact]')) return;
      score = e.target.value === '' ? null : Math.max(0, Math.min(10, Math.round(+e.target.value * 10) / 10));
      $('[data-local-rating]', m.el).innerHTML = ratingHtml(score != null ? score * 10 : null);
    });
    q.addEventListener('input', () => {
      if (pick && pick.name !== q.value.trim()) pick = null;
      search();
    });
    q.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const first = $('.rk-res', box);
      if (first && !pick) choose(first);
    });
    setTimeout(() => (q.focus(), edit && q.select()), 50);

    const save = async (more) => {
      const name = q.value.trim();
      if (!name) return toast('Escribe el nombre del juego', 'error');
      if (status === 'rated' && score == null) return toast('Ponle una nota de 0 a 10', 'error');
      if (status !== 'rated') score = null;
      const appId = pick && pick.name === name ? pick.appId : null;
      const cand = { name, appId };
      if (libMatch(cand)) return toast('Ese juego ya está en tu biblioteca: puntúalo allí', 'error'), (box.innerHTML = dupHtml(cand));
      if (extraMatch(cand)) return toast('Ese juego ya está en tu ranking', 'error'), (box.innerHTML = dupHtml(cand));
      if (edit) {
        // Nombre cambiado sin elegir de Steam: se vuelve a buscar por el nombre nuevo.
        const changed = appId !== (edit.steamAppId || null) || rkNorm(name) !== rkNorm(edit.name);
        await this.update(edit.id, { name, score, status, ...(changed ? { appId, refresh: true } : {}) });
        m.close();
        return this.ficha(edit.id);
      }
      const platform = $('#rk-plat', m.el).value.trim();
      let r;
      try {
        r = await api.rankAdd({ name, appId, score, status, platform, playedYear: $('#rk-year', m.el).value, note: $('#rk-note', m.el).value.trim() });
      } catch (err) {
        return toast(err.message, 'error');
      }
      this.lastPlatform = platform;
      state.rankGames.push(r);
      sfx.coin();
      toast(status === 'rated' ? `🏆 ${name} entra en tu ranking con un ${fmtScore10(score)}` : `${status === 'pending' ? '📋' : '👎'} ${name} añadido a ${status === 'pending' ? 'pendientes' : 'no recomendados'}`, 'success');
      if (!more) return m.close();
      // «Añadir y otro»: se queda abierto con la plataforma y el año de antes.
      pick = null;
      score = null;
      results = [];
      q.value = '';
      box.innerHTML = '';
      $('#rk-note', m.el).value = '';
      $('[data-local-rating]', m.el).innerHTML = ratingHtml(null);
      $('[data-rk-exact]', m.el).value = '';
      this.renderSoon();
      q.focus();
    };

    m.el.addEventListener('click', async (e) => {
      const t = e.target;
      const res = t.closest('.rk-res');
      if (res) return choose(res);
      const golib = t.closest('[data-rk-golib]');
      if (golib) return m.close(), this.openEntry(golib.dataset.rkGolib);
      const goext = t.closest('[data-rk-goext]');
      if (goext) return m.close(), this.ficha(goext.dataset.rkGoext);
      const ds = t.closest('[data-rk-dstatus]');
      if (ds) {
        status = ds.dataset.rkDstatus;
        $('.rk-status', m.el).outerHTML = rkStatusHtml(status, 'data-rk-dstatus');
        $('.rk-dscore', m.el).classList.toggle('hidden', status !== 'rated');
        return;
      }
      const n = t.closest('[data-local-rating] .rnum');
      if (n) {
        score = +n.dataset.score;
        $('[data-local-rating]', m.el).innerHTML = ratingHtml(score * 10);
        $('[data-rk-exact]', m.el).value = score;
        sfx.blip(500 + score * 80, 0.05);
        return;
      }
      if (t.closest('[data-local-rating] .rating-clear')) {
        score = null;
        $('[data-local-rating]', m.el).innerHTML = ratingHtml(null);
        return;
      }
      const s = t.closest('[data-rk-save]');
      if (s) return save(s.dataset.rkSave === 'more');
    });
    if (edit && pick) showPicked();
  },

  copy() {
    const all = this.entries();
    const txt = [
      `🏆 Mi ranking de juegos (${playerName()})${this.genre ? ` · ${this.genre}` : ''}`,
      ...all.map((e, i) => `${String(i + 1).padStart(2, ' ')}. ${e.name}${e.platform ? ` (${e.platform})` : ''} — ${fmtScore10(e.score)}/10${e.note ? ` · «${e.note}»` : ''}`),
    ].join('\n');
    navigator.clipboard.writeText(txt).then(() => toast('Ranking copiado al portapapeles', 'success')).catch(() => toast('No se pudo copiar', 'error'));
  },

  // Avisos del proceso principal sobre los juegos añadidos.
  listen() {
    api.on('rank:updated', (r) => {
      const i = state.rankGames.findIndex((x) => x.id === r.id);
      if (i < 0) return;
      state.rankGames[i] = r;
      if (this.open?.id === r.id) this.fillFicha();
      this.renderSoon();
    });
    api.on('rank:merged', (list) => {
      const ids = new Set(list.map((x) => x.id));
      state.rankGames = state.rankGames.filter((r) => !ids.has(r.id));
      if (this.open && ids.has(this.open.id)) this.open.m.close();
      toast(list.length === 1 ? `📚 ${list[0].name} ya está en tu biblioteca: su nota del ranking pasa a su ficha` : `📚 ${list.length} juegos del ranking ya están en tu biblioteca: sus notas pasan a sus fichas`, 'success', 6000);
      this.renderSoon();
    });
    api.on('rank:reload', async (names) => {
      state.rankGames = (await api.load()).rankGames || [];
      toast(names.length === 1 ? `🏆 ${names[0]} sigue en tu ranking aunque ya no esté en la biblioteca` : `🏆 ${names.length} juegos con nota siguen en tu ranking`, 'info', 6000);
      this.renderSoon();
    });
  },

  bind() {
    const root = $('#page-ranking');
    root.addEventListener('error', rkImgError, true);
    root.addEventListener('click', (e) => {
      const t = e.target;
      const f = t.closest('[data-rk-filter]');
      if (f) return (this.filter = f.dataset.rkFilter), withTransition(() => this.render());
      const v = t.closest('[data-rk-view]');
      if (v) return (this.view = v.dataset.rkView), withTransition(() => this.render());
      const sec = t.closest('[data-rk-section]');
      if (sec) return (this.section = sec.dataset.rkSection), (this.genre = ''), withTransition(() => this.render());
      const g = t.closest('[data-rk-genre]');
      if (g) return (this.genre = this.genre === g.dataset.rkGenre ? '' : g.dataset.rkGenre), withTransition(() => this.render());
      if (t.closest('[data-rk-add]')) return this.dialog();
      if (t.closest('[data-rk-copy]')) return this.copy();
      const o = t.closest('[data-rk-open]');
      if (o) return this.openEntry(o.dataset.rkOpen);
    });
    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-rk-sort]')) return (this.sort = e.target.value), withTransition(() => this.render());
      if (e.target.matches('[data-rk-gsel]')) return (this.genre = e.target.value), withTransition(() => this.render());
    });
  },
};
