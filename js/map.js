/* =========================================================
   map.js — Layout of the yard and kitchen
   ---------------------------------------------------------
   The map is drawn as text: 1 character = 1 tile.
   Every row must have the same length.

   Ground legend:
     ,  grass            :  dirt path
     .  wooden floor     ~  veranda ("varangue")
     D  door             #  house wall
     f  flower bed       T  fence
     G  gate

   Furniture/decor is placed on top using tile coordinates
   (x = column, y = row, starting at 0).
   Names and messages are player-facing (French).
   ========================================================= */

const MAP = {
  rows: [
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 0
    ',,,,,######################,,,,,', // 1  kitchen back wall
    ',,,,,#....................#,,,,,', // 2
    ',,,,,#....................#,,,,,', // 3
    ',,,,,#....................#,,,,,', // 4
    ',,,,,#....................#,,,,,', // 5
    ',,,,,#....................#,,,,,', // 6
    ',,,,,#....................#,,,,,', // 7
    ',,,,,##########DDD#########,,,,,', // 8  front wall with the door
    ',,,,,~~~~~~~~~~~~~~~~~~~~~~,,,,,', // 9  veranda
    'fffffffffffffff,::,ffffffff,,::,', // 10 flower beds and paths
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,', // 11
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,', // 12
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,', // 13
    ',,,,,,,,,,,,,,,,:::::::::::::::,', // 14
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,', // 15
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,', // 16
    ',,,,,,,,,,,,,,,,::,,,,,,,,,,,::,'  // 17
  ],

  /* Properties of each ground type */
  tiles: {
    ',': { solid: false },
    ':': { solid: false },
    '.': { solid: false },
    '~': { solid: false },
    'D': { solid: false },
    '#': { solid: true },
    'f': { solid: true },
    'T': { solid: true },
    'G': { solid: true }
  },

  /* Furniture and decor
     type: 'station' (holds ingredients), 'pot', 'decor'
     x, y, w, h: position and size of the (blocking) footprint
     above: tiles drawn ABOVE the footprint (tall furniture, trees)
     overhang: extra tiles drawn on the left and right (foliage)
     message: text shown when looking at a decor object */
  objects: [
    { id: 'fridge', type: 'station', name: 'Le frigo', action: 'Ouvrir le frigo', x: 7, y: 4, w: 1, h: 1, above: 2 },
    { id: 'cupboard', type: 'station', name: 'Le placard', action: 'Ouvrir le placard', x: 10, y: 4, w: 3, h: 1, above: 1 },
    { id: 'counter', type: 'station', name: 'Le plan de travail', action: 'Regarder le plan de travail', x: 14, y: 4, w: 3, h: 1, above: 1 },
    { id: 'pot', type: 'pot', name: 'La marmite', action: 'Aller à la marmite', x: 18, y: 4, w: 2, h: 1, above: 1, steam: true },
    { id: 'pantry', type: 'station', name: 'Le garde-manger', action: 'Ouvrir le garde-manger', x: 23, y: 4, w: 2, h: 1, above: 2 },
    { id: 'radio', type: 'radio', name: 'La radio', action: 'Utiliser la radio', x: 14, y: 7, w: 1, h: 1, above: 1, solid: false, sprite: 'radio', visualBottom: 6.82, visualHeight: 0.9 },
    { id: 'table', type: 'decor', name: 'La table', action: 'Regarder', message: "La table de la cuisine. On mangera ici quand le plat sera prêt !", x: 12, y: 7, w: 4, h: 1, above: 1 },

    { id: 'garden', type: 'station', name: 'Le jardin', action: 'Cueillir au jardin', x: 27, y: 5, w: 4, h: 3, above: 0 },
    { id: 'henhouse', type: 'station', name: 'Le poulailler', action: 'Fouiller le poulailler', x: 1, y: 16, w: 8, h: 2, above: 1 }
  ],

  /* Player start position (in tiles, tile center = +0.5) */
  start: { x: 16.5, y: 12.5 },

  /* Tile where grandma stands */
  grandma: { x: 21, y: 6 },

  /* Area where the hens wander */
  henArea: { x: 1, y: 12, w: 8, h: 4 },
  henCount: 3
};
