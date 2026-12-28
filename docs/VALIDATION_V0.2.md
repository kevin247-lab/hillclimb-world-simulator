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
