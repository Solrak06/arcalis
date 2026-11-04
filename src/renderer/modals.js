// Ventanas modales, menús contextuales y diálogos.

function openModal(html, { cls = '', onClose } = {}) {
  const root = $('#modal-root');
  const wrap = h(`<div class="modal-wrap"><div class="modal ${cls}">${html}</div></div>`);
  const close = () => {
    wrap.classList.remove('show');
    setTimeout(() => wrap.remove(), 200);
    document.removeEventListener('keydown', onKey);
    onClose && onClose();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && root.lastElementChild === wrap) close();
  };
  wrap.addEventListener('mousedown', (e) => {
    if (e.target === wrap) close();
  });
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) close();
  });
  document.addEventListener('keydown', onKey);
  root.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('show'));
  return { el: $('.modal', wrap), close };
}

function confirmDialog(title, text, okLabel = 'Aceptar', danger = false) {
  return new Promise((resolve) => {
    let result = false;
    const m = openModal(
      `<div class="mhead"><h3>${esc(title)}</h3></div><div class="mbody"><p>${text}</p></div>
       <div class="mfoot"><button class="btn" data-close>Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" id="ok">${esc(okLabel)}</button></div>`,
      { cls: 'small', onClose: () => resolve(result) }
    );
    $('#ok', m.el).onclick = () => {
      result = true;
      m.close();
    };
  });
}

// --- Menú contextual -------------------------------------------------------

