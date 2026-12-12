/* La Force du Ruisseau — historique des versions (affiché dans 🛡 › Versions). Le plus récent en premier. */
window.QUALITE_JOURNAL = [
  {version: '2.5.0', date: '2026-12-12', lignes: [
    "Socle 3.3 « Partager » : Envoyer (📤 en bas de la fenêtre, Ctrl+Maj+E) : par WhatsApp ou par mail, avec le PDF de l’écran affiché ; carnet de contacts commun à tous les logiciels. Imprimer (🖨, Ctrl+P) : avec l’en-tête de la société, la date, les numéros de page et la mention © DIDIER BELTRAN en pied de page. Documents et photos (📎, Ctrl+Maj+J) : pièces jointes rangées par dossier ; Numériser avec le scanner de l’ordinateur, la caméra ou une photo — recadrée, contrastée, plusieurs pages réunies en un seul PDF."
  ]},
  {version: '2.4.1', date: '2026-12-09', lignes: [
    "Fiabilité : une hauteur ou une dimension impossible (ex. 99 999 999 999 m) ne fige plus le logiciel : la valeur est ramenée à sa limite et signalée.",
    "Maquette 3D : au-delà de 4 000 cages, un bloc par rangée (évite le plantage de la fenêtre sur un très grand ouvrage).",
    "Banc d’essai : 4 nouveaux cas (sédiments, séisme, pieux bois, laminage de crue) ajoutés grâce au « test du test »."
  ]},
  {version: '2.4.0', date: '2026-12-05', lignes: [
    'Socle 3.0 « Le Carrefour » : réglages communs à tous les logiciels, Ctrl+Maj+K pour passer d’un logiciel à l’autre, rangement de la fenêtre (Ctrl+Alt+flèches), panneaux redimensionnables, mode chantier, presse-papiers chantier, Quoi de neuf, Prochainement et Mon idée.'
  ]},
  {version: '2.3.0', date: '2026-12-04', lignes: [
    'Socle commun des logiciels de Didier : bouton « ⚙ Sauvegardes et réglages » en bas (ou Ctrl+,) — sauvegardes automatiques dans Documents/Didail/Sauvegardes (une par jour, toutes les 30 min si modifié, avant chaque mise à jour), restauration en un clic, 2ᵉ copie vers un NAS ou Drive.',
    'Annuler / Rétablir (Ctrl+Z / Ctrl+Maj+Z) sur les études, corbeille 30 jours.',
    'Base commune : le chantier de chaque étude est partagé avec Roseau Gestion, PhotoMaster, la Vigie des Risques…',
    'Journal des plantages avec signalement GitHub prérempli, code de verrouillage, mode démo, profils.'
  ]},
  {version: '2.2.0', date: '2026-12-03', lignes: [
    'Nouvelle rubrique « Photos du site » : photothèque par étude (date, GPS, focale lus dans la photo), étapes, légendes, étiquettes, recherche.',
    'Plan des prises de vue : photos placées à la souris ou d’après leur GPS, avec la direction de visée.',
    'Mesurer et tracer sur photo : étalon 2 points ou rectangle connu (redressement de perspective), mesures, profil en travers (largeur, berges, fruit, débit à pleins bords), niveau d’eau ; envoi au scénario et lit réel.',
    'Photomontage : position de l’appareil retrouvée par 4 points au sol, ouvrage 3D incrusté sur la photo, enregistré pour le devis et la note.',
    'Modèle 3D importé (OBJ, PLY ascii ou binaire) : axe du ruisseau trouvé seul, pente, profils en travers, volume retenu, déblai d’emprise, nuage de points dans la maquette.',
    'Maquette 3D : panneaux photo cliquables, lit réel, texture de berge tirée d’une photo. Plans : coupe avec le lit réel et bande de photos. Note : reportage photographique. Devis : photomontage en tête.',
    'Suivi : comparaison avant/après à rideau, fiches de visite avec désordres et photos (PDF). Lecture des photos par l’IA (Gemini ou réponse collée), étiquetée 🤖.',
    'Sauvegarde complète .zip (études + photos + modèles). Format de données v3 avec migration ; jeu d’essai : 9 photos du ruisseau de Didier.'
  ]},
  {version: '2.1.0', date: '2026-12-03', lignes: [
    'Nouvelle rubrique « Bibliothèque d’ouvrages » : 29 livres, guides et normes (petits barrages, hydraulique, rivières, passes à poissons, génie végétal, gabions et enrochements, micro-hydroélectricité, Eurocodes), dont 16 lisibles gratuitement en ligne.',
    'Lectures conseillées selon l’étude ouverte, liens « Pour aller plus loin » en bas des rubriques de calcul, références bibliographiques ajoutées à la note de calcul.',
    'Ma bibliothèque : je l’ai / lu / à acheter, notes personnelles, ajout de ses propres livres, export CSV et liste PDF.'
  ]},
  {version: '2.0.0', date: '2026-12-03', lignes: [
    'Maquette 3D haute définition : ouvrage pièce par pièce (cages de gabions, madriers, pieux, palplanches, blocs, big bags), eau animée, lame et écume, décor, personnages, animaux, engins, étapes du chantier, lumière et saisons, coupe animée, image HD, vidéo.',
    'Plans 2D cotés (coupe longitudinale, coupe transversale, vue en plan, élévation aval), cartouche Compagnie des Forestiers, planche A3 PDF, export DXF et SVG.',
    'Métré automatique, bibliothèque de prix modifiable (import/export CSV), prix lissés, planning, comparaison des variantes, devis PDF et CSV.',
    'Note de calcul complète façon bureau d’études (16 chapitres, formules avec valeurs remplacées).',
    'Calculs avancés : portance du sol, Bishop, Khosla, débit de fuite, Blum, lit trapézoïdal, hydrogramme et laminage, affouillement (Veronese, Schoklitsch), séisme (Westergaard), embâcle, Eurocode 7 (approches 1, 2, 3), sensibilité, Monte-Carlo.',
    'Écrans : fiche par défaut portée à 3 m et pieux Ø 30 cm (la méthode de Blum demande ≈ 2,9 m pour 1 m de retenue).',
    'Banc d’essai : 43 cas.'
  ]},
  {version: '1.1.0', date: '2026-12-03', lignes: [
    'Ouvrages annexes : échancrure dans la crête et buse de vidange ; seuil noyé corrigé par la formule de Villemonte.',
    'Ligne d’eau amont : courbe de remous calculée pas à pas, longueur du remous, débordement des berges.',
    'Protection aval : ressaut hydraulique, longueur de radier, profondeur de fosse, taille des blocs (Isbash).',
    'Érosion interne : règle de Lane (bêches amont et aval, tapis étanche, fiche des écrans).',
    'Rangée par rangée : stabilité au-dessus de chaque joint (gabions, sacs, maçonnerie, béton) ; option Eurocode 7 simplifiée.',
    'Débits et crue : crue du bassin versant par la méthode rationnelle (Montana, Kirpich) et par CRUPEDIX.',
    'Passage des poissons : passe à bassins (chute, volume, fente) et rampe en enrochements selon l’espèce.',
    'Rentabilité de la micro-centrale : débits mensuels, débits classés, recette, retour sur investissement, VAN.',
    'Les études de la version 1.0 s’ouvrent sans perte ; les nouvelles vérifications peuvent changer leur verdict.',
    'Banc d’essai : 35 cas, 337 contrôles.'
  ]},
  {version: '1.0.0', date: '2026-12-03', lignes: [
    'Première version : poussée de l’eau, sous-pression, sédiments, glissement, renversement, tiers central et contrainte au sol pour 8 types d’ouvrages (gabions, béton, maçonnerie, enrochement, digue en terre, batardeau sacs/big bags, écran madriers, palplanches).',
    'Trois cas de charge à chaque calcul : débit courant, crue, crue sans eau à l’aval.',
    'Lame déversante en crue, hauteur d’eau normale (Manning-Strickler), mesure du débit au flotteur, estimation par laisses de crue.',
    'Puissance de la chute, risque d’affouillement, micro-centrale (débit réservé, chute nette, choix de la machine) et hydrolienne.',
    'Repères réglementaires : rubrique 3.1.1.0, classe de barrage (R214-112), débit réservé (L214-18).',
    'Comparaison des scénarios, fiche PDF, export CSV, sauvegarde JSON, conseil IA (Gemini ou Claude).',
    'Contrôle qualité intégré dès la première version (banc d’essai, garde-fous, sources, signaler une erreur).'
  ]}
];
