/*
 * La Force du Ruisseau — cas de référence du contrôle qualité
 * ------------------------------------------------------------------
 *  A. Valeurs de référence calculées À LA MAIN (calculatrice) et recopiées
 *     ici : poussée, seuil, Strickler, Rankine, puissance, bloc béton complet,
 *     seuils réglementaires (code de l'environnement), EC5 / EN 338.
 *  B. Double calcul : chaque calcul important refait ici par une autre
 *     méthode (intégration numérique, découpage en morceaux, Newton…).
 *  C. Cohérence et non-régression : tous les types d'ouvrages, sens de
 *     variation physique, résultats identiques à la référence figée.
 *  D. Ouvrages réels (fichier cas-reels.js, à compléter avec Didier).
 *  + Ouverture des anciennes sauvegardes sans perte.
 */
(function () {
  'use strict';
  var Q = window.Qualite, F = window.FDR;
  if (!Q || !F) return;

  Q.config({
    logiciel: 'La Force du Ruisseau',
    version: '2.4.1',
    depot: 'didail84/la-force-du-ruisseau',
    couleur: '#1F7A52',
    sources: [
      {nom: 'Hydrostatique, poussée et sous-pression', type: 'verifie', origine: 'Mécanique des fluides (pression = ρ·g·h)', verifieLe: '2026-12-03', revoirApres: 1825},
      {nom: 'Formule de seuil Q = Cd·L·√(2g)·h^1,5 et coefficients Cd', type: 'source', origine: 'Hydraulique générale (seuils épais/minces : Cd 0,35 à 0,42)', verifieLe: '2026-12-03', revoirApres: 1095},
      {nom: 'Manning-Strickler et coefficients K', type: 'source', origine: 'Hydraulique fluviale (lit naturel K ≈ 25 à 35)', verifieLe: '2026-12-03', revoirApres: 1095},
      {nom: 'Poussée des terres (Rankine)', type: 'verifie', origine: 'Mécanique des sols : Ka = tan²(45° − φ/2)', verifieLe: '2026-12-03', revoirApres: 1825},
      {nom: 'Bois C24, kmod, γM', type: 'verifie', origine: 'NF EN 338 et NF EN 1995-1-1 (Eurocode 5)', verifieLe: '2026-12-03', revoirApres: 730},
      {nom: 'Rubrique 3.1.1.0, classes de barrages, débit réservé', type: 'source', origine: 'Code de l’environnement : R214-1, R214-112, L214-18', verifieLe: '2026-12-03', revoirApres: 365},
      {nom: 'Poids volumiques des matériaux, frottement, portance', type: 'a-confirmer', origine: 'Valeurs courantes de chantier — à ajuster selon le matériau et l’étude de sol', verifieLe: '2026-12-03', revoirApres: 365},
      {nom: 'Vitesses admissibles des lits, plages des turbines', type: 'a-confirmer', origine: 'Ordres de grandeur usuels — à confirmer (étude, fabricant)', verifieLe: '2026-12-03', revoirApres: 365}
    ],
    journal: window.QUALITE_JOURNAL || [],
    exempleErreur: 'Ex. : seuil gabions de 1 m, la poussée affichée en crue me paraît trop faible…'
  });

  var GA = 'A. Valeurs de référence (calculées à la main)';
  var GB = 'B. Double calcul (méthode indépendante)';
  var GC = 'C. Cohérence et non-régression';

  /* ================================================================
     A. VALEURS DE RÉFÉRENCE — chiffres faits à la calculatrice
     ================================================================ */
  Q.cas('Poussée hydrostatique sur une paroi verticale', function (t) {
    t.proche(F.GW, 9.81, 0, 'poids volumique de l’eau (kN/m³)');
    var a = F.pousseeAmont(1, 0, 1);            // ½ × 9,81 × 1² × 1
    t.proche(a.F, 4.905, 1e-9, 'H = 1 m, L = 1 m (kN)');
    t.proche(a.z, 1 / 3, 1e-9, 'point d’application au tiers');
    t.proche(F.pousseeAmont(2, 0, 3).F, 58.86, 1e-9, 'H = 2 m, L = 3 m (kN)'); // ½ × 9,81 × 4 × 3
    // Lame de 0,5 m sur un mur de 1 m, L = 1 : 9,81 × (0,5 + 0,5) = 9,81 kN ;
    // moment 9,81 × (1,5/2 − 1/3) = 4,0875 → z = 0,41667 m
    var b = F.pousseeAmont(1, 0.5, 1);
    t.proche(b.F, 9.81, 1e-9, 'avec lame 0,5 m (kN)');
    t.proche(b.z, 0.416667, 1e-5, 'point d’application avec lame (m)');
  }, {groupe: GA});

  Q.cas('Débit d’un seuil, hauteur critique, flotteur', function (t) {
    // 0,42 × 2 × √19,62 × 0,3^1,5 = 0,42 × 2 × 4,42945 × 0,164317
    t.proche(F.debitSeuil(0.3, 2, 0.42), 0.611357, 1e-4, 'seuil h = 0,3 m, L = 2 m (m³/s)');
    t.proche(F.hauteurCritique(1, 1), 0.467138, 1e-4, 'hauteur critique q = 1 m²/s (m)');
    t.proche(F.debitFlotteur(10, 20, 2.5, 0.15, 0.85), 0.159375, 1e-9, 'flotteur 10 m en 20 s (m³/s)');
  }, {groupe: GA});

  Q.cas('Manning-Strickler, lit rectangulaire', function (t) {
    // B = 2, h = 0,5 : S = 1, P = 3, R = 1/3 ; Q = 40 × 1 × 0,480750 × 0,0316228
    t.proche(F.debitStrickler(0.5, 2, 0.001, 40), 0.608096, 1e-4, 'Q (m³/s)');
    t.proche(F.hauteurNormale(0.608096, 2, 0.001, 40), 0.5, 1e-4, 'hauteur normale retrouvée (m)');
  }, {groupe: GA});

  Q.cas('Coefficient de poussée de Rankine', function (t) {
    t.proche(F.coefKa(30), 1 / 3, 1e-9, 'Ka pour φ = 30°');
    t.proche(F.coefKa(0), 1, 1e-9, 'Ka pour φ = 0°');
    t.proche(F.coefKa(35), 0.270990, 1e-5, 'Ka pour φ = 35°');
  }, {groupe: GA});

  Q.cas('Puissance d’une chute : 50 L/s sur 1 m, rendement 0,6', function (t) {
    var s = Object.assign(F.scenarioDefaut('gabion'), {H: 1, module: 0.05, fracReserve: 0, qEquip: 1, rendement: 0.6, pertes: 0, modeAval: 'aucun'});
    var R = F.calculer(s);
    t.proche(R.energie.P, 0.2943, 1e-6, 'puissance (kW)');           // 1000 × 9,81 × 0,05 × 1 × 0,6 / 1000
    t.proche(R.energie.E, 0.2943 * 6000, 1e-6, 'énergie 6000 h (kWh)');
  }, {groupe: GA});

  Q.cas('Bloc béton 1 × 1 m sans débit (calcul complet à la main)', function (t) {
    // W = 24 kN (bras 0,5) ; F = 4,905 kN à 1/3 ; U = 4,905 kN (triangle, bras 2/3)
    // N = 19,095 ; glissement 0,6 × 19,095 / 4,905 = 2,33578 ; renversement 12 / 4,905 = 2,44648
    // e = 0,5 − 7,095/19,095 = 0,128437 ; σmax = 19,095 × (1 + 6 × 0,128437) = 33,8100 kPa
    var s = Object.assign(F.scenarioDefaut('beton'), {H: 1, bb: 1, bc: 1, aUp: 0, L: 1, gamma: 24, mu: 0.6, cU: 1, ancrage: 0, hs: 0,
      Qn: 0, Qc: 0, modeAval: 'aucun'});
    var r = F.calculer(s).cas[0];
    t.proche(r.W, 24, 1e-9, 'poids (kN)');
    t.proche(r.U, 4.905, 1e-9, 'sous-pression (kN)');
    t.proche(r.FSg, 2.33578, 1e-4, 'coefficient de glissement');
    t.proche(r.FSr, 2.44648, 1e-4, 'coefficient de renversement');
    t.proche(r.e, 0.128437, 1e-4, 'excentricité (m)');
    t.vrai(r.tiers, 'la résultante doit être dans le tiers central');
    t.proche(r.sMax, 33.8100, 1e-4, 'contrainte au sol maxi (kPa)');
  }, {groupe: GA});

  Q.cas('Écran en madriers : pieux et flexion (calcul à la main)', function (t) {
    // H = 0,6 m, L = 3 m, sans débit ni aval : F = ½ × 9,81 × 0,36 × 3 = 5,2974 kN ; 4 pieux (entraxe 1 m) → 3 travées
    // effort par pieu = 1,7658 kN ; madrier bas : q = 1,35 × 9,81 × 0,6 × 0,20 = 1,58922 kN/m ; M = q × 1² / 8 = 0,198653 kN·m
    // W = 0,20 × 0,075² / 6 = 1,875e-4 m³ → σ = 1,05948 MPa ; fm,d = 24 × 0,5 / 1,3 = 9,23077 MPa
    var s = Object.assign(F.scenarioDefaut('bois'), {H: 0.6, L: 3, bb: 0.1, bc: 0.1, Qn: 0, Qc: 0, modeAval: 'aucun', entraxe: 1, epMadrier: 0.075, hMadrier: 0.2, fmk: 24});
    var r = F.calculer(s).cas[0];
    t.proche(r.Feau, 5.2974, 1e-6, 'poussée (kN)');
    t.egal(r.nPieux, 4, 'nombre de pieux');
    t.proche(r.effortPieu, 1.7658, 1e-6, 'effort par pieu (kN)');
    t.proche(r.Mmadrier, 0.198653, 1e-5, 'moment dans le madrier (kN·m)');
    t.proche(r.sigma, 1.05948, 1e-5, 'contrainte de flexion (MPa)');
    t.proche(r.fmd, 9.23077, 1e-5, 'résistance de calcul (MPa)');
  }, {groupe: GA});

  Q.cas('Réglementation : rubrique 3.1.1.0, classes, débit réservé', function (t) {
    function reg(o) { return F.reglementation(Object.assign(F.normaliser(Object.assign({type: 'gabion'}, o))), 0); }
    // Différence de niveau = H + lame au module (module nul → lame nulle)
    t.egal(reg({H: 0.6, module: 0}).rubrique3110, 'A', 'chute 60 cm → autorisation');
    t.egal(reg({H: 0.5, module: 0}).rubrique3110, 'A', 'chute 50 cm pile → autorisation (≥ 50 cm)');
    t.egal(reg({H: 0.3, module: 0}).rubrique3110, 'D', 'chute 30 cm → déclaration');
    t.egal(reg({H: 0.15, module: 0}).rubrique3110, '—', 'chute 15 cm → sous le seuil');
    t.egal(reg({H: 25, volume: 30e6}).classe, 'A', 'H 25 m, 30 hm³ → A');
    t.egal(reg({H: 12, volume: 300e6}).classe, 'B', 'H 12 m, 300 hm³ → B');
    t.egal(reg({H: 6, volume: 0.6e6}).classe, 'C', 'H 6 m, 0,6 hm³ → C (H²√V = 27,9)');
    t.egal(reg({H: 3, volume: 60000, habitations: true}).classe, 'C', 'H 3 m, 60 000 m³, habitations → C');
    t.egal(reg({H: 3, volume: 60000, habitations: false}).classe, 'non classé', 'sans habitation → non classé');
    t.proche(reg({module: 2}).reserveMin, 0.2, 1e-9, '1/10 du module');
    t.proche(reg({module: 100}).reserveMin, 5, 1e-9, '1/20 au-delà de 80 m³/s');
  }, {groupe: GA});

  /* ================================================================
     B. DOUBLE CALCUL
     ================================================================ */
  Q.cas('Poussée amont : formule ↔ intégration numérique des pressions', function (t) {
    [[1, 0], [1, 0.4], [2.5, 0.8], [0.6, 1.2]].forEach(function (c) {
      var H = c[0], hd = c[1], n = 4000, dy = H / n, Fi = 0, Mi = 0;
      for (var i = 0; i < n; i++) { var y = (i + 0.5) * dy, p = 9.81 * (H + hd - y); Fi += p * dy; Mi += p * dy * y; }
      var a = F.pousseeAmont(H, hd, 1);
      t.proche(a.F, Fi, 1e-5, 'F pour H=' + H + ', hd=' + hd);
      t.proche(a.z, Mi / Fi, 1e-5, 'z pour H=' + H + ', hd=' + hd);
    });
  }, {groupe: GB});

  Q.cas('Section de l’ouvrage : polygone ↔ découpage en morceaux', function (t) {
    [{H: 1, bb: 3, bc: 1, aUp: 1}, {H: 1.5, bb: 2, bc: 0.5, aUp: 0}, {H: 0.8, bb: 2, bc: 0.8, aUp: 0.6}].forEach(function (g) {
      var sec = F.section(g);
      // triangle amont (largeur aUp) + rectangle (bc) + triangle aval (bb − aUp − bc)
      var a1 = g.aUp * g.H / 2, x1 = 2 * g.aUp / 3;
      var a2 = g.bc * g.H, x2 = g.aUp + g.bc / 2;
      var w3 = g.bb - g.aUp - g.bc, a3 = w3 * g.H / 2, x3 = g.aUp + g.bc + w3 / 3;
      var A = a1 + a2 + a3, xg = (a1 * x1 + a2 * x2 + a3 * x3) / A;
      t.proche(sec.A, A, 1e-9, 'aire ' + JSON.stringify(g));
      t.proche(sec.xg, xg, 1e-9, 'centre de gravité ' + JSON.stringify(g));
    });
  }, {groupe: GB});

  Q.cas('Hauteur normale : bisection ↔ méthode de Newton', function (t) {
    [[0.15, 3, 0.01, 30], [2.5, 3, 0.01, 30], [12, 8, 0.002, 35], [0.02, 1, 0.05, 20]].forEach(function (c) {
      var Qv = c[0], B = c[1], i = c[2], K = c[3], h = 0.5;
      for (var k = 0; k < 60; k++) {
        var f = K * B * h * Math.pow(B * h / (B + 2 * h), 2 / 3) * Math.sqrt(i) - Qv;
        var d = 1e-7, f2 = K * B * (h + d) * Math.pow(B * (h + d) / (B + 2 * (h + d)), 2 / 3) * Math.sqrt(i) - Qv;
        h = Math.max(1e-6, h - f / ((f2 - f) / d));
      }
      t.proche(F.hauteurNormale(Qv, B, i, K), h, 1e-5, 'Q = ' + Qv + ' m³/s');
    });
  }, {groupe: GB});

  Q.cas('Seuil : lame déversante ↔ débit (aller-retour)', function (t) {
    [0.05, 0.5, 2.5, 20].forEach(function (Qv) {
      var h = F.lameDeversante(Qv, 3, 0.4);
      t.proche(F.debitSeuil(h, 3, 0.4), Qv, 1e-9, 'Q = ' + Qv);
    });
  }, {groupe: GB});

  /* Stabilité d'un ouvrage poids recalculée ici morceau par morceau */
  function stabiliteIndependante(s, r) {
    var g = 9.81, H = s.H, L = s.L, bb = s.bb, a = s.aUp, bc = s.bc, hd = r.hd, hav = Math.min(r.hav, H), Hup = H + hd;
    var Fh = g * L * (hd * H + H * H / 2), zh = (g * L * ((Hup) * H * H / 2 - H * H * H / 3)) / Fh;
    var Fa = g * L * hav * hav / 2;
    var Ka = Math.pow(Math.tan((45 - s.phi / 2) * Math.PI / 180), 2), Fs = 0.5 * Ka * s.gammaSed * s.hs * s.hs * L;
    // poids : trois morceaux, bras de levier autour du pied aval
    var w3 = bb - a - bc;
    var parts = [[a * H / 2, bb - 2 * a / 3], [bc * H, bb - a - bc / 2], [w3 * H / 2, w3 * 2 / 3]];
    var W = 0, MW = 0; parts.forEach(function (p) { W += s.gamma * L * p[0]; MW += s.gamma * L * p[0] * p[1]; });
    // eau sur le talus amont : triangle + rectangle de lame
    var Wv = g * L * (a * H / 2 + a * hd), MWv = g * L * (a * H / 2 * (bb - a / 3) + a * hd * (bb - a / 2));
    // eau aval sur le talus aval
    var la = w3 * hav / H, Wa = g * L * la * hav / 2, MWa = Wa * la / 3;
    // sous-pression : rectangle (p2) + triangle (p1 − p2)
    var p1 = s.cU * g * Hup, p2 = s.cU * g * r.hav;
    var Ur = p2 * bb * L, Ut = (p1 - p2) * bb / 2 * L, U = Ur + Ut, MU = Ur * bb / 2 + Ut * 2 * bb / 3;
    var Fp = 0.5 * (1 / Ka) * 10 * s.ancrage * s.ancrage / 2 * L;
    var N = W + Wv + Wa - U, T = Fh + Fs - Fa;
    return {FSg: (s.mu * N + Fp) / T, FSr: (MW + MWv + MWa + Fa * hav / 3) / (Fh * zh + Fs * s.hs / 3 + MU), N: N};
  }
  Q.cas('Stabilité (glissement, renversement) ↔ recalcul morceau par morceau', function (t) {
    [F.scenarioDefaut('gabion'), Object.assign(F.scenarioDefaut('beton'), {bb: 1.2, bc: 0.5, aUp: 0, hs: 0.6}),
      Object.assign(F.scenarioDefaut('sacs'), {H: 0.8, bb: 2, bc: 0.8, aUp: 0.6, Qc: 0.6})].forEach(function (s0) {
      var R = F.calculer(s0);
      R.cas.forEach(function (r) {
        var ind = stabiliteIndependante(R.s, r);
        t.proche(r.N, ind.N, 1e-6, R.s.type + ' · ' + r.libelle + ' · charge nette');
        t.proche(r.FSg, ind.FSg, 1e-6, R.s.type + ' · ' + r.libelle + ' · glissement');
        t.proche(r.FSr, ind.FSr, 1e-6, R.s.type + ' · ' + r.libelle + ' · renversement');
      });
    });
  }, {groupe: GB});

  Q.cas('Contrainte au sol ↔ équilibre de la résultante', function (t) {
    var R = F.calculer(F.scenarioDefaut('gabion'));
    R.cas.forEach(function (r) {
      if (!r.tiers) return;
      // diagramme trapézoïdal : la surface doit redonner N, le centre doit redonner le moment
      var s1 = r.sMax, s2 = r.sMin, b = R.s.bb, L = R.s.L;
      t.proche((s1 + s2) / 2 * b * L, r.N, 1e-6, r.libelle + ' · somme des contraintes = N');
    });
  }, {groupe: GB});

  /* ================================================================
     C. COHÉRENCE ET NON-RÉGRESSION
     ================================================================ */
  function anomalies(R) {
    var pb = [];
    R.cas.forEach(function (r) {
      ['Q', 'hd', 'Hup', 'hav', 'Feau', 'Faval', 'Fsed', 'T', 'Pchute', 'vPied'].forEach(function (k) {
        if (typeof r[k] !== 'number' || !isFinite(r[k])) pb.push(r.libelle + ' : ' + k + ' = ' + r[k]);
        else if (r[k] < -1e-9 && k !== 'T' && k !== 'hd') pb.push(r.libelle + ' : ' + k + ' négatif (' + r[k] + ')');
      });
      if (r.famille === 'poids') {
        ['W', 'U', 'N', 'FSg', 'FSr', 'sMax', 'ec7g', 'ec7r'].forEach(function (k) { if (typeof r[k] !== 'number' || isNaN(r[k])) pb.push(r.libelle + ' : ' + k + ' = ' + r[k]); });
        if (r.W <= 0) pb.push(r.libelle + ' : poids nul');
      } else {
        ['effortPieu', 'sigma', 'fmd'].forEach(function (k) { if (typeof r[k] !== 'number' || !isFinite(r[k])) pb.push(r.libelle + ' : ' + k + ' = ' + r[k]); });
      }
      if (r.zEau < 0 || r.zEau > r.Hup + 1e-9) pb.push(r.libelle + ' : point d’application hors de la hauteur d’eau');
    });
    var E = R.energie;
    ['P', 'E', 'Hnette', 'qTurb', 'Phydrolienne'].forEach(function (k) { if (!(E[k] >= 0) || !isFinite(E[k])) pb.push('énergie : ' + k + ' = ' + E[k]); });
    if (E.qTurb > R.s.module + 1e-12) pb.push('énergie : on turbine plus que le module');
    return pb;
  }
  window.FDR_ANOMALIES = anomalies;

  function empreinte(R) {
    var r4 = function (v) { return typeof v === 'number' && isFinite(v) ? Math.round(v * 1e4) / 1e4 : (v === Infinity ? 'inf' : v); };
    var c = R.cas[1];
    return {feauCrue: r4(c.Feau), lameCrue: r4(c.hd), fsg: r4(c.famille === 'poids' ? Math.min(R.cas[0].FSg, R.cas[1].FSg, R.cas[2].FSg) : c.tauxMadrier),
      fsr: r4(c.famille === 'poids' ? Math.min(R.cas[0].FSr, R.cas[1].FSr, R.cas[2].FSr) : c.effortPieu), smax: r4(c.famille === 'poids' ? c.sMax : c.Mbase),
      puissance: r4(R.energie.P), etat: R.etat,
      remousCrue: r4(R.lignes[1].longueur), fosseCrue: r4(R.aval[1].utile ? R.aval[1].fosse : 0), erosion: r4(R.erosion.taux === Infinity ? -1 : R.erosion.taux),
      energieMois: r4(R.rentabilite.E), rangs: r4((R.cas[1].rangs || []).reduce(function (m, x) { return Math.min(m, x.FSg); }, 99)),
      passe: R.poissons.nbBassins, crue: r4(R.crue.crupedix)};
  }
  window.QUALITE_FIGER = function () {
    var o = {}; Object.keys(F.TYPES).forEach(function (ty) { o[ty] = empreinte(F.calculer(F.scenarioDefaut(ty))); });
    return {variable: 'FDR_REFERENCE_FIGEE', valeur: o};
  };

  Object.keys(F.TYPES).forEach(function (ty) {
    Q.cas('Ouvrage « ' + F.TYPES[ty].nom + ' » par défaut', function (t) {
      var R = F.calculer(F.scenarioDefaut(ty));
      var pb = anomalies(R);
      t.vrai(pb.length === 0, pb.join(' ; '));
      var ref = (window.FDR_REFERENCE_FIGEE || {})[ty];
      if (!ref) { t.note('pas encore de référence figée'); return; }
      var e = empreinte(R);
      Object.keys(ref).forEach(function (k) {
        if (typeof ref[k] === 'number') t.proche(e[k], ref[k], 0.002, k, 1e-4); else t.egal(e[k], ref[k], k);
      });
    }, {groupe: GC});
  });

  Q.cas('Sens physique des résultats', function (t) {
    var base = F.scenarioDefaut('gabion');
    var R0 = F.calculer(base);
    var plusCrue = F.calculer(Object.assign({}, base, {Qc: base.Qc * 2}));
    t.vrai(plusCrue.cas[1].Feau > R0.cas[1].Feau, 'plus de crue → plus de poussée');
    t.vrai(plusCrue.cas[1].hd > R0.cas[1].hd, 'plus de crue → lame plus épaisse');
    var large = F.calculer(Object.assign({}, base, {bb: base.bb + 1}));
    t.vrai(large.cas[0].FSg > R0.cas[0].FSg, 'base plus large → glissement amélioré');
    var sed = F.calculer(Object.assign({}, base, {hs: base.H}));
    t.vrai(sed.cas[0].T > R0.cas[0].T, 'seuil comblé → effort horizontal plus grand');
    var drain = F.calculer(Object.assign({}, base, {cU: 0.5}));
    t.vrai(drain.cas[1].U < R0.cas[1].U && drain.cas[1].FSg > R0.cas[1].FSg, 'drainage → moins de sous-pression, meilleur glissement');
    var haut = F.calculer(Object.assign({}, base, {H: 2, module: 1, qEquip: 1}));
    t.vrai(haut.energie.P > R0.energie.P, 'chute plus haute → plus de puissance');
    t.vrai(R0.cas[2].hav === 0 && R0.cas[2].Faval === 0, 'cas « sans eau aval » : aucune contre-poussée');
    t.vrai(F.calculer(Object.assign({}, base, {fracReserve: 0.05})).avertissements.some(function (a) { return /plancher légal/.test(a); }), 'alerte si débit réservé < 1/10');
  }, {groupe: GC});

  Q.cas('Saisies extrêmes sans plantage', function (t) {
    [{H: 0}, {Qn: 0, Qc: 0, module: 0}, {bb: 0, bc: 0}, {pente: 0}, {L: 0}, {H: 30, Qc: 500, L: 50, B: 40}, {type: 'inconnu'}, {Qc: 'abc'}].forEach(function (o) {
      var R = F.calculer(Object.assign(F.scenarioDefaut('gabion'), o));
      t.vrai(R && R.cas.length === 3 && ['ok', 'limite', 'ko'].indexOf(R.etat) >= 0, 'saisie ' + JSON.stringify(o));
      R.cas.forEach(function (r) { t.fini(r.Feau, 'poussée pour ' + JSON.stringify(o)); });
    });
  }, {groupe: GC});

  /* Ouverture des anciennes sauvegardes (données en mémoire : banc complet seulement) */
  Q.cas('Ancienne sauvegarde ouverte sans perte', function (t) {
    var migrer = window.FDR_MIGRER;
    t.vrai(typeof migrer === 'function', 'fonction de migration absente');
    var ancien = {etudes: [{id: 'x1', nom: 'Seuil du moulin', chantier: 'Apt', scenarios: [{nom: 'Gabions', type: 'gabion', H: 1.2, bb: 3.2}], notes: 'à garder'}]};
    var d = migrer(JSON.parse(JSON.stringify(ancien)));
    t.egal(d.version, 3, 'version du format');
    t.egal(d.etudes.length, 1, 'nombre d’études');
    var e = d.etudes[0];
    t.egal([e.id, e.nom, e.chantier, e.notes], ['x1', 'Seuil du moulin', 'Apt', 'à garder'], 'champs de l’étude conservés');
    t.egal([e.scenarios[0].nom, e.scenarios[0].H, e.scenarios[0].bb], ['Gabions', 1.2, 3.2], 'valeurs saisies conservées');
    t.vrai(typeof e.scenarios[0].fsCrue === 'number' && typeof e.scenarios[0].qEquip === 'number', 'nouveaux champs complétés par défaut');
    t.fini(F.calculer(e.scenarios[0]).cas[1].Feau, 'l’étude migrée se calcule');
    var vide = migrer(null);
    t.vrai(vide.etudes.length >= 1, 'sauvegarde vide → exemple chargé');
  }, {groupe: GC, etat: true});

  /* ================================================================
     VERSION 1.1 — valeurs à la main, double calcul, cohérence
     ================================================================ */
  Q.cas('1.1 — Seuil noyé, buse, ressaut, blocs (calculs à la main)', function (t) {
    t.proche(F.villemonte(0.5, 1), 0.845386, 1e-5, 'Villemonte h2/h1 = 0,5');
    t.egal(F.villemonte(0, 1), 1, 'aval sous la crête : pas de correction');
    t.egal(F.villemonte(1, 1), 0, 'aval au niveau de l’amont : plus de débit');
    // buse Ø 0,30 m noyée sous 1 m de charge : 0,6 × 0,0706858 × √19,62
    var s = F.normaliser(Object.assign(F.scenarioDefaut('beton'), {H: 2, buseD: 0.3, buseZ: 0, buseOuverte: true}));
    t.proche(F.debitOuvrage(s, 1.15, 0).buse, 0.187859, 1e-5, 'buse : charge 1 m au-dessus du centre (m³/s)');
    // ressaut : y1 = 0,10 m, v1 = 5 m/s → Fr1 = 5,0482 ; y2 = 0,05 × (√(1 + 8 Fr1²) − 1) = 0,66567 m
    var a = F.protectionAval({L: 1}, {Q: 0.5, chute: 1, vPied: 5, hav: 0.2});
    t.proche(a.y2, 0.665670, 1e-5, 'hauteur conjuguée (m)');
    t.proche(a.Lradier, 6 * 0.665670, 1e-5, 'longueur de radier (m)');
    t.proche(a.fosse, 1.1 * 0.665670 - 0.2, 1e-5, 'profondeur de fosse (m)');
    // Isbash : v = 3 m/s → D = 9 / (2 × 9,81 × 1,65 × 0,86²) = 0,37589 m
    var b = F.protectionAval({L: 1}, {Q: 0.3, chute: 1, vPied: 3, hav: 0});
    t.proche(b.Dimpact, 0.375892, 1e-5, 'diamètre des blocs (m)');
  }, {groupe: GA});

  Q.cas('1.1 — Lane, crue du bassin versant, poissons (calculs à la main)', function (t) {
    var s = F.normaliser(Object.assign(F.scenarioDefaut('gabion'), {lit: 'gravier', ancrage: 0.5, becheAval: 0.5, bb: 3, tapisAmont: 3}));
    var e = F.erosionInterne(s, 1);
    t.proche(e.C, 3.5, 0, 'coefficient de Lane du gravier moyen');
    t.proche(e.Lw, 4, 1e-9, 'cheminement pondéré 2 + 6/3 (m)');
    t.vrai(e.ok, '4 m ≥ 3,5 m : conforme');
    t.proche(F.tcKirpich(1000, 0.02), 17.95304, 1e-4, 'temps de concentration de Kirpich (min)');
    t.proche(F.intensiteMontana(5.9, 0.6, 30), 45.99711, 1e-4, 'intensité de Montana (mm/h)');
    t.proche(F.debitRationnel(0.35, 50, 2), 9.722222, 1e-5, 'méthode rationnelle (m³/s)');
    t.proche(F.crupedix(10, 100, 1), 9.858709, 1e-5, 'CRUPEDIX S = 10 km², Pj10 = 100 mm (m³/s)');
    var p = F.poissons(F.normaliser(Object.assign(F.scenarioDefaut('gabion'), {espece: 'truite', qPasse: 0.05})), 1.0);
    t.egal(p.nChutes, 4, 'chute de 1 m en chutes de 0,30 m maxi → 4 chutes');
    t.proche(p.dh, 0.25, 1e-9, 'chute entre bassins (m)');
    t.proche(p.Vmin, 0.613125, 1e-6, 'volume par bassin 1000 × 9,81 × 0,05 × 0,25 / 200 (m³)');
  }, {groupe: GA});

  Q.cas('1.1 — Rentabilité (calcul à la main)', function (t) {
    // module 0,2 tous les mois, réservé 0,02, équipement 0,15 → 0,15 turbinés ; chute 1 m − 10 % ; η 0,6
    var s = Object.assign(F.scenarioDefaut('gabion'), {H: 1, module: 0.2, fracReserve: 0.1, qEquip: 0.15, pertes: 10, rendement: 0.6, modeAval: 'aucun',
      dispo: 0.95, prixKwh: 0.12, invest: 30000, chargesPct: 2, duree: 20, taux: 3});
    var r = F.calculer(s).rentabilite;
    t.proche(r.Pmax, 0.79461, 1e-6, 'puissance (kW)');
    t.proche(r.E, 6612.744, 1e-5, 'énergie annuelle 0,79461 × 8760 × 0,95 (kWh)');
    t.proche(r.net, 193.5293, 1e-5, 'recette nette (€/an)');
    t.proche(r.retour, 155.0153, 1e-5, 'retour sur investissement (ans)');
  }, {groupe: GA});

  Q.cas('1.1 — Niveau amont : débits additionnés ↔ débit demandé', function (t) {
    [{}, {echB: 0.5, echP: 0.3}, {buseD: 0.3, buseOuverte: true}, {echB: 0.8, echP: 0.4, buseD: 0.4, buseZ: 0.1, buseOuverte: true}].forEach(function (o) {
      var s = F.normaliser(Object.assign(F.scenarioDefaut('gabion'), o));
      [0.05, 0.15, 1.5, 6].forEach(function (Qv) {
        var hav = F.hauteurNormale(Qv, s.B, s.pente, s.K), Z = F.niveauAmont(s, Qv, hav);
        t.proche(F.debitOuvrage(s, Z, hav).total, Qv, 1e-6, JSON.stringify(o) + ' Q = ' + Qv);
      });
    });
    var s0 = F.normaliser(F.scenarioDefaut('gabion'));
    t.proche(F.niveauAmont(s0, 1.5, 0.3) - s0.H, F.lameDeversante(1.5, s0.L, s0.Cd), 1e-6, 'sans annexe ni noyage : formule de seuil retrouvée');
  }, {groupe: GB});

  Q.cas('1.1 — Courbe de remous : Runge-Kutta ↔ méthode pas à pas (énergie)', function (t) {
    [[F.scenarioDefaut('gabion'), 0.15, 1.09], [F.scenarioDefaut('gabion'), 1.5, 1.43], [Object.assign(F.scenarioDefaut('beton'), {pente: 0.002, B: 5}), 3, 2.2]].forEach(function (c) {
      var s = F.normaliser(c[0]), Qv = c[1], Z0 = c[2];
      var l = F.remous(s, Qv, Z0), B = s.B, I = s.pente, K = s.K, g = 9.81;
      var hn = F.hauteurNormale(Qv, B, I, K), hFin = l.pts[l.pts.length - 1].h;
      // méthode pas à pas : on fixe les hauteurs, on calcule les distances
      var n = 4000, dist = 0, h1 = Z0;
      function E(h) { var v = Qv / (B * h); return h + v * v / (2 * g); }
      for (var i = 1; i <= n; i++) {
        var h2 = Z0 + (hFin - Z0) * i / n;
        var Sf = (F.penteFrottement(Qv, h1, B, K) + F.penteFrottement(Qv, h2, B, K)) / 2;
        dist += (E(h1) - E(h2)) / (I - Sf);
        h1 = h2;
      }
      t.proche(l.longueur, dist, 0.02, 'longueur du remous Q = ' + Qv + ' (écart ≤ 2 %)');
      t.vrai(hFin > hn - 1e-9, 'la hauteur reste au-dessus de la hauteur normale');
    });
    var p = F.remous(F.normaliser(F.scenarioDefaut('gabion')), 0, 1);
    t.proche(p.longueur, 100, 1e-9, 'sans débit : retenue plate sur H / pente = 100 m');
  }, {groupe: GB});

  Q.cas('1.1 — Ressaut : conservation de la quantité de mouvement', function (t) {
    [[2, 0.05], [5, 0.1], [8, 0.2]].forEach(function (c) {
      var a = F.protectionAval({L: 1}, {Q: c[0] * c[1], chute: 1, vPied: c[0], hav: 0}), q = c[0] * c[1];
      var M1 = q * q / (9.81 * a.y1) + a.y1 * a.y1 / 2, M2 = q * q / (9.81 * a.y2) + a.y2 * a.y2 / 2;
      t.proche(M1, M2, 1e-9, 'v1 = ' + c[0] + ' m/s');
    });
  }, {groupe: GB});

  Q.cas('1.1 — Rangée par rangée ↔ ouvrage réduit recalculé à part', function (t) {
    [F.scenarioDefaut('gabion'), Object.assign(F.scenarioDefaut('sacs'), {H: 1, bb: 2, bc: 0.8, aUp: 0.6, Qc: 0.6})].forEach(function (s0) {
      var R = F.calculer(s0), s = R.s;
      R.cas.forEach(function (r) {
        r.rangs.forEach(function (x) {
          var y = x.y0, w3 = s.bb - s.aUp - s.bc;
          var red = Object.assign({}, s, {H: s.H - y, bb: (s.bb - w3 * y / s.H) - s.aUp * y / s.H, aUp: s.aUp * (s.H - y) / s.H, hs: Math.max(0, s.hs - y), mu: s.muInt, ancrage: 0});
          var rr = {hd: r.Hup - s.H, hav: Math.max(0, r.hav - y)};
          var ind = stabiliteIndependante(red, rr);
          t.proche(x.FSg, ind.FSg, 1e-6, r.libelle + ' · coupe ' + y + ' m · glissement');
          t.proche(x.FSr, ind.FSr, 1e-6, r.libelle + ' · coupe ' + y + ' m · renversement');
        });
      });
    });
  }, {groupe: GB});

  Q.cas('1.1 — Valeur actuelle nette ↔ formule de l’annuité', function (t) {
    var R = F.calculer(Object.assign(F.scenarioDefaut('gabion'), {invest: 12000, duree: 15, taux: 4, prixKwh: 0.15}));
    var r = R.rentabilite, i = 0.04, n = 15;
    t.proche(r.van, -12000 + r.net * (1 - Math.pow(1 + i, -n)) / i, 1e-9, 'VAN');
  }, {groupe: GB});

  Q.cas('1.1 — Sens physique des nouveaux calculs', function (t) {
    var base = F.scenarioDefaut('gabion'), R0 = F.calculer(base);
    var ech = F.calculer(Object.assign({}, base, {echB: 0.5, echP: 0.3}));
    t.vrai(ech.cas[0].Hup < R0.cas[0].Hup, 'une échancrure abaisse le niveau au débit courant');
    var buse = F.calculer(Object.assign({}, base, {buseD: 0.4, buseOuverte: true}));
    t.vrai(buse.cas[0].Hup < R0.cas[0].Hup, 'une buse ouverte abaisse le niveau');
    var noye = F.calculer(Object.assign({}, base, {modeAval: 'saisi', hAval: 1.2}));
    var libre = F.calculer(Object.assign({}, base, {modeAval: 'saisi', hAval: 0.5}));
    t.vrai(noye.cas[1].Hup > libre.cas[1].Hup, 'seuil noyé : niveau amont plus haut');
    t.vrai(noye.cas[1].debits.crete > 0 && Math.abs(noye.cas[1].debits.total - base.Qc) < 1e-6, 'seuil noyé : le débit passe quand même');
    var berges = F.calculer(Object.assign({}, base, {hBerge: 0.8}));
    t.vrai(berges.lignes[1].depasse != null, 'berges basses → débordement signalé');
    var tapis = F.calculer(Object.assign({}, base, {tapisAmont: 6}));
    t.vrai(tapis.erosion.taux > R0.erosion.taux, 'tapis amont plus long → cheminement plus long');
    var lit = F.calculer(Object.assign({}, base, {lit: 'sable'}));
    t.vrai(lit.erosion.besoin > R0.erosion.besoin, 'sable fin → plus de cheminement exigé que le gravier');
    t.vrai(F.calculer(Object.assign({}, base, {pente: 0.002})).lignes[1].longueur > R0.lignes[1].longueur, 'pente plus faible → remous plus long');
    var ec = F.calculer(Object.assign({}, base, {ec7: true}));
    t.vrai(ec.complements.some(function (c) { return /Eurocode/.test(c.nom); }), 'option Eurocode 7 affichée');
    t.vrai(ec.cas[1].ec7g > 0 && isFinite(ec.cas[1].ec7r), 'taux Eurocode 7 calculés');
    var esp = F.calculer(Object.assign({}, base, {espece: 'petites'}));
    t.vrai(esp.poissons.nChutes >= R0.poissons.nChutes, 'petites espèces → plus de chutes');
    t.vrai(F.calculer(Object.assign({}, base, {prixKwh: 0.3})).rentabilite.retour < R0.rentabilite.retour, 'prix plus haut → retour plus court');
  }, {groupe: GC});

  Q.cas('Sauvegarde de la version 1.0 ouverte en 1.1', function (t) {
    var v10 = {version: 1, etudes: [{id: 'a', nom: 'Seuil 1.0', scenarios: [{nom: 'S1', type: 'gabion', H: 1, bb: 3, bc: 1, aUp: 1, L: 3, B: 3, Qn: 0.15, Qc: 1.5, ancrage: 0.5, protectionAval: true}], actif: 0}]};
    var d = window.FDR_MIGRER(JSON.parse(JSON.stringify(v10))), sc = d.etudes[0].scenarios[0];
    t.egal([sc.H, sc.bb, sc.Qc, sc.protectionAval], [1, 3, 1.5, true], 'valeurs 1.0 conservées');
    t.egal([sc.echB, sc.buseD, sc.buseOuverte], [0, 0, false], 'pas d’annexe ajoutée');
    var R = F.calculer(sc);
    t.proche(R.cas[1].hd, F.lameDeversante(1.5, 3, sc.Cd), 1e-9, 'même lame de crue qu’en 1.0');
  }, {groupe: GC, etat: true});

  /* ================================================================
     VERSION 2.0 — calculs avancés, métré, devis, plans, note
     ================================================================ */
  var M = window.FDR_METRE, PL = window.FDR_PLANS, NT = window.FDR_NOTE;
  Q.cas('2.0 — Portance (EN 1997-1 annexe D), lit trapézoïdal (calculs à la main)', function (t) {
    var fp = F.facteursPortance(30);
    t.proche(fp.Nq, 18.40112, 1e-5, 'Nq pour φ = 30° (table EC7 : 18,40)');
    t.proche(fp.Nc, 30.13963, 1e-5, 'Nc pour φ = 30° (table EC7 : 30,14)');
    t.proche(fp.Ng, 20.09309, 1e-5, 'Nγ pour φ = 30° (table EC7 : 20,09)');
    var p = F.portanceSol(2, 0, 100, 0, 0.5, 0, 30, 10);
    t.proche(p.qult, 292.9365, 1e-5, 'q_ult semelle 2 m, D = 0,5 m, γ′ = 10 (kPa)');
    t.proche(p.fs, 292.9365 / 50, 1e-5, 'sécurité = q_ult / (V/B)');
    var pi = F.portanceSol(2, 0.2, 100, 20, 0.5, 0, 30, 10);
    t.vrai(pi.Bp === 1.6 && pi.iq < 1 && pi.qult < p.qult, 'excentricité et inclinaison réduisent la portance');
    t.proche(F.debitStrickler(0.5, 2, 0.001, 40, 1), 0.809188, 1e-5, 'Strickler lit trapézoïdal B = 2, fruit 1, h = 0,5 (m³/s)');
    t.proche(F.hauteurNormale(0.809188, 2, 0.001, 40, 1), 0.5, 1e-4, 'hauteur normale retrouvée (lit trapézoïdal)');
  }, {groupe: GA});

  Q.cas('2.0 — Khosla, affouillement, Westergaard (calculs à la main)', function (t) {
    var s = F.normaliser(Object.assign(F.scenarioDefaut('gabion'), {bb: 3, tapisAmont: 3, becheAval: 0.5, lit: 'gravier'}));
    var i = F.infiltration(s, 1, {Lw: 4});
    t.proche(i.lambda, 6.520797, 1e-5, 'λ de Khosla (α = 12)');
    t.proche(i.GE, 0.249304, 1e-5, 'gradient de sortie');
    var a = F.affouillement(F.normaliser(Object.assign(F.scenarioDefaut('gabion'), {L: 1, d90: 30})), {Q: 0.5, chute: 1, hav: 0});
    t.proche(a.Yveronese, 1.306765, 1e-5, 'Veronese H = 1 m, q = 0,5 m²/s');
    t.proche(a.Yschoklitsch, 1.077526, 1e-5, 'Schoklitsch d90 = 30 mm');
    var se = F.seisme(F.normaliser(Object.assign(F.scenarioDefaut('bois'), {H: 2, L: 1, zoneSismique: 3, solS: 1})), {Hup: 2, famille: 'ecran', T: 0, nPieux: 2});
    t.proche(se.kh, 1.1 / 9.81, 1e-9, 'kh zone 3 (agr = 1,1 m/s²)');
    t.proche(se.Pe, 7 / 12 * (1.1 / 9.81) * 9.81 * 4, 1e-9, 'surpression de Westergaard (kN)');
    t.egal(F.AGR.slice(1), [0.4, 0.7, 1.1, 1.6, 3.0], 'accélérations des zones 1 à 5 (arrêté du 22/10/2010)');
  }, {groupe: GA});

  Q.cas('2.0 — Métré et devis (contrôle à la main)', function (t) {
    var R = F.calculer(F.scenarioDefaut('gabion')), m = M.metre(R);
    function q(code) { return m.filter(function (l) { return l.code === code; }).reduce(function (a, l) { return a + l.q; }, 0); }
    t.egal(q('GAB-CAGE205'), 5, 'cages 2 × 1 × 0,5 (rangées de 3 et 2 lignes)');
    t.egal(q('GAB-CAGE105'), 5, 'cages 1 × 1 × 0,5');
    t.proche(q('GAB-PIERRE'), 7.5 * 1.7, 1e-9, 'pierres : 7,5 m³ × 1,7 t/m³');
    var d = M.devis(R, M.PRIX_DEFAUT, {fraisGeneraux: 10, aleas: 5, marge: 10, tva: 20, hausseAn: 0});
    var somme = d.lignes.reduce(function (a, l) { return a + l.q * l.pu; }, 0);
    t.proche(d.sec, somme, 1e-9, 'déboursé = Σ quantité × prix');
    t.proche(d.ht, d.sec * 1.15 * 1.10, 1e-9, 'HT = sec × (1 + FG + aléas) × (1 + marge)');
    t.proche(d.ttc, d.ht * 1.2, 1e-9, 'TTC = HT × 1,2');
    var d2 = M.devis(R, M.PRIX_DEFAUT, {hausseAn: 3, moisAvantTravaux: 12});
    t.proche(d2.facteurPrix, 1.03, 1e-12, 'prix lissés : +3 % sur 12 mois');
    var imp = M.csvVersBiblio('code;libelle;unite;prix_ht\nGAB-PIERRE;Pierres;t;40,5\nNEW;Nouveau;u;3', M.PRIX_DEFAUT);
    t.egal([imp.majs, imp.ajouts, M.trouverPrix(imp.biblio, 'GAB-PIERRE').pu], [1, 1, 40.5], 'import CSV : mise à jour et ajout');
  }, {groupe: GA});

  Q.cas('2.0 — Bishop (φ = 0) ↔ calcul indépendant à 400 tranches', function (t) {
    var geo = {pts: [[-10, 3], [0, 3], [4.5, 0], [14, 0]], c: 10, phi: 0, gamma: 20, zw: function () { return -1; }, zp: function () { return -1; }, aireMin: 0};
    [[3, 7, 7.5], [2, 6, 6.2], [4, 8, 8.4]].forEach(function (cc) {
      var xc = cc[0], yc = cc[1], R = cc[2], b = F.bishopCercle(geo, xc, yc, R);
      if (!b) { t.vrai(false, 'cercle non trouvé'); return; }
      var n = 400, w = (b.xb - b.xa) / n, num = 0, den = 0;
      for (var i = 0; i < n; i++) {
        var x = b.xa + (i + 0.5) * w, yb = yc - Math.sqrt(R * R - (x - xc) * (x - xc));
        var yg = x <= 0 ? 3 : x >= 4.5 ? 0 : 3 - 3 * x / 4.5, h = Math.max(0, yg - yb), sa = (xc - x) / R, ca = Math.sqrt(1 - sa * sa);
        num += 10 * w / ca; den += 20 * w * h * sa;
      }
      t.proche(b.F, num / den, 0.02, 'cercle (' + xc + ' ; ' + yc + ') R = ' + R + ' (écart ≤ 2 %)');
    });
    var pente = F.bishopBerge(F.normaliser(Object.assign(F.scenarioDefaut('gabion'), {solC: 0, solPhi: 32, bergePente: 1.5, hBerge: 1.5})), 0, 0, 't');
    t.vrai(pente.F > 0.93 && pente.F < 1.25, 'talus sec sans cohésion : F proche de tan φ / tan β = 0,94 (obtenu ' + pente.F.toFixed(3) + ')');
  }, {groupe: GB});

  Q.cas('2.0 — Laminage : conservation des volumes', function (t) {
    var R = F.calculer(F.scenarioDefaut('gabion')), l = R.laminage, se = l.serie, vi = 0, vo = 0;
    for (var i = 1; i < se.length; i++) { var dt = (se[i].t - se[i - 1].t) * 3600; vi += (se[i].I + se[i - 1].I) / 2 * dt; vo += (se[i].O + se[i - 1].O) / 2 * dt; }
    var dV = function (Z) { return 0.5 * (R.s.B) * Z * (Z / R.s.pente); };
    t.proche(vi - vo, dV(se[se.length - 1].Z) - dV(se[0].Z), 0.05, 'entrée − sortie = variation du stock (écart ≤ 5 %)', 2);
    t.vrai(l.Opic <= l.Qpic + 1e-9, 'la pointe sortante ne dépasse pas la pointe entrante');
  }, {groupe: GB});

  Q.cas('2.0 — Blum : équilibre des moments au pied', function (t) {
    var s = F.normaliser(F.scenarioDefaut('bois')), R = F.calculer(s), b = R.blum, c = R.cas[1];
    var H = s.H, D = b.D0, Ka = F.coefKa(s.solPhi), Kp = 1 / Ka, gs = s.solGamma - 9.81, Zup = c.Hup, hav = c.hav, n = 20000, tot = H + D, M = 0, dz = tot / n;
    for (var i = 0; i < n; i++) {
      var zz = (i + 0.5) * dz, y = H - zz, p;
      if (y >= 0) p = 9.81 * Math.max(0, Zup - y) - 9.81 * Math.max(0, hav - y);
      else { var z = -y; p = Ka * gs * z + 9.81 * (Zup - hav) * Math.max(0, 1 - z / D) - Kp / 1.5 * gs * z; }
      M += p * dz * (tot - zz);
    }
    t.proche(M, 0, 0, 'moment au pied ≈ 0 (kN·m/m)', 0.3);
    t.proche(b.Dreq, 1.2 * b.D0, 1e-12, 'fiche = 1,2 × fiche d’équilibre');
  }, {groupe: GB});

  Q.cas('2.0 — Eurocode 7 ↔ recalcul de l’approche 2', function (t) {
    var R = F.calculer(F.scenarioDefaut('gabion')), r = R.cas[1], a = R.ec7[1].filter(function (x) { return x.cle === 'DA2'; })[0], s = R.s;
    var Ed = 1.35 * (r.Feau + r.Fsed) - r.Faval, Nd = r.W + r.Wv + r.Wa - 1.35 * r.U, Rh = (s.mu * Nd + r.Fp) / 1.1;
    t.proche(a.tauxG, Ed / Rh, 1e-9, 'taux de glissement DA2');
    t.proche(a.tauxR, 1.1 * r.Mr / (0.9 * r.Ms), 1e-9, 'renversement EQU');
  }, {groupe: GB});

  Q.cas('2.0 — Fiabilité, plans, note de calcul', function (t) {
    var s = F.scenarioDefaut('gabion');
    var m1 = F.monteCarlo(s, 300, 7), m2 = F.monteCarlo(s, 300, 7);
    t.egal(m1.pf, m2.pf, 'Monte-Carlo reproductible (même graine)');
    t.vrai(m1.moyenne > 1 && m1.ecartType > 0, 'statistiques cohérentes');
    var sens = F.sensibilite(s), g = sens.filter(function (x) { return x.cle === 'gamma'; })[0];
    t.vrai(g && g.plus20 > g.moins20, 'plus lourd → plus stable');
    Object.keys(F.TYPES).forEach(function (ty) {
      var R = F.calculer(Object.assign(F.scenarioDefaut(ty), {protectionAval: true, echB: 0.5, echP: 0.2, buseD: 0.3, passePrevue: true, embacle: true, zoneSismique: 3}));
      var dx = PL.dxf(R), sv = PL.vues(R).map(function (v) { return PL.svg(v, 600, 300); }).join('');
      t.vrai(/^0\r\nSECTION/.test(dx) && /EOF$/.test(dx) && (dx.match(/\nLINE\r/g) || []).length > 40, ty + ' : DXF valide');
      t.vrai(!/NaN|undefined|Infinity/.test(dx + sv), ty + ' : plans sans valeur impossible');
      var nt = NT.note(R, {nom: 'T'}, {nom: 'D', entreprise: 'CF'}, {sens: null, mc: null}).replace(/<style>[\s\S]*?<\/style>/, '');
      t.vrai(!/NaN|undefined/.test(nt) && (nt.match(/<h2/g) || []).length >= 14, ty + ' : note de calcul complète');
      var d = M.devis(R);
      t.vrai(d.ht > 0 && isFinite(d.ht) && d.manquants === 0 && d.jours > 0, ty + ' : devis chiffré');
    });
  }, {groupe: GC});

  Q.cas('2.1 — Bibliothèque d’ouvrages', function (t) {
    var BI = window.FDR_BIBLIO, ids = {};
    t.vrai(BI.LIVRES.length >= 25, 'au moins 25 ouvrages (' + BI.LIVRES.length + ')');
    BI.LIVRES.forEach(function (b) {
      t.vrai(!ids[b.id], b.id + ' : identifiant unique'); ids[b.id] = 1;
      t.vrai(b.titre && b.auteurs && b.editeur && b.resume && b.themes.length, b.id + ' : fiche complète');
      t.vrai(b.themes.every(function (x) { return BI.THEMES[x]; }), b.id + ' : thèmes connus');
      t.vrai(b.rubriques.every(function (r) { return BI.NOM_RUBRIQUE[r]; }), b.id + ' : rubriques existantes');
      t.vrai(!b.gratuit || /^https:\/\//.test(b.lien || ''), b.id + ' : lien https si gratuit');
      t.vrai(b.etat === 'verifie' || b.etat === 'source', b.id + ' : fiabilité déclarée');
    });
    t.egal(BI.parId('cfbr-petits-barrages').isbn, '2-85362-448-X', 'ISBN Petits barrages (CFBR), recopié du catalogue');
    t.egal(BI.parId('lencastre').pages, 633, 'Lencastre : 633 pages (catalogue)');
    t.egal(BI.parId('royet-surveillance').isbn, '2-85362-662-8', 'ISBN Royet 2006');
    Object.keys(F.TYPES).forEach(function (ty) {
      var l = BI.pourResultat(F.calculer(F.scenarioDefaut(ty)));
      t.vrai(l.length >= 3 && l.length <= 6 && !!l[0], ty + ' : lectures conseillées');
    });
    t.vrai(BI.pourResultat(F.calculer(F.scenarioDefaut('enrochement'))).some(function (b) { return b.id === 'rock-manual'; }), 'enrochement → Guide Enrochement');
    t.vrai(BI.chercher('', 'poissons', true).every(function (b) { return b.gratuit && b.themes.indexOf('poissons') >= 0; }), 'filtres thème + gratuit');
    var perso = {etat: {lencastre: 'a'}, notes: {lencastre: 'p. 12; "test"'}, ajouts: [{id: 'perso-x', perso: true, titre: 'Mon livre', auteurs: 'Moi', editeur: '—', themes: ['barrages'], resume: '', rubriques: []}]};
    var csv = BI.versCSV(perso);
    t.egal(csv.split('\r\n').length, BI.LIVRES.length + 2, 'export CSV : une ligne par livre + en-tête + ajout');
    t.vrai(/Mon livre/.test(csv) && /Je l’ai/.test(csv) && csv.indexOf('"p. 12; ""test"""') >= 0, 'export CSV avec ma bibliothèque et guillemets');
    if (window.FDR_MIGRER) {
      var mig = window.FDR_MIGRER({version: 2, etudes: []});
      t.vrai(!!(mig.biblio && mig.biblio.ajouts && mig.biblio.etat), 'sauvegarde 2.0 → bibliothèque personnelle créée');
    }
  }, {groupe: GC, etat: true});

  /* ================================================================
     2.2 — PHOTOS DU SITE
     ================================================================ */
  var PHO = window.FDR_PHOTOS;
  var JPEG_EXIF = '/9j/4AAQSkZJRgABAQAAAQABAAD/4QFORXhpZgAATU0AKgAAAAgABQEPAAIAAAAGAAAASgEQAAIAAAAJAAAAUAESAAMAAAABAAEAAIdpAAQAAAABAAAAWoglAAQAAAABAAAAoAAAAABBcHBsZQBpUGhvbmUgOAAAAAOQAwACAAAAFAAAAISSCgAMAAAAAQAAAJikBQADAAAAAQAcAAAAAAAAMjAyNjoxMToyOCAxMDo0MjowNwBAD+uFHrhR7AAIAAEAAgAAAAJOAAAAAAIABQAAAAMAAAEGAAMAAgAAAAJFAAAAAAQABQAAAAMAAAEeAAUAAQAAAAEAAAAAAAYABQAAAAEAAAE2ABAAAgAAAAJUAAAAABEABQAAAAEAAAE+AAAAAAAAACsAAAABAAAANAAAAAEAAACZAAAABQAAAAUAAAABAAAAFwAAAAEAAAAtAAAAAQAAAnEAAAACAAAAhwAAAAH/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAMABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCjRRRXMYH/2Q==';
  function octets64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }

  Q.cas('2.2 — Lecture EXIF d’une photo (valeurs écrites dans le fichier test)', function (t) {
    var x = PHO.lireExif(octets64(JPEG_EXIF).buffer);
    t.egal(x.largeur, 16, 'largeur lue dans le JPEG'); t.egal(x.hauteur, 12, 'hauteur');
    t.egal(x.date, '2026-11-28T10:42:07', 'date de prise de vue');
    t.egal(x.modele, 'iPhone 8', 'appareil'); t.egal(x.focale35, 28, 'focale équivalente 24×36');
    t.proche(x.gps.lat, 43 + 52 / 60 + 30.6 / 3600, 1e-9, 'latitude 43°52′30,6″ N');
    t.proche(x.gps.lon, 5 + 23 / 60 + 45 / 3600, 1e-9, 'longitude 5°23′45″ E');
    t.proche(x.gps.alt, 312.5, 1e-9, 'altitude'); t.proche(x.direction, 135, 1e-9, 'boussole');
    var vide = PHO.lireExif(new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9]).buffer);
    t.vrai(vide.gps === null && vide.date === null, 'photo sans EXIF : pas d’invention');
  }, {groupe: GA});

  Q.cas('2.2 — Profil trapézoïdal tracé sur photo (calcul à la main)', function (t) {
    // lit de 2 m au fond, berges à 1/1, hauteur 1 m ; photo à 100 px/m
    var px = [[-2, 1], [-1, 0], [1, 0], [2, 1]].map(function (p) { return [300 + p[0] * 100, 500 - p[1] * 100]; });
    var conv = PHO.convertisseur({etalon: {p1: [0, 0], p2: [100, 0], L: 1}});
    var pr = PHO.profil(conv, px, [[0, 450], [10, 450]]);
    t.proche(pr.B, 2, 1e-9, 'largeur du fond 2 m'); t.proche(pr.hBerge, 1, 1e-9, 'hauteur de berge 1 m'); t.proche(pr.fruit, 1, 1e-9, 'fruit 1/1');
    t.proche(pr.Aplein, 3, 1e-9, 'section pleins bords (2+4)/2 = 3 m²');
    t.proche(pr.Pplein, 2 + 2 * Math.SQRT2, 1e-9, 'périmètre 2 + 2√2 = 4,828 m');
    t.proche(pr.tirant, 0.5, 1e-9, 'tirant d’eau 0,5 m'); t.proche(pr.Aeau, 1.25, 1e-9, 'section mouillée (2+3)/2 × 0,5 = 1,25 m²');
    t.proche(PHO.debitPleinBord(pr, 0.01, 30), 6.553, 1e-3, 'débit pleins bords K30, 1 % : 30 × 3 × 0,6213^(2/3) × 0,1 = 6,553 m³/s');
    t.proche(PHO.focalePx(28, 4032, 3024), 28 / 43.2666 * 5040, 1e-9, 'focale 28 mm sur photo 4032 × 3024 = 3 261,6 px');
    t.proche(PHO.crc32(new TextEncoder().encode('123456789')), 0xCBF43926, 0, 'CRC32 de « 123456789 » = CBF43926 (valeur normalisée)');
    var g = window.FDR_GPS_LOCAL;
    if (g) {
      var r1 = g({lat: 43.8, lon: 5.4, azimut: 0}, {lat: 43.801, lon: 5.4}); t.proche(r1.x, 110.54, 1e-6, 'GPS : 0,001° vers le nord = 110,54 m à l’aval (courant vers le nord)');
      var r2 = g({lat: 43.8, lon: 5.4, azimut: 90}, {lat: 43.801, lon: 5.4}); t.proche(r2.z, -110.54, 1e-6, 'courant vers l’est : le nord est en rive gauche');
    }
  }, {groupe: GA});

  Q.cas('2.2 — Homographie, redressement et position de l’appareil ↔ construction indépendante', function (t) {
    var H = [[1.2, 0.1, 30], [0.05, 0.9, -12], [0.0004, 0.0002, 1]], src = [[0, 0], [100, 0], [100, 80], [0, 80], [50, 40]];
    var H2 = PHO.homographie(src, src.map(function (p) { return PHO.appliquer(H, p); }));
    t.vrai(H.every(function (r, i) { return r.every(function (v, j) { return Math.abs(v - H2[i][j]) < 1e-9; }); }), 'homographie retrouvée (5 points)');
    // plan de berge vu en perspective : rectangle 2 m × 1 m connu, profil tracé dans le même plan
    var Hp = [[180, 25, 400], [-10, -170, 900], [0.02, 0.01, 1]], img = function (q) { return PHO.appliquer(Hp, q); };
    var conv = PHO.convertisseur({rect: {pts: [[0, 0], [2, 0], [2, 1], [0, 1]].map(img), W: 2, H: 1}});
    var vrai = [[0, 1.2], [0.8, 0.1], [1.2, 0], [3.4, 0.05], [4.1, 1.4]], pr = PHO.profil(conv, vrai.map(img));
    t.proche(pr.gueule, 4.1, 1e-6, 'largeur en gueule retrouvée malgré la perspective');
    t.proche(pr.hG, 1.2, 1e-6, 'hauteur rive gauche'); t.proche(pr.hD, 1.4, 1e-6, 'hauteur rive droite');
    t.proche(PHO.mesurer(conv, img([0, 0]), img([3, 0.5])), Math.sqrt(9.25), 1e-6, 'mesure oblique dans le plan redressé');
    // appareil : regard construit à part (visée vers un point), puis retrouvé depuis 4 points au sol
    function cr(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function u(v) { var n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / n, v[1] / n, v[2] / n]; }
    var C = [-6, 1.8, 0.7], T = [0.5, 0, 0.2], fw = u([T[0] - C[0], T[1] - C[1], T[2] - C[2]]), rt = u(cr(fw, [0, 1, 0])), dn = cr(fw, rt), Rc = [rt, dn, fw];
    var po = {R: Rc, t: Rc.map(function (r) { return -(r[0] * C[0] + r[1] * C[1] + r[2] * C[2]); }), f: 3000, cx: 2016, cy: 1512};
    var sol = [[0, -1.5], [0, 1.5], [1, 1.5], [1, -1.5]], pts = sol.map(function (q) { return PHO.projeter(po, [q[0], 0, q[1]]); });
    var p2 = PHO.pose(sol, pts, 3000, 2016, 1512);
    t.proche(p2.C[0], -6, 1e-6, 'appareil : x retrouvé'); t.proche(p2.C[1], 1.8, 1e-6, 'appareil : hauteur retrouvée'); t.proche(p2.C[2], 0.7, 1e-6, 'appareil : z retrouvé');
    t.vrai(PHO.dist(PHO.projeter(p2, [0.5, 1.2, 0.4]), PHO.projeter(po, [0.5, 1.2, 0.4])) < 1e-4, 'un point en hauteur (crête) tombe au même pixel');
    var cam = PHO.cameraThree(p2, 3024); t.proche(cam.fov, 2 * Math.atan(1512 / 3000) * 180 / Math.PI, 1e-9, 'angle de champ vertical');
    t.proche(-cam.base[0][2] * fw[0] - cam.base[1][2] * fw[1] - cam.base[2][2] * fw[2], 1, 1e-6, 'caméra 3D tournée vers l’ouvrage');
  }, {groupe: GB});

  Q.cas('2.2 — Modèle 3D importé (PLY/OBJ) ↔ canal trapézoïdal analytique', function (t) {
    // canal : fond 2 m, berges 1/1 sur 1 m puis plateau, pente 2 %, tourné de 30° et décalé ; points tous les 5 cm
    var B = 2, m = 1, I = 0.02, a = 30 * Math.PI / 180, lignes = [], X = [];
    for (var x = -20; x <= 20.001; x += 0.05) for (var z = -3; z <= 3.001; z += 0.05) {
      var az = Math.abs(z), y = az <= B / 2 ? 0 : az <= B / 2 + m ? (az - B / 2) / m : 1; y += -I * x + 100;
      var E = x * Math.cos(a) - z * Math.sin(a) + 500, N = x * Math.sin(a) + z * Math.cos(a) + 800; X.push(E, N, y);
    }
    var n = X.length / 3, ply = 'ply\nformat ascii 1.0\nelement vertex ' + n + '\nproperty float x\nproperty float y\nproperty float z\nend_header\n';
    for (var i = 0; i < n; i++) lignes.push(X[3 * i].toFixed(3) + ' ' + X[3 * i + 1].toFixed(3) + ' ' + X[3 * i + 2].toFixed(3));
    var nu = PHO.lirePLY(new TextEncoder().encode(ply + lignes.join('\n')));
    t.egal(nu.n, n, 'PLY ascii : tous les points lus');
    // même nuage en PLY binaire
    var ent = new TextEncoder().encode('ply\nformat binary_little_endian 1.0\nelement vertex ' + n + '\nproperty double x\nproperty double y\nproperty double z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n'), bin = new Uint8Array(ent.length + n * 27), dv = new DataView(bin.buffer);
    bin.set(ent); for (var j = 0; j < n; j++) { var o = ent.length + 27 * j; dv.setFloat64(o, X[3 * j], true); dv.setFloat64(o + 8, X[3 * j + 1], true); dv.setFloat64(o + 16, X[3 * j + 2], true); dv.setUint8(o + 24, 200); dv.setUint8(o + 25, 100); dv.setUint8(o + 26, 50); }
    var nb = PHO.lirePLY(bin); t.egal(nb.n, n, 'PLY binaire : tous les points lus'); t.proche(nb.xyz[3 * 7 + 2], X[3 * 7 + 2], 1e-4, 'PLY binaire : coordonnée exacte'); t.proche(nb.rgb[0], 200 / 255, 1e-6, 'PLY binaire : couleur');
    var ob = PHO.lireOBJ('# test\nv 1 2 3\nv 4 5 6 255 0 0\nf 1 2 2\n'); t.egal(ob.n, 2, 'OBJ : sommets'); t.egal(ob.faces, 1, 'OBJ : faces');
    var A = PHO.aligner(nu, {vertical: 'z', auto: true}), pl = PHO.profilLong(A, 0.5, 0.5);
    t.proche(pl.pente, I, 0.02, 'pente du lit retrouvée (2 %) et sens du courant trouvé seul');
    var sec = PHO.sectionTransversale(A, 0, 0.1, 0.05), fond = sec.filter(function (q) { return q[1] < 0.03; });
    t.proche(fond[fond.length - 1][0] - fond[0][0], B, 0.06, 'largeur du fond à l’ouvrage ≈ 2 m');
    t.proche(Math.min(sec[0][1], sec[sec.length - 1][1]), 1, 0.03, 'hauteur de berge ≈ 1 m');
    var g = PHO.mnt(A, 0.25), H = 0.5, Vth = (B * H * H / 2 + m * H * H * H / 3) / I;
    t.proche(PHO.volumeRetenue(g, H), Vth, 0.08, 'volume retenu : (B·H²/2 + m·H³/3)/I = ' + Vth.toFixed(2) + ' m³');
    t.proche(PHO.deblai(g, 0, 1, -1, 1, -0.5), 2 * 1 * 0.5, 0.15, 'déblai d’emprise 1 × 2 × 0,5 m ≈ 1 m³');
  }, {groupe: GB});

  Q.cas('2.2 — Sauvegarde .zip, lit réel, plans, note et migration', function (t) {
    var z = PHO.ecrireZip([{nom: 'sauvegarde.json', data: '{"é":1}'}, {nom: 'photos/ph-1.jpg', data: octets64(JPEG_EXIF)}]), l = PHO.lireZipSync(z);
    t.egal(l.length, 2, 'zip : 2 fichiers'); t.vrai(l.every(function (x) { return x.crcOk; }), 'zip : contrôles CRC justes');
    t.egal(new TextDecoder().decode(l[0].data), '{"é":1}', 'zip : texte accentué intact'); t.egal(l[1].data.length, octets64(JPEG_EXIF).length, 'zip : photo intacte');
    var lit = PHO.litReel([{pk: -10, pts: [[-2, 1], [-1, 0], [1, 0], [2, 1]]}, {pk: 10, pts: [[-3, 2], [-1, 0], [1, 0], [3, 2]]}]);
    t.proche(lit(0, 2.5), 1.25, 1e-9, 'lit réel : à mi-chemin, moyenne de 1 m (berge haute du 1er profil) et 1,5 m (2e profil)');
    t.proche(lit(-30, 0), 0, 1e-9, 'lit réel : fond');
    var s = Object.assign(F.scenarioDefaut('gabion'), {profilReel: [[-2.5, 1.6], [-1.4, 0.3], [-0.8, 0], [0.9, 0.05], [1.6, 0.5], [2.2, 1.9]]}), R = F.calculer(s);
    var sv = window.FDR_PLANS.vues(R).map(function (v) { return window.FDR_PLANS.svg(v, 600, 300); }).join(''), dx = window.FDR_PLANS.dxf(R);
    t.vrai(!/NaN|undefined/.test(sv + dx) && /lit réel relevé/.test(sv), 'plans : coupe avec le lit réel, sans valeur impossible');
    var nt = window.FDR_NOTE.note(R, {nom: 'T'}, {nom: 'D', entreprise: 'CF'}, {photos: [{url: 'x.jpg', legende: 'Berge', date: '2026-12-03', etape: 'État initial'}]});
    t.vrai(/Reportage photographique/.test(nt) && /x\.jpg/.test(nt), 'note de calcul : annexe photos');
    if (window.FDR_MIGRER) {
      var mg = window.FDR_MIGRER({version: 2, etudes: [{id: 'a', nom: 'Ancienne', scenarios: [{type: 'gabion', H: 1.1}]}]});
      t.vrai(mg.version === 3 && Array.isArray(mg.etudes[0].photos) && Array.isArray(mg.etudes[0].profils) && Array.isArray(mg.etudes[0].visites) && mg.etudes[0].scenarios[0].H === 1.1, 'sauvegarde 2.1 → 2.2 : études intactes, photothèque vide créée');
    }
  }, {groupe: GC, etat: true});

  Q.cas('2.2 — Photos du ruisseau de Didier (03/12/2026)', function (t) {
    var e = {photos: []}; window.FDR_PHOTOS_EXEMPLES(e);
    t.egal(e.photos.length, 9, '9 photos du site dans le jeu d’essai');
    e.photos.forEach(function (p) {
      var x = new XMLHttpRequest(); x.open('GET', p.src, false); x.overrideMimeType('text/plain; charset=x-user-defined'); x.send();
      var s = x.responseText, u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xFF;
      var ex = PHO.lireExif(u.buffer);
      t.vrai(ex.largeur === 1024 && ex.hauteur === 768, p.nom + ' : fichier présent, 1024 × 768');
      t.vrai(ex.gps === null, p.nom + ' : pas de GPS dans le fichier envoyé (rien d’inventé)');
    });
    t.note('Aucune cote mesurée sur place n’a encore été fournie : le contrôle des mesures sur photo à ±5 % attend une dimension relevée (largeur du lit ou hauteur de berge).');
  }, {groupe: 'D. Ouvrages réels', etat: true});

  /* ================================================================
     D. OUVRAGES RÉELS
     ================================================================ */
  Q.cas('2.3 — Socle commun branché (sauvegardes, base commune, plantages)', function (t) {
    var SC = window.Socle;
    t.vrai(!!(SC && SC.pret), 'le socle a démarré');
    if (!SC) return;
    t.vrai(SC.estCleDonnees('fdr-donnees') && !SC.estCleDonnees('fdr-ihm'), 'les études sont sauvegardées, pas l’état de l’écran');
    t.vrai(!!document.querySelector('footer.etat .fdr-sc'), 'bouton « Sauvegardes et réglages » dans la barre d’état');
    t.vrai(!SC.raccourcis.some(function (r) { return r.combo === 'Ctrl+K'; }), 'Ctrl+K reste la recherche du logiciel');
    /* comme l’enregistrement automatique du logiciel : les études vont dans le stockage, puis instantané */
    localStorage.setItem('fdr-donnees', JSON.stringify(FDR_IHM.donnees()));
    var inst = SC.sauvegarde.instantane('test');
    t.vrai(inst.donnees['fdr-donnees'] != null && JSON.parse(inst.donnees['fdr-donnees']).etudes.length > 0, 'une sauvegarde contient bien les études');
    t.egal(SC.plantages.liste().length, 0, 'aucun plantage au démarrage');
  }, {groupe: GC});

  (window.FDR_CAS_REELS || []).forEach(function (c) {
    Q.cas('Ouvrage réel — ' + c.nom, function (t) {
      var R = F.calculer(Object.assign(F.scenarioDefaut(c.scenario.type || 'gabion'), c.scenario));
      var pb = anomalies(R); t.vrai(pb.length === 0, pb.join(' ; '));
      var tol = c.tolerance == null ? 0.05 : c.tolerance, r = R.cas[1];
      if (c.reel.pousseeCrue != null) t.proche(r.Feau, c.reel.pousseeCrue, tol, 'poussée en crue (kN)');
      if (c.reel.lameCrue != null) t.proche(r.hd, c.reel.lameCrue, tol, 'lame de crue (m)');
      if (c.reel.glissementCrue != null) t.proche(Math.min(R.cas[1].FSg, R.cas[2].FSg), c.reel.glissementCrue, tol, 'glissement en crue');
      if (c.reel.puissance != null) t.proche(R.energie.P, c.reel.puissance, tol, 'puissance (kW)');
    }, {groupe: 'D. Ouvrages réels'});
  });

  /* ================================================================
     GARDE-FOUS PENDANT L'UTILISATION
     ================================================================ */
  Q.surveiller('fdrCalculer', function (R) {
    var pb = anomalies(R);
    if (pb.length) Q.alerte('Résultat suspect pour « ' + ((R && R.s && R.s.nom) || 'ce scénario') + ' » : ' + pb.slice(0, 2).join(' ; ') + (pb.length > 2 ? ' (+' + (pb.length - 2) + ')' : '') + '. Vérifie avant d’utiliser ces chiffres.');
    var s = R.s;
    Q.borne(s.H, {min: 0.05, max: 15, libelle: 'Hauteur de l’ouvrage', unite: 'm'});
    Q.borne(s.pente, {min: 0.0001, max: 0.3, libelle: 'Pente du lit', unite: 'm/m'});
    Q.borne(s.K, {min: 10, max: 90, libelle: 'Rugosité de Strickler'});
    Q.borne(s.gamma, {min: 3, max: 80, libelle: 'Poids volumique du matériau', unite: 'kN/m³'});
    Q.borne(s.mu, {min: 0.2, max: 1, libelle: 'Coefficient de frottement'});
    Q.borne(s.rendement, {min: 0.1, max: 0.95, libelle: 'Rendement de la turbine'});
    if (s.Qc < s.Qn) Q.alerte('Le débit de crue (' + s.Qc + ' m³/s) est plus petit que le débit courant (' + s.Qn + ' m³/s) dans « ' + s.nom + ' ».');
    if (R.cas[0].famille === 'poids' && isFinite(R.cas[1].FSg)) Q.doubleCalcul('Glissement en crue de « ' + s.nom + ' »', R.cas[1].FSg, stabiliteIndependante(s, R.cas[1]).FSg, 1e-6);
  });

  /* ---------- 2.5 — Cas ajoutés par la série commune (test du test du 09/12/2026) ----------
     Le « test du test » introduit de petites erreurs dans calculs.js : celles qui n'étaient pas vues
     sont couvertes ici, par des valeurs calculées à la main ou un double calcul écrit à part. */
  Q.cas('2.5 — Poussée des sédiments (Rankine) et son bras de levier', function (t) {
    // φ = 30° → Ka = tan²(30°) = 1/3 ; γs = 18 kN/m³ ; hs = 0,60 m ; L = 4 m
    // F = ½ × 1/3 × 18 × 0,60² × 4 = 4,32 kN ; appliquée au tiers de la hauteur : 0,20 m
    var s = F.normaliser({type: 'gabion', hs: 0.6, phi: 30, gammaSed: 18, L: 4, H: 1.5, Qn: 0.2});
    var r = F.cas(s, 'essai', s.Qn);
    t.proche(r.Fsed, 4.32, 1e-9, 'poussée des sédiments (kN)');
    t.proche(r.zSed, 0.2, 1e-9, 'bras de levier des sédiments (m)');
    t.proche(r.T, r.Feau + r.Fsed - r.Faval, 1e-12, 'effort horizontal = eau amont + sédiments − eau aval');
  });

  Q.cas('2.5 — Séisme pseudo-statique (Westergaard, Eurocode 8)', function (t) {
    // zone 3 : agr = 1,1 m/s² ; sol S = 1,2 → kh = 1,1 × 1,2 / 9,81 = 0,134557 ; kv = kh / 2
    // H = 1,5 m (eau à la crête) ; L = 4 m → Pe = 7/12 × kh × 9,81 × 1,5² × 4 = 6,93 kN, à 0,4 × 1,5 = 0,60 m
    var s = F.normaliser({type: 'gabion', hs: 0.6, phi: 30, gammaSed: 18, L: 4, H: 1.5, Qn: 0.2, zoneSismique: 3, solS: 1.2});
    var r = F.cas(s, 'essai', s.Qn);
    var e = F.seisme(s, r);
    t.proche(e.ag, 1.1, 1e-12, 'accélération de référence zone 3 (m/s²)');
    t.proche(e.kh, 0.1345565749, 1e-8, 'coefficient horizontal kh');
    t.proche(e.kv, 0.0672782875, 1e-8, 'coefficient vertical kv = kh / 2');
    t.proche(e.Pe, 6.93, 1e-9, 'surpression de Westergaard (kN)');
    t.proche(e.zPe, 0.6, 1e-12, 'point d’application (m)');
    t.proche(e.Finertie, e.kh * r.W, 1e-12, 'inertie de l’ouvrage = kh × poids');
    var yg = F.section(s).yg;
    t.proche(e.F, e.Finertie + e.Pe, 1e-9, 'effort sismique total');
    t.proche(e.z, (e.Finertie * yg + e.Pe * e.zPe) / (e.Finertie + e.Pe), 1e-9, 'point d’application de l’effort total');
  });

  Q.cas('2.5 — Pieux bois : diamètre requis refait à la main (C24, kmod 0,5, γM 1,3)', function (t) {
    var s = F.normaliser({type: 'pieux', H: 1.2, L: 3, Qn: 0.1, fmk: 24, entraxe: 0.8, fiche: 2, pieuD: 0.2});
    var b = F.blum(s, 1.3, 0.2);
    var fmd = 24 * 0.5 / 1.3;                                   // 9,23 MPa
    t.proche(b.Mpieu, b.Mmax * 0.8 * 1.35, 1e-9, 'moment par pieu = Mmax × entraxe × 1,35 (ELU)');
    t.proche(b.dPieuReq, Math.cbrt(32 * b.Mpieu / 1000 / (Math.PI * fmd)), 1e-9, 'diamètre requis : flexion d’une section ronde');
    t.proche(b.Wacier, b.Mmax * 1.35 * 1e6 / 235 / 1000, 1e-9, 'module d’un profilé acier S235 (cm³/m)');
    t.vrai(b.pieuOk === (0.2 >= b.dPieuReq), 'verdict du pieu cohérent avec le diamètre');
  });

  Q.cas('2.5 — Crue : laminage par la retenue (atténuation et retard)', function (t) {
    var s = F.normaliser({});
    var cr = F.crueBassin(s);
    var Z0 = s.H;
    var l = F.laminage(s, cr, Z0);
    if (!l || !(l.Qpic > 0)) { t.note('laminage non calculé pour l’étude par défaut'); return; }
    t.proche(l.attenuation, (l.Qpic - l.Opic) / l.Qpic, 1e-12, 'atténuation = (Qpic entrant − Qpic sortant) / Qpic entrant');
    t.proche(l.retard, l.tSortie - l.tPic, 1e-12, 'retard = heure du pic sortant − heure du pic entrant');
    t.entre(l.Opic, 0, l.Qpic * 1.0000001, 'la retenue ne crée jamais de débit : pic sortant ≤ pic entrant');
  });
})();