function showMenu(x, y, items) {
  const menu = $('#ctx-menu');
  menu.innerHTML = items
    .map((it) => {
      if (it === '-') return '<div class="sep"></div>';
      if (it.sub) {
        return `<div class="mi has-sub">${it.icon || ''}<span>${esc(it.label)}</span><b>›</b><div class="submenu">${it.sub
          .map((s, j) => `<button class="mi ${s.checked ? 'checked' : ''}" data-sub="${items.indexOf(it)}:${j}">${s.dot ? `<i class="dot" style="background:${s.dot}"></i>` : ''}<span>${esc(s.label)}</span></button>`)
          .join('')}</div></div>`;
      }
      return `<button class="mi ${it.danger ? 'danger' : ''}" data-i="${items.indexOf(it)}" ${it.disabled ? 'disabled' : ''}>${it.icon || ''}<span>${esc(it.label)}</span>${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ''}</button>`;
    })
    .join('');
  menu.classList.remove('hidden');
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x, innerWidth - r.width - 8)}px`;
  menu.style.top = `${Math.min(y, innerHeight - r.height - 8)}px`;
  menu.classList.toggle('flip-sub', x + r.width * 2 > innerWidth);
  menu.onclick = (e) => {
    const b = e.target.closest('[data-i],[data-sub]');
    if (!b) return;
    hideMenu();
    if (b.dataset.i != null) items[+b.dataset.i].action();
    else {
      const [i, j] = b.dataset.sub.split(':').map(Number);
      items[i].sub[j].action();
    }
  };
}

function hideMenu() {
  $('#ctx-menu').classList.add('hidden');
}
document.addEventListener('mousedown', (e) => {
  if (!e.target.closest('#ctx-menu')) hideMenu();
});
window.addEventListener('blur', hideMenu);

const ICONS = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16Z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2 4 2 4H5"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9Z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

function statusSubmenu(g) {
  return STATUSES.map((s) => ({
    label: s.label,
    dot: s.color,
    checked: g.status === s.id,
    action: async () => {
      await patchGame(g.id, { status: s.id });
      refresh();
    },
  }));
}

function gameMenu(g, x, y) {
  showMenu(x, y, [
    state.running[g.id]
      ? { label: 'Detener seguimiento', icon: ICONS.clock, action: () => api.stopTracking(g.id) }
      : { label: 'Jugar', icon: ICONS.play, hint: 'Enter', action: () => play(g.id) },
    { label: 'Abrir carpeta de instalación', icon: ICONS.folder, action: () => api.openFolder(g.id).catch((e) => toast(friendlyError(e), 'error')) },
    '-',
    { label: g.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos', icon: ICONS.heart, action: () => toggleFav(g.id) },
    { label: 'Estado', icon: ICONS.flag, sub: statusSubmenu(g) },
    { label: 'Colecciones', icon: ICONS.folder, sub: collections.submenu(g) },
    { label: g.hidden ? 'Mostrar en biblioteca' : 'Ocultar', icon: ICONS.eye, action: async () => (await patchGame(g.id, { hidden: !g.hidden }), refresh()) },
    '-',
    { label: 'Editar…', icon: ICONS.edit, hint: 'F2', action: () => editGame(g.id) },
    { label: 'Actualizar información', icon: ICONS.cloud, action: () => refreshMeta(g.id) },
    { label: 'Elegir juego en Steam…', icon: ICONS.cloud, action: () => metadataDialog(g.id) },
    ...(g.screenshots?.length || g.trailer ? [{ label: 'Ver galería', icon: ICONS.cloud, action: () => openGallery(g) }] : []),
    { label: 'Añadir tiempo manualmente…', icon: ICONS.clock, action: () => addTimeDialog(g.id) },
    { label: 'Analizar en busca de virus', icon: ICONS.shield, action: () => virusScan.open([{ gameId: g.id }]) },
    { label: 'Diagnosticar: no arranca…', icon: ICONS.shield, action: () => diagnose.open(g.id) },
    '-',
    { label: 'Eliminar de la biblioteca', icon: ICONS.trash, danger: true, hint: 'Supr', action: () => deleteGames([g.id]) },
  ]);
}

async function toggleFav(id) {
  const g = gameById(id);
  await patchGame(id, { favorite: !g.favorite });
  refresh();
}

async function deleteGames(ids) {
  const names = ids.map((id) => gameById(id)?.name).filter(Boolean);
  const ok = await confirmDialog(
    'Eliminar de la biblioteca',
    `¿Quitar <b>${esc(names.join(', '))}</b> de Arcalis? Los archivos del juego no se borran, pero sí su tiempo de juego e historial.`,
    'Eliminar',
    true
  );
  if (!ok) return;
  await api.deleteGames(ids);
  state.games = state.games.filter((g) => !ids.includes(g.id));
  state.sessions = state.sessions.filter((s) => !ids.includes(s.gameId));
  if (ids.includes(state.selectedId)) state.selectedId = null;
  refresh();
}

// --- Editar juego ----------------------------------------------------------

function editGame(id) {
  const g = structuredClone(gameById(id));
  const listField = (k) => esc((g[k] || []).join(', '));
  const imgSlot = (kind, label) => `<div class="img-slot ${kind}" data-kind="${kind}">
      <div class="img-prev">${g[kind] ? `<img src="${mediaUrl(g[kind])}" alt="">` : '<span>Sin imagen</span>'}</div>
      <div class="img-actions"><b>${label}</b>
        <button class="btn sm" data-img="file">Desde archivo</button>
        <button class="btn sm" data-img="url">Desde URL</button>
        ${kind === 'icon' ? '<button class="btn sm" data-img="exe">Del ejecutable</button>' : ''}
        ${g[kind] ? '<button class="btn sm ghost" data-img="remove">Quitar</button>' : ''}
      </div></div>`;
  const m = openModal(
    `<div class="mhead"><h3>Editar · ${esc(g.name)}</h3><button class="icon-btn" data-close>✕</button></div>
    <div class="mtabs"><button class="active" data-tab="general">General</button><button data-tab="media">Imágenes</button><button data-tab="launch">Ejecución</button><button data-tab="links">Enlaces</button></div>
    <div class="mbody form">
      <div class="tab active" data-tab="general">
        <label>Nombre<input name="name" value="${esc(g.name)}"></label>
        <label>Nombre para ordenar<input name="sortName" value="${esc(g.sortName)}" placeholder="Opcional"></label>
        <div class="row">
          <label>Fecha de lanzamiento<input name="releaseDate" type="date" value="${esc((g.releaseDate || '').slice(0, 10))}"></label>
          <label>Estado<select name="status">${STATUSES.map((s) => `<option value="${s.id}" ${g.status === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select></label>
        </div>
        <div class="row">
          <label>Mi nota (0-10)<input name="userScore10" type="number" min="0" max="10" step="0.5" value="${score10(g.userScore) ?? ''}"></label>
          <label>Nota comunidad<input name="communityScore" type="number" min="0" max="100" value="${g.communityScore ?? ''}"></label>
          <label>Nota crítica<input name="criticScore" type="number" min="0" max="100" value="${g.criticScore ?? ''}"></label>
        </div>
        <label>Géneros <small>separados por comas</small><input name="genres" value="${listField('genres')}"></label>
        <div class="row">
          <label>Desarrolladores<input name="developers" value="${listField('developers')}"></label>
          <label>Editores<input name="publishers" value="${listField('publishers')}"></label>
        </div>
        <div class="row">
          <label>Plataformas<input name="platforms" value="${listField('platforms')}"></label>
          <label>Serie<input name="series" value="${listField('series')}"></label>
        </div>
        <div class="row">
          <label>Etiquetas<input name="tags" value="${listField('tags')}"></label>
          <label>Fuente<input name="source" value="${esc(g.source)}"></label>
        </div>
        <div class="row">
          <label>Tiempo jugado (horas)<input name="playtimeHours" type="number" step="0.1" min="0" value="${((g.playtime || 0) / 3600).toFixed(1)}"></label>
          <label>Veces jugado<input name="playCount" type="number" min="0" value="${g.playCount || 0}"></label>
        </div>
        <div class="row checks">
          <label class="check"><input type="checkbox" name="favorite" ${g.favorite ? 'checked' : ''}> Favorito</label>
          <label class="check"><input type="checkbox" name="hidden" ${g.hidden ? 'checked' : ''}> Oculto</label>
          <label class="check"><input type="checkbox" name="isInstalled" ${g.isInstalled ? 'checked' : ''}> Instalado</label>
        </div>
        <label>Descripción <small>admite HTML</small><textarea name="description" rows="6">${esc(g.description)}</textarea></label>
      </div>
      <div class="tab" data-tab="media">
        <div class="img-grid">${imgSlot('cover', 'Portada')}${imgSlot('background', 'Fondo')}${imgSlot('icon', 'Icono')}</div>
        <p class="hint">Consejo: «Descargar metadatos» busca portada y fondo automáticamente en Steam.</p>
      </div>
      <div class="tab" data-tab="launch">
        <label>Ejecutable<div class="pick"><input name="exePath" value="${esc(g.exePath)}" placeholder="C:\\Juegos\\MiJuego\\juego.exe"><button class="btn sm" data-pick="exePath">Examinar</button></div></label>
        <label>Argumentos<input name="args" value="${esc(g.args)}"></label>
        <label>Carpeta de trabajo<div class="pick"><input name="workDir" value="${esc(g.workDir)}" placeholder="Por defecto, la del ejecutable"><button class="btn sm" data-pick="workDir">Examinar</button></div></label>
        <label>Carpeta de instalación <small>se usa para detectar cuándo el juego sigue abierto</small><div class="pick"><input name="installDir" value="${esc(g.installDir)}"><button class="btn sm" data-pick="installDir">Examinar</button></div></label>
        <label>URL de lanzamiento <small>alternativa al ejecutable, p. ej. steam://rungameid/620</small><input name="launchUrl" value="${esc(g.launchUrl)}"></label>
        <p class="hint">Puedes usar <code>{InstallDir}</code> en las rutas.</p>
      </div>
      <div class="tab" data-tab="links">
        <div class="links-edit">${g.links.map((l) => `<div class="row link-row"><input placeholder="Nombre" value="${esc(l.name)}"><input placeholder="https://" value="${esc(l.url)}"><button class="btn sm ghost" data-rmlink>✕</button></div>`).join('')}</div>
        <button class="btn sm" id="add-link">+ Añadir enlace</button>
      </div>
    </div>
    <div class="mfoot"><button class="btn ghost" id="meta-btn">Descargar metadatos…</button><span class="grow"></span><button class="btn" data-close>Cancelar</button><button class="btn primary" id="save">Guardar</button></div>`,
    { cls: 'large' }
  );
  const el = m.el;
  el.addEventListener('click', async (e) => {
    const tab = e.target.closest('.mtabs [data-tab]');
    if (tab) {
      $$('.mtabs button', el).forEach((b) => b.classList.toggle('active', b === tab));
      $$('.tab', el).forEach((t) => t.classList.toggle('active', t.dataset.tab === tab.dataset.tab));
      return;
    }
    const pick = e.target.closest('[data-pick]');
    if (pick) {
      const isFile = pick.dataset.pick === 'exePath';
      const paths = await api.openDialog(
        isFile ? { properties: ['openFile'], filters: [{ name: 'Ejecutables', extensions: ['exe', 'bat', 'cmd', 'lnk', 'url'] }] } : { properties: ['openDirectory'] }
      );
      if (paths) {
        $(`[name=${pick.dataset.pick}]`, el).value = paths[0];
        if (isFile && !$('[name=installDir]', el).value) $('[name=installDir]', el).value = paths[0].replace(/\\[^\\]+$/, '');
      }
      return;
    }
    const img = e.target.closest('[data-img]');
    if (img) {
      const kind = img.closest('.img-slot').dataset.kind;
      let source = null;
      if (img.dataset.img === 'file') {
        const p = await api.openDialog({ properties: ['openFile'], filters: [{ name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'ico', 'bmp'] }] });
        if (!p) return;
        source = { type: 'file', value: p[0] };
      } else if (img.dataset.img === 'url') {
        const url = prompt2('URL de la imagen');
        if (!(await url)) return;
        source = { type: 'url', value: await url };
      } else if (img.dataset.img === 'exe') source = { type: 'exe' };
      try {
        const updated = await api.setImage(id, kind, source);
        replaceGame(updated);
        g[kind] = updated[kind];
        $('.img-prev', img.closest('.img-slot')).innerHTML = updated[kind] ? `<img src="${mediaUrl(updated[kind])}" alt="">` : '<span>Sin imagen</span>';
        refresh();
      } catch (err) {
        toast(friendlyError(err), 'error');
      }
      return;
    }
    if (e.target.id === 'add-link') {
      $('.links-edit', el).append(h('<div class="row link-row"><input placeholder="Nombre"><input placeholder="https://"><button class="btn sm ghost" data-rmlink>✕</button></div>'));
      return;
    }
    if (e.target.closest('[data-rmlink]')) return e.target.closest('.link-row').remove();
    if (e.target.id === 'meta-btn') {
      m.close();
      return metadataDialog(id);
    }
    if (e.target.id === 'save') {
      const f = (n) => $(`[name=${n}]`, el);
      const list = (n) => f(n).value.split(',').map((s) => s.trim()).filter(Boolean);
      const numOrNull = (n) => (f(n).value === '' ? null : Math.max(0, Math.min(100, Number(f(n).value))));
      const patch = {
        name: f('name').value.trim() || g.name,
        sortName: f('sortName').value.trim(),
        releaseDate: f('releaseDate').value,
        status: f('status').value,
        userScore: f('userScore10').value === '' ? null : Math.max(0, Math.min(100, Math.round(Number(f('userScore10').value) * 10))),
        communityScore: numOrNull('communityScore'),
        criticScore: numOrNull('criticScore'),
        genres: list('genres'),
        developers: list('developers'),
        publishers: list('publishers'),
        platforms: list('platforms'),
        series: list('series'),
        tags: list('tags'),
        source: f('source').value.trim(),
        playtime: Math.round(Number(f('playtimeHours').value || 0) * 3600),
        playCount: Number(f('playCount').value || 0),
        favorite: f('favorite').checked,
        hidden: f('hidden').checked,
        isInstalled: f('isInstalled').checked,
        description: f('description').value,
        exePath: f('exePath').value.trim(),
        args: f('args').value,
        workDir: f('workDir').value.trim(),
        installDir: f('installDir').value.trim(),
        launchUrl: f('launchUrl').value.trim(),
        links: $$('.link-row', el)
          .map((r) => ({ name: $$('input', r)[0].value.trim(), url: $$('input', r)[1].value.trim() }))
          .filter((l) => l.url),
      };
      // No pisar el tiempo con el redondeo del campo si no se ha tocado.
      if (Math.abs(patch.playtime - (g.playtime || 0)) < 180) delete patch.playtime;
      await patchGame(id, patch);
      m.close();
      refresh();
      toast('Cambios guardados', 'success');
    }
  });
}

