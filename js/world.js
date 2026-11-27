/* =========================================================
   world.js — Small 2D engine for the yard and kitchen
   ---------------------------------------------------------
   - Movement: keyboard (arrows, ZQSD/WASD) or tap/click on
     the map (the character finds its own path).
   - Interaction: tap furniture / grandma, or E, Space, Enter.
   - Camera follows the player, drawing is depth-sorted.

   The world knows nothing about recipes: it notifies main.js
   through callbacks (onInteract, onNearbyChange, onPause).
   ========================================================= */

const World = {
  running: false,
  map: null,
  callbacks: {},
  player: null,
  grandma: null,
  hens: [],
  bubbles: [],
  keys: new Set(),
  path: null,
  targetAfterPath: null,
  nearby: null,
  nearbyKey: null,
  marker: null,
  time: 0,
  camX: 0,
  camY: 0,
  scale: 0,
  t: 0,
  dpr: 1,

  /* ---------- One-time setup ---------- */
  init() {
    this.canvas = $('#world-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.container = $('#world-wrap');

    window.addEventListener('resize', () => { if (this.running) this.resize(); });
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { if (this.running) this.resize(); }).observe(this.container);
    }
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));

    this.grandmaTarget = { type: 'grandma', name: 'Mémé', action: 'Parler à mémé' };
  },

  /* ---------- Start / stop ---------- */
  start(map, callbacks = {}) {
    this.map = map;
    this.callbacks = callbacks;
    this.width = map.rows[0].length;
    this.height = map.rows.length;
    this.buildGrid();

    this.player = { x: map.start.x, y: map.start.y, dir: 'up', walking: false, anim: 0 };
    this.grandma = { x: map.grandma.x + 0.5, y: map.grandma.y + 0.85 };
    this.hens = [];
    const area = map.henArea;
    for (let i = 0; i < map.henCount; i++) {
      this.hens.push({
        x: area.x + 0.5 + Math.random() * (area.w - 1),
        y: area.y + 0.5 + Math.random() * (area.h - 1),
        tx: 0, ty: 0, wait: 0.2 + Math.random() * 2, dir: Math.random() < 0.5 ? 'left' : 'right', walking: false, anim: 0
      });
    }
    this.bubbles = [];
    this.path = null;
    this.targetAfterPath = null;
    this.nearby = null;
    this.nearbyKey = null;
    this.marker = null;
    this.keys.clear();
    this.time = 0;

    this.running = true;
    this.groundLayer = null;
    this.resize();
    this.snapCamera = true;
    this.lastTime = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.loop(t));
  },

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.keys.clear();
    this.path = null;
  },

  /* ---------- Grid of blocking tiles ---------- */
  buildGrid() {
    const W = this.width, H = this.height;
    this.solid = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const def = this.map.tiles[this.map.rows[y][x]];
        this.solid[y * W + x] = def && def.solid ? 1 : 0;
      }
    }
    for (const o of this.map.objects) {
      if (o.solid === false) continue;
      for (let y = o.y; y < o.y + o.h; y++) {
        for (let x = o.x; x < o.x + o.w; x++) {
          if (this.inMap(x, y)) this.solid[y * W + x] = 1;
        }
      }
    }
    this.solid[this.map.grandma.y * W + this.map.grandma.x] = 1;
  },

  inMap(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  },

  isSolid(x, y) {
    if (!this.inMap(x, y)) return true;
    return this.solid[y * this.width + x] === 1;
  },

  readTile(x, y) {
    if (!this.inMap(x, y)) return '';
    return this.map.rows[y][x];
  },

  /* ---------- Screen size and pre-rendering ---------- */
  resize() {
    const r = this.container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.cssW = r.width;
    this.cssH = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);

    // Size of one art pixel: an integer when possible (crisp pixels), otherwise by half steps
    const perTile = Math.min(r.width / CONFIG.VISIBLE_COLS, r.height / CONFIG.VISIBLE_ROWS);
    let scale = perTile / CONFIG.TILE;
    scale = scale >= 2 ? Math.floor(scale) : Math.max(1, Math.floor(scale * 2) / 2);

    if (scale !== this.scale || dpr !== this.dpr || !this.groundLayer) {
      this.scale = scale;
      this.dpr = dpr;
      this.t = CONFIG.TILE * scale;
      this.prerender();
    }
    this.snapCamera = true;
  },

  /* Pre-draws the ground and each object into offscreen canvases */
  prerender() {
    const { t, dpr, scale } = this;
    PixelArt.clearCache();

    // Ground
    const ground = document.createElement('canvas');
    ground.width = Math.ceil(this.width * t * dpr);
    ground.height = Math.ceil(this.height * t * dpr);
    const c = ground.getContext('2d');
    c.scale(dpr, dpr);
    c.imageSmoothingEnabled = false;
    const background = Assets.get('map');
    if (background) {
      c.imageSmoothingEnabled = background.naturalWidth > this.width * t * dpr;
      c.drawImage(background, 0, 0, this.width * t, this.height * t);
    } else {
      const read = (x, y) => this.readTile(x, y);
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          PixelArt.tile(c, scale, this.map.rows[y][x], x, y, read);
        }
      }
    }
    this.groundLayer = ground;

  },

  /* ---------- Keyboard ---------- */
  onKeyDown(e) {
    if (!this.running || UI.currentScreen !== 'screen-world') return;
    if (UI.isBlocked()) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
    if (code === 'Escape') {
      if (!e.defaultPrevented && this.callbacks.onPause) this.callbacks.onPause();
      return;
    }
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
      if (!e.repeat) this.interactWithNearby();
      return;
    }
    this.keys.add(code);
  },

  keyboardDirection() {
    const k = this.keys;
    let vx = 0, vy = 0;
    if (k.has('ArrowLeft') || k.has('KeyA')) vx -= 1;   // KeyA = Q on AZERTY keyboards
    if (k.has('ArrowRight') || k.has('KeyD')) vx += 1;
    if (k.has('ArrowUp') || k.has('KeyW')) vy -= 1;     // KeyW = Z on AZERTY keyboards
    if (k.has('ArrowDown') || k.has('KeyS')) vy += 1;
    return { vx, vy };
  },

  /* ---------- Tap / click on the map ---------- */
  onPointerDown(e) {
    if (!this.running || UI.isBlocked()) return;
    e.preventDefault();
    const r = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left + this.camX) / this.t;
    const my = (e.clientY - r.top + this.camY) / this.t;

    // 1. A hen?
    for (const h of this.hens) {
      if (Math.hypot(h.x - mx, (h.y - 0.3) - my) < 0.6) {
        this.addBubble(h, 'Cot cot !');
        return;
      }
    }
    // 2. Grandma?
    if (Math.abs(mx - this.grandma.x) < 0.6 && my > this.grandma.y - 1.2 && my < this.grandma.y + 0.15) {
      this.goTo(this.grandmaTarget);
      return;
    }
    // 3. Furniture / decor? (front-most first)
    const objects = [...this.map.objects].sort((a, b) => (b.y + b.h) - (a.y + a.h));
    for (const o of objects) {
      if (mx >= o.x && mx < o.x + o.w && my >= o.y - (o.above || 0) && my < o.y + o.h) {
        this.goTo({ type: 'object', object: o, name: o.name, action: o.action });
        return;
      }
    }
    // 4. The ground
    const tx = Math.floor(mx), ty = Math.floor(my);
    if (this.inMap(tx, ty) && !this.isSolid(tx, ty)) {
      if (this.findPath([{ x: tx, y: ty }], null)) {
        this.marker = { x: tx + 0.5, y: ty + 0.5, t: 0 };
      }
    }
  },

  /* ---------- Interaction targets ---------- */
  targetRect(target) {
    if (target.type === 'grandma') return { x: this.map.grandma.x, y: this.map.grandma.y, w: 1, h: 1 };
    const o = target.object;
    return { x: o.x, y: o.y, w: o.w, h: o.h };
  },

  distanceToRect(px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  },

  inRange(target) {
    return this.distanceToRect(this.player.x, this.player.y - 0.2, this.targetRect(target)) <= CONFIG.INTERACT_RANGE + 0.05;
  },

  /* Closest thing the player can interact with */
  findNearby() {
    let best = null, minDist = Infinity;
    const px = this.player.x, py = this.player.y - 0.2;
    for (const o of this.map.objects) {
      if (!o.type) continue;
      const d = this.distanceToRect(px, py, o);
      if (d < minDist) { minDist = d; best = o; }
    }
    const dGrandma = this.distanceToRect(px, py, this.targetRect(this.grandmaTarget));
    if (dGrandma <= minDist && dGrandma <= CONFIG.INTERACT_RANGE) return this.grandmaTarget;
    if (best && minDist <= CONFIG.INTERACT_RANGE) {
      return { type: 'object', object: best, name: best.name, action: best.action };
    }
    return null;
  },

  targetKey(target) {
    if (!target) return null;
    return target.type === 'grandma' ? 'grandma' : target.object.id;
  },

  interactWithNearby() {
    if (this.nearby) this.interact(this.nearby);
  },

  interact(target) {
    this.path = null;
    this.targetAfterPath = null;
    this.keys.clear();
    this.faceTowards(target);
    if (this.callbacks.onInteract) this.callbacks.onInteract(target);
  },

  faceTowards(target) {
    const r = this.targetRect(target);
    const dx = (r.x + r.w / 2) - this.player.x;
    const dy = (r.y + r.h / 2) - (this.player.y - 0.2);
    if (Math.abs(dx) > Math.abs(dy)) this.player.dir = dx < 0 ? 'left' : 'right';
    else this.player.dir = dy < 0 ? 'up' : 'down';
  },

  /* Walk to a target, then interact */
  goTo(target) {
    if (this.inRange(target)) {
      this.interact(target);
      return;
    }
    const r = this.targetRect(target);
    const goals = [];
    for (let y = r.y - 1; y <= r.y + r.h; y++) {
      for (let x = r.x - 1; x <= r.x + r.w; x++) {
        const inside = x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
        if (!inside && !this.isSolid(x, y)) goals.push({ x, y });
      }
    }
    if (!this.findPath(goals, target)) UI.toast("Impossible d'aller jusque-là.");
  },

  /* Shortest path (breadth-first search on the grid) */
  findPath(goals, target) {
    const W = this.width, H = this.height;
    const sx = Math.floor(this.player.x), sy = Math.floor(this.player.y - 0.15);
    const start = sy * W + sx;
    const goalSet = new Set(goals.map(g => g.y * W + g.x));
    if (!goalSet.size) return false;

    const parent = new Int32Array(W * H).fill(-1);
    const seen = new Uint8Array(W * H);
    const queue = [start];
    seen[start] = 1;
    let found = -1;

    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      if (goalSet.has(c)) { found = c; break; }
      const cx = c % W, cy = (c / W) | 0;
      const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [ox, oy] of neighbours) {
        const nx = cx + ox, ny = cy + oy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (seen[n] || this.solid[n]) continue;
        seen[n] = 1;
        parent[n] = c;
        queue.push(n);
      }
    }
    if (found < 0) return false;

    const points = [];
    let c = found;
    while (c !== -1 && c !== start) {
      points.push({ x: (c % W) + 0.5, y: ((c / W) | 0) + 0.5 });
      c = parent[c];
    }
    points.reverse();
    if (!points.length) points.push({ x: sx + 0.5, y: sy + 0.5 });
    this.path = points;
    this.targetAfterPath = target;
    return true;
  },

  /* ---------- Collisions (keyboard movement) ---------- */
  collides(x, y) {
    const left = x - 0.3, right = x + 0.3, top = y - 0.35, bottom = y - 0.02;
    for (let ty = Math.floor(top); ty <= Math.floor(bottom); ty++) {
      for (let tx = Math.floor(left); tx <= Math.floor(right); tx++) {
        if (this.isSolid(tx, ty)) return true;
      }
    }
    return false;
  },

  move(dx, dy) {
    const p = this.player;
    if (!this.collides(p.x + dx, p.y)) p.x += dx;
    if (!this.collides(p.x, p.y + dy)) p.y += dy;
  },

  /* ---------- Speech bubbles above characters ---------- */
  addBubble(entity, text) {
    this.bubbles = this.bubbles.filter(b => b.entity !== entity);
    this.bubbles.push({ entity, text, until: this.time + 1.6 });
  },

  /* ---------- Game loop ---------- */
  loop(t) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - this.lastTime) / 1000);
    this.lastTime = t;
    this.update(dt);
    this.draw(dt);
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  },

  update(dt) {
    this.time += dt;
    const p = this.player;
    const blocked = UI.isBlocked();
    const { vx, vy } = blocked ? { vx: 0, vy: 0 } : this.keyboardDirection();
    const speed = CONFIG.PLAYER_SPEED * dt;

    if (vx || vy) {
      // Keyboard input cancels any automatic walk
      this.path = null;
      this.targetAfterPath = null;
      const n = Math.hypot(vx, vy);
      this.move((vx / n) * speed, (vy / n) * speed);
      p.walking = true;
      if (Math.abs(vx) > Math.abs(vy)) p.dir = vx < 0 ? 'left' : 'right';
      else p.dir = vy < 0 ? 'up' : 'down';
    } else if (this.path && !blocked) {
      const point = this.path[0];
      const dx = point.x - p.x, dy = point.y - p.y;
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? 'left' : 'right';
      else if (d > 0.001) p.dir = dy < 0 ? 'up' : 'down';
      if (d <= speed) {
        p.x = point.x;
        p.y = point.y;
        this.path.shift();
        if (!this.path.length) {
          this.path = null;
          const target = this.targetAfterPath;
          this.targetAfterPath = null;
          if (target && this.inRange(target)) this.interact(target);
        }
      } else {
        p.x += (dx / d) * speed;
        p.y += (dy / d) * speed;
      }
      p.walking = true;
    } else {
      p.walking = false;
    }
    p.anim = p.walking ? p.anim + dt : 0;

    // Hens wander around
    const area = this.map.henArea;
    for (const h of this.hens) {
      if (h.wait > 0) {
        h.wait -= dt;
        h.walking = false;
        if (h.wait <= 0) {
          h.tx = area.x + 0.5 + Math.random() * (area.w - 1);
          h.ty = area.y + 0.5 + Math.random() * (area.h - 1);
        }
        continue;
      }
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
      if (d < 0.05) {
        h.wait = 0.6 + Math.random() * 2.5;
        continue;
      }
      const v = 1.1 * dt;
      h.x += (dx / d) * Math.min(v, d);
      h.y += (dy / d) * Math.min(v, d);
      if (Math.abs(dx) > 0.01) h.dir = dx < 0 ? 'left' : 'right';
      h.walking = true;
      h.anim += dt;
    }

    this.bubbles = this.bubbles.filter(b => b.until > this.time);
    if (this.marker) {
      this.marker.t += dt;
      if (this.marker.t > 0.6) this.marker = null;
    }

    // Nearby thing → action button
    const nearby = this.findNearby();
    const key = this.targetKey(nearby);
    if (key !== this.nearbyKey) {
      this.nearbyKey = key;
      this.nearby = nearby;
      if (this.callbacks.onNearbyChange) this.callbacks.onNearbyChange(nearby);
    }
  },

  /* ---------- Drawing ---------- */
  draw(dt) {
    const ctx = this.ctx, t = this.t, dpr = this.dpr;
    if (!this.groundLayer) return;

    // Camera: follows the player without leaving the map
    const worldW = this.width * t, worldH = this.height * t;
    let targetX = this.player.x * t - this.cssW / 2;
    let targetY = (this.player.y - 0.5) * t - this.cssH / 2;
    targetX = worldW <= this.cssW ? (worldW - this.cssW) / 2 : Math.max(0, Math.min(worldW - this.cssW, targetX));
    targetY = worldH <= this.cssH ? (worldH - this.cssH) / 2 : Math.max(0, Math.min(worldH - this.cssH, targetY));
    if (this.snapCamera) {
      this.camX = targetX;
      this.camY = targetY;
      this.snapCamera = false;
    } else {
      const k = Math.min(1, dt * 8);
      this.camX += (targetX - this.camX) * k;
      this.camY += (targetY - this.camY) * k;
    }
    const ox = Math.round(this.camX * dpr), oy = Math.round(this.camY * dpr);

    // Background + ground
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2d5a3d';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.groundLayer, -ox, -oy);

    // From here on we draw in world coordinates (CSS px)
    ctx.setTransform(dpr, 0, 0, dpr, -ox, -oy);

    // Destination marker
    if (this.marker) {
      const m = this.marker, a = 1 - m.t / 0.6;
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(m.x * t, m.y * t, (0.2 + m.t * 0.4) * t, (0.1 + m.t * 0.2) * t, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Everything that must be sorted by depth (bottom y)
    const drawables = [];
    for (const o of this.map.objects) {
      if (o.sprite) drawables.push({ y: o.y + o.h, draw: () => this.drawObject(o) });
    }
    drawables.push({ y: this.grandma.y, draw: () => this.drawCharacter('grandma', this.grandma.x, this.grandma.y, 'down', false, 0, true) });
    for (const h of this.hens) drawables.push({ y: h.y, draw: () => this.drawCharacter('hen', h.x, h.y, h.dir, h.walking, h.anim) });
    const p = this.player;
    drawables.push({ y: p.y, draw: () => this.drawCharacter('child', p.x, p.y, p.dir, p.walking, p.anim) });
    drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());

    // Effects attached to map objects (currently the pot's steam).
    for (const o of this.map.objects) {
      if (o.steam) this.drawSteam((o.x + o.w / 2) * t, (o.y + 0.1) * t);
    }

    // Label above the nearby thing
    if (this.nearby && !UI.isBlocked()) {
      const n = this.nearby;
      let lx, ly;
      if (n.type === 'grandma') {
        lx = this.grandma.x * t;
        ly = (this.grandma.y - 1.35) * t;
      } else {
        const o = n.object;
        lx = (o.x + o.w / 2) * t;
        ly = (o.y - (o.above || 0)) * t - 4;
      }
      this.label(n.name, lx, ly + Math.sin(this.time * 5) * 2);
    }

    // Speech bubbles
    for (const b of this.bubbles) {
      const e = b.entity;
      this.label(b.text, e.x * t, (e.y - 0.8) * t);
    }
  },

  drawObject(object) {
    const image = Assets.get('object:' + object.sprite);
    if (!image) return;
    const t = this.t;
    const height = (object.visualHeight ?? (object.h + (object.above || 0))) * t;
    const width = height * image.naturalWidth / image.naturalHeight;
    const centerX = (object.x + object.w / 2) * t;
    const bottomY = (object.visualBottom ?? (object.y + object.h)) * t;
    this.ctx.drawImage(image, centerX - width / 2, bottomY - height, width, height);
  },

  /* Draws a character: your image if available, pixel-art placeholder otherwise */
  drawCharacter(name, x, y, dir, walking, anim, breathing = false) {
    const ctx = this.ctx, t = this.t;

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x * t, y * t, (name === 'hen' ? 0.22 : 0.3) * t, 0.1 * t, 0, 0, Math.PI * 2);
    ctx.fill();

    const conf = ASSETS.characters[name];
    const img = Assets.get('char:' + name);
    if (img && conf) {
      const frames = conf.frames || 1;
      const frame = walking && frames > 1 ? Math.floor(anim * 8) % frames : 0;
      let row = conf.rows ? (conf.rows[dir] ?? 0) : 0;
      let mirror = false;
      if (dir === 'left' && conf.mirrorLeft) {
        row = conf.rows ? (conf.rows.right ?? 0) : 0;
        mirror = true;
      }
      const fw = conf.frameWidth || img.naturalWidth;
      const fh = conf.frameHeight || img.naturalHeight;
      const h = (conf.heightInTiles || 1.2) * t;
      const w = h * fw / fh;
      const bob = breathing ? Math.round(Math.sin(this.time * 3) * this.scale * 0.5) : 0;
      this.drawImage(img, frame * fw, row * fh, fw, fh, x * t - w / 2, y * t - h + bob, w, h, mirror);
      return;
    }

    const def = PixelArt.SPRITES[name];
    let view = (dir === 'left' || dir === 'right') ? 'side' : dir;
    if (!def.views[view]) view = def.views.side ? 'side' : 'down';
    const mirror = dir === 'left' && view === 'side';
    const frame = walking ? Math.floor(anim * 8) % 2 : 0;
    const c = PixelArt.sprite(name, view, frame, this.scale, this.dpr);
    const w = c.width / this.dpr, h = c.height / this.dpr;
    let offset = walking && frame === 1 ? -this.scale : 0;
    if (breathing && Math.floor(this.time * 1.5) % 2 === 1) offset = -this.scale;
    const dx = x * t - w / 2, dy = y * t - h + offset;
    if (mirror) {
      ctx.save();
      ctx.translate(dx + w, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(c, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(c, dx, dy, w, h);
    }
  },

  /* Draws an image: smoothed when shrinking, crisp (pixel art) when enlarging */
  drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh, mirror) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = dw * this.dpr < sw;
    if (mirror) {
      ctx.save();
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.imageSmoothingEnabled = false;
  },

  drawSteam(cx, top) {
    const ctx = this.ctx, t = this.t;
    for (let i = 0; i < 3; i++) {
      const phase = (this.time * 0.5 + i / 3) % 1;
      const x = cx + Math.sin(phase * 6 + i * 2) * 0.15 * t;
      const y = top - phase * 1.1 * t;
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - phase)})`;
      ctx.beginPath();
      ctx.arc(x, y, (0.1 + 0.14 * phase) * t, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  /* Small rounded label with text, centred on (x, bottom y) */
  label(text, x, y) {
    const ctx = this.ctx;
    const size = Math.max(12, Math.min(18, Math.round(this.t * 0.36)));
    ctx.font = `bold ${size}px "Trebuchet MS", system-ui, sans-serif`;
    const width = ctx.measureText(text).width + size * 1.2;
    const height = size * 1.8;
    const gx = x - width / 2, gy = y - height - 6;
    ctx.fillStyle = 'rgba(255,246,230,0.96)';
    ctx.strokeStyle = 'rgba(59,37,22,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const r = height / 2;
    ctx.moveTo(gx + r, gy);
    ctx.lineTo(gx + width - r, gy);
    ctx.arc(gx + width - r, gy + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + 6, gy + height);
    ctx.lineTo(x, gy + height + 6);
    ctx.lineTo(x - 6, gy + height);
    ctx.lineTo(gx + r, gy + height);
    ctx.arc(gx + r, gy + r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b2516';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, gy + height / 2 + 1);
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }
};
