/* =========================================================
   audio.js — Natural Réunion ambience
   ---------------------------------------------------------
   Bird ambience crossfades continuously between two players.
   Rooster and church bells are occasional foreground events.
   ========================================================= */

const AudioSystem = {
  birdSrc: 'assets/audio/ambience/selected/oiseaux-v2.m4a',
  events: {
    rooster: { src: 'assets/audio/ambience/selected/coq-v2.m4a', gain: 0.82 },
    bells: { src: 'assets/audio/ambience/selected/cloches-eglise.m4a', gain: 0.92 }
  },
  birds: [],
  activeBird: 0,
  eventPlayer: null,
  eventGain: 1,
  roosterTimer: null,
  bellsTimer: null,
  currentEvent: '',
  fadeTimer: null,
  crossing: false,
  enabled: true,
  interacted: false,
  voiceActive: false,

  levels: {
    ambience: 0.3,
    ambienceUnderVoice: 0.065,
    sfx: 0.65,
    voice: 1
  },

  setup() {
    if (this.birds.length) return;
    this.birds = [this.createBirdPlayer(0), this.createBirdPlayer(1)];
    this.eventPlayer = new Audio();
    this.eventPlayer.preload = 'auto';
    this.eventPlayer.playsInline = true;
    this.eventPlayer.addEventListener('ended', () => { this.currentEvent = ''; });
    this.eventPlayer.addEventListener('error', () => { this.currentEvent = ''; });

    try { this.enabled = localStorage.getItem('marmite-ambience-muted-v3') !== '1'; } catch (e) { /* optional */ }
    this.updateButton();
    document.getElementById('audio-toggle')?.addEventListener('click', (event) => {
      event.stopPropagation();
      this.toggle();
    });

    const unlock = (event) => {
      if (event.target?.closest?.('#audio-toggle')) return;
      this.interacted = true;
      this.start();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
      else if (this.enabled && this.interacted) this.start();
    });
  },

  createBirdPlayer(index) {
    const player = new Audio(this.birdSrc);
    player.preload = index === 0 ? 'auto' : 'metadata';
    player.playsInline = true;
    player.addEventListener('timeupdate', () => {
      if (index !== this.activeBird || this.crossing || !Number.isFinite(player.duration)) return;
      if (player.duration - player.currentTime <= 1.8) this.crossfadeBirds();
    });
    player.addEventListener('ended', () => {
      if (index === this.activeBird && !this.crossing) this.crossfadeBirds(0.7);
    });
    return player;
  },

  baseVolume() {
    return this.voiceActive ? this.levels.ambienceUnderVoice : this.levels.ambience;
  },

  start() {
    if (!this.enabled || !this.interacted || document.hidden) return;
    const player = this.birds[this.activeBird];
    player.currentTime = Number.isFinite(player.duration) && player.currentTime >= player.duration ? 0 : player.currentTime;
    player.volume = 0;
    const promise = player.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    this.fade(player, 0, this.baseVolume(), 1.8);
    this.scheduleRooster();
    this.scheduleBells();
  },

  crossfadeBirds(duration = 1.7) {
    if (this.crossing || !this.enabled || document.hidden) return;
    this.crossing = true;
    const oldIndex = this.activeBird;
    const nextIndex = 1 - oldIndex;
    const oldPlayer = this.birds[oldIndex];
    const nextPlayer = this.birds[nextIndex];
    nextPlayer.currentTime = 0;
    nextPlayer.volume = 0;
    const promise = nextPlayer.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});

    const startedAt = performance.now();
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.fadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / (duration * 1000));
      const target = this.baseVolume();
      oldPlayer.volume = target * (1 - progress);
      nextPlayer.volume = target * progress;
      if (progress >= 1) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        oldPlayer.pause();
        oldPlayer.currentTime = 0;
        this.activeBird = nextIndex;
        this.crossing = false;
      }
    }, 40);
  },

  fade(player, from, to, duration) {
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / (duration * 1000));
      player.volume = from + (to - from) * progress;
      if (progress >= 1) clearInterval(timer);
    }, 40);
  },

  scheduleRooster(delay = 5 * 60) {
    if (this.roosterTimer) clearTimeout(this.roosterTimer);
    if (!this.enabled || !this.interacted || document.hidden) return;
    this.roosterTimer = window.setTimeout(() => {
      this.roosterTimer = null;
      if (this.currentEvent) this.scheduleRooster();
      else {
        this.playEvent('rooster');
        this.scheduleRooster();
      }
    }, delay * 1000);
  },

  scheduleBells(delay = 20 * 60) {
    if (this.bellsTimer) clearTimeout(this.bellsTimer);
    if (!this.enabled || !this.interacted || document.hidden) return;
    this.bellsTimer = window.setTimeout(() => {
      this.bellsTimer = null;
      // Church bells take priority over the rooster when their times coincide.
      if (!this.eventPlayer.paused) this.eventPlayer.pause();
      this.playEvent('bells');
      this.scheduleBells();
      this.scheduleRooster();
    }, delay * 1000);
  },

  playEvent(name) {
    if (!this.enabled || document.hidden) return;
    const selected = this.events[name];
    if (!selected) return;
    this.currentEvent = name;
    this.eventGain = selected.gain;
    this.eventPlayer.src = selected.src;
    this.eventPlayer.volume = this.baseVolume() * selected.gain;
    const promise = this.eventPlayer.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => { this.currentEvent = ''; });
    }
  },

  pause() {
    this.birds.forEach(player => player.pause());
    if (this.eventPlayer) {
      this.eventPlayer.pause();
      this.eventPlayer.currentTime = 0;
    }
    this.currentEvent = '';
    if (this.roosterTimer) clearTimeout(this.roosterTimer);
    if (this.bellsTimer) clearTimeout(this.bellsTimer);
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.roosterTimer = null;
    this.bellsTimer = null;
    this.fadeTimer = null;
    this.crossing = false;
  },

  toggle() {
    if (!this.interacted) {
      this.interacted = true;
      this.enabled = true;
      this.start();
      this.updateButton();
      return;
    }
    this.enabled = !this.enabled;
    try { localStorage.setItem('marmite-ambience-muted-v3', this.enabled ? '0' : '1'); } catch (e) { /* optional */ }
    if (this.enabled) this.start();
    else this.pause();
    this.updateButton();
  },

  duckForVoice(active) {
    this.voiceActive = Boolean(active);
    const target = this.baseVolume();
    this.birds.forEach((player, index) => {
      if (!player.paused) player.volume = index === this.activeBird ? target : player.volume;
    });
    if (this.eventPlayer && !this.eventPlayer.paused) {
      this.eventPlayer.volume = target * this.eventGain;
    }
  },

  setAmbienceVolume(value) {
    this.levels.ambience = Math.max(0, Math.min(1, Number(value) || 0));
    this.duckForVoice(this.voiceActive);
  },

  updateButton() {
    const button = document.getElementById('audio-toggle');
    if (!button) return;
    button.textContent = this.enabled ? '🔊' : '🔇';
    button.classList.toggle('muted', !this.enabled);
    button.title = this.enabled ? 'Couper l’ambiance' : 'Activer l’ambiance';
    button.setAttribute('aria-label', button.title);
  }
};

document.addEventListener('DOMContentLoaded', () => AudioSystem.setup());