function prompt2(title, value = '') {
  return new Promise((resolve) => {
    let result = null;
    const m = openModal(
      `<div class="mhead"><h3>${esc(title)}</h3></div><div class="mbody form"><input id="p-in" value="${esc(value)}"></div>
       <div class="mfoot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Aceptar</button></div>`,
      { cls: 'small', onClose: () => resolve(result) }
    );
    const input = $('#p-in', m.el);
    input.focus();
    const ok = () => {
      result = input.value.trim();
      m.close();
    };
    $('#ok', m.el).onclick = ok;
    input.onkeydown = (e) => e.key === 'Enter' && ok();
  });
}

// --- Metadatos -------------------------------------------------------------

async function refreshMeta(id) {
  const g = gameById(id);
  toast(`Buscando información de ${g.name}…`);
  try {
    replaceGame(await api.metaRefresh(id));
    refresh();
    toast(`Información actualizada: ${gameById(id).name}`, 'success');
  } catch (err) {
    toast(friendlyError(err), 'error', 6000);
  }
}

function metadataDialog(id) {
  const g = gameById(id);
  const m = openModal(
    `<div class="mhead"><h3>Descargar metadatos</h3><button class="icon-btn" data-close>✕</button></div>
     <div class="mbody">
       <div class="meta-search"><input id="meta-q" value="${esc(g.name)}"><button class="btn primary" id="meta-go">Buscar en Steam</button></div>
       <label class="check"><input type="checkbox" id="meta-over"> Sobrescribir datos e imágenes existentes</label>
       <div id="meta-results" class="meta-results"><div class="loading">Buscando…</div></div>
     </div>`,
    { cls: 'medium' }
  );
  const run = async () => {
    const box = $('#meta-results', m.el);
    box.innerHTML = '<div class="loading">Buscando…</div>';
    try {
      const results = await api.metaSearch($('#meta-q', m.el).value);
      box.innerHTML = results.length
        ? results.map((r) => `<button class="meta-item" data-app="${r.id}"><img src="${esc(r.image)}" alt=""><span>${esc(r.name)}</span><em>#${r.id}</em></button>`).join('')
        : '<div class="loading">Sin resultados. Prueba con otro nombre.</div>';
    } catch (err) {
      box.innerHTML = `<div class="loading">Error: ${esc(err.message)}</div>`;
    }
  };
  $('#meta-go', m.el).onclick = run;
  $('#meta-q', m.el).onkeydown = (e) => e.key === 'Enter' && run();
  $('#meta-results', m.el).onclick = async (e) => {
    const b = e.target.closest('[data-app]');
    if (!b) return;
    b.classList.add('busy');
    b.querySelector('em').textContent = 'Descargando…';
    try {
      const updated = await api.metaApply(id, b.dataset.app, $('#meta-over', m.el).checked);
      replaceGame(updated);
      m.close();
      refresh();
      toast(`Metadatos actualizados: ${updated.name}`, 'success');
    } catch (err) {
      toast(friendlyError(err), 'error');
      b.classList.remove('busy');
    }
  };
  run();
}

