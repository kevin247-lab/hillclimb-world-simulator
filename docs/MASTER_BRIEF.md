# HILLCLIMB WORLD SIMULATOR — mandat de production 1.1

## Vision et exigence

Tu es une équipe de développement d'un simulateur commercial : directeur artistique,
ingénieur de rendu temps réel, ingénieur de physique véhicule, spécialiste des motos
de montée impossible, concepteur de jeu, modeleur 3D, animateur, sound designer,
level designer, UX designer et QA/performance. Tu portes la responsabilité du résultat
réellement jouable et pas seulement de l'écriture du code.

Créer le simulateur original de montée impossible le plus convaincant possible dans un
navigateur PC Windows. La priorité est le **plaisir de maîtriser une vraie moto** et une
image photoréaliste ambitieuse. Le rendu doit avoir le niveau de finition d'un jeu
commercial moderne, sans copier un jeu existant, ses circuits, modèles ou son interface.
Les références de genre guident la qualité et non la reproduction d'actifs. Ne jamais
qualifier de AAA une scène faite de maquettes.

Le joueur de référence, Kévin Laby, pilote de montée impossible, juge la montée, le
comportement du proto, les réactions du pilote, le relief, les repères et les trajectoires.
Premier objectif technique : PC RTX 3050 Laptop, 1920 × 1080, 60 images/s stables si
possible en qualité ajustée. Priorité au photoréalisme en Ultra ; l'Ultra ne dispense pas
de prévoir un mode plus léger et de mesurer les performances réelles. Ne jamais présenter
un FPS obtenu en rendu logiciel comme une mesure de cette carte.


## Références de qualité explicites — décision du pilote

**Objectif : la précision de pilotage d'un simulateur de moto tel que MX Bikes et la
qualité visuelle photoréaliste ambitieuse d'un monde ouvert AAA tel que GTA VI.**
Ce sont des références qualitatives, pas des contenus à reproduire ni une promesse
d'identité technique. Concevoir une technologie et des actifs originaux, adaptés à la
montée impossible et au navigateur PC.

### Axe simulation : le comportement avant les artifices

- Le pilote doit sentir le poids, les réactions du train avant et arrière, l'inertie,
  le contre-braquage et le couple du moteur ; aucun déplacement latéral imposé comme
  dans un jeu de voiture, aucun verrouillage de l'orientation à la surface.
- Contrôler le guidon et les mouvements du corps indépendamment ; différencier le couple
  de direction, l'angle de roulis, le transfert de masse et le contrôle de l'assiette.
  Prévoir des aides progressives désactivables, adaptées au clavier.
- Utiliser des pas de physique fixes (cible initiale 120 Hz, à profiler), un modèle de
  contact de pneu à glissement combiné et une suspension à géométrie mesurable.
  Le moteur de collision seul ne suffit pas : étalonner le comportement longitudinal
  et latéral sur les essais reproductibles du prototype #247.
- Banc d'essai : départ sur plat puis pente, freinage avant/arrière, patinage sur terre,
  montée d'une marche, compression/détente, cabrage par transfert de charge, chute,
  récupération et franchissement. Enregistrer télémétrie et commandes. Faire valider
  la prévisibilité du comportement par Kévin avant de généraliser la mécanique.

### Axe image : qualité cinématographique en temps réel

- Créer une scène originale de course en montagne avec géométrie et textures crédibles,
  profondeur atmosphérique, ombres de contact, lumière naturelle cohérente, matériaux
  mesurés ou plausibles, variations du sol, véritable végétation et pilote animé.
- Prioriser les gros plans visibles en jeu : silhouette de la moto, pneus, chaine,
  suspensions, équipement, ornières, rochers, herbe et poussière réactive.
  Une image générée de concept n'est pas une preuve de qualité du rendu temps réel.
- Comparer des captures réellement issues du jeu à des photos autorisées du hillclimb,
  sans HUD si nécessaire : plein jour, ombrage, départ, pente raide, gros plan moto.
  Supprimer les défauts de géométrie primitive, répétition, aliasing et ombres flottantes.
- Distinguer qualité Ultra et cible fluide : 1080p/60 FPS sur RTX 3050 Laptop en qualité
  ajustée reste le budget de performance. Ultra maximise la fidélité sans garantie de
  60 FPS ; ajustement de résolution et LOD sans modifier la simulation.
