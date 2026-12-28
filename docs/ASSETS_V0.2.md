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

### V0.2.4

Textures et géométrie issues des ressources CC0 de Poly Haven. Les fichiers sont distribués avec le jeu.

- [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) de Rob Tuytel et Rico Cilliers. Couleur et opacité réunies dans l’atlas `fir.webp`. Géométrie des branches créée dans le jeu.
- [Grass Bermuda 01](https://polyhaven.com/a/grass_bermuda_01) de Rico Cilliers. Atlas de brins `grass.webp` avec masque de transparence.
- [Fern 02](https://polyhaven.com/a/fern_02) de Rob Tuytel et Rico Cilliers. Atlas `fern.webp` et variante allégée du maillage dans `fern.bin`. Après un entier 32 bits indiquant le nombre de sommets, le fichier contient les positions XYZ puis les UV en flottants 32 bits et les indices en entiers non signés de 16 bits, en petit-boutiste.
- [Barlow et Barlow Condensed](https://github.com/jpt/barlow), The Barlow Project Authors. Sous-ensembles latins WOFF2 fournis par Fontsource. Les licences SIL OFL 1.1 accompagnent les fichiers dans `public/fonts`.

Le tracé Col des Pins, les graphismes des panneaux, le maillot, les modifications du modèle 3D et les impulsions sonores du moteur sont des créations pour ce projet.
