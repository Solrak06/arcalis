// Mando, sonidos de interfaz, tráileres y visor de capturas.

// --- Sonidos (sintetizados, sin archivos) ---------------------------------
const sfx = (() => {
  let ctx = null;
  const tone = (freq, dur, { type = 'sine', vol = 0.05, slide = 0, delay = 0 } = {}) => {
    const style = state.settings.soundStyle || 'retro';
    if (state.settings.sounds === false || style === 'off') return;
    // Estilo 8 bits: todo con onda cuadrada (más baja, que suena más fuerte).
    if (style === 'retro' && type !== 'square') {
      type = 'square';
      vol *= 0.6;
    }
    vol *= (state.settings.sfxVolume ?? 0.7) / 0.7;
    if (vol <= 0) return;
    try {
      ctx = ctx || new AudioContext();
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {}
  };
  return {
    move: () => tone(1250, 0.045, { vol: 0.025, type: 'triangle' }),
    tab: () => tone(700, 0.07, { vol: 0.035, type: 'triangle', slide: 1.3 }),
    select: () => {
      tone(660, 0.09, { vol: 0.045, type: 'triangle' });
      tone(990, 0.14, { vol: 0.04, type: 'triangle', delay: 0.06 });
    },
    back: () => tone(520, 0.12, { vol: 0.035, type: 'triangle', slide: 0.6 }),
    launch: () => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.04, type: 'sine', delay: i * 0.07 }));
    },
    error: () => tone(180, 0.18, { vol: 0.05, type: 'square', slide: 0.8 }),
    fanfare: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i === 3 ? 0.45 : 0.1, { vol: 0.035, type: 'square', delay: i * 0.09 })),
    boot: () => {
      [392, 523, 659, 784].forEach((f, i) => tone(f, 0.16, { vol: 0.035, type: 'square', delay: i * 0.08 }));
      tone(1047, 0.7, { vol: 0.04, type: 'triangle', delay: 0.34 });
      tone(1568, 0.7, { vol: 0.02, type: 'square', delay: 0.34 });
    },
    // Sonidos de 8 bits para el modo arcade.
    blip: (f = 880, d = 0.05) => tone(f, d, { vol: 0.03, type: 'square' }),
    back8: () => tone(330, 0.14, { vol: 0.035, type: 'square', slide: 0.5 }),
    coin: () => {
      tone(988, 0.08, { vol: 0.035, type: 'square' });
      tone(1319, 0.35, { vol: 0.035, type: 'square', delay: 0.08 });
    },
    start8: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.12, { vol: 0.03, type: 'square', delay: i * 0.09 })),
  };
})();

// --- Mando (Gamepad API, distribución estándar Xbox/PlayStation) ---------
const pad = (() => {
  const BTN = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 6: 'lt', 7: 'rt', 8: 'back', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right', 16: 'home' };
  const REPEATABLE = new Set(['up', 'down', 'left', 'right', 'lb', 'rb']);
  const held = new Map();
  let connected = false;
  let listeners = [];

  function emit(action) {
    for (const fn of listeners) fn(action);
  }

  function poll() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const now = performance.now();
    const pressed = new Set();
    for (const gp of pads) {
      gp.buttons.forEach((b, i) => b.pressed && BTN[i] && pressed.add(BTN[i]));
      const [x = 0, y = 0] = gp.axes;
      if (x < -0.55) pressed.add('left');
      if (x > 0.55) pressed.add('right');
      if (y < -0.55) pressed.add('up');
      if (y > 0.55) pressed.add('down');
    }
    for (const a of pressed) {
      const h = held.get(a);
      if (!h) {
        held.set(a, { since: now, last: now });
        emit(a);
      } else if (REPEATABLE.has(a) && now - h.since > 380 && now - h.last > 95) {
        h.last = now;
        emit(a);
      }
    }
    for (const a of [...held.keys()]) if (!pressed.has(a)) held.delete(a);
    if (pads.length || held.size) requestAnimationFrame(poll);
    else setTimeout(poll, 500);
  }

  window.addEventListener('gamepadconnected', (e) => {
    if (!connected) toast(`Mando conectado: ${e.gamepad.id.replace(/\(.*\)/, '').trim() || 'mando'}`, 'success');
    connected = true;
    document.body.classList.add('has-pad');
  });
  window.addEventListener('gamepaddisconnected', () => {
    connected = [...(navigator.getGamepads?.() || [])].some(Boolean);
    document.body.classList.toggle('has-pad', connected);
  });
  poll();
  return { on: (fn) => listeners.push(fn) };
})();

