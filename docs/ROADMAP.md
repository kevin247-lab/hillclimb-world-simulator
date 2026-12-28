# Cahier des charges · progression

| Objectif | État V0.1 | Validation |
|---|---|---|
| Jeu HTML 3D PC | Implémenté | Compilation et test de chargement |
| Graphismes Ultra / AAA | Base PBR et éclairage seulement | Mesurer sur le PC de Kévin, puis assets haute fidélité |
| Piste d'essai | 205 m horizontal, procédure originale, pente croissante | Test montée / chute / restart |
| Arette réelle à l'échelle 1:1 | Non commencé | LiDAR IGN, orthophoto, points de contrôle et repères |
| Prototype #247 | Maquette générique, 120 kg à vide dans modèle | Relevés réels, photos et modèle 3D |
| Physique de moto | Modèle approximatif de traction, pente, cabrage, frein, embrayage | Paramètres provisoires, pas de validation physique |
| Havok et suspension | Non commencé | Contacts pneus, amortissement, centre de gravité, collisions et chutes |
| Terrain déformable | Non commencé | Ornières et particules, coût GPU |
| Son moto | Non commencé | Sons autorisés ou originaux, mix moteur |
| Chronométrage / score | Implémenté localement | Tester arrêt, arrivée, reset et record |
| Manette | Mapping standard implémenté | Vérifier sur manette réelle |
| 60 FPS / 1080p | Cible | À mesurer sur RTX 3050 Laptop |

Priorité suivante : valider le ressenti V0.1, puis remplacer le terrain par des données Arette
et définir les points de mesure du prototype mécanique avec Kévin.

## V0.2 — retour du premier essai

| Domaine | Changement |
|---|---|
| Terrain | Textures CC0 et normales PBR, relief de piste lissé avec ornières statiques |
| Végétation | Cartes de branchages photographiques, rochers, herbes et ombres en cascades |
| Moto | Géométrie plus détaillée et direction/position/pneus animés, encore maquette |
| Physique | Sondes Havok, transfert de charge, suspension simplifiée, force de traction selon glissement, rapports |
| Caméra | Recentrée, plus proche du pilote |
| Performance | Trois niveaux de résolution ; mesure réelle RTX 3050 requise |

Prochain jalon : essais de Kévin et télémétrie, puis modèle 3D exact et articulation des roues / corps rigide.
