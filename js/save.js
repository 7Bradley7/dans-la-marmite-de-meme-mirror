/* =========================================================
   save.js — Progress saving
   ---------------------------------------------------------
   Uses localStorage (stays in the browser, ~5 MB, nothing is
   sent over the internet). If the browser blocks it (private
   browsing…), the game keeps running in memory only.
   Export / import as a .json file to switch devices.
   ========================================================= */

const Save = {
  data: null,
  memoryOnly: false,

  /* Content of a brand-new save */
  defaults() {
    return {
      version: 2,
      introSeen: false,
      phase: 1,          // 1 = the child learns, 2 = becoming grandma (development step 3)
      recipes: {},       // { 'rougail-saucisse': { gathered, gatherStars, completed, stars, bestScore } }
      transmissions: {}, // phase 2: { 'rougail-saucisse': { stars, bestScore, note, date } }
      createdAt: new Date().toISOString(),
      updatedAt: null
    };
  },

  load() {
    let raw = null;
    try {
      raw = localStorage.getItem(CONFIG.SAVE_KEY);
    } catch (e) {
      this.memoryOnly = true;
    }
    if (raw) {
      try {
        this.data = this.normalize(JSON.parse(raw));
        return;
      } catch (e) {
        console.warn('Unreadable save, starting fresh.', e);
      }
    }
    this.data = this.defaults();
  },

  /* Fills an old or partial save with default values */
  normalize(obj) {
    const base = this.defaults();
    if (!obj || typeof obj !== 'object') return base;
    const result = Object.assign(base, obj);
    result.recipes = Object.assign({}, obj.recipes || {});
    result.transmissions = Object.assign({}, obj.transmissions || {});
    return result;
  },

  persist() {
    this.data.updatedAt = new Date().toISOString();
    if (this.memoryOnly) return false;
    try {
      localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch (e) {
      this.memoryOnly = true;
      return false;
    }
  },

  /* Has a game already been started? */
  exists() {
    return !!(this.data && this.data.introSeen);
  },

  reset() {
    this.data = this.defaults();
    try { localStorage.removeItem(CONFIG.SAVE_KEY); } catch (e) { /* nothing to do */ }
  },

  /* State of a recipe (created if missing) */
  recipeState(id) {
    if (!this.data.recipes[id]) {
      this.data.recipes[id] = { gathered: false, gatherStars: 0, completed: false, stars: 0, bestScore: 0 };
    }
    return this.data.recipes[id];
  },

  /* Have all recipes of phase 1 been completed? */
  allRecipesCompleted() {
    return RECIPES.every(r => this.data.recipes[r.id] && this.data.recipes[r.id].completed);
  },

  /* A recipe is unlocked if it is the first one, or if the previous one is completed */
  isUnlocked(id) {
    const index = RECIPES.findIndex(r => r.id === id);
    if (index < 0) return false;
    if (index === 0) return true;
    const previous = this.data.recipes[RECIPES[index - 1].id];
    return !!(previous && previous.completed);
  },

  /* Downloads the save as a .json file */
  exportFile() {
    const json = JSON.stringify(this.data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'marmite-de-meme-save.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  /* Loads a save from a .json file picked by the player */
  importFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(reader.result);
          if (!obj || obj.version !== 2 || typeof obj.recipes !== 'object') {
            throw new Error('Ce fichier ne ressemble pas à une sauvegarde du jeu.');
          }
          this.data = this.normalize(obj);
          this.persist();
          resolve();
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }
};
