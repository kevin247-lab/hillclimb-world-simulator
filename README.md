# Hillclimb World Simulator

Simulation originale de montée impossible moto en 3D dans le navigateur, pour PC.
**V0.1 — prototype d'entraînement**, pas encore une reproduction d'Arette ni une simulation validée.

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
- Maj : embrayage ; R : recommencer ; C : changer de caméra.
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
- `src/physics` : modèle longitudinal/simplifié, pas fixe 120 Hz, indépendant de Babylon.
- `src/rendering` : scène PBR, relief, végétation instanciée, maquette de moto/pilote.
- `src/core` : clavier et manette.
- `src/ui` : chronométrage, distance, HUD.
- `tests` : tests de logique.
- `docs` : feuille de route et provenance des compétences.

WebGPU est tenté au démarrage ; WebGL sert de repli. La piste actuelle est procédurale,
et la moto est une maquette, pas le modèle exact du prototype #247. Pas encore de
suspensions simulées, de collisions 3D Havok ni de terrain déformable. Aucun asset
propriétaire réutilisé. Objectif long terme : rendu photoréaliste, 60 FPS 1080p sur RTX
3050 Laptop (performance non mesurée sur cette machine).

## Awesome GameDev Agent Skills

Voir AGENTS.md et docs/third-party/awesome-gamedev. Les compétences sélectionnées
sont copiées dans .agents/skills avec la licence Apache-2.0 et un instantané identifié.
Une partie du catalogue peut être complétée avec `npm run skills:install` dans Codespaces,
si nécessaire ; pas requis pour jouer et compiler.
