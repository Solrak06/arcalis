// Temporizadores (cuenta atrás manual, automática al jugar y descansos) y modo
// no molestar (Arcalis a pantalla completa, sin escritorio, solo juegos).
// La cuenta atrás vive en el proceso principal: aquí solo se pinta y se avisa.

const TIMER_PRESETS = [15, 30, 45, 60, 90, 120];

function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`;
}

const gameTimer = {
  cur: null,
  tick: null,

  set(t) {
    this.cur = t;
    this.render();
    clearInterval(this.tick);
    if (t) this.tick = setInterval(() => this.update(), 1000);
  },

  left() {
    return this.cur ? this.cur.end - Date.now() : 0;
  },

  // Chip de la barra superior con la cuenta atrás.
  render() {
    const chip = $('#timer-chip');
    if (chip) {
      chip.classList.toggle('hidden', !this.cur);
      chip.title = this.cur ? `${this.cur.label || 'Temporizador'} · pulsa para verlo` : '';
    }
    this.update();
    if (optionsMenu.el && OPTION_GROUPS[optionsMenu.group]?.id === 'timer') optionsMenu.refreshPlayer();
  },

  update() {
    const t = this.cur;
    const left = this.left();
    for (const el of $$('[data-timer-left]')) el.textContent = t ? fmtClock(left) : '--:--';
    for (const el of $$('[data-timer-ring]')) el.style.setProperty('--p', t ? Math.max(0, left / (t.end - t.start)) : 0);
    $('#timer-chip')?.classList.toggle('urgent', !!t && left < 5 * 60000);
  },

  async start(minutes, label = '') {
    try {
      this.set(await api.timerStart({ minutes, label }));
      sfx.select();
      toast(`⏰ Temporizador de ${minutes >= 60 && minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`} en marcha${label ? ` · ${label}` : ''}`, 'success');
    } catch (err) {
      toast(friendlyError(err), 'error');
    }
  },

  async add(minutes) {
    if (!this.cur) return this.start(minutes);
    const left = Math.ceil(this.left() / 60000);
    this.set(await api.timerStart({ minutes: left + minutes, label: this.cur.label }));
    sfx.blip(990, 0.05);
  },

  async cancel() {
    await api.timerCancel();
    this.set(null);
    sfx.back();
  },

  // ¡Tiempo! Pantalla grande con tu personaje, alarma y botones para alargar.
  done({ label, minutes, gameName, playing }) {
    this.set(null);
    $('#timer-done')?.remove();
    const el = h(`<div id="timer-done" class="td-wrap">
      <div class="td">
        <div class="td-rays"></div>
        <img class="td-av" src="${heroOrAvatar(10)}" alt="">
        <small>⏰ TEMPORIZADOR · ${minutes} MIN</small>
        <b>¡SE ACABO EL TIEMPO!</b>
        <p>${esc(gameName ? `Hora de dejar ${gameName}. Guarda la partida y descansa un poco.` : label ? `«${label}» ha terminado.` : 'Tu temporizador ha terminado.')}</p>
        <div class="td-btns">
          <button class="btn" data-td-add="10">+10 min</button>
          <button class="btn" data-td-add="30">+30 min</button>
          <button class="btn primary" data-td-ok>Vale</button>
        </div>
      </div>
    </div>`);
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const img = $('.td-av', el);
    if (state.settings.avatarMode !== 'invader') playEmote(img, 'cry', { cell: 10, ms: 2400 });
    // Alarma: tres tandas de pitidos.
    let n = 0;
    const ring = () => {
      if (!document.contains(el) || n++ >= 3) return;
      [0, 140, 280].forEach((d) => setTimeout(() => sfx.blip(1320, 0.09), d));
      setTimeout(ring, 1100);
    };
    ring();
    const close = () => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 250);
    };
    el.addEventListener('click', (e) => {
      const add = e.target.closest('[data-td-add]');
      if (add) {
        this.start(+add.dataset.tdAdd, label);
        return close();
      }
      if (e.target.closest('[data-td-ok]') || e.target === el) close();
    });
    if (!playing) setTimeout(() => document.contains(el) && el.classList.add('pulse'), 4000);
  },

  // Panel de Opciones → Temporizador.
  panel() {
    const t = this.cur;
    return `<div class="tm-panel">
      <div class="tm-live ${t ? 'on' : ''} deco">
        <div class="tm-ring" data-timer-ring style="--p:${t ? Math.max(0, this.left() / (t.end - t.start)) : 0}"><b data-timer-left>${t ? fmtClock(this.left()) : '--:--'}</b></div>
        <div class="tm-info">
          ${t ? `<small>${t.auto ? 'AUTOMATICO AL JUGAR' : 'EN MARCHA'}</small><b>${esc(t.label || 'Temporizador')}</b><span>Acaba a las ${new Date(t.end).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
            <div class="op-btns"><button class="op-btn" data-tm-add="5">+5 MIN</button><button class="op-btn" data-tm-add="15">+15 MIN</button><button class="op-btn" data-tm-cancel>✕ CANCELAR</button></div>`
          : `<small>SIN TEMPORIZADOR</small><b>¿Cuánto vas a jugar?</b><span>Elige un tiempo y Arcalis te avisa al acabar, aunque estés dentro del juego.</span>`}
        </div>
      </div>
      <div class="tm-presets">${TIMER_PRESETS.map((m) => `<button class="tm-preset" data-tm-start="${m}"><b>${m >= 60 ? (m / 60).toLocaleString('es-ES') : m}</b><small>${m >= 60 ? (m === 60 ? 'HORA' : 'HORAS') : 'MIN'}</small></button>`).join('')}</div>
      <div class="op-row"><div class="op-lbl"><b>Otro tiempo</b><small>Minutos y, si quieres, para qué es.</small></div>
        <div class="tm-custom"><input class="op-input tm-min" id="tm-min" type="number" min="1" max="1440" value="25"><input class="op-input" id="tm-label" maxlength="40" placeholder="Etiqueta (opcional)" spellcheck="false"><button class="op-btn" data-tm-custom>▶ EMPEZAR</button></div></div>
    </div>`;
  },

  onPanelClick(e) {
    const s = e.target.closest('[data-tm-start]');
    if (s) return this.start(+s.dataset.tmStart), true;
    const a = e.target.closest('[data-tm-add]');
    if (a) return this.add(+a.dataset.tmAdd), true;
    if (e.target.closest('[data-tm-cancel]')) return this.cancel(), true;
    if (e.target.closest('[data-tm-custom]')) {
      const m = Math.round(+$('#tm-min').value);
      if (!(m >= 1)) return toast('Escribe cuántos minutos', 'error'), true;
      this.start(Math.min(1440, m), $('#tm-label').value.trim());
      return true;
    }
    return false;
  },

  bind() {
    api.on('timer', (t) => this.set(t));
    api.on('timer:done', (p) => this.done(p));
    api.on('timer:warn', ({ minutes, label }) => {
      toast(`⏳ Quedan ${minutes} min${label ? ` de ${label}` : ''}. Ve buscando un punto de guardado.`, 'info', 7000);
      sfx.blip(990, 0.08);
    });
    api.on('timer:break', ({ minutes }) => toast(`🧘 Llevas ${fmtTime(minutes * 60)} seguidos jugando. ¡Toca estirar!`, 'info', 7000));
    $('#timer-chip').onclick = () => settingsDialog('timer');
  },
};

