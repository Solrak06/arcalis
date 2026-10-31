// Colecciones: listas propias de juegos («Para jugar con amigos», «Cortos»…).
// Se guardan en los ajustes como [{ id, name, icon, games: [ids] }].

const COLLECTION_ICONS = ['🎮', '🕹️', '👾', '🏆', '⭐', '❤️', '🔥', '👻', '🧙', '🗡️', '🚀', '🧩', '🎲', '🃏', '🏎️', '🌙', '☕', '👥', '⏱️', '💀', '🌈', '🍿', '🎵', '🐉'];

const collections = {
  list() {
    return state.settings.collections || [];
  },
  get(id) {
    return this.list().find((c) => c.id === id);
  },
  of(gameId) {
    return this.list().filter((c) => c.games.includes(gameId));
  },
  async save(list) {
    await saveSettings({ collections: list });
    refresh();
  },
  async create(name, icon, games = []) {
    const col = { id: Math.random().toString(36).slice(2, 10), name: name.trim().slice(0, 40), icon, games: [...new Set(games)] };
    await this.save([...this.list(), col]);
    return col;
  },
  async add(id, gameIds) {
    const col = this.get(id);
    if (!col) return;
    const before = col.games.length;
    const games = [...new Set([...col.games, ...gameIds])];
    await this.save(this.list().map((c) => (c.id === id ? { ...c, games } : c)));
    const n = games.length - before;
    sfx.coin();
    toast(n ? `${n === 1 ? gameById(gameIds[0])?.name : `${n} juegos`} → ${col.icon} ${col.name}` : `Ya estaba en ${col.icon} ${col.name}`, n ? 'success' : 'info');
  },
  async remove(id, gameId) {
    await this.save(this.list().map((c) => (c.id === id ? { ...c, games: c.games.filter((g) => g !== gameId) } : c)));
  },
  async toggle(id, gameId) {
    const col = this.get(id);
    if (col?.games.includes(gameId)) {
      await this.remove(id, gameId);
      toast(`Quitado de ${col.icon} ${col.name}`);
    } else await this.add(id, [gameId]);
  },
  async rename(id, name, icon) {
    await this.save(this.list().map((c) => (c.id === id ? { ...c, name: name.trim().slice(0, 40) || c.name, icon: icon || c.icon } : c)));
  },
  async remove_(id) {
    const col = this.get(id);
    const ok = await confirmDialog('Eliminar colección', `¿Borrar la colección <b>${esc(col.icon)} ${esc(col.name)}</b>? Los juegos no se tocan.`, 'Eliminar', true);
    if (!ok) return;
    if (state.section === `col:${id}`) state.section = 'all';
    await this.save(this.list().filter((c) => c.id !== id));
  },

  // Diálogo para crear o editar una colección.
  dialog({ edit = null, gameIds = [] } = {}) {
    let icon = edit?.icon || COLLECTION_ICONS[Math.floor(Math.random() * 8)];
    const m = openModal(
      `<div class="mhead"><h3>${edit ? 'Editar colección' : 'Nueva colección'}</h3><button class="icon-btn" data-close>✕</button></div>
       <div class="mbody form">
         <label>Nombre<input id="col-name" maxlength="40" value="${esc(edit?.name || '')}" placeholder="Para jugar con amigos, Partidas cortas…"></label>
         <div class="col-icons">${COLLECTION_ICONS.map((i) => `<button class="${i === icon ? 'on' : ''}" data-icon="${i}">${i}</button>`).join('')}</div>
         ${gameIds.length ? `<p class="hint">Se añadirá: ${esc(gameIds.map((id) => gameById(id)?.name).join(', '))}</p>` : ''}
       </div>
       <div class="mfoot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="col-ok">${edit ? 'Guardar' : 'Crear colección'}</button></div>`,
      { cls: 'small' }
    );
    const input = $('#col-name', m.el);
    setTimeout(() => input.focus(), 50);
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-icon]');
      if (!b) return;
      icon = b.dataset.icon;
      $$('[data-icon]', m.el).forEach((x) => x.classList.toggle('on', x === b));
    });
    const ok = async () => {
      const name = input.value.trim();
      if (!name) return input.focus();
      m.close();
      if (edit) await this.rename(edit.id, name, icon);
      else {
        const col = await this.create(name, icon, gameIds);
        sfx.coin();
        toast(`Colección creada: ${col.icon} ${col.name}`, 'success');
      }
    };
    $('#col-ok', m.el).onclick = ok;
    input.onkeydown = (e) => e.key === 'Enter' && ok();
  },

  // Submenú «Colecciones» del menú contextual de un juego.
  submenu(g) {
    return [
      ...this.list().map((c) => ({ label: `${c.icon} ${c.name}`, checked: c.games.includes(g.id), action: () => this.toggle(c.id, g.id) })),
      { label: '＋ Nueva colección…', action: () => this.dialog({ gameIds: [g.id] }) },
    ];
  },

  sidebarHtml(base) {
    const list = this.list();
    const collapsed = state.settings.sidebarCollapsed?.collections;
    return `<div class="sb-group cols ${collapsed ? 'collapsed' : ''}" data-facet="collections">
      <button class="sb-head"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>Colecciones</button>
      <div class="sb-list">
        ${list
          .map((c) => {
            const n = base.filter((g) => c.games.includes(g.id) && (!g.hidden || state.settings.showHidden)).length;
            return `<button class="sb-col ${state.section === `col:${c.id}` ? 'active' : ''}" data-section="col:${c.id}" data-col="${c.id}"><span class="ci">${c.icon}</span><span>${esc(c.name)}</span><em>${n}</em></button>`;
          })
          .join('')}
        <button class="sb-col new" data-newcol><span class="ci">＋</span><span>${list.length ? 'Nueva colección' : 'Crea tu primera colección'}</span></button>
        ${list.length ? '' : '<p class="sb-tip">Arrastra portadas aquí para agruparlas.</p>'}
      </div>
    </div>`;
  },
};

// --- Arrastrar juegos a una colección ----------------------------------------
document.addEventListener('dragstart', (e) => {
  const item = e.target.closest?.('#view [data-id], #page-home [data-id]');
  if (!item || item.classList.contains('detail')) return;
  e.dataTransfer.setData('application/x-arcalis-game', item.dataset.id);
  e.dataTransfer.effectAllowed = 'copy';
  const img = $('img', item);
  if (img) e.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
  document.body.classList.add('dragging-game');
});
document.addEventListener('dragend', () => {
  document.body.classList.remove('dragging-game');
  $$('.sb-col.drop').forEach((x) => x.classList.remove('drop'));
});
document.addEventListener('dragover', (e) => {
  const t = e.target.closest?.('.sb-col');
  if (!t || !e.dataTransfer.types.includes('application/x-arcalis-game')) return;
  e.preventDefault();
  $$('.sb-col.drop').forEach((x) => x !== t && x.classList.remove('drop'));
  t.classList.add('drop');
});
document.addEventListener('drop', (e) => {
  const t = e.target.closest?.('.sb-col');
  const id = e.dataTransfer.getData('application/x-arcalis-game');
  if (!t || !id) return;
  e.preventDefault();
  e.stopPropagation();
  t.classList.remove('drop');
  if (t.dataset.col) collections.add(t.dataset.col, [id]);
  else collections.dialog({ gameIds: [id] });
}, true);
