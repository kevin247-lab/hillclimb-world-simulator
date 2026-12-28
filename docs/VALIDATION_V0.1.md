# Validation V0.1

- Node 24 : 6/6 tests de logique réussis (repos/démarrage, embrayage, frein, sommet, sortie de piste, relief).
- `npm run build` : TypeScript et Vite réussis. Avertissement de taille du bundle principal (~7,43 Mo minifié, ~1,66 Mo gzip). Optimisation du chargement à faire.
- Chromium headless, 1280×720, WebGL 2 / SwiftShader (rendu logiciel, pas RTX 3050) : écran de départ inspecté, accélérateur W et position pilote E maintenus, distance 0 → 3 m, vitesse 51 km/h, changement de caméra C, bouton de reprise → distance 0 et état prêt. Aucun message d'erreur console ni exception JavaScript capturée.
- Observations : maquette visuelle procédurale (arbres, moto/pilote), pas de photoréalisme ; FPS faibles en rendu logiciel (4–14). Ces valeurs ne prédisent pas les performances sur un GPU physique.
- Restent à tester : GPU WebGPU, manette réelle, manche entière au clavier en temps réel, stabilité et performance sur la RTX 3050 Laptop, véritable relief d'Arette. Le test numérique réussit la montée complète avec conduite assistée par un script de test ; cela ne valide pas la mécanique réelle.
