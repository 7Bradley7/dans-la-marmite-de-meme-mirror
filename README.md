# Dans la marmite de mémé

Jeu narratif de cuisine inspiré de La Réunion. Le joueur apprend quatre recettes auprès de sa mémé, rassemble les ingrédients dans la maison et le jardin, puis réalise chaque préparation sous forme de mini-jeux. Une seconde partie met en scène la transmission de ces recettes à la génération suivante.

Le jeu est en français. Il fonctionne en HTML, CSS et JavaScript natifs, sans dépendance ni étape de compilation.

## Lancer le jeu

Le plus simple est d’ouvrir `index.html` dans un navigateur. Pour tester dans les mêmes conditions qu’un hébergement web :

```sh
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>.

Le projet peut être publié tel quel sur GitHub Pages, Netlify ou itch.io en tant que projet HTML.

## Contrôles

| Action | Clavier | Souris / tactile |
|---|---|---|
| Se déplacer | Flèches, ZQSD ou WASD | Toucher le sol |
| Interagir | E, Espace ou Entrée | Toucher l’objet ou le bouton jaune |
| Continuer un dialogue | Espace, Entrée ou E | Toucher la boîte de dialogue |
| Passer un dialogue entier | Bouton « Tout passer » | Bouton « Tout passer » |
| Pause | Échap | Bouton `II` |
| Mini-jeux | Espace selon l’étape | Maintenir, glisser ou toucher |

## Contenu actuel

Quatre recettes sont disponibles et se débloquent dans l’ordre :

1. Rougail saucisse, uniquement avec des saucisses fraîches ;
2. Rougail tomate ;
3. Cari poulet ;
4. Gâteau patate au rhum.

Chaque recette comprend la présentation de mémé, la recherche des ingrédients, les étapes de cuisine et une note finale. Une recette déjà débloquée peut être recommencée depuis le livre sans refaire toute la progression.

Les mini-jeux disponibles sont : `boil`, `cut`, `pound`, `pour`, `flip`, `stir`, `timing` et `simmer`. Les paramètres de chaque étape se trouvent dans `js/recipes.js` et les mécaniques dans `js/minigames.js`.

La progression est enregistrée automatiquement dans `localStorage`. L’écran Sauvegarde permet aussi l’export et l’import d’un fichier JSON.

L’ambiance conserve uniquement les passages détourés des vidéos contenant les oiseaux, le coq et les cloches d’église. Les oiseaux forment un fond continu grâce à un fondu croisé entre deux lecteurs ; le coq intervient toutes les 5 minutes et les cloches toutes les 20 minutes. Les cloches sont prioritaires si les deux horaires coïncident. Les voix, musiques et bruits parasites des vidéos ne sont pas chargés. Les niveaux `ambience`, `sfx` et `voice` sont séparés dans `js/audio.js`. L’ambiance pourra être abaissée avec `AudioSystem.duckForVoice(true)` pendant la future voix de mémé.

## Structure du projet

```text
index.html                         écrans et ordre de chargement des scripts
style.css                         styles de l’interface
js/config.js                      réglages généraux et chemins des assets
js/ingredients.js                 catalogue unique des ingrédients
js/recipes.js                     recettes, quantités, dialogues et étapes
js/story.js                       introduction et histoire
js/map.js                         grille de collisions et zones interactives
js/world.js                       déplacements, caméra et rendu de la carte
js/pixel-art.js                   personnages et terrain de secours
js/assets.js                      chargement centralisé des images
js/minigames.js                   mini-jeux sur canvas
js/kitchen.js                     enchaînement des étapes de cuisine
js/workshop.js                    atelier de transmission
js/save.js                        sauvegarde locale et fichiers JSON
js/ui.js                          écrans, dialogues et scènes
js/main.js                        flux principal du jeu
assets/images/backgrounds/        fond des pages
assets/images/map/                fond de la maison et du jardin
assets/images/scenes/             accueil et transitions narratives
assets/images/ingredients/        icônes des ingrédients
assets/images/dishes/             plats terminés
assets/images/minigames/sprites/  outils et aliments des mini-jeux
assets/images/characters/         feuilles d’animation des personnages disponibles
assets/images/portraits/          cinq émotions pour chaque génération
assets/images/ui/                 cadre de dialogue et barre de progression
RECETTES_SOURCES.md               sources et choix culinaires
```

Les scripts ne sont pas des modules et aucun `fetch()` n’est utilisé afin de conserver la compatibilité avec une ouverture directe de `index.html`.

## Modifier le contenu

### Ingrédients

Ajouter l’entrée dans `js/ingredients.js`, puis placer une image PNG sous `assets/images/ingredients/<id>.png`. Tous les ingrédients actuels possèdent une image ; le caractère `❓` n’apparaît qu’en cas de fichier manquant.

### Recettes

Les recettes sont dans `js/recipes.js`. Une recette définit notamment :

- ses ingrédients et leurs quantités ;
- les emplacements où ils sont trouvés ;
- les leurres et les réponses de mémé ;
- les étapes et leurs paramètres de mini-jeu ;
- les textes de résultat et les questions de transmission.

Les identifiants d’emplacement valides sont définis dans `js/map.js` : `fridge`, `cupboard`, `counter`, `pot`, `pantry`, `table`, `garden` et `henhouse`.

### Carte et collisions

Le fond visible est `assets/images/map/yard-and-kitchen.webp`. La grille logique fait 32 × 18 cases et reste définie dans `js/map.js`. Lors du remplacement du fond, les portes, meubles et zones interactives doivent rester alignés avec les coordonnées de cette grille.

### Assets des mini-jeux

Les fichiers chargés sont déclarés une seule fois dans `js/assets.js`. Les sprites sont stockés dans `assets/images/minigames/sprites/`. Pour ajouter un sprite, lui donner une clé dans `minigameSprites`, puis le récupérer avec `Assets.get('minigame:<clé>')` ou `Brush.sprite(...)`.

### Personnages et portraits

Les feuilles de marche de l’enfant, de mémé et des poules sont configurées dans `js/config.js`. Les portraits PNG couvrent les cinq émotions (`happy`, `proud`, `surprised`, `angry`, `thinking`) de mémé, de l’enfant, de papi et de la petite-fille. Les anciens dessins intégrés restent uniquement comme sécurité si un fichier est supprimé par erreur.

## Vérifications avant un push

Depuis la racine du projet :

```sh
for file in js/*.js; do node --check "$file" || exit 1; done
git diff --check
git status --short
```

Faire ensuite un test manuel des quatre parcours importants : nouvelle partie, collecte, cuisine et import/export de sauvegarde. Pour forcer le navigateur à oublier les anciens fichiers en cache, utiliser `Ctrl+Shift+R`.

## Sources culinaires

Les recettes réunionnaises varient selon les familles. Les choix retenus pour le jeu et les liens de référence sont documentés dans [RECETTES_SOURCES.md](RECETTES_SOURCES.md).
# Radio et musiques

La radio de la cuisine est interactive et utilise les extraits fournis dans `assets/audio/radio/` :

- `01-coq-liberte.mp4`
- `02-salazie.mp4`
- `03-ti-case-en-paille.mp4`
- `04-sega-i-weh.mp4` (lecture à partir de 15 secondes)
- `05-deux-innocentes.mp4`

