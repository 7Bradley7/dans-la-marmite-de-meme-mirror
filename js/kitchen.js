/* =========================================================
   kitchen.js — Cooking screen (chains the mini-games)
   ---------------------------------------------------------
   For every recipe step:
     1. "Step X" card (what we do + how to play)
     2. the mini-game
     3. "result" card with grandma's reaction
   At the end, onDone({ average, scores }) is called.
   ========================================================= */

const Kitchen = {
  running: false,
  recipe: null,
  index: 0,
  scores: [],
  game: null,
  state: 'card',       // 'card' (a card is shown), 'play' or 'result'
  onDone: null,
  view: { x: 0, y: 0, w: 400, h: 400 },

  /* Screen space reserved at the top (title) and bottom (hint), in CSS px */
  TOP_MARGIN: 76,
  BOTTOM_MARGIN: 70,

  init() {
    this.canvas = $('#kitchen-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.card = $('#kitchen-card');

    window.addEventListener('resize', () => { if (this.running) this.resize(); });
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { if (this.running) this.resize(); }).observe(this.canvas);
    }

    // Mouse and touch
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.isPlaying()) return;
      e.preventDefault();
      try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const p = this.toVirtual(e);
      this.game.down(p.x, p.y);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPlaying()) return;
      const p = this.toVirtual(e);
      this.game.move(p.x, p.y);
    });
    const release = (e) => {
      if (!this.isPlaying()) return;
      const p = this.toVirtual(e);
      this.game.up(p.x, p.y);
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);

    // Keyboard: Space
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      if (e.code === 'Escape' && !e.defaultPrevented && this.state === 'play' && !UI.isBlocked()) { this.pause(); return; }
      if (e.code !== 'Space' || !this.isPlaying()) return;
      e.preventDefault();
      if (e.repeat) return;
      if (this.game.space) this.game.space(true);
      else this.game.down(200, 200);
    });
    window.addEventListener('keyup', (e) => {
      if (!this.running || e.code !== 'Space' || !this.isPlaying()) return;
      if (this.game.space) this.game.space(false);
      else this.game.up(200, 200);
    });

    $('#kitchen-pause').addEventListener('click', () => this.pause());
  },

  isPlaying() {
    return this.running && this.state === 'play' && this.game && !this.game.done && !UI.isBlocked();
  },

  /* ---------- Start cooking a recipe ---------- */
  start(recipe, onDone, ingredientChoices = {}) {
    this.recipe = recipe;
    this.onDone = onDone;
    this.ingredientChoices = ingredientChoices;
    this.index = 0;
    this.scores = [];
    this.game = null;
    this.running = true;
    UI.show('screen-kitchen');
    this.resize();
    this.lastTime = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.loop(t));
    this.showStepCard();
  },

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.hideCard();
  },

  currentStep() {
    return this.recipe.steps[this.index];
  },

  definition(step) {
    return MINIGAMES[step.minigame] || MINIGAMES.stir;
  },

  updateHeader() {
    const step = this.currentStep();
    $('#kitchen-step-num').textContent = `Étape ${this.index + 1}/${this.recipe.steps.length}`;
    $('#kitchen-step-title').textContent = step.title;
    const def = this.definition(step);
    $('#kitchen-hint').textContent = this.instructionsFor(step);
  },

  /* Player instructions: step override, oven variant, or the mini-game default */
  instructionsFor(step) {
    const def = this.definition(step);
    if (step.instructions) return step.instructions;
    if (step.params && step.params.oven && def.ovenInstructions) return def.ovenInstructions;
    return def.instructions;
  },

  /* ---------- Step intro card ---------- */
  showStepCard() {
    const step = this.currentStep();
    const def = this.definition(step);
    this.state = 'card';
    this.updateHeader();
    // Create the mini-game now so it is visible behind the card
    const params = Object.assign({}, def.defaults, step.params || {});
    if (params.food && this.ingredientChoices[params.food]) params.food = this.ingredientChoices[params.food];
    this.game = def.create(params);
    this.updateTimer();

    const touch = window.matchMedia('(pointer: coarse)').matches;
    const keyboard = !touch && def.keyboard ? `<p class="note">Au clavier : ${escapeHtml(def.keyboard)}</p>` : '';
    this.showCard(`
      <div class="step-card-num">Étape ${this.index + 1} sur ${this.recipe.steps.length}</div>
      <h3>${escapeHtml(step.title)}</h3>
      <p>${escapeHtml(step.text)}</p>
      <div class="step-card-how">
        <strong>Comment faire :</strong> ${escapeHtml(this.instructionsFor(step))}
      </div>
      ${keyboard}
      <button class="btn btn-primary" id="card-go">C'est parti !</button>`,
      'grandma', 'happy');
    $('#card-go').addEventListener('click', () => this.play());
  },

  play() {
    this.hideCard();
    this.state = 'play';
  },

  /* ---------- Step result card ---------- */
  showResultCard(score) {
    this.state = 'card';
    const reaction = this.reaction(score);
    const isLast = this.index >= this.recipe.steps.length - 1;
    this.showCard(`
      <div class="step-card-num">${escapeHtml(this.currentStep().title)}</div>
      <h3 class="grade-${reaction.grade}">${reaction.title}</h3>
      <div class="score-bar"><div style="width:${score}%"></div></div>
      <p>${escapeHtml(reaction.line)}</p>
      <button class="btn btn-primary" id="card-next">${isLast ? 'Goûter le plat !' : 'Étape suivante'}</button>`,
      'grandma', reaction.mood);
    $('#card-next').addEventListener('click', () => {
      if (isLast) this.complete();
      else {
        this.index++;
        this.showStepCard();
      }
    });
  },

  /* Grandma's reaction (player-facing text in French) */
  reaction(score) {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    if (score >= 90) return { title: 'Parfait !', grade: 'perfect', mood: 'proud', line: pick(["Ça, c'est du travail bien fait !", 'Mémé est fière de toi !', 'On dirait que tu as fait ça toute ta vie !']) };
    if (score >= 70) return { title: 'Très bien !', grade: 'good', mood: 'happy', line: pick(["C'est bien, mon zanfan !", 'Bravo, continue comme ça !']) };
    if (score >= 45) return { title: 'Pas mal !', grade: 'ok', mood: 'thinking', line: pick(["Avec un peu d'entraînement, ce sera parfait.", "C'est pas mal, mais tu peux faire mieux !"]) };
    return { title: 'Oups…', grade: 'miss', mood: 'surprised', line: pick(["Ce n'est pas grave, on rattrape ça !", 'Allez, on ne se décourage pas !']) };
  },

  showCard(html, who, mood) {
    this.card.innerHTML = `<div class="step-card-portrait"></div><div class="step-card-body">${html}</div>`;
    this.card.querySelector('.step-card-portrait').appendChild(Portraits.create(who, mood));
    this.card.classList.remove('hidden');
    const button = this.card.querySelector('button');
    if (button && !window.matchMedia('(pointer: coarse)').matches) button.focus({ preventScroll: true });
  },

  hideCard() {
    this.card.classList.add('hidden');
    this.card.innerHTML = '';
  },

  complete() {
    this.stop();
    const average = Math.round(this.scores.reduce((s, v) => s + v, 0) / this.scores.length);
    if (this.onDone) this.onDone({ average, scores: this.scores.slice() });
  },

  /* ---------- Pause ---------- */
  pause() {
    if (UI.isBlocked() || !this.running) return;
    UI.openModal({
      title: 'Pause',
      content: "<p>La marmite attend. Prends ton temps !</p>",
      column: true,
      buttons: [
        { label: 'Reprendre', style: 'primary' },
        { label: "Recommencer l'étape", action: () => this.showStepCard() },
        { label: 'Choisir une autre recette', action: () => {
          this.stop();
          Game.openBook(() => Game.showTitle());
        } },
        { label: 'Menu principal', action: () => { this.stop(); Game.showTitle(); } }
      ]
    });
  },

  /* ---------- Size and coordinates ---------- */
  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.cssW = r.width;
    this.cssH = r.height;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    const availableH = Math.max(200, r.height - this.TOP_MARGIN - this.BOTTOM_MARGIN);
    this.scale = Math.min(r.width / MG.W, availableH / MG.H);
    this.ox = (r.width - MG.W * this.scale) / 2;
    this.oy = this.TOP_MARGIN + (availableH - MG.H * this.scale) / 2;
    // Visible area in virtual coordinates (so backgrounds fill the whole screen)
    this.view = {
      x: -this.ox / this.scale,
      y: -this.oy / this.scale,
      w: r.width / this.scale,
      h: r.height / this.scale
    };
  },

  toVirtual(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left - this.ox) / this.scale,
      y: (e.clientY - r.top - this.oy) / this.scale
    };
  },

  updateTimer() {
    const bar = $('#kitchen-timer-bar');
    const timer = $('#kitchen-timer');
    if (!this.game || !this.game.timeLimit) {
      timer.classList.add('faded');
      return;
    }
    timer.classList.remove('faded');
    const left = Math.max(0, 1 - this.game.time / this.game.timeLimit);
    bar.style.width = (left * 100) + '%';
    bar.classList.toggle('hurry', left < 0.25);
  },

  /* ---------- Loop ---------- */
  loop(t) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - this.lastTime) / 1000);
    this.lastTime = t;

    if (this.game && this.state === 'play' && !UI.isBlocked()) {
      this.game.update(dt);
      this.ageFloaters(dt);
      this.updateTimer();
      if (this.game.done) {
        this.state = 'result';
        this.scores[this.index] = this.game.score;
        setTimeout(() => { if (this.running) this.showResultCard(this.game.score); }, 700);
      }
    } else if (this.game && this.state === 'result') {
      this.ageFloaters(dt);
    }
    this.draw();
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  },

  ageFloaters(dt) {
    for (const f of this.game.floaters) f.t += dt;
    this.game.floaters = this.game.floaters.filter(f => f.t < 1.1);
  },

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2d2a27';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.game) return;
    const k = this.scale * this.dpr;
    ctx.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr);
    ctx.imageSmoothingEnabled = true;
    this.game.draw(ctx, this.view);
    for (const f of this.game.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
      Brush.outlinedText(ctx, f.text, f.x, f.y - f.t * 40, 22, f.color, '#3b2516');
      ctx.globalAlpha = 1;
    }
  }
};
