// Analizador de virus: pasa Microsoft Defender por las carpetas de los juegos
// (uno, toda la biblioteca o una carpeta elegida) y enseña lo que encuentra.

const virusScan = {
  m: null,
  rows: [],
  running: false,

  // Carpetas de la biblioteca, sin repetir (varios juegos pueden compartir una).
  libraryTargets() {
    const seen = new Set();
    return state.games
      .filter((g) => g.installDir || g.exePath)
      .filter((g) => {
        const dir = (g.installDir || g.exePath.replace(/[\\/][^\\/]+$/, '')).toLowerCase();
        if (seen.has(dir)) return false;
        seen.add(dir);
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((g) => ({ gameId: g.id }));
  },

  async open(targets = null) {
    if (this.m) return;
    this.rows = (targets || this.libraryTargets()).map((t) => ({ ...t, status: 'idle' }));
    this.isLibrary = !targets;
    this.error = null;
    this.m = openModal(
      `<div class="mhead"><h3>🛡️ Analizador de virus</h3><button class="icon-btn small" data-close title="Cerrar">✕</button></div>
      <div class="mbody vs"><div class="vs-top"></div><div class="vs-list"></div></div>
      <div class="mfoot vs-foot"></div>`,
      {
        cls: 'medium vs-modal',
        onClose: () => {
          if (this.running) api.scanCancel();
          this.m = null;
        },
      }
    );
    this.m.el.addEventListener('click', (e) => this.onClick(e));
    await refreshScanStatus();
    this.render();
    if (!(await api.scanAvailable().catch(() => false))) {
      this.error = 'Microsoft Defender no está disponible. Si usas otro antivirus, analiza las carpetas desde él.';
      return this.render();
    }
    if (targets) this.start();
  },

  rowInfo(r) {
    const g = r.gameId && gameById(r.gameId);
    return { g, name: g ? g.name : r.folder.split(/[\\/]/).filter(Boolean).pop() || r.folder, dir: g ? g.installDir || g.exePath : r.folder };
  },

  render() {
    if (!this.m) return;
    const el = this.m.el;
    const done = this.rows.filter((r) => ['clean', 'threat', 'error'].includes(r.status));
    const bad = this.rows.filter((r) => r.status === 'threat');
    const errs = this.rows.filter((r) => r.status === 'error').length;
    const cur = this.rows.find((r) => r.status === 'scan');
    const pct = this.rows.length ? (done.length / this.rows.length) * 100 : 0;
    const state_ = this.error ? 'off' : bad.length ? 'bad' : this.running ? 'scan' : done.length ? 'ok' : 'idle';
    const title = {
      off: 'Defender no disponible',
      bad: `${bad.length} ${bad.length === 1 ? 'carpeta con amenazas' : 'carpetas con amenazas'}`,
      scan: `Analizando ${done.length + 1} de ${this.rows.length}…`,
      ok: this.cancelled ? 'Análisis detenido' : errs ? 'Sin amenazas, con avisos' : 'Todo limpio',
      idle: `${this.rows.length} ${this.rows.length === 1 ? 'carpeta' : 'carpetas'} para analizar`,
    }[state_];
    const sub = this.error
      ? esc(this.error)
      : cur
        ? esc(this.rowInfo(cur).name)
        : bad.length
          ? 'Defender no ha borrado nada. Revisa los archivos y ponlos en cuarentena desde Seguridad de Windows.'
          : done.length
            ? `${done.length - errs} analizadas sin amenazas${errs ? ` · ${errs} no se pudieron analizar` : ''}${this.cancelled ? ' (detenido antes de acabar)' : ''}.`
            : `Usa Microsoft Defender, el antivirus de Windows. Solo informa: no borra ni mueve archivos.<br>${esc(autoScanText())}`;
    $('.vs-top', el).innerHTML = `<div class="vs-shield ${state_}"><svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z"/>${state_ === 'bad' ? '<path d="M12 8v5M12 16.5v.01"/>' : state_ === 'ok' ? '<path d="m8.5 12 2.5 2.5 4.5-5"/>' : ''}</svg></div>
      <div class="vs-sum"><b>${title}</b><small>${sub}</small><div class="vs-bar ${this.running ? 'on' : ''}"><i style="width:${pct}%"></i></div></div>`;
    $('.vs-list', el).innerHTML = this.rows.map((r, i) => this.rowHtml(r, i)).join('') || '<p class="muted">No hay carpetas de juegos en la biblioteca.</p>';
    const scanning = $('.vs-row.scan', el);
    if (scanning) scanning.scrollIntoView({ block: 'nearest' });
    $('.vs-foot', el).innerHTML = this.running
      ? '<button class="btn danger" data-vs="stop">Detener</button>'
      : `<button class="btn" data-vs="folder">📁 Elegir otra carpeta…</button>
         ${this.isLibrary ? '' : '<button class="btn" data-vs="library">Toda la biblioteca</button>'}
         <button class="btn primary" data-vs="start" ${this.error || !this.rows.length ? 'disabled' : ''}>${done.length ? '↻ Analizar de nuevo' : '🛡️ Analizar ahora'}</button>`;
  },

  rowHtml(r, i) {
    const { g, name, dir } = this.rowInfo(r);
    const last = g?.scan;
    const n = r.threats?.length || 0;
    const pill =
      r.status === 'queue' ? '<em>EN COLA</em>'
      : r.status === 'scan' ? '<em class="scan"><span class="spinner"></span>ANALIZANDO</em>'
      : r.status === 'clean' ? '<em class="ok">✔ LIMPIO</em>'
      : r.status === 'threat' ? `<em class="bad">⚠ ${n} ${n === 1 ? 'AMENAZA' : 'AMENAZAS'}</em>`
      : r.status === 'error' ? `<em class="err" title="${esc(r.error)}">ERROR</em>`
      : last ? (last.threats.length ? '<em class="bad">⚠ AMENAZA</em>' : `<em class="ok" title="Último análisis">✔ ${esc(fmtRelative(last.at))}</em>`)
      : '<em>SIN ANALIZAR</em>';
    const threats = r.status === 'threat' ? r.threats : r.status === 'idle' && last?.threats.length ? last.threats : [];
    return `<div class="vs-row ${r.status}">
      <div class="vs-main">${g ? iconHtml(g) : '<span class="vs-fold">📁</span>'}<div class="vs-txt"><b>${esc(name)}</b><small title="${esc(dir)}">${esc(r.status === 'error' ? r.error : dir)}</small></div>${pill}</div>
      ${threats.length ? `<div class="vs-threats">${threats.map((t) => `<div><b>${esc(t.name)}</b>${t.files.map((f) => `<small>${esc(f)}</small>`).join('')}</div>`).join('')}
        <div class="vs-acts"><button class="btn sm" data-vs-open="${i}">Abrir carpeta</button><button class="btn sm" data-vs="defender">Abrir Seguridad de Windows</button></div></div>` : ''}
    </div>`;
  },

  async start() {
    if (this.running || !this.rows.length) return;
    this.running = true;
    this.cancelled = false;
    this.rows.forEach((r) => Object.assign(r, { status: 'queue', threats: null, error: null }));
    this.render();
    sfx.select();
    try {
      const res = await api.scanRun(this.rows.map(({ gameId, folder }) => (gameId ? { gameId } : { folder })));
      this.cancelled = res.cancelled;
      // La respuesta final puede llegar antes que el último aviso «scan:item».
      res.results.forEach((x) => this.apply(x));
    } catch (err) {
      toast(friendlyError(err), 'error');
    }
    this.running = false;
    this.rows.forEach((r) => ['queue', 'scan'].includes(r.status) && (r.status = 'idle'));
    const bad = this.rows.filter((r) => r.status === 'threat').length;
    if (bad) {
      sfx.error();
      toast(`⚠ Defender encontró amenazas en ${bad} ${bad === 1 ? 'carpeta' : 'carpetas'}`, 'error', 8000);
    } else if (!this.cancelled) {
      sfx.fanfare();
      toast('🛡️ Análisis terminado: no hay amenazas', 'success');
    }
    this.render();
  },

  // Eventos del proceso principal mientras analiza.
  onProgress(p) {
    if (p.auto || !this.running) return;
    const r = this.rows[p.i];
    if (!r) return;
    r.status = 'scan';
    this.render();
  },
  onItem(res) {
    if (res.auto || !this.running) return;
    this.apply(res);
    this.render();
  },
  apply(res) {
    const r = this.rows.find((x) => (res.gameId ? x.gameId === res.gameId : x.folder === res.folder));
    if (!r) return;
    if (res.error) Object.assign(r, { status: 'error', error: res.error });
    else Object.assign(r, { status: res.threats.length ? 'threat' : 'clean', threats: res.threats });
  },

  async onClick(e) {
    const o = e.target.closest('[data-vs-open]');
    if (o) {
      const r = this.rows[+o.dataset.vsOpen];
      if (r.gameId) api.openFolder(r.gameId).catch((err) => toast(friendlyError(err), 'error'));
      else api.openExternal(`file:///${r.folder.replace(/\\/g, '/')}`);
      return;
    }
    const b = e.target.closest('[data-vs]');
    if (!b) return;
    const a = b.dataset.vs;
    if (a === 'start') return this.start();
    if (a === 'stop') {
      this.cancelled = true;
      return api.scanCancel();
    }
    if (a === 'defender') return api.openExternal('windowsdefender://threat');
    if (a === 'library') {
      this.rows = this.libraryTargets().map((t) => ({ ...t, status: 'idle' }));
      this.isLibrary = true;
      return this.render();
    }
    if (a === 'folder') {
      const picked = await api.openDialog({ title: 'Carpeta que quieres analizar', properties: ['openDirectory'] });
      if (!picked?.length) return;
      this.rows = [{ folder: picked[0], status: 'idle' }];
      this.isLibrary = false;
      this.render();
      return this.start();
    }
  },
};

api.on('scan:progress', (p) => virusScan.onProgress(p));
api.on('scan:item', (r) => virusScan.onItem(r));

// Escudo en la ficha del juego con el resultado del último análisis.
function scanKpiLabel(g) {
  if (!g.scan) return null;
  return g.scan.threats.length ? ['⚠ Amenaza', `${g.scan.threats.length} detectada${g.scan.threats.length === 1 ? '' : 's'}`] : ['🛡️ Limpio', fmtRelative(g.scan.at)];
}

// Análisis semanal automático (lo lanza el proceso principal).
let scanStatus = null;
async function refreshScanStatus() {
  scanStatus = await api.scanStatus().catch(() => null);
  return scanStatus;
}

function autoScanText() {
  const st = scanStatus;
  if (!st?.available) return 'Microsoft Defender no está disponible.';
  if (!st.auto) return 'Análisis semanal automático: desactivado (Ajustes → Datos).';
  if (st.running === 'auto') return 'Análisis semanal en marcha ahora mismo, en segundo plano.';
  if (!st.last) return 'Análisis semanal automático: el primero empieza a los 2 minutos de abrir Arcalis.';
  const next = new Date(st.next);
  return `Análisis semanal: el último fue ${fmtRelative(st.last).toLowerCase()}; el próximo, ${next <= new Date() ? 'en cuanto dejes de jugar' : `el ${next.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}`}.`;
}

api.on('scan:auto', async (p) => {
  await refreshScanStatus();
  if (p.state === 'done') {
    if (p.threats.length) {
      sfx.error();
      toast(`⚠ Análisis semanal: Defender ha encontrado amenazas en ${p.threats.map((t) => t.name).join(', ')}. Ábrelo en Ajustes → Datos → Analizar virus.`, 'error', 12000);
    } else toast(`🛡️ Análisis semanal terminado: tus ${p.total} juegos están limpios`, 'success', 6000);
  }
  if (virusScan.m && !virusScan.running) virusScan.render();
  if (optionsMenu.el && OPTION_GROUPS[optionsMenu.group]?.id === 'data') optionsMenu.render();
});
refreshScanStatus();
