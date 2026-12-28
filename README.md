# Hillclimb World Simulator

Simulation originale de montée impossible moto en 3D dans le navigateur, pour PC.
**V0.2.4 · Col des Pins** est une piste fictive de 205 m. [Jouer sur PC](https://kevin247-lab.github.io/hillclimb-world-simulator/?v=024).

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

Prends 10 m d’élan pour franchir la ligne. Le chrono démarre à la cellule, sous l’arche. Cherche le premier virage à droite, puis regarde entre les deux rubans. Les intermédiaires sont à 50, 100 et 150 m. Un retournement, un recul excessif ou une sortie mettent fin à la tentative.

| Action | Clavier PC | Manette standard |
| --- | --- | --- |
| Plein gaz | Z, W ou ↑ | RT progressif |
| Gaz à 68 % | G seul | Doser RT |
| Freiner | S, ↓ ou Espace | LT |
| Frein arrière | B | A |
| Direction | Q / D, A / D ou ← / → | Stick gauche horizontal |
| Porter le buste en avant ou en arrière | E / X | Stick gauche vertical |
| Débrayer | Maj | LB |
| Monter ou descendre un rapport | F / V | RB / X |

La boîte est automatique au départ. Changer de rapport à la main active le mode manuel. R relance une manche en automatique. C alterne entre la vue de poursuite et la vue pilote. Échap ouvre les commandes et suspend la manche. M coupe ou réactive le moteur sonore et F10 change de résolution.

Le navigateur conserve la meilleure distance et les intermédiaires du meilleur chrono terminé sous la clé `hws-pins-v1`. L’ancien record du tracé droit reste intact dans `hws-best`. Les empreintes de godets sont visuelles et limitées à la session.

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

WebGL 2 est le rendu par défaut. La piste actuelle est procédurale,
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


## V0.2.4 — Col des Pins

- La caméra se recentre à l’accélération et suit la pente. La vue pilote dégage l’axe du casque.
- Les matériaux du sol se mélangent sur les bas-côtés. Les sapins, fougères et touffes sont instanciés. Les éléments bas du sous-bois sont regroupés par secteurs.
- Le pilote porte le numéro 247. Les coudes suivent la posture, les bottes restent aux repose-pieds. La roue arrière comporte 16 godets.
- Le transfert de charge agit sur la motricité et la direction. Le frein arrière aide à reposer la roue avant. Les impulsions d’échappement synthétiques varient avec le régime et la charge.
- [Détails des essais et limites](docs/VALIDATION_V0.2.md) et [origine des ressources](docs/ASSETS_V0.2.md).
