// Música chiptune/synthwave generada al vuelo con WebAudio (sin archivos):
// bajo pulsante, arpegios, melodía y batería sobre una progresión que va cambiando.

const music = (() => {
  const BPM = 108;
  const STEP = 60 / BPM / 4; // semicorcheas
  // Progresiones (grados en semitonos desde La) que se alternan cada 4 compases.
  const PROGS = [
    [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], // Am F C G
    [[0, 3, 7], [5, 8, 12], [-4, 0, 3], [-2, 2, 5]], // Am Dm F G
    [[-4, 0, 3], [-2, 2, 5], [0, 3, 7], [0, 3, 7]], //  F G Am Am
  ];
  const ROOT = 57; // La3 en MIDI
  let ctx = null;
  let master = null;
  let timer = null;
  let step = 0;
  let nextTime = 0;
  let playing = false;
  let noiseBuf = null;
  let melody = [];

  const freq = (m) => 440 * 2 ** ((m - 69) / 12);

  function voice(type, f, t, dur, vol, { cutoff = 0, slide = 0 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (cutoff) {
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = cutoff;
      o.connect(fl);
      node = fl;
    }
    node.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(t, dur, vol, hp) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur);
  }

  // Melodía nueva cada 4 compases: notas del acorde con algún silencio.
  function newMelody(prog) {
    melody = [];
    for (let bar = 0; bar < 4; bar++) {
      const chord = prog[bar];
      for (let i = 0; i < 16; i++) {
        const onBeat = i % 4 === 0;
        const play = onBeat ? Math.random() < 0.75 : i % 2 === 0 && Math.random() < 0.35;
        melody.push(play ? chord[Math.floor(Math.random() * 3)] + 12 + (Math.random() < 0.25 ? 12 : 0) : null);
      }
    }
  }

  function schedule(t) {
    const bar = Math.floor(step / 16) % 4;
    const section = Math.floor(step / 64);
    const prog = PROGS[section % PROGS.length];
    if (step % 64 === 0) newMelody(prog);
    const chord = prog[bar];
    const i = step % 16;
    // Bajo: corcheas con octava alterna.
    if (i % 2 === 0) voice('square', freq(ROOT - 24 + chord[0] + (i % 4 === 2 ? 12 : 0)), t, STEP * 1.8, 0.07, { cutoff: 900 });
    // Arpegio rápido.
    const arp = chord[i % 3] + 12 * (Math.floor(i / 3) % 2);
    voice('square', freq(ROOT + arp), t, STEP * 0.9, 0.025, { cutoff: 2600 });
    // Melodía (a partir de la segunda vuelta, para que entre poco a poco).
    const m = melody[step % 64];
    if (section > 0 && m != null) voice('triangle', freq(ROOT + m), t, STEP * 3.2, 0.06);
    // Batería.
    if (i === 0 || i === 8 || (i === 10 && bar === 3)) voice('sine', 150, t, 0.22, 0.32, { slide: 0.3 });
    if (i === 4 || i === 12) noise(t, 0.16, 0.12, 1500);
    if (i % 2 === 1) noise(t, 0.04, 0.035, 7000);
  }

  function tick() {
    while (nextTime < ctx.currentTime + 0.15) {
      schedule(nextTime);
      nextTime += STEP;
      step++;
    }
  }

  return {
    get playing() {
      return playing;
    },
    start() {
      if (playing || state.settings.music === false) return;
      try {
        ctx = ctx || new AudioContext();
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        master = ctx.createGain();
        master.gain.value = 0;
        master.gain.linearRampToValueAtTime(0.5 * ((state.settings.musicVolume ?? 0.6) / 0.6), ctx.currentTime + 2);
        master.connect(ctx.destination);
        ctx.resume();
        step = 0;
        nextTime = ctx.currentTime + 0.1;
        playing = true;
        timer = setInterval(tick, 40);
      } catch {}
    },
    stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      const m = master;
      try {
        m.gain.cancelScheduledValues(ctx.currentTime);
        m.gain.setValueAtTime(m.gain.value, ctx.currentTime);
        m.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
        setTimeout(() => m.disconnect(), 800);
      } catch {}
    },
    setVolume(v) {
      if (playing && master) master.gain.setTargetAtTime(0.5 * (v / 0.6), ctx.currentTime, 0.1);
    },
    toggle() {
      if (playing) {
        this.stop();
        saveSettings({ music: false });
      } else {
        state.settings.music = true;
        saveSettings({ music: true });
        this.start();
      }
      return playing;
    },
  };
})();

// La música se pausa si la ventana se oculta (p. ej. al lanzar un juego).
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.stop();
  else if (arcadeMode.active && !Object.keys(state.running).length) music.start();
});
