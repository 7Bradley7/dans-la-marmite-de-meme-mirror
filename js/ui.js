/* =========================================================
   ui.js — Interface: screens, modals, dialogue, portraits
   ========================================================= */

/* Shortcut to select an element */
const $ = (selector) => document.querySelector(selector);

/* Escapes text before inserting it as HTML */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* =========================================================
   UI: screens, modals and toasts
   ========================================================= */
const UI = {
  currentScreen: null,
  modal: null,
  onClose: null,
  toastTimer: null,

  init() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.modal && this.modal.dataset.closable === '1' && !Dialogue.active) {
        e.preventDefault();
        this.closeModal();
      }
    });
  },

  show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    this.currentScreen = id;
    const screen = document.getElementById(id);
    if (screen) screen.scrollTop = 0;
  },

  /* True when a dialogue or a modal blocks the game */
  isBlocked() {
    return Dialogue.active || !!this.modal;
  },

  setProgress(fraction) {
    const bar = $('#loading-bar');
    if (bar) bar.style.width = Math.round(fraction * 100) + '%';
  },

  /* Opens a modal.
     content: HTML string or element
     buttons: [{ label, style: 'primary'|'secondary'|'danger', action }] */
  openModal({ title = '', content = '', buttons = [], closable = true, column = false, onClose = null }) {
    this.closeModal(true);

    const overlay = document.createElement('div');
    overlay.id = 'modal-overlay';
    overlay.dataset.closable = closable ? '1' : '0';

    const box = document.createElement('div');
    box.className = 'modal';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');

    if (closable) {
      const cross = document.createElement('button');
      cross.className = 'modal-close';
      cross.setAttribute('aria-label', 'Fermer');
      cross.textContent = '✕';
      cross.addEventListener('click', () => this.closeModal());
      box.appendChild(cross);
    }

    if (title) {
      const h = document.createElement('h2');
      h.textContent = title;
      box.appendChild(h);
    }

    const body = document.createElement('div');
    if (typeof content === 'string') body.innerHTML = content;
    else if (content) body.appendChild(content);
    box.appendChild(body);

    if (buttons.length) {
      const actions = document.createElement('div');
      actions.className = 'modal-actions' + (column ? ' column' : '');
      buttons.forEach(b => {
        const btn = document.createElement('button');
        btn.className = 'btn' + (b.style ? ' btn-' + b.style : '');
        btn.textContent = b.label;
        btn.addEventListener('click', () => {
          this.closeModal(!!b.action);
          if (b.action) b.action();
        });
        actions.appendChild(btn);
      });
      box.appendChild(actions);
    }

    overlay.addEventListener('pointerdown', (e) => {
      if (e.target === overlay && closable) this.closeModal();
    });

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    this.modal = overlay;
    this.onClose = onClose;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  },

  /* silent = true: do not call onClose */
  closeModal(silent = false) {
    if (!this.modal) return;
    this.modal.remove();
    this.modal = null;
    const cb = this.onClose;
    this.onClose = null;
    if (!silent && cb) cb();
  },

  /* Confirmation modal (replaces the browser's confirm()) */
  confirm(title, text, okLabel, onOk) {
    this.openModal({
      title,
      content: `<p>${escapeHtml(text)}</p>`,
      buttons: [
        { label: 'Annuler' },
        { label: okLabel, style: 'primary', action: onOk }
      ]
    });
  },

  toast(text, duration = 2600) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('visible'), duration);
  }
};

/* =========================================================
   Portraits: complete PNG set, with SVG only as a safety fallback
   ========================================================= */
