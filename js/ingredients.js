/* =========================================================
   ingredients.js — Ingredient catalogue
   ---------------------------------------------------------
   Add or rename ingredients here. The matching image lives at:
   assets/images/ingredients/<id>.png

   Every catalogue entry currently has a matching PNG.
   ========================================================= */

const INGREDIENTS = {
  sausage:       { name: 'Saucisses fraîches' },
  rum:           { name: 'Rhum réunionnais' },
  pepper:        { name: 'Poivre' },
  onion:         { name: 'Oignons' },
  tomato:        { name: 'Tomates' },
  garlic:        { name: 'Ail' },
  ginger:        { name: 'Gingembre' },
  chili:         { name: 'Piment' },
  thyme:         { name: 'Thym' },
  oil:           { name: 'Huile' },
  salt:          { name: 'Sel' },
  chicken:       { name: 'Poulet' },
  sweetPotato:   { name: 'Patates douces' },
  egg:           { name: 'Œufs' },
  flour:         { name: 'Farine' },
  butter:        { name: 'Beurre' },
  milk:          { name: 'Lait' },

  // Decoys in some recipes and required ingredients in others.
  turmeric:      { name: 'Safran péi' },
  vanilla:       { name: 'Vanille' },
  banana:        { name: 'Banane' },
  sugar:         { name: 'Sucre de canne' },
  rice:          { name: 'Riz' }
};