// --- Añadir tiempo ---------------------------------------------------------

function addTimeDialog(id) {
  const g = gameById(id);
  const m = openModal(
    `<div class="mhead"><h3>Añadir tiempo · ${esc(g.name)}</h3></div>
     <div class="mbody form"><div class="row"><label>Horas<input type="number" id="t-h" min="0" value="1"></label><label>Minutos<input type="number" id="t-m" min="0" max="59" value="0"></label></div>
     <label>Fecha<input type="datetime-local" id="t-d" value="${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}"></label>
     <p class="hint">Se registrará como una sesión manual en el historial y en las estadísticas.</p></div>
     <div class="mfoot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="ok">Añadir</button></div>`,
    { cls: 'small' }
  );
  $('#ok', m.el).onclick = async () => {
    const secs = (+$('#t-h', m.el).value || 0) * 3600 + (+$('#t-m', m.el).value || 0) * 60;
    if (!secs) return m.close();
    const when = new Date($('#t-d', m.el).value).toISOString();
    const updated = await api.addSession(id, secs, when);
    replaceGame(updated);
    state.sessions.push({ gameId: id, start: new Date(new Date(when) - secs * 1000).toISOString(), end: when, seconds: secs, manual: true });
    m.close();
    refresh();
  };
}

// --- Importar --------------------------------------------------------------

