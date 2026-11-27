/* =========================================================
   recipes.js — Recipes
   ---------------------------------------------------------
   To add a recipe: copy the rougail saucisse block into
   RECIPES and change the values. Recipes unlock in the
   order of the array.

   Player-facing text is in French. Cultural notes are kept
   deliberately general: fill "familyStory" with YOUR own
   memories, and check the recipes with your families.
   ========================================================= */

/* ---------- Recipes ----------
   locations: where each ingredient is found in the yard/kitchen.
     Keys are object ids defined in map.js.
   decoys: ingredients that do NOT belong in the recipe, with
     grandma's reaction if the player brings them.
   ingredients[].step: increment used by the +/- buttons in phase 2
     (e.g. 50 for grams). Defaults to 1.
   steps[].minigame: mini-game type (see minigames.js),
   steps[].params: difficulty settings for that mini-game. */
const RECIPES = [
  {
    id: 'rougail-saucisse',
    name: 'Rougail saucisse',
    servings: 4,
    duration: 'environ 1 h',
    summary: 'Des saucisses créoles, fraîches ou fumées, dorées puis mijotées avec tomates, oignons et aromates.',

    /* What grandma says to introduce the dish */
    intro: [
      { who: 'grandma', mood: 'happy', text: "Aujourd'hui, on commence par un grand classique : le rougail saucisse !" },
      { who: 'grandma', mood: 'thinking', text: "Chez nous, « rougail », ça veut dire deux choses : un plat qui mijote comme celui-là, et aussi des petits condiments pimentés, comme le rougail tomate." },
      { who: 'grandma', mood: 'happy', text: "On le mange avec du riz et des grains. Et chaque famille a sa façon de le faire !" },
      { who: 'grandma', mood: 'proud', text: "Va me chercher les ingrédients dans la cuisine et dans la cour. Ta liste est en haut à gauche. Et fais attention : tout ne va pas dans le rougail !" },
      { who: 'child', mood: 'happy', text: "J'y vais, mémé !" }
    ],

    /* Recipe book text */
    about: [
      "Le rougail saucisse fait partie des plats les plus connus de La Réunion.",
      "À La Réunion, le mot « rougail » désigne à la fois des plats mijotés en sauce tomate, comme celui-ci, et des condiments pimentés servis à côté (rougail tomate, rougail mangue…).",
      "On le sert le plus souvent avec du riz blanc et des grains (lentilles, haricots…). Les recettes varient d'une famille à l'autre."
    ],
    familyStory: '', // ← To be written by you (a memory, a tip from your grandparents…)

    ingredients: [
      { id: 'sausage', quantity: 4, unit: '' },
      { id: 'onion', quantity: 2, unit: '' },
      { id: 'tomato', quantity: 4, unit: '', note: 'mûres' },
      { id: 'garlic', quantity: 2, unit: 'gousses', note: 'selon la recette familiale' },
      { id: 'ginger', quantity: 1, unit: 'petit morceau' },
      { id: 'chili', quantity: 1, unit: '', note: 'à ajuster à son goût' },
      { id: 'thyme', quantity: 1, unit: 'branche', note: 'variante familiale' },
      { id: 'oil', quantity: 1, unit: 'c. à soupe' },
      { id: 'salt', quantity: 1, unit: 'pincée', note: 'goûter avant de saler' }
    ],

    decoys: {
      turmeric: "Pas dans la marmite de mémé aujourd’hui ! Mais certaines familles mettent aussi un peu de safran péi dans leur rougail saucisses.",
      vanilla: "La vanille ? Elle sent bon, mais ça, c'est pour les desserts !",
      banana: "Une banane ? Tu peux la manger au goûter, mais elle ne va pas dans la marmite !",
      sugar: "Du sucre dans le rougail ? Oh là là, non !",
      rice: "Le riz, on le cuit à part, dans une autre marmite. Pas avec les saucisses !",
      egg: "Des œufs ? Pas dans le rougail saucisse ! Laisse-les aux poules pour l'instant."
    },

    locations: {
      fridge: ['sausage'],
      cupboard: ['oil', 'salt', 'pepper', 'turmeric', 'rice'],
      pantry: ['onion', 'garlic', 'sugar', 'vanilla'],
      counter: ['tomato', 'ginger', 'banana'],
      garden: ['chili', 'thyme'],
      henhouse: ['egg']
    },

    /* Cooking steps, in order.
       minigame: boil, cut, pound, pour, flip, stir, timing, simmer
       gesture / wrongGestures: used in phase 2, when the player explains
       each gesture to their grandchild (one right answer, two wrong ones). */
    steps: [
      {
        id: 'blanch', title: 'Blanchir les saucisses', minigame: 'boil',
        text: "Faire blanchir les saucisses 10 minutes pour réduire un peu le sel et le gras, puis les égoutter.",
        gesture: "Mets les saucisses dans une casserole d'eau, fais bouillir une dizaine de minutes, puis égoutte-les.",
        wrongGestures: ["Fais-les griller directement sur le feu, sans eau.", "Laisse-les tremper dans l'eau froide toute la nuit."]
      },
      {
        id: 'cut-sausages', title: 'Couper les saucisses', minigame: 'cut', params: { food: 'sausage', cuts: 5 },
        text: 'Couper les saucisses choisies en tronçons de 2 à 3 cm.',
        gesture: "Tiens bien la saucisse et coupe des rondelles régulières, le couteau bien droit.",
        wrongGestures: ["Écrase-les avec le plat du couteau.", "Coupe-les seulement en deux, dans la longueur."]
      },
      {
        id: 'onions', title: 'Émincer les oignons', minigame: 'cut', params: { food: 'onion', cuts: 4 },
        text: 'Éplucher et émincer les oignons.',
        gesture: "Épluche les oignons, coupe-les en deux puis en fines lamelles.",
        wrongGestures: ["Mets les oignons entiers, avec la peau.", "Râpe les oignons comme du fromage."]
      },
      {
        id: 'tomatoes', title: 'Couper les tomates', minigame: 'cut', params: { food: 'tomato', cuts: 4 },
        text: 'Couper les tomates en petits morceaux.',
        gesture: "Coupe les tomates en petits morceaux.",
        wrongGestures: ["Mets les tomates entières dans la marmite.", "Garde seulement la peau des tomates."]
      },
      {
        id: 'pound', title: 'Piler ail et gingembre', minigame: 'pound',
        text: "Écraser l'ail et le gingembre au pilon avec une pincée de sel.",
        gesture: "Mets l'ail, le gingembre et une pincée de sel dans le pilon, et écrase bien jusqu'à faire une pâte.",
        wrongGestures: ["Mets l'ail entier dans la marmite, sans l'éplucher.", "Tape une seule fois, tout doucement."]
      },
      {
        id: 'oil', title: "Mettre l'huile", minigame: 'pour',
        text: "Verser l'huile dans la marmite et la faire chauffer.",
        gesture: "Verse environ deux cuillères d'huile dans la marmite et fais-la chauffer.",
        wrongGestures: ["Remplis la marmite d'huile jusqu'en haut.", "Mets l'huile à la toute fin, sur le plat."]
      },
      {
        id: 'brown', title: 'Faire dorer les saucisses', minigame: 'flip',
        text: 'Faire roussir les morceaux de saucisse de tous les côtés dans très peu d’huile.',
        gesture: "Fais dorer les rondelles et retourne-les quand elles sont bien dorées.",
        wrongGestures: ["Ne les touche jamais, même si ça brûle.", "Retire-les dès qu'elles touchent la marmite."]
      },
      {
        id: 'onions-in-pot', title: 'Ajouter oignons et pilé', minigame: 'stir',
        text: "Ajouter les oignons et le mélange ail-gingembre, puis bien mélanger.",
        gesture: "Ajoute les oignons et le pilé, puis mélange bien avec la cuillère en bois.",
        wrongGestures: ["Ajoute-les sans mélanger et ferme le couvercle.", "Mélange avec les doigts, directement dans la marmite chaude."]
      },
      {
        id: 'tomatoes-in-pot', title: 'Tomates, thym et piment', minigame: 'timing', params: { items: ['tomato', 'thyme', 'chili'] },
        text: 'Ajouter les tomates, le thym et le piment.',
        gesture: "Ajoute les tomates, puis le thym et le piment, et mélange.",
        wrongGestures: ["Garde les tomates pour la toute fin, après la cuisson.", "Mets le piment dans le riz plutôt que dans la marmite."]
      },
      {
        id: 'simmer', title: 'Laisser mijoter', minigame: 'simmer',
        text: 'Laisser mijoter 20 à 30 minutes : la sauce doit être courte, bien rouge et épaisse, sans ajouter d’eau.',
        gesture: "Laisse mijoter à feu doux et remue de temps en temps pour que ça n'attache pas.",
        wrongGestures: ["Mets le feu au maximum pour aller plus vite.", "Laisse cuire sans jamais remuer."]
      }
    ],

    /* Phase 2: questions the grandchild asks the player.
       stage: 'ingredients', 'steps', 'gestures' or 'transmit' (asked when that stage starts).
       Exactly one choice is correct; "reaction" is the grandchild's answer. */
    questions: [
      {
        stage: 'ingredients', text: "Papi, pourquoi on met du gingembre ?",
        choices: [
          { text: 'Pour donner du goût et un peu de piquant.', correct: true, reaction: "Ah d'accord ! C'est vrai que ça sent fort." },
          { text: 'Pour que ce soit sucré.', correct: false, reaction: "Sucré ? Hmm… je ne crois pas, papi." },
          { text: 'Pour faire joli.', correct: false, reaction: "Pourtant on ne le voit même plus une fois pilé !" }
        ]
      },
      {
        stage: 'steps', text: "Pourquoi on fait bouillir les saucisses avant de les cuire ?",
        choices: [
          { text: 'Pour enlever une partie du sel et du gras.', correct: true, reaction: "Ah, c'est malin ! Comme ça c'est moins salé." },
          { text: 'Pour les rendre plus grosses.', correct: false, reaction: "Plus grosses ? Elles n'ont pas l'air d'avoir grossi…" },
          { text: "Pour qu'elles changent de couleur.", correct: false, reaction: "Ah bon ? Elles ont la même couleur, pourtant." }
        ]
      },
      {
        stage: 'gestures', text: "Papi, c'est grave si ça attache au fond de la marmite ?",
        choices: [
          { text: "Oui, alors on remue de temps en temps, à feu doux.", correct: true, reaction: "D'accord, je surveillerai la marmite !" },
          { text: "Non, c'est meilleur quand c'est brûlé.", correct: false, reaction: "Brûlé ? Beurk, ça m'étonnerait…" },
          { text: "Il faut mettre le feu au maximum.", correct: false, reaction: "Au maximum ? Ça va tout brûler, non ?" }
        ]
      },
      {
        stage: 'transmit', text: "Et on le mange avec quoi, le rougail ?",
        choices: [
          { text: 'Avec du riz blanc et des grains.', correct: true, reaction: "Miam ! J'adore les grains." },
          { text: 'Avec de la confiture.', correct: false, reaction: "De la confiture ? Papi, tu me fais une blague !" },
          { text: 'Tout seul, sans rien.', correct: false, reaction: "Sans riz ? Ça va me manquer…" }
        ]
      }
    ],

    /* What grandma says when tasting, by number of stars (1, 2 or 3) */
    verdicts: {
      3: "Mmm… Ça, c'est un vrai rougail ! Tu cuisines déjà comme ta mémé.",
      2: "Il est bon, ton rougail ! Encore un peu d'entraînement et il sera parfait.",
      1: "On va dire que c'est un début ! Le principal, c'est d'avoir cuisiné ensemble."
    },

    serving: 'Servir chaud avec du riz blanc, des grains et un rougail en accompagnement.',

    /* Grandma's tips when the player talks to her during gathering */
    tips: [
      "Les saucisses, on les garde au frais.",
      "Le piment et le thym poussent dans le jardin, dans la cour, à droite de la case.",
      "Ouvre bien l'œil : tout ce que tu trouves ne va pas dans le rougail !"
    ]
  },
  /* ===================================================== */
  {
    id: 'rougail-tomate',
    name: 'Rougail tomate',
    servings: 4,
    duration: 'environ 15 min',
    summary: 'Un condiment cru de tomate, d’oignon et de piment, qui accompagne le cari et le riz.',

    intro: [
      { who: 'grandma', mood: 'happy', text: "Le rougail saucisse, c'est fait ! Mais il lui manque quelque chose à côté…" },
      { who: 'grandma', mood: 'thinking', text: "Aujourd'hui, on fait un rougail tomate. Celui-là, c'est un condiment : on le met à côté, pour relever le plat." },
      { who: 'grandma', mood: 'proud', text: "Pas de cuisson, mais il faut des tomates bien fermes et de bons yeux pour ne pas se tromper d'ingrédients !" },
      { who: 'child', mood: 'happy', text: "C'est parti, mémé !" }
    ],

    about: [
      "À La Réunion, le rougail tomate est un condiment : il accompagne le cari ou le rougail, avec le riz.",
      "Dans la recette de mémé : tomate, oignon, piment pilé, sel et un petit filet d’huile. Aucun gingembre. Le combava existe en variante, mais n’est pas imposé."
    ],
    familyStory: '',

    ingredients: [
      { id: 'tomato', quantity: 4, unit: '', note: 'mûres mais fermes' },
      { id: 'onion', quantity: 1, unit: '', note: 'haché très finement' },
      { id: 'chili', quantity: 1, unit: '', note: 'selon le goût' },
      { id: 'salt', quantity: 1, unit: 'pincée' },
      { id: 'oil', quantity: 1, unit: 'c. à café', note: 'un filet' }
    ],

    decoys: {
      sausage: "Des saucisses ? Non, le rougail tomate, c'est le condiment qu'on met à côté !",
      ginger: "Pas de gingembre dans la recette de mémé ! Dans certaines familles, c’est une variante, mais ici on reste sur tomate, oignon et piment.",
      sugar: "Du sucre ? Non, le rougail tomate, c'est salé et pimenté.",
      turmeric: "Le safran, c'est pour le cari. Pas pour le rougail tomate !",
      banana: "Une banane ? Garde-la pour le goûter !",
      egg: "Des œufs ? Pas dans un rougail tomate !",
      vanilla: "La vanille ? Oh non, ça c'est pour les desserts !",
      thyme: "Le thym, garde-le pour les plats qui mijotent. Ici, on reste simple."
    },

    locations: {
      fridge: ['sausage'],
      cupboard: ['salt', 'oil', 'turmeric'],
      pantry: ['onion', 'sugar', 'vanilla'],
      counter: ['tomato', 'ginger', 'banana'],
      garden: ['chili', 'thyme'],
      henhouse: ['egg']
    },

    steps: [
      {
        id: 'dice-tomatoes', title: 'Couper les tomates en dés', minigame: 'cut', params: { food: 'tomato', cuts: 5 },
        text: 'Couper les tomates en tout petits dés.',
        gesture: "Coupe les tomates en tout petits dés, bien réguliers.",
        wrongGestures: ["Écrase les tomates avec la main.", "Laisse les tomates entières."]
      },
      {
        id: 'chop-onion', title: "Hacher l'oignon", minigame: 'cut', params: { food: 'onion', cuts: 5 },
        text: "Éplucher et hacher l'oignon très finement.",
        gesture: "Épluche l'oignon et hache-le très finement.",
        wrongGestures: ["Coupe l'oignon en deux et mets-le tel quel.", "Garde la peau de l'oignon, c'est plus joli."]
      },
      {
        id: 'pound-chili', title: 'Piler le piment', minigame: 'pound', params: { chunkColors: ['#d62828', '#d9b26f'], paste: '#d9533f' },
        text: 'Écraser le piment et le sel au pilon, sans gingembre.',
        gesture: "Écrase le piment et le sel au pilon. Pas de gingembre pour notre rougail tomate !",
        wrongGestures: ["Mets le piment entier, sans l'écraser.", "Fais bouillir le piment pendant une heure."]
      },
      {
        id: 'mix', title: 'Mélanger dans un bol', minigame: 'stir', params: { cold: true, turns: 3, colors: ['#e05a43', '#c9432f'], bitColors: ['#e63946', '#f3e3c3', '#b5121b'] },
        text: 'Mélanger les tomates, l\'oignon et le piment pilé dans un bol avec un filet d’huile, sans cuire.',
        gesture: "Mélange les tomates, l’oignon et le pilé avec une petite cuillère d’huile, sans faire cuire.",
        wrongGestures: ["Fais cuire le tout à gros bouillons.", "Laisse tout séparé, sans mélanger."]
      }
    ],

    questions: [
      {
        stage: 'ingredients', text: "Papi, on fait cuire le rougail tomate ?",
        choices: [
          { text: 'Non, en général on le prépare à cru.', correct: true, reaction: "Ah, c'est rapide alors !" },
          { text: 'Oui, pendant deux heures.', correct: false, reaction: "Deux heures ? Mais ce sera de la soupe !" },
          { text: 'Oui, au four.', correct: false, reaction: "Au four ? Bizarre…" }
        ]
      },
      {
        stage: 'steps', text: "Pourquoi on coupe les tomates en tout petits morceaux ?",
        choices: [
          { text: "Pour que ça fasse un condiment fin, qu'on met à côté du plat.", correct: true, reaction: "D'accord ! Comme une petite sauce." },
          { text: 'Pour que ce soit plus sucré.', correct: false, reaction: "Plus sucré ? Je ne crois pas, papi…" },
          { text: 'Pour en manger moins.', correct: false, reaction: "Hein ? Moi j'en veux beaucoup !" }
        ]
      },
      {
        stage: 'gestures', text: "Papi, ça pique, le piment ?",
        choices: [
          { text: 'Oui, alors on en met selon le goût de chacun.', correct: true, reaction: "Alors un tout petit peu pour moi !" },
          { text: 'Non, jamais.', correct: false, reaction: "Pourtant tes yeux pleurent quand tu le coupes…" },
          { text: 'Seulement le matin.', correct: false, reaction: "Hihi, tu me fais marcher !" }
        ]
      },
      {
        stage: 'transmit', text: "Et on le mange comment, le rougail tomate ?",
        choices: [
          { text: 'À côté du plat, avec le riz et le cari.', correct: true, reaction: "Miam, avec le cari !" },
          { text: 'Tout seul à la cuillère, comme un dessert.', correct: false, reaction: "Un dessert qui pique ? Non merci !" },
          { text: 'Dans le café.', correct: false, reaction: "Beurk, papi !" }
        ]
      }
    ],

    verdicts: {
      3: "Ça, c'est un rougail qui réveille ! Bravo, mon zanfan.",
      2: "Il est bon ! Peut-être un peu plus fin la prochaine fois.",
      1: "Ce n'est pas encore ça, mais on va le manger quand même !"
    },

    serving: 'Servir frais, à côté du rougail ou du cari, avec du riz.',

    tips: [
      "Les tomates sont sur le plan de travail.",
      "Le piment pousse au jardin, dans la cour.",
      "Pour un rougail tomate, pas besoin de cuire : pas de marmite cette fois, juste un bol !"
    ]
  },

  /* ===================================================== */
  {
    id: 'cari-poulet',
    name: 'Cari poulet',
    servings: 6,
    duration: 'environ 1 h 15',
    summary: 'Du poulet doré et mijoté avec ail, oignons, tomates, thym et safran péi.',

    intro: [
      { who: 'grandma', mood: 'proud', text: "Aujourd'hui, on fait le plat de fête : le cari poulet !" },
      { who: 'grandma', mood: 'thinking', text: "Aujourd’hui, notre cari est parfumé avec un peu de safran péi : le curcuma lui donne sa couleur." },
      { who: 'grandma', mood: 'happy', text: "C'est le safran qui donne au cari sa belle couleur jaune. Allez, va chercher les ingrédients !" },
      { who: 'child', mood: 'surprised', text: "Ah, c'est pour ça qu'il est tout jaune !" }
    ],

    about: [
      "Le cari est l'un des plats les plus emblématiques de La Réunion.",
      "Le safran péi (le curcuma) lui donne sa couleur jaune. On le sert avec du riz, des grains et un rougail.",
      "Chaque famille a sa façon de le faire : certains ajoutent du piment, d'autres non."
    ],
    familyStory: '',

    ingredients: [
      { id: 'chicken', quantity: 1, unit: 'poulet', note: 'environ 1,5 kg, découpé en morceaux' },
      { id: 'onion', quantity: 2, unit: '' },
      { id: 'tomato', quantity: 4, unit: '', note: 'petites' },
      { id: 'garlic', quantity: 4, unit: 'gousses' },
      { id: 'ginger', quantity: 1, unit: 'petit morceau' },
      { id: 'turmeric', quantity: 0.5, unit: 'c. à café', step: 0.5 },
      { id: 'thyme', quantity: 1, unit: 'branche' },
      { id: 'oil', quantity: 2, unit: 'c. à soupe' },
      { id: 'salt', quantity: 1, unit: 'pincée' },
      { id: 'pepper', quantity: 1, unit: 'pincée' }
    ],

    decoys: {
      sausage: "Des saucisses ? Ça, c'est pour le rougail saucisse ! Aujourd'hui, c'est poulet.",
      vanilla: "La vanille ? Toujours pas dans un plat salé !",
      sugar: "Du sucre dans le cari ? Non, non !",
      banana: "Une banane ? Elle ne va pas dans la marmite.",
      rice: "Le riz, on le cuit à part, comme d'habitude.",
      egg: "Des œufs ? Pas dans le cari poulet !"
    },

    locations: {
      fridge: ['chicken', 'sausage'],
      cupboard: ['oil', 'salt', 'pepper', 'turmeric', 'rice'],
      pantry: ['onion', 'garlic', 'sugar', 'vanilla'],
      counter: ['tomato', 'ginger', 'banana'],
      garden: ['thyme'],
      henhouse: ['egg']
    },

    steps: [
      {
        id: 'cut-chicken', title: 'Couper le poulet', minigame: 'cut', params: { food: 'chicken', cuts: 4 },
        text: 'Découper le poulet en morceaux.',
        gesture: "Découpe le poulet en morceaux pas trop gros.",
        wrongGestures: ["Mets le poulet entier dans la marmite.", "Coupe-le en tout petits dés, comme une tomate."]
      },
      {
        id: 'onions', title: 'Émincer les oignons', minigame: 'cut', params: { food: 'onion', cuts: 4 },
        text: 'Éplucher et émincer les oignons.',
        gesture: "Épluche les oignons, coupe-les en deux puis en fines lamelles.",
        wrongGestures: ["Mets les oignons entiers, avec la peau.", "Râpe les oignons comme du fromage."]
      },
      {
        id: 'tomatoes', title: 'Couper les tomates', minigame: 'cut', params: { food: 'tomato', cuts: 4 },
        text: 'Couper les tomates en morceaux.',
        gesture: "Coupe les tomates en morceaux.",
        wrongGestures: ["Mets les tomates entières dans la marmite.", "Garde seulement la peau des tomates."]
      },
      {
        id: 'pound', title: 'Piler ail et gingembre', minigame: 'pound',
        text: "Piler ensemble l’ail, le gingembre, le sel et le poivre.",
        gesture: "Mets l'ail, le gingembre et le sel dans le pilon, et écrase bien jusqu'à faire une pâte.",
        wrongGestures: ["Mets l'ail entier dans la marmite, sans l'éplucher.", "Tape une seule fois, tout doucement."]
      },
      {
        id: 'oil', title: "Mettre l'huile", minigame: 'pour', params: { target: 0.65 },
        text: "Verser l'huile dans la marmite et la faire chauffer.",
        gesture: "Verse un bon fond d'huile dans la marmite et fais-la chauffer.",
        wrongGestures: ["Remplis la marmite d'huile jusqu'en haut.", "Mets l'huile à la toute fin, sur le plat."]
      },
      {
        id: 'brown-chicken', title: 'Faire dorer le poulet', minigame: 'flip', params: { food: 'chicken' },
        text: 'Faire dorer les morceaux de poulet de tous les côtés.',
        gesture: "Fais dorer les morceaux de poulet et retourne-les quand ils sont bien dorés.",
        wrongGestures: ["Ne les touche jamais, même si ça brûle.", "Retire-les dès qu'ils touchent la marmite."]
      },
      {
        id: 'add-turmeric', title: 'Faire roussir oignons et pilé', minigame: 'stir', params: { colors: ['#e3b24a', '#d9971f'], bitColors: ['#d9a35a', '#f3e3c3', '#f2b134'] },
        text: 'Ajouter les oignons et le pilé au poulet doré, puis faire roussir sans brûler.',
        gesture: "Ajoute les oignons, le pilé et le safran, et mélange bien pour colorer le poulet.",
        wrongGestures: ["Mets le safran à la toute fin, dans l'assiette.", "Ajoute un paquet entier de safran."]
      },
      {
        id: 'tomatoes-thyme', title: 'Safran péi, thym et tomates', minigame: 'timing', params: { items: ['turmeric', 'thyme', 'tomato'], colors: ['#d9a035', '#d9761f'] },
        text: 'Ajouter le curcuma, le thym puis les tomates hachées et mélanger.',
        gesture: "Ajoute le safran péi, le thym et les tomates, puis mélange doucement.",
        wrongGestures: ["Garde les tomates pour la toute fin, après la cuisson.", "Mets le thym dans le riz plutôt que dans la marmite."]
      },
      {
        id: 'simmer', title: 'Laisser mijoter', minigame: 'simmer', params: { colors: ['#d98a1f', '#9c4f14'] },
        text: "Couvrir et laisser mijoter 15 à 30 minutes selon la taille des morceaux, jusqu’à cuisson complète du poulet et réduction de sauce.",
        gesture: "Laisse mijoter à feu doux, en remuant de temps en temps, jusqu'à ce que le poulet soit bien cuit.",
        wrongGestures: ["Mets le feu au maximum pour aller plus vite.", "Laisse cuire sans jamais remuer."]
      }
    ],

    questions: [
      {
        stage: 'ingredients', text: "Papi, qu'est-ce qui rend le cari tout jaune ?",
        choices: [
          { text: 'Le safran péi, le curcuma.', correct: true, reaction: "Le safran ! Je m'en souviendrai." },
          { text: 'Les tomates.', correct: false, reaction: "Mais les tomates, elles sont rouges !" },
          { text: 'Le poulet.', correct: false, reaction: "Le poulet n'est pas jaune, papi !" }
        ]
      },
      {
        stage: 'steps', text: "Pourquoi on fait dorer le poulet avant d'ajouter le reste ?",
        choices: [
          { text: "Pour qu'il prenne de la couleur et du goût.", correct: true, reaction: "Ah, c'est pour ça que ça sent si bon !" },
          { text: "Pour qu'il devienne tout petit.", correct: false, reaction: "Tout petit ? Il a la même taille…" },
          { text: "Pour qu'il reste cru.", correct: false, reaction: "Cru ? Beurk !" }
        ]
      },
      {
        stage: 'gestures', text: "Papi, comment on sait que le poulet est cuit ?",
        choices: [
          { text: "Le poulet est entièrement cuit à cœur : idéalement 74 °C au thermomètre.", correct: true, reaction: "D'accord, je vérifierai bien." },
          { text: 'Quand il devient bleu.', correct: false, reaction: "Bleu ? Papi, tu me fais une blague !" },
          { text: 'Après deux minutes.', correct: false, reaction: "Deux minutes ? Ça me paraît très court…" }
        ]
      },
      {
        stage: 'transmit', text: "Le cari, on le mange avec quoi ?",
        choices: [
          { text: 'Avec du riz, des grains et un rougail.', correct: true, reaction: "Et le rougail tomate qu'on a fait !" },
          { text: 'Avec des frites.', correct: false, reaction: "Des frites ? Ce n'est pas ce que mémé faisait, je crois…" },
          { text: 'Avec du gâteau.', correct: false, reaction: "Le gâteau, c'est pour après !" }
        ]
      }
    ],

    verdicts: {
      3: "Un vrai cari de fête ! Toute la famille va se régaler.",
      2: "Il est bon, ton cari ! Encore un peu de pratique et il sera parfait.",
      1: "On le mangera quand même, mais la prochaine fois, on fera mieux ensemble."
    },

    serving: 'Servir avec du riz blanc, des grains et un rougail.',

    tips: [
      "Le poulet est au frigo.",
      "Le safran péi est dans le placard. Aujourd'hui, il en faut !",
      "Le thym pousse au jardin, dans la cour."
    ]
  },

  /* ===================================================== */
  {
    id: 'gateau-patate',
    name: 'Gâteau patate',
    servings: 10,
    duration: 'environ 1 h 45',
    summary: 'Un gâteau patate fondant à la vanille Bourbon, parfumé d’un peu de rhum réunionnais.',

    intro: [
      { who: 'grandma', mood: 'happy', text: "Pour finir, un dessert : le gâteau patate, à la patate douce !" },
      { who: 'grandma', mood: 'thinking', text: "Et la vanille, que tu voulais mettre dans le rougail ? Aujourd'hui, elle a enfin sa place." },
      { who: 'grandma', mood: 'proud', text: "Va chercher les ingrédients. Les patates douces sont au jardin, et les œufs… demande aux poules !" },
      { who: 'child', mood: 'happy', text: "Un gâteau ! Miam !" }
    ],

    about: [
      "Le gâteau patate est un dessert réunionnais à base de patate douce.",
      "Cette recette réunionnaise inclut de la vanille et deux cuillères de rhum. La garniture se quadrille à la fourchette et dore au four. Sans rhum, on peut proposer une version adaptée aux enfants."
    ],
    familyStory: '',

    ingredients: [
      { id: 'sweetPotato', quantity: 6, unit: '', note: 'environ 1,5 kg de patates douces blanches' },
      { id: 'sugar', quantity: 200, unit: 'g', step: 25 },
      { id: 'butter', quantity: 250, unit: 'g', step: 25 },
      { id: 'egg', quantity: 4, unit: '' },
      { id: 'flour', quantity: 100, unit: 'g', step: 25 },
      { id: 'vanilla', quantity: 2, unit: 'gousses', note: 'vanille Bourbon' },
      { id: 'rum', quantity: 2, unit: 'c. à soupe', note: 'à ajouter par un adulte ; version sans alcool possible' }
    ],

    decoys: {
      sausage: "Des saucisses dans un gâteau ?! Oh là là, non !",
      milk: "Pas de lait dans le gâteau patate de mémé : la purée de patate douce suffit !",
      chili: "Du piment dans un gâteau ? Tu veux faire pleurer tout le monde ?",
      onion: "Des oignons dans un dessert ? Non, mon zanfan !",
      garlic: "De l'ail ? Pas dans le gâteau !",
      turmeric: "Le safran, c'est pour le cari. Pas pour le gâteau !",
      tomato: "Une tomate ? Pas dans ce gâteau-là.",
      rice: "Le riz ? Pas besoin pour le gâteau patate.",
      banana: "Une banane ? Pas dans ce gâteau-là, c'est un gâteau patate !"
    },

    locations: {
      fridge: ['butter', 'milk', 'sausage'],
      cupboard: ['flour', 'rum', 'turmeric', 'rice'],
      pantry: ['sugar', 'vanilla', 'onion', 'garlic'],
      counter: ['tomato', 'banana'],
      garden: ['sweetPotato', 'chili'],
      henhouse: ['egg']
    },

    steps: [
      {
        id: 'cut-sweet-potatoes', title: 'Couper les patates douces', minigame: 'cut', params: { food: 'sweetPotato', cuts: 4 },
        text: 'Éplucher les patates douces et les couper en morceaux.',
        gesture: "Épluche les patates douces et coupe-les en gros morceaux.",
        wrongGestures: ["Laisse-les entières, avec la terre.", "Coupe-les en tranches fines comme du papier."]
      },
      {
        id: 'boil', title: 'Cuire les patates à la vapeur', minigame: 'boil', params: { food: 'sweetPotato', steam: true },
        text: "Cuire les patates douces à la vapeur jusqu’à tendreté (environ 25 à 35 minutes selon leur taille).",
        gesture: "Place les patates dans un panier vapeur au-dessus de l’eau frémissante, jusqu’à ce qu’elles soient tendres.",
        wrongGestures: ["Fais-les cuire dans l'huile bouillante.", "Mets-les crues directement dans le gâteau."]
      },
      {
        id: 'mash', title: 'Écraser en purée', minigame: 'pound', params: { hits: 20, chunkColors: ['#e8913a', '#f0a85a'], paste: '#f2b46a' },
        text: 'Égoutter et écraser les patates douces en purée.',
        gesture: "Égoutte les patates et écrase-les bien en purée.",
        wrongGestures: ["Garde les gros morceaux, ça croque.", "Ajoute beaucoup d'eau pour faire une soupe."]
      },
      {
        id: 'add-sweet', title: 'Beurre, sucre, œufs, vanille', minigame: 'timing', params: { items: ['butter', 'sugar', 'egg', 'vanilla'], cold: true, colors: ['#f0a85a', '#f3c27a'] },
        text: 'Incorporer le beurre à la purée encore tiède, puis le sucre, les œufs et la vanille.',
        gesture: "Ajoute le sucre, le beurre, les œufs et les graines de vanille.",
        wrongGestures: ["Mets les œufs avec la coquille.", "Ajoute la gousse de vanille entière sans l'ouvrir et c'est tout."]
      },
      {
        id: 'mix-batter', title: 'Farine et rhum', minigame: 'stir', params: { cold: true, turns: 4, colors: ['#f3c27a', '#e9a45a'], bitColors: ['#f7e1b5', '#fff3d6', '#e8913a'] },
        text: 'Incorporer la farine, puis deux cuillères à soupe de rhum, et bien mélanger (un adulte verse le rhum).',
        gesture: "Mets la farine progressivement, puis demande à un adulte de verser les deux cuillères de rhum avant de bien mélanger.",
        wrongGestures: ["Verse toute la farine d'un coup sans mélanger.", "Verse tout un verre de rhum dans la pâte."]
      },
      {
        id: 'pour-mold', title: 'Verser dans le moule', minigame: 'pour', params: { vessel: 'mold', liquid: 'rgba(240, 168, 90, 0.95)', target: 0.75, tolerance: 0.1, label: 'Moule' },
        text: 'Verser la pâte dans un moule beurré, puis quadriller le dessus à la fourchette.',
        gesture: "Beurre le moule, verse la pâte, puis trace un quadrillage à la fourchette sur le dessus.",
        wrongGestures: ["Verse la pâte directement sur la table.", "Remplis le moule jusqu'à ce que ça déborde."]
      },
      {
        id: 'bake', title: 'Cuire au four', minigame: 'simmer', params: { oven: true, stirs: 0, duration: 12 },
        text: 'Cuire 20 minutes à 170–180 °C puis environ 40 minutes à 150 °C, jusqu’à ce que le gâteau soit pris.',
        gesture: "Enfourne 20 minutes à 170–180 °C puis 40 minutes à 150 °C ; laisse refroidir avant de démouler.",
        wrongGestures: ["Laisse-le au four toute la nuit.", "Sors-le au bout de deux minutes."]
      }
    ],

    questions: [
      {
        stage: 'ingredients', text: "Papi, on met de la vanille ? Comme dans le rougail ?",
        choices: [
          { text: "Pas dans le rougail ! La vanille, c'est pour les desserts, comme ce gâteau.", correct: true, reaction: "Ah oui, ça sent trop bon !" },
          { text: 'Oui, on en met partout.', correct: false, reaction: "Même dans le rougail ? Je ne crois pas…" },
          { text: "Non, la vanille c'est pour le cari.", correct: false, reaction: "Dans le cari ? Bizarre…" }
        ]
      },
      {
        stage: 'steps', text: "Pourquoi on fait cuire les patates avant de les écraser ?",
        choices: [
          { text: "Pour qu'elles soient tendres et faciles à écraser.", correct: true, reaction: "Ah oui, crues ce serait trop dur !" },
          { text: "Pour qu'elles deviennent vertes.", correct: false, reaction: "Vertes ? Elles sont toutes oranges !" },
          { text: "Pour qu'elles soient plus dures.", correct: false, reaction: "Plus dures ? Alors comment on les écrase ?" }
        ]
      },
      {
        stage: 'gestures', text: "Papi, comment on sait que le gâteau est cuit ?",
        choices: [
          { text: 'Il est bien doré, et une lame plantée dedans ressort sèche.', correct: true, reaction: "Je vais chercher un couteau !" },
          { text: "Quand on entend la sonnette de la porte.", correct: false, reaction: "Hihi, la sonnette ne connaît pas les gâteaux !" },
          { text: "Quand il est tout noir.", correct: false, reaction: "Tout noir ? Il sera brûlé !" }
        ]
      },
      {
        stage: 'transmit', text: "On peut le manger tout de suite ?",
        choices: [
          { text: 'Mieux vaut le laisser refroidir un peu avant de le couper.', correct: true, reaction: "D'accord… mais j'ai trop envie !" },
          { text: 'Oui, encore brûlant, dans le moule.', correct: false, reaction: "Aïe, ça brûle les doigts !" },
          { text: 'Non, il faut attendre un mois.', correct: false, reaction: "Un mois ?! Je ne peux pas attendre autant !" }
        ]
      }
    ],

    verdicts: {
      3: "Un gâteau patate comme je les aime ! Tu es prêt, mon zanfan.",
      2: "Il est bon, ton gâteau ! La prochaine fois, il sera encore plus moelleux.",
      1: "Il n'est pas parfait, mais on va le partager quand même."
    },

    serving: 'Laisser refroidir avant de couper. Se déguste au goûter ou au dessert.',

    tips: [
      "Les patates douces sont au jardin.",
      "Les œufs ? Va voir au poulailler !",
      "La vanille est au garde-manger, et le rhum dans le placard : seuls les adultes s’en occupent !"
    ]
  }
];
