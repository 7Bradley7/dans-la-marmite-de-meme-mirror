/* =========================================================
   minigames.js — Cooking mini-games
   ---------------------------------------------------------
   Every mini-game is drawn in a 400 x 400 "virtual" square
   (scaled up or down to fit the screen).

   MINIGAMES.<type>.create(params) returns an object with:
     update(dt)          update (dt in seconds)
     draw(ctx, view)     drawing (view = visible area in virtual coordinates)
     down(x,y) / move(x,y) / up(x,y)   mouse or finger
     space(pressed)      Space key (optional)
     done, score (0 to 100), progress (0 to 1), timeLimit (optional)

   Difficulty: change "params" in recipes.js or the defaults below.
   Strings shown to the player are in French.
   ========================================================= */

const MG = { W: 400, H: 400 };

/* =========================================================
   Brush: shared drawing helpers
   ========================================================= */
const Brush = {
  sprite(ctx, name, x, y, w, h, angle = 0) {
    const img = Assets.get('minigame:' + name);
    if (!img) return false;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angle);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  },

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },

  circle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    ctx.fill();
  },

  ellipse(ctx, x, y, rx, ry, color, rotation = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rotation, 0, Math.PI * 2);
    ctx.fill();
  },

  text(ctx, t, x, y, size, color = '#3b2516', align = 'center') {
    ctx.font = `bold ${size}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y);
  },

  outlinedText(ctx, t, x, y, size, color = '#fff', outline = '#3b2516') {
    ctx.font = `bold ${size}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size / 5);
    ctx.strokeStyle = outline;
    ctx.strokeText(t, x, y);
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
  },

  /* Background: wooden table */
  wood(ctx, view) {
    const background = Assets.get('minigame:board');
    if (background) {
      const scale = Math.max(view.w / background.naturalWidth, view.h / background.naturalHeight);
      const w = background.naturalWidth * scale;
      const h = background.naturalHeight * scale;
      ctx.drawImage(background, view.x + (view.w - w) / 2, view.y + (view.h - h) / 2, w, h);
      return;
    }
    ctx.fillStyle = '#c98f5a';
    ctx.fillRect(view.x, view.y, view.w, view.h);
    ctx.strokeStyle = 'rgba(120, 70, 30, 0.22)';
    ctx.lineWidth = 2;
    const first = Math.floor(view.y / 28) * 28;
    for (let y = first; y < view.y + view.h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(view.x, y);
      for (let x = view.x; x <= view.x + view.w + 40; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 3);
      ctx.stroke();
    }
  },

  /* Cutting board */
  board(ctx) {
    if (this.sprite(ctx, 'cuttingBoard', 30, 100, 340, 220)) return;
    if (Assets.get('minigame:board')) return;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    this.roundRect(ctx, 30, 108, 340, 220, 26);
    ctx.fill();
    ctx.fillStyle = '#e6bd84';
    this.roundRect(ctx, 30, 100, 340, 220, 26);
    ctx.fill();
    ctx.strokeStyle = '#b98a4f';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160, 110, 50, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 130; y < 310; y += 24) {
      ctx.beginPath();
      ctx.moveTo(50, y);
      ctx.bezierCurveTo(150, y - 6, 250, y + 6, 330, y);
      ctx.stroke();
    }
    this.circle(ctx, 348, 210, 9, '#b98a4f');
  },

  /* Background: stove seen from above */
  stove(ctx, view, cx = 200, cy = 215) {
    ctx.fillStyle = '#33302d';
    ctx.fillRect(view.x, view.y, view.w, view.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 2;
    const step = 50;
    for (let x = Math.floor(view.x / step) * step; x < view.x + view.w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, view.y); ctx.lineTo(x, view.y + view.h); ctx.stroke();
    }
    if (this.sprite(ctx, 'burner', cx - 174, cy - 174, 348, 348)) return;
    this.circle(ctx, cx, cy, 168, '#403c38');
    this.circle(ctx, cx, cy, 156, '#2a2724');
  },

  /* Cast-iron pot seen from above */
  pot(ctx, cx, cy, r, contents, drawRim = true) {
    const rim = Assets.get('minigame:potRim');
    if (rim) {
      this.circle(ctx, cx, cy + 7, r * 0.92, 'rgba(0,0,0,0.28)');
      this.circle(ctx, cx, cy, r * 0.78, contents);
      if (drawRim) this.sprite(ctx, 'potRim', cx - r, cy - r, r * 2, r * 2);
      return;
    }
    ctx.fillStyle = '#151515';
    this.roundRect(ctx, cx - r - 24, cy - 12, 32, 24, 10); ctx.fill();
    this.roundRect(ctx, cx + r - 8, cy - 12, 32, 24, 10); ctx.fill();
    this.circle(ctx, cx, cy + 6, r, 'rgba(0,0,0,0.35)');
    this.circle(ctx, cx, cy, r, '#1d1d1d');
    ctx.strokeStyle = '#5c5c5c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
    this.circle(ctx, cx, cy, r - 12, contents);
    const g = ctx.createRadialGradient(cx, cy, (r - 12) * 0.45, cx, cy, r - 12);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
    ctx.fill();
  },

  potRim(ctx, cx, cy, r) {
    this.sprite(ctx, 'potRim', cx - r, cy - r, r * 2, r * 2);
  },

  /* Ceramic bowl seen from above (cold recipes) */
  bowl(ctx, cx, cy, r, contents) {
    const bowl = Assets.get('minigame:bowl');
    if (bowl) {
      this.sprite(ctx, 'bowl', cx - r, cy - r, r * 2, r * 2);
      this.circle(ctx, cx, cy, r * 0.7, contents);
      this.sprite(ctx, 'bowlRim', cx - r, cy - r, r * 2, r * 2);
      return;
    }
    this.circle(ctx, cx, cy + 8, r, 'rgba(0,0,0,0.25)');
    this.circle(ctx, cx, cy, r, '#f4efe6');
    ctx.strokeStyle = '#1fa39a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
    ctx.stroke();
    this.circle(ctx, cx, cy, r - 14, contents);
    const g = ctx.createRadialGradient(cx, cy, (r - 14) * 0.5, cx, cy, r - 14);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 14, 0, Math.PI * 2);
    ctx.fill();
  },

  /* Round cake mold seen from above */
  mold(ctx, cx, cy, r) {
    if (this.sprite(ctx, 'cakeMold', cx - r, cy - r, r * 2, r * 2)) return;
    this.circle(ctx, cx, cy + 8, r, 'rgba(0,0,0,0.25)');
    this.circle(ctx, cx, cy, r, '#9aa3a8');
    this.circle(ctx, cx, cy, r - 8, '#c9d0d4');
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, Math.PI * 1.1, Math.PI * 1.6);
    ctx.stroke();
  },

  /* Oven door with a cake inside; k = baking progress (0 to 1.3) */
  oven(ctx, view, k, t) {
    ctx.fillStyle = '#d9d2c5';
    ctx.fillRect(view.x, view.y, view.w, view.h);
    if (this.sprite(ctx, 'oven', 40, 45, 320, 300)) {
      const baked = Math.max(0, Math.min(1, (k - 0.18) / 0.72));
      ctx.save();
      // Keep the tray inside the oven cavity instead of drawing over the door.
      ctx.beginPath();
      ctx.rect(108, 174, 184, 105);
      ctx.clip();
      ctx.globalAlpha = 1 - baked;
      this.sprite(ctx, 'sweetPotatoCakeBatter', 132, 187, 136, 82);
      ctx.globalAlpha = baked;
      this.sprite(ctx, 'sweetPotatoCakeBaked', 126, 182, 148, 88);
      if (k > 1) {
        ctx.globalAlpha = Math.min(0.5, (k - 1) / 0.3);
        ctx.fillStyle = '#38180c';
        this.roundRect(ctx, 132, 193, 136, 66, 8);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#3a3a3a';
    this.roundRect(ctx, 40, 50, 320, 270, 22);
    ctx.fill();
    ctx.fillStyle = '#5a5a5a';
    this.roundRect(ctx, 60, 70, 280, 40, 10);
    ctx.fill();
    for (let i = 0; i < 4; i++) this.circle(ctx, 95 + i * 70, 90, 10, '#9a9a9a');
    // window with glow
    const glow = ctx.createRadialGradient(200, 220, 20, 200, 220, 140);
    glow.addColorStop(0, `rgba(255, 170, 60, ${0.55 + 0.1 * Math.sin(t * 3)})`);
    glow.addColorStop(1, 'rgba(60, 30, 10, 0.95)');
    ctx.fillStyle = glow;
    this.roundRect(ctx, 75, 130, 250, 170, 16);
    ctx.fill();
    // cake rising and browning
    const rise = Math.min(1, k) * 18;
    const color = k < 1 ? this.mixColors('#f3c27a', '#c9782e', Math.min(1, k)) : this.mixColors('#c9782e', '#3a2416', Math.min(1, (k - 1) / 0.3));
    this.ellipse(ctx, 200, 262, 85, 16, '#9aa3a8');
    this.ellipse(ctx, 200, 252 - rise / 2, 80, 22 + rise / 3, color);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 3;
    this.roundRect(ctx, 75, 130, 250, 170, 16);
    ctx.stroke();
  },

  /* Small flames placed evenly around the pot. */
  flames(ctx, cx, cy, r, intensity, t) {
    if (intensity <= 0.02) return;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const flicker = 0.82 + 0.18 * Math.sin(t * 11 + i * 1.9);
      const size = (9 + 15 * intensity) * flicker;
      const x = cx + Math.cos(a) * (r + 7);
      const y = cy + Math.sin(a) * (r + 7);
      const frame = Math.floor(t * 10 + i) % 4;
      const spriteSize = size * 2.2;
      this.sprite(ctx, 'flame' + frame, x - spriteSize / 2, y - spriteSize / 2, spriteSize, spriteSize);
    }
  },

  /* Bubbles in a liquid */
  bubbles(ctx, cx, cy, r, n, t, color = 'rgba(255,255,255,0.55)') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const d = (r * 0.85) * Math.sqrt(((i * 0.618) % 1));
      const life = (t * 1.6 + i * 0.37) % 1;
      const rb = 2 + 6 * Math.sin(life * Math.PI);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rb, 0, Math.PI * 2);
      ctx.stroke();
    }
  },

  /* Knife: tip at (x, y) */
  knife(ctx, x, y) {
    if (this.sprite(ctx, 'knife', x - 24, y - 144, 48, 144)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(4, -80, 16, 80);
    ctx.fillStyle = '#dfe3e6';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-9, -16);
    ctx.lineTo(-9, -82);
    ctx.lineTo(9, -82);
    ctx.lineTo(9, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa3a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-6, -78, 3, 56);
    ctx.fillStyle = '#7a4a26';
    this.roundRect(ctx, -11, -134, 22, 54, 8);
    ctx.fill();
    this.circle(ctx, 0, -118, 2.5, '#d9c49b');
    this.circle(ctx, 0, -96, 2.5, '#d9c49b');
    ctx.restore();
  },

  /* Wooden spoon: head at (x, y) */
  spoon(ctx, x, y, angle = -0.5) {
    if (this.sprite(ctx, 'spoon', x - 24, y - 144, 48, 144, angle + 0.5)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#b07a42';
    this.roundRect(ctx, -5, -140, 10, 122, 5);
    ctx.fill();
    this.ellipse(ctx, 0, 0, 16, 23, '#c98f5a');
    ctx.strokeStyle = '#9c6b3c';
    ctx.lineWidth = 2;
    ctx.stroke();
    this.ellipse(ctx, -3, -3, 7, 11, 'rgba(255,255,255,0.18)');
    ctx.restore();
  },

  /* Ingredient icon: image if available, explicit fallback otherwise */
  icon(ctx, id, x, y, size) {
    const img = Assets.get('ing:' + id);
    if (img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      return;
    }
    const ing = INGREDIENTS[id];
    ctx.font = `${Math.round(size * 0.85)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText(ing && ing.fallback ? ing.fallback : '❓', x, y + size * 0.05);
  },

  /* Vertical gauge with a green target zone */
  gauge(ctx, x, y, w, h, value, zoneMin, zoneMax, color = '#f2b134') {
    ctx.fillStyle = 'rgba(255,246,230,0.95)';
    this.roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 10);
    ctx.fill();
    ctx.fillStyle = '#e5d8c2';
    this.roundRect(ctx, x, y, w, h, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 155, 79, 0.55)';
    ctx.fillRect(x, y + h * (1 - zoneMax), w, h * (zoneMax - zoneMin));
    const hv = h * Math.max(0, Math.min(1, value));
    ctx.fillStyle = color;
    this.roundRect(ctx, x + 3, y + h - hv, w - 6, Math.max(6, hv), 5);
    ctx.fill();
    ctx.fillStyle = '#3b2516';
    ctx.beginPath();
    const yv = y + h - hv;
    ctx.moveTo(x - 10, yv - 7);
    ctx.lineTo(x - 2, yv);
    ctx.lineTo(x - 10, yv + 7);
    ctx.fill();
  },

  /* Blends two hex colors (k from 0 to 1) */
  mixColors(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
    const g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
    const bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
    return `rgb(${r},${g},${bl})`;
  }
};

/* Common base shared by every mini-game */
function baseMinigame() {
  return {
    time: 0,
    done: false,
    score: 0,
    progress: 0,
    timeLimit: null,
    floaters: [], // small texts floating up ("Parfait !", "À côté !")
    say(text, x, y, color = '#ffffff') {
      this.floaters.push({ text, x, y, color, t: 0 });
    },
    finish(score) {
      if (this.done) return;
      this.done = true;
      this.score = Math.round(Math.max(0, Math.min(100, score)));
    },
    down() {}, move() {}, up() {}
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* =========================================================
   The mini-games
   (name, instructions and keyboard are shown to the player)
   ========================================================= */
const MINIGAMES = {

  /* ---------- BOIL: keep the heat in the green zone ---------- */
  boil: {
    name: 'Bouillir',
    instructions: "Maintiens appuyé pour chauffer, lâche pour baisser le feu. Garde l'aiguille dans la zone verte !",
    keyboard: 'Espace (maintenir)',
    defaults: { duration: 14, target: 6, zoneMin: 0.45, zoneMax: 0.75, food: 'sausage' },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      g.heat = 0.2;
      g.inZone = 0;
      g.pressed = false;
      g.down = () => { g.pressed = true; };
      g.up = () => { g.pressed = false; };
      g.space = (pressed) => { g.pressed = pressed; };

      g.update = (dt) => {
        g.time += dt;
        g.heat = clamp(g.heat + (g.pressed ? 0.42 : -0.3) * dt, 0, 1);
        const ok = g.heat >= p.zoneMin && g.heat <= p.zoneMax;
        if (ok) g.inZone += dt;
        g.progress = Math.min(1, g.inZone / p.target);
        if (g.heat > 0.92 && Math.random() < dt * 2) g.say('Ça déborde !', 200, 120, '#ffd166');
        if (g.inZone >= p.target) g.finish(100);
        else if (g.time >= p.duration) g.finish(100 * g.inZone / p.target);
      };

      g.draw = (ctx, view) => {
        const t = g.time;
        Brush.stove(ctx, view);
        Brush.flames(ctx, 190, 215, 128, g.heat, t);
        Brush.pot(ctx, 190, 215, 128, '#8fb3b8', false);
        const waterFrame = Math.floor(t * (1 + g.heat * 3)) % 4;
        Brush.sprite(ctx, 'water' + waterFrame, 94, 119, 192, 192);
        const bubbleSprite = Brush.sprite(ctx, 'bubbles' + waterFrame, 126, 151, 128, 128);
        if (!bubbleSprite) Brush.bubbles(ctx, 190, 215, 100, Math.round(4 + g.heat * 26), t * (0.5 + g.heat * 2));
        // Floating food. For sausages, use the recognisable whole coil from
        // the pack rather than six generic cut cylinders.
        if (p.food !== 'sweetPotato') {
          Brush.sprite(ctx, 'sausagesRaw', 132, 157, 116, 116, Math.sin(t * 0.7) * 0.05);
        }
        if (p.food === 'sweetPotato') {
          // Four recognisable chunks from the ingredient pack. Keeping them
          // together makes the food readable instead of looking like blocks.
          Brush.sprite(ctx, 'sweetPotatoCut', 130, 155, 120, 120, Math.sin(t * 0.55) * 0.04);
        }
        Brush.potRim(ctx, 190, 215, 128);
        Brush.gauge(ctx, 352, 80, 26, 270, g.heat, p.zoneMin, p.zoneMax, g.heat > p.zoneMax ? '#d64933' : '#f2b134');
        Brush.text(ctx, '🔥', 365, 368, 20);
      };
      return g;
    }
  },

  /* ---------- CUT: swipe the knife along the dotted lines ---------- */
  cut: {
    name: 'Couper',
    instructions: 'Glisse le couteau de haut en bas, bien sur chaque pointillé.',
    keyboard: null,
    defaults: { food: 'sausage', cuts: 5, duration: 16 },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      const shapes = {
        sausage: { w: 290, h: 48, draw: drawSausage },
        onion: { w: 190, h: 150, draw: drawOnion },
        tomato: { w: 170, h: 150, draw: drawTomato },
        chicken: { w: 240, h: 130, draw: drawChicken },
        sweetPotato: { w: 270, h: 90, draw: drawSweetPotato }
      };
      const packedFood = p.food === 'sausage' ? 'sausagesRaw' : null;
      const foodSprite = (packedFood && Assets.get('minigame:' + packedFood)) || Assets.get('ing:' + p.food);
      const fallbackShape = shapes[p.food] || shapes.sausage;
      const f = foodSprite ? { w: 180, h: 180, draw: fallbackShape.draw } : fallbackShape;
      const x0 = 200 - f.w / 2, y0 = 212 - f.h / 2;
      const tolerance = 26;
      g.lines = [];
      for (let i = 1; i <= p.cuts; i++) g.lines.push({ x: x0 + (f.w * i) / (p.cuts + 1), cut: false, accuracy: 0 });
      g.misses = 0;
      g.pressed = false;
      g.kx = 330; g.ky = 120;
      g.sx = 0; g.sy = 0;
      g.finishIn = null;

      /* Separate pieces: each cut spreads the pieces a little */
      const pieces = () => {
        const edges = [x0, ...g.lines.filter(l => l.cut).map(l => l.x).sort((a, b) => a - b), x0 + f.w];
        const n = edges.length - 1;
        const list = [];
        for (let k = 0; k < n; k++) list.push({ a: edges[k], b: edges[k + 1], dx: (k - (n - 1) / 2) * 7 });
        return list;
      };
      const shownX = (x) => {
        const piece = pieces().find(pc => x >= pc.a && x <= pc.b);
        return x + (piece ? piece.dx : 0);
      };

      const tryCut = (cx) => {
        let best = null, minDist = Infinity;
        for (const l of g.lines) {
          if (l.cut) continue;
          const d = Math.abs(shownX(l.x) - cx);
          if (d < minDist) { minDist = d; best = l; }
        }
        if (best && minDist <= tolerance) {
          best.cut = true;
          best.accuracy = 1 - (minDist / tolerance) * 0.6;
          g.say(minDist < tolerance * 0.35 ? 'Parfait !' : 'Bien !', cx, y0 - 26, '#ffffff');
        } else if (cx > x0 - 20 && cx < x0 + f.w + 20) {
          g.misses++;
          g.say('À côté !', cx, y0 - 26, '#ffd166');
        }
        g.progress = g.lines.filter(l => l.cut).length / g.lines.length;
      };

      g.down = (x, y) => { g.pressed = true; g.sx = x; g.sy = y; g.kx = x; g.ky = y; };
      g.move = (x, y) => {
        g.kx = x; g.ky = y;
        if (!g.pressed || g.done) return;
        const top = Math.min(y, g.sy), bottom = Math.max(y, g.sy);
        if (bottom - top >= f.h * 0.8 && top <= y0 + 12 && bottom >= y0 + f.h - 12) {
          tryCut((x + g.sx) / 2);
          g.sx = x; g.sy = y;
        }
      };
      g.up = () => { g.pressed = false; };

      const computeScore = () => {
        const avg = g.lines.reduce((s, l) => s + l.accuracy, 0) / g.lines.length;
        return avg * 100 - g.misses * 4;
      };

      g.update = (dt) => {
        g.time += dt;
        if (g.finishIn !== null) {
          g.finishIn -= dt;
          if (g.finishIn <= 0) g.finish(computeScore());
          return;
        }
        if (g.lines.every(l => l.cut)) g.finishIn = 0.5;
        else if (g.time >= p.duration) g.finish(computeScore());
      };

      g.draw = (ctx, view) => {
        Brush.wood(ctx, view);
        Brush.board(ctx);
        for (const pc of pieces()) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(pc.a, y0 - 30, pc.b - pc.a, f.h + 60);
          ctx.clip();
          ctx.translate(pc.dx, 0);
          if (foodSprite) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(foodSprite, x0, y0, f.w, f.h);
          } else {
            f.draw(ctx, x0, y0, f.w, f.h);
          }
          ctx.restore();
        }
        ctx.setLineDash([7, 6]);
        ctx.lineWidth = 3;
        for (const l of g.lines) {
          if (l.cut) continue;
          const x = shownX(l.x);
          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.beginPath();
          ctx.moveTo(x, y0 - 16);
          ctx.lineTo(x, y0 + f.h + 16);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        Brush.knife(ctx, g.kx, g.ky);
      };
      return g;
    }
  },

  /* ---------- POUND: tap fast on the pestle ---------- */
  pound: {
    name: 'Piler',
    instructions: 'Tape le plus vite possible pour tout écraser.',
    keyboard: 'Espace',
    defaults: { hits: 18, duration: 10, chunkColors: ['#f4efe3', '#d9b26f'], paste: '#e6d29c' },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      g.anim = 0;
      g.shake = 0;
      g.chunks = [];
      for (let i = 0; i < 12; i++) {
        g.chunks.push({ x: -70 + Math.random() * 140, y: -12 + Math.random() * 22, color: p.chunkColors[i % p.chunkColors.length], r: 7 + Math.random() * 5 });
      }
      const hit = () => {
        if (g.done) return;
        g.progress = Math.min(1, g.progress + 1 / p.hits);
        g.anim = 1;
        g.shake = 1;
        if (g.progress >= 1) {
          const t = g.time;
          const half = p.duration * 0.5;
          g.say('Bien écrasé !', 200, 120, '#ffffff');
          g.finish(t <= half ? 100 : 100 - ((t - half) / half) * 45);
        }
      };
      g.down = hit;
      g.space = (pressed) => { if (pressed) hit(); };
      g.update = (dt) => {
        g.time += dt;
        g.anim = Math.max(0, g.anim - dt * 7);
        g.shake = Math.max(0, g.shake - dt * 6);
        if (!g.done && g.time >= p.duration) g.finish(g.progress * 60);
      };
      g.draw = (ctx, view) => {
        Brush.wood(ctx, view);
        const sx = Math.sin(g.time * 60) * 3 * g.shake;
        const cx = 200 + sx, cy = 262;
        Brush.sprite(ctx, 'mortar', cx - 116, cy - 66, 232, 232);
        // paste forming
        Brush.ellipse(ctx, cx, cy + 5, 28 + g.progress * 54, 6 + g.progress * 10, p.paste);
        for (const c of g.chunks) {
          const r = c.r * (1 - g.progress * 0.85);
          if (r > 1) Brush.circle(ctx, cx + c.x * (1 - g.progress * 0.3), cy + 6 + c.y * 0.6, r, c.color);
        }
        // pestle sprite moves down when the player taps
        const pestleBottom = 150 + g.anim * 108;
        Brush.sprite(ctx, 'pestle', cx - 28, pestleBottom - 135, 88, 150);
        if (g.anim > 0.6) Brush.outlinedText(ctx, 'POC !', cx - 90, cy - 70, 22, '#ffffff', '#3b2516');
      };
      return g;
    }
  },

  /* ---------- POUR: hold to pour, release in the zone ---------- */
  pour: {
    name: 'Verser',
    instructions: 'Maintiens appuyé pour verser. Lâche quand le niveau est dans la zone verte !',
    keyboard: 'Espace (maintenir)',
    defaults: { target: 0.55, tolerance: 0.08, duration: 12, vessel: 'pot', liquid: 'rgba(233, 185, 73, 0.9)', label: '2 c.' },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      g.amount = 0;
      g.pouring = false;
      g.finishIn = null;
      const startPouring = () => { if (!g.done && g.finishIn === null) g.pouring = true; };
      const stopPouring = () => {
        if (!g.pouring) return;
        g.pouring = false;
        if (g.amount > 0.02) g.finishIn = 0.7;
      };
      const computeScore = () => {
        const err = Math.abs(g.amount - p.target);
        if (err <= p.tolerance) return 100 - (err / p.tolerance) * 15;
        return 85 - (err - p.tolerance) * 350;
      };
      g.down = startPouring;
      g.up = stopPouring;
      g.space = (pressed) => (pressed ? startPouring() : stopPouring());
      g.update = (dt) => {
        g.time += dt;
        if (g.pouring) {
          g.amount = Math.min(1, g.amount + 0.3 * dt);
          if (g.amount >= 1) { g.pouring = false; g.finishIn = 0.4; }
        }
        g.progress = g.amount;
        if (g.finishIn !== null) {
          g.finishIn -= dt;
          if (g.finishIn <= 0) {
            const err = Math.abs(g.amount - p.target);
            g.say(err <= p.tolerance ? 'Pile ce qu\'il faut !' : (g.amount < p.target ? 'Pas assez…' : 'Trop d\'huile !'), 190, 120);
            g.finish(computeScore());
          }
        } else if (g.time >= p.duration && !g.pouring) {
          g.finish(g.amount > 0 ? computeScore() : 0);
        }
      };
      g.draw = (ctx, view) => {
        if (p.vessel === 'mold') {
          Brush.wood(ctx, view);
          Brush.mold(ctx, 180, 235, 120);
          // Reveal only the batter area, aligned to the inside of the square mold.
          const fill = Math.min(1, g.amount / p.target);
          const fillHeight = 146 * fill;
          if (fillHeight > 0.5) {
            ctx.save();
            Brush.roundRect(ctx, 99, 158 + (146 - fillHeight), 162, fillHeight, Math.min(9, fillHeight / 2));
            ctx.clip();
            Brush.sprite(ctx, 'sweetPotatoCakeBatter', 60, 115, 240, 240);
            ctx.restore();
          }
        } else {
          Brush.stove(ctx, view, 180, 235);
          Brush.flames(ctx, 180, 235, 120, 0.45, g.time);
          Brush.pot(ctx, 180, 235, 120, '#2a2a2a');
        }
        if (p.vessel !== 'mold') {
          const oilRadius = 18 + g.amount * 82;
          Brush.circle(ctx, 180, 235, oilRadius, p.liquid);
          Brush.ellipse(ctx, 165, 222, oilRadius * 0.4, oilRadius * 0.2, 'rgba(255,255,255,0.3)');
        }
        // oil stream
        const bx = 120, by = 92;
        if (g.pouring) {
          ctx.strokeStyle = p.liquid;
          ctx.lineWidth = p.vessel === 'mold' ? 12 : 7;
          ctx.beginPath();
          ctx.moveTo(bx + 52, by + 10);
          ctx.quadraticCurveTo(bx + 60 + Math.sin(g.time * 20) * 3, by + 80, 180, 225);
          ctx.stroke();
        }
        if (p.vessel === 'mold') {
          Brush.sprite(ctx, 'bowl', bx - 45, by - 45, 90, 90, g.pouring ? 0.35 : 0);
        } else {
          Brush.sprite(ctx, 'oilBottle', bx - 42, by - 62, 84, 124, g.pouring ? 1.9 : 0.6);
        }
        Brush.gauge(ctx, 352, 80, 26, 270, g.amount, p.target - p.tolerance, p.target + p.tolerance);
        Brush.text(ctx, p.label, 365, 80 + 270 * (1 - p.target), 11, '#ffffff', 'center');
      };
      return g;
    }
  },

  /* ---------- FLIP: flip the slices when they are golden ---------- */
  flip: {
    name: 'Retourner',
    instructions: 'Touche chaque morceau quand il est bien doré pour le retourner. Pas trop tôt, pas trop tard !',
    keyboard: null,
    defaults: { pieces: 6, duration: 20, food: 'sausage' },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      const cx = 200, cy = 220;
      g.slices = [];
      for (let i = 0; i < p.pieces; i++) {
        const a = (i / p.pieces) * Math.PI * 2 + 0.3;
        const d = i % 2 === 0 ? 62 : 48;
        g.slices.push({
          x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d,
          side: 0, cooked: [0, 0], speed: 0.14 + Math.random() * 0.1, anim: 0, gradeA: null
        });
      }
      g.lastFlip = null;
      const gradeSide = (c) => (c < 0.55 ? (c / 0.55) * 0.6 : c <= 0.95 ? 1 : Math.max(0, 1 - (c - 0.95) * 2.5));
      const computeScore = () => {
        let total = 0;
        for (const s of g.slices) {
          const a = s.side === 1 ? s.gradeA : gradeSide(s.cooked[0]);
          const b = s.side === 1 ? gradeSide(s.cooked[1]) : 0;
          total += (a + b) / 2;
        }
        return (total / g.slices.length) * 100;
      };
      g.down = (x, y) => {
        if (g.done) return;
        for (const s of g.slices) {
          if (s.side === 0 && Math.hypot(s.x - x, s.y - y) < 30) {
            s.side = 1;
            s.anim = 1;
            s.gradeA = gradeSide(s.cooked[0]);
            g.say(s.gradeA === 1 ? 'Doré !' : s.cooked[0] < 0.55 ? 'Trop tôt' : 'Brûlé…', s.x, s.y - 34, s.gradeA === 1 ? '#ffffff' : '#ffd166');
            g.lastFlip = g.time;
            break;
          }
        }
        g.progress = g.slices.filter(s => s.side === 1).length / g.slices.length;
      };
      g.update = (dt) => {
        g.time += dt;
        for (const s of g.slices) {
          s.cooked[s.side] = Math.min(1.6, s.cooked[s.side] + s.speed * dt);
          s.anim = Math.max(0, s.anim - dt * 4);
        }
        const allFlipped = g.slices.every(s => s.side === 1);
        if (allFlipped) {
          // wait until the second side is golden for most slices
          const ready = g.slices.filter(s => s.cooked[1] >= 0.6).length >= g.slices.length * 0.7;
          if (ready || g.time - g.lastFlip > 6) g.finish(computeScore());
        }
        if (!g.done && g.time >= p.duration) g.finish(computeScore());
      };
      const foodPrefix = p.food === 'chicken' ? 'chickenPiece' : 'sausageSlice';
      g.draw = (ctx, view) => {
        Brush.stove(ctx, view, cx, cy);
        Brush.flames(ctx, cx, cy, 130, 0.6, g.time);
        Brush.pot(ctx, cx, cy, 130, '#5a3a1e');
        Brush.bubbles(ctx, cx, cy, 105, 14, g.time * 2, 'rgba(255,220,150,0.35)');
        for (const s of g.slices) {
          const visible = s.cooked[s.side];
          const sy = Math.max(0.15, Math.abs(Math.cos(s.anim * Math.PI)));
          const state = visible < 0.55 ? 'Raw' : visible <= 1.0 ? 'Golden' : 'Burned';
          Brush.ellipse(ctx, s.x, s.y + 4, 25, 8 * sy, 'rgba(0,0,0,0.28)');
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.scale(1, sy);
          Brush.sprite(ctx, foodPrefix + state, -27, -27, 54, 54);
          ctx.restore();
          if (s.side === 1) Brush.text(ctx, '✓', s.x + 20, s.y - 20, 14, '#8bd17c');
          if (visible > 1) {
            for (let k = 0; k < 3; k++) {
              const ph = (g.time * 0.8 + k / 3) % 1;
              Brush.circle(ctx, s.x + Math.sin(ph * 6 + k) * 6, s.y - 20 - ph * 30, 5 + ph * 6, `rgba(80,80,80,${0.5 * (1 - ph)})`);
            }
          }
        }
        // legend
        ctx.fillStyle = 'rgba(255,246,230,0.92)';
        Brush.roundRect(ctx, 120, 368, 160, 26, 13);
        ctx.fill();
        Brush.circle(ctx, 140, 381, 8, '#c97b2e');
        Brush.text(ctx, 'Bien doré = retourne', 210, 381, 12, '#3b2516');
      };
      return g;
    }
  },

  /* ---------- STIR: draw circles in the pot ---------- */
  stir: {
    name: 'Mélanger',
    instructions: 'Fais des cercles avec la cuillère pour bien mélanger.',
    keyboard: null,
    defaults: { turns: 4, duration: 14, cold: false, colors: ['#d9a35a', '#c98245'], bitColors: ['#b8642f', '#f3e3c3', '#e6d29c'] },
    create(p) {
      const g = baseMinigame();
      g.timeLimit = p.duration;
      const cx = 200, cy = 215, r = 135;
      g.total = 0;
      g.rotation = 0;
      g.pressed = false;
      g.lastAngle = null;
      g.px = cx + 70; g.py = cy;
      g.bits = [];
      for (let i = 0; i < 26; i++) {
        g.bits.push({ a: Math.random() * Math.PI * 2, d: 20 + Math.random() * 90, kind: i % 3, rot: Math.random() * 3 });
      }
      g.down = (x, y) => { g.pressed = true; g.px = x; g.py = y; g.lastAngle = null; g.move(x, y); };
      g.move = (x, y) => {
        g.px = x; g.py = y;
        if (!g.pressed || g.done) return;
        const d = Math.hypot(x - cx, y - cy);
        if (d < 18 || d > r + 15) { g.lastAngle = null; return; }
        const a = Math.atan2(y - cy, x - cx);
        if (g.lastAngle !== null) {
          let da = a - g.lastAngle;
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          g.total += Math.abs(da);
          g.rotation += da;
        }
        g.lastAngle = a;
        g.progress = Math.min(1, g.total / (Math.PI * 2 * p.turns));
        if (g.progress >= 1) {
          const t = g.time, threshold = p.duration * 0.6;
          g.say('Bien mélangé !', cx, 70);
          g.finish(t <= threshold ? 100 : 100 - ((t - threshold) / (p.duration - threshold)) * 40);
        }
      };
      g.up = () => { g.pressed = false; g.lastAngle = null; };
      g.update = (dt) => {
        g.time += dt;
        if (!g.done && g.time >= p.duration) g.finish(g.progress * 60);
      };
      g.draw = (ctx, view) => {
        const contents = Brush.mixColors(p.colors[0], p.colors[1], g.progress);
        if (p.cold) {
          Brush.wood(ctx, view);
          Brush.bowl(ctx, cx, cy, r, contents);
        } else {
          Brush.stove(ctx, view, cx, cy);
          Brush.flames(ctx, cx, cy, r, 0.5, g.time);
          Brush.pot(ctx, cx, cy, r, contents, false);
        }
        // Keep every ingredient strictly inside the visible liquid. The rim is
        // drawn afterwards so it naturally covers the clipped edges.
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, p.cold ? r * 0.68 : r * 0.69, 0, Math.PI * 2);
        ctx.clip();
        for (const b of g.bits) {
          const a = b.a + g.rotation * (0.6 + b.d / 250);
          const x = cx + Math.cos(a) * b.d, y = cy + Math.sin(a) * b.d;
          if (b.kind === 0) Brush.circle(ctx, x, y, 11, p.bitColors[0]);
          else if (b.kind === 1) Brush.ellipse(ctx, x, y, 12, 4, p.bitColors[1], a + b.rot);
          else Brush.circle(ctx, x, y, 4, p.bitColors[2]);
        }
        ctx.restore();
        if (!p.cold) Brush.potRim(ctx, cx, cy, r);
        if (g.progress < 0.15 && !g.pressed) {
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 10]);
          ctx.beginPath();
          ctx.arc(cx, cy, 75, -g.time * 2, -g.time * 2 + Math.PI * 1.6);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        Brush.spoon(ctx, g.px, g.py, Math.atan2(g.py - cy, g.px - cx) + Math.PI / 2 + 0.6);
      };
      return g;
    }
  },

  /* ---------- TIMING: tap at the right moment ---------- */
  timing: {
    name: 'Au bon moment',
    instructions: 'Touche quand le curseur passe dans la zone verte pour ajouter chaque ingrédient.',
    keyboard: 'Espace',
    defaults: { items: ['tomato', 'thyme', 'chili'], speed: 0.75, cold: false, colors: ['#c98245', '#b8432c'] },
    create(p) {
      const g = baseMinigame();
      g.index = 0;
      g.pos = 0;
      g.dir = 1;
      g.speed = p.speed;
      g.grades = [];
      g.drops = [];
      g.cooldown = 0;
      g.finishIn = null;
      const newZone = () => { g.zone = { c: 0.2 + Math.random() * 0.6, w: 0.16 }; };
      newZone();
      const tap = () => {
        if (g.done || g.cooldown > 0 || g.finishIn !== null) return;
        const d = Math.abs(g.pos - g.zone.c), half = g.zone.w / 2;
        const grade = d <= half ? 1 - (d / half) * 0.25 : Math.max(0, 0.55 - (d - half) * 2.5);
        g.grades.push(grade);
        g.say(grade >= 0.9 ? 'Parfait !' : grade >= 0.75 ? 'Bien !' : grade > 0.3 ? 'Presque…' : 'Raté !', 40 + 320 * g.pos, 300, grade >= 0.75 ? '#ffffff' : '#ffd166');
        g.drops.push({ id: p.items[g.index], t: 0 });
        g.index++;
        g.progress = g.index / p.items.length;
        if (g.index >= p.items.length) {
          g.finishIn = 0.9;
        } else {
          g.cooldown = 0.45;
          g.speed += 0.22;
          newZone();
        }
      };
      g.down = tap;
      g.space = (pressed) => { if (pressed) tap(); };
      g.update = (dt) => {
        g.time += dt;
        g.cooldown = Math.max(0, g.cooldown - dt);
        g.pos += g.dir * g.speed * dt;
        if (g.pos > 1) { g.pos = 1; g.dir = -1; }
        if (g.pos < 0) { g.pos = 0; g.dir = 1; }
        for (const drop of g.drops) drop.t += dt;
        if (g.finishIn !== null) {
          g.finishIn -= dt;
          if (g.finishIn <= 0) g.finish((g.grades.reduce((s, v) => s + v, 0) / p.items.length) * 100);
        }
      };
      g.draw = (ctx, view) => {
        const cx = 200, cy = 175;
        // the contents change color once the first ingredient is added
        const contents = g.drops.length ? p.colors[1] : p.colors[0];
        if (p.cold) {
          Brush.wood(ctx, view);
          Brush.bowl(ctx, cx, cy, 118, contents);
        } else {
          Brush.stove(ctx, view, cx, cy);
          Brush.flames(ctx, cx, cy, 118, 0.5, g.time);
          Brush.pot(ctx, cx, cy, 118, contents);
          Brush.bubbles(ctx, cx, cy, 90, 10, g.time, 'rgba(255,220,180,0.4)');
          for (let i = 0; i < 9; i++) {
            const a = i * 0.7 + g.time * 0.2;
            Brush.circle(ctx, cx + Math.cos(a) * (30 + (i % 3) * 22), cy + Math.sin(a) * (30 + (i % 3) * 22), 9, 'rgba(120, 50, 25, 0.6)');
          }
        }
        // ingredients falling into / already in the pot
        g.drops.forEach((drop, i) => {
          const k = Math.min(1, drop.t / 0.5);
          if (k < 1) Brush.icon(ctx, drop.id, cx, 40 + (cy - 40) * k, 44);
          else Brush.icon(ctx, drop.id, cx - (p.items.length - 1) * 20 + i * 40, cy, 30);
        });
        // timing bar
        const bx = 40, bw = 320, by = 330, bh = 26;
        ctx.fillStyle = 'rgba(255,246,230,0.95)';
        Brush.roundRect(ctx, bx - 6, by - 6, bw + 12, bh + 12, 14);
        ctx.fill();
        ctx.fillStyle = '#e5d8c2';
        Brush.roundRect(ctx, bx, by, bw, bh, 10);
        ctx.fill();
        if (g.finishIn === null) {
          ctx.fillStyle = 'rgba(74, 155, 79, 0.85)';
          ctx.fillRect(bx + bw * (g.zone.c - g.zone.w / 2), by, bw * g.zone.w, bh);
          const x = bx + bw * g.pos;
          ctx.fillStyle = '#d64933';
          ctx.beginPath();
          ctx.moveTo(x - 10, by - 14);
          ctx.lineTo(x + 10, by - 14);
          ctx.lineTo(x, by + 2);
          ctx.fill();
          ctx.fillRect(x - 2, by, 4, bh);
          const id = p.items[g.index];
          if (id) {
            ctx.fillStyle = 'rgba(255,246,230,0.95)';
            Brush.roundRect(ctx, 110, 290, 180, 30, 15);
            ctx.fill();
            Brush.icon(ctx, id, 132, 305, 22);
            Brush.text(ctx, 'Ajoute : ' + INGREDIENTS[id].name, 215, 305, 14);
          }
        }
      };
      return g;
    }
  },

  /* ---------- SIMMER: stir when it sticks, turn off the heat on time ---------- */
  simmer: {
    name: 'Mijoter',
    instructions: "Touche la marmite quand ça accroche (!), puis éteins le feu quand l'aiguille est dans le vert.",
    ovenInstructions: "Surveille le minuteur et sors le gâteau du four quand l'aiguille est dans le vert.",
    keyboard: 'Espace pour remuer',
    defaults: { duration: 14, stirs: 3, oven: false, colors: ['#c0432c', '#7a2416'] },
    create(p) {
      const g = baseMinigame();
      const cx = 200, cy = 200, r = 125;
      const button = { x: 340, y: 345, r: 38 };
      g.cooked = 0;
      g.alert = null;
      g.alertsFired = 0;
      g.alertsHandled = 0;
      g.stirAnim = 0;
      g.alertTimes = [];
      for (let i = 0; i < p.stirs; i++) {
        const base = 0.12 + (i / p.stirs) * 0.62;
        g.alertTimes.push((base + Math.random() * 0.12) * p.duration);
      }
      const zoneMin = 0.82, zoneMax = 1.0;
      const stir = () => {
        if (!g.alert || g.done) return;
        g.alert = null;
        g.alertsHandled++;
        g.stirAnim = 1;
        g.say('Bien remué !', cx, cy - r - 10);
      };
      const turnOff = () => {
        if (g.done) return;
        const c = g.cooked;
        let timingGrade;
        if (c >= zoneMin && c <= zoneMax) timingGrade = 1;
        else if (c < zoneMin) timingGrade = Math.max(0, 1 - (zoneMin - c) * 4);
        else timingGrade = Math.max(0, 1 - (c - zoneMax) * 4);
        const stirGrade = g.alertsFired ? g.alertsHandled / g.alertsFired : 1;
        g.say(timingGrade === 1 ? (p.oven ? 'Bien doré !' : 'Cuit à point !') : c < zoneMin ? 'Pas assez cuit…' : 'Un peu trop cuit…', cx, 40);
        g.finish((0.45 * stirGrade + 0.55 * timingGrade) * 100);
      };
      g.down = (x, y) => {
        if (Math.hypot(x - button.x, y - button.y) <= button.r + 6) turnOff();
        else if (!p.oven && Math.hypot(x - cx, y - cy) <= r) stir();
      };
      g.space = (pressed) => { if (pressed) stir(); };
      g.update = (dt) => {
        g.time += dt;
        g.cooked = g.time / p.duration;
        g.progress = Math.min(1, g.cooked);
        g.stirAnim = Math.max(0, g.stirAnim - dt * 2);
        if (!g.alert && g.alertTimes.length && g.time >= g.alertTimes[0] && g.cooked < zoneMin) {
          g.alertTimes.shift();
          g.alert = { t: 0 };
          g.alertsFired++;
        }
        if (g.alert) {
          g.alert.t += dt;
          if (g.alert.t > 2.6) {
            g.alert = null;
            g.say('Ça a attaché…', cx, cy - r - 10, '#ffd166');
          }
        }
        if (g.cooked >= 1.3) turnOff();
      };
      g.draw = (ctx, view) => {
        if (p.oven) {
          Brush.oven(ctx, view, g.cooked, g.time);
          drawDialAndButton(ctx);
          return;
        }
        Brush.stove(ctx, view, cx, cy);
        Brush.flames(ctx, cx, cy, r, 0.3, g.time);
        if (g.alert && Math.floor(g.alert.t * 6) % 2 === 0) Brush.circle(ctx, cx, cy, r + 8, 'rgba(214, 73, 51, 0.6)');
        Brush.pot(ctx, cx, cy, r, Brush.mixColors(p.colors[0], p.colors[1], Math.min(1, g.cooked * 0.8)));
        Brush.bubbles(ctx, cx, cy, 95, 16, g.time * 0.8, 'rgba(255,180,150,0.45)');
        for (let i = 0; i < 10; i++) {
          const a = i * 0.63 + g.stirAnim * 2;
          const d = 28 + (i % 4) * 20;
          Brush.circle(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 10, 'rgba(110, 40, 20, 0.55)');
        }
        Brush.ellipse(ctx, cx + 30, cy - 40, 18, 3, '#4f7a3a', 0.4);
        Brush.ellipse(ctx, cx - 45, cy + 20, 16, 3, '#4f7a3a', -0.6);
        Brush.ellipse(ctx, cx + 10, cy + 50, 6, 3, '#d62828', 0.2);
        if (g.stirAnim > 0) Brush.spoon(ctx, cx + Math.cos(g.time * 8) * 50, cy + Math.sin(g.time * 8) * 50, g.time * 8);
        if (g.alert) {
          Brush.circle(ctx, cx + 80, cy - 105, 24, '#ffffff');
          Brush.text(ctx, '!', cx + 80, cy - 104, 30, '#d64933');
        }
        drawDialAndButton(ctx);
      };

      /* Timer dial and "turn off" button (shared by stove and oven) */
      const drawDialAndButton = (ctx) => {
        // timer dial
        const mx = 60, my = 345, mr = 34;
        Brush.circle(ctx, mx, my, mr + 6, 'rgba(255,246,230,0.95)');
        Brush.circle(ctx, mx, my, mr, '#e5d8c2');
        const startAngle = -Math.PI / 2, fullTurn = Math.PI * 2 / 1.3; // one turn = 130 % of the time
        ctx.fillStyle = 'rgba(74, 155, 79, 0.85)';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.arc(mx, my, mr, startAngle + zoneMin * fullTurn, startAngle + zoneMax * fullTurn);
        ctx.closePath();
        ctx.fill();
        const needle = startAngle + Math.min(1.3, g.cooked) * fullTurn;
        ctx.strokeStyle = '#3b2516';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(needle) * (mr - 6), my + Math.sin(needle) * (mr - 6));
        ctx.stroke();
        ctx.lineCap = 'butt';
        // "turn off the heat" button
        Brush.circle(ctx, button.x, button.y + 4, button.r, '#8f2d20');
        Brush.circle(ctx, button.x, button.y, button.r, '#d64933');
        Brush.text(ctx, p.oven ? 'Sortir' : 'Éteindre', button.x, button.y - 6, 13, '#ffffff');
        Brush.text(ctx, p.oven ? 'du four' : 'le feu', button.x, button.y + 10, 13, '#ffffff');
      };
      return g;
    }
  }
};

/* =========================================================
   Food drawings for the cut mini-game (x, y = top-left corner)
   ========================================================= */
function drawSausage(ctx, x, y, w, h) {
  Brush.ellipse(ctx, x + w / 2, y + h + 6, w / 2, 6, 'rgba(0,0,0,0.15)');
  ctx.fillStyle = '#a2492e';
  Brush.roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(80, 25, 10, 0.35)';
  Brush.roundRect(ctx, x + 4, y + h * 0.6, w - 8, h * 0.4, h * 0.2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  Brush.roundRect(ctx, x + h * 0.6, y + 7, w - h * 1.2, 6, 3);
  ctx.fill();
  Brush.circle(ctx, x - 2, y + h / 2, 4, '#d9c49b');
  Brush.circle(ctx, x + w + 2, y + h / 2, 4, '#d9c49b');
}

function drawOnion(ctx, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  Brush.ellipse(ctx, cx, cy + 6, w / 2, h / 2, 'rgba(0,0,0,0.15)');
  Brush.ellipse(ctx, cx, cy, w / 2, h / 2, '#f3e6cc');
  ctx.strokeStyle = '#d8c39a';
  ctx.lineWidth = 2;
  for (let k = 1; k <= 4; k++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, (w / 2) * (1 - k * 0.18), (h / 2) * (1 - k * 0.18), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  Brush.ellipse(ctx, cx, y + 6, 10, 6, '#c9a46a');
}

function drawChicken(ctx, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  Brush.ellipse(ctx, cx, cy + 8, w / 2, h / 2, 'rgba(0,0,0,0.15)');
  Brush.ellipse(ctx, cx, cy, w / 2, h / 2, '#f2d3bd');
  Brush.ellipse(ctx, cx - w * 0.12, cy - h * 0.18, w * 0.28, h * 0.18, 'rgba(255,255,255,0.35)');
  Brush.ellipse(ctx, cx + w * 0.2, cy + h * 0.15, w * 0.2, h * 0.16, '#ebc1a6');
  ctx.strokeStyle = '#e0ad8f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(cx - w * 0.3 + i * w * 0.12, cy + Math.sin(i) * 10, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSweetPotato(ctx, x, y, w, h) {
  Brush.ellipse(ctx, x + w / 2, y + h / 2 + 8, w / 2, h / 2, 'rgba(0,0,0,0.15)');
  ctx.fillStyle = '#7d3c55';
  Brush.roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  Brush.roundRect(ctx, x + h * 0.5, y + 10, w - h, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#5e2a3f';
  for (let i = 0; i < 7; i++) Brush.circle(ctx, x + 30 + i * (w - 60) / 6, y + h * (0.4 + 0.25 * Math.sin(i * 2)), 2.5, '#5e2a3f');
}

function drawTomato(ctx, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  Brush.ellipse(ctx, cx, cy + 6, w / 2, h / 2, 'rgba(0,0,0,0.15)');
  Brush.ellipse(ctx, cx, cy, w / 2, h / 2, '#e63946');
  Brush.ellipse(ctx, cx - w * 0.18, cy - h * 0.2, w * 0.14, h * 0.09, 'rgba(255,255,255,0.35)', -0.5);
  ctx.fillStyle = '#3e8e41';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * 22, y + 14 + Math.sin(a) * 14);
    const b = a + Math.PI / 5;
    ctx.lineTo(cx + Math.cos(b) * 7, y + 14 + Math.sin(b) * 5);
  }
  ctx.closePath();
  ctx.fill();
}