// --- Tráileres (HLS de Steam vía hls.js) ---------------------------------
const trailer = {
  play(video, t, { muted = true, force = false } = {}) {
    trailer.stop(video);
    if (!t) return false;
    // Con un juego abierto, los tráileres de fondo no arrancan (la galería sí).
    if (!force && document.body.classList.contains('gaming')) return false;
    video.muted = muted;
    if (t.mp4) video.src = t.mp4;
    else if (t.hls && window.Hls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: false, capLevelToPlayerSize: true, maxBufferLength: 20, startLevel: 1 });
      hls.loadSource(t.hls);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_e, d) => d.fatal && trailer.stop(video));
      video._hls = hls;
    } else return false;
    video.play().catch(() => {});
    return true;
  },
  stop(video) {
    if (!video) return;
    video.classList.remove('on');
    if (video._hls) {
      video._hls.destroy();
      video._hls = null;
    }
    if (video.getAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
  },
};

// --- Visor de capturas y tráiler a pantalla completa ---------------------
function openGallery(g, index = 0) {
  const items = [...(g.trailer ? [{ video: g.trailer, thumb: g.trailer.thumb }] : []), ...(g.screenshots || [])];
  if (!items.length) return;
  let i = Math.max(0, Math.min(index, items.length - 1));
  const el = h(`<div class="lightbox">
      <div class="lb-stage"><img class="lb-img" alt=""><video class="lb-video" controls playsinline></video></div>
      <button class="lb-nav prev" title="Anterior">‹</button><button class="lb-nav next" title="Siguiente">›</button>
      <button class="lb-close" title="Cerrar (Esc)">✕</button>
      <div class="lb-head"><b>${esc(g.name)}</b><span class="lb-count"></span></div>
      <div class="lb-strip">${items.map((it, n) => `<button data-n="${n}" class="${it.video ? 'is-video' : ''}"><img src="${esc(it.thumb)}" loading="lazy" alt=""></button>`).join('')}</div>
    </div>`);
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const img = $('.lb-img', el);
  const video = $('.lb-video', el);
  const show = (n) => {
    i = (n + items.length) % items.length;
    const it = items[i];
    trailer.stop(video);
    video.classList.toggle('hidden', !it.video);
    img.classList.toggle('hidden', !!it.video);
    if (it.video) trailer.play(video, it.video, { muted: false, force: true });
    else {
      img.classList.remove('loaded');
      img.src = it.full;
      img.onload = () => img.classList.add('loaded');
    }
    $('.lb-count', el).textContent = `${i + 1} / ${items.length}`;
    $$('.lb-strip button', el).forEach((b, k) => b.classList.toggle('on', k === i));
    $(`.lb-strip [data-n="${i}"]`, el)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  };
  const close = () => {
    trailer.stop(video);
    el.classList.remove('show');
    document.removeEventListener('keydown', onKey, true);
    gallery.active = null;
    setTimeout(() => el.remove(), 250);
  };
  const onKey = (e) => {
    if (e.key === 'Escape' || e.key === 'Backspace') close();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === 'ArrowRight') show(i + 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('keydown', onKey, true);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.lb-close') || e.target === el || e.target.classList.contains('lb-stage')) return close();
    if (e.target.closest('.prev')) return show(i - 1);
    if (e.target.closest('.next')) return show(i + 1);
    const t = e.target.closest('[data-n]');
    if (t) show(+t.dataset.n);
  });
  gallery.active = { close, prev: () => show(i - 1), next: () => show(i + 1) };
  show(i);
}
const gallery = { active: null };

// Botones del mando dentro del visor y en la biblioteca normal.
pad.on((a) => {
  if (gallery.active) {
    if (a === 'b' || a === 'back') gallery.active.close();
    else if (a === 'left' || a === 'lb') gallery.active.prev();
    else if (a === 'right' || a === 'rb') gallery.active.next();
    return;
  }
  if (typeof arcadeMode !== 'undefined' && arcadeMode.active) return arcadeMode.onPad(a);
  if (typeof consoleMode !== 'undefined' && consoleMode.active) return consoleMode.onPad(a);
  if ($('#modal-root').children.length) {
    if (a === 'b') $('#modal-root [data-close]')?.click();
    return;
  }
  if (a === 'start' || a === 'home' || a === 'back') return openBigScreen();
  const keys = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'Enter' };
  // Se envía al elemento con foco (o al body): el document no tiene closest().
  if (keys[a]) (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: keys[a], bubbles: true }));
  else if (a === 'y' && state.selectedId) toggleFav(state.selectedId);
});