function heroOrAvatar(cell = 8) {
  return state.settings.avatarMode !== 'invader' ? heroAvatarUrl(state.settings.avatar, cell) : avatarUrl();
}

// --- Modo no molestar ------------------------------------------------------------
const focusMode = {
  get on() {
    return !!state.settings.focusMode;
  },

  apply(on) {
    state.settings.focusMode = !!on;
    document.body.classList.toggle('focus-mode', !!on);
    const b = $('#btn-focus');
    if (b) {
      b.classList.toggle('on', !!on);
      b.title = on ? 'Modo no molestar activado · pulsa para salir (Ctrl+Mayús+Q)' : 'Modo no molestar: solo juegos, sin escritorio';
    }
  },

  async enter() {
    if (this.on) return;
    const ok = await confirmDialog(
      '🌙 Modo no molestar',
      'Arcalis ocupará toda la pantalla y <b>no volverás a ver el escritorio</b>: abres los juegos desde aquí y, al cerrarlos, vuelves directamente al launcher.<br><br>Para salir: el botón 🌙 de arriba, Opciones → No molestar, o <b>Ctrl + Mayús + Q</b>.',
      'Entrar'
    );
    if (!ok) return;
    await api.setFocusMode(true);
    this.apply(true);
    this.splash(true);
  },

  async exit() {
    if (!this.on) return;
    const ok = await confirmDialog('Salir del modo no molestar', 'Volverás a ver el escritorio y la barra de tareas. ¿Seguro?', 'Salir');
    if (!ok) return;
    await api.setFocusMode(false);
    this.apply(false);
    this.splash(false);
  },

  toggle() {
    return this.on ? this.exit() : this.enter();
  },

  splash(on) {
    const el = h(`<div class="fm-splash ${on ? 'in' : 'out'}"><div><span>${on ? '🌙' : '☀️'}</span><b>${on ? 'MODO NO MOLESTAR' : 'MODO NORMAL'}</b><small>${on ? 'Solo juegos. Nada de escritorio.' : 'Vuelve el escritorio'}</small></div></div>`);
    document.body.append(el);
    on ? sfx.start8() : sfx.back();
    setTimeout(() => el.classList.add('bye'), 1600);
    setTimeout(() => el.remove(), 2100);
  },

  panel() {
    const on = this.on;
    return `<div class="fm-card deco ${on ? 'on' : ''}">
      <span class="fm-moon">🌙</span>
      <div><small>${on ? 'ACTIVADO' : 'DESACTIVADO'}</small><b>${on ? 'Estás en modo no molestar' : 'Solo juegos, sin escritorio'}</b>
        <span>${on ? 'Arcalis no se minimiza, Alt+F4 no la cierra y, al salir de un juego, vuelves aquí. Si se va al fondo sin un juego abierto, vuelve sola.' : 'Pantalla completa sin barra de tareas. Lanzas los juegos desde aquí y al cerrarlos vuelves al launcher, nunca al escritorio. El temporizador te avisa cuando toque parar.'}</span></div>
      <button class="op-btn big" data-fm-toggle>${on ? '☀️ SALIR' : '🌙 ENTRAR'}</button>
    </div>
    <div class="op-btns"><button class="op-btn" data-fm-login>${this.login ? '✓ ' : ''}ARRANCAR ARCALIS CON WINDOWS</button><button class="op-btn" data-fm-quit>⏻ CERRAR ARCALIS</button></div>
    <p class="op-muted">Atajo para salir: <b>Ctrl + Mayús + Q</b>. Si un juego se queda colgado, Ctrl + Alt + Supr sigue funcionando.</p>`;
  },

  async onPanelClick(e) {
    if (e.target.closest('[data-fm-toggle]')) {
      optionsMenu.close();
      await this.toggle();
      return true;
    }
    if (e.target.closest('[data-fm-login]')) {
      this.login = await api.loginItem(!this.login).catch(() => this.login);
      toast(this.login ? 'Arcalis se abrirá al encender el PC' : 'Arcalis ya no se abrirá sola', 'success');
      optionsMenu.refreshPlayer();
      return true;
    }
    if (e.target.closest('[data-fm-quit]')) {
      if (await confirmDialog('Cerrar Arcalis', '¿Cerrar Arcalis del todo?', 'Cerrar', true)) api.quit();
      return true;
    }
    return false;
  },

  bind() {
    this.apply(state.settings.focusMode);
    api.loginItem(null).then((v) => (this.login = v)).catch(() => {});
    api.on('focus:mode', (on) => this.apply(on));
    api.on('focus:blocked', () => toast('🌙 Estás en modo no molestar. Para salir: botón 🌙 de arriba o Ctrl + Mayús + Q', 'info', 5000));
    $('#btn-focus').onclick = () => this.toggle();
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'q') {
        e.preventDefault();
        e.stopPropagation();
        this.on ? this.exit() : this.enter();
      }
    }, true);
  },
};

