/* =========================================================
   HAPPY 50TH BIRTHDAY — MR. LIUS TAN · GOLDEN PREMIERE
   Vanilla JavaScript (ES6+). No libraries.
   Modules: Utils · ParticleField · Confetti · AmbientSynth · Music
            · Intro · Nav · Reveal · Parallax · Gallery/Lightbox · init
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     UTILS
  --------------------------------------------------------- */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window;
  const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  const rand = (a, b) => a + Math.random() * (b - a);

  /* Pre-rendered glow sprite (cheap to draw thousands of times) */
  const glowSprite = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,248,231,1)');
    g.addColorStop(0.18, 'rgba(247,231,161,.9)');
    g.addColorStop(0.45, 'rgba(212,175,55,.28)');
    g.addColorStop(1, 'rgba(212,175,55,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  })();

  /* ---------------------------------------------------------
     PARTICLE FIELD — floating golden dust (Canvas + rAF)
  --------------------------------------------------------- */
  class ParticleField {
    constructor(canvas, count) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.count = reduceMotion ? Math.round(count * 0.5) : count;
      this.parts = [];
      this.w = 0;
      this.h = 0;
      this.raf = 0;
      this.running = false;
      this.last = 0;
      this.loop = this.loop.bind(this);
    }

    resize() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (!w || !h) return;
      if (w === this.w && h === this.h && this.parts.length) return;
      const oldW = this.w, oldH = this.h;
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * DPR);
      this.canvas.height = Math.round(h * DPR);
      this.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (!this.parts.length) {
        for (let i = 0; i < this.count; i++) this.parts.push(this.make(true));
      } else if (oldW && oldH) {
        this.parts.forEach(p => { p.x *= w / oldW; p.y *= h / oldH; });
      }
      if (!this.running) this.drawStatic();
    }

    make(anywhere) {
      const depth = Math.random();            // 0 = far, 1 = near
      return {
        x: Math.random() * this.w,
        y: anywhere ? Math.random() * this.h : this.h + rand(6, 40),
        r: 0.5 + depth * 1.7,
        vy: -(0.1 + depth * 0.42),
        vx: rand(-0.08, 0.08),
        tw: Math.random() * Math.PI * 2,
        tws: rand(0.012, 0.04),
        a: 0.3 + depth * 0.6
      };
    }

    draw(p) {
      const s = p.r * 4.2;
      this.ctx.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(p.tw));
      this.ctx.drawImage(glowSprite, p.x - s, p.y - s, s * 2, s * 2);
    }

    drawStatic() {
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.parts.forEach(p => this.draw(p));
      this.ctx.globalAlpha = 1;
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min((now - this.last) / 16.67, 3);
      this.last = now;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      for (const p of this.parts) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.tw) * 0.12) * dt;
        p.tw += p.tws * dt;
        if (p.y < -20) Object.assign(p, this.make(false));
        if (p.x < -20) p.x = this.w + 20;
        else if (p.x > this.w + 20) p.x = -20;
        this.draw(p);
      }
      ctx.globalAlpha = 1;
      this.raf = requestAnimationFrame(this.loop);
    }

    start() {
      if (this.running || reduceMotion) { this.resize(); return; }
      this.resize();
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }

  /* ---------------------------------------------------------
     CONFETTI — slow falling gold pieces (runs only when visible)
  --------------------------------------------------------- */
  class Confetti {
    constructor(canvas, count) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.count = count;
      this.pieces = [];
      this.running = false;
      this.raf = 0;
      this.w = 0; this.h = 0;
      this.colors = ['#D4AF37', '#F7E7A1', '#FFF8E7', '#8C6B20', '#E8C65A'];
      this.loop = this.loop.bind(this);
    }

    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * DPR);
      this.canvas.height = Math.round(h * DPR);
      this.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    make(initial) {
      const big = Math.random() > 0.7;
      return {
        x: Math.random() * this.w,
        y: initial ? rand(-this.h * 1.1, -10) : rand(-60, -10), // staggered entrance from above
        w: big ? rand(7, 11) : rand(4, 7),
        h: big ? rand(11, 16) : rand(6, 10),
        rot: Math.random() * Math.PI * 2,
        vr: rand(-0.03, 0.03),
        vy: rand(0.5, 1.25),
        sway: rand(0.4, 1.2),
        swaySpeed: rand(0.01, 0.025),
        phase: Math.random() * 6.28,
        flip: Math.random() * 6.28,
        flipSpeed: rand(0.03, 0.08),
        color: this.colors[(Math.random() * this.colors.length) | 0],
        round: Math.random() > 0.8
      };
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min((now - this.last) / 16.67, 3);
      this.last = now;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      for (const p of this.pieces) {
        p.y += p.vy * dt;
        p.phase += p.swaySpeed * dt;
        p.x += Math.sin(p.phase) * p.sway * 0.5 * dt;
        p.rot += p.vr * dt;
        p.flip += p.flipSpeed * dt;
        if (p.y > this.h + 24) Object.assign(p, this.make(false));
        if (p.y < -20) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.flip));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.9;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      this.raf = requestAnimationFrame(this.loop);
    }

    start() {
      if (this.running || reduceMotion) return;
      this.resize();
      if (!this.pieces.length) for (let i = 0; i < this.count; i++) this.pieces.push(this.make(true));
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }

  /* ---------------------------------------------------------
     AMBIENT SYNTH — built-in fallback when assets/music.mp3 is missing
     (soft piano arpeggio + warm strings-like pad, Web Audio API)
  --------------------------------------------------------- */
  class AmbientSynth {
    constructor() {
      this.ctx = null;
      this.timer = null;
      this.step = 0;
      this.nextTime = 0;
      this.vol = 0.6;
      this.muted = false;
      this.STEP = 0.46;                       // seconds per arpeggio note
      this.PATTERN = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];
      this.CHORDS = [                          // Am – F – C – G  (MIDI notes)
        { bass: 33, pad: [57, 60, 64], arp: [57, 64, 69, 72] },
        { bass: 29, pad: [53, 57, 60], arp: [53, 60, 65, 69] },
        { bass: 36, pad: [55, 60, 64], arp: [55, 64, 67, 72] },
        { bass: 31, pad: [55, 59, 62], arp: [55, 62, 67, 71] }
      ];
    }

    static hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      this.bus = ctx.createGain();
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const conv = ctx.createConvolver();
      conv.buffer = this.impulse(3, 2.4);
      dry.gain.value = 0.75;
      wet.gain.value = 0.55;
      this.bus.connect(dry); dry.connect(this.master);
      this.bus.connect(conv); conv.connect(wet); wet.connect(this.master);
      this.master.connect(comp); comp.connect(ctx.destination);
      this.applyVolume();
      return true;
    }

    impulse(seconds, decay) {
      const len = this.ctx.sampleRate * seconds;
      const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
      return buf;
    }

    applyVolume() {
      if (!this.ctx) return;
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol * 0.8, this.ctx.currentTime, 0.05);
    }

    setVolume(v) { this.vol = v; this.applyVolume(); }
    setMuted(m) { this.muted = m; this.applyVolume(); }

    tone(freq, t, dur, type, peak, attack, cutoff) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let node = o;
      if (cutoff) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = cutoff;
        o.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(this.bus);
      o.start(t);
      o.stop(t + dur + 0.1);
    }

    playStep(n, t) {
      const s = n % 16;
      const chord = this.CHORDS[Math.floor(n / 16) % this.CHORDS.length];
      if (s === 0) {
        const len = this.STEP * 16 + 1.5;
        this.tone(AmbientSynth.hz(chord.bass), t, len, 'sine', 0.2, 1.2, 400);
        chord.pad.forEach((m, i) => {
          this.tone(AmbientSynth.hz(m), t, len, 'sawtooth', 0.016, 2.2, 650);
          this.tone(AmbientSynth.hz(m) * 1.004, t, len, 'triangle', 0.03, 2.4, 900);
          if (i === 2) this.tone(AmbientSynth.hz(m + 12), t + 0.4, len - 0.4, 'sine', 0.018, 3, 1400);
        });
      }
      // soft piano-like arpeggio
      const note = chord.arp[this.PATTERN[s]];
      const accent = s % 4 === 0 ? 1.25 : 0.85;
      this.tone(AmbientSynth.hz(note), t, 2.4, 'sine', 0.12 * accent, 0.01);
      this.tone(AmbientSynth.hz(note + 12), t, 0.9, 'triangle', 0.018 * accent, 0.01, 3000);
      // gentle high melody on chord changes
      if (s === 0 || s === 8) this.tone(AmbientSynth.hz(chord.arp[3] + 12), t + 0.02, 3, 'sine', 0.07, 0.02);
    }

    schedule() {
      if (!this.ctx) return;
      while (this.nextTime < this.ctx.currentTime + 1.2) {
        this.playStep(this.step, this.nextTime);
        this.step++;
        this.nextTime += this.STEP;
      }
    }

    play() {
      if (!this.ctx && !this.init()) return false;
      this.ctx.resume();
      if (!this.timer) {
        this.nextTime = this.ctx.currentTime + 0.15;
        this.timer = setInterval(() => this.schedule(), 250);
      }
      return true;
    }

    pause() { if (this.ctx) this.ctx.suspend(); }
  }

  /* ---------------------------------------------------------
     MUSIC — unified controller for <audio> file + synth fallback
     The audio element lives for the whole page, so music never
     restarts when scrolling between sections.
  --------------------------------------------------------- */
  const Music = {
    audio: $('#bgm'),
    synth: new AmbientSynth(),
    mode: 'file',
    playing: false,
    wantPlay: false,
    volume: 0.6,
    muted: false,

       init() {
      this.ui = {
        player: $('#player'),
        play: $('#pPlay'),
        mute: $('#pMute'),
        vol: $('#pVol'),
        status: $('#pStatus')
      };
      this.audio.volume = this.volume;
      this.audio.loop = true; // pastikan looping aktif

      this.audio.addEventListener('error', () => this.useSynth(this.wantPlay));
      this.audio.addEventListener('playing', () => this.setPlaying(true));
      this.audio.addEventListener('pause', () => { if (this.mode === 'file') this.setPlaying(false); });

      // Pengaman tambahan saat lagu selesai agar langsung berulang
      this.audio.addEventListener('ended', () => {
        if (this.mode === 'file' && this.wantPlay) {
          this.audio.currentTime = 0;
          this.audio.play().catch(() => {});
        }
      });

      this.ui.play.addEventListener('click', () => this.toggle());
      this.ui.mute.addEventListener('click', () => this.toggleMute());
      this.ui.vol.addEventListener('input', e => this.onSlider(+e.target.value));
      this.paintSlider();
      this.render();
    },


    /* Must be called from a user gesture (the ENTER button) */
    start() {
      this.wantPlay = true;
      this.play();
    },

    async play() {
      this.wantPlay = true;
      if (this.mode === 'synth') {
        this.synth.play();
        this.setPlaying(true);
        return;
      }
      try {
        await this.audio.play();
        this.setPlaying(true);
      } catch (err) {
        if (err && err.name === 'NotAllowedError') this.setPlaying(false);
        else this.useSynth(true);       // file missing / unsupported → fallback
      }
    },

    pause() {
      this.wantPlay = false;
      if (this.mode === 'synth') this.synth.pause();
      else this.audio.pause();
      this.setPlaying(false);
    },

    toggle() { this.playing ? this.pause() : this.play(); },

        useSynth(autoplay) {
      if (this.mode === 'synth') return;
      this.mode = 'synth';
      this.synth.vol = this.volume;
      this.synth.muted = this.muted;
      this.ui.player.title = 'assets/HBD.mp3 not found — playing built-in ambient music';
      if (autoplay) { this.synth.play(); this.setPlaying(true); }
    },


    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted && this.volume === 0) this.volume = 0.5;
      this.applyVolume();
    },

    onSlider(v) {
      this.volume = v / 100;
      this.muted = v === 0;
      this.applyVolume();
    },

    applyVolume() {
      this.audio.volume = this.volume;
      this.audio.muted = this.muted;
      this.synth.setVolume(this.volume);
      this.synth.setMuted(this.muted);
      this.ui.vol.value = Math.round(this.volume * 100);
      this.paintSlider();
      this.render();
    },

    setPlaying(state) {
      if (this.playing === state) return;
      this.playing = state;
      this.render();
    },

    paintSlider() {
      this.ui.vol.style.setProperty('--fill', (this.muted ? 0 : this.volume * 100) + '%');
    },

    render() {
      const { player, play, mute, status } = this.ui;
      player.classList.toggle('is-playing', this.playing);
      player.classList.toggle('is-muted', this.muted || this.volume === 0);
      play.setAttribute('aria-pressed', String(this.playing));
      play.setAttribute('aria-label', this.playing ? 'Pause music' : 'Play music');
      mute.setAttribute('aria-pressed', String(this.muted));
      mute.setAttribute('aria-label', this.muted ? 'Unmute music' : 'Mute music');
      status.textContent = this.playing ? 'Now Playing' : 'Paused';
    }
  };

  /* ---------------------------------------------------------
     FIELDS (created in init)
  --------------------------------------------------------- */
  let introField, mainField, messageField, confetti;

  /* ---------------------------------------------------------
     INTRO — the grand entrance
  --------------------------------------------------------- */
  const Intro = {
    entered: false,
    init() {
      this.el = $('#intro');
      this.btn = $('#enterBtn');
      this.btn.addEventListener('click', () => this.enter());
    },
    enter() {
      if (this.entered) return;
      this.entered = true;

      Music.start();                              // user gesture → autoplay-safe
      window.scrollTo(0, 0);
      document.body.classList.add('entered');
      this.el.classList.add('leaving');           // cinematic curtain
      mainField.start();                          // golden particles for the page

      const unlock = reduceMotion ? 50 : 1300;
      const remove = reduceMotion ? 100 : 2400;
      setTimeout(() => document.body.classList.remove('is-locked'), unlock);
      setTimeout(() => {
        this.el.hidden = true;
        introField.stop();
        const hero = $('#home .eyebrow');
        if (hero) { /* keep focus order sensible */ document.getElementById('home').setAttribute('tabindex', '-1'); document.getElementById('home').focus({ preventScroll: true }); }
      }, remove);
    }
  };

  /* ---------------------------------------------------------
     NAV — hamburger, active section, smooth links
  --------------------------------------------------------- */
  const Nav = {
    init() {
      this.nav = $('#nav');
      this.toggle = $('#navToggle');
      this.links = $$('[data-link]');

      this.toggle.addEventListener('click', () => this.set(!this.nav.classList.contains('open')));
      this.links.forEach(a => a.addEventListener('click', () => this.set(false)));
      document.addEventListener('keydown', e => { if (e.key === 'Escape') this.set(false); });
      document.addEventListener('click', e => {
        if (this.nav.classList.contains('open') && !this.nav.contains(e.target)) this.set(false);
      });
      window.addEventListener('resize', () => { if (window.innerWidth > 860) this.set(false); });

      // active section indicator
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
          entries.forEach(en => { if (en.isIntersecting) this.activate(en.target.id); });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach(s => io.observe(s));
      }
    },
    set(open) {
      this.nav.classList.toggle('open', open);
      this.toggle.setAttribute('aria-expanded', String(open));
      this.toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    },
    activate(id) {
      this.links.forEach(a => {
        const on = a.dataset.link === id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
  };

  /* ---------------------------------------------------------
     REVEAL — scroll reveal with Intersection Observer
  --------------------------------------------------------- */
  const Reveal = {
    init() {
      const items = $$('.reveal, .shot');
      if (!('IntersectionObserver' in window) || reduceMotion) {
        items.forEach(el => el.classList.add('in'));
        return;
      }
      // stagger gallery items by column rhythm
      $$('.shot').forEach((el, i) => el.style.setProperty('--d', ((i % 3) * 0.12) + 's'));

      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(en => {
          if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(el => io.observe(el));
    }
  };

  /* ---------------------------------------------------------
     PARALLAX — subtle scroll + pointer movement on hero
  --------------------------------------------------------- */
  const Parallax = {
    init() {
      if (reduceMotion) return;
      this.hero = $('#home');
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY;
          if (y < window.innerHeight * 1.4) this.hero.style.setProperty('--sy', y.toFixed(1));
          ticking = false;
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });

      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let pt = false, nx = 0, ny = 0;
        window.addEventListener('pointermove', e => {
          nx = (e.clientX / window.innerWidth - 0.5) * 2;
          ny = (e.clientY / window.innerHeight - 0.5) * 2;
          if (pt) return;
          pt = true;
          requestAnimationFrame(() => {
            this.hero.style.setProperty('--px', nx.toFixed(3));
            this.hero.style.setProperty('--py', ny.toFixed(3));
            pt = false;
          });
        }, { passive: true });
      }
    }
  };

  /* ---------------------------------------------------------
     GALLERY — 10 photo slots, placeholders, lightbox
  --------------------------------------------------------- */
  const Gallery = {
    shots: [],
    index: 0,
    opener: null,

    placeholder(n, ratio) {
      const [rw, rh] = (ratio || '3/4').split('/').map(Number);
      const W = 600, H = Math.round(W * (rh / rw));
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c1509"/><stop offset="1" stop-color="#050505"/></linearGradient></defs>` +
        `<rect width="100%" height="100%" fill="url(#g)"/>` +
        `<rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="none" stroke="#D4AF37" stroke-opacity=".5" stroke-dasharray="6 8"/>` +
        `<path d="M${W / 2} ${H / 2 - 112} l10 10 -10 10 -10 -10z" fill="#D4AF37"/>` +
        `<text x="50%" y="${H / 2 - 8}" text-anchor="middle" font-family="Georgia,serif" font-size="78" font-weight="700" fill="#D4AF37">${String(n).padStart(2, '0')}</text>` +
        `<text x="50%" y="${H / 2 + 38}" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" letter-spacing="6" fill="#F7E7A1">PHOTO SLOT</text>` +
        `<text x="50%" y="${H / 2 + 68}" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" fill="#FFF8E7" fill-opacity=".6">assets/images/photo${n}.jpg</text>` +
        `</svg>`;
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },

    init() {
      this.grid = $('#galleryGrid');
      this.lb = $('#lightbox');
      this.lbImg = $('#lbImg');
      this.lbCap = $('#lbCap');
      this.frame = $('.lb-frame', this.lb);
      this.shots = $$('.shot', this.grid);

      this.shots.forEach((fig, i) => {
        const img = $('img', fig);
        const frame = $('.frame', fig);
        const n = i + 1;
        const ratio = img.dataset.ratio;

        const fail = () => {
          if (fig.classList.contains('is-placeholder')) return;
          fig.classList.add('is-placeholder');
          img.src = this.placeholder(n, ratio);
        };
        const ok = () => {
          if (fig.classList.contains('is-placeholder')) return;
          if (img.naturalWidth) frame.style.setProperty('--r', `${img.naturalWidth}/${img.naturalHeight}`); // no cropping
        };
        img.addEventListener('error', fail);
        img.addEventListener('load', ok);
        if (img.complete) { img.naturalWidth ? ok() : fail(); }

        $('.shot-btn', fig).addEventListener('click', e => this.open(i, e.currentTarget));
      });

      $('#lbClose').addEventListener('click', () => this.close());
      $('#lbPrev').addEventListener('click', () => this.go(-1));
      $('#lbNext').addEventListener('click', () => this.go(1));
      this.lb.addEventListener('click', e => {
        if (e.target === this.lb || e.target.classList.contains('lb-stage')) this.close();
      });

      document.addEventListener('keydown', e => {
        if (this.lb.hidden) return;
        if (e.key === 'Escape') this.close();
        else if (e.key === 'ArrowRight') this.go(1);
        else if (e.key === 'ArrowLeft') this.go(-1);
        else if (e.key === 'Tab') this.trap(e);
      });

      // swipe on touch devices
      let sx = 0, sy = 0;
      this.lb.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
      this.lb.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) this.go(dx < 0 ? 1 : -1);
      }, { passive: true });
    },

    srcFor(i) {
      const fig = this.shots[i];
      const img = $('img', fig);
      return img.currentSrc || img.src;
    },

    load(i) {
      const n = i + 1;
      const fig = this.shots[i];
      const ratio = $('img', fig).dataset.ratio;
      this.lbImg.onerror = () => {
        this.lbImg.onerror = null;
        this.lbImg.src = this.placeholder(n, ratio);
      };
      this.lbImg.src = this.srcFor(i);
      this.lbImg.alt = $('img', fig).alt;
      this.lbCap.textContent = `${String(n).padStart(2, '0')} / ${String(this.shots.length).padStart(2, '0')}`;
    },

    open(i, opener) {
      this.opener = opener;
      this.index = i;
      this.load(i);
      this.lb.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => requestAnimationFrame(() => this.lb.classList.add('open')));
      $('#lbClose').focus({ preventScroll: true });
    },

    close() {
      if (this.lb.hidden) return;
      this.lb.classList.remove('open');
      setTimeout(() => {
        this.lb.hidden = true;
        document.documentElement.style.overflow = '';
        if (this.opener) this.opener.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 420);
    },

    go(dir) {
      const total = this.shots.length;
      this.index = (this.index + dir + total) % total;
      this.frame.style.setProperty('--sx', dir > 0 ? '-30px' : '30px');
      this.frame.classList.add('switching');
      setTimeout(() => {
        this.load(this.index);
        const done = () => requestAnimationFrame(() => this.frame.classList.remove('switching'));
        if (this.lbImg.complete) done(); else { this.lbImg.onload = done; setTimeout(done, 700); }
      }, reduceMotion ? 0 : 230);
      // preload neighbours
      [1, -1].forEach(d => { const im = new Image(); im.src = this.srcFor((this.index + d + total) % total); });
    },

    trap(e) {
      const f = $$('.lb-btn', this.lb);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!f.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  };

  /* ---------------------------------------------------------
     VISIBILITY — run heavy canvases only when needed
  --------------------------------------------------------- */
  function watchCanvases() {
    if (!('IntersectionObserver' in window)) return;

    const watch = (el, onIn, onOut) => {
      new IntersectionObserver(entries => {
        entries.forEach(en => (en.isIntersecting ? onIn() : onOut()));
      }, { threshold: 0.05 }).observe(el);
    };

    watch($('#message'), () => messageField.start(), () => messageField.stop());
    watch($('#wishes'), () => confetti.start(), () => confetti.stop());

    // pause everything when the tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { mainField.stop(); introField.stop(); messageField.stop(); confetti.stop(); }
      else {
        if (Intro.entered) mainField.start(); else introField.start();
      }
    });
  }

  let resizeTimer;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      [introField, mainField, messageField].forEach(f => f.resize());
      confetti.resize();
    }, 200);
  }

  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
  function init() {
    introField   = new ParticleField($('#introCanvas'),   isMobile ? 50 : 90);
    mainField    = new ParticleField($('#mainCanvas'),    isMobile ? 38 : 70);
    messageField = new ParticleField($('#messageCanvas'), isMobile ? 22 : 40);
    confetti     = new Confetti($('#confettiCanvas'),     isMobile ? 48 : 90);

    introField.start();
    Music.init();
    Intro.init();
    Nav.init();
    Reveal.init();
    Parallax.init();
    Gallery.init();
    watchCanvases();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
