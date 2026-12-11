# La Force du Ruisseau

Logiciel de pré-dimensionnement, de chiffrage et de maquette 3D des seuils, petits barrages et batardeaux de ruisseau :
poussée de l'eau, sous-pression, stabilité (glissement, renversement, tiers central, sol),
crue et lame déversante, affouillement, puissance de la chute, micro-centrale et hydrolienne,
repères réglementaires (loi sur l'eau).

- Application Windows / Mac (Electron) et page Claude en mode réduit (même code).
- Contrôle qualité intégré : `npm test` lance le banc d'essai (valeurs calculées à la main,
  double calcul, non-régression). Un seul cas faux bloque la fabrication d'une version.

```
npm install
npm start        # lancer l'appli
npm test         # banc d'essai
npm run figer    # nouvelle référence de non-régression (après vérification !)
npm run dist:win / dist:mac
```

⚠️ Pré-dimensionnement : tout ouvrage important doit être validé par un bureau d'études.

© DIDIER BELTRAN — Toute reproduction et modification du logiciel est interdite. Tous droits réservés (voir LICENSE).

## Version 2.0
Maquette 3D (Three.js r149, licence MIT, embarqué dans app/lib), plans 2D et DXF, métré, devis, note de calcul, calculs géotechniques et hydrauliques avancés.
