/* =====================================================================
 *  La Force du Ruisseau — Bibliothèque d'ouvrages de référence (2.1)
 *  Livres, guides et normes sur les petits barrages, seuils, rivières,
 *  passes à poissons, génie végétal et micro-hydroélectricité.
 *  Fiches vérifiées dans les catalogues (OFB/OIEau, HAL INRAE, CFBR,
 *  bibliothèques universitaires, ADEME, OFEN) le 03/12/2026.
 *  etat : 'verifie' = fiche contrôlée dans un catalogue · 'source' = norme
 *         connue, référence à contrôler chez l'éditeur.
 *  liens : uniquement des documents mis en ligne gratuitement par leur
 *          éditeur ou une archive ouverte.
 * ===================================================================== */
(function (racine) {
  'use strict';

  var THEMES = {
    barrages: 'Petits barrages et seuils',
    hydraulique: 'Hydraulique',
    rivieres: 'Rivières et érosion',
    poissons: 'Passes à poissons',
    vegetal: 'Génie végétal et berges',
    materiaux: 'Gabions et enrochements',
    energie: 'Micro-hydroélectricité',
    normes: 'Normes et Eurocodes'
  };
  var NIVEAUX = {1: 'Pour démarrer', 2: 'Technique', 3: 'Expert'};

  /* rubriques : où le livre sert dans le logiciel (id de vue ou de sous-onglet du calcul) */
  var LIVRES = [
    {id: 'cfbr-petits-barrages', titre: 'Petits barrages — recommandations pour la conception, la réalisation et le suivi',
      auteurs: 'Comité français des grands barrages, coordination Gérard Degoutte', editeur: 'Cemagref Éditions / ENGREF', annee: '1997, rééd. 2002', isbn: '2-85362-448-X',
      themes: ['barrages'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://barrages-cfbr.eu/IMG/pdf/pb2002-fr.pdf',
      resume: 'La référence française des petits barrages : choix du site et du type, conception, mise en œuvre, qualité de l’eau, auscultation, contrôles et entretien. Nombreux tableaux et figures.',
      pourquoi: 'Base des vérifications de stabilité, de l’évacuation des crues et de l’érosion interne.',
      rubriques: ['calcul:stab', 'debit', 'calcul:erosion']},
    {id: 'royet-surveillance', titre: 'La surveillance et l’entretien des petits barrages',
      auteurs: 'Paul Royet', editeur: 'Cemagref', annee: '2006', isbn: '2-85362-662-8',
      themes: ['barrages'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://www.nouvelle-aquitaine.developpement-durable.gouv.fr/IMG/pdf/2006_surveillanceentretienpetitsbarrages.pdf',
      resume: 'Inspection visuelle, auscultation et entretien courant des barrages de moins de 20 m, avec fiches pratiques et rôle de chacun (propriétaire, exploitant, bureau d’études, service du contrôle).',
      pourquoi: 'Pour la vie de l’ouvrage après le chantier : visites, désordres à surveiller, entretien.',
      rubriques: ['regle']},
    {id: 'cfbr-evacuateurs', titre: 'Recommandations pour le dimensionnement des évacuateurs de crues de barrages',
      auteurs: 'CFBR — groupe de travail (Le Delliou, Degoutte, Lang, Lempérière et al.)', editeur: 'Comité français des barrages et réservoirs', annee: '2013',
      themes: ['barrages', 'hydraulique'], niveau: 3, gratuit: true, etat: 'verifie',
      lien: 'https://hal.inrae.fr/hal-02598626/document',
      resume: 'Choix de la crue de projet et dimensionnement des évacuateurs selon la classe et les enjeux de l’ouvrage.',
      pourquoi: 'Pour choisir la crue de calcul et vérifier que la lame déversante passe sans danger.',
      rubriques: ['debit', 'calcul:ligne']},
    {id: 'merckle-ralentissement', titre: 'Petits barrages de ralentissement dynamique en Seine-Maritime — principes de conception et de réalisation',
      auteurs: 'S. Mercklé, P. Royet', editeur: 'Cemagref (rapport technique)', annee: '2010', pages: 32,
      themes: ['barrages'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://hal.inrae.fr/hal-02593302',
      resume: 'Conception, réhabilitation et réalisation de petits ouvrages écrêteurs de crues.',
      pourquoi: 'Exemple concret de petits ouvrages qui retiennent la crue (effet de la retenue).',
      rubriques: ['debit']},
    {id: 'durand-afrique', titre: 'Technique des petits barrages en Afrique sahélienne et équatoriale',
      auteurs: 'J.-M. Durand, P. Royet, P. Mériaux', editeur: 'Cemagref Éditions', annee: '1999', pages: 415, isbn: '2-85362-511-7',
      themes: ['barrages', 'materiaux'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://hal.inrae.fr/hal-02578000',
      resume: 'Petits barrages en terre et seuils rustiques, déversoirs en gabions, méthodes simples de chantier.',
      pourquoi: 'Très pratique pour les ouvrages rustiques (terre, gabions) faits avec peu de moyens.',
      rubriques: ['calcul:stab', 'calcul:rangs']},
    {id: 'peyras-gradins', titre: 'Écoulement et dissipation sur les déversoirs en gradins de gabions',
      auteurs: 'L. Peyras, P. Royet, G. Degoutte', editeur: 'Article de recherche (Cemagref)', annee: '',
      themes: ['materiaux', 'hydraulique'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Essais sur déversoirs en marches de gabions, nus ou protégés par une galette béton quand la crue charrie des matériaux.',
      pourquoi: 'Pour un seuil en gabions par marches : dissipation de l’énergie et protection des marches.',
      rubriques: ['calcul:aval', 'calcul:rangs']},
    {id: 'degoutte-rivieres', titre: 'Diagnostic, aménagement et gestion des rivières — hydraulique et morphologie fluviales appliquées',
      auteurs: 'Gérard Degoutte', editeur: 'Tec & Doc — Lavoisier', annee: '2e éd.', pages: 394, isbn: '2-7430-0877-6',
      themes: ['rivieres', 'hydraulique', 'barrages'], niveau: 2, gratuit: false, etat: 'verifie',
      resume: 'Écoulement à surface libre, transport solide, berges et ripisylve, rivières endiguées, protection de berges, crues, entretien et un chapitre sur les seuils en rivière. Lexique de 256 termes.',
      pourquoi: 'Le livre de chevet du chef de chantier rivière : ligne d’eau, affouillement, protection de berge, seuils.',
      rubriques: ['calcul:ligne', 'calcul:aval', 'calcul:sol']},
    {id: 'degoutte-cours', titre: 'Hydraulique et dynamique fluviale (cours)',
      auteurs: 'Gérard Degoutte', editeur: 'ENGREF', annee: '2001',
      themes: ['rivieres', 'hydraulique'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://www.ancientportsantiques.com/wp-content/uploads/Documents/ENGINEERING/Fluvial/Degoutte2001-HydrauliqueFluviale.pdf',
      resume: 'Version cours du livre précédent : écoulements, transport solide, profondeur des fonds remaniés, méandres, évolution des rivières aménagées.',
      pourquoi: 'À lire gratuitement en attendant le livre : affouillement et ligne d’eau.',
      rubriques: ['calcul:ligne', 'calcul:aval']},
    {id: 'larinier-passes', titre: 'Passes à poissons — expertise, conception des ouvrages de franchissement',
      auteurs: 'M. Larinier, J.-P. Porcher, F. Travade, C. Gosset', editeur: 'Conseil supérieur de la pêche (OFB)', annee: '1994',
      themes: ['poissons'], niveau: 3, gratuit: true, etat: 'verifie',
      lien: 'https://www.documentation.eauetbiodiversite.fr/notice/passes-a-poissons-expertise-conception-des-ouvrages-de-franchissement0',
      resume: 'Implantation des passes, passes à bassins, prébarrages, rivières artificielles, passes à ralentisseurs, écluses et ascenseurs, franchissement des buses et des seuils en enrochements, aloses et anguilles.',
      pourquoi: 'La source des chutes et puissances par bassin utilisées dans « Passage des poissons ».',
      rubriques: ['poissons']},
    {id: 'bfpp-1992', titre: 'Bulletin français de la pêche et de la pisciculture n° 326-327 — chapitres 11 et 12',
      auteurs: 'J.-P. Porcher, M. Larinier, F. Travade', editeur: 'BFPP (Knowledge & Management of Aquatic Ecosystems)', annee: '1992',
      themes: ['poissons'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://www.kmae-journal.org/articles/kmae/pdf/1992/04/kmae199232632711.pdf',
      resume: 'Conception d’un projet de passe (relevés, débits d’étiage et de crue), suivi de chantier, coûts, puis contrôle du fonctionnement des passes.',
      pourquoi: 'Pour monter le dossier d’une passe et en estimer le coût.',
      rubriques: ['poissons', 'devis']},
    {id: 'rmc-guide4', titre: 'Libre circulation des poissons migrateurs et seuils en rivière (guide technique n° 4)',
      auteurs: 'Agence de l’eau Rhône-Méditerranée-Corse', editeur: 'SDAGE RMC', annee: '',
      themes: ['poissons', 'barrages'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://www.rhone-mediterranee.eaufrance.fr/sites/sierm/files/content/migrate_documents/guide-tech-4.pdf',
      resume: 'Seuils franchissables dès la conception, types de passes, dévalaison, critères de choix, implantation et estimation des coûts.',
      pourquoi: 'Le plus accessible pour décider s’il faut une passe et laquelle — et c’est dans ton bassin.',
      rubriques: ['poissons', 'regle']},
    {id: 'genie-vegetal-manuel', titre: 'Le génie végétal — un manuel technique au service de l’aménagement et de la restauration des milieux aquatiques',
      auteurs: 'Philippe Adam, Nicolas Debiais, François Gerber, Bernard Lachat', editeur: 'La Documentation française', annee: '',
      themes: ['vegetal', 'rivieres'], niveau: 1, gratuit: false, etat: 'verifie',
      resume: 'Techniques et conditions de réussite ou d’échec : ensemencement, géotextiles biodégradables, boutures, peignes, fascines, caissons végétalisés.',
      pourquoi: 'Pour végétaliser les berges autour de l’ouvrage et protéger les rives sans béton.',
      rubriques: ['calcul:sol', 'devis']},
    {id: 'zeh-ofev', titre: 'Génie biologique et aménagement de cours d’eau : méthodes de construction (guide pratique)',
      auteurs: 'Helgard Zeh', editeur: 'Office fédéral de l’environnement (Suisse)', annee: '2010', pages: 59,
      themes: ['vegetal'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://www.bafu.admin.ch/dam/bafu/fr/dokumente/naturgefahren/uw-umwelt-wissen/ingenieurbiologischebauweisenimnaturnahenwasserbau.pdf.download.pdf/genie_biologiqueetamenagementdecoursdeaumethodesdeconstruction.pdf',
      resume: 'Fiches de construction d’ouvrages végétaux en cours d’eau, avec matériaux et développement de la végétation.',
      pourquoi: 'Fiches courtes, faciles à emmener sur le chantier.',
      rubriques: ['devis']},
    {id: 'gv-montagne', titre: 'Génie végétal en rivière de montagne — connaissances et retours d’expériences',
      auteurs: 'L. Bonin, A. Evette, P.-A. Frossard, P. Prunier, D. Roman et al.', editeur: 'Irstea / hepia', annee: '2013',
      themes: ['vegetal', 'rivieres'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://hal.inrae.fr/hal-02598614v1/document',
      resume: 'Fonctionnement des cours d’eau à forte pente, choix des espèces et des techniques végétales, quand et comment protéger.',
      pourquoi: 'Pour les ruisseaux pentus et torrentiels (chocs, transport solide).',
      rubriques: ['calcul:aval']},
    {id: 'hager-schleiss', titre: 'Constructions hydrauliques — écoulements stationnaires (Traité de génie civil, vol. 15)',
      auteurs: 'Willi H. Hager, Anton J. Schleiss (1re éd. Sinniger et Hager)', editeur: 'Presses polytechniques et universitaires romandes', annee: '2009', pages: 616, isbn: '978-2-88074-746-6',
      themes: ['hydraulique', 'barrages'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Déversoirs, ressaut, dissipateurs d’énergie, prises d’eau, avec théorie, essais et exemples de calcul.',
      pourquoi: 'La référence pour le déversoir, le ressaut et le bassin de dissipation à l’aval.',
      rubriques: ['calcul:aval', 'calcul:ligne']},
    {id: 'graf-fluviale', titre: 'Hydraulique fluviale (Traité de génie civil, vol. 16, tomes 1 et 2)',
      auteurs: 'Walter H. Graf, Mustafa S. Altinakar', editeur: 'Presses polytechniques et universitaires romandes', annee: 'tome 1 : 1993', isbn: '2-88074-300-1 (tome 2, 378 p.)',
      themes: ['hydraulique', 'rivieres'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Tome 1 : écoulement permanent uniforme et non uniforme (courbes de remous). Tome 2 : écoulement non permanent et transport solide. Exercices corrigés.',
      pourquoi: 'Pour la courbe de remous amont et le charriage.',
      rubriques: ['calcul:ligne']},
    {id: 'graf-hydrodynamique', titre: 'Hydrodynamique — une introduction (Traité de génie civil, vol. 14)',
      auteurs: 'Walter H. Graf, Mustafa S. Altinakar', editeur: 'Presses polytechniques et universitaires romandes', annee: '1995 (2e éd.)', pages: 481, isbn: '2-88074-292-7',
      themes: ['hydraulique'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Mécanique des fluides appliquée à l’eau, plus de 200 exercices.',
      pourquoi: 'Pour comprendre d’où viennent la poussée hydrostatique et Bernoulli.',
      rubriques: ['calcul:stab']},
    {id: 'lencastre', titre: 'Hydraulique générale',
      auteurs: 'Armando Lencastre', editeur: 'Eyrolles / SAFEGE', annee: '1995 (éd. revue et augmentée)', pages: 633, isbn: '2-212-01894-0',
      themes: ['hydraulique'], niveau: 2, gratuit: false, etat: 'verifie',
      resume: 'Le formulaire classique des hydrauliciens : déversoirs, orifices, canaux, pertes de charge, ressaut.',
      pourquoi: 'Pour retrouver une formule ou un coefficient de débit (Cd, Strickler).',
      rubriques: ['calcul:stab', 'debit']},
    {id: 'carlier', titre: 'Hydraulique générale et appliquée',
      auteurs: 'Michel Carlier', editeur: 'Eyrolles (collection EDF)', annee: '1972, rééd. 1986', pages: 565,
      themes: ['hydraulique'], niveau: 2, gratuit: false, etat: 'verifie',
      resume: 'Cours complet de l’école EDF : écoulements en charge et à surface libre, ouvrages, machines.',
      pourquoi: 'Complément du Lencastre, très orienté pratique.',
      rubriques: ['calcul:ligne']},
    {id: 'bremen-ressaut', titre: 'Ressaut hydraulique et bassins amortisseurs — aspects hydrauliques particuliers',
      auteurs: 'R. Bremen (dir. R. Sinniger)', editeur: 'EPFL — Laboratoire de constructions hydrauliques', annee: '1996',
      themes: ['hydraulique'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Ressaut hydraulique et conception des bassins d’amortissement.',
      pourquoi: 'Pour aller plus loin sur le ressaut à l’aval du seuil.',
      rubriques: ['calcul:aval']},
    {id: 'rock-manual', titre: 'Guide Enrochement — l’utilisation des enrochements dans les ouvrages hydrauliques (Rock Manual, version française)',
      auteurs: 'CIRIA, CUR, CETMEF', editeur: 'CETMEF', annee: '2009', isbn: '978-2-11-098518-7',
      themes: ['materiaux', 'rivieres'], niveau: 3, gratuit: false, etat: 'verifie',
      resume: 'Propriétés des blocs, calibres, stabilité des enrochements sous le courant, filtres, mise en œuvre.',
      pourquoi: 'Pour la taille des blocs de la protection aval et des seuils en enrochements.',
      rubriques: ['calcul:aval', 'devis']},
    {id: 'gabions-afrique', titre: 'Les ouvrages en gabions (techniques rurales en Afrique)',
      auteurs: 'Société générale (pour le Secrétariat d’État aux affaires étrangères)', editeur: 'Ministère de la Coopération', annee: '1968',
      themes: ['materiaux', 'barrages'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://nl.ircwash.org/sites/default/files/201-2702.pdf',
      resume: 'Montage et remplissage des gabions, seuils et petits barrages en gabions.',
      pourquoi: 'Vieux mais très concret pour le montage des cages et la conception des seuils.',
      rubriques: ['calcul:rangs', 'devis']},
    {id: 'ademe-2003', titre: 'Guide pour le montage de projets de petite hydroélectricité',
      auteurs: 'ADEME', editeur: 'ADEME', annee: '2003', pages: 159,
      themes: ['energie'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://www.pseau.org/outils/ouvrages/ademe_guide_pour_le_montage_de_projets_de_petite_hydroelectricite_2003.pdf',
      resume: 'Fiches : choix du site, puissance, génie civil, impacts, coût d’installation, prévisions d’exploitation, rentabilité.',
      pourquoi: 'La méthode suivie dans « Puissance & rentabilité ».',
      rubriques: ['energie']},
    {id: 'ademe-2024', titre: 'Guides hydroélectricité Bourgogne-Franche-Comté — démarches administratives et techniques / montage juridique et financier',
      auteurs: 'ADEME Bourgogne-Franche-Comté et partenaires', editeur: 'ADEME', annee: '2024',
      themes: ['energie'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://agir.ademe.fr/sites/default/files/Guide hydroélectricité - démarches administratives%2C techniques et continuité écologique - nov 2024.pdf',
      resume: 'Démarches, continuité écologique, droits fondés en titre (moulins), montage juridique et financier.',
      pourquoi: 'Le plus récent : pour un moulin ou un ancien seuil qu’on veut équiper.',
      rubriques: ['energie', 'regle']},
    {id: 'france-hydro-2011', titre: 'Vers la centrale hydroélectrique du XXIe siècle',
      auteurs: 'France Hydro Électricité', editeur: 'France Hydro Électricité', annee: '2011',
      themes: ['energie', 'poissons'], niveau: 1, gratuit: true, etat: 'verifie',
      lien: 'https://www.moulinsdefrance.org/wp-content/uploads/2018/09/Guide_centrale_XXIe.pdf',
      resume: 'Petites centrales respectueuses des milieux : sites neufs et rénovation.',
      pourquoi: 'Pour concilier production et passage des poissons.',
      rubriques: ['energie', 'poissons']},
    {id: 'ofen-guide', titre: 'Guide pratique pour la réalisation de petites centrales hydrauliques',
      auteurs: 'Office fédéral de l’énergie (programme PACER)', editeur: 'OFEN (Suisse)', annee: '1992', pages: 96, isbn: '3-905232-20-0',
      themes: ['energie'], niveau: 2, gratuit: true, etat: 'verifie',
      lien: 'https://pubdb.bfe.admin.ch/fr/publication/download/2330',
      resume: 'Dimensionnement d’une petite centrale (chute, débit, turbine) et calcul de rentabilité.',
      pourquoi: 'Pour le choix de la turbine et du débit d’équipement.',
      rubriques: ['energie']},
    {id: 'ec7', titre: 'NF EN 1997-1 — Eurocode 7 : calcul géotechnique',
      auteurs: 'AFNOR / CEN', editeur: 'AFNOR', annee: '2005 + annexe nationale',
      themes: ['normes'], niveau: 3, gratuit: false, etat: 'source',
      resume: 'Approches de calcul, coefficients partiels, portance (annexe D), glissement et renversement.',
      pourquoi: 'Utilisée dans les onglets « Sol et portance » et « Eurocode 7 ».',
      rubriques: ['calcul:ec7', 'calcul:sol']},
    {id: 'ec5', titre: 'NF EN 1995-1-1 — Eurocode 5 : structures en bois',
      auteurs: 'AFNOR / CEN', editeur: 'AFNOR', annee: '2005 + annexe nationale',
      themes: ['normes'], niveau: 3, gratuit: false, etat: 'source',
      resume: 'Résistance des bois (C24…), coefficients kmod et γM.',
      pourquoi: 'Utilisée pour les madriers des écrans en bois.',
      rubriques: ['calcul:ecran']},
    {id: 'ec8', titre: 'NF EN 1998 — Eurocode 8 : calcul des structures pour leur résistance aux séismes',
      auteurs: 'AFNOR / CEN', editeur: 'AFNOR', annee: '2005 + annexes nationales',
      themes: ['normes'], niveau: 3, gratuit: false, etat: 'source',
      resume: 'Zones de sismicité et accélérations de référence, méthode pseudo-statique.',
      pourquoi: 'Utilisée dans l’onglet « Actions accidentelles ».',
      rubriques: ['calcul:accid']}
  ];

  var NOM_RUBRIQUE = {
    'calcul:stab': 'Stabilité', 'calcul:sol': 'Sol et portance', 'calcul:ecran': 'Écrans', 'calcul:ligne': 'Ligne d’eau',
    'calcul:aval': 'Protection aval', 'calcul:erosion': 'Infiltration', 'calcul:rangs': 'Rangées', 'calcul:accid': 'Actions accidentelles',
    'calcul:ec7': 'Eurocode 7', debit: 'Débits et crue', energie: 'Puissance & rentabilité', poissons: 'Passage des poissons',
    regle: 'Réglementation', devis: 'Métré et devis'
  };

  /* Lectures conseillées pour une étude donnée (résultat de FDR.calculer) */
  function pourResultat(R) {
    var s = R.s || {}, score = {};
    function plus(id, n) { score[id] = (score[id] || 0) + n; }
    plus('cfbr-petits-barrages', 5); plus('rmc-guide4', 2); plus('degoutte-rivieres', 3);
    var t = s.type;
    if (t === 'gabion' || t === 'sacs') { plus('gabions-afrique', 4); plus('durand-afrique', 3); plus('peyras-gradins', 2); }
    if (t === 'enrochement') { plus('rock-manual', 5); plus('larinier-passes', 1); }
    if (t === 'terre') { plus('durand-afrique', 4); plus('royet-surveillance', 2); }
    if (t === 'bois' || t === 'palplanches') { plus('ec5', t === 'bois' ? 4 : 0); plus('genie-vegetal-manuel', 2); }
    if (s.protectionAval) { plus('hager-schleiss', 3); plus('rock-manual', 2); }
    if (R.poissons && !R.poissons.franchissable) { plus('larinier-passes', 5); plus('rmc-guide4', 3); plus('bfpp-1992', 1); }
    if (R.energie && R.energie.P > 0.5) { plus('ademe-2003', 3); plus('ademe-2024', 2); plus('ofen-guide', 1); }
    if (s.ec7 || s.zoneSismique > 2) { plus('ec7', 3); if (s.zoneSismique > 2) plus('ec8', 3); }
    if (R.reglementation && /^[AD]$/.test(R.reglementation.rubrique3110)) plus('royet-surveillance', 1);
    if (s.pente > 0.03) plus('gv-montagne', 3);
    return Object.keys(score).filter(function (k) { return score[k] > 0; })
      .sort(function (a, b) { return score[b] - score[a]; }).slice(0, 6)
      .map(function (id) { return parId(id); }).filter(Boolean);
  }
  function parId(id) { for (var i = 0; i < LIVRES.length; i++) if (LIVRES[i].id === id) return LIVRES[i]; return null; }
  function pourRubrique(r) { return LIVRES.filter(function (l) { return l.rubriques.indexOf(r) >= 0; }); }
  function chercher(q, theme, gratuitSeul, perso) {
    q = (q || '').toLowerCase();
    return toutes(perso).filter(function (l) {
      if (theme && l.themes.indexOf(theme) < 0) return false;
      if (gratuitSeul && !l.gratuit) return false;
      return !q || (l.titre + ' ' + l.auteurs + ' ' + l.editeur + ' ' + l.resume + ' ' + (l.isbn || '')).toLowerCase().indexOf(q) >= 0;
    });
  }
  function toutes(perso) { return LIVRES.concat((perso && perso.ajouts) || []); }
  function citation(l) {
    return l.auteurs + '. ' + l.titre + '. ' + l.editeur + (l.annee ? ', ' + l.annee : '') + (l.pages ? ', ' + l.pages + ' p.' : '') + (l.isbn ? ', ISBN ' + l.isbn : '') + '.';
  }
  function versCSV(perso) {
    var e = (perso && perso.etat) || {}, n = (perso && perso.notes) || {};
    var l = [['Titre', 'Auteurs', 'Éditeur', 'Année', 'Pages', 'ISBN', 'Thèmes', 'Niveau', 'Gratuit en ligne', 'Lien', 'Mon état', 'Mes notes']];
    toutes(perso).forEach(function (b) {
      l.push([b.titre, b.auteurs, b.editeur, b.annee || '', b.pages || '', b.isbn || '', b.themes.map(function (t) { return THEMES[t]; }).join(', '), NIVEAUX[b.niveau] || '', b.gratuit ? 'oui' : 'non', b.lien || '', ({a: 'Je l’ai', lu: 'Lu', souhait: 'À acheter'})[e[b.id]] || '', n[b.id] || '']);
    });
    return '﻿' + l.map(function (r) { return r.map(function (x) { x = String(x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';'); }).join('\r\n');
  }

  var API = {THEMES: THEMES, NIVEAUX: NIVEAUX, LIVRES: LIVRES, NOM_RUBRIQUE: NOM_RUBRIQUE, pourResultat: pourResultat,
    pourRubrique: pourRubrique, parId: parId, chercher: chercher, toutes: toutes, citation: citation, versCSV: versCSV};
  racine.FDR_BIBLIO = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
