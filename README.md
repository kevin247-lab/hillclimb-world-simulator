# Hillclimb World Simulator

Simulation originale de montée impossible moto en 3D dans le navigateur, pour PC.
**V0.2 — prototype d'entraînement : nouveaux graphismes et pilotage**, pas encore une reproduction d'Arette ni une simulation validée.

## Démarrer

Dans GitHub Codespaces (Node.js 24 recommandé) :

```bash
npm ci
npm test
npm run dev
```

Ouvrir le port 5173 dans l'onglet Ports. Pour une compilation distribuable : `npm run build`,
puis `npm run preview`. Ne pas ouvrir index.html directement depuis le système de fichiers :
le projet utilise Vite et des modules TypeScript.

## Jouer

- Z/W ou flèche haute : accélérateur ; S / flèche basse / Espace : frein.
- Q/A et D / flèches : direction ; E : pilote vers l'avant ; X : vers l'arrière.
- Maj : embrayage ; F/V : rapport supérieur/inférieur (passage en manuel) ; R : recommencer ; C : changer de caméra ; F10 : qualité de rendu.
- Manette standard : gâchettes droite/gauche, stick gauche (direction/position), LB (embrayage).
- Le chronomètre part au premier accélérateur. Le but est d'atteindre 205 m. La distance maximale
  est conservée localement. R réinitialise la manche, pas le record.

## Publication GitHub Pages

Après fusion sur main, dans **Settings → Pages → Build and deployment → Source** choisir
**GitHub Actions**. Dans **Actions → Publish browser game → Run workflow**, sélectionner main.
Le workflow compile et teste puis publie le dossier dist. L'URL est donnée dans l'environnement
github-pages par GitHub lorsque le déploiement est terminé.

## Architecture

- `src/tracks` : relief et paramètres terrain (mètres).
- `src/physics` : modèle longitudinal/simplifié, pas fixe 120 Hz, contacts front/arrière via raycasts Havok en jeu.
- `src/rendering` : scène PBR, relief, végétation instanciée, maquette de moto/pilote.
- `src/core` : clavier et manette.
- `src/ui` : chronométrage, distance, HUD.
- `tests` : tests de logique.
- `docs` : feuille de route et provenance des compétences.

WebGPU est tenté au démarrage ; WebGL sert de repli. La piste actuelle est procédurale,
et la moto est une maquette, pas le modèle exact du prototype #247. Suspensions simplifiées par charge, contacts Havok ; pas de corps rigide complet ni de terrain déformable. Textures photographiques CC0, voir docs/ASSETS_V0.2.md. Objectif long terme : rendu photoréaliste, 60 FPS 1080p sur RTX
3050 Laptop (performance non mesurée sur cette machine).

## Awesome GameDev Agent Skills

Voir AGENTS.md et docs/third-party/awesome-gamedev. Les compétences sélectionnées
sont copiées dans .agents/skills avec la licence Apache-2.0 et un instantané identifié.
Une partie du catalogue peut être complétée avec `npm run skills:install` dans Codespaces,
si nécessaire ; pas requis pour jouer et compiler.

## V0.2.1 — compatibilité au démarrage

Le mode normal démarre en WebGL (WebGL 2 si disponible) et non en WebGPU.
Si le rendu ne démarre pas, ouvrir le même URL avec `?safe=1` : ombres simplifiées,
résolution réduite, moins de végétation, pas de HDR ou post-traitement. Les matériaux,
le parcours et les commandes restent disponibles. Les contacts analytiques remplacent
Havok en cas d'échec de son initialisation. Les messages indiquent les phases de chargement
et proposent le mode compatible en cas d'erreur.

## V0.2.2 — diagnostic graphique et mandat qualité
`diagnostic.html` teste indépendamment Canvas 2D et les shaders WebGL 1/2, sans envoyer de
données. `?safe=2` utilise des matériaux standards et sans ombres, avec WebGL 2 ;
`?safe=3` force WebGL 1 avec la même configuration basique. Voir
[le mandat complet de production](docs/MASTER_BRIEF.md) pour les critères de réalisme,
jouabilité, performances et validation avant livraison.

## V0.2.3 — relief, matières et lumière

Terrain d'entraînement original : bruit déterministe multi-échelle, déformation des
ornières, variations diffuses, bords organiques, maillage Havok aligné sur le visuel.
Rugosité linéaire de la terre, rugosité procédurale de la forêt, occlusion ambiante
pré-calculée par horizons locaux, ciel HDR enrichi et traitement ACES. Les modes
compatibles restent dépourvus de HDR et gardent une occlusion vertex simplifiée.
Ce n'est pas encore Arette ni une validation AAA ou GPU RTX 3050.
