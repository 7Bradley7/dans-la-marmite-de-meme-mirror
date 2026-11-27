/* =========================================================
   radio.js — Interactive kitchen radio
   ---------------------------------------------------------
   Drop licensed audio files in assets/audio/radio/ using the
   filenames below. Missing tracks are skipped automatically.
   ========================================================= */

const RadioSystem = {
  tracks: [
    { title: 'Coq liberté', artist: 'Aima Nou', src: 'assets/audio/radio/01-coq-liberte.mp4' },
    { title: 'Salazie', artist: 'Jerrick Pause', src: 'assets/audio/radio/02-salazie.mp4' },
    { title: 'Ti case en paille', artist: 'Analyse', src: 'assets/audio/radio/03-ti-case-en-paille.mp4' },
    { title: 'Sega I Weh', artist: 'Bourgeon', src: 'assets/audio/radio/04-sega-i-weh.mp4', startAt: 15 },
    { title: '2 Innocentes', artist: 'Clif Azor', src: 'assets/audio/radio/05-deux-innocentes.mp4' }
  ],
  player: null,
  index: 0,
  playing: false,
  unavailable: new Set(),
  volume: 0.38,
  fadeTimer: null,

  setup() {
    if (this.player) return;
    this.player = new Audio();
    this.player.preload = 'metadata';
    this.player.volume = this.volume;
    this.player.addEventListener('ended', () => this.next(true));
    this.player.addEventListener('timeupdate', () => {
      if (!Number.isFinite(this.player.duration)) return;
      const remaining = this.player.duration - this.player.currentTime;
      if (remaining < 1.8) this.player.volume = this.volume * Math.max(0, remaining / 1.8);
    });
    this.player.addEventListener('error', () => {
      this.unavailable.add(this.index);
      if (this.playing && this.unavailable.size < this.tracks.length) this.next(true);
      else if (this.playing) {
        this.playing = false;
        if (typeof AudioSystem !== 'undefined') AudioSystem.duckForVoice(false);
        UI.toast('Les fichiers des chansons ne sont pas encore dans le jeu.', 4200);
      }
      this.refreshOpenPanel();
    });
  },

  open() {
    this.setup();
    const content = document.createElement('div');
    content.className = 'radio-panel';
    content.id = 'radio-panel';
    this.render(content);
    UI.openModal({ title: 'La radio de mémé', content, buttons: [{ label: 'Fermer', style: 'secondary' }] });
  },

  render(root) {
    const track = this.tracks[this.index];
    root.innerHTML = `
      <div class="radio-now">
        <img src="assets/images/objects/radio.png" alt="Radio rétro tropicale">
        <div><small class="radio-status">${this.playing ? 'Radio allumée' : 'Radio éteinte'}</small>
          <strong>${escapeHtml(track.title)}</strong><span>${escapeHtml(track.artist)}</span></div>
      </div>
      <div class="radio-controls">
        <button class="btn btn-secondary" data-radio="previous" aria-label="Piste précédente">⏮</button>
        <button class="btn btn-primary" data-radio="toggle">${this.playing ? 'Éteindre' : 'Allumer'}</button>
        <button class="btn btn-secondary" data-radio="next" aria-label="Piste suivante">⏭</button>
      </div>
      <ol class="radio-playlist">${this.tracks.map((item, i) => `
        <li class="${i === this.index ? 'current' : ''}"><span>${i + 1}.</span><span><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.artist)}</span></li>`).join('')}</ol>
      <p class="radio-missing">Extraits musicaux de la radio de mémé. « Sega I Weh » commence après son introduction.</p>`;
    root.querySelector('[data-radio="toggle"]').addEventListener('click', () => this.toggle());
    root.querySelector('[data-radio="previous"]').addEventListener('click', () => this.previous());
    root.querySelector('[data-radio="next"]').addEventListener('click', () => this.next());
  },

  toggle() {
    this.setup();
    if (this.playing) this.stop();
    else this.play();
  },

  play() {
    this.playing = true;
    const track = this.tracks[this.index];
    this.player.src = track.src;
    this.player.volume = 0;
    if (track.startAt) {
      this.player.addEventListener('loadedmetadata', () => {
        this.player.currentTime = Math.min(track.startAt, Math.max(0, this.player.duration - 2));
      }, { once: true });
    }
    const promise = this.player.play();
    if (promise) promise.catch(() => {
      this.playing = false;
      UI.toast('Ajoute les fichiers des chansons pour allumer la radio.', 4200);
      this.refreshOpenPanel();
    });
    this.fadeTo(this.volume, 1.2);
    if (typeof AudioSystem !== 'undefined') AudioSystem.duckForVoice(true);
    this.refreshOpenPanel();
  },

  stop() {
    this.playing = false;
    this.player.pause();
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    if (typeof AudioSystem !== 'undefined') AudioSystem.duckForVoice(false);
    this.refreshOpenPanel();
  },

  fadeTo(target, duration) {
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    const from = this.player.volume;
    const startedAt = performance.now();
    this.fadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / (duration * 1000));
      this.player.volume = from + (target - from) * progress;
      if (progress >= 1) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 40);
  },

  previous() { this.change(-1); },
  next(fromEnded = false) { this.change(1, fromEnded); },
  change(direction, automatic = false) {
    const wasPlaying = this.playing;
    this.player.pause();
    let attempts = 0;
    do {
      this.index = (this.index + direction + this.tracks.length) % this.tracks.length;
      attempts++;
    } while (automatic && this.unavailable.has(this.index) && attempts < this.tracks.length);
    if (wasPlaying) this.play();
    else this.refreshOpenPanel();
    if (!automatic) UI.toast(`${this.tracks[this.index].title} — ${this.tracks[this.index].artist}`);
  },

  refreshOpenPanel() {
    const root = document.getElementById('radio-panel');
    if (root) this.render(root);
  }
};

document.addEventListener('DOMContentLoaded', () => RadioSystem.setup());
