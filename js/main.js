/* =========================================================
   main.js — Game flow
   ---------------------------------------------------------
   Title → Intro → Recipe of the day → Gathering in the yard
   → Grandma checks the basket → Cooking (mini-games, kitchen.js)
   → Grandma tastes → Result and unlock
   Once every recipe is completed: "Years later…" → phase 2,
   the transmission workshop (workshop.js).
   ========================================================= */

const Game = {
  recipe: null,              // current recipe
  basket: [],                // ids of the gathered ingredients
  mistakes: 0,               // number of decoys brought to grandma
  countedDecoys: new Set(),
  gatherScore: 100,          // gathering score (0 to 100)
  introPlayed: {},           // plays each recipe intro only once per session
  bookBack: null,
  hintTimer: null,

  /* ---------- Startup ---------- */
  async start() {
    Save.load();
    UI.init();
    Dialogue.init();
    World.init();
    Kitchen.init();
    Workshop.init();
    this.bindButtons();

    UI.show('screen-loading');
    await Assets.load(p => UI.setProgress(p));
    Scenes.apply();
    this.showTitle();

    if (Save.memoryOnly) {
      UI.toast("Ce navigateur bloque la sauvegarde : la partie ne sera pas gardée.", 4500);
    }
  },

  bindButtons() {
    $('#btn-continue').addEventListener('click', () => this.continueGame());
    $('#btn-new-game').addEventListener('click', () => this.newGame());
    $('#btn-book').addEventListener('click', () => this.openBook(() => this.showTitle()));
    $('#btn-save').addEventListener('click', () => this.showSaveScreen());

    $('#recipe-back').addEventListener('click', () => this.showTitle());
    $('#book-back').addEventListener('click', () => (this.bookBack ? this.bookBack() : this.showTitle()));
    $('#save-back').addEventListener('click', () => this.showTitle());

    $('#hud-list').addEventListener('click', () => this.showList());
    $('#hud-pause').addEventListener('click', () => this.pause());
    $('#hud-action').addEventListener('click', () => World.interactWithNearby());

    $('#import-file').addEventListener('change', (e) => this.importSave(e));
  },

  /* ---------- Title screen ---------- */
  showTitle() {
    World.stop();
    Kitchen.stop();
    $('#btn-continue').classList.toggle('hidden', !Save.exists());
    UI.show('screen-title');
  },

  newGame() {
    const begin = () => {
      Save.reset();
      Save.persist();
      this.introPlayed = {};
      this.playIntro();
    };
    if (Save.exists()) {
      UI.confirm('Nouvelle partie', 'Ta progression actuelle sera effacée. Tu es sûr ?', 'Recommencer', begin);
    } else {
      begin();
    }
  },

  continueGame() {
    if (Save.data.phase === 2) Workshop.open();
    else this.showRecipe(this.nextRecipe().id);
  },

  /* ---------- Phase 2 transition: years later ---------- */
  playYearsLater() {
    UI.show('screen-years-later');
    setTimeout(() => {
      Dialogue.play(STORY.yearsLater, () => {
        Save.data.phase = 2;
        Save.persist();
        Workshop.open();
      });
    }, 400);
  },

  /* First unlocked recipe that is not completed yet */
  nextRecipe() {
    const r = RECIPES.find(rec => Save.isUnlocked(rec.id) && !(Save.data.recipes[rec.id] && Save.data.recipes[rec.id].completed));
    return r || RECIPES[0];
  },

  /* ---------- Intro ---------- */
  playIntro() {
    UI.show('screen-story');
    setTimeout(() => {
      Dialogue.play(STORY.intro, () => {
        Save.data.introSeen = true;
        Save.persist();
        this.showRecipe(RECIPES[0].id);
      });
    }, 400);
  },

  /* ---------- Level step 1: discover the recipe ---------- */
  showRecipe(id) {
    this.recipe = RECIPES.find(r => r.id === id) || RECIPES[0];
    const r = this.recipe;
    const content = $('#recipe-content');
    const state = Save.data.recipes[r.id];
    const alreadyGathered = !!(state && state.gathered);

    const ingredients = r.ingredients.map(i => `
      <li>${Assets.ingredientIcon(i.id)}
        <span><strong>${escapeHtml(i.name || INGREDIENTS[i.id].name)}</strong>
        <span class="qty">${escapeHtml(this.quantityText(i))}</span></span>
      </li>`).join('');

    content.innerHTML = `
      <div class="panel">
        <div class="recipe-head">
          ${Assets.dishVisual(r)}
          <div>
            <h3>${escapeHtml(r.name)}</h3>
            <p class="recipe-info">${r.servings} personnes · ${escapeHtml(r.duration)}</p>
            <p>${escapeHtml(r.summary)}</p>
          </div>
        </div>
      </div>
      <div class="panel">
        <h4>Ce qu'il faut</h4>
        <ul class="ingredient-list">${ingredients}</ul>
        <div class="recipe-actions">
          <button class="btn" id="recipe-listen">Écouter mémé</button>
          ${alreadyGathered ? '<button class="btn btn-secondary" id="recipe-to-pot">Aller directement à la marmite</button>' : ''}
          <button class="btn btn-primary" id="recipe-go">Chercher les ingrédients</button>
        </div>
      </div>`;

    $('#recipe-listen').addEventListener('click', () => Dialogue.play(r.intro));
    $('#recipe-go').addEventListener('click', () => this.startGathering());
    if (alreadyGathered) {
      $('#recipe-to-pot').addEventListener('click', () => {
        this.mistakes = 0;
        this.gatherScore = Math.round((state.gatherStars || 3) / 3 * 100);
        this.startCooking();
      });
    }

    UI.show('screen-recipe');
    if (!this.introPlayed[r.id]) {
      this.introPlayed[r.id] = true;
      setTimeout(() => Dialogue.play(r.intro), 350);
    }
  },

  quantityText(ing) {
    let t = `${ing.quantity}${ing.unit ? ' ' + ing.unit : ''}`;
    if (ing.note) t += ` (${ing.note})`;
    return t;
  },

  ingredientIds(ing) {
    return [ing.id, ...(ing.alternatives || [])];
  },

  ingredientInBasket(ing) {
    return this.ingredientIds(ing).some(id => this.basket.includes(id));
  },

  /* ---------- Level step 2: gather the ingredients ---------- */
  startGathering() {
    this.basket = [];
    this.mistakes = 0;
    this.countedDecoys = new Set();
    $('#hud-recipe').textContent = this.recipe.name;
    this.renderBasket();
    this.updateActionButton(null);
    UI.show('screen-world');

    World.start(MAP, {
      onInteract: (target) => this.onInteract(target),
      onNearbyChange: (target) => this.updateActionButton(target),
      onPause: () => this.pause()
    });

    // Short help at the beginning
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const hint = $('#hud-hint');
    hint.textContent = touch
      ? 'Touche le sol pour marcher. Touche un meuble pour le fouiller.'
      : 'Flèches ou ZQSD pour marcher, E ou Espace pour fouiller. Tu peux aussi cliquer.';
    hint.classList.remove('faded');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => hint.classList.add('faded'), 6000);
  },

  updateActionButton(target) {
    const btn = $('#hud-action');
    if (!target) {
      btn.classList.add('hidden');
      return;
    }
    btn.textContent = target.action || 'Regarder';
    btn.classList.remove('hidden');
  },

  onInteract(target) {
    if (target.type === 'grandma') {
      this.talkToGrandma();
      return;
    }
    const o = target.object;
    if (o.type === 'station') this.openStation(o);
    else if (o.type === 'pot') this.checkBasket();
    else if (o.type === 'radio') RadioSystem.open();
    else if (o.message) UI.toast(o.message, 3200);
  },

  /* Furniture modal: pick ingredients */
  openStation(object) {
    const ids = this.recipe.locations[object.id] || [];
    const body = document.createElement('div');

    if (!ids.length) {
      body.innerHTML = `<p>Il n'y a rien d'utile ici pour cette recette.</p>`;
    } else {
      body.innerHTML = `<p class="modal-help">Touche un ingrédient pour le mettre dans ton panier (ou pour le reposer).</p>`;
      const grid = document.createElement('div');
      grid.className = 'ingredient-grid';
      body.appendChild(grid);

      const render = () => {
        grid.innerHTML = '';
        ids.forEach(id => {
          const inBasket = this.basket.includes(id);
          const card = document.createElement('button');
          card.className = 'ing-card' + (inBasket ? ' in-basket' : '');
          card.innerHTML = `${Assets.ingredientIcon(id)}
            <span>${escapeHtml(INGREDIENTS[id].name)}</span>
            <span class="state">${inBasket ? '✓ Dans le panier' : 'Prendre'}</span>`;
          card.addEventListener('click', () => {
            this.toggleIngredient(id);
            render();
          });
          grid.appendChild(card);
        });
      };
      render();
    }

    UI.openModal({
      title: object.name,
      content: body,
      buttons: [{ label: 'Fermer', style: 'primary' }]
    });
  },

  toggleIngredient(id) {
    const i = this.basket.indexOf(id);
    if (i >= 0) this.basket.splice(i, 1);
    else {
      const ingredient = this.recipe.ingredients.find(item => this.ingredientIds(item).includes(id));
      if (ingredient) {
        const equivalents = this.ingredientIds(ingredient);
        this.basket = this.basket.filter(item => !equivalents.includes(item));
      }
      this.basket.push(id);
    }
    this.renderBasket();
  },

  renderBasket() {
    const zone = $('#basket-items');
    zone.innerHTML = '';
    if (!this.basket.length) {
      zone.innerHTML = '<span class="basket-empty">Ton panier est vide</span>';
      return;
    }
    this.basket.forEach(id => {
      const b = document.createElement('button');
      b.className = 'basket-item';
      b.title = 'Reposer : ' + INGREDIENTS[id].name;
      b.innerHTML = Assets.ingredientIcon(id);
      b.addEventListener('click', () => {
        this.toggleIngredient(id);
        UI.toast(`${INGREDIENTS[id].name} : reposé`);
      });
      zone.appendChild(b);
    });
    zone.scrollLeft = zone.scrollWidth;
  },

  /* Grandma's list (with check marks) */
  showList() {
    const r = this.recipe;
    const rows = r.ingredients.map(i => {
      const chosenId = this.ingredientIds(i).find(id => this.basket.includes(id)) || i.id;
      const ok = this.ingredientInBasket(i);
      return `<li class="${ok ? 'checked' : ''}">${Assets.ingredientIcon(chosenId)}
        <span><strong>${escapeHtml(i.name || INGREDIENTS[i.id].name)}</strong>
        <span class="qty">${escapeHtml(this.quantityText(i))}</span></span>
        ${ok ? '<span class="check-mark">✓</span>' : ''}</li>`;
    }).join('');
    const count = r.ingredients.filter(i => this.ingredientInBasket(i)).length;
    UI.openModal({
      title: `La liste de mémé (${count}/${r.ingredients.length})`,
      content: `<ul class="ingredient-list">${rows}</ul>
        <p class="modal-help">Attention : dans la cuisine et la cour, il y a aussi des choses qui ne vont pas dans ce plat ! Quand tu as tout, va à la marmite.</p>`,
      buttons: [{ label: "C'est noté !", style: 'primary' }]
    });
  },

  /* Where an ingredient can be found (furniture name) */
  locationOf(id) {
    for (const [place, ids] of Object.entries(this.recipe.locations)) {
      if (ids.includes(id)) {
        const o = MAP.objects.find(ob => ob.id === place);
        return o ? o.name.toLowerCase() : null;
      }
    }
    return null;
  },

  missingIngredients() {
    return this.recipe.ingredients.filter(i => !this.ingredientInBasket(i)).map(i => i.id);
  },

  talkToGrandma() {
    const missing = this.missingIngredients();
    let lines;
    if (!this.basket.length) {
      const tip = this.recipe.tips[Math.floor(Math.random() * this.recipe.tips.length)];
      lines = [
        { who: 'grandma', mood: 'happy', text: "Alors, mon zanfan ? Ta liste est en haut à gauche." },
        { who: 'grandma', mood: 'thinking', text: tip }
      ];
    } else if (missing.length) {
      const place = this.locationOf(missing[0]);
      lines = [
        { who: 'grandma', mood: 'happy', text: `Tu as déjà ${this.basket.length} chose${this.basket.length > 1 ? 's' : ''} dans ton panier. C'est bien !` },
        { who: 'grandma', mood: 'thinking', text: place ? `Il te manque encore quelque chose… Va voir du côté de ${place}.` : 'Il te manque encore quelque chose… Regarde bien ta liste.' }
      ];
    } else {
      lines = [{ who: 'grandma', mood: 'proud', text: "On dirait que tu as tout ! Apporte ton panier à la marmite." }];
    }
    Dialogue.play(lines);
  },

  /* At the pot: grandma checks the basket */
  checkBasket() {
    const r = this.recipe;
    if (!this.basket.length) {
      Dialogue.play(STORY.emptyBasket);
      return;
    }

    const required = r.ingredients.flatMap(i => this.ingredientIds(i));
    const decoys = this.basket.filter(id => !required.includes(id));
    const missing = this.missingIngredients();

    if (decoys.length) {
      decoys.forEach(id => {
        if (!this.countedDecoys.has(id)) {
          this.countedDecoys.add(id);
          this.mistakes++;
        }
      });
      const lines = [{ who: 'grandma', mood: 'surprised', text: "Attends voir… Fais-moi voir ce panier." }];
      decoys.forEach(id => {
        lines.push({ who: 'grandma', mood: 'angry', text: r.decoys[id] || `${INGREDIENTS[id].name} ? Ça ne va pas dans ce plat !` });
      });
      lines.push({ who: 'grandma', mood: 'happy', text: decoys.length > 1 ? "Je les remets à leur place. Ce n'est pas grave, on apprend !" : "Je le remets à sa place. Ce n'est pas grave, on apprend !" });
      if (missing.length) {
        lines.push({ who: 'grandma', mood: 'thinking', text: `Et il te manque encore ${missing.length} ingrédient${missing.length > 1 ? 's' : ''}. Regarde ta liste !` });
      }
      this.basket = this.basket.filter(id => required.includes(id));
      this.renderBasket();
      const basketEl = $('#hud-basket');
      basketEl.classList.remove('shake');
      void basketEl.offsetWidth;
      basketEl.classList.add('shake');
      Dialogue.play(lines, () => {
        if (!missing.length) this.checkBasket();
      });
      return;
    }

    if (missing.length) {
      const place = this.locationOf(missing[0]);
      Dialogue.play([
        { who: 'grandma', mood: 'thinking', text: `Hmm… il te manque encore ${missing.length} ingrédient${missing.length > 1 ? 's' : ''}.` },
        { who: 'grandma', mood: 'happy', text: place ? `Regarde du côté de ${place}.` : 'Regarde bien ta liste.' }
      ]);
      return;
    }

    Dialogue.play(STORY.basketComplete, () => this.finishGathering());
  },

  gatherStars() {
    if (this.mistakes === 0) return 3;
    if (this.mistakes <= 2) return 2;
    return 1;
  },

  /* ---------- End of gathering → cooking ---------- */
  finishGathering() {
    World.stop();
    const r = this.recipe;
    const stars = this.gatherStars();
    const state = Save.recipeState(r.id);
    state.gathered = true;
    state.gatherStars = Math.max(state.gatherStars || 0, stars);
    Save.persist();
    this.gatherScore = Math.max(0, 100 - this.mistakes * 20);
    this.startCooking();
  },

  /* ---------- Level step 3: cook the recipe ---------- */
  startCooking() {
    World.stop();
    Kitchen.start(this.recipe, (result) => this.finishRecipe(result));
    Kitchen.hideCard();
    Dialogue.play(STORY.beforeCooking, () => Kitchen.showStepCard());
  },

  /* ---------- Level step 4: grandma tastes, grade and unlock ---------- */
  finishRecipe({ average, scores }) {
    const r = this.recipe;
    // Final grade: 80 % cooking, 20 % gathering
    const total = Math.round(average * 0.8 + this.gatherScore * 0.2);
    const stars = total >= 85 ? 3 : total >= 60 ? 2 : 1;

    const state = Save.recipeState(r.id);
    const firstTime = !state.completed;
    state.gathered = true;
    state.completed = true;
    state.stars = Math.max(state.stars || 0, stars);
    state.bestScore = Math.max(state.bestScore || 0, total);
    Save.persist();

    const index = RECIPES.indexOf(r);
    const next = RECIPES[index + 1] || null;
    const allLearned = RECIPES.every(rec => Save.data.recipes[rec.id] && Save.data.recipes[rec.id].completed);

    const lines = STORY.tasting.slice();
    const moods = { 3: 'proud', 2: 'happy', 1: 'thinking' };
    lines.push({ who: 'grandma', mood: moods[stars], text: (r.verdicts && r.verdicts[stars]) || 'Merci de cuisiner avec moi !' });
    lines.push({ who: 'child', mood: stars === 3 ? 'proud' : 'happy', text: stars === 3 ? "C'est vrai ? Merci mémé !" : "La prochaine fois, je ferai encore mieux !" });
    if (firstTime && next) {
      lines.push({ who: 'grandma', mood: 'happy', text: `La prochaine fois, je t'apprendrai : ${next.name}.` });
    }
    if (firstTime && allLearned) lines.push(...STORY.allLearned);

    UI.show('screen-result');
    this.renderResult({ total, stars, scores, next, allLearned });
    Dialogue.play(lines);
  },

  renderResult({ total, stars, scores, next, allLearned }) {
    const r = this.recipe;
    $('#result-title').textContent = 'Le plat est prêt !';
    const details = r.steps.map((s, i) => `<li><span>${escapeHtml(s.title)}</span><span>${scores[i] ?? 0} %</span></li>`).join('');
    let unlockText = '';
    if (next) unlockText = `<p><strong>Nouvelle recette débloquée :</strong> ${escapeHtml(next.name)} !</p>`;
    else if (allLearned) unlockText = `<p><strong>Tu as appris toutes les recettes de mémé.</strong> Il est temps, un jour, de les transmettre à ton tour…</p>`;

    const content = $('#result-content');
    content.innerHTML = `
      <div class="panel">
        <div class="final-dish">${Assets.dishVisual(r)}</div>
        <h3 style="text-align:center">${escapeHtml(r.name)}</h3>
        <div class="stars" aria-label="${stars} étoiles sur 3">
          ${'★'.repeat(stars)}<span class="empty">${'★'.repeat(3 - stars)}</span>
        </div>
        <p style="text-align:center"><strong>Note de mémé : ${total} / 100</strong></p>
        ${unlockText}
      </div>
      <div class="panel">
        <h4>Détail de la préparation</h4>
        <ul class="step-details">
          <li><span>Cueillette des ingrédients</span><span>${this.gatherScore} %</span></li>
          ${details}
        </ul>
      </div>
      <div class="button-column">
        ${next ? '<button class="btn btn-primary" id="result-next">Recette suivante</button>' : ''}
        ${!next && allLearned ? `<button class="btn btn-primary" id="result-phase2">${Save.data.phase === 2 ? "Aller à l'atelier de transmission" : 'Des années plus tard…'}</button>` : ''}
        <button class="btn" id="result-replay">Refaire cette recette</button>
        <button class="btn btn-secondary" id="result-book">Voir la recette dans le livre</button>
        <button class="btn" id="result-menu">Menu principal</button>
      </div>`;
    if (next) $('#result-next').addEventListener('click', () => this.showRecipe(next.id));
    if (!next && allLearned) {
      $('#result-phase2').addEventListener('click', () => (Save.data.phase === 2 ? Workshop.open() : this.playYearsLater()));
    }
    $('#result-replay').addEventListener('click', () => this.showRecipe(r.id));
    $('#result-book').addEventListener('click', () => this.openBook(() => UI.show('screen-result'), r.id));
    $('#result-menu').addEventListener('click', () => this.showTitle());
  },

  /* ---------- Pause (gathering) ---------- */
  pause() {
    if (UI.isBlocked()) return;
    UI.openModal({
      title: 'Pause',
      content: '<p>Prends ton temps, mémé t\'attend.</p>',
      column: true,
      buttons: [
        { label: 'Reprendre', style: 'primary' },
        { label: 'Recommencer la cueillette', action: () => this.startGathering() },
        { label: 'Choisir une autre recette', action: () => {
          World.stop();
          this.openBook(() => this.showTitle());
        } },
        { label: 'Menu principal', action: () => this.showTitle() }
      ]
    });
  },

  /* ---------- Recipe book ---------- */
  openBook(back, detailId) {
    this.bookBack = back || (() => this.showTitle());
    if (detailId) this.showBookRecipe(detailId);
    else this.showBookList();
    UI.show('screen-book');
  },

  showBookList() {
    const content = $('#book-content');
    const cards = RECIPES.map(r => {
      const unlocked = Save.isUnlocked(r.id);
      const state = Save.data.recipes[r.id];
      const sent = Save.data.transmissions[r.id];
      const status = !unlocked ? 'À débloquer'
        : sent ? `Transmise ${'★'.repeat(sent.stars || 1)}`
        : state && state.completed ? `Réussie ${'★'.repeat(state.stars || 1)}`
        : state && state.gathered ? 'Ingrédients trouvés'
        : 'À apprendre';
      if (!unlocked) {
        return `<div class="book-recipe locked"><div class="dish-visual">🔒</div>
          <div><strong>${escapeHtml(r.name)}</strong><small>${status}</small></div></div>`;
      }
      return `<button class="book-recipe" data-id="${r.id}">${Assets.dishVisual(r)}
        <div><strong>${escapeHtml(r.name)}</strong><small>${status}</small></div></button>`;
    }).join('');

    content.innerHTML = `
      <div class="panel">
        <p>Le vieux cahier de mémé, aux pages tachées de sauce. Chaque recette apprise s'y ajoute.</p>
        <div class="book-list">${cards}</div>
        <p class="note">D'autres recettes viendront s'ajouter au cahier.</p>
      </div>`;
    content.querySelectorAll('button.book-recipe').forEach(b => {
      b.addEventListener('click', () => this.showBookRecipe(b.dataset.id));
    });
  },

  showBookRecipe(id) {
    const r = RECIPES.find(rec => rec.id === id);
    const content = $('#book-content');
    const ingredients = r.ingredients.map(i => `
      <li>${Assets.ingredientIcon(i.id)}<span><strong>${escapeHtml(i.name || INGREDIENTS[i.id].name)}</strong>
      <span class="qty">${escapeHtml(this.quantityText(i))}</span></span></li>`).join('');
    const steps = r.steps.map(s => `<li><strong>${escapeHtml(s.title)}.</strong> ${escapeHtml(s.text)}</li>`).join('');
    const about = r.about.map(p => `<p>${escapeHtml(p)}</p>`).join('');
    const family = r.familyStory ? `<h4>Le souvenir de mémé</h4><p>${escapeHtml(r.familyStory)}</p>` : '';
    const sent = Save.data.transmissions[r.id];
    const myNote = sent && sent.note ? `<h4>Ton mot, ajouté au cahier</h4><p class="note-quote">« ${escapeHtml(sent.note)} »</p>` : '';

    content.innerHTML = `
      <div><button class="btn btn-back" id="book-all">← Toutes les recettes</button></div>
      <div class="panel">
        <div class="recipe-head">
          ${Assets.dishVisual(r)}
          <div>
            <h3>${escapeHtml(r.name)}</h3>
            <p class="recipe-info">${r.servings} personnes · ${escapeHtml(r.duration)}</p>
            <p>${escapeHtml(r.summary)}</p>
          </div>
        </div>
      </div>
      <div class="panel"><h4>Ingrédients</h4><ul class="ingredient-list">${ingredients}</ul></div>
      <div class="panel"><h4>Préparation</h4><ol class="recipe-steps">${steps}</ol>
        <p><strong>Pour servir :</strong> ${escapeHtml(r.serving)}</p></div>
      <div class="panel"><h4>Le mot de mémé</h4>${about}${family}${myNote}
        <p class="note">Il existe beaucoup de variantes : chaque famille a sa façon de faire.</p></div>
      <div class="panel button-column">
        <button class="btn btn-primary" id="book-replay">Recommencer cette recette</button>
      </div>`;
    $('#book-all').addEventListener('click', () => this.showBookList());
    $('#book-replay').addEventListener('click', () => this.showRecipe(r.id));
    $('#screen-book').scrollTop = 0;
  },

  /* ---------- Save screen ---------- */
  showSaveScreen() {
    const content = $('#save-content');
    const rows = RECIPES.map(r => {
      const s = Save.data.recipes[r.id];
      let status = Save.isUnlocked(r.id) ? 'Pas encore commencée' : 'Verrouillée';
      if (s && s.gathered) status = `Ingrédients trouvés (${'★'.repeat(s.gatherStars || 0)})`;
      if (s && s.completed) status = `Réussie ${'★'.repeat(s.stars || 1)} (${s.bestScore || 0}/100)`;
      return `<div class="status-row"><strong>${escapeHtml(r.name)}</strong><span>${status}</span></div>`;
    }).join('');
    const storageText = Save.memoryOnly
      ? "Ce navigateur bloque l'enregistrement : la partie ne sera pas gardée après fermeture. Utilise « Exporter » pour la garder."
      : "La partie est enregistrée automatiquement dans ce navigateur.";

    content.innerHTML = `
      <div class="panel">
        <h4>Ta progression</h4>
        <div class="status-row"><strong>Introduction</strong><span>${Save.data.introSeen ? 'Vue' : 'Pas encore vue'}</span></div>
        ${rows}
        <div class="status-row"><strong>Devenir papi</strong><span>${Save.data.phase === 2 ? `Débloqué (${Object.keys(Save.data.transmissions).length} recette(s) transmise(s))` : 'Pas encore débloqué'}</span></div>
        <p class="note">${storageText}</p>
      </div>
      <div class="panel">
        <h4>Changer d'appareil</h4>
        <p>Exporte ta partie dans un fichier, puis importe-le sur un autre ordinateur ou téléphone.</p>
        <div class="button-column">
          <button class="btn btn-secondary" id="save-export">Exporter ma partie</button>
          <button class="btn" id="save-import">Importer une partie</button>
          <button class="btn btn-danger" id="save-erase">Effacer ma progression</button>
        </div>
      </div>`;

    $('#save-export').addEventListener('click', () => {
      try {
        Save.exportFile();
        UI.toast('Fichier de sauvegarde téléchargé.');
      } catch (e) {
        UI.toast("Le téléchargement n'a pas marché sur ce navigateur.");
      }
    });
    $('#save-import').addEventListener('click', () => $('#import-file').click());
    $('#save-erase').addEventListener('click', () => {
      UI.confirm('Effacer la progression', 'Toute ta progression sera perdue. Tu es sûr ?', 'Effacer', () => {
        Save.reset();
        Save.persist();
        this.introPlayed = {};
        UI.toast('Progression effacée.');
        this.showSaveScreen();
      });
    });
    UI.show('screen-save');
  },

  async importSave(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      await Save.importFile(file);
      UI.toast('Partie importée !');
      this.showSaveScreen();
    } catch (err) {
      UI.toast(err && err.message ? err.message : "Impossible de lire ce fichier.", 3500);
    }
  }
};

/* Start once the page is ready */
window.addEventListener('DOMContentLoaded', () => Game.start());
