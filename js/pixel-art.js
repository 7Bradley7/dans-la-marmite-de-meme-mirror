/* =========================================================
   pixel-art.js — Active fallback pixel art
   ---------------------------------------------------------
   Contains only the fallbacks still used by the current game:
   terrain, natural overlays and characters.
   Coordinates are in "art pixels": one tile = 16 x 16.
   p = size of one art pixel on screen.
   ========================================================= */

const PixelArt = (() => {

  /* Stable pseudo-random number (always the same for a given tile) */
  function hash(a, b, c = 0) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /* Rectangle in art pixels */
  function px(ctx, p, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * p, y * p, w * p, h * p);
  }

  /* ====================== GROUND ====================== */

  function grass(ctx, p, tx, ty) {
    px(ctx, p, 0, 0, 16, 16, '#74b85a');
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(hash(tx, ty, i) * 15);
      const y = Math.floor(hash(tx, ty, i + 20) * 14);
      px(ctx, p, x, y, 1, 2, '#5c9a45');
    }
    if (hash(tx, ty, 99) < 0.14) {
      const x = 2 + Math.floor(hash(tx, ty, 97) * 11);
      const y = 2 + Math.floor(hash(tx, ty, 96) * 11);
      px(ctx, p, x, y, 2, 2, hash(tx, ty, 98) < 0.5 ? '#fff6c2' : '#ffd23f');
    }
  }

  function path(ctx, p, tx, ty) {
    px(ctx, p, 0, 0, 16, 16, '#d9b47c');
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(hash(tx, ty, i + 40) * 14);
      const y = Math.floor(hash(tx, ty, i + 60) * 15);
      px(ctx, p, x, y, 2, 1, i % 2 ? '#c29a63' : '#ead09a');
    }
  }

  function floor(ctx, p, tx, ty) {
    px(ctx, p, 0, 0, 16, 16, '#c98f5a');
    for (let r = 0; r < 4; r++) {
      px(ctx, p, 0, r * 4 + 3, 16, 1, '#a9713f');
      const joint = Math.floor(hash(tx, ty, r) * 14) + 1;
      px(ctx, p, joint, r * 4, 1, 3, '#a9713f');
    }
    if (hash(tx, ty, 7) < 0.2) px(ctx, p, 5 + Math.floor(hash(tx, ty, 8) * 6), 5, 2, 1, '#9a6334');
  }

  function veranda(ctx, p) {
    px(ctx, p, 0, 0, 16, 16, '#b57b48');
    for (let x = 3; x < 16; x += 4) px(ctx, p, x, 0, 1, 16, '#8c5a31');
    px(ctx, p, 0, 0, 16, 1, '#c99360');
  }

  function door(ctx, p, tx, ty, read) {
    floor(ctx, p, tx, ty);
    px(ctx, p, 0, 0, 16, 2, '#7a4a26');
    if (read(tx - 1, ty) === '#') px(ctx, p, 0, 0, 2, 16, '#8b5a2b');
    if (read(tx + 1, ty) === '#') px(ctx, p, 14, 0, 2, 16, '#8b5a2b');
  }

  function wall(ctx, p, tx, ty, read) {
    const below = read(tx, ty + 1);
    if (below === '#') {
      // Top of the wall, seen from above
      px(ctx, p, 0, 0, 16, 16, '#d9b45c');
      px(ctx, p, 1, 1, 14, 14, '#e7c56c');
      return;
    }
    if (below === '~') {
      // Front facade with lambrequins (lace trim) and shuttered windows
      px(ctx, p, 0, 0, 16, 16, '#f3cf78');
      px(ctx, p, 0, 0, 16, 3, '#ffffff');
      for (let i = 0; i < 4; i++) {
        px(ctx, p, i * 4, 3, 4, 1, '#ffffff');
        px(ctx, p, i * 4 + 1, 4, 2, 1, '#ffffff');
      }
      if (tx % 3 === 0) {
        px(ctx, p, 5, 7, 6, 6, '#2b4b5a');
        px(ctx, p, 7, 7, 2, 6, '#4b7486');
        px(ctx, p, 3, 7, 2, 6, '#1fa39a');
        px(ctx, p, 11, 7, 2, 6, '#1fa39a');
      }
      px(ctx, p, 0, 14, 16, 2, '#8b5a2b');
      return;
    }
    // Back wall, seen from inside
    px(ctx, p, 0, 0, 16, 16, '#f6dc93');
    px(ctx, p, 0, 0, 16, 2, '#e0b65c');
    px(ctx, p, 0, 12, 16, 1, '#8b5a2b');
    px(ctx, p, 0, 13, 16, 3, '#a8703f');
    if (tx % 5 === 3) {
      px(ctx, p, 4, 3, 8, 7, '#8fd3e8');
      px(ctx, p, 4, 3, 8, 1, '#ffffff');
      px(ctx, p, 7, 3, 2, 7, '#ffffff');
      px(ctx, p, 3, 10, 10, 1, '#ffffff');
    }
  }

  function flowerBed(ctx, p, tx, ty) {
    grass(ctx, p, tx, ty);
    px(ctx, p, 1, 4, 14, 11, '#3f8f3f');
    px(ctx, p, 2, 3, 12, 1, '#3f8f3f');
    px(ctx, p, 1, 13, 14, 2, '#2f6f2f');
    const colors = ['#e63946', '#e05daf', '#f4d35e', '#ff8c42'];
    for (let i = 0; i < 5; i++) {
      const x = 2 + Math.floor(hash(tx, ty, i + 70) * 11);
      const y = 4 + Math.floor(hash(tx, ty, i + 80) * 8);
      px(ctx, p, x, y, 2, 2, colors[Math.floor(hash(tx, ty, i + 90) * colors.length)]);
    }
  }

  function fence(ctx, p, tx, ty) {
    grass(ctx, p, tx, ty);
    px(ctx, p, 0, 6, 16, 2, '#f4efe6');
    px(ctx, p, 0, 11, 16, 2, '#f4efe6');
    for (let x = 1; x < 16; x += 4) {
      px(ctx, p, x, 3, 2, 12, '#ffffff');
      px(ctx, p, x + 1, 4, 1, 11, '#d8d0c2');
    }
  }

  function gate(ctx, p, tx, ty) {
    grass(ctx, p, tx, ty);
    px(ctx, p, 0, 3, 16, 12, '#9c6b3c');
    for (let x = 3; x < 16; x += 4) px(ctx, p, x, 3, 1, 12, '#7a4f28');
    px(ctx, p, 0, 8, 16, 2, '#7a4f28');
  }

  const TILE_DRAWERS = {
    ',': grass, ':': path, '.': floor, '~': veranda, 'D': door,
    '#': wall, 'f': flowerBed, 'T': fence, 'G': gate
  };

  /* Draws tile (tx, ty). read(x, y) returns the character of a neighbouring tile. */
  function tile(ctx, p, ch, tx, ty, read) {
    const f = TILE_DRAWERS[ch] || grass;
    ctx.save();
    ctx.translate(tx * 16 * p, ty * 16 * p);
    f(ctx, p, tx, ty, read);
    ctx.restore();
  }

  /* ====================== CHARACTERS ======================
     Text templates: each letter = a palette color,
     '.' = transparent. Body + 2 leg variants (walking). */

  const SPRITES = {
    child: {
      palette: { H: '#2b1d14', S: '#b97a50', E: '#1a1a1a', M: '#7a2e22', Y: '#f2b134', B: '#2f6db5', K: '#d64933' },
      views: {
        down: {
          body: [
            '....HHHH....',
            '..HHHHHHHH..',
            '.HHHHHHHHHH.',
            '.HHSSSSSSHH.',
            '.HSSESSESSH.',
            '.SSSSSSSSSS.',
            '..SSSMMSSS..',
            '...SSSSSS...',
            '..YYYYYYYY..',
            '.SYYYYYYYYS.',
            '.SYYYYYYYYS.',
            '..YYYYYYYY..',
            '..BBBBBBBB..'
          ],
          legs: [
            ['..BBB..BBB..', '..SS....SS..', '..KK....KK..'],
            ['..BBB..BBB..', '...SS..SS...', '...KK..KK...']
          ]
        },
        up: {
          body: [
            '....HHHH....',
            '..HHHHHHHH..',
            '.HHHHHHHHHH.',
            '.HHHHHHHHHH.',
            '.HHHHHHHHHH.',
            '.SHHHHHHHHS.',
            '..SHHHHHHS..',
            '...SSSSSS...',
            '..YYYYYYYY..',
            '.SYYYYYYYYS.',
            '.SYYYYYYYYS.',
            '..YYYYYYYY..',
            '..BBBBBBBB..'
          ],
          legs: [
            ['..BBB..BBB..', '..SS....SS..', '..KK....KK..'],
            ['..BBB..BBB..', '...SS..SS...', '...KK..KK...']
          ]
        },
        side: {
          body: [
            '...HHHHH....',
            '..HHHHHHHH..',
            '.HHHHHHHHHH.',
            '.HHHHSSSSS..',
            '.HHHSSSSES..',
            '.HHSSSSSSSS.',
            '..HSSSSSMS..',
            '...SSSSSS...',
            '...YYYYYY...',
            '...YYYYYY...',
            '...YYSSYY...',
            '...YYYYYY...',
            '...BBBBBB...'
          ],
          legs: [
            ['...BB..BB...', '..SS....SS..', '..KK....KK..'],
            ['...BBBBBB...', '....SSSS....', '....KKKK....']
          ]
        }
      }
    },

    grandma: {
      palette: { W: '#eeeae2', S: '#9a6240', G: '#3b2516', M: '#7a2e22', D: '#d9418f', F: '#fff3b0', K: '#5a3a1e' },
      views: {
        down: {
          body: [
            '.....WW.....',
            '....WWWW....',
            '...WWWWWW...',
            '..WWWWWWWW..',
            '..WSSSSSSW..',
            '..SGGSSGGS..',
            '..SSSSSSSS..',
            '...SSMMSS...',
            '..DDDDDDDD..',
            '.SDDFDDDFDS.',
            '.SDDDDFDDDS.',
            '..DFDDDDDD..',
            '..DDDDFDDD..'
          ],
          legs: [
            ['..DDDDDDDD..', '...SS..SS...', '...KK..KK...'],
            ['..DDDDDDDD..', '...SS..SS...', '..KK....KK..']
          ]
        }
      }
    },

    hen: {
      palette: { W: '#fbf7ef', R: '#e63946', E: '#1a1a1a', O: '#f4a259', Y: '#f2b134', B: '#d9c3a0' },
      views: {
        side: {
          body: [
            '....RR....',
            '...RWWW...',
            '...WWEWO..',
            '..WWWWWW..',
            'WWWWWWWWW.',
            '.WWBBBWWW.',
            '..WWWWWW..',
            '...WWWW...'
          ],
          legs: [
            ['...Y..Y...'],
            ['....YY....']
          ]
        }
      }
    }
  };

  /* Draws a text template at (ox, oy), in art pixels */
  function drawTemplate(ctx, p, rows, palette, ox = 0, oy = 0) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const c = palette[row[x]];
        if (c) px(ctx, p, ox + x, oy + y, 1, 1, c);
      }
    }
  }

  /* Small cached character images */
  const cache = new Map();

  function sprite(name, view, frame, p, dpr) {
    const key = `${name}|${view}|${frame}|${p}|${dpr}`;
    if (cache.has(key)) return cache.get(key);
    const def = SPRITES[name].views[view];
    const rows = def.body.concat(def.legs[frame] || def.legs[0] || []);
    const width = rows.reduce((m, l) => Math.max(m, l.length), 0);
    const c = document.createElement('canvas');
    c.width = Math.ceil(width * p * dpr);
    c.height = Math.ceil(rows.length * p * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    drawTemplate(ctx, p, rows, SPRITES[name].palette);
    cache.set(key, c);
    return c;
  }

  function clearCache() {
    cache.clear();
  }

  return { hash, px, tile, sprite, clearCache, SPRITES };
})();
