/* =========================================================
   assets.js — Image loading
   ---------------------------------------------------------
   Loads the configured images. Missing optional character and
   portrait files fall back to the built-in pixel-art characters.
   ========================================================= */

const Assets = {
  images: {}, // key -> loaded image

  /* Every file to try */
  listFiles() {
    const list = [];
    if (ASSETS.map) list.push({ key: 'map', src: ASSETS.map });
    for (const [name, src] of Object.entries(ASSETS.objects || {})) {
      list.push({ key: 'object:' + name, src });
    }
    const minigameSprites = {
      knife: 'outils/knife.png', spoon: 'outils/spoon.png',
      potRim: 'outils/pot-rim.png', bowl: 'outils/bowl.png',
      bowlRim: 'outils/bowl-rim.png', cuttingBoard: 'outils/cutting-board.png',
      mortar: 'outils/mortar.png', pestle: 'outils/pestle.png',
      oilBottle: 'outils/oil-bottle.png', cakeMold: 'outils/cake-mold.png', oven: 'outils/oven.png',
      burner: 'outils/burner.png',
      sausagesRaw: 'aliments/saucisses_crues.png',
      sausageSliceRaw: 'aliments/sausage-raw.png',
      sausageSliceGolden: 'aliments/sausage-golden.png',
      sausageSliceBurned: 'aliments/sausage-burned.png',
      chickenPieceRaw: 'aliments/chicken-raw.png',
      chickenPieceGolden: 'aliments/chicken-golden.png',
      chickenPieceBurned: 'aliments/chicken-burned.png',
      sweetPotatoCakeBatter: 'aliments/gateau-patate-pate.png',
      sweetPotatoCakeBaked: 'aliments/gateau-patate-cuit.png',
      sweetPotatoCut: '../../ingredients/states/decoupe/sweetPotato.png'
    };
    for (let i = 0; i < 4; i++) {
      minigameSprites['water' + i] = `eau_et_bulles/eau_0${i}.png`;
      minigameSprites['bubbles' + i] = `eau_et_bulles/bulles_0${i}.png`;
      minigameSprites['flame' + i] = `feu/flame-${i}.png`;
    }
    for (const [name, src] of Object.entries(minigameSprites)) {
      list.push({ key: 'minigame:' + name, src: ASSETS.minigameSpritesDir + src });
    }

    for (const [name, conf] of Object.entries(ASSETS.characters)) {
      list.push({ key: 'char:' + name, src: conf.src });
    }
    for (const id of Object.keys(INGREDIENTS)) {
      list.push({ key: 'ing:' + id, src: ASSETS.ingredientsDir + id + '.png' });
    }
    for (const recipe of RECIPES) {
      list.push({ key: 'dish:' + recipe.id, src: ASSETS.dishesDir + recipe.id + '.png' });
    }
    for (const who of PORTRAIT_CHARACTERS) {
      for (const mood of MOODS) {
        list.push({ key: `portrait:${who}-${mood}`, src: `${ASSETS.portraitsDir}${who}-${mood}.png` });
      }
    }
    for (const [name, src] of Object.entries(ASSETS.scenes)) {
      list.push({ key: 'scene:' + name, src });
    }
    return list;
  },

  /* Loads everything in parallel. onProgress(0..1) is called for each file. */
  load(onProgress) {
    const list = this.listFiles();
    return new Promise(resolve => {
      if (!list.length) { resolve(); return; }
      let done = 0;
      const oneDone = () => {
        done++;
        if (onProgress) onProgress(done / list.length);
        if (done === list.length) resolve();
      };
      list.forEach(({ key, src }) => {
        const img = new Image();
        let finished = false;
        const finish = (ok) => {
          if (finished) return;
          finished = true;
          if (ok) this.images[key] = img;
          oneDone();
        };
        img.onload = () => finish(img.naturalWidth > 0);
        img.onerror = () => finish(false);
        img.src = src;
      });
    });
  },

  get(key) {
    return this.images[key] || null;
  },

  /* HTML for an ingredient icon: image if available, explicit fallback otherwise */
  ingredientIcon(id) {
    const img = this.get('ing:' + id);
    const ing = INGREDIENTS[id];
    if (img) return `<span class="ing-icon"><img src="${img.src}" alt=""></span>`;
    return `<span class="ing-icon" aria-hidden="true">${ing && ing.fallback ? ing.fallback : '❓'}</span>`;
  },

  /* HTML for a dish visual */
  dishVisual(recipe) {
    const img = this.get('dish:' + recipe.id);
    if (img) return `<div class="dish-visual with-image"><img src="${img.src}" alt=""></div>`;
    return '<div class="dish-visual" aria-hidden="true">🍲</div>';
  }
};
