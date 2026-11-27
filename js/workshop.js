/* =========================================================
   workshop.js — Phase 2: the transmission workshop
   ---------------------------------------------------------
   The player has grown up and is now a grandpa ("papi"). He builds
   the recipe he wants to pass on to his granddaughter:

     1. recipe       pick a recipe from the book
     2. ingredients  pick ingredients and set quantities
     3. steps        put the steps in the right order
     4. gestures     explain each gesture (one right answer out of 3)
     5. transmit     add a personal note, then the grandchild cooks
                     following YOUR instructions and reacts

   The grandchild asks questions (dialogue with choices) and reacts
   live in the speech bubble. Everything is scored at the end.
   Player-facing text is in French.
   ========================================================= */

const Workshop = {
  STAGES: [
    { id: 'recipe', label: 'Recette' },
    { id: 'ingredients', label: 'Ingrédients' },
    { id: 'steps', label: 'Étapes' },
    { id: 'gestures', label: 'Gestes' },
    { id: 'transmit', label: 'Transmettre' }
  ],

  stage: 'recipe',
  recipe: null,
  selected: {},     // ingredient id -> quantity
  order: [],        // step ids in the player's order
  gestures: {},     // step id -> index of the chosen explanation
  options: {},      // step id -> shuffled explanations [{ text, correct }]
  answers: {},      // question stage -> true / false
  asked: {},        // question stage -> already asked
  note: '',
  playing: false,   // true while the grandchild is cooking

  init() {
    this.main = $('#workshop-main');
    $('#workshop-back').addEventListener('click', () => Game.showTitle());
    $('#workshop-stepper').addEventListener('click', (e) => {
      const li = e.target.closest('[data-stage]');
      if (li && li.classList.contains('reachable') && !this.playing) this.goTo(li.dataset.stage);
    });
  },

  /* ---------- Opening ---------- */
  open() {
    this.reset();
    UI.show('screen-workshop');
    this.say("Papi, qu'est-ce qu'on cuisine aujourd'hui ?", 'happy');
    this.goTo('recipe');
  },

  reset() {
    this.recipe = null;
    this.selected = {};
    this.order = [];
    this.gestures = {};
    this.options = {};
    this.answers = {};
    this.asked = {};
    this.note = '';
    this.playing = false;
  },

  /* Recipes the player can pass on: the ones completed in phase 1 */
  availableRecipes() {
    return RECIPES.filter(r => Save.data.recipes[r.id] && Save.data.recipes[r.id].completed);
  },

  /* ---------- Grandchild speech bubble (non-blocking) ---------- */
  say(text, mood = 'happy') {
    const portrait = $('#grandchild-portrait');
    portrait.innerHTML = '';
    portrait.appendChild(Portraits.create('grandchild', mood));
    const bubble = $('#grandchild-speech');
    bubble.textContent = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
  },

  pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  },

  /* ---------- Navigation between stages ---------- */
  stageIndex(id) {
    return this.STAGES.findIndex(s => s.id === id);
  },

  /* How far the player can go: a stage is reachable once the recipe is chosen */
  maxReachable() {
    return this.recipe ? this.STAGES.length - 1 : 0;
  },

  goTo(stage) {
    this.stage = stage;
    this.renderStepper();
    const render = {
      recipe: () => this.renderRecipe(),
      ingredients: () => this.renderIngredients(),
      steps: () => this.renderSteps(),
      gestures: () => this.renderGestures(),
      transmit: () => this.renderTransmit()
    }[stage];
    render();
    $('#screen-workshop').scrollTop = 0;
    if (stage !== 'transmit') this.askQuestion(stage); // the 'transmit' question comes while cooking
  },

  renderStepper() {
    const current = this.stageIndex(this.stage);
    const max = this.maxReachable();
    $('#workshop-stepper').innerHTML = this.STAGES.map((s, i) => {
      const classes = [i === current ? 'current' : '', i < current ? 'done' : '', i <= max ? 'reachable' : ''].join(' ');
      return `<li class="${classes}" data-stage="${s.id}"><span>${i + 1}</span>${s.label}</li>`;
    }).join('');
  },

  nextButton(label, onClick) {
    const b = document.createElement('button');
    b.className = 'btn btn-primary';
    b.textContent = label;
    b.addEventListener('click', onClick);
    const row = document.createElement('div');
    row.className = 'workshop-actions';
    row.appendChild(b);
    return row;
  },

  /* ---------- The grandchild's questions ---------- */
  askQuestion(stage) {
    if (!this.recipe || this.asked[stage]) return;
    const q = (this.recipe.questions || []).find(item => item.stage === stage);
    if (!q) return;
    this.asked[stage] = true;
    Dialogue.play([this.questionLine(q)]);
  },

  questionLine(q) {
    return {
      who: 'grandchild', mood: 'thinking', text: q.text,
      choices: q.choices.map(c => ({
        text: c.text,
        onPick: () => {
          this.answers[q.stage] = !!c.correct;
          this.say(c.reaction, c.correct ? 'happy' : 'surprised');
        },
        then: [{ who: 'grandchild', mood: c.correct ? 'happy' : 'surprised', text: c.reaction }]
      }))
    };
  },

  /* ---------- 1. Recipe ---------- */
  renderRecipe() {
    const recipes = this.availableRecipes();
    this.main.innerHTML = `
      <h3>Quelle recette veux-tu transmettre ?</h3>
      <p>Ouvre ton cahier : tu peux transmettre les recettes que tu as apprises avec ta mémé.</p>
      <div class="book-list" id="workshop-recipes"></div>`;
    const list = $('#workshop-recipes');
    recipes.forEach(r => {
      const done = Save.data.transmissions[r.id];
      const b = document.createElement('button');
      b.className = 'book-recipe' + (this.recipe === r ? ' selected' : '');
      b.innerHTML = `${Assets.dishVisual(r)}<div><strong>${escapeHtml(r.name)}</strong>
        <small>${done ? `Déjà transmise ${'★'.repeat(done.stars)}` : 'Pas encore transmise'}</small></div>`;
      b.addEventListener('click', () => this.chooseRecipe(r));
      list.appendChild(b);
    });
  },

  chooseRecipe(recipe) {
    if (this.recipe !== recipe) {
      this.reset();
      this.recipe = recipe;
      // Steps start shuffled (never already in the right order)
      const ids = recipe.steps.map(s => s.id);
      do { this.order = this.shuffle(ids.slice()); } while (ids.length > 1 && this.order.join() === ids.join());
      // Each step gets its explanations in a random order
      for (const s of recipe.steps) {
        this.options[s.id] = this.shuffle([{ text: s.gesture, correct: true }, ...(s.wrongGestures || []).map(t => ({ text: t, correct: false }))]);
      }
    }
    this.say(`${recipe.name} ? Miam ! Je veux apprendre !`, 'proud');
    this.goTo('ingredients');
  },

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  },

  /* ---------- 2. Ingredients and quantities ---------- */
  renderIngredients() {
    this.main.innerHTML = `
      <h3>Les ingrédients</h3>
      <p class="modal-help">Choisis ce qu'il faut dans le cahier, puis indique les quantités pour ${this.recipe.servings} personnes.</p>
      <div class="ingredient-grid" id="workshop-ingredients"></div>
      <h4>Ta liste</h4>
      <div id="workshop-quantities"></div>`;
    const grid = $('#workshop-ingredients');
    Object.keys(INGREDIENTS).forEach(id => {
      const card = document.createElement('button');
      card.className = 'ing-card' + (id in this.selected ? ' in-basket' : '');
      card.dataset.id = id;
      card.innerHTML = `${Assets.ingredientIcon(id)}<span>${escapeHtml(INGREDIENTS[id].name)}</span>
        <span class="state">${id in this.selected ? '✓ Dans la liste' : 'Ajouter'}</span>`;
      card.addEventListener('click', () => this.toggleIngredient(id));
      grid.appendChild(card);
    });
    this.renderQuantities();
    this.main.appendChild(this.nextButton('Suivant : les étapes', () => this.goTo('steps')));
  },

  required(id) {
    return this.recipe.ingredients.find(i => i.id === id || (i.alternatives || []).includes(id)) || null;
  },

  toggleIngredient(id) {
    if (id in this.selected) {
      delete this.selected[id];
    } else {
      const req = this.required(id);
      if (req) {
        [req.id, ...(req.alternatives || [])].forEach(equivalent => delete this.selected[equivalent]);
      }
      this.selected[id] = req && req.step ? req.step : 1;
      if (req) {
        this.say(this.pick(["Ah, ça je connais !", "D'accord, je le note.", "Ça sent bon déjà !"]), 'happy');
      } else {
        this.say(this.pick([`${INGREDIENTS[id].name} ? Dans un ${this.recipe.name.toLowerCase()} ?`, `Hein ? On met ça, nous ?`, `Tu es sûr, papi ?`]), 'surprised');
      }
    }
    const card = this.main.querySelector(`.ing-card[data-id="${id}"]`);
    card.classList.toggle('in-basket', id in this.selected);
    card.querySelector('.state').textContent = id in this.selected ? '✓ Dans la liste' : 'Ajouter';
    this.renderQuantities();
  },

  renderQuantities() {
    const zone = $('#workshop-quantities');
    const ids = Object.keys(this.selected);
    if (!ids.length) {
      zone.innerHTML = '<p class="note">Ta liste est vide pour l\'instant.</p>';
      return;
    }
    zone.innerHTML = '<ul class="quantity-list"></ul>';
    const ul = zone.querySelector('ul');
    ids.forEach(id => {
      const req = this.required(id);
      const unit = req && req.unit ? req.unit : '';
      const li = document.createElement('li');
      li.innerHTML = `${Assets.ingredientIcon(id)}<strong>${escapeHtml(INGREDIENTS[id].name)}</strong>
        <div class="stepper-qty">
          <button class="qty-btn" data-d="-1" aria-label="Moins">−</button>
          <span class="qty-value">${this.selected[id]}${unit ? ' ' + escapeHtml(unit) : ''}</span>
          <button class="qty-btn" data-d="1" aria-label="Plus">+</button>
        </div>`;
      const step = req && req.step ? req.step : 1;
      li.querySelectorAll('.qty-btn').forEach(b => b.addEventListener('click', () => {
        this.selected[id] = Math.max(step, Math.min(step * 30, this.selected[id] + Number(b.dataset.d) * step));
        li.querySelector('.qty-value').textContent = `${this.selected[id]}${unit ? ' ' + unit : ''}`;
      }));
      ul.appendChild(li);
    });
  },

  quantityOk(id) {
    const req = this.required(id);
    if (!req || !(id in this.selected)) return false;
    const tolerance = req.quantity < 1 ? 0.01 : Math.max(req.step || 1, req.quantity * 0.15);
    return Math.abs(this.selected[id] - req.quantity) <= tolerance;
  },

  /* ---------- 3. Step order ---------- */
  renderSteps() {
    this.main.innerHTML = `
      <h3>L'ordre des étapes</h3>
      <p class="modal-help">Les pages du cahier se sont mélangées ! Remets les étapes dans le bon ordre avec les flèches.</p>
      <ol class="order-list" id="workshop-order"></ol>`;
    this.renderOrder();
    this.main.appendChild(this.nextButton('Suivant : les gestes', () => this.goTo('gestures')));
  },

  stepById(id) {
    return this.recipe.steps.find(s => s.id === id);
  },

  renderOrder() {
    const ol = $('#workshop-order');
    ol.innerHTML = '';
    this.order.forEach((id, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="order-num">${i + 1}</span>
        <span class="order-title">${escapeHtml(this.stepById(id).title)}</span>
        <button class="qty-btn" data-move="-1" aria-label="Monter" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button class="qty-btn" data-move="1" aria-label="Descendre" ${i === this.order.length - 1 ? 'disabled' : ''}>▼</button>`;
      li.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => this.moveStep(i, Number(b.dataset.move))));
      ol.appendChild(li);
    });
  },

  moveStep(i, delta) {
    const j = i + delta;
    if (j < 0 || j >= this.order.length) return;
    [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    this.renderOrder();
    const moved = this.main.querySelectorAll('.order-list li')[j];
    if (moved) moved.classList.add('moved');
  },

  /* Longest run of steps already in the right relative order (0 to 1) */
  orderScore() {
    const correct = this.recipe.steps.map(s => s.id);
    const positions = this.order.map(id => correct.indexOf(id));
    const best = [];
    for (let i = 0; i < positions.length; i++) {
      best[i] = 1;
      for (let j = 0; j < i; j++) if (positions[j] < positions[i]) best[i] = Math.max(best[i], best[j] + 1);
    }
    return Math.max(...best) / correct.length;
  },

  /* ---------- 4. Gestures ---------- */
  renderGestures() {
    this.main.innerHTML = `
      <h3>Expliquer les gestes</h3>
      <p class="modal-help">Pour chaque étape, choisis comment tu l'expliques à ${escapeHtml(SPEAKER_NAMES.grandchild.toLowerCase())}.</p>
      <div id="workshop-gestures"></div>`;
    const zone = $('#workshop-gestures');
    this.order.forEach((id, i) => {
      const step = this.stepById(id);
      const block = document.createElement('div');
      block.className = 'gesture-block';
      block.innerHTML = `<h4>${i + 1}. ${escapeHtml(step.title)}</h4>`;
      this.options[id].forEach((opt, k) => {
        const b = document.createElement('button');
        b.className = 'gesture-option' + (this.gestures[id] === k ? ' chosen' : '');
        b.textContent = `« ${opt.text} »`;
        b.addEventListener('click', () => {
          this.gestures[id] = k;
          block.querySelectorAll('.gesture-option').forEach((el, n) => el.classList.toggle('chosen', n === k));
          this.say(this.pick(["D'accord, j'ai compris !", 'Comme ça ?', 'Je retiens !']), 'happy');
        });
        block.appendChild(b);
      });
      zone.appendChild(block);
    });
    this.main.appendChild(this.nextButton('Suivant : transmettre', () => {
      const missing = this.order.filter(id => this.gestures[id] === undefined).length;
      if (missing) {
        UI.toast(`Il reste ${missing} geste${missing > 1 ? 's' : ''} à expliquer.`);
        return;
      }
      this.goTo('transmit');
    }));
  },

  gestureCorrect(id) {
    const k = this.gestures[id];
    return k !== undefined && this.options[id][k].correct;
  },

  /* ---------- 5. Transmit ---------- */
  renderTransmit() {
    const ingredients = Object.keys(this.selected).map(id => {
      const req = this.required(id);
      const unit = req && req.unit ? ' ' + req.unit : '';
      return `<li>${Assets.ingredientIcon(id)}<span><strong>${escapeHtml(INGREDIENTS[id].name)}</strong>
        <span class="qty">${this.selected[id]}${escapeHtml(unit)}</span></span></li>`;
    }).join('') || '<li>Aucun ingrédient</li>';
    const steps = this.order.map(id => {
      const k = this.gestures[id];
      const explanation = k === undefined ? '(pas encore expliqué)' : `« ${this.options[id][k].text} »`;
      return `<li data-step="${id}"><strong>${escapeHtml(this.stepById(id).title)}.</strong> ${escapeHtml(explanation)}<span class="step-mark"></span></li>`;
    }).join('');

    this.main.innerHTML = `
      <h3>Ta recette : ${escapeHtml(this.recipe.name)}</h3>
      <h4>Ingrédients</h4>
      <ul class="ingredient-list">${ingredients}</ul>
      <h4>Étapes</h4>
      <ol class="recipe-steps" id="transmit-steps">${steps}</ol>
      <h4>Ton mot pour le cahier <small>(facultatif)</small></h4>
      <textarea id="workshop-note" maxlength="240" rows="3" placeholder="Une astuce, un souvenir… ce que tu veux qu'on retienne de toi."></textarea>
      <div class="workshop-actions" id="transmit-actions">
        <button class="btn" id="transmit-edit">Modifier ma recette</button>
        <button class="btn btn-primary" id="transmit-go">Transmettre à ${escapeHtml(SPEAKER_NAMES.grandchild.toLowerCase())}</button>
      </div>`;
    const noteField = $('#workshop-note');
    noteField.value = this.note;
    noteField.addEventListener('input', () => { this.note = noteField.value; });
    $('#transmit-edit').addEventListener('click', () => this.goTo('ingredients'));
    $('#transmit-go').addEventListener('click', () => this.transmit());
  },

  /* The grandchild cooks following the player's instructions */
  transmit() {
    if (!Object.keys(this.selected).length) {
      UI.toast("Ta liste d'ingrédients est vide !");
      return;
    }
    this.playing = true;
    this.note = $('#workshop-note').value.trim();
    $('#transmit-actions').classList.add('hidden');
    $('#workshop-note').disabled = true;

    const lines = STORY.transmitStart.slice();
    lines.push(...this.ingredientRemarks());

    const correct = this.recipe.steps.map(s => s.id);
    this.order.forEach((id, i) => {
      const step = this.stepById(id);
      const shouldBeBefore = correct.slice(0, correct.indexOf(id)).find(prev => this.order.indexOf(prev) > i);
      const gestureOk = this.gestureCorrect(id);
      const ok = gestureOk && !shouldBeBefore;
      lines.push({
        who: 'narrator',
        text: `${SPEAKER_NAMES.grandchild} s'occupe de l'étape ${i + 1} : ${step.title.toLowerCase()}.`,
        onShow: () => this.markStep(id, ok)
      });
      if (shouldBeBefore) {
        lines.push({ who: 'grandchild', mood: 'thinking', text: `Attends… on n'aurait pas dû faire « ${this.stepById(shouldBeBefore).title.toLowerCase()} » avant ?` });
      }
      if (!gestureOk) {
        const said = this.options[id][this.gestures[id]].text;
        lines.push({ who: 'grandchild', mood: 'surprised', text: `Tu m'as dit : « ${said} » Euh… t'es sûr, papi ? Ça ne marche pas trop…` });
      }
      if (ok) {
        lines.push({ who: 'grandchild', mood: 'happy', text: this.pick(['Comme ça ? Ça marche !', 'Facile, quand on m\'explique bien !', 'Hmm, ça sent déjà bon !', "J'y arrive !"]) });
      }
    });

    const finalQuestion = (this.recipe.questions || []).find(q => q.stage === 'transmit');
    if (finalQuestion && !this.asked.transmit) {
      this.asked.transmit = true;
      lines.push(this.questionLine(finalQuestion));
    }

    Dialogue.play(lines, () => this.showResult());
  },

  ingredientRemarks() {
    const lines = [];
    const required = this.recipe.ingredients;
    const allowed = required.flatMap(i => [i.id, ...(i.alternatives || [])]);
    const extra = Object.keys(this.selected).filter(id => !allowed.includes(id));
    const missing = required.filter(i => ![i.id, ...(i.alternatives || [])].some(id => id in this.selected));
    const name = (id) => INGREDIENTS[id].name.toLowerCase();
    if (extra.length) {
      lines.push({ who: 'grandchild', mood: 'surprised', text: `Papi… tu es sûr pour : ${extra.map(name).join(', ')} ? Ça va vraiment là-dedans ?` });
    }
    if (missing.length) {
      lines.push({ who: 'grandchild', mood: 'thinking', text: `On n'a pas pris : ${missing.map(i => (i.name || INGREDIENTS[i.id].name).toLowerCase()).join(', ')}. C'est normal ?` });
    }
    const wrongQty = allowed.find(id => id in this.selected && !this.quantityOk(id));
    if (wrongQty) {
      const req = this.required(wrongQty);
      const tooMany = this.selected[wrongQty] > req.quantity;
      lines.push({
        who: 'grandchild', mood: 'thinking',
        text: tooMany
          ? `${this.selected[wrongQty]} pour ${name(wrongQty)} ? Ça fait beaucoup pour ${this.recipe.servings} personnes, non ?`
          : `Seulement ${this.selected[wrongQty]} pour ${name(wrongQty)} ? Ça va suffire ?`
      });
    }
    if (!lines.length) lines.push({ who: 'grandchild', mood: 'proud', text: "J'ai tout ce qu'il faut, rien de trop !" });
    return lines;
  },

  markStep(id, ok) {
    const li = this.main.querySelector(`#transmit-steps li[data-step="${id}"]`);
    if (!li) return;
    li.classList.add(ok ? 'step-ok' : 'step-ko');
    li.querySelector('.step-mark').textContent = ok ? ' ✓' : ' ✗';
    li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },

  /* ---------- Scoring ---------- */
  computeScores() {
    const required = this.recipe.ingredients;
    const allowed = required.flatMap(i => [i.id, ...(i.alternatives || [])]);
    const chosen = Object.keys(this.selected);
    const good = required.filter(i => [i.id, ...(i.alternatives || [])].some(id => id in this.selected)).length;
    const bad = chosen.filter(id => !allowed.includes(id)).length;
    const ingredients = Math.max(0, (good - bad * 0.5) / required.length);
    const quantities = required.filter(i => [i.id, ...(i.alternatives || [])].some(id => this.quantityOk(id))).length / required.length;
    const order = this.orderScore();
    const gestures = this.order.filter(id => this.gestureCorrect(id)).length / this.order.length;
    const asked = Object.keys(this.answers);
    const questions = asked.length ? asked.filter(k => this.answers[k]).length / asked.length : 1;
    const total = Math.round(25 * ingredients + 15 * quantities + 25 * order + 25 * gestures + 10 * questions);
    return { ingredients, quantities, order, gestures, questions, total };
  },

  showResult() {
    const s = this.computeScores();
    const stars = s.total >= 85 ? 3 : s.total >= 60 ? 2 : 1;
    const previous = Save.data.transmissions[this.recipe.id];
    Save.data.transmissions[this.recipe.id] = {
      stars: Math.max(stars, previous ? previous.stars : 0),
      bestScore: Math.max(s.total, previous ? previous.bestScore : 0),
      note: this.note || (previous ? previous.note : ''),
      date: new Date().toISOString()
    };
    Save.persist();

    const pct = (v) => `${Math.round(v * 100)} %`;
    this.main.innerHTML = `
      <h3>${escapeHtml(this.recipe.name)} : transmise !</h3>
      <div class="stars" aria-label="${stars} étoiles sur 3">${'★'.repeat(stars)}<span class="empty">${'★'.repeat(3 - stars)}</span></div>
      <p style="text-align:center"><strong>Transmission : ${s.total} / 100</strong></p>
      <ul class="step-details">
        <li><span>Bons ingrédients</span><span>${pct(s.ingredients)}</span></li>
        <li><span>Bonnes quantités</span><span>${pct(s.quantities)}</span></li>
        <li><span>Ordre des étapes</span><span>${pct(s.order)}</span></li>
        <li><span>Gestes bien expliqués</span><span>${pct(s.gestures)}</span></li>
        <li><span>Réponses aux questions</span><span>${pct(s.questions)}</span></li>
      </ul>
      ${this.note ? `<p class="note-quote">« ${escapeHtml(this.note)} »<br><small>— ton mot, ajouté au cahier</small></p>` : ''}
      <div class="button-column">
        <button class="btn btn-primary" id="result-retry">Transmettre à nouveau</button>
        <button class="btn btn-secondary" id="result-book-2">Voir le cahier</button>
        <button class="btn" id="result-menu-2">Menu principal</button>
      </div>`;
    $('#result-retry').addEventListener('click', () => this.open());
    $('#result-book-2').addEventListener('click', () => Game.openBook(() => UI.show('screen-workshop'), this.recipe.id));
    $('#result-menu-2').addEventListener('click', () => Game.showTitle());
    this.playing = false;
    this.stage = 'transmit';
    this.renderStepper();
    this.say(STORY.transmitEnd[stars][0].text, STORY.transmitEnd[stars][0].mood);
    Dialogue.play(STORY.transmitEnd[stars]);
  }
};
