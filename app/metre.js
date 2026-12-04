/*
 * La Force du Ruisseau 2.0 — métré, bibliothèque de prix, devis, planning
 * ------------------------------------------------------------------------
 * Fichier pur (sans accès à la page), utilisable sous Node pour le banc d'essai.
 * Les prix livrés sont des EXEMPLES à remplacer par ceux de l'entreprise.
 */
(function (racine) {
  'use strict';
  var F = racine.FDR || (typeof require !== 'undefined' ? require('./calculs.js') : null);

  /* ---------- Bibliothèque de prix (exemples, HT) ---------- */
  var PRIX_DEFAUT = [
    // Installation
    {code: 'INST', cat: 'Installation', lib: 'Installation et repli de chantier', u: 'forfait', pu: 850, four: ''},
    {code: 'AMEN', cat: 'Installation', lib: 'Amenée et repli des engins', u: 'forfait', pu: 450, four: ''},
    {code: 'SIGN', cat: 'Installation', lib: 'Signalisation, clôture de chantier', u: 'forfait', pu: 180, four: ''},
    // Main-d'œuvre et engins
    {code: 'MO-CHEF', cat: 'Main-d’œuvre', lib: 'Chef d’équipe', u: 'h', pu: 45, four: ''},
    {code: 'MO-O3', cat: 'Main-d’œuvre', lib: 'Ouvrier qualifié (O3)', u: 'h', pu: 38, four: ''},
    {code: 'MO-O2', cat: 'Main-d’œuvre', lib: 'Ouvrier (O2)', u: 'h', pu: 33, four: ''},
    {code: 'ENG-PELLE', cat: 'Engins', lib: 'Mini-pelle 5 t avec carburant', u: 'h', pu: 55, four: ''},
    {code: 'ENG-DUMPER', cat: 'Engins', lib: 'Dumper 3 t', u: 'h', pu: 32, four: ''},
    {code: 'ENG-POMPE', cat: 'Engins', lib: 'Pompe d’épuisement / dérivation', u: 'h', pu: 14, four: ''},
    // Terrassement
    {code: 'TER-DEBLAI', cat: 'Terrassement', lib: 'Déblai en lit de rivière', u: 'm³', pu: 18, four: ''},
    {code: 'TER-EVAC', cat: 'Terrassement', lib: 'Évacuation des déblais foisonnés', u: 'm³', pu: 22, four: ''},
    {code: 'TER-REMBLAI', cat: 'Terrassement', lib: 'Remblai compacté (apport)', u: 'm³', pu: 28, four: ''},
    // Gabions
    {code: 'GAB-CAGE2', cat: 'Gabions', lib: 'Cage gabion 2 × 1 × 1 m double torsion', u: 'u', pu: 62, four: ''},
    {code: 'GAB-CAGE205', cat: 'Gabions', lib: 'Cage gabion 2 × 1 × 0,5 m double torsion', u: 'u', pu: 44, four: ''},
    {code: 'GAB-CAGE1', cat: 'Gabions', lib: 'Cage gabion 1 × 1 × 1 m double torsion', u: 'u', pu: 38, four: ''},
    {code: 'GAB-CAGE105', cat: 'Gabions', lib: 'Cage gabion 1 × 1 × 0,5 m double torsion', u: 'u', pu: 28, four: ''},
    {code: 'GAB-PIERRE', cat: 'Gabions', lib: 'Pierres de remplissage 80/200', u: 't', pu: 32, four: ''},
    {code: 'GAB-AGRAFE', cat: 'Gabions', lib: 'Agrafes inox', u: 'u', pu: 0.12, four: ''},
    {code: 'GAB-TIRANT', cat: 'Gabions', lib: 'Tirants (raidisseurs)', u: 'u', pu: 0.6, four: ''},
    {code: 'GEOTEX', cat: 'Géosynthétiques', lib: 'Géotextile anti-contaminant 300 g/m²', u: 'm²', pu: 2.8, four: ''},
    {code: 'GEOMEMB', cat: 'Géosynthétiques', lib: 'Géomembrane ou tapis étanche amont', u: 'm²', pu: 9.5, four: ''},
    // Béton / maçonnerie
    {code: 'BET-C25', cat: 'Béton', lib: 'Béton C25/30 XC4 livré', u: 'm³', pu: 165, four: ''},
    {code: 'BET-COFF', cat: 'Béton', lib: 'Coffrage bois', u: 'm²', pu: 32, four: ''},
    {code: 'BET-ACIER', cat: 'Béton', lib: 'Armatures HA', u: 'kg', pu: 1.9, four: ''},
    {code: 'MAC-PIERRE', cat: 'Maçonnerie', lib: 'Pierres de taille / moellons', u: 't', pu: 55, four: ''},
    {code: 'MAC-MORTIER', cat: 'Maçonnerie', lib: 'Mortier de chaux ou ciment', u: 'm³', pu: 190, four: ''},
    // Enrochement
    {code: 'ENR-50', cat: 'Enrochement', lib: 'Enrochement 10–100 kg', u: 't', pu: 26, four: ''},
    {code: 'ENR-300', cat: 'Enrochement', lib: 'Enrochement 100–300 kg', u: 't', pu: 29, four: ''},
    {code: 'ENR-1000', cat: 'Enrochement', lib: 'Enrochement 300–1000 kg', u: 't', pu: 33, four: ''},
    {code: 'ENR-3000', cat: 'Enrochement', lib: 'Enrochement 1–3 t', u: 't', pu: 38, four: ''},
    // Bois / écrans
    {code: 'BOIS-MADRIER', cat: 'Bois', lib: 'Madrier chêne ou mélèze classe 4', u: 'ml', pu: 14, four: ''},
    {code: 'BOIS-PIEU', cat: 'Bois', lib: 'Pieu bois rond (fourni, appointé)', u: 'ml', pu: 16, four: ''},
    {code: 'BOIS-VIS', cat: 'Bois', lib: 'Visserie inox (tire-fonds)', u: 'u', pu: 1.1, four: ''},
    {code: 'PALPL', cat: 'Écrans', lib: 'Palplanches (fourniture et battage)', u: 'm²', pu: 115, four: ''},
    // Batardeau
    {code: 'BB-BIGBAG', cat: 'Batardeau', lib: 'Big bag 1 m³ rempli sur place', u: 'u', pu: 22, four: ''},
    {code: 'BB-SAC', cat: 'Batardeau', lib: 'Sac de sable 25 kg', u: 'u', pu: 1.4, four: ''},
    {code: 'BB-BACHE', cat: 'Batardeau', lib: 'Bâche d’étanchéité de batardeau', u: 'm²', pu: 3.5, four: ''},
    // Annexes
    {code: 'BUSE-PVC', cat: 'Annexes', lib: 'Buse PVC / PEHD de vidange', u: 'ml', pu: 48, four: ''},
    {code: 'BUSE-VANNE', cat: 'Annexes', lib: 'Vanne murale ou bouchon de vidange', u: 'u', pu: 380, four: ''},
    {code: 'PASSE-BET', cat: 'Passe à poissons', lib: 'Béton de passe à bassins (cloisons et radier)', u: 'm³', pu: 320, four: ''},
    // Végétalisation
    {code: 'VEG-BOUT', cat: 'Végétalisation', lib: 'Boutures de saules', u: 'u', pu: 1.2, four: ''},
    {code: 'VEG-HELO', cat: 'Végétalisation', lib: 'Hélophytes en godets', u: 'u', pu: 2.6, four: ''}
  ];

  /* Cadences de pose (quantité par jour d'équipe de 3 personnes, avec engin) — exemples à ajuster */
  var CADENCES = {
    'TER-DEBLAI': 60, 'TER-REMBLAI': 50, 'GAB-PIERRE': 18, 'BET-C25': 8, 'MAC-PIERRE': 6, 'ENR': 45, 'BOIS-MADRIER': 40, 'BOIS-PIEU': 25,
    'PALPL': 30, 'BB-BIGBAG': 40, 'GEOTEX': 300, 'GEOMEMB': 200, 'BUSE-PVC': 12, 'PASSE-BET': 3, 'VEG-BOUT': 400
  };

  function arr(v, pas) { pas = pas || 1; return Math.ceil(v / pas - 1e-9) * pas; }
  function calibre(D) { // D50 (m) → classe d'enrochement
    var m = 2650 * Math.PI / 6 * D * D * D;
    if (m <= 100) return 'ENR-50'; if (m <= 300) return 'ENR-300'; if (m <= 1000) return 'ENR-1000'; return 'ENR-3000';
  }

  /* ---------- Métré automatique d'un scénario ---------- */
  function metre(R) {
    var s = R.s, T = R.type, L = s.L, lignes = [];
    function ajout(code, q, detail, lot) { if (q > 1e-9) lignes.push({code: code, q: q, detail: detail, lot: lot || 'Ouvrage'}); }
    var A = F.section(s).A, V = T.famille === 'poids' ? A * L : 0;
    var aval1 = R.aval[1] && R.aval[1].utile ? R.aval[1] : null;

    // Installation et batardeau de chantier
    ajout('INST', 1, 'Base vie, accès, repli', 'Installation');
    ajout('AMEN', 1, 'Mini-pelle et dumper', 'Installation');
    ajout('SIGN', 1, 'Clôture, panneaux', 'Installation');
    var nbBB = arr(s.B) * 2 * Math.max(1, Math.ceil((Math.max(0.5, R.cas[0].hn + 0.3)) / 0.9));
    ajout('BB-BIGBAG', nbBB, 'Batardeaux amont et aval sur ' + F.fmt(s.B, 2) + ' m de lit', 'Batardeau et dérivation');
    ajout('BB-BACHE', s.B * 2 * 2.5, 'Étanchéité des batardeaux', 'Batardeau et dérivation');

    // Terrassement
    var surl = 0.5, fouilleL = L + 2 * surl, fouilleB = (T.famille === 'poids' ? s.bb : 0.6) + 2 * surl;
    var deb = fouilleL * fouilleB * (Math.max(0.2, s.ancrage || 0) + 0.2);
    if (T.famille === 'poids') deb += L * 0.5 * Math.max(0, s.becheAval || 0);
    var fosseV = 0, radierL = 0;
    if (aval1) { radierL = Math.max(s.protectionAval ? aval1.Lradier : 0, 0); fosseV = s.protectionAval ? aval1.fosse * radierL * L : 0; }
    deb += fosseV;
    ajout('TER-DEBLAI', deb, 'Fouille de l’ouvrage, bêches' + (fosseV > 0 ? ', fosse de dissipation' : ''), 'Terrassement');
    ajout('TER-EVAC', deb * 1.25, 'Foisonnement 1,25', 'Terrassement');

    // Ouvrage
    if (s.type === 'gabion') {
      var hr = s.hRang >= 0.75 ? 1 : 0.5, nR = Math.max(1, Math.round(s.H / hr)), cages = {}, volCages = 0;
      var w3 = Math.max(0, s.bb - s.aUp - s.bc);
      for (var k = 0; k < nR; k++) {
        var ym = (k + 0.5) * hr, w = s.bb - (s.aUp + w3) * ym / s.H;
        var nLignes = Math.max(1, Math.round(w));
        var n2 = Math.floor(L / 2), n1 = Math.ceil(L - 2 * n2 - 1e-9);
        var c2 = hr === 1 ? 'GAB-CAGE2' : 'GAB-CAGE205', c1 = hr === 1 ? 'GAB-CAGE1' : 'GAB-CAGE105';
        cages[c2] = (cages[c2] || 0) + n2 * nLignes; cages[c1] = (cages[c1] || 0) + n1 * nLignes;
        volCages += nLignes * L * hr;
      }
      Object.keys(cages).forEach(function (c) { ajout(c, cages[c], 'Calepinage en ' + nR + ' rangée(s) de ' + F.fmt(hr, 1) + ' m'); });
      ajout('GAB-PIERRE', volCages * 1.70, F.fmt(volCages, 1) + ' m³ de cages × 1,70 t/m³');
      var nCages = Object.keys(cages).reduce(function (a, c) { return a + cages[c]; }, 0);
      ajout('GAB-AGRAFE', nCages * 40, '≈ 40 agrafes par cage (assemblage et fermeture)');
      ajout('GAB-TIRANT', volCages * (hr === 1 ? 4 : 2), (hr === 1 ? '4' : '2') + ' tirants par m³');
      ajout('GEOTEX', (s.bb + 1) * (L + 1) + s.H * L, 'Sous la base et contre le parement amont');
    } else if (s.type === 'beton') {
      ajout('BET-C25', V * 1.05, F.fmt(V, 2) + ' m³ + 5 % de pertes');
      var lAm = Math.sqrt(s.H * s.H + s.aUp * s.aUp), lAv = Math.sqrt(s.H * s.H + Math.pow(s.bb - s.aUp - s.bc, 2));
      ajout('BET-COFF', (lAm + lAv) * L + 2 * A, 'Parements et abouts');
      ajout('BET-ACIER', V * 15, 'Ratio de peau 15 kg/m³ (béton non armé, chaînages)');
    } else if (s.type === 'maconnerie') {
      ajout('MAC-PIERRE', V * 0.7 * 2.5, '70 % de pierres × 2,5 t/m³');
      ajout('MAC-MORTIER', V * 0.3, '30 % de mortier');
    } else if (s.type === 'enrochement') {
      var D50 = Math.max(0.3, aval1 ? aval1.Daval * 1.5 : 0.4);
      ajout(calibre(D50), V * 1.75, F.fmt(V, 2) + ' m³ × 1,75 t/m³ en place');
      ajout('GEOTEX', (s.bb + 1) * (L + 1), 'Filtre sous les blocs');
    } else if (s.type === 'terre') {
      ajout('TER-REMBLAI', V * 1.15, 'Remblai compacté (+15 % de tassement)');
      ajout('GEOMEMB', Math.sqrt(s.H * s.H + s.aUp * s.aUp) * L, 'Masque étanche amont');
      ajout('VEG-BOUT', (Math.sqrt(s.H * s.H + Math.pow(s.bb - s.aUp - s.bc, 2)) * L) * 4, 'Végétalisation du talus aval (4 / m²)', 'Végétalisation');
    } else if (s.type === 'sacs') {
      ajout('BB-BIGBAG', arr(V / 0.9), F.fmt(V, 2) + ' m³ ÷ 0,9 m³ par big bag');
      ajout('BB-BACHE', (Math.sqrt(s.H * s.H + s.aUp * s.aUp) + 1) * L, 'Bâche amont');
    } else if (s.type === 'bois') {
      var nMad = arr(s.H / Math.max(0.05, s.hMadrier));
      ajout('BOIS-MADRIER', nMad * (L + 0.4), nMad + ' rangs de madriers sur ' + F.fmt(L + 0.4, 2) + ' m');
      var nP = R.cas[0].nPieux || 2;
      ajout('BOIS-PIEU', nP * (s.H + s.fiche + 0.3), nP + ' pieux Ø ' + F.fmt(s.pieuD * 100, 0) + ' cm de ' + F.fmt(s.H + s.fiche + 0.3, 2) + ' m');
      ajout('BOIS-VIS', nMad * nP * 2, '2 tire-fonds par madrier et par pieu');
      ajout('GEOTEX', (s.H + 1) * L, 'Contre l’écran côté amont');
    } else if (s.type === 'palplanches') {
      ajout('PALPL', L * (s.H + s.fiche), F.fmt(L, 2) + ' m × ' + F.fmt(s.H + s.fiche, 2) + ' m de hauteur totale');
    }

    // Protection aval
    if (s.protectionAval && aval1) {
      var ep = Math.max(0.4, 2 * aval1.Dimpact > 1.6 ? 1.6 : 2 * Math.max(aval1.Daval, aval1.Dimpact * 0.5));
      var vRad = radierL * L * ep;
      ajout(calibre(Math.min(aval1.Dimpact, 1.0)), vRad * 1.75, 'Radier / fosse ' + F.fmt(radierL, 1) + ' × ' + F.fmt(L, 2) + ' × ' + F.fmt(ep, 2) + ' m', 'Protection aval');
      ajout('GEOTEX', radierL * L * 1.1, 'Sous le radier', 'Protection aval');
    }
    // Étanchéité amont (érosion interne)
    if (s.tapisAmont > 0) ajout('GEOMEMB', s.tapisAmont * L, 'Tapis étanche amont (Lane)', 'Étanchéité');
    // Annexes
    if (s.buseD > 0) { ajout('BUSE-PVC', (T.famille === 'poids' ? s.bb : 0.5) + 1, 'Buse Ø ' + F.fmt(s.buseD * 1000, 0) + ' mm', 'Annexes'); ajout('BUSE-VANNE', 1, 'Obturation de la buse', 'Annexes'); }
    // Passe à poissons
    var P = R.poissons;
    if (!P.franchissable && P.nbBassins > 0 && s.passePrevue) ajout('PASSE-BET', P.nbBassins * (P.lgBassin * s.largeurBassin * 0.25 + (s.largeurBassin + 2 * P.lgBassin) * (s.tirantBassin + 0.3) * 0.2), P.nbBassins + ' bassins de ' + F.fmt(P.lgBassin, 2) + ' × ' + F.fmt(s.largeurBassin, 2) + ' m', 'Passe à poissons');
    // Végétalisation des berges reprises
    ajout('VEG-HELO', Math.round(2 * 3 * 4), 'Reprise des berges (2 × 3 m², 4 / m²)', 'Végétalisation');
    return lignes;
  }

  /* ---------- Devis : métré + main-d'œuvre + coefficients ---------- */
  function trouverPrix(biblio, code) { for (var i = 0; i < biblio.length; i++) if (biblio[i].code === code) return biblio[i]; return null; }
  function cadence(code) { if (/^ENR-/.test(code)) return CADENCES.ENR; return CADENCES[code] || 0; }

  function devis(R, biblio, opt) {
    biblio = biblio && biblio.length ? biblio : PRIX_DEFAUT;
    opt = Object.assign({fraisGeneraux: 12, aleas: 5, marge: 10, tva: 20, hausseAn: 3, moisAvantTravaux: 0, equipe: ['MO-CHEF', 'MO-O3', 'MO-O2'], heuresJour: 7.5, engins: ['ENG-PELLE', 'ENG-DUMPER']}, opt || {});
    var met = metre(R), lignes = [], jours = 0, taches = [];
    var facteurPrix = Math.pow(1 + opt.hausseAn / 100, opt.moisAvantTravaux / 12);
    met.forEach(function (m) {
      var p = trouverPrix(biblio, m.code) || {lib: m.code + ' (prix manquant)', u: '', pu: 0, cat: 'À compléter'};
      var pu = p.pu * facteurPrix;
      lignes.push({code: m.code, lot: m.lot, lib: p.lib, detail: m.detail, u: p.u, q: m.q, pu: pu, total: m.q * pu, four: p.four || '', manquant: !trouverPrix(biblio, m.code)});
      var c = cadence(m.code), j = c > 0 ? m.q / c : 0;
      if (j > 0) { jours += j; taches.push({lot: m.lot, lib: p.lib, jours: j}); }
    });
    // Planning (enchaînement des lots)
    var ordre = ['Installation', 'Batardeau et dérivation', 'Terrassement', 'Étanchéité', 'Ouvrage', 'Annexes', 'Protection aval', 'Passe à poissons', 'Végétalisation'];
    var parLot = {}; taches.forEach(function (t) { parLot[t.lot] = (parLot[t.lot] || 0) + t.jours; });
    parLot['Installation'] = (parLot['Installation'] || 0) + 0.5; parLot['Batardeau et dérivation'] = (parLot['Batardeau et dérivation'] || 0) + 0.5;
    var debut = 0, planning = [];
    ordre.forEach(function (l) { if (parLot[l] > 0) { var d = Math.max(0.5, Math.ceil(parLot[l] * 2) / 2); planning.push({lot: l, debut: debut, duree: d}); debut += d; } });
    planning.push({lot: 'Remise en eau et repli', debut: debut, duree: 0.5}); debut += 0.5;
    var joursTotal = debut;
    var heures = joursTotal * opt.heuresJour;
    opt.equipe.forEach(function (c) { var p = trouverPrix(biblio, c); if (p) lignes.push({code: c, lot: 'Main-d’œuvre et engins', lib: p.lib, detail: F.fmt(joursTotal, 1) + ' j × ' + opt.heuresJour + ' h', u: 'h', q: heures, pu: p.pu * facteurPrix, total: heures * p.pu * facteurPrix, four: p.four || ''}); });
    opt.engins.forEach(function (c) { var p = trouverPrix(biblio, c); if (p) lignes.push({code: c, lot: 'Main-d’œuvre et engins', lib: p.lib, detail: F.fmt(joursTotal, 1) + ' j × ' + opt.heuresJour + ' h', u: 'h', q: heures * 0.8, pu: p.pu * facteurPrix, total: heures * 0.8 * p.pu * facteurPrix, four: p.four || ''}); });
    var pP = trouverPrix(biblio, 'ENG-POMPE');
    if (pP) lignes.push({code: 'ENG-POMPE', lot: 'Batardeau et dérivation', lib: pP.lib, detail: 'Dérivation de ' + F.fmt(R.s.Qn * 1000, 0) + ' L/s pendant ' + F.fmt(joursTotal, 1) + ' j (24 h/24)', u: 'h', q: joursTotal * 24, pu: pP.pu * facteurPrix, total: joursTotal * 24 * pP.pu * facteurPrix});
    var sec = lignes.reduce(function (a, l) { return a + l.total; }, 0);
    var fg = sec * opt.fraisGeneraux / 100, al = sec * opt.aleas / 100, ht0 = sec + fg + al, mg = ht0 * opt.marge / 100, ht = ht0 + mg, tva = ht * opt.tva / 100;
    var parCat = {};
    lignes.forEach(function (l) { parCat[l.lot] = (parCat[l.lot] || 0) + l.total; });
    return {lignes: lignes, sec: sec, fraisGeneraux: fg, aleas: al, marge: mg, ht: ht, tva: tva, ttc: ht + tva, jours: joursTotal, planning: planning, parLot: parCat, opt: opt,
      manquants: lignes.filter(function (l) { return l.manquant; }).length, facteurPrix: facteurPrix};
  }

  /* ---------- Import / export CSV de la bibliothèque ---------- */
  function biblioVersCSV(b) {
    var l = ['code;categorie;libelle;unite;prix_ht;fournisseur'];
    b.forEach(function (p) { l.push([p.code, p.cat, p.lib, p.u, String(p.pu).replace('.', ','), p.four || ''].map(function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';')); });
    return '﻿' + l.join('\r\n');
  }
  function csvVersBiblio(txt, existante) {
    txt = String(txt || '').replace(/^﻿/, '');
    var sep = txt.indexOf(';') >= 0 ? ';' : ',', lignes = txt.split(/\r?\n/).filter(function (x) { return x.trim(); });
    if (!lignes.length) return {biblio: existante, ajouts: 0, majs: 0};
    function decoupe(l) { var r = [], c = '', q = false; for (var i = 0; i < l.length; i++) { var ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === sep) { r.push(c); c = ''; } else c += ch; } r.push(c); return r; }
    var tete = decoupe(lignes[0]).map(function (h) { return h.trim().toLowerCase(); });
    var iC = tete.indexOf('code'), iL = tete.findIndex(function (h) { return /libell/.test(h); }), iU = tete.findIndex(function (h) { return /unit/.test(h); }),
      iP = tete.findIndex(function (h) { return /prix/.test(h); }), iK = tete.findIndex(function (h) { return /cat/.test(h); }), iF = tete.findIndex(function (h) { return /fourn/.test(h); });
    var b = JSON.parse(JSON.stringify(existante || PRIX_DEFAUT)), aj = 0, mj = 0;
    lignes.slice(1).forEach(function (l) {
      var c = decoupe(l), code = (c[iC] || '').trim(); if (!code) return;
      var pu = Number(String(c[iP] || '').replace(/\s/g, '').replace(',', '.'));
      var p = trouverPrix(b, code);
      var o = {code: code, cat: iK >= 0 ? c[iK] : (p ? p.cat : 'Divers'), lib: iL >= 0 ? c[iL] : (p ? p.lib : code), u: iU >= 0 ? c[iU] : (p ? p.u : 'u'), pu: isFinite(pu) ? pu : (p ? p.pu : 0), four: iF >= 0 ? c[iF] : (p ? p.four : '')};
      if (p) { Object.assign(p, o); mj++; } else { b.push(o); aj++; }
    });
    return {biblio: b, ajouts: aj, majs: mj};
  }

  var API = {PRIX_DEFAUT: PRIX_DEFAUT, CADENCES: CADENCES, metre: metre, devis: devis, calibre: calibre, biblioVersCSV: biblioVersCSV, csvVersBiblio: csvVersBiblio, trouverPrix: trouverPrix};
  racine.FDR_METRE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
