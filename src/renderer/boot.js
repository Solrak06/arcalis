// Pantalla de arranque retro, color de cada juego y vista previa del tráiler al pasar el ratón.

// --- Color del juego ----------------------------------------------------------
function gameColor(g, l = 60) {
  return g?.color ? `hsl(${g.color.h} ${g.color.s}% ${l}%)` : null;
}

// Tiñe la interfaz con el color del juego seleccionado (transición suave vía @property).
function applyGameColor(g) {
  const c = gameColor(g);
  const root = document.documentElement;
  // --g está registrada con @property (para animarla), así que nunca usa el
  // valor de reserva de var(): sin color propio se copia el acento.
  root.style.setProperty('--g', c || root.style.getPropertyValue('--accent') || '#7c5cff');
  root.style.setProperty('--g2', c ? `hsl(${(g.color.h + 45) % 360} ${g.color.s}% 62%)` : root.style.getPropertyValue('--accent-2'));
}

// --- Arranque -------------------------------------------------------------------
const boot = {
  run() {
    const el = $('#boot');
    if (!el) return Promise.resolve();
    if (state.settings.bootIntro === false) {
      el.remove();
      return Promise.resolve();
    }
    el.innerHTML = `<div class="boot-crt"></div>
      <div class="boot-in">
        <svg class="boot-logo" viewBox="0 0 32 32"><path d="M16 3 29 27H3Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="16" cy="19" r="3" fill="currentColor"/></svg>
        <h1 class="boot-title" data-text="ARCADIA">ARCADIA</h1>
        <p class="boot-sub">GAME LIBRARY SYSTEM · ${new Date().getFullYear()}</p>
        <div class="boot-bar"><i></i></div>
        <img class="boot-av" src="${avatarUrl()}" alt="">
        <p class="boot-lines"><span>CHECKING CARTRIDGES ......... ${String(state.games.length).padStart(3, '0')} OK</span><span>LOADING NEON .................. OK</span><span>${esc(pixelUpper(playerName()))} · LV ${String(playerProfile().level).padStart(2, '0')} ......... READY</span><span>CREDITS ...................... ${String(coinBalance()).padStart(4, '0')}</span>${seasonNow() === 'halloween' ? '<span>SPOOKY MODE .................. ON</span>' : seasonNow() === 'xmas' ? '<span>SNOW MODE .................... ON</span>' : ''}<span>INSERT COIN TO CONTINUE</span></p>
      </div>
      <div class="boot-scan"></div>`;
    el.classList.remove('hidden');
    setTimeout(() => sfx.boot(), 550);
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.classList.add('out');
        window.removeEventListener('keydown', finish, true);
        window.removeEventListener('mousedown', finish, true);
        setTimeout(() => el.remove(), 500);
        resolve();
      };
      window.addEventListener('keydown', finish, true);
      window.addEventListener('mousedown', finish, true);
      pad.on(() => finish());
      setTimeout(finish, 2900);
    });
  },
};

// --- Vista previa del tráiler en portadas y cartuchos ---------------------------
const hoverPreview = {
  timer: null,
  el: null,
  bind(root) {
    root.addEventListener('mouseover', (e) => {
      const item = e.target.closest('.card[data-id], .cart-wrap[data-id]');
      if (!item || item === this.el?.item) return;
      this.cancel();
      const g = gameById(item.dataset.id);
      if (!g?.trailer || state.settings.trailers === false) return;
      this.timer = setTimeout(() => this.start(item, g), 1100);
    });
    root.addEventListener('mouseout', (e) => {
      const item = e.target.closest('.card[data-id], .cart-wrap[data-id]');
      if (item && !item.contains(e.relatedTarget)) this.cancel();
    });
  },
  start(item, g) {
    const box = $('.cover', item) || $('.cart-label', item);
    if (!box || !document.contains(item)) return;
    const v = h('<video class="hover-vid" muted loop playsinline></video>');
    box.append(v);
    this.el = { item, v };
    if (trailer.play(v, g.trailer, { muted: true })) v.onplaying = () => v.classList.add('on');
  },
  cancel() {
    clearTimeout(this.timer);
    if (this.el) {
      trailer.stop(this.el.v);
      this.el.v.remove();
      this.el = null;
    }
  },
};
