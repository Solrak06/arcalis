// Diagnóstico de un juego que no arranca: el proceso principal revisa el
// acceso directo, el ejecutable, sus DLL, permisos, bloqueos de Windows…
// y aquí se enseña como una lista de comprobaciones con botones para arreglarlo.

const DIAG_ICON = { ok: '✔', warn: '⚠', fail: '✖', info: 'ℹ' };

const diagnose = {
  async open(gameId, failure = {}) {
    const g = gameById(gameId);
    if (!g) return;
    launchSplash.hide?.();
    $('#diag-ask')?.remove();
    const m = openModal(
      `<div class="dg">
        <div class="dg-head" style="--gc:${gameColor(g) || 'var(--accent)'}">
          ${iconHtml(g)}
          <div><small>DIAGNOSTICO</small><h3>${esc(g.name)}</h3></div>
          <button class="btn sm ghost" data-close>✕</button>
        </div>
        <div class="dg-verdict scanning"><div class="dg-scan"><i></i></div><span>Revisando el juego…</span></div>
        <div class="dg-list"></div>
        <div class="mfoot dg-foot">
          <button class="btn ghost" data-dg="folder">📂 Abrir carpeta</button>
          <button class="btn ghost" data-dg="edit">✏️ Editar</button>
          <button class="btn ghost" data-dg="again">🔄 Repetir</button>
          <button class="btn primary" data-dg="play">▶ Volver a intentarlo</button>
        </div>
      </div>`,
      { cls: 'diag' }
    );
    this.m = m;
    this.gameId = gameId;
    m.el.addEventListener('click', (e) => this.onClick(e, failure));
    await this.run(failure);
  },

  async run(failure) {
    const m = this.m;
    const list = $('.dg-list', m.el);
    const verdict = $('.dg-verdict', m.el);
    verdict.className = 'dg-verdict scanning';
    $('span', verdict).textContent = 'Revisando el juego…';
    list.innerHTML = '';
    let res;
    try {
      [res] = await Promise.all([api.diagnose(this.gameId, failure), new Promise((r) => setTimeout(r, 700))]);
    } catch (err) {
      verdict.className = 'dg-verdict fail';
      $('span', verdict).textContent = friendlyError(err);
      return;
    }
    if (!document.contains(list)) return;
    this.checks = res.checks;
    // Primero lo grave, luego avisos, luego el resto.
    const order = { fail: 0, warn: 1, info: 2, ok: 3 };
    const sorted = res.checks.map((c, i) => ({ ...c, i })).sort((a, b) => order[a.status] - order[b.status] || a.i - b.i);
    list.innerHTML = sorted
      .map(
        (c, k) => `<div class="dg-item ${c.status}" style="--i:${k}">
          <span class="dg-ic">${DIAG_ICON[c.status]}</span>
          <div class="dg-txt"><b>${esc(c.title)}</b>${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</div>
          ${c.fix ? `<button class="btn sm ${c.status === 'fail' ? 'primary' : ''}" data-fix="${c.i}">${esc(c.fix.label)}</button>` : ''}
        </div>`
      )
      .join('');
    const fails = res.checks.filter((c) => c.status === 'fail').length;
    const warns = res.checks.filter((c) => c.status === 'warn').length;
    verdict.className = `dg-verdict ${fails ? 'fail' : warns ? 'warn' : 'ok'}`;
    $('span', verdict).innerHTML = fails
      ? `<b>${fails === 1 ? 'Hemos encontrado el problema' : `Hay ${fails} problemas`}</b> · arréglalo con el botón de al lado y vuelve a intentarlo`
      : warns
        ? `<b>Puede ser ${warns === 1 ? 'esto' : 'alguna de estas cosas'}</b> · nada definitivo, pero revisa los avisos`
        : '<b>Todo parece correcto</b> · prueba las sugerencias de abajo';
    fails ? sfx.error() : sfx.select();
  },

  async onClick(e, failure) {
    const fixBtn = e.target.closest('[data-fix]');
    if (fixBtn) {
      const fix = this.checks[+fixBtn.dataset.fix]?.fix;
      if (!fix) return;
      if (fix.kind === 'link') return api.openExternal(fix.url);
      if (fix.kind === 'edit') {
        this.m.close();
        return editGame(this.gameId);
      }
      if (fix.kind === 'scan') {
        this.m.close();
        return virusScan.open([{ gameId: this.gameId }]);
      }
      fixBtn.disabled = true;
      fixBtn.textContent = '…';
      try {
        const msg = await api.diagnoseFix(this.gameId, fix);
        toast(`✔ ${msg}`, 'success');
        if (fix.kind === 'admin') {
          launchSplash.show(gameById(this.gameId));
          return this.m.close();
        }
        return this.run({});
      } catch (err) {
        fixBtn.disabled = false;
        fixBtn.textContent = fix.label;
        return toast(friendlyError(err), 'error');
      }
    }
    const a = e.target.closest('[data-dg]')?.dataset.dg;
    if (!a) return;
    if (a === 'again') return this.run(failure);
    if (a === 'folder') return api.openFolder(this.gameId).catch((err) => toast(friendlyError(err), 'error'));
    if (a === 'edit') {
      this.m.close();
      return editGame(this.gameId);
    }
    if (a === 'play') {
      this.m.close();
      return play(this.gameId);
    }
  },

  // Fallo dudoso (se cerró rápido sin error): se pregunta sin interrumpir.
  ask(gameId, failure) {
    const g = gameById(gameId);
    if (!g) return;
    $('#diag-ask')?.remove();
    const el = h(`<div id="diag-ask" class="dg-ask">
      ${iconHtml(g)}
      <div><b>¿No ha arrancado ${esc(g.name)}?</b><small>Se cerró a los ${failure.seconds || 'pocos'} segundos.</small></div>
      <button class="btn sm primary" data-ask="go">🩺 Diagnosticar</button>
      <button class="btn sm ghost" data-ask="no">Está bien</button>
    </div>`);
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const close = () => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 250);
    };
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-ask]')?.dataset.ask;
      if (a === 'go') this.open(gameId, failure);
      if (a) close();
    });
    setTimeout(close, 20000);
  },

  bind() {
    api.on('game:failed', (p) => {
      launchSplash.hide?.();
      if (p.strong) this.open(p.gameId, p);
      else this.ask(p.gameId, p);
    });
  },
};
