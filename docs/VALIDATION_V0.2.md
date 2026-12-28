# Validation de la V0.2

Retours utilisateur sur V0.1 : graphismes trop simples, modèle de pilotage insatisfaisant.

## Livré
- Sol et sous-bois avec textures photographiques CC0, normales, éclairage HDR, ombres en cascades.
- Végétation reconstruite à partir de branchages texturés alpha ; original et instancié, pas les cônes V0.1.
- Moto/pilote avec carénages, moteur, ressort, disques, rayons, crampons/godets, casque/lunettes, position et direction animées.
- Deux requêtes de contact Havok à chaque pas de simulation ; déformation de suspension simplifiée selon charge et pente mesurée.
- Rotation de roue indépendante, force de traction dépendant du glissement, courbe de couple, embrayage, rapports auto/manuels, déplacement de masse, direction progressive et caméra plus proche.
- Poussière du pneu arrière ; 3 réglages de résolution via F10.

## Limites
- Simulation hybride, pas encore deux corps de roue articulés ni collision rigide du châssis. Les paramètres de comportement sont provisoires et non mesurés sur le prototype réel.
- Terrain de test fictif 205 m, pas Arette. Silhouette originale du #247, pas scan du vrai pilote ou de sa moto.
- Havok utilisé pour sondes de terrain; le moteur de dynamique reste un modèle maison.
- Pas encore de sons moteur réels, d'ornières persistantes, d'animation de chute complète, de multijoueur.
- La cible photoréaliste AAA/60 FPS sur RTX 3050 est une ambition et non un résultat validé.

## V0.2.4 — Col des Pins

### Contrôles reproductibles

- Lancer `npm test`, puis `npm run build`. Les tests à 120 Hz couvrent les deux contacts, le changement de rapports, le patinage au frein arrière, la cellule de départ, le passage des trois intermédiaires et l’arrêt du chronomètre.
- La simulation sur relief analytique sort au premier virage si elle conserve sa direction initiale. À plein gaz, poids tout en arrière, la moto peut basculer. Une trajectoire avec corrections discrètes toutes les 200 ms et 68 % de gaz franchit l’arrivée. Ces essais utilisent des entrées programmées.
- Après compilation, servir `dist` avec `npm run preview -- --port 4173 --strictPort`. Avec Playwright et Chromium installés, lancer `node scripts/browser-smoke.mjs`. Le test ouvre le rendu par défaut et les replis WebGL 2 et 1. Il contrôle les pixels du jeu, la présence de la moto, du décor et du balisage, la réponse à l’accélération, le temps, la pause, la reprise et le retour à zéro. Il vérifie aussi la bascule de caméra et la commande du son en Ultra.
- Examiner les captures produites dans `browser-test-results`. Une image non noire peut masquer la piste. Chaque secteur de végétation et de rochers possède ses propres tampons d’instances pour éviter ce défaut.
- En cas de problème sur PC, essayer le lien `?safe=2`, puis `?safe=3` pour WebGL 1. Le menu Échap donne accès au diagnostic. Pour restaurer la version précédente du dépôt, annuler le commit de fusion de la V0.2.4 depuis une branche et valider à nouveau les tests.

### Ce qui reste à mesurer

Le parcours est fictif. La géométrie et les masses de la moto, la courbe de couple, les efforts du pneu et les suspensions sont des approximations. Le sol conserve des traces visuelles pendant la session, sans déplacement physique de terre. L’échappement est synthétique. Le test de manette utilise des axes simulés. Le rendu logiciel Chromium ne mesure ni les performances du PC du pilote ni le réalisme du son ou du comportement. Une validation avec manette physique et une mesure 1080p sur RTX 3050 Laptop restent nécessaires.