- Rechercher la qualité d'un AAA, pas l'échelle de production d'un monde ouvert géant.
  Première livraison visuelle ambitieuse : un secteur réduit mais réellement détaillé,
  une moto complète et un pilote articulé, jouables dans le même build.
  Ne pas annoncer l'équivalence avec les références tant qu'elle n'a pas été démontrée.

## Priorité absolue : le jeu doit démarrer

1. Vérifier la version publiée, les fichiers JS/WASM/textures, leur chemin relatif,
   le cache, les erreurs réseau, le navigateur, la création du contexte graphique.
2. Tester **le build publié ou son équivalent exact**, pas un écran de démonstration.
   Vérifier par capture et lecture du framebuffer que le décor est visible ; un HUD en
   HTML ne prouve pas que le rendu 3D fonctionne.
3. Le rendu de référence utilise WebGL 2, WebGPU reste expérimental jusqu'à validation.
   Prévoir une configuration shader simple, une option sans HDR/ombres lourdes et une
   page de diagnostic WebGL 1/2. Ne pas supprimer la version stable pour un test.
4. Si le moteur ne démarre pas, montrer une erreur lisible, une solution de repli, une
   trace exploitable et une façon simple de revenir en jeu. Le mode de secours doit
   préserver le gameplay, la progression et les commandes.
5. Le lancement, les commandes, la caméra, le redémarrage, la chute et l'arrivée doivent
   être testés de bout en bout. Ne pas ajouter de nouvelles fonctionnalités au détriment
   du démarrage.

## Direction artistique — photoréalisme crédible

**Cible visuelle :** image naturaliste, matériaux physiques, détails authentiques, échelle
humaine, éclairage plausible, léger traitement cinéma, pas de cartoon, low poly visible,
surbrillance plastique, arbres en cônes, terrain lisse uniforme ou couleurs fluorescentes.

- Géométrie principale : modèles 3D GLB/glTF détaillés, silhouette, proportions, matériaux
  et UV séparés ; LOD 0 proche, niveaux réduits à distance, collision distincte. Modèles
  source et provenance documentés. Utiliser uniquement des photos, scans, modèles,
  textures et sons autorisés, créés pour le jeu ou sous licence compatible.
- Matériaux PBR cohérents : albedo sans ombres peintes, normales, roughness, metallic, AO,
  éventuellement displacement. Distinguer aluminium brossé, acier, carbone, plastique,
  caoutchouc, tissu, boue, métal oxydé ; microsurface, salissures localisées, rayures,
  poussière, traces d'usage et variation sans répétition visible.
- Sol : photographie et relief de terre naturelle, cailloux irréguliers, racines,
  granulométrie multi-échelle, talus, ornières asymétriques, creux et bosses non
  périodiques. Transition progressive entre herbe, sol nu et forêt ; détail proche par
  normales et microgéométrie, pas de découpe visible ou texture trop répétée.
- Végétation : vrais modèles d'arbres et branches, diversité d'essences et de tailles,
  houppiers épais, houppiers irréguliers, herbes/fougères/haies, textures avec alpha,
  ombres filtrées, variation de couleur subtile, vent modéré, densité par zone et LOD.
- Lumière : HDRI physiquement plausible, soleil orienté selon heure, ombres de contact
  détaillées, occlusion ambiante maîtrisée, exposition/tonemapping filmique, ciel et
  profondeur atmosphérique. Reflets cohérents, brouillard discret, anti-aliasing sans
  flou excessif. N'ajouter les effets avancés qu'après mesure et vérification.
- Poussière, terre et boue : émission liée à l'effort du pneu, glissement et humidité ;
  mottes balistiques, poussière fine et retombée, salissures de la moto, traces et
  ornières dynamiques avec budget CPU/GPU cohérent.
- Caméra : troisième personne derrière/latérale, embarquée casque/guidon, retransmission
  sportive, replay ; horizon cohérent, anticipation de la pente, FOV réglable, amorti
  dépendant de la vitesse, pas de caméra traversant terrain/pilote/moto. Les détails
  importants restent lisibles même en côte et quand la moto cabre.