// --- Rendimiento ------------------------------------------------------------------
// «Fluido» quita lo más caro de pintar (CRT, fondo difuminado, estrellas,
// inclinación 3D). Además, con la ventana sin foco o tras un rato sin tocar
// nada, todas las animaciones decorativas se paran: la GPU descansa.
const perf = {
  idleTimer: null,

  fast() {
    const m = state.settings.perfMode || 'auto';
    if (m === 'fast') return true;
    if (m === 'quality') return false;
    return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  },

  apply() {
    const fast = this.fast();
    document.body.classList.toggle('perf-fast', fast);
    if (fast) stars.toggle(false);
    else stars.toggle(!!state.settings.stars && !document.body.classList.contains('gaming'));
  },

  wake() {
    if (document.body.classList.contains('idle')) document.body.classList.remove('idle');
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      // Con un tráiler en marcha no se considera inactivo.
      if ([...document.querySelectorAll('video')].some((v) => !v.paused)) return this.wake();
      document.body.classList.add('idle');
    }, 60000);
  },

  bind() {
    this.apply();
    const wake = () => this.wake();
    for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, wake, { passive: true, capture: true });
    pad.on(wake);
    window.addEventListener('blur', () => document.body.classList.add('win-blur'));
    window.addEventListener('focus', () => {
      document.body.classList.remove('win-blur');
      this.wake();
    });
    this.wake();
  },
};
