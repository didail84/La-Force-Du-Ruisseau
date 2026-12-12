# La Force du Ruisseau — fiche projet

**Suite** : Chantier (accent vert #1F7A52) · **Dépôt** : `didail84/la-force-du-ruisseau` · **Licence** : tous droits réservés (© Didier Beltran)
**Nom** : provisoire (proposé le 03/12/2026, pas encore confirmé par Didier).

## Besoin (Didier, 03/12/2026)
« Un logiciel qui puisse calculer la puissance et la poussée de l'eau sur un barrage dans un ruisseau » — tous les scénarios :
poussée et stabilité de l'ouvrage, crue, et puissance (y compris production d'électricité).

## Liste validée
1. Saisie du ruisseau : largeur, pente, rugosité, débit courant, débit de crue, module, nature du lit.
2. Types d'ouvrage : gabions, béton, maçonnerie, enrochement, digue en terre, batardeau sacs/big bags, écran madriers bois, palplanches (poids volumiques par défaut).
3. Résultats sur 3 cas (courant, crue, crue sans eau aval) : poussée, point d'application, sous-pression, sédiments (Rankine), glissement (frottement + butée de bêche à 50 %), renversement, tiers central, contrainte au sol, lame déversante, effort par pieu et flexion des madriers (écrans).
4. Schéma en coupe avec les flèches d'efforts.
5. Alertes quand un coefficient de sécurité n'est pas atteint (1,5 courant / 1,3 crue, réglables) + affouillement aval.
6. Rappel réglementaire : rubrique 3.1.1.0, classe de barrage (R214-112), débit réservé (L214-18).
7. Liens métier : Gabion Calepin Pro (calepinage), Berge & Bois (pieux, structure bois) — à brancher quand la suite Chantier sera unifiée.
8. Fiche PDF de synthèse (en-tête Compagnie des Forestiers), export CSV, sauvegarde JSON.
9. Puissance : puissance de la chute, micro-centrale (débit réservé, chute nette, rendement, énergie annuelle, machine adaptée), hydrolienne.
10. Outils : mesure du débit au flotteur, estimation par laisses de crue, comparaison des scénarios.
11. IA : conseil Gemini (appli) ou question copiée pour Claude (page Claude), étiqueté 🤖.
12. Contrôle qualité du socle (banc d'essai A/B/C/D, garde-fous, sources, signaler, journal).

## Version 1.1 (validée le 03/12/2026 : « Fais tout »)
1. Crue estimée par le bassin versant (rationnelle Montana/Kirpich, CRUPEDIX).
2. Ligne d'eau amont (remous RK4, débordement des berges).
3. Ouvrages annexes : échancrure, buse de vidange, seuil noyé (Villemonte).
4. Passage des poissons : chute franchissable par espèce, passe à bassins, rampe (Larinier ; Weibel, Peter & Schleiss).
5. Protection aval : ressaut (Bélanger), radier ≈ 6·y2, fosse, blocs (Isbash, C = 0,86, Δ = 1,65).
6. Érosion interne : Lane (C selon le lit, Lw = ΣLv + ΣLh/3).
7. Rangée par rangée (gabions, sacs, maçonnerie, béton) + Eurocode 7 simplifié (DA2 : 1,35 / γR;h 1,1 ; EQU : 1,1 / 0,9).
8. Rentabilité : débits mensuels, débits classés, recette, retour simple, VAN.
Laissé au bureau d'études : 2D, séisme, transport de sédiments, stabilité globale de talus.

## Version 2.0 (validée le 03/12/2026 : « Valide tout »)
1. Maquette 3D haute définition (Three.js r149 embarqué, hors ligne) : ouvrage pièce par pièce, ruisseau, eau animée, lame, écume, décor (arbres, roseaux, herbe, rochers), personnages (échelle), héron et canards, mini-pelle, dumper ; 5 étapes de chantier ; jour/soir/nuit ; 4 saisons ; 3 niveaux de qualité ; coupe animée ; efforts et cotes ; image HD ; vidéo .webm (appli).
2. Plans 2D : coupe longitudinale, coupe transversale, vue en plan, élévation aval ; cotation auto ; cartouche ; planche A3 PDF ; DXF R12 (mètres, calques) ; SVG.
3. Métré automatique (gabions calepinés, béton, maçonnerie, enrochement par calibre, terre, big bags, bois, palplanches, terrassement, batardeau, radier, tapis, buse, passe, végétalisation).
4. Devis : bibliothèque de prix (exemples à remplacer, import/export CSV), main-d'œuvre par poste, engins, pompage, frais/aléas/marge/TVA, prix lissés (hausse annuelle × délai), cadences → planning, variantes, devis PDF/CSV.
5. Note de calcul (16 chapitres) avec formules et substitutions, sommaire, pagination à l'impression.
6. Calculs : portance EN 1997-1 annexe D ; Bishop simplifié (berge retenue normale, vidange rapide, talus aval de digue) ; Khosla + Darcy/Dupuit ; Blum (écrans, pieux, module des palplanches) ; lit trapézoïdal ; hydrogramme triangulaire + laminage RK4 ; affouillement Veronese/Schoklitsch ; séisme pseudo-statique (zonage 2010, Westergaard) ; embâcle (tronc, radeau) ; EC7 DA1/DA2/DA3 + EQU ; sensibilité ±20 % ; Monte-Carlo (graine fixe).

## Choix techniques
- Electron 43.7.11 (même version que Berge & Bois), une seule page `app/index.html` = appli + page Claude (mode réduit si `window.fdrDesk` absent).
- Moteur pur `app/calculs.js` (utilisable sous Node). Point d'entrée surveillé : `fdrCalculer`.
- Données : `localStorage` clé `fdr-donnees`, format v1, migration `FDR_MIGRER` (ajouter une étape par version).
- PDF : `printToPDF` dans l'appli, impression du navigateur dans la page Claude.
- Le dépôt `didail84/socle` n'existe pas encore : `qualite.js` (socle qualité 1.0.0) est copié de Berge & Bois 1.1.0.

## Méthodes et hypothèses
- γw = 9,81 kN/m³ ; poussée amont avec lame : F = γ·L·(hd·H + H²/2).
- Sous-pression linéaire amont → aval × coefficient cU (1 sans drainage).
- Poids de l'eau posée sur les parements amont (lame comprise) et aval.
- Seuil : Q = Cd·L·√(2g)·h^1,5 ; hauteur normale Manning-Strickler (lit rectangulaire).
- Vitesse au pied ≈ √(2g(H + 1,5·hc)) (estimation) comparée à une vitesse admissible du lit (ordre de grandeur).
- Bois : C24, classe de service 3, kmod 0,50 (permanent) / 0,70 (crue), γM 1,3, charges ×1,35.
- Micro-centrale : P = ρ·g·Q·Hnette·η, Q turbiné = min(module − réservé, débit d'équipement), chute brute = H − aval au module.

## Cas réels à fournir (jeu d'essai D)
À demander à Didier : 2 ou 3 ouvrages réels (seuil gabions, batardeau de chantier, écran bois) avec leurs dimensions et, si possible, une note de calcul de bureau d'études → `app/qualite/cas-reels.js`.

## Historique

- 2026-12-12 — **2.5.0** : socle 3.3.0 « Partager » (envoyer par WhatsApp ou mail avec PDF de l’écran, contacts communs, impression avec en-tête et mention ©, numérisation scanner / caméra / photo en PDF, documents et photos par dossier).

- 2026-12-09 — **2.4.1** : série de tests commune (socle 3.1) ; Fiabilité : une hauteur ou une dimension impossible (ex. 99 999 999 999 m) ne fige plus le logiciel : la valeur est ramenée à sa limite et signalée ; Maquette 3D : au-delà de 4 000 cages, un bloc par rangée (évite le plantage de la fenêtre sur un très grand ouvrage) ; Banc d’essai : 4 nouveaux cas (sédiments, séisme, pieux bois, laminage de crue) ajoutés grâce au « test du test »
- 2026-12-05 — **2.4.0** : socle 3.0.0 « Le Carrefour » (réglages communs, registre et lancement des logiciels, Ctrl+Maj+K, rangement de la fenêtre, panneaux redimensionnables, dispositions, mode chantier, presse-papiers chantier, envois entre logiciels, Quoi de neuf, Prochainement, Mon idée, astuces, santé).
- **1.0.0** (03/12/2026) — première version. Banc d'essai : 25/25 cas, 204 contrôles.
- **2.3.0** (04/12/2026) — socle commun 2.0.1 en mode intégré : sauvegardes automatiques (Documents/Didail/Sauvegardes) et restauration, Ctrl+Z / Ctrl+Maj+Z sur les études, corbeille 30 jours, base commune (chantier de chaque étude partagé), plantages, verrouillage, mode démo ; bouton « ⚙ Sauvegardes et réglages » dans la barre d'état ; Ctrl+K, thème, 🛡 et sauvegarde .zip du logiciel conservés. Nouveau cas du banc « 2.3 — Socle commun branché » ; `npm test` lance aussi le banc du socle (68 cas).
- **2.2.0** (03/12/2026) — module « Photos du site » validé (« je valide tout fais tout ») : photothèque, plan des prises de vue, mesure et tracé sur photo (étalon, rectangle/homographie, profil, niveau d’eau), photomontage (pose par homographie + rendu Three.js transparent), import OBJ/PLY (alignement PCA, profils, MNT, volumes), suivi et visites, IA sur photo, sauvegarde .zip. Photos stockées hors JSON (userData/photos via IPC ; mémoire dans la page Claude). Format de données v3. Jeu d’essai : 9 photos de Didier, sans cote mesurée (contrôle des mesures en attente).
- **2.1.0** (03/12/2026) — rubrique « Bibliothèque d’ouvrages » (29 références vérifiées dans les catalogues, 16 gratuites en ligne), lectures conseillées selon l’étude, « Pour aller plus loin » sous les rubriques, références dans la note de calcul, ma bibliothèque (état, notes, ajouts, CSV, PDF). Banc d'essai : 44/44 cas, 596 contrôles. Données : `biblio` ajouté par la migration.
- **2.0.0** (03/12/2026) — maquette 3D, plans 2D/DXF, métré, devis, note de calcul, calculs avancés. Banc d'essai : 43/43 cas, 405 contrôles. Format de données v2 (bibliothèque de prix, options de devis) avec migration depuis v1.
- **1.1.0** (03/12/2026) — les 8 compléments ci-dessus. Banc d'essai : 35/35 cas, 337 contrôles. Migration : les études 1.0 gardent leurs valeurs, nouveaux champs par défaut (aucune annexe).

## Propriété (2026-12-11)
- Mention « © DIDIER BELTRAN — Toute reproduction et modification du logiciel est interdite. » en bas de la fenêtre (barre d'état) et dans « À propos » — socle 3.2.0 pour les logiciels JavaScript, étiquette permanente de la barre d'état pour les logiciels Python. Licence : tous droits réservés (fichier `LICENSE`, `"license": "UNLICENSED"`), validé par Didier le 11/12/2026.
