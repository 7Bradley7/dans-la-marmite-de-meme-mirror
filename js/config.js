/* =========================================================
   config.js — Global settings and image paths
   ---------------------------------------------------------
   Everything you can tweak without touching game logic.

   Character sheets are optional and use the built-in pixel-art
   characters when absent. Gameplay images are shipped in assets/.
   ========================================================= */

const CONFIG = {
  TILE: 16,              // Tile size in "art pixels" (placeholders are 16x16)
  VISIBLE_COLS: 12,      // Minimum number of tiles visible horizontally
  VISIBLE_ROWS: 10,      // Minimum number of tiles visible vertically
  PLAYER_SPEED: 4,       // Movement speed (tiles per second)
  INTERACT_RANGE: 0.9,   // Max distance (in tiles) to search furniture or talk
  TEXT_SPEED: 45,        // Dialogue typing speed (characters per second)
  SAVE_KEY: 'marmite-de-meme.save.v2'
};

/* Available moods for portraits */
const MOODS = ['happy', 'proud', 'surprised', 'angry', 'thinking'];

/* Speaker names shown in dialogues (player-facing, in French) */
const SPEAKER_NAMES = {
  grandma: 'Mémé',
  child: 'Toi',
  elder: 'Toi',                  // phase 2: the player, now a grandpa ("papi")
  grandchild: 'Ta petite-fille', // phase 2: the player's granddaughter
  narrator: ''
};

/* Characters that have a portrait */
const PORTRAIT_CHARACTERS = ['grandma', 'child', 'elder', 'grandchild'];

const ASSETS = {
  /* Whole-map background, aligned to the 32 x 18 collision grid. */
  map: 'assets/images/map/yard-and-kitchen.webp',

  /* Interactive objects drawn over the map background. */
  objects: {
    radio: 'assets/images/objects/radio.png'
  },

  /* Sprites used by the canvas cooking mini-games. */
  minigameSpritesDir: 'assets/images/minigames/sprites/',

  /* Characters: sprite sheets.
     - frameWidth / frameHeight: size of ONE frame, in pixels
     - frames: number of animation frames per row (1 = still image)
     - rows: row index for each direction (0 = first row)
       If you have no "left" row, set mirrorLeft: true and the game
       will flip the "right" row.
     - heightInTiles: on-screen character height, in tiles */
  characters: {
    child: {
      src: 'assets/images/characters/child.png',
      frameWidth: 128, frameHeight: 128, frames: 4,
      rows: { down: 0, left: 1, right: 2, up: 3 },
      mirrorLeft: false, heightInTiles: 1.3
    },
    grandma: {
      src: 'assets/images/characters/grandma.png',
      frameWidth: 128, frameHeight: 128, frames: 4,
      rows: { down: 0, left: 1, right: 2, up: 3 },
      mirrorLeft: false, heightInTiles: 1.35
    },
    hen: {
      src: 'assets/images/characters/hen.png',
      frameWidth: 96, frameHeight: 108, frames: 2,
      rows: { down: 0, left: 1, right: 1, up: 2 },
      mirrorLeft: true, heightInTiles: 0.75
    }
  },

  /* Folders with automatic file names:
     - ingredients: assets/images/ingredients/<id>.png      (e.g. sausage.png)
     - portraits:   assets/images/portraits/<who>-<mood>.png (e.g. grandma-happy.png)
                    who = grandma, child, elder (phase 2 player, now a grandpa) or grandchild (his granddaughter)
     - dishes:      assets/images/dishes/<recipe-id>.png    (e.g. rougail-saucisse.png) */
  ingredientsDir: 'assets/images/ingredients/',
  portraitsDir: 'assets/images/portraits/',
  dishesDir: 'assets/images/dishes/',

  /* Full-screen illustrations */
  scenes: {
    title: 'assets/images/scenes/title.webp',
    arrival: 'assets/images/scenes/arrival.webp',
    yearsLater: 'assets/images/scenes/years-later.webp'
  }
};