async function importDialog() {
  const avail = await api.importAvailable().catch(() => ({}));
  // Las carpetas que ya se vigilan no se vuelven a proponer.
  const watched = new Set((state.settings.libraryFolders || []).map((f) => f.toLowerCase()));
  const sugg = (avail.shortcutFolders || []).filter((f) => !watched.has(f.path.toLowerCase()));
  const card = (kind, title, desc, icon, ok = true) => `<button class="imp-card ${ok ? '' : 'off'}" data-kind="${kind}">
      <div class="imp-ic">${icon}</div><div><b>${title}</b><small>${desc}</small></div>${ok ? '' : '<em>No detectado</em>'}</button>`;
  const m = openModal(
    `<div class="mhead"><h3>Añadir juegos</h3><button class="icon-btn" data-close>✕</button></div>
     <div class="mbody">
       ${sugg.length ? `<div class="imp-suggest"><b>Carpetas de accesos directos encontradas en tu escritorio</b>${sugg
         .map((f) => `<button class="imp-sug" data-folder="${esc(f.path)}">${ICONS.folder}<span>${esc(f.path.split(/[\\/]/).slice(-2).join(' › '))}</span><em>${f.count} accesos</em><i>Importar</i></button>`)
         .join('')}</div>` : ''}
       <div class="imp-grid">
         ${card('shortcuts', 'Elegir carpeta de juegos', 'Con accesos directos (.lnk / .url) o una carpeta por juego. Se vigila: los juegos nuevos que añadas aparecerán solos.', '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>')}
         ${card('playnite', 'Importar desde Playnite', 'Trae juegos, portadas, tiempo jugado, estados y notas de tu instalación de Playnite.', '<svg viewBox="0 0 24 24"><path d="M5 4v16l15-8Z"/></svg>', avail.playnite)}
         ${card('steam', 'Steam', 'Detecta los juegos instalados en tus bibliotecas de Steam.', '<svg viewBox="0 0 24 24"><circle cx="15" cy="9" r="4"/><circle cx="8" cy="16" r="3"/><path d="m10.5 14.5 2-3"/></svg>')}
         ${card('epic', 'Epic Games', 'Lee los manifiestos de Epic Games Launcher.', '<svg viewBox="0 0 24 24"><path d="M5 3h14v14l-7 4-7-4Z"/></svg>', avail.epic)}
         ${card('folder', 'Escanear carpeta', 'Elige una carpeta con una subcarpeta por juego y Arcalis encontrará el ejecutable de cada uno.', ICONS.folder)}
         ${card('exe', 'Añadir ejecutable', 'Selecciona uno o varios .exe. También puedes arrastrarlos a la ventana.', '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>')}
         ${card('manual', 'Juego manual', 'Crea una entrada vacía (juegos de consola, físicos, emulados…).', ICONS.edit)}
         ${card('metadata', 'Completar lo que falta', `Busca en Steam y Wikipedia portadas, logos, capturas y descripciones para los ${state.games.filter((g) => !g.cover || !g.background || !g.description || !g.logo || !g.screenshots?.length).length} juegos a los que les falta algo.`, ICONS.cloud)}
       </div>
       <div id="imp-progress" class="imp-progress hidden"><div class="spinner"></div><span>Preparando…</span></div>
     </div>`,
    { cls: 'medium' }
  );
  m.el.addEventListener('click', async (e) => {
    const sug = e.target.closest('[data-folder]');
    const c = sug || e.target.closest('.imp-card');
    if (!c || c.classList.contains('off') || m.el.classList.contains('busy')) return;
    const kind = sug ? 'shortcuts' : c.dataset.kind;
    const arg = sug ? sug.dataset.folder : undefined;
    // Las carpetas pasan por la pantalla de importación en vivo.
    if (kind === 'shortcuts' || kind === 'folder') {
      m.close();
      return welcome.open({ folder: arg || '' }).then(() => {});
    }
    if (kind === 'exe') {
      const paths = await api.openDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: 'Ejecutables', extensions: ['exe'] }] });
      if (!paths) return;
      for (const p of paths) replaceGame(await api.addExe(p));
      m.close();
      refresh();
      return toast(`${paths.length} juego(s) añadido(s). Buscando metadatos en segundo plano…`, 'success');
    }
    if (kind === 'manual') {
      const name = await prompt2('Nombre del juego');
      if (!name) return;
      const g = await api.createGame({ name, isInstalled: false, platforms: [] });
      replaceGame(g);
      m.close();
      state.selectedId = g.id;
      refresh();
      return editGame(g.id);
    }
    m.el.classList.add('busy');
    $('#imp-progress', m.el).classList.remove('hidden');
    try {
      const res = await api.importRun(kind, arg);
      if (res) {
        const data = await api.load();
        state.games = data.games;
        state.sessions = data.sessions;
        refresh();
        toast(`Importación completada: ${res.added} nuevos, ${res.updated} actualizados${kind !== 'metadata' ? '.\nDescargando portadas, logos y capturas en segundo plano…' : ''}`, 'success', 6000);
        m.close();
      }
    } catch (err) {
      toast(friendlyError(err), 'error', 7000);
    } finally {
      m.el.classList.remove('busy');
      $('#imp-progress', m.el)?.classList.add('hidden');
    }
  });
}

// --- Ajustes ---------------------------------------------------------------


// El menú de ajustes vive en settings.js.

// --- Juego aleatorio -------------------------------------------------------

// El juego aleatorio (tragaperras) vive en slots.js.
