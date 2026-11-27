/* =========================================================
   story.js — Story dialogues (player-facing text in French)
   ---------------------------------------------------------
   Each dialogue line:
     { who: 'grandma' | 'child' | 'narrator',
       mood: 'happy' | 'proud' | 'surprised' | 'angry' | 'thinking',
       text: '...' }
   Feel free to add Reunionese Creole to grandma's lines:
   that is what will give the game its identity.
   ========================================================= */

const STORY = {
  intro: [
    { who: 'narrator', text: "Pendant les vacances, tu pars passer quelques jours chez ta mémé, dans sa case créole." },
    { who: 'grandma', mood: 'surprised', text: "Ah, mon zanfan ! Te voilà enfin ! Viens là que je te regarde… Tu as encore grandi, toi !" },
    { who: 'child', mood: 'happy', text: "Bonjour mémé ! Ça sent trop bon chez toi !" },
    { who: 'grandma', mood: 'proud', text: "Hé oui ! Ça, c'est l'odeur de la marmite. Dis-moi… tu veux que je t'apprenne mes recettes ?" },
    { who: 'child', mood: 'surprised', text: "Pour de vrai ?" },
    { who: 'grandma', mood: 'happy', text: "Pour de vrai. Un jour, c'est toi qui les feras pour tes petits-enfants. Alors ouvre bien tes yeux !" },
    { who: 'narrator', text: "Mémé sort un vieux cahier aux pages tachées de sauce : son livre de recettes." }
  ],

  /* Player reaches the pot with an empty basket */
  emptyBasket: [
    { who: 'grandma', mood: 'thinking', text: "Ton panier est vide ! Va d'abord chercher les ingrédients. Ta liste est en haut à gauche." }
  ],

  /* Basket is complete and correct */
  basketComplete: [
    { who: 'grandma', mood: 'proud', text: "Fais voir ton panier… Bravo ! Tout est là, et rien de trop." },
    { who: 'child', mood: 'happy', text: "On peut commencer à cuisiner ?" },
    { who: 'grandma', mood: 'happy', text: "On y va ! Approche-toi de la marmite…" }
  ],

  /* Before the mini-games */
  beforeCooking: [
    { who: 'grandma', mood: 'happy', text: "Bon. Maintenant, on cuisine ! Je te montre chaque étape, et c'est toi qui fais." },
    { who: 'grandma', mood: 'thinking', text: "Prends ton temps et écoute bien. La cuisine, ça s'apprend avec les mains." }
  ],

  /* Grandma tastes the dish (the verdict itself comes from the recipe) */
  tasting: [
    { who: 'grandma', mood: 'thinking', text: "Allez, fais-moi goûter ça…" }
  ],

  /* Phase 2 transition: the boy has grown up and is now a grandpa ("papi") */
  yearsLater: [
    { who: 'narrator', text: "Les années ont passé…" },
    { who: 'narrator', text: "La case a un peu changé. Et la vieille marmite de mémé, c'est toi qui l'as maintenant." },
    { who: 'narrator', text: "Aujourd'hui, ta petite-fille vient passer les vacances chez son papi." },
    { who: 'grandchild', mood: 'surprised', text: "Papi ! Ça sent trop bon chez toi !" },
    { who: 'elder', mood: 'happy', text: "Ah, mon zanfan… Tu sais, c'est exactement ce que j'ai dit à ma mémé, quand j'étais petit." },
    { who: 'elder', mood: 'proud', text: "Viens là. Aujourd'hui, c'est moi qui t'apprends." },
    { who: 'narrator', text: "Tu ouvres le vieux cahier aux pages tachées de sauce. À ton tour de transmettre." }
  ],

  /* Phase 2: the grandchild starts cooking with your recipe */
  transmitStart: [
    { who: 'elder', mood: 'happy', text: "Voilà, tu sais tout. À toi de jouer, je te regarde !" },
    { who: 'grandchild', mood: 'happy', text: "D'accord papi ! Je fais exactement comme tu m'as dit." }
  ],

  /* Phase 2: endings, by number of stars */
  transmitEnd: {
    3: [
      { who: 'grandchild', mood: 'proud', text: "Mmm… Papi, c'est trop bon ! On dirait le tien !" },
      { who: 'elder', mood: 'proud', text: "C'est le tien, maintenant. Un jour, c'est toi qui l'apprendras à quelqu'un." },
      { who: 'narrator', text: "Le cahier passera de main en main. Et la marmite continuera de chanter." }
    ],
    2: [
      { who: 'grandchild', mood: 'happy', text: "C'est bon ! Il manque juste un petit quelque chose…" },
      { who: 'elder', mood: 'happy', text: "On le refera ensemble. C'est comme ça qu'on apprend." }
    ],
    1: [
      { who: 'grandchild', mood: 'thinking', text: "Hmm… Papi, je crois que je n'ai pas tout compris." },
      { who: 'elder', mood: 'thinking', text: "Ce n'est pas grave. Moi aussi, j'ai dû m'y reprendre à plusieurs fois avec ma mémé." }
    ]
  },

  /* Every recipe in grandma's book has been completed */
  allLearned: [
    { who: 'grandma', mood: 'proud', text: "Tu as appris toutes les recettes de mon cahier, mon zanfan." },
    { who: 'grandma', mood: 'happy', text: "Un jour, c'est toi qui les transmettras à ton tour…" }
  ]
};