const Portraits = {
  create(who, mood = 'happy') {
    const div = document.createElement('div');
    div.className = 'portrait portrait-' + who;
    const img = Assets.get(`portrait:${who}-${mood}`) || Assets.get(`portrait:${who}-happy`);
    if (img) {
      const i = document.createElement('img');
      i.src = img.src;
      i.alt = '';
      div.appendChild(i);
    } else {
      div.innerHTML = this.svg(who, mood);
    }
    return div;
  },

  /* Look of each character's placeholder portrait.
     hairStyle: 'bun' (grandma), 'short' (grandpa), 'boy', 'puffs' (girl with two hair puffs)
     elder = the player in phase 2 (now a grandpa), grandchild = his granddaughter. */
  STYLES: {
    grandma:    { hairStyle: 'bun',   glasses: true,  earrings: true,  mustache: false, dress: true,  skin: '#9a6240', skinShade: '#7f4f33', hair: '#ece7de', background: '#fde2b8', clothes: '#d9418f', stripe: '#fff3b0' },
    elder:      { hairStyle: 'short', glasses: true,  earrings: false, mustache: true,  dress: false, skin: '#b97a50', skinShade: '#9c6542', hair: '#d7d2c8', background: '#d6f0d0', clothes: '#1fa39a', stripe: '#f2b134' },
    child:      { hairStyle: 'boy',   glasses: false, earrings: false, mustache: false, dress: false, skin: '#b97a50', skinShade: '#9c6542', hair: '#2b1d14', background: '#cdeee9', clothes: '#f2b134', stripe: '#d64933' },
    grandchild: { hairStyle: 'puffs', glasses: false, earrings: true,  mustache: false, dress: true,  skin: '#8f5a3a', skinShade: '#744629', hair: '#1c120c', background: '#fde7d0', clothes: '#e05daf', stripe: '#ffffff' }
  },

  svg(who, mood) {
    const style = this.STYLES[who] || this.STYLES.child;
    const { skin, skinShade, hair, background, clothes } = style;
    const LINE = 'fill="none" stroke="#1a1a1a" stroke-width="2.6" stroke-linecap="round"';
    const xL = 39, xR = 61, yE = 50;

    let eyes;
    if (mood === 'proud') {
      eyes = `<path d="M${xL - 5} ${yE + 1} Q${xL} ${yE - 5} ${xL + 5} ${yE + 1}" ${LINE}/>
              <path d="M${xR - 5} ${yE + 1} Q${xR} ${yE - 5} ${xR + 5} ${yE + 1}" ${LINE}/>`;
    } else if (mood === 'surprised') {
      eyes = `<circle cx="${xL}" cy="${yE}" r="4.4" fill="#1a1a1a"/><circle cx="${xR}" cy="${yE}" r="4.4" fill="#1a1a1a"/>
              <circle cx="${xL + 1.4}" cy="${yE - 1.4}" r="1.4" fill="#fff"/><circle cx="${xR + 1.4}" cy="${yE - 1.4}" r="1.4" fill="#fff"/>`;
    } else {
      eyes = `<ellipse cx="${xL}" cy="${yE}" rx="2.9" ry="3.7" fill="#1a1a1a"/><ellipse cx="${xR}" cy="${yE}" rx="2.9" ry="3.7" fill="#1a1a1a"/>
              <circle cx="${xL + 1}" cy="${yE - 1.3}" r="1" fill="#fff"/><circle cx="${xR + 1}" cy="${yE - 1.3}" r="1" fill="#fff"/>`;
    }

    let brows = '';
    if (mood === 'angry') {
      brows = `<path d="M${xL - 6} ${yE - 10} L${xL + 5} ${yE - 6}" ${LINE}/><path d="M${xR + 6} ${yE - 10} L${xR - 5} ${yE - 6}" ${LINE}/>`;
    } else if (mood === 'thinking') {
      brows = `<path d="M${xL - 5} ${yE - 8} Q${xL} ${yE - 11} ${xL + 5} ${yE - 8}" ${LINE}/><path d="M${xR - 5} ${yE - 11} L${xR + 5} ${yE - 9}" ${LINE}/>`;
    } else if (mood === 'surprised') {
      brows = `<path d="M${xL - 5} ${yE - 10} Q${xL} ${yE - 14} ${xL + 5} ${yE - 10}" ${LINE}/><path d="M${xR - 5} ${yE - 10} Q${xR} ${yE - 14} ${xR + 5} ${yE - 10}" ${LINE}/>`;
    }

    let mouth;
    if (mood === 'proud') mouth = `<path d="M40 63 Q50 77 60 63 Z" fill="#7a2e22"/><path d="M44 64 Q50 66 56 64" fill="#fff"/>`;
    else if (mood === 'surprised') mouth = `<ellipse cx="50" cy="67" rx="4" ry="5" fill="#7a2e22"/>`;
    else if (mood === 'angry') mouth = `<path d="M42 69 Q50 63 58 69" ${LINE}/>`;
    else if (mood === 'thinking') mouth = `<path d="M43 67 L57 65" ${LINE}/>`;
    else mouth = `<path d="M41 64 Q50 72 59 64" ${LINE}/>`;

    // Hair drawn behind the head (bun, puffs) and on top of it (cap)
    let hairBack = '';
    if (style.hairStyle === 'bun') hairBack = `<circle cx="50" cy="22" r="11" fill="${hair}"/><circle cx="50" cy="22" r="11" fill="none" stroke="#cfc8bb" stroke-width="1.5"/>`;
    if (style.hairStyle === 'puffs') hairBack = `<circle cx="24" cy="30" r="12" fill="${hair}"/><circle cx="76" cy="30" r="12" fill="${hair}"/><circle cx="31" cy="34" r="3.5" fill="#f2b134"/><circle cx="69" cy="34" r="3.5" fill="#f2b134"/>`;
    const hairCaps = {
      bun: `<path d="M25 48 Q24 25 50 25 Q76 25 75 48 Q70 34 50 33 Q30 34 25 48Z" fill="${hair}"/>`,
      short: `<path d="M25 46 Q26 28 50 28 Q74 28 75 46 Q72 38 64 36 Q50 40 36 36 Q28 38 25 46Z" fill="${hair}"/>`,
      boy: `<path d="M24 50 Q20 20 50 20 Q80 20 76 50 Q74 36 64 32 Q56 38 46 33 Q34 34 24 50Z" fill="${hair}"/>`,
      puffs: `<path d="M25 47 Q24 24 50 24 Q76 24 75 47 Q70 33 50 32 Q30 33 25 47Z" fill="${hair}"/>`
    };
    const hairCap = hairCaps[style.hairStyle] || hairCaps.boy;
    const glasses = style.glasses
      ? `<g fill="none" stroke="#5a3a1e" stroke-width="2"><circle cx="${xL}" cy="${yE}" r="8"/><circle cx="${xR}" cy="${yE}" r="8"/><path d="M${xL + 8} ${yE} L${xR - 8} ${yE}"/></g>`
      : '';
    const earrings = style.earrings ? `<circle cx="25" cy="61" r="2.6" fill="#f2b134"/><circle cx="75" cy="61" r="2.6" fill="#f2b134"/>` : '';
    const mustache = style.mustache ? `<path d="M39 61 Q44 57 50 60 Q56 57 61 61 Q56 64 50 62 Q44 64 39 61Z" fill="${hair}"/>` : '';
    const pattern = style.dress
      ? `<circle cx="28" cy="92" r="3" fill="${style.stripe}"/><circle cx="44" cy="96" r="3" fill="${style.stripe}"/><circle cx="62" cy="91" r="3" fill="${style.stripe}"/><circle cx="76" cy="97" r="3" fill="${style.stripe}"/>`
      : `<rect x="16" y="90" width="68" height="4" fill="${style.stripe}" opacity=".8"/>`;

    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="100" height="100" fill="${background}"/>
      <path d="M12 100 Q14 80 50 78 Q86 80 88 100Z" fill="${clothes}"/>
      ${pattern}
      <rect x="43" y="66" width="14" height="14" fill="${skinShade}"/>
      ${hairBack}
      <ellipse cx="25" cy="54" rx="4" ry="6" fill="${skin}"/>
      <ellipse cx="75" cy="54" rx="4" ry="6" fill="${skin}"/>
      <ellipse cx="50" cy="52" rx="25" ry="26" fill="${skin}"/>
      ${hairCap}
      ${earrings}
      <circle cx="33" cy="61" r="4.5" fill="#e07a5f" opacity=".35"/>
      <circle cx="67" cy="61" r="4.5" fill="#e07a5f" opacity=".35"/>
      ${brows}
      ${eyes}
      ${glasses}
      <path d="M50 54 Q53 59 49 60" fill="none" stroke="${skinShade}" stroke-width="1.8" stroke-linecap="round"/>
      ${mouth}
      ${mustache}
    </svg>`;
  }
};

/* =========================================================
   Dialogue: text typed letter by letter.
   Tap / click / Space / Enter: show everything, then
   move on to the next line.

   A line can also have:
     choices: [{ text, onPick(choice), then: [lines] }]
       → answer buttons; "then" lines are played right after
     onShow(): called when the line appears
   ========================================================= */
const Dialogue = {
  active: false,
  lines: [],
  index: 0,
  text: '',
  timer: null,
  onDone: null,
  startedAt: 0,

  init() {
    this.el = $('#dialogue');
    this.elPortrait = this.el.querySelector('.dialogue-portrait');
    this.elName = this.el.querySelector('.dialogue-name');
    this.elText = this.el.querySelector('.dialogue-text');
    this.elChoices = this.el.querySelector('.dialogue-choices');
    this.elSkip = this.el.querySelector('.dialogue-skip');
    this.el.addEventListener('click', () => this.advance());
    this.elSkip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.skip();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit && this.hasChoices()) {
        e.preventDefault();
        const button = this.elChoices.querySelectorAll('button')[Number(digit[2]) - 1];
        if (button) button.click();
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) this.advance();
      }
    });
  },

  /* Plays a list of lines, then calls onDone */
  play(lines, onDone) {
    if (!lines || !lines.length) {
      if (onDone) onDone();
      return;
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.lines = lines.slice(); // copy: answers may insert lines
    this.index = 0;
    this.onDone = onDone || null;
    this.active = true;
    this.startedAt = performance.now();
    this.el.classList.remove('hidden');
    this.showLine();
  },

  showLine() {
    const line = this.lines[this.index];
    const who = line.who || 'narrator';
    this.el.classList.toggle('narrator', who === 'narrator');
    this.elName.textContent = SPEAKER_NAMES[who] || '';
    this.elPortrait.innerHTML = '';
    if (who !== 'narrator') this.elPortrait.appendChild(Portraits.create(who, line.mood || 'happy'));
    this.elChoices.innerHTML = '';
    this.elChoices.classList.add('hidden');
    this.el.classList.toggle('with-choices', !!line.choices);
    if (line.onShow) line.onShow();

    this.text = line.text;
    this.elText.textContent = '';
    clearInterval(this.timer);
    let n = 0;
    this.timer = setInterval(() => {
      n++;
      this.elText.textContent = this.text.slice(0, n);
      if (n >= this.text.length) {
        clearInterval(this.timer);
        this.timer = null;
        this.showChoices();
      }
    }, 1000 / CONFIG.TEXT_SPEED);
  },

  hasChoices() {
    const line = this.lines[this.index];
    return !!(this.active && line && line.choices);
  },

  /* Shows the answer buttons of the current line */
  showChoices() {
    const line = this.lines[this.index];
    if (!line || !line.choices) return;
    this.elChoices.innerHTML = '';
    line.choices.forEach((choice, i) => {
      const b = document.createElement('button');
      b.className = 'dialogue-choice';
      b.innerHTML = `<span class="choice-key">${i + 1}</span> ${escapeHtml(choice.text)}`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.pick(choice);
      });
      this.elChoices.appendChild(b);
    });
    this.elChoices.classList.remove('hidden');
  },

  pick(choice) {
    if (choice.onPick) choice.onPick(choice);
    if (choice.then && choice.then.length) this.lines.splice(this.index + 1, 0, ...choice.then);
    this.startedAt = performance.now();
    this.index++;
    if (this.index >= this.lines.length) {
      this.finish();
      return;
    }
    this.showLine();
  },

  advance() {
    if (!this.active) return;
    if (performance.now() - this.startedAt < 250) return; // avoids skipping a line by accident
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.elText.textContent = this.text;
      this.showChoices();
      return;
    }
    if (this.hasChoices()) return; // an answer must be picked
    this.index++;
    if (this.index >= this.lines.length) {
      this.finish();
      return;
    }
    this.showLine();
  },

  /* Ends the whole sequence while preserving progression side effects. */
  skip() {
    if (!this.active) return;
    for (let i = this.index + 1; i < this.lines.length; i++) {
      const line = this.lines[i];
      if (line.onShow) line.onShow();
    }
    this.finish();
  },

  finish() {
    clearInterval(this.timer);
    this.timer = null;
    this.active = false;
    this.el.classList.add('hidden');
    this.el.classList.remove('with-choices');
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  }
};

/* =========================================================
   Full-screen scenes (title, arrival at grandma's).
   Every scene must use a real image from assets/images/scenes/.
   ========================================================= */
const Scenes = {
  apply() {
    document.querySelectorAll('[data-scene]').forEach((el) => {
      const img = Assets.get('scene:' + el.dataset.scene);
      el.innerHTML = img ? `<img src="${img.src}" alt="">` : '';
    });
  }
};