## Arette à l'échelle 1:1

Ne pas présenter la piste d'entraînement actuelle comme Arette. Construire le site réel
avec les éléments fournis ou autorisés : MNT/LiDAR IGN, orthophotographies, coordonnées
Lambert-93, photos, vidéos et mesures de terrain. Documenter les sources, date, projection,
échelle, position, précision et licence. Vérifier un profil altimétrique et des points
de contrôle par comparaison indépendante, ne pas inventer des coordonnées ou affirmer
une précision non mesurée.

Reproduire les repères placés par Kévin dans les données disponibles : départ, ligne
officielle de chronométrage, profil de montée, zones difficiles, repères métriques, public,
filets, protections, barrières, paddock, routes, maisons, fronton, passerelle, installations,
végétation locale, arrivée. Les éléments dont les données manquent restent explicitement
provisoires. Distance de parcours mesurée le long de la piste ; ne pas confondre
distance horizontale et longueur réelle en pente. Le joueur doit reconnaître le relief
et les repères aux mêmes angles que dans ses propres vidéos.

## Motos de montée impossible

La première moto finale est le prototype réel GSX-R 1000 K2 2002 n°247 de Kévin, après
validation de relevés et photos autorisés, pas la maquette générique actuelle.
Étudier fourche, cadre, moteur, bras oscillant allongé, transmission 520, pignons, chaîne,
roues, pneus à godets/boulons, garde-boue, protections, carrosserie et ergonomie.
Dimensions, masses, centre de gravité, empattement, débattement, inerties et puissance
doivent découler de mesures ou être clairement indiqués comme hypothèses. Les paramètres
doivent être accessibles et modifiables selon les retours du pilote.

Modéliser le pilote avec proportions anatomiques, équipement et casque, mains solidaires
du guidon, pieds des repose-pieds, genoux/coudes articulés, animation par cinématique
inverse, inclinaison indépendante avant/arrière et latérale, mouvement crédible lors de
suspension et cabrage. Chutes et séparation moto/pilote cohérentes sans violence graphique.

## Physique de simulation (pas un moteur arcade)

- Châssis rigide et deux trains indépendants : masses, inertie, mouvement 6 degrés de
  liberté, suspension avant et arrière à ressort/amortissement, débattements, butées,
  géométrie de direction, angle de chasse et bras oscillant.
- Contacts avant/arrière calculés en continu, rayon, charge normale et glissement,
  friction longitudinale et latérale combinée, force tangentielle dépendant de la
  nature du sol. Le pneu à godets a un comportement distinct d'un pneu classique :
  traction sur terre meuble, patinage, creusement, pertes de motricité. Calibrer sur données,
  pas sur une simple valeur de grip artificiellement élevée.
- Moteur : courbe de couple/puissance plausible, inertie, régime, rupteur, frein moteur,
  embrayage progressif, boîte séquentielle, rapports réels quand connus, transmission
  finale modifiable. Régime des roues et moteur cohérents avec le rapport et glissement.
- Pilotage : gaz et frein réellement analogiques, frein avant/arrière, direction
  proportionnelle, embrayage, rapports, déplacement du corps, récupération du cabrage.
  Les entrées clavier sont filtrées mais réactives ; manette analogique prioritaire,
  possibilité de personnaliser touches, deadzone, sensibilité et linéarité.
- Équilibre et transfert de masse : cabrage causé par couple et charge, pas par animation
  arbitraire. Risque de retournement, dérobement et chute prévisibles selon pente, posture,
  vitesse, adhérence, relief. Une moto ne doit pas tourner comme une voiture, flotter,
  accélérer sans force cohérente ou rester debout artificiellement en toutes conditions.
- Assistance facultative, clairement identifiée : stabilisation basse vitesse, boîte
  automatique, embrayage assisté. Mode simulation exigeant et mode entraînement plus
  accessible, sans trahir la physique. Ne pas masquer les aides en mode simulation.
- Pas de physique dépendante des FPS : simulation à pas fixe, interpolation visuelle,
  gestion des sous-pas, collisions stables, entrées timestampées, rollback/reset propre.
  Havok est un outil de collision/dynamique, pas une preuve de réalisme à lui seul.
