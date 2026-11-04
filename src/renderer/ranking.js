// Ranking personal: tus notas de 0 a 10 ordenadas, con podio, tier list y
// juegos que no están en tu biblioteca (se añaden solo para puntuarlos; se
// guardan en los ajustes, en «rankExtra»).

const STEAM_IMG = 'https://shared.steamstatic.com/store_item_assets/steam/apps';
const RK_TIERS = [
  { id: 'S', min: 9.5, color: '#ff4d6d' },
  { id: 'A', min: 8.5, color: '#ff9f43' },
  { id: 'B', min: 7, color: '#ffd84d' },
  { id: 'C', min: 5, color: '#3ddc97' },
  { id: 'D', min: 3, color: '#5aa9ff' },
  { id: 'F', min: -1, color: '#9b8cff' },
];

const ranking = {
  view: 'list', // list | tiers
  filter: 'all', // all | library | extra

  extras() {
    return state.settings.rankExtra || [];
  },

  entries() {
    const lib = state.games
      .filter((g) => g.userScore != null && (!g.hidden || state.settings.showHidden))
      .map((g) => ({ key: g.id, lib: true, id: g.id, name: g.name, score: score10(g.userScore), cover: g.cover ? mediaUrl(g.cover, 320) : '', wide: g.background ? mediaUrl(g.background, 640) : '', g, note: g.rankNote || '' }));
    const ext = this.extras().map((e) => ({
      key: `x:${e.id}`, lib: false, id: e.id, name: e.name, score: e.score, note: e.note || '', platform: e.platform || '',
      cover: e.appId ? `${STEAM_IMG}/${e.appId}/library_600x900.jpg` : e.image || '',
      wide: e.appId ? `${STEAM_IMG}/${e.appId}/header.jpg` : e.image || '',
      fallback: e.appId ? `${STEAM_IMG}/${e.appId}/header.jpg` : '',
    }));
    let list = [...lib, ...ext];
    if (this.filter === 'library') list = lib;
    if (this.filter === 'extra') list = ext;
    return list.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es', { numeric: true }));
  },

  coverHtml(e, cls = '') {
    const ph = `<div class="rk-ph" style="background:${placeholderCover({ name: e.name })}"><span>${esc(initials(e.name))}</span></div>`;
    if (!e.cover) return `<div class="rk-cover ${cls}">${ph}</div>`;
    // Sin portada vertical en Steam se usa la cabecera; sin nada, se queda el dibujo.
    return `<div class="rk-cover ${cls}">${ph}<img src="${esc(e.cover)}" loading="lazy" decoding="async" alt="" ${e.fallback ? `data-fallback="${esc(e.fallback)}"` : ''}></div>`;
  },

  render() {
    const root = $('#page-ranking');
    if (!root) return;
    const all = this.entries();
    const libN = state.games.filter((g) => g.userScore != null).length;
    const extN = this.extras().length;
    const avg = all.length ? all.reduce((n, e) => n + e.score, 0) / all.length : null;
    const pending = state.games.filter((g) => g.userScore == null && (g.playtime || 0) >= 600 && !g.hidden).sort((a, b) => (b.playtime || 0) - (a.playtime || 0));
    const top = all.slice(0, 3);
    const rest = all.slice(3);
    const seg = (key, val, label) => `<button class="${this[key] === val ? 'active' : ''}" data-rk-${key}="${val}">${label}</button>`;

    root.innerHTML = `<div class="rk">
      <header class="rk-head">
        <div><small>TU RANKING PERSONAL</small><h1>RANKING</h1>
          <p>${all.length ? `${all.length} ${all.length === 1 ? 'juego' : 'juegos'} · nota media <b style="color:hsl(${scoreHue(avg)} 80% 62%)">${fmtScore10(Math.round(avg * 10) / 10)}</b>` : 'Puntúa tus juegos de 0 a 10 y aparecerán aquí, ordenados.'}</p></div>
        <div class="rk-tools">
          <div class="seg">${seg('filter', 'all', `Todos <em>${libN + extN}</em>`)}${seg('filter', 'library', `Biblioteca <em>${libN}</em>`)}${seg('filter', 'extra', `Añadidos <em>${extN}</em>`)}</div>
          <div class="seg">${seg('view', 'list', '🏆 Lista')}${seg('view', 'tiers', '🔠 Tier list')}</div>
          <button class="btn" data-rk-copy title="Copiar el ranking como texto">📋</button>
          <button class="btn primary" data-rk-add>＋ Añadir juego</button>
        </div>
      </header>
      ${!all.length ? `<div class="rk-empty deco"><span>🏆</span><b>Aún no hay nada que rankear</b><small>Pon nota a tus juegos desde su ficha, desde el resumen al terminar de jugar o aquí abajo. También puedes añadir juegos que no tienes instalados.</small><button class="btn primary" data-rk-add>＋ Añadir un juego al ranking</button></div>` : ''}
      ${all.length && this.view === 'list' ? `
        <div class="rk-podium">${[1, 0, 2].map((i) => top[i] ? this.podiumHtml(top[i], i) : '<div class="rk-pod empty"></div>').join('')}</div>
        <div class="rk-list">${rest.map((e, i) => this.rowHtml(e, i + 4)).join('')}</div>` : ''}
      ${all.length && this.view === 'tiers' ? this.tiersHtml(all) : ''}
      ${pending.length ? `<section class="rk-pending">
        <h3>🎯 Te faltan por puntuar <em>${pending.length}</em></h3>
        <p>Juegos a los que has jugado al menos 10 minutos y todavía no tienen nota.</p>
        <div class="rk-pgrid">${pending.slice(0, 12).map((g) => `<div class="rk-pcard detail" data-id="${g.id}">${this.coverHtml({ name: g.name, cover: g.cover ? mediaUrl(g.cover, 200) : '' })}<div><b>${esc(g.name)}</b><small>${playedLabel(g)}</small>${ratingHtml(null, { compact: true })}</div></div>`).join('')}</div>
      </section>` : ''}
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

  rowHtml(e, pos) {
    return `<button class="rk-row" data-rk-open="${esc(e.key)}" style="--h:${scoreHue(e.score)};--d:${Math.min(pos, 30) * 25}ms">
      <span class="rk-pos">${pos}</span>
      ${this.coverHtml(e, 'sm')}
      <span class="rk-name"><b>${esc(e.name)}</b><small>${e.lib ? `En tu biblioteca · ${playedLabel(e.g)}` : `Solo ranking${e.platform ? ` · ${esc(e.platform)}` : ''}`}${e.note ? ` · «${esc(e.note)}»` : ''}</small></span>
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

  async saveExtras(list) {
    await saveSettings({ rankExtra: list });
    this.render();
  },

  // Editar la nota de cualquier entrada (biblioteca o añadida).
  openEntry(key) {
    if (!key.startsWith('x:')) {
      const g = gameById(key);
      if (!g) return;
      const m = openModal(
        `<div class="mhead"><h3>${esc(g.name)}</h3></div>
         <div class="mbody detail rk-edit" data-id="${g.id}">
           ${ratingHtml(g.userScore)}
           <label class="rk-lbl">Comentario para el ranking<input id="rk-note" maxlength="80" value="${esc(g.rankNote || '')}" placeholder="Opcional: «el mejor final que he visto»"></label>
         </div>
         <div class="mfoot"><button class="btn ghost" data-rk-sheet>Ver ficha</button><button class="btn primary" data-close>Hecho</button></div>`,
        { cls: 'small', onClose: () => this.render() }
      );
      $('#rk-note', m.el).addEventListener('change', (e) => patchGame(g.id, { rankNote: e.target.value.trim() }));
      m.el.addEventListener('click', async (e) => {
        if (e.target.closest('.rnum, .rating-clear')) setTimeout(() => ($('.rating', m.el).outerHTML = ratingHtml(gameById(g.id)?.userScore)), 150);
        if (e.target.closest('[data-rk-sheet]')) {
          m.close();
          if (state.settings.view === 'showcase') await saveSettings({ view: 'details' });
          selectGame(g.id, { scroll: true });
        }
      });
      return;
    }
    const ext = this.extras().find((x) => `x:${x.id}` === key);
    if (ext) this.dialog(ext);
  },

  // Añadir (o editar) un juego que no está en la biblioteca.
  dialog(edit = null) {
    let pick = edit ? { appId: edit.appId || null, name: edit.name } : null;
    let score = edit ? edit.score : null;
    const m = openModal(
      `<div class="mhead"><h3>${edit ? 'Editar' : 'Añadir al ranking'}</h3></div>
       <div class="mbody rk-add">
         <p class="muted">Para juegos que no tienes en la biblioteca: los que jugaste en otra consola, en casa de un amigo, hace años… Solo se usan para el ranking.</p>
         <label class="rk-lbl">Nombre del juego<input id="rk-q" value="${esc(edit?.name || '')}" placeholder="Busca en Steam o escribe el nombre" spellcheck="false" autocomplete="off"></label>
         <div class="rk-results"></div>
         <div class="rk-lbl">Tu nota<div data-local-rating>${ratingHtml(edit ? edit.score * 10 : null)}</div></div>
         <div class="row">
           <label class="rk-lbl">Plataforma<input id="rk-plat" maxlength="30" value="${esc(edit?.platform || '')}" placeholder="PS5, Switch, PC…" list="rk-plats"></label>
           <label class="rk-lbl">Comentario<input id="rk-note" maxlength="80" value="${esc(edit?.note || '')}" placeholder="Opcional"></label>
         </div>
         <datalist id="rk-plats">${['PC', 'PS5', 'PS4', 'PS3', 'PS2', 'PS1', 'Switch', 'Wii', 'Xbox Series', 'Xbox One', 'Xbox 360', 'Game Boy', 'Nintendo DS', '3DS', 'Móvil', 'Recreativa'].map((p) => `<option value="${p}">`).join('')}</datalist>
       </div>
       <div class="mfoot">${edit ? '<button class="btn danger" data-rk-del>Quitar del ranking</button><span style="flex:1"></span>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" data-rk-save>${edit ? 'Guardar' : 'Añadir'}</button></div>`,
      { cls: 'rk-modal' }
    );
    const q = $('#rk-q', m.el);
    const box = $('.rk-results', m.el);
    const search = debounce(async () => {
      const term = q.value.trim();
      if (term.length < 2 || (pick && pick.name === term)) return (box.innerHTML = '');
      box.innerHTML = '<div class="muted rk-searching">Buscando en Steam…</div>';
      try {
        const res = await api.metaSearch(term);
        if (q.value.trim() !== term) return;
        box.innerHTML = res.length
          ? res.slice(0, 6).map((r) => `<button class="rk-res" data-app="${esc(r.id)}" data-name="${esc(r.name)}"><img src="${esc(r.image)}" alt="">${esc(r.name)}</button>`).join('')
          : '<div class="muted rk-searching">No está en Steam: se añadirá con este nombre y sin portada.</div>';
      } catch {
        box.innerHTML = '<div class="muted rk-searching">Sin conexión: se añadirá con este nombre.</div>';
      }
    }, 350);
    q.addEventListener('input', () => {
      if (pick && pick.name !== q.value.trim()) pick = null;
      search();
    });
    setTimeout(() => q.focus(), 50);
    m.el.addEventListener('click', async (e) => {
      const r = e.target.closest('.rk-res');
      if (r) {
        pick = { appId: r.dataset.app, name: r.dataset.name };
        q.value = pick.name;
        box.innerHTML = `<div class="rk-picked"><img src="${STEAM_IMG}/${pick.appId}/header.jpg" alt=""><span>✔ ${esc(pick.name)}</span></div>`;
        return;
      }
      const n = e.target.closest('[data-local-rating] .rnum');
      if (n) {
        score = +n.dataset.score;
        $('[data-local-rating]', m.el).innerHTML = ratingHtml(score * 10);
        sfx.blip(500 + score * 80, 0.05);
        return;
      }
      if (e.target.closest('[data-local-rating] .rating-clear')) {
        score = null;
        $('[data-local-rating]', m.el).innerHTML = ratingHtml(null);
        return;
      }
      if (e.target.closest('[data-rk-del]')) {
        m.close();
        return this.saveExtras(this.extras().filter((x) => x.id !== edit.id));
      }
      if (e.target.closest('[data-rk-save]')) {
        const name = q.value.trim();
        if (!name) return toast('Escribe el nombre del juego', 'error');
        if (score == null) return toast('Ponle una nota de 0 a 10', 'error');
        const entry = {
          id: edit?.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
          name,
          appId: pick && pick.name === name ? pick.appId : null,
          score,
          platform: $('#rk-plat', m.el).value.trim(),
          note: $('#rk-note', m.el).value.trim(),
          added: edit?.added || new Date().toISOString(),
        };
        const list = edit ? this.extras().map((x) => (x.id === edit.id ? entry : x)) : [...this.extras(), entry];
        m.close();
        await this.saveExtras(list);
        sfx.coin();
        toast(`🏆 ${name} entra en tu ranking con un ${fmtScore10(score)}`, 'success');
      }
    });
  },

  copy() {
    const all = this.entries();
    const txt = [`🏆 Mi ranking de juegos (${playerName()})`, ...all.map((e, i) => `${String(i + 1).padStart(2, ' ')}. ${e.name} — ${fmtScore10(e.score)}/10`)].join('\n');
    navigator.clipboard.writeText(txt).then(() => toast('Ranking copiado al portapapeles', 'success')).catch(() => toast('No se pudo copiar', 'error'));
  },

  bind() {
    // Las imágenes que no cargan (CSP no deja usar onerror en línea).
    $('#page-ranking').addEventListener('error', (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      if (img.dataset.fallback) {
        img.src = img.dataset.fallback;
        img.classList.add('wide');
        delete img.dataset.fallback;
      } else img.remove();
    }, true);
    $('#page-ranking').addEventListener('click', (e) => {
      const t = e.target;
      const f = t.closest('[data-rk-filter]');
      if (f) return (this.filter = f.dataset.rkFilter), withTransition(() => this.render());
      const v = t.closest('[data-rk-view]');
      if (v) return (this.view = v.dataset.rkView), withTransition(() => this.render());
      if (t.closest('[data-rk-add]')) return this.dialog();
      if (t.closest('[data-rk-copy]')) return this.copy();
      const o = t.closest('[data-rk-open]');
      if (o) return this.openEntry(o.dataset.rkOpen);
    });
  },
};
