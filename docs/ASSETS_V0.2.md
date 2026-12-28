# Assets photographiques V0.2

Textures sous CC0, téléchargées depuis l'API de Poly Haven et converties pour le navigateur (WebP, taille réduite et cartes de normales). Utilisation locale, pas d'accès tiers au lancement.

- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) : soil.webp, soil_normal.webp.
- [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01), Rob Tuytel : forest.webp, forest_normal.webp.
- [Pine Tree 01](https://polyhaven.com/a/pine_tree_01), Rico Cilliers et Rob Tuytel : bark.webp, pine_branch.webp (atlas twig diffuse + alpha recadré). Les maillages de végétation sont originaux, instanciés.
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) : sky.hdr, environnement HDR réduit.
- [Licence Poly Haven](https://polyhaven.com/license) : CC0.

Moto/pilote modélisés en code avec géométrie originale, numéro 247 indicatif ; non conformes à l'identique au prototype réel.

### V0.2.3
- `sky_daylight.hdr` : dérivé artistique du panorama CC0 local `sky.hdr`,
  produit par `python scripts/enhance_sky.py` ; ajout d'un soleil et d'une lueur
  synthétiques, données d'éclairage non calibrées. Le fichier d'origine reste intact.
- `soil_rough.webp` : carte de rugosité locale existante, utilisée en espace linéaire.
- Rugosité de la forêt et AO du relief : générées par le code, sans dépendance distante.