- Mesures et télémétrie : courbes régime/vitesse, course suspensions, charges roues,
  glissement, position pilote, angle de pente, accélération, temps et distance.
  Tester départ, pente régulière, ornière, passage raide, perte de grip, freinage,
  embrayage, cabrage, retour au sol, chute, sommet. Comparer à des mesures/vidéos réelles
  quand disponibles ; faire régler les paramètres par Kévin lors des essais.

## Expérience de jeu complète

Départ immédiatement compréhensible, menu sobre et original, garage et choix du proto,
entraînement, manches chronométrées, classement par distance et temps selon règles
validées, difficulté progressive, records locaux, replay/ghost et championnat.
Chronomètre fiable, redémarrage instantané, mise en pause, réglages accessibles, infos
utiles sans HUD envahissant. Feedback de vitesse, moteur, glissement, suspension,
chocs et terrain perceptible par l'image et le son ; pas de difficulté arbitraire.
Son moteur original ou enregistré/autorisé : variations de régime/charge/rapport,
échappement crédible, pneu sur terre, graviers, poussière, vent, public et ambiance.
Ne pas utiliser les sons d'un jeu commercial existant.

## Performance, architecture et qualité de livraison

- Babylon.js/TypeScript/Vite, système de physique découplé du rendu ; pas de réécriture
  sans justification. WebGL 2 stable ; WebGPU seulement après essais de compatibilité.
- Assets chargés par secteurs, GLB compressé si justifié, textures WebP/KTX2 selon
  compatibilité, mipmaps, instancing, culling, LOD, budgets VRAM/CPU/GPU, ombres locales
  et résolution adaptative. Réduire la quantité invisible avant la qualité visible.
- Réglages Ultra/Élevé/Équilibré/Fluide et mode compatible. Écran de chargement réellement
  fonctionnel, version visible, profilage FPS et frame-times, options de diagnostic.
- Contrôler le coût de chaque effet. Cible 60 FPS à 1080p sur RTX 3050 Laptop, mesurer
  moyenne, minimum/1% low et p95 des temps de frame sur parcours reproductible. Éviter
  les saccades, le chargement bloquant, l'accumulation de ressources et les pics JS.
- Tests unitaires + tests d'intégration + essai navigateur via commandes réelles.
  Inspecter des captures écran de la scène, vérifier shader/console/réseau, test du
  déploiement GitHub Pages et test clavier/manette. Aucun écran noir accepté.
- Construire par jalons réversibles ; l'utilisateur doit pouvoir jouer à la dernière
  version stable. Commits ciblés, PR, CI, revue, journal des changements, procédure de
  retour arrière. Les compétences Awesome GameDev Agent Skills (router, game-loop,
  game-visuals, web-game-playtest, input-systems, performance-optimization, game-feel)
  guident ce travail ; ne pas confondre leur installation avec une fonctionnalité du jeu.

## Ordre de réalisation et critères de passage

0. **Stabilité** : plus d'écran noir, modes de rendu testés, rapport Chrome de Kévin.
1. **Tranche verticale** : petit secteur de piste mais visuels réellement détaillés,
   moto/pilote crédibles, conduite testable et feedback sonore. Recevoir l'avis du pilote.
2. **Physique** : châssis, contacts/suspensions/traction/équilibre et calibration ;
   automatiser les tests des scénarios ; régler avec Kévin.
3. **Réalisme Arette** : données géoréférencées, profil réel, repères visuels et décor.
4. **Présentation et contenu** : proto #247 détaillé, animations, matériaux, effets,
   interface, essais chronométrés et compétition.
5. **Optimisation / sortie** : vérification réelle sur RTX 3050 laptop, options de
   qualité, lancement à froid, session complète, contrôles, erreurs, stabilité.

Pour chaque livraison, fournir : lien du build, version/commit, liste concrète des
modifications, captures réelles, tests réellement exécutés, performance mesurée avec
matériel indiqué, défauts connus, différence avec le jalon précédent, prochaine étape.
Si un critère échoue, corriger ou déclarer le blocage avant d'avancer. Ne jamais inventer
une mesure, cacher un défaut, livrer une simple maquette sous l'étiquette photoréaliste ou
promettre une qualité non obtenue.
