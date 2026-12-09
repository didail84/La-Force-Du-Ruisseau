/*
 * La Force du Ruisseau — moteur de calcul (partie métier)
 * ------------------------------------------------------------------
 * Toutes les unités : mètres, m³/s, kN, kN·m, kPa, kW.
 * Fichier pur (aucun accès à la page) : utilisable dans l'appli, la page
 * Claude et sous Node (banc d'essai).
 *
 * Méthodes (pré-dimensionnement, à faire valider par un bureau d'études
 * pour tout ouvrage important) :
 *  - poussée hydrostatique amont avec lame déversante, contre-poussée aval ;
 *  - poussée des sédiments déposés (Rankine, Ka = tan²(45° − φ/2)) ;
 *  - sous-pression linéaire de l'amont vers l'aval (coefficient réglable) ;
 *  - poids de l'ouvrage par polygone (section trapézoïdale avec fruits) ;
 *  - glissement, renversement, tiers central, contrainte au sol ;
 *  - lame déversante : Q = Cd · L · √(2g) · h^1,5 ;
 *  - hauteur d'eau normale (Manning-Strickler, lit rectangulaire) ;
 *  - écran bois / palplanches : efforts par pieu et flexion des madriers ;
 *  - puissance de la chute, micro-centrale, hydrolienne ;
 *  - repères réglementaires (rubrique 3.1.1.0, classes de barrages, débit réservé).
 */
(function (racine) {
  'use strict';

  var G = 9.81;            // m/s²
  var RHO = 1000;          // kg/m³
  var GW = RHO * G / 1000; // poids volumique de l'eau : 9,81 kN/m³

  /* ---------- Bibliothèque des ouvrages ---------- */
  var TYPES = {
    gabion: {rangs: true, nom: 'Gabions', famille: 'poids', gamma: 17, mu: 0.6, cU: 1.0, Cd: 0.40,
      aide: 'Cages remplies de pierres (poids volumique ≈ 26 kN/m³ × (1 − 35 % de vides) ≈ 17 kN/m³).'},
    beton: {rangs: true, nom: 'Béton', famille: 'poids', gamma: 24, mu: 0.6, cU: 1.0, Cd: 0.40,
      aide: 'Mur ou seuil en béton non armé (24 kN/m³).'},
    maconnerie: {rangs: true, nom: 'Maçonnerie de pierres', famille: 'poids', gamma: 22, mu: 0.6, cU: 1.0, Cd: 0.40,
      aide: 'Pierres maçonnées au mortier (≈ 22 kN/m³).'},
    enrochement: {nom: 'Enrochement', famille: 'poids', gamma: 17, mu: 0.7, cU: 1.0, Cd: 0.38,
      aide: 'Blocs posés (≈ 17 kN/m³ en place). Prévoir un filtre (géotextile) contre l’érosion interne.'},
    terre: {nom: 'Digue en terre', famille: 'poids', gamma: 19, mu: 0.5, cU: 1.0, Cd: 0.35,
      aide: 'Remblai compacté (≈ 19 kN/m³). Ne doit JAMAIS déborder : prévoir un déversoir à part.'},
    sacs: {rangs: true, nom: 'Batardeau sacs / big bags', famille: 'poids', gamma: 16, mu: 0.45, cU: 1.0, Cd: 0.35,
      aide: 'Ouvrage provisoire de chantier : sacs de sable ou big bags de matériaux (≈ 16 kN/m³).'},
    bois: {nom: 'Écran en madriers bois', famille: 'ecran', gamma: 5, mu: 0.5, cU: 0, Cd: 0.42,
      aide: 'Madriers horizontaux tenus par des pieux battus : le poids ne compte pas, ce sont les pieux qui reprennent la poussée.'},
    palplanches: {nom: 'Palplanches / écran', famille: 'ecran', gamma: 78.5, mu: 0.5, cU: 0, Cd: 0.42,
      aide: 'Écran mince fiché dans le lit (acier, PVC, bois) : poussée reprise par la fiche et les pieux.'}
  };

  var LITS = {
    sable: {nom: 'Sable fin / limon', vadm: 0.5},
    sable_gros: {nom: 'Sable grossier', vadm: 0.8},
    gravier: {nom: 'Gravier', vadm: 1.2},
    galets: {nom: 'Galets', vadm: 1.8},
    argile: {nom: 'Argile compacte', vadm: 1.2},
    enroche: {nom: 'Enrochement / radier', vadm: 3.5},
    rocher: {nom: 'Rocher sain', vadm: 6}
  };

  var TURBINES = [
    {nom: 'Vis hydrodynamique (vis d’Archimède)', hmin: 1, hmax: 10, qmin: 0.1, qmax: 10},
    {nom: 'Roue à aubes (de dessous / de côté)', hmin: 0.5, hmax: 4, qmin: 0.05, qmax: 5},
    {nom: 'Roue à augets (de dessus)', hmin: 2.5, hmax: 10, qmin: 0.02, qmax: 1},
    {nom: 'Turbine Kaplan / hélice', hmin: 2, hmax: 30, qmin: 0.3, qmax: 50},
    {nom: 'Turbine Banki-Michell (cross-flow)', hmin: 3, hmax: 100, qmin: 0.02, qmax: 5},
    {nom: 'Turbine Francis', hmin: 10, hmax: 300, qmin: 0.3, qmax: 50},
    {nom: 'Turbine Pelton', hmin: 50, hmax: 1000, qmin: 0.005, qmax: 5}
  ];

  /* Valeurs par défaut d'une étude (exemple : petit seuil en gabions) */
  function scenarioDefaut(type) {
    type = type || 'gabion';
    var T = TYPES[type] || TYPES.gabion;
    return {
      nom: 'Seuil ' + T.nom.toLowerCase(),
      type: type,
      // Ruisseau
      B: 3, pente: 0.01, K: 30, Qn: 0.15, Qc: 1.5, module: 0.2, lit: 'gravier',
      // Ouvrage
      H: 1, L: 3, bc: T.famille === 'poids' ? 1 : 0.1, bb: T.famille === 'poids' ? 3 : 0.1, aUp: T.famille === 'poids' ? 1 : 0,
      gamma: T.gamma, mu: T.mu, cU: T.cU, Cd: T.Cd, sigmaAdm: 150,
      // Sédiments déposés en amont
      hs: 0, phi: 30, gammaSed: 10,
      // Encastrement de la base dans le lit (bêche) : butée comptée à 50 %
      ancrage: T.famille === 'poids' ? 0.5 : 0, protectionAval: false,
      // Eau aval : auto (hauteur normale), saisie, aucune
      modeAval: 'auto', hAval: 0.2,
      // Retenue (classement)
      volume: null, habitations: false,
      // Écran bois / palplanches
      entraxe: 1.0, epMadrier: 0.075, hMadrier: 0.20, fmk: 24,
      // Micro-centrale
      qEquip: 0.15, rendement: 0.6, pertes: 10, heures: 6000, fracReserve: 0.1,
      // Hydrolienne au fil de l'eau
      aRotor: 0.5, cp: 0.35,
      // Coefficients de sécurité visés
      fsNormal: 1.5, fsCrue: 1.3,
      // 1.1 — Ouvrages annexes : échancrure dans la crête, buse de vidange
      echB: 0, echP: 0, buseD: 0, buseZ: 0, buseOuverte: false,
      // 1.1 — Berges (ligne d'eau amont)
      hBerge: 1.5,
      // 1.1 — Érosion interne (Lane) : bêche aval, tapis étanche amont
      becheAval: T.famille === 'poids' ? 0.5 : 0, tapisAmont: T.famille === 'poids' ? 3 : 2, fiche: T.famille === 'poids' ? 1.5 : 3,
      // 1.1 — Coupes horizontales (gabions rangée par rangée) et Eurocode 7
      hRang: 0.5, muInt: type === 'gabion' ? 0.7 : type === 'sacs' ? 0.5 : 0.6, ec7: false,
      // 1.1 — Crue du bassin versant
      bvS: 2, bvL: 2000, bvPente: 0.03, bvC: 0.35, montanaA: 5.9, montanaB: 0.6, pj10: 80, crupR: 1,
      // 1.1 — Passage des poissons
      espece: 'truite', qPasse: 0.05, largeurBassin: 1.2, tirantBassin: 0.8,
      // 1.1 — Rentabilité de la micro-centrale (débits mensuels en m³/s, vide = module)
      debitsMois: null, prixKwh: 0.12, invest: 30000, chargesPct: 2, duree: 20, taux: 3, dispo: 0.95, qMinFrac: 0.2,
      // 2.0 — Lit trapézoïdal, sol de fondation, berges
      fruitBerge: 0, bergePente: 1.5, solC: 5, solPhi: 32, solGamma: 20, solK: 0, epPermeable: 2, d90: 30,
      // 2.0 — Actions accidentelles et Eurocode 7
      zoneSismique: 1, solS: 1.2, embacle: false, troncD: 0.4, troncL: 8, approcheEC7: 'DA2',
      // 2.0 — Écrans : pieux ronds
      pieuD: 0.3, passePrevue: false
    };
  }

  /* ---------- Outils numériques ---------- */
  function nb(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function bisection(f, a, b, tol, iter) {
    var fa = f(a), fb = f(b);
    if (fa * fb > 0) return NaN;
    for (var i = 0; i < (iter || 200); i++) {
      var m = (a + b) / 2, fm = f(m);
      if (Math.abs(fm) < 1e-12 || (b - a) / 2 < (tol || 1e-9)) return m;
      if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
    }
    return (a + b) / 2;
  }

  /* ---------- Hydraulique ---------- */
  /* Débit Manning-Strickler, lit rectangulaire de largeur B, hauteur h */
  /* Lit trapézoïdal : largeur au fond B, fruit des berges m (m horizontal pour 1 vertical ; 0 = rectangulaire) */
  function geomLit(h, B, m) {
    m = m || 0;
    var A = (B + m * h) * h, P = B + 2 * h * Math.sqrt(1 + m * m), T = B + 2 * m * h;
    return {A: A, P: P, R: A / P, T: T};
  }
  function debitStrickler(h, B, pente, K, m) {
    if (h <= 0) return 0;
    var g = geomLit(h, B, m);
    return K * g.A * Math.pow(g.R, 2 / 3) * Math.sqrt(pente);
  }
  /* Hauteur normale : débit Q dans le lit (bisection) */
  function hauteurNormale(Q, B, pente, K, m) {
    if (!(Q > 0) || !(B > 0) || !(pente > 0) || !(K > 0)) return 0;
    return bisection(function (h) { return debitStrickler(h, B, pente, K, m) - Q; }, 1e-6, 100, 1e-9);
  }
  /* Hauteur critique dans le lit trapézoïdal : Q²·T / (g·A³) = 1 */
  function hauteurCritiqueLit(Q, B, m) {
    if (!(Q > 0) || !(B > 0)) return 0;
    return bisection(function (h) { var g = geomLit(h, B, m); return Q * Q * g.T / (G * g.A * g.A * g.A) - 1; }, 1e-6, 100, 1e-10);
  }
  /* Hauteur critique d'un lit rectangulaire (débit par m : q = Q/L) */
  function hauteurCritique(Q, L) { if (!(Q > 0) || !(L > 0)) return 0; var q = Q / L; return Math.pow(q * q / G, 1 / 3); }
  /* Débit d'un seuil : Q = Cd · L · √(2g) · h^1,5 */
  function debitSeuil(h, L, Cd) { return h > 0 ? Cd * L * Math.sqrt(2 * G) * Math.pow(h, 1.5) : 0; }
  /* Lame déversante pour un débit Q (formule inversée) */
  function lameDeversante(Q, L, Cd) {
    if (!(Q > 0) || !(L > 0) || !(Cd > 0)) return 0;
    return Math.pow(Q / (Cd * L * Math.sqrt(2 * G)), 2 / 3);
  }
  /* Débit mesuré au flotteur : Q = k · (distance / temps) · largeur · profondeur moyenne */
  function debitFlotteur(distance, temps, largeur, profondeur, k) {
    if (!(temps > 0)) return 0;
    return (k == null ? 0.85 : k) * (distance / temps) * largeur * profondeur;
  }

  /* ---------- Géométrie de la section (polygone) ---------- */
  /* x horizontal depuis le pied amont, y vertical depuis la base. */
  function section(s) {
    var H = s.H, bb = s.bb, bc = s.bc, a = clamp(s.aUp || 0, 0, bb);
    var pts = [[0, 0], [bb, 0], [Math.min(a + bc, bb), H], [a, H]];
    var A = 0, cx = 0, cy = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      var cr = p[0] * q[1] - q[0] * p[1];
      A += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr;
    }
    A /= 2;
    if (Math.abs(A) < 1e-12) return {A: 0, xg: bb / 2, yg: H / 2, pts: pts};
    return {A: Math.abs(A), xg: cx / (6 * A), yg: cy / (6 * A), pts: pts};
  }

  /* ---------- Efforts de l'eau ---------- */
  /* Poussée amont sur une hauteur H avec une lame hd au-dessus : résultante et hauteur d'application */
  function pousseeAmont(H, hd, L) { return pousseeNiveau(H + hd, H, L); }
  /* Poussée sur une paroi de hauteur Hw quand l'eau est à la cote Z (au-dessus ou au-dessous du haut de la paroi) */
  function pousseeNiveau(Z, Hw, L) {
    var hw = Math.max(0, Math.min(Z, Hw));
    var F = GW * L * (Z * hw - hw * hw / 2);
    var M = GW * L * (Z * hw * hw / 2 - hw * hw * hw / 3);
    return {F: F, z: F > 0 ? M / F : 0, M: M};
  }
  function pousseeTriangle(h, L, gamma) { gamma = gamma == null ? GW : gamma; return {F: gamma * L * h * h / 2, z: h / 3}; }
  function coefKa(phiDeg) { var r = (45 - phiDeg / 2) * Math.PI / 180; return Math.pow(Math.tan(r), 2); }

  /* ---------- Niveau d'eau amont : crête + échancrure + buse de vidange, seuil noyé ---------- */
  /* Correction de Villemonte pour un déversoir noyé : Q = Q libre × (1 − (h2/h1)^1,5)^0,385 */
  function villemonte(h2, h1) {
    if (!(h1 > 0)) return 0;
    if (!(h2 > 0)) return 1;
    if (h2 >= h1) return 0;
    return Math.pow(1 - Math.pow(h2 / h1, 1.5), 0.385);
  }
  /* Débit qui passe par l'ouvrage quand l'eau amont est à la cote Z (m au-dessus du fond) */
  function debitOuvrage(s, Z, hav) {
    var H = s.H, L = s.L, Cd = s.Cd, r2g = Math.sqrt(2 * G);
    var bE = s.echB > 0 && s.echP > 0 ? Math.min(s.echB, L) : 0;
    var q = {crete: 0, echancrure: 0, buse: 0};
    var h1 = Z - H;
    if (h1 > 0) q.crete = Cd * (L - bE) * r2g * Math.pow(h1, 1.5) * villemonte(hav - H, h1);
    if (bE > 0) {
      var zn = Math.max(0, H - s.echP), he = Z - zn;
      if (he > 0) q.echancrure = Cd * bE * r2g * Math.pow(he, 1.5) * villemonte(hav - zn, he);
    }
    if (s.buseOuverte && s.buseD > 0) {
      var D = s.buseD, zb = Math.max(0, s.buseZ || 0), A = Math.PI * D * D / 4;
      if (Z >= zb + D) {
        var charge = Z - Math.max(zb + D / 2, hav);
        if (charge > 0) q.buse = 0.6 * A * Math.sqrt(2 * G * charge);
      } else if (Z > zb && hav < Z) {
        q.buse = 0.35 * D * r2g * Math.pow(Z - zb, 1.5) * villemonte(hav - zb, Z - zb);
      }
    }
    q.total = q.crete + q.echancrure + q.buse;
    return q;
  }
  /* Cote amont qui fait passer le débit Q (bisection : le débit croît avec la cote) */
  function niveauAmont(s, Q, hav) {
    var seuils = [s.H];
    if (s.echB > 0 && s.echP > 0) seuils.push(Math.max(0, s.H - s.echP));
    if (s.buseOuverte && s.buseD > 0) seuils.push(Math.max(0, s.buseZ || 0));
    var lo = Math.max(hav || 0, Math.min.apply(null, seuils));
    if (!(Q > 0) || debitOuvrage(s, lo, hav).total >= Q) return lo;
    var hi = lo + 1;
    while (debitOuvrage(s, hi, hav).total < Q && hi < lo + 200) hi = lo + (hi - lo) * 2;
    return bisection(function (z) { return debitOuvrage(s, z, hav).total - Q; }, lo, hi, 1e-9);
  }

  /* ---------- Stabilité d'un ouvrage poids au-dessus d'une coupe horizontale (y0 = 0 : la base) ---------- */
  function stabilitePoids(s, Zup, hav, y0, mu, Fp) {
    var H = s.H, L = s.L, bb = s.bb, a0 = clamp(s.aUp || 0, 0, bb), bc = s.bc || 0;
    var w3 = Math.max(0, bb - a0 - bc);
    // géométrie de la partie au-dessus de la coupe (repère local : x depuis le parement amont à la cote y0)
    var Hl = H - y0, xu0 = a0 * y0 / H, xd0 = bb - w3 * y0 / H;
    var bl = xd0 - xu0, a = a0 * Hl / H;
    var g = {H: Hl, bb: bl, bc: bc, aUp: a};
    var Z = Zup - y0, hv = Math.max(0, hav - y0), hvF = Math.min(hv, Hl), hd = Z - Hl;
    var hs = clamp((s.hs || 0) - y0, 0, Hl);
    var up = pousseeNiveau(Z, Hl, L);
    var dn = pousseeTriangle(hvF, L);
    var Ka = coefKa(s.phi);
    var sed = {F: 0.5 * Ka * s.gammaSed * hs * hs * L, z: hs / 3};
    var T = up.F + sed.F - dn.F;
    var sec = section(g);
    var W = s.gamma * sec.A * L, lW = bl - sec.xg;
    // eau posée sur le parement amont incliné (et lame au-dessus)
    var hw = Math.max(0, Math.min(Z, Hl));
    var Wv1 = Hl > 0 ? GW * L * a * hw * hw / (2 * Hl) : 0, xv1 = Hl > 0 ? a * hw / Hl / 3 : 0;
    var Wv2 = GW * L * a * Math.max(0, hd), xv2 = a / 2;
    var Wv = Wv1 + Wv2, xv = Wv > 0 ? (Wv1 * xv1 + Wv2 * xv2) / Wv : 0, lWv = bl - xv;
    // eau aval posée sur le parement aval incliné
    var xTop = Math.min(a + bc, bl);
    var xf = hvF > 0 && Hl > 0 ? bl - (bl - xTop) * hvF / Hl : bl;
    var Wa = GW * L * 0.5 * hvF * (bl - xf), lWa = (bl - xf) / 3;
    // sous-pression linéaire de l'amont vers l'aval
    var p1 = s.cU * GW * Math.max(0, Z), p2 = s.cU * GW * hv;
    var U = L * bl * (p1 + p2) / 2;
    var xU = (p1 + p2) > 0 ? bl * (p1 + 2 * p2) / (3 * (p1 + p2)) : bl / 2;
    var lU = bl - xU;
    var N = W + Wv + Wa - U;
    var Ms = W * lW + Wv * lWv + Wa * lWa + dn.F * dn.z;
    var Mr = up.F * up.z + sed.F * sed.z + U * lU;
    Fp = Fp || 0;
    var FSg = T > 1e-9 ? ((N > 0 ? mu * N : 0) + Fp) / T : Infinity;
    var FSr = Mr > 1e-9 ? Ms / Mr : Infinity;
    var e = N > 0 ? bl / 2 - (Ms - Mr) / N : Infinity;
    var sMax, sMin;
    if (!(N > 0)) { sMax = 0; sMin = 0; }
    else if (Math.abs(e) <= bl / 6) { sMax = N / (bl * L) * (1 + 6 * Math.abs(e) / bl); sMin = N / (bl * L) * (1 - 6 * Math.abs(e) / bl); }
    else { var c = bl / 2 - Math.abs(e); sMax = c > 0 ? 2 * N / (3 * L * c) : Infinity; sMin = 0; }
    // Eurocode 7 simplifié : glissement (approche 2) et renversement (EQU)
    var Ed = 1.35 * (up.F + sed.F) - dn.F;
    var Nd = W + Wv + Wa - 1.35 * U;
    var Rd = ((Nd > 0 ? mu * Nd : 0) + Fp) / 1.1;
    var ec7g = Ed > 1e-9 ? Ed / Math.max(1e-9, Rd) : 0;
    var ec7r = Ms > 0 ? (1.1 * Mr) / (0.9 * Ms) : Infinity;
    return {y0: y0, largeur: bl, Feau: up.F, zEau: up.z, Faval: dn.F, zAval: dn.z, Fsed: sed.F, zSed: sed.z, Ka: Ka, T: T,
      A: sec.A, xg: sec.xg, W: W, lW: lW, Wv: Wv, lWv: lWv, Wa: Wa, lWa: lWa, Fp: Fp, U: U, lU: lU, p1: p1, p2: p2,
      N: N, Ms: Ms, Mr: Mr, FSg: FSg, FSr: FSr, e: e, tiers: Math.abs(e) <= bl / 6, sMax: sMax, sMin: sMin, ec7g: ec7g, ec7r: ec7r};
  }

  /* ---------- Un cas de charge ---------- */
  function cas(s, libelle, Q, avalForce) {
    var T = TYPES[s.type] || TYPES.gabion;
    var H = s.H, L = s.L;
    var hn = hauteurNormale(Q, s.B, s.pente, s.K, s.fruitBerge);
    var hav;
    if (avalForce != null) hav = avalForce;
    else if (s.modeAval === 'aucun') hav = 0;
    else if (s.modeAval === 'saisi') hav = s.hAval;
    else hav = hn;
    var Hup = niveauAmont(s, Q, hav);
    var hd = Hup - H;                 // lame sur la crête (négative : l'eau reste sous la crête)
    var noye = hav > H;
    var havF = Math.min(hav, H);
    var debits = debitOuvrage(s, Hup, hav);

    var up = pousseeNiveau(Hup, H, L);
    var dn = pousseeTriangle(havF, L);
    var hs = clamp(s.hs || 0, 0, H);
    var Ka = coefKa(s.phi);
    var sed = {F: 0.5 * Ka * s.gammaSed * hs * hs * L, z: hs / 3};

    var r = {
      libelle: libelle, Q: Q, hd: hd, Hup: Hup, hn: hn, hav: hav, noye: noye, debits: debits,
      Feau: up.F, zEau: up.z, Faval: dn.F, zAval: dn.z, Fsed: sed.F, zSed: sed.z, Ka: Ka,
      chute: Math.max(0, Hup - hav)
    };
    r.T = up.F + sed.F - dn.F; // effort horizontal résultant (kN), positif vers l'aval
    r.pressionPied = GW * Hup; // kPa au pied amont

    /* Puissance de la chute (énergie dissipée au pied de l'ouvrage) */
    r.Pchute = RHO * G * Q * r.chute / 1000;          // kW
    r.PchuteParM = L > 0 ? r.Pchute / L : 0;          // kW/m
    var hc = hauteurCritique(Q, L);
    r.hc = hc;
    r.vPied = hd > 0 ? Math.sqrt(2 * G * (H + 1.5 * hc)) : Math.sqrt(2 * G * Math.max(0, Hup - hav)); // m/s (estimation)
    r.vCours = hn > 0 && s.B > 0 ? Q / geomLit(hn, s.B, s.fruitBerge).A : 0; // m/s dans le lit

    if (T.famille === 'poids') {
      /* Butée du sol devant la bêche d'ancrage (comptée à 50 %) */
      var D = Math.max(0, s.ancrage || 0);
      var Fp = 0.5 * (1 / coefKa(s.phi)) * 10 * D * D / 2 * L;
      var b = stabilitePoids(s, Hup, hav, 0, s.mu, Fp);
      ['A', 'xg', 'W', 'lW', 'Wv', 'lWv', 'Wa', 'lWa', 'Fp', 'U', 'lU', 'p1', 'p2', 'N', 'Ms', 'Mr', 'FSg', 'FSr', 'e', 'tiers', 'sMax', 'sMin', 'ec7g', 'ec7r']
        .forEach(function (k) { r[k] = b[k]; });
      r.famille = 'poids';
      /* Coupes horizontales (rangées de gabions, lits de sacs…) */
      r.rangs = [];
      var hr = Math.max(0.1, s.hRang || 0.5);
      if (T.rangs) for (var y = hr; y < H - 1e-6; y += hr) r.rangs.push(stabilitePoids(s, Hup, hav, Math.round(y * 1000) / 1000, s.muInt, 0));
    } else {
      var n = Math.max(2, Math.floor(L / Math.max(0.2, s.entraxe) + 1e-9) + 1);
      var Mbase = up.F * up.z + sed.F * sed.z - dn.F * dn.z;
      var court = /crue/i.test(libelle);
      var kmod = court ? 0.70 : 0.50; // classe de service 3 : permanent 0,50 ; court terme 0,70 (EC5 tab. 3.1)
      var gM = 1.3;                   // bois massif
      var fmd = s.fmk * kmod / gM;    // MPa
      var q = 1.35 * GW * Math.max(0, Hup) * s.hMadrier;  // kN/m sur le madrier du bas (ELU)
      var Mmad = q * s.entraxe * s.entraxe / 8;        // kN·m
      var Wel = s.hMadrier * s.epMadrier * s.epMadrier / 6; // m³
      var sig = Wel > 0 ? Mmad / Wel / 1000 : Infinity;    // MPa
      Object.assign(r, {famille: 'ecran', nPieux: n, effortPieu: r.T / (n - 1), Mbase: Mbase, momentPieu: Mbase / (n - 1),
        kmod: kmod, fmd: fmd, qMadrier: q, Mmadrier: Mmad, sigma: sig, tauxMadrier: fmd > 0 ? sig / fmd : Infinity, rangs: []});
    }
    return r;
  }

  /* ---------- Verdicts ---------- */
  function verdictCas(s, r, fsVise) {
    var pts = [];
    function ajoute(nom, val, ok, limite, txt) { pts.push({nom: nom, val: val, etat: ok ? 'ok' : (limite ? 'limite' : 'ko'), txt: txt}); }
    if (r.famille === 'poids') {
      if (!(r.N > 0)) ajoute('Soulèvement', r.N, false, false, 'La sous-pression dépasse le poids : l’ouvrage flotte.');
      ajoute('Glissement', r.FSg, r.FSg >= fsVise, r.FSg >= 1.0, 'Coefficient ' + fmt(r.FSg, 2) + ' (visé ≥ ' + fmt(fsVise, 1) + ')');
      ajoute('Renversement', r.FSr, r.FSr >= fsVise, r.FSr >= 1.0, 'Coefficient ' + fmt(r.FSr, 2) + ' (visé ≥ ' + fmt(fsVise, 1) + ')');
      ajoute('Tiers central', r.e, r.tiers, r.N > 0 && Math.abs(r.e) < s.bb / 2, r.tiers ? 'Résultante dans le tiers central : toute la base appuie.' : 'Résultante hors du tiers central : une partie de la base se décolle.');
      ajoute('Contrainte au sol', r.sMax, r.sMax <= s.sigmaAdm, r.sMax <= s.sigmaAdm * 1.2, fmt(r.sMax, 0) + ' kPa (admissible ' + fmt(s.sigmaAdm, 0) + ' kPa)');
    } else {
      ajoute('Madrier du bas', r.tauxMadrier, r.tauxMadrier <= 1, r.tauxMadrier <= 1.1, 'Taux de travail ' + fmt(r.tauxMadrier * 100, 0) + ' % en flexion');
    }
    var vadm = (LITS[s.lit] || LITS.gravier).vadm;
    if (r.Q > 0 && r.chute > 0.05) {
      if (s.protectionAval) ajoute('Affouillement aval', r.vPied, true, false, 'Vitesse estimée au pied ' + fmt(r.vPied, 1) + ' m/s : protection aval prévue (radier ou fosse en enrochement à dimensionner).');
      else ajoute('Affouillement aval', r.vPied, r.vPied <= vadm, true,
        'Vitesse estimée au pied ' + fmt(r.vPied, 1) + ' m/s pour ' + fmt(vadm, 1) + ' m/s supportés par le lit : ' + (r.vPied <= vadm ? 'pas de protection obligatoire.' : 'prévoir un radier ou une fosse de dissipation en enrochement.'));
    }
    var etat = pts.some(function (p) { return p.etat === 'ko'; }) ? 'ko' : (pts.some(function (p) { return p.etat === 'limite'; }) ? 'limite' : 'ok');
    return {etat: etat, points: pts};
  }

  /* ---------- Micro-centrale et hydrolienne ---------- */
  function energie(s, hAvalNormal) {
    var reserve = s.fracReserve * s.module;
    var dispo = Math.max(0, s.module - reserve);
    var qT = Math.min(dispo, s.qEquip);
    var Hb = Math.max(0, s.H - (hAvalNormal || 0));
    var Hn = Hb * (1 - s.pertes / 100);
    var P = RHO * G * qT * Hn * s.rendement / 1000; // kW
    var E = P * s.heures; // kWh/an
    var turb = TURBINES.filter(function (t) { return Hn >= t.hmin && Hn <= t.hmax && qT >= t.qmin && qT <= t.qmax; }).map(function (t) { return t.nom; });
    var hn = hauteurNormale(s.module, s.B, s.pente, s.K, s.fruitBerge);
    var v = hn > 0 ? s.module / (s.B * hn) : 0;
    var Phyd = 0.5 * RHO * s.aRotor * v * v * v * clamp(s.cp, 0, 0.593) / 1000; // kW
    return {reserve: reserve, dispo: dispo, qTurb: qT, Hbrute: Hb, Hnette: Hn, P: P, E: E, turbines: turb,
      vModule: v, Phydrolienne: Phyd, Ehydrolienne: Phyd * 8760 * 0.5,
      Pbrute: RHO * G * s.module * Hb / 1000};
  }

  /* ---------- Repères réglementaires ---------- */
  function reglementation(s, hAvalModule) {
    var hdM = lameDeversante(s.module, s.L, s.Cd);
    var dNiv = Math.max(0, s.H + hdM - (hAvalModule || 0));
    var r3110 = dNiv >= 0.5 ? 'A' : (dNiv > 0.2 ? 'D' : '—');
    var Vest = s.pente > 0 ? 0.5 * s.B * s.H * (s.H / s.pente) : 0; // m³ (coin d'eau jusqu'au remous)
    var V = s.volume != null && s.volume !== '' ? Number(s.volume) : Vest;
    var Vhm = V / 1e6;
    var K = s.H * s.H * Math.sqrt(Vhm);
    var classe = 'non classé';
    if (s.H >= 20 && K >= 1500) classe = 'A';
    else if (s.H >= 10 && K >= 200) classe = 'B';
    else if ((s.H >= 5 && K >= 20) || (s.H > 2 && Vhm > 0.05 && s.habitations)) classe = 'C';
    var fracMin = s.module > 80 ? 0.05 : 0.1;
    return {deltaNiveau: dNiv, rubrique3110: r3110, volumeEstime: Vest, volume: V, K: K, classe: classe,
      reserveMin: fracMin * s.module, fracMin: fracMin, reserveOk: s.fracReserve >= fracMin - 1e-9};
  }

  /* ================================================================
     1.1 — LIGNE D'EAU EN AMONT (courbe de remous, lit rectangulaire)
     dh/dx = (I − J) / (1 − Fr²), intégrée vers l'amont par Runge-Kutta 4
     ================================================================ */
  function penteFrottement(Q, h, B, K, m) {
    if (!(h > 0)) return Infinity;
    var g = geomLit(h, B, m);
    return Q * Q / (K * K * g.A * g.A * Math.pow(g.R, 4 / 3));
  }
  function remous(s, Q, Zbarrage) {
    var B = s.B, I = s.pente, K = s.K, m = s.fruitBerge || 0;
    var hn = hauteurNormale(Q, B, I, K, m), hc = hauteurCritiqueLit(Q, B, m);
    var pts = [], depasse = null, d = 0, h = Zbarrage, ressaut = null;
    var surele = Zbarrage - hn;
    var Lest = Math.max(5, 2 * Math.max(0.05, surele) / I);
    if (!(Q > 0)) {
      var Lp = Zbarrage / I, n0 = 60;
      for (var k = 0; k <= n0; k++) { var dd = Lp * k / n0, hh = Math.max(0, Zbarrage - I * dd); pts.push({d: dd, h: hh, z: I * dd + hh}); if (depasse == null && hh > s.hBerge) depasse = dd; }
      return {pts: pts, longueur: Lp, hn: 0, hc: 0, depasse: Zbarrage > s.hBerge ? 0 : null, debordeLong: Zbarrage > s.hBerge ? Math.max(0, (Zbarrage - s.hBerge) / I) : 0, ressaut: null, torrentiel: false};
    }
    var f = function (hh) {
      var gl = geomLit(hh, B, m);
      var Fr2 = Q * Q * gl.T / (G * gl.A * gl.A * gl.A);
      var den = 1 - Fr2;
      if (Math.abs(den) < 1e-6) den = den < 0 ? -1e-6 : 1e-6;
      return -(I - penteFrottement(Q, hh, B, K, m)) / den; // dérivée vers l'amont
    };
    var dx = Lest / 400, lim = 10 * Lest, tol = Math.max(0.005, 0.01 * hn);
    pts.push({d: 0, h: h, z: h});
    if (h > s.hBerge) depasse = 0;
    while (d < lim) {
      if (Math.abs(h - hn) <= tol) break;
      if (h <= hc * 1.02) { ressaut = d; break; }
      var k1 = f(h), k2 = f(h + dx * k1 / 2), k3 = f(h + dx * k2 / 2), k4 = f(h + dx * k3);
      var hN = h + dx * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      if (!(hN > 0) || !isFinite(hN)) break;
      h = hN; d += dx;
      pts.push({d: d, h: h, z: I * d + h});
      if (depasse == null && h > s.hBerge) depasse = d;
    }
    var deb = 0;
    for (var i = 1; i < pts.length; i++) if (pts[i].h > s.hBerge) deb = pts[i].d;
    if (pts[0].h > s.hBerge && deb === 0) deb = pts.length > 1 ? pts[1].d : 0;
    return {pts: pts, longueur: d, hn: hn, hc: hc, depasse: depasse, debordeLong: depasse != null ? deb : 0, ressaut: ressaut, torrentiel: hn < hc,
      estimationSimple: Math.max(0, surele) / I};
  }

  /* ================================================================
     1.1 — PROTECTION AVAL : ressaut hydraulique, fosse, taille des blocs (Isbash)
     ================================================================ */
  function protectionAval(s, r) {
    var L = s.L, Q = r.Q;
    if (!(Q > 0) || !(r.chute > 0.05)) return {utile: false};
    var q = Q / L, v1 = Math.max(0.01, r.vPied);
    var y1 = q / v1, Fr1 = v1 / Math.sqrt(G * y1);
    var y2 = y1 / 2 * (Math.sqrt(1 + 8 * Fr1 * Fr1) - 1);
    var Lr = 6 * y2;
    var fosse = Math.max(0, 1.1 * y2 - r.hav);
    var v2 = q / y2;
    var Delta = 1.65;
    function isbash(v, C) { return v * v / (2 * G * Delta * C * C); }
    function masse(D) { return 2650 * Math.PI / 6 * D * D * D; }
    var Dimpact = isbash(v1, 0.86), Daval = isbash(v2, 0.86);
    return {utile: true, q: q, v1: v1, y1: y1, Fr1: Fr1, y2: y2, Lradier: Lr, fosse: fosse, ressautRepousse: r.hav < y2, v2: v2,
      Dimpact: Dimpact, Mimpact: masse(Dimpact), Daval: Daval, Maval: masse(Daval)};
  }

  /* ================================================================
     1.1 — ÉROSION INTERNE (renard) : règle de Lane, cheminement pondéré
     Lw = ΣLv + ΣLh / 3 ≥ C × ΔH
     ================================================================ */
  var LANE = {sable: 7.0, sable_gros: 5.0, gravier: 3.5, galets: 3.0, argile: 2.0, enroche: 2.5, rocher: 0};
  function erosionInterne(s, chuteMax) {
    var T = TYPES[s.type] || TYPES.gabion;
    var C = LANE[s.lit] == null ? 3.5 : LANE[s.lit];
    var Lv = T.famille === 'poids' ? 2 * Math.max(0, s.ancrage || 0) + 2 * Math.max(0, s.becheAval || 0) : 2 * Math.max(0, s.fiche || 0);
    var Lh = (T.famille === 'poids' ? s.bb : 0) + Math.max(0, s.tapisAmont || 0);
    var Lw = Lv + Lh / 3;
    var besoin = C * chuteMax;
    var manque = Math.max(0, besoin - Lw);
    return {C: C, Lv: Lv, Lh: Lh, Lw: Lw, besoin: besoin, chute: chuteMax, ok: C === 0 || Lw >= besoin, taux: besoin > 0 ? Lw / besoin : Infinity,
      becheSupp: manque / 2, tapisSupp: manque * 3};
  }

  /* ================================================================
     1.1 — CRUE DU BASSIN VERSANT
     ================================================================ */
  /* Temps de concentration de Kirpich (min) : L en m, pente en m/m */
  function tcKirpich(Lm, pente) { return 0.0195 * Math.pow(Lm, 0.77) * Math.pow(pente, -0.385); }
  /* Intensité de pluie de Montana : hauteur h = a·t^(1−b) (mm, t en min) → i = 60·a·t^(−b) mm/h */
  function intensiteMontana(a, b, tmin) { return 60 * a * Math.pow(tmin, -b); }
  /* Méthode rationnelle : Q = C·i·A / 3,6 (i en mm/h, A en km²) */
  function debitRationnel(C, i, Akm2) { return C * i * Akm2 / 3.6; }
  /* CRUPEDIX : Q10 = R · S^0,8 · (Pj10 / 80)² */
  function crupedix(Skm2, pj10, R) { return R * Math.pow(Skm2, 0.8) * Math.pow(pj10 / 80, 2); }
  function crueBassin(s) {
    var tc = Math.max(5, tcKirpich(s.bvL, Math.max(1e-4, s.bvPente)));
    var i = intensiteMontana(s.montanaA, s.montanaB, tc);
    var Qr = debitRationnel(s.bvC, i, s.bvS);
    var Qc = crupedix(s.bvS, s.pj10, s.crupR);
    return {tc: tc, intensite: i, rationnelle: Qr, crupedix: Qc, proposee: s.bvS < 1 ? Qr : Qc, methodeProposee: s.bvS < 1 ? 'rationnelle' : 'CRUPEDIX',
      rationnelleValide: s.bvS <= 10, crupedixValide: s.bvS >= 1.4 && s.bvS <= 2000};
  }

  /* ================================================================
     1.1 — PASSAGE DES POISSONS
     Chute entre bassins et puissance volumique dissipée : Larinier (1992, 2002) ;
     pentes de rampes : Larinier, Weibel & Schleiss (EPFL)
     ================================================================ */
  var ESPECES = {
    saumon: {nom: 'Saumon, truite de mer', dh: 0.35, pv: 200, pente: 0.10, chuteRampe: 1.2, tirant: 0.30},
    truite: {nom: 'Truite fario', dh: 0.30, pv: 200, pente: 0.06, chuteRampe: 1.0, tirant: 0.15},
    eauvive: {nom: 'Cyprinidés d’eau vive (chevesne, barbeau)', dh: 0.30, pv: 150, pente: 0.05, chuteRampe: 0.8, tirant: 0.15},
    alose: {nom: 'Alose', dh: 0.25, pv: 150, pente: 0.05, chuteRampe: 0.8, tirant: 0.30},
    petites: {nom: 'Petites espèces, cyprinidés d’eau calme', dh: 0.20, pv: 100, pente: 0.03, chuteRampe: 0.5, tirant: 0.10}
  };
  function poissons(s, chute) {
    var E = ESPECES[s.espece] || ESPECES.truite;
    var n = Math.max(1, Math.ceil(chute / E.dh - 1e-9));
    var dh = chute / n;
    var Q = Math.max(0, s.qPasse);
    var Vmin = Q > 0 ? RHO * G * Q * dh / E.pv : 0;          // m³ d'eau par bassin
    var lgBassin = s.largeurBassin > 0 && s.tirantBassin > 0 ? Vmin / (s.largeurBassin * s.tirantBassin) : 0;
    var lgRetenue = Math.max(lgBassin, 1.0);                   // pas de bassin de moins de 1 m
    var fente = dh > 0 && s.tirantBassin > 0 ? Q / (0.75 * s.tirantBassin * Math.sqrt(2 * G * dh)) : 0; // Cd ≈ 0,75 (fente verticale)
    var nbBassins = Math.max(0, n - 1);
    var longueurPasse = nbBassins * (lgRetenue + 0.15);
    var rampe = chute / E.pente;
    return {espece: E, chute: chute, franchissable: chute <= E.dh, nChutes: n, dh: dh, nbBassins: nbBassins, Vmin: Vmin, lgBassin: lgRetenue,
      largeurFente: fente, longueurPasse: longueurPasse, penteMoy: longueurPasse > 0 ? chute / longueurPasse : 0,
      rampeLongueur: rampe, rampePossible: chute <= E.chuteRampe};
  }

  /* ================================================================
     1.1 — RENTABILITÉ DE LA MICRO-CENTRALE, mois par mois
     ================================================================ */
  var JOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MOIS = ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  function rentabilite(s) {
    var Qm = s.debitsMois || JOURS.map(function () { return s.module; });
    var reserve = s.fracReserve * s.module;
    var mois = Qm.map(function (Q, k) {
      var hav = s.modeAval === 'aucun' ? 0 : s.modeAval === 'saisi' ? s.hAval : hauteurNormale(Q, s.B, s.pente, s.K, s.fruitBerge);
      var qT = Math.max(0, Q - reserve);
      if (qT < s.qMinFrac * s.qEquip) qT = 0;
      qT = Math.min(qT, s.qEquip);
      var Hn = Math.max(0, s.H - hav) * (1 - s.pertes / 100);
      var P = RHO * G * qT * Hn * s.rendement / 1000;
      var E = P * JOURS[k] * 24 * s.dispo;
      return {mois: MOIS[k], Q: Q, qTurb: qT, Hnette: Hn, P: P, E: E};
    });
    var E = mois.reduce(function (a, m) { return a + m.E; }, 0);
    var recette = E * s.prixKwh;
    var charges = s.invest * s.chargesPct / 100;
    var net = recette - charges;
    var t = s.taux / 100, van = -s.invest;
    for (var y = 1; y <= Math.round(s.duree); y++) van += net / Math.pow(1 + t, y);
    var classes = Qm.slice().sort(function (a, b) { return b - a; });
    var heuresPleine = s.qEquip > 0 ? mois.reduce(function (a, m) { return a + (m.qTurb >= s.qEquip - 1e-12 ? JOURS[MOIS.indexOf(m.mois)] * 24 : 0); }, 0) : 0;
    return {mois: mois, E: E, recette: recette, charges: charges, net: net, retour: net > 0 ? s.invest / net : Infinity, van: van, classes: classes,
      Pmax: Math.max.apply(null, mois.map(function (m) { return m.P; })), heuresPleine: heuresPleine};
  }

  /* ================================================================
     2.0 — PORTANCE DU SOL (EN 1997-1, annexe D, conditions drainées)
     q_ult = c'·Nc·ic + q'·Nq·iq + ½·γ'·B'·Nγ·iγ   (semelle filante, B' = B − 2e)
     ================================================================ */
  function facteursPortance(phiDeg) {
    var p = phiDeg * Math.PI / 180, t = Math.tan(p);
    var Nq = Math.exp(Math.PI * t) * Math.pow(Math.tan(Math.PI / 4 + p / 2), 2);
    var Nc = t > 1e-9 ? (Nq - 1) / t : Math.PI + 2;
    var Ng = 2 * (Nq - 1) * t;
    return {Nq: Nq, Nc: Nc, Ng: Ng};
  }
  function portanceSol(B, e, V, H, D, c, phiDeg, gammaD) {
    var Bp = Math.max(0.01, B - 2 * Math.abs(e));
    var f = facteursPortance(phiDeg), t = Math.tan(phiDeg * Math.PI / 180);
    var qs = gammaD * D;
    var den = V + Bp * c * (t > 1e-9 ? 1 / t : 0);
    var rap = den > 0 ? clamp(H / den, 0, 1) : 1;
    var m = 2; // semelle filante (B'/L' → 0)
    var iq = Math.pow(1 - rap, m), ig = Math.pow(1 - rap, m + 1);
    var ic = t > 1e-9 ? iq - (1 - iq) / (f.Nc * t) : 0.5 * (1 + Math.sqrt(Math.max(0, 1 - H / Math.max(1e-9, Bp * c))));
    var qult = c * f.Nc * ic + qs * f.Nq * iq + 0.5 * gammaD * Bp * f.Ng * ig;
    var qd = V / Bp;
    return {Bp: Bp, Nq: f.Nq, Nc: f.Nc, Ng: f.Ng, iq: iq, ig: ig, ic: ic, q: qs, qult: qult, qd: qd, fs: qd > 0 ? qult / qd : Infinity};
  }

  /* ================================================================
     2.0 — STABILITÉ GÉNÉRALE : méthode de Bishop simplifiée (cercles)
     Pente descendant vers les x croissants. Surface : polyligne [[x,y]…].
     ================================================================ */
  function yPoly(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) if (x <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return pts[pts.length - 1][1];
  }
  function bishopCercle(geo, xc, yc, R) {
    var x0 = geo.pts[0][0], x1 = geo.pts[geo.pts.length - 1][0], n = 200, xa = null, xb = null;
    for (var i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n, dx = x - xc;
      if (Math.abs(dx) >= R) continue;
      var yb = yc - Math.sqrt(R * R - dx * dx);
      if (yb < yPoly(geo.pts, x) - 1e-6) { if (xa == null) xa = x; xb = x; }
    }
    if (xa == null || xb - xa < 0.3) return null;
    var ns = 30, b = (xb - xa) / ns, tp = Math.tan(geo.phi * Math.PI / 180), sl = [], aire = 0;
    for (var k = 0; k < ns; k++) {
      var xm = xa + (k + 0.5) * b, dxm = xm - xc;
      if (Math.abs(dxm) >= R) return null;
      var ybm = yc - Math.sqrt(R * R - dxm * dxm), yg = yPoly(geo.pts, xm), hgt = Math.max(0, yg - ybm);
      var zw = geo.zw(xm), zp = Math.max(geo.zp(xm), Math.min(zw, yg));
      // poids déjaugé sous le niveau d'eau extérieur, surpression interstitielle au-delà de l'hydrostatique extérieure
      var sousEau = clamp(zw - ybm, 0, hgt);
      var W = b * (geo.gamma * hgt - GW * sousEau);
      var u = GW * Math.max(0, Math.min(zp, yg) - Math.max(ybm, zw));
      var sa = (xc - xm) / R, ca = Math.sqrt(Math.max(0, 1 - sa * sa));
      sl.push({W: W, u: u, sa: sa, ca: ca}); aire += b * hgt;
    }
    if (aire < geo.aireMin) return null;
    var mot = 0; sl.forEach(function (q) { mot += q.W * q.sa; });
    if (!(mot > 1e-9)) return null;
    var F = 1.5;
    for (var it = 0; it < 60; it++) {
      var res = 0;
      sl.forEach(function (q) { var ma = q.ca + q.sa * tp / F; res += (geo.c * b + Math.max(0, q.W - q.u * b) * tp) / Math.max(0.2, ma); });
      var Fn = res / mot;
      if (Math.abs(Fn - F) < 1e-6) { F = Fn; break; }
      F = Fn;
    }
    return {F: F, xc: xc, yc: yc, R: R, xa: xa, xb: xb};
  }
  function bishop(geo) {
    var xs = geo.pts.map(function (p) { return p[0]; }), ys = geo.pts.map(function (p) { return p[1]; });
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), Hs = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    geo.aireMin = geo.aireMin || 0.04 * Hs * Hs;
    var best = null, nC = 14;
    for (var i = 0; i <= nC; i++) for (var j = 1; j <= nC; j++) {
      var xc = geo.xt0 + (geo.xt1 - geo.xt0) * (i / nC) * 1.4 - (geo.xt1 - geo.xt0) * 0.4;
      var yc = geo.ytop + Hs * 0.1 + Hs * 2.0 * j / nC;
      for (var k = 1; k <= 10; k++) {
        var yfond = geo.ybas - geo.profMax * (k - 1) / 9;  // le cercle descend jusqu'à cette cote
        var R = yc - yfond;
        if (R <= 0.2) continue;
        var c = bishopCercle(geo, xc, yc, R);
        if (c && (!best || c.F < best.F)) best = c;
      }
    }
    return best || {F: Infinity};
  }
  function bishopBerge(s, Zint, Zext, libelle) {
    var hb = s.hBerge, m = s.bergePente, L0 = 3 * hb + 3;
    var pts = [[-L0, hb], [0, hb], [m * hb, 0], [m * hb + L0, 0]];
    var geo = {pts: pts, c: s.solC, phi: s.solPhi, gamma: s.solGamma, xt0: 0, xt1: m * hb, ytop: hb, ybas: 0, profMax: hb * 0.8,
      zw: function () { return Math.min(Zext, hb + 5); }, zp: function () { return Math.min(Zint, hb); }};
    var r = bishop(geo); r.libelle = libelle; r.geo = {pts: pts, zint: Math.min(Zint, hb), zext: Zext}; return r;
  }
  function bishopDigue(s, Zup, hav) {
    var a = s.aUp, bc = s.bc, H = s.H, bb = s.bb, w3 = Math.max(0.01, bb - a - bc), L0 = 3 * H + 2;
    var pts = [[-L0, 0], [0, 0], [a, H], [a + bc, H], [bb, 0], [bb + L0, 0]];
    var geo = {pts: pts, c: s.solC, phi: s.solPhi, gamma: s.solGamma, xt0: a + bc, xt1: bb, ytop: H, ybas: 0, profMax: H * 0.6,
      zw: function (x) { return x < a + bc / 2 ? Zup : hav; },
      zp: function (x) { if (x <= a) return Math.min(Zup, H); if (x >= bb) return hav; return Math.min(Zup, H) + (hav - Math.min(Zup, H)) * (x - a) / (bb - a); }};
    var r = bishop(geo); r.libelle = 'Digue — talus aval, retenue en crue'; r.geo = {pts: pts}; return r;
  }

  /* ================================================================
     2.0 — ÉCOULEMENT SOUS L'OUVRAGE : gradient de sortie (Khosla), débit de fuite
     ================================================================ */
  var PERMEA = {sable: 1e-5, sable_gros: 1e-4, gravier: 1e-3, galets: 1e-2, argile: 1e-8, enroche: 1e-2, rocher: 1e-7};
  var GE_ADM = {sable: 1 / 6, sable_gros: 1 / 5, gravier: 1 / 4, galets: 1 / 4, argile: 1 / 3, enroche: 1 / 4, rocher: 1};
  function infiltration(s, chute, erosion) {
    var T = TYPES[s.type] || TYPES.gabion;
    var b = (T.famille === 'poids' ? s.bb : 0.1) + Math.max(0, s.tapisAmont || 0);
    var d = Math.max(0.05, T.famille === 'poids' ? (s.becheAval || 0) : (s.fiche || 0));
    var alpha = b / d, lambda = (1 + Math.sqrt(1 + alpha * alpha)) / 2;
    var GE = chute / d / (Math.PI * Math.sqrt(lambda));
    var ic = (s.solGamma - GW) / GW;
    var adm = GE_ADM[s.lit] == null ? 0.25 : GE_ADM[s.lit];
    var k = s.solK > 0 ? s.solK : (PERMEA[s.lit] || 1e-4);
    var qm = k * Math.max(0.1, s.epPermeable) * chute / Math.max(0.1, erosion.Lw); // m³/s par m (Darcy, cheminement de Lane)
    var dupuit = s.type === 'terre' ? k * (Math.pow(s.H, 2) - 0) / (2 * Math.max(0.5, s.bb)) : 0;
    return {b: b, d: d, alpha: alpha, lambda: lambda, GE: GE, ic: ic, adm: adm, fs: GE > 0 ? ic / GE : Infinity, ok: GE <= adm, k: k,
      qFuite: qm * s.L, qFuiteDigue: dupuit * s.L, traverse: s.type === 'gabion' || s.type === 'enrochement' || s.type === 'sacs'};
  }

  /* ================================================================
     2.0 — FICHE DES ÉCRANS : méthode de Blum (écran encastré, sol pulvérulent)
     ================================================================ */
  function blum(s, Zup, hav) {
    var H = s.H, Ka = coefKa(s.solPhi), Kp = 1 / Ka, gs = s.solGamma - GW, Kas = coefKa(s.phi);
    var hs = clamp(s.hs || 0, 0, H), dh = Math.max(0, Zup - hav);
    function pression(zz, D) { // zz : profondeur depuis la crête (positive vers le bas) ; retourne la pression nette (kPa)
      var y = H - zz;           // hauteur au-dessus du fond (négative dans le sol)
      if (y >= 0) {
        var pw = GW * Math.max(0, Zup - y) - GW * Math.max(0, hav - y);
        var ps = y < hs ? Kas * s.gammaSed * (hs - y) : 0;
        return pw + ps;
      }
      var z = -y;
      var pa = Ka * (gs * z + s.gammaSed * hs);
      var pwd = GW * dh * Math.max(0, 1 - z / D);
      var pp = Kp / 1.5 * gs * z;
      return pa + pwd - pp;
    }
    function momentPied(D) { // moment au pied de la fiche (positif = renversant)
      var tot = H + D, n = 400, dz = tot / n, M = 0;
      for (var i = 0; i < n; i++) { var zz = (i + 0.5) * dz; M += pression(zz, D) * dz * (tot - zz); }
      return M;
    }
    var D0 = bisection(momentPied, 0.02, 30, 1e-5);
    if (!isFinite(D0)) D0 = 30;
    var Dreq = 1.2 * D0, tot = H + D0, n = 800, dz = tot / n, V = 0, M = 0, Mmax = 0, zM = 0;
    for (var i = 0; i < n; i++) {
      var zz = (i + 0.5) * dz, p = pression(zz, D0);
      M += V * dz + p * dz * dz / 2; V += p * dz;
      if (Math.abs(M) > Math.abs(Mmax)) { Mmax = M; zM = zz; }
    }
    var Mp = Math.abs(Mmax) * s.entraxe * 1.35;            // kN·m par pieu (ELU)
    var fmd = s.fmk * 0.5 / 1.3;                          // MPa (bois C24, classe 3, permanent)
    var dReq = Math.pow(32 * Mp / 1000 / (Math.PI * fmd), 1 / 3); // m
    var Wacier = Math.abs(Mmax) * 1.35 * 1e6 / 235 / 1000; // cm³/m (acier S235)
    return {Wacier: Wacier, Ka: Ka, Kp: Kp, D0: D0, Dreq: Dreq, ok: (s.fiche || 0) >= Dreq, Mmax: Math.abs(Mmax), zMmax: zM - H, Mpieu: Mp, dPieuReq: dReq, pieuOk: s.pieuD >= dReq};
  }

  /* ================================================================
     2.0 — HYDROGRAMME DE CRUE ET LAMINAGE PAR LA RETENUE
     ================================================================ */
  function laminage(s, crue, Z0) {
    var tp = Math.max(0.1, crue.tc / 60), tb = 2.67 * tp, Qp = s.Qc, Qb = s.Qn;
    function I(t) { if (t <= 0) return Qb; if (t <= tp) return Qb + (Qp - Qb) * t / tp; if (t <= tb) return Qb + (Qp - Qb) * (tb - t) / (tb - tp); return Qb; }
    var m = s.fruitBerge || 0, i0 = s.pente;
    function V(Z) { return Z > 0 ? 0.5 * (s.B + m * Z) * Z * (Z / i0) : 0; }
    var Qs = [], Zs = [], nQ = 50, Qmax = Qp * 1.05;
    for (var k = 0; k <= nQ; k++) { var Qk = Qb + (Qmax - Qb) * k / nQ, hk = s.modeAval === 'aucun' ? 0 : hauteurNormale(Qk, s.B, s.pente, s.K, m); Qs.push(Qk); Zs.push(niveauAmont(s, Qk, s.modeAval === 'saisi' ? s.hAval : hk)); }
    function O(Z) { if (Z <= Zs[0]) return Qs[0]; for (var k = 1; k <= nQ; k++) if (Z <= Zs[k]) return Qs[k - 1] + (Qs[k] - Qs[k - 1]) * (Z - Zs[k - 1]) / Math.max(1e-12, Zs[k] - Zs[k - 1]); return Qs[nQ]; }
    function dVdZ(Z) { return (V(Z + 1e-4) - V(Z - 1e-4)) / 2e-4; }
    var dt = tb * 3600 / 1500, Z = Z0 != null ? Z0 : Zs[0], t = 0, serie = [], Opk = 0, Zpk = Z, tO = 0;
    for (var n = 0; n <= 1800; n++) {
      var th = t / 3600, In = I(th), On = O(Z);
      if (n % 15 === 0) serie.push({t: th, I: In, O: On, Z: Z});
      if (On > Opk) { Opk = On; Zpk = Z; tO = th; }
      var f = function (zz, tt) { return (I(tt / 3600) - O(zz)) / Math.max(1e-6, dVdZ(Math.max(1e-3, zz))); };
      var k1 = f(Z, t), k2 = f(Z + dt * k1 / 2, t + dt / 2), k3 = f(Z + dt * k2 / 2, t + dt / 2), k4 = f(Z + dt * k3, t + dt);
      Z += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6; t += dt;
    }
    return {tp: tp, tb: tb, volumeCrue: 0.5 * (Qp - Qb) * tb * 3600 + Qb * tb * 3600, Qpic: Qp, Opic: Opk, Zpic: Zpk, tPic: tp, tSortie: tO,
      attenuation: Qp > 0 ? (Qp - Opk) / Qp : 0, retard: tO - tp, serie: serie, volumeRetenue: V(Zs[0])};
  }

  /* ================================================================
     2.0 — AFFOUILLEMENT AU PIED (fosse creusée par la chute)
     Veronese : Ys = 1,90·H^0,225·q^0,54 ; Schoklitsch : Ys = 4,75·H^0,2·q^0,57 / d90^0,32 (d90 en mm)
     ================================================================ */
  function affouillement(s, r) {
    var q = r.Q / s.L, H = r.chute;
    if (!(q > 0) || !(H > 0.02)) return {utile: false, ds: 0};
    var Yv = 1.90 * Math.pow(H, 0.225) * Math.pow(q, 0.54);
    var Ys = 4.75 * Math.pow(H, 0.2) * Math.pow(q, 0.57) / Math.pow(s.d90, 0.32);
    var dv = Math.max(0, Yv - r.hav), dsch = Math.max(0, Ys - r.hav);
    return {utile: true, q: q, H: H, Yveronese: Yv, Yschoklitsch: Ys, dVeronese: dv, dSchoklitsch: dsch, ds: Math.max(dv, dsch)};
  }

  /* ================================================================
     2.0 — ACTIONS ACCIDENTELLES : embâcle, séisme (pseudo-statique)
     ================================================================ */
  var AGR = [0, 0.4, 0.7, 1.1, 1.6, 3.0]; // m/s² — zones de sismicité 1 à 5 (arrêté du 22/10/2010)
  function accidentel(s, r, Fh, zh, kvW, libelle) {
    if (r.famille !== 'poids') return {libelle: libelle, F: Fh, z: zh, effortPieu: (r.T + Fh) / Math.max(1, (r.nPieux || 2) - 1)};
    var N = r.N - (kvW || 0), Tt = r.T + Fh;
    var FSg = Tt > 1e-9 ? ((N > 0 ? s.mu * N : 0) + r.Fp) / Tt : Infinity;
    var FSr = (r.Mr + Fh * zh) > 1e-9 ? (r.Ms - (kvW || 0) * r.lW) / (r.Mr + Fh * zh) : Infinity;
    return {libelle: libelle, F: Fh, z: zh, FSg: FSg, FSr: FSr, ok: FSg >= 1.1 && FSr >= 1.1};
  }
  function embacle(s, rc) {
    var v = Math.max(0.5, rc.vCours || 0);
    var mTronc = 800 * Math.PI * s.troncD * s.troncD / 4 * s.troncL;
    var Fchoc = mTronc * v / 0.1 / 1000;                         // kN (arrêt en 0,1 s)
    var hdeb = Math.min(1, Math.max(0.2, rc.Hup));
    var Fdeb = 0.5 * RHO * 1.4 * v * v * s.L * hdeb / 1000;       // kN (radeau d'embâcles, Cd = 1,4)
    var F = Math.max(Fchoc, Fdeb), z = Math.max(0, rc.Hup - hdeb / 2);
    var r = accidentel(s, rc, F, z, 0, 'Crue + embâcle');
    r.v = v; r.masse = mTronc; r.Fchoc = Fchoc; r.Fdeb = Fdeb;
    return r;
  }
  function seisme(s, rn) {
    var ag = AGR[s.zoneSismique] || 0.4, kh = ag * s.solS / G, kv = 0.5 * kh;
    var Hw = Math.max(0, Math.min(rn.Hup, s.H));
    var Pe = 7 / 12 * kh * GW * Hw * Hw * s.L, zPe = 0.4 * Hw;     // Westergaard
    var res;
    if (rn.famille === 'poids') {
      var yg = section(s).yg, Fi = kh * rn.W;
      var Fh = Fi + Pe, zh = Fh > 0 ? (Fi * yg + Pe * zPe) / Fh : 0;
      res = accidentel(s, rn, Fh, zh, kv * rn.W, 'Séisme (pseudo-statique)');
      res.Finertie = Fi;
    } else res = accidentel(s, rn, Pe, zPe, 0, 'Séisme (pseudo-statique)');
    res.ag = ag; res.kh = kh; res.kv = kv; res.Pe = Pe; res.zPe = zPe;
    return res;
  }

  /* ================================================================
     2.0 — EUROCODE 7 : approches 1, 2 et 3 (glissement, portance), EQU (renversement)
     ================================================================ */
  var APPROCHES = {
    'DA1-1': {nom: 'Approche 1 — combinaison 1 (A1+M1+R1)', gA: 1.35, gPhi: 1.0, gRh: 1.0, gRv: 1.0},
    'DA1-2': {nom: 'Approche 1 — combinaison 2 (A2+M2+R1)', gA: 1.0, gPhi: 1.25, gRh: 1.0, gRv: 1.0},
    'DA2': {nom: 'Approche 2 (A1+M1+R2)', gA: 1.35, gPhi: 1.0, gRh: 1.1, gRv: 1.4},
    'DA3': {nom: 'Approche 3 (A2+M2+R3)', gA: 1.0, gPhi: 1.25, gRh: 1.0, gRv: 1.0}
  };
  function eurocode7(s, r) {
    if (r.famille !== 'poids') return [];
    var gsD = s.solGamma - GW;
    return Object.keys(APPROCHES).map(function (k) {
      var A = APPROCHES[k];
      var mud = s.mu / A.gPhi, phid = Math.atan(Math.tan(s.solPhi * Math.PI / 180) / A.gPhi) * 180 / Math.PI;
      var Ed = A.gA * (r.Feau + r.Fsed) - r.Faval;
      var Vstab = r.W + r.Wv + r.Wa, Nd = Vstab - A.gA * r.U;
      var Fpd = r.Fp * (coefKa(s.phi) / coefKa(Math.atan(Math.tan(s.phi * Math.PI / 180) / A.gPhi) * 180 / Math.PI)) * 0 + r.Fp / A.gPhi;
      var Rh = ((Nd > 0 ? mud * Nd : 0) + Fpd) / A.gRh;
      var Vd = A.gA * Vstab - r.U;
      var P = portanceSol(s.bb, r.e, Math.max(1e-6, Vd) / s.L, Math.max(0, Ed) / s.L, Math.max(0, s.ancrage), s.solC / A.gPhi, phid, gsD);
      var Rv = P.qult * P.Bp / A.gRv;
      return {cle: k, nom: A.nom, Ed: Ed, Rh: Rh, tauxG: Rh > 0 ? Ed / Rh : Infinity, Vd: Vd / s.L, Rv: Rv, tauxV: Rv > 0 ? (Vd / s.L) / Rv : Infinity,
        tauxR: r.Ms > 0 ? 1.1 * r.Mr / (0.9 * r.Ms) : Infinity};
    });
  }

  /* ================================================================
     2.0 — FIABILITÉ : sensibilité et Monte-Carlo
     ================================================================ */
  function critere(s) {
    var rC = cas(s, 'Crue', s.Qc), rS = cas(s, 'Crue sans eau à l’aval (cas défavorable)', s.Qc, 0);
    if (rC.famille === 'poids') return Math.min(rC.FSg, rS.FSg, rC.FSr, rS.FSr);
    return 1 / Math.max(rC.tauxMadrier, rS.tauxMadrier);
  }
  var PARAMS_SENS = [['mu', 'Frottement à la base'], ['gamma', 'Poids volumique'], ['cU', 'Sous-pression'], ['Qc', 'Débit de crue'], ['ancrage', 'Encastrement'],
    ['bb', 'Largeur de base'], ['H', 'Hauteur'], ['phi', 'Angle des sédiments'], ['hs', 'Sédiments'], ['entraxe', 'Entraxe des pieux'], ['epMadrier', 'Épaisseur des madriers']];
  function sensibilite(sIn) {
    var s = normaliser(sIn), base = critere(s);
    return PARAMS_SENS.map(function (p) {
      var v = s[p[0]];
      if (!(v > 0)) return null;
      var bas = Object.assign({}, s), haut = Object.assign({}, s);
      bas[p[0]] = v * 0.8; haut[p[0]] = v * 1.2;
      if (p[0] === 'cU') haut.cU = Math.min(1, haut.cU);
      var fb = critere(normaliser(bas)), fh = critere(normaliser(haut));
      return {cle: p[0], nom: p[1], base: base, moins20: fb, plus20: fh, ecart: Math.abs(fh - fb)};
    }).filter(function (x) { return x && isFinite(x.ecart); }).sort(function (a, b) { return b.ecart - a.ecart; });
  }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function monteCarlo(sIn, n, seed) {
    var s = normaliser(sIn), R = rng(seed || 12345), echec = 0, vals = [];
    function normal() { var u = Math.max(1e-12, R()), v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    for (var i = 0; i < n; i++) {
      var t = Object.assign({}, s);
      t.mu = Math.max(0.1, s.mu * (1 + 0.10 * normal()));
      t.gamma = Math.max(3, s.gamma * (1 + 0.05 * normal()));
      t.cU = s.cU > 0 ? 0.5 + 0.5 * R() : 0;
      t.Qc = s.Qc * Math.exp(0.3 * normal() - 0.045);
      t.phi = clamp(s.phi * (1 + 0.10 * normal()), 15, 45);
      t.fmk = Math.max(8, s.fmk * (1 + 0.15 * normal()));
      var f = critere(t); vals.push(f); if (f < 1) echec++;
    }
    var moy = vals.reduce(function (a, b) { return a + b; }, 0) / n;
    var et = Math.sqrt(vals.reduce(function (a, b) { return a + (b - moy) * (b - moy); }, 0) / Math.max(1, n - 1));
    vals.sort(function (a, b) { return a - b; });
    return {n: n, pf: echec / n, moyenne: moy, ecartType: et, beta: et > 0 ? (moy - 1) / et : Infinity, p5: vals[Math.floor(0.05 * n)], p50: vals[Math.floor(0.5 * n)]};
  }

  /* ---------- Calcul complet d'une étude ---------- */
  function calculer(sIn) {
    var s = normaliser(sIn);
    var T = TYPES[s.type] || TYPES.gabion;
    var cN = cas(s, 'Débit courant', s.Qn);
    var cC = cas(s, 'Crue', s.Qc);
    var cS = cas(s, 'Crue sans eau à l’aval (cas défavorable)', s.Qc, 0);
    var res = [cN, cC, cS];
    var verdicts = [verdictCas(s, cN, s.fsNormal), verdictCas(s, cC, s.fsCrue), verdictCas(s, cS, s.fsCrue)];
    /* Compléments 1.1 */
    var lignes = [remous(s, s.Qn, cN.Hup), remous(s, s.Qc, cC.Hup)];
    var aval = res.map(function (r) { return protectionAval(s, r); });
    var erosion = erosionInterne(s, Math.max(cN.chute, cC.chute));
    var crue = crueBassin(s);
    var poiss = poissons(s, cN.chute);
    var renta = rentabilite(s);
    var comp = [];
    function ajC(nom, etat, txt) { comp.push({nom: nom, etat: etat, txt: txt}); }
    if (lignes[1].depasse != null) ajC('Berges en crue', 'limite', 'L’eau dépasse la hauteur des berges (' + fmt(s.hBerge, 2) + ' m) sur ' + fmt(lignes[1].debordeLong, 0) + ' m en amont.');
    else ajC('Berges en crue', 'ok', 'Pas de débordement des berges en amont (remous sur ' + fmt(lignes[1].longueur, 0) + ' m).');
    if (erosion.C > 0) ajC('Érosion interne (Lane)', erosion.ok ? 'ok' : erosion.taux >= 0.9 ? 'limite' : 'ko', 'Cheminement ' + fmt(erosion.Lw, 2) + ' m pour ' + fmt(erosion.besoin, 2) + ' m nécessaires' + (erosion.ok ? '.' : ' : approfondir les bêches de ' + fmt(erosion.becheSupp, 2) + ' m (ou tapis amont de ' + fmt(erosion.tapisSupp, 1) + ' m).'));
    var rg = [];
    res.forEach(function (r, k) { (r.rangs || []).forEach(function (x) { var vis = k === 0 ? s.fsNormal : s.fsCrue; if (x.FSg < vis || x.FSr < vis || !(x.N > 0)) rg.push(fmt(x.y0, 2) + ' m'); }); });
    if (cN.famille === 'poids' && cN.rangs.length) ajC('Coupes horizontales', rg.length ? 'ko' : 'ok', rg.length ? 'Glissement ou renversement insuffisant au-dessus de la coupe à ' + rg.filter(function (v, i, t) { return t.indexOf(v) === i; }).join(', ') + '.' : 'Toutes les rangées tiennent (' + cN.rangs.length + ' coupes vérifiées).');
    /* Compléments 2.0 */
    var T0 = TYPES[s.type] || TYPES.gabion;
    var portance = null, bishops = [], infil, fiche = null, lam = null, affou, emb = null, sei, ec7 = [];
    if (cN.famille === 'poids') {
      portance = res.map(function (r) { return r.N > 0 ? portanceSol(s.bb, r.e, r.N / s.L, Math.max(0, r.T) / s.L, Math.max(0, s.ancrage), s.solC, s.solPhi, s.solGamma - GW) : null; });
      var pmin = Math.min.apply(null, portance.map(function (p) { return p ? p.fs : 0; }));
      ajC('Portance du sol', pmin >= 3 ? 'ok' : pmin >= 2 ? 'limite' : 'ko', 'Coefficient de sécurité ' + fmt(pmin, 2) + ' sur la rupture du sol (visé ≥ 3).');
      ec7 = [eurocode7(s, cN), eurocode7(s, cC), eurocode7(s, cS)];
    }
    bishops.push(bishopBerge(s, cN.Hup, cN.Hup, 'Berge amont — retenue normale'));
    bishops.push(bishopBerge(s, cC.Hup, 0, 'Berge amont — vidange rapide après crue'));
    if (s.type === 'terre') bishops.push(bishopDigue(s, cC.Hup, cC.hav));
    var bN = bishops[0].F, bV = bishops[1].F;
    ajC('Stabilité des berges (Bishop)', bN >= 1.5 && bV >= 1.2 ? 'ok' : bN >= 1.3 && bV >= 1.0 ? 'limite' : 'ko', 'Retenue normale ' + fmt(bN, 2) + ' (visé ≥ 1,5) · vidange rapide ' + fmt(bV, 2) + ' (visé ≥ 1,2).');
    if (bishops[2]) ajC('Stabilité du talus de digue (Bishop)', bishops[2].F >= 1.3 ? 'ok' : bishops[2].F >= 1.1 ? 'limite' : 'ko', 'Talus aval en crue : ' + fmt(bishops[2].F, 2) + ' (visé ≥ 1,3).');
    infil = infiltration(s, Math.max(cN.chute, cC.chute), erosion);
    ajC('Gradient de sortie (Khosla)', infil.ok ? 'ok' : infil.GE <= infil.adm * 1.25 ? 'limite' : 'ko', 'Gradient ' + fmt(infil.GE, 3) + ' pour ' + fmt(infil.adm, 3) + ' admissible (sécurité ' + fmt(infil.fs, 1) + ').');
    if (T0.famille === 'ecran') {
      fiche = blum(s, cC.Hup, cC.hav);
      ajC('Fiche de l’écran (Blum)', fiche.ok ? 'ok' : 'ko', 'Fiche nécessaire ' + fmt(fiche.Dreq, 2) + ' m (actuelle ' + fmt(s.fiche, 2) + ' m).');
      if (s.type === 'palplanches') ajC('Palplanches (flexion)', 'ok', 'Module de flexion nécessaire ' + fmt(fiche.Wacier, 0) + ' cm³/m (acier S235) : choisir un profil au moins équivalent.');
      else ajC('Pieux (flexion)', fiche.pieuOk ? 'ok' : 'ko', 'Diamètre nécessaire ' + fmt(fiche.dPieuReq * 100, 0) + ' cm (actuel ' + fmt(s.pieuD * 100, 0) + ' cm).');
    }
    lam = laminage(s, crue, cN.Hup);
    affou = res.map(function (r) { return affouillement(s, r); });
    var dsMax = Math.max(affou[0].ds || 0, affou[1].ds || 0);
    var protege = s.protectionAval || (T0.famille === 'poids' ? (s.becheAval || 0) : (s.fiche || 0)) >= dsMax;
    if (dsMax > 0.01) ajC('Affouillement au pied', protege ? 'ok' : 'limite', 'Fosse naturelle jusqu’à ' + fmt(dsMax, 2) + ' m sous le lit' + (protege ? ' : protégée.' : ' : prévoir radier, fosse en enrochement ou bêche plus profonde.'));
    if (s.embacle) { emb = embacle(s, cC); ajC('Embâcle (accidentel)', emb.FSg == null ? 'ok' : (emb.ok ? 'ok' : 'ko'), emb.FSg == null ? 'Effort ' + fmt(emb.F, 1) + ' kN sur l’écran.' : 'Effort ' + fmt(emb.F, 1) + ' kN · glissement ' + fmt(emb.FSg, 2) + ' · renversement ' + fmt(emb.FSr, 2) + ' (visé ≥ 1,1).'); }
    sei = seisme(s, cN);
    if (s.zoneSismique >= 2) ajC('Séisme (zone ' + s.zoneSismique + ')', sei.FSg == null ? 'ok' : (sei.ok ? 'ok' : 'ko'), sei.FSg == null ? 'Surpression ' + fmt(sei.Pe, 1) + ' kN.' : 'Glissement ' + fmt(sei.FSg, 2) + ' · renversement ' + fmt(sei.FSr, 2) + ' (visé ≥ 1,1).');
    if (s.ec7 && ec7.length) {
      comp = comp.filter(function (c) { return !/Eurocode/.test(c.nom); });
      var cles = s.approcheEC7 === 'DA1' ? ['DA1-1', 'DA1-2'] : [s.approcheEC7];
      var pire2 = 0; ec7.forEach(function (lst) { lst.forEach(function (a) { if (cles.indexOf(a.cle) >= 0) pire2 = Math.max(pire2, a.tauxG, a.tauxV, a.tauxR); }); });
      ajC('Eurocode 7 (' + (s.approcheEC7 === 'DA1' ? 'approche 1' : s.approcheEC7 === 'DA2' ? 'approche 2' : 'approche 3') + ')', pire2 <= 1 ? 'ok' : 'ko', 'Taux de travail maxi ' + fmt(pire2 * 100, 0) + ' % (glissement, portance, renversement EQU).');
    }
    var etatC = comp.some(function (c) { return c.etat === 'ko'; }) ? 'ko' : comp.some(function (c) { return c.etat === 'limite'; }) ? 'limite' : 'ok';
    var tous = verdicts.map(function (v) { return v.etat; }).concat([etatC]);
    var etat = tous.indexOf('ko') >= 0 ? 'ko' : (tous.indexOf('limite') >= 0 ? 'limite' : 'ok');
    var hAvMod = s.modeAval === 'aucun' ? 0 : (s.modeAval === 'saisi' ? s.hAval : hauteurNormale(s.module, s.B, s.pente, s.K, s.fruitBerge));
    var en = energie(s, s.modeAval === 'auto' ? hauteurNormale(s.module, s.B, s.pente, s.K, s.fruitBerge) : hAvMod);
    var reg = reglementation(s, hAvMod);
    var avert = [];
    if (s._ecretes && s._ecretes.length) avert.push('Valeur impossible ramenée à sa limite pour : ' + s._ecretes.join(', ') + '. Vérifiez la saisie.');
    if (s.L > s.B * 1.05) avert.push('La crête (' + fmt(s.L, 2) + ' m) est plus longue que la largeur du lit (' + fmt(s.B, 2) + ' m) : vérifie l’encastrement dans les berges.');
    if (s.bb < s.bc + (s.aUp || 0) - 1e-9) avert.push('La base est plus étroite que la crête : la section a été recadrée.');
    if (T.famille === 'poids' && s.H > 0 && s.bb / s.H < 0.5) avert.push('Base très étroite par rapport à la hauteur (moins de la moitié) : ouvrage élancé.');
    if (s.type === 'terre' && cN.hd > 0.005) avert.push('Une digue en terre ne doit pas être submergée : le débit doit passer par un déversoir séparé.');
    if (cC.hd > 0 && cC.Hup > s.H + 1.0) avert.push('Lame de crue de plus de 1 m : vérifie la hauteur des berges et l’inondation en amont.');
    if (!reg.reserveOk) avert.push('Débit réservé inférieur au plancher légal (' + (reg.fracMin === 0.05 ? '1/20' : '1/10') + ' du module).');
    if (cN.noye) avert.push('Au débit courant, l’eau aval dépasse la crête : seuil noyé (correction de Villemonte appliquée).');
    if (cC.noye) avert.push('En crue, l’eau aval dépasse la crête : seuil noyé (correction de Villemonte appliquée).');
    if (lignes[1].torrentiel) avert.push('Écoulement torrentiel dans le lit en crue : un ressaut se forme en amont de la retenue (vers ' + fmt(lignes[1].ressaut || 0, 0) + ' m).');
    return {s: s, type: T, cas: res, verdicts: verdicts, complements: comp, etatComplements: etatC, etat: etat, energie: en, reglementation: reg, avertissements: avert,
      lignes: lignes, aval: aval, erosion: erosion, crue: crue, poissons: poiss, rentabilite: renta,
      portance: portance, bishop: bishops, infiltration: infil, blum: fiche, laminage: lam, affouillement: affou, embacle: emb, seisme: sei, ec7: ec7};
  }

  function normaliser(sIn) {
    var d = scenarioDefaut(sIn && sIn.type);
    var s = Object.assign({}, d, sIn || {});
    ['B', 'pente', 'K', 'Qn', 'Qc', 'module', 'H', 'L', 'bc', 'bb', 'aUp', 'gamma', 'mu', 'cU', 'Cd', 'sigmaAdm', 'hs', 'phi', 'gammaSed',
      'hAval', 'ancrage', 'echB', 'echP', 'buseD', 'buseZ', 'hBerge', 'becheAval', 'tapisAmont', 'fiche', 'hRang', 'muInt', 'bvS', 'bvL', 'bvPente', 'bvC', 'montanaA', 'montanaB', 'pj10', 'crupR', 'qPasse', 'largeurBassin', 'tirantBassin', 'prixKwh', 'invest', 'chargesPct', 'duree', 'taux', 'dispo', 'qMinFrac', 'fruitBerge', 'bergePente', 'solC', 'solPhi', 'solGamma', 'solK', 'epPermeable', 'd90', 'zoneSismique', 'solS', 'troncD', 'troncL', 'pieuD', 'entraxe', 'epMadrier', 'hMadrier', 'fmk', 'qEquip', 'rendement', 'pertes', 'heures', 'fracReserve', 'aRotor', 'cp', 'fsNormal', 'fsCrue']
      .forEach(function (k) { s[k] = nb(s[k], d[k]); });
    /* Garde-fou des saisies (série commune, point 4) : une hauteur de 99 999 999 999 m bloquait le logiciel
       (des milliards de coupes horizontales). Toute valeur infinie ou démesurée est ramenée à une limite et signalée. */
    var LIMITES = {H: 30, hRang: 30, L: 500, B: 500, bb: 100, bc: 100, hBerge: 100, hAval: 100, hs: 100, ancrage: 100, fiche: 100, becheAval: 100, tapisAmont: 500, Qn: 100000, Qc: 100000, module: 100000};
    s._ecretes = [];
    Object.keys(s).forEach(function (k) {
      var v = s[k]; if (typeof v !== 'number') return;
      var lim = LIMITES[k] || 1e12;
      if (!isFinite(v) || Math.abs(v) > lim) { s[k] = isFinite(v) ? Math.sign(v) * lim : (d[k] != null ? d[k] : 0); s._ecretes.push(k); }
    });
    s.H = Math.max(0.01, s.H); s.L = Math.max(0.05, s.L); s.B = Math.max(0.05, s.B);
    s.bc = Math.max(0, s.bc); s.bb = Math.max(0.05, s.bb, s.bc + Math.max(0, s.aUp));
    s.aUp = clamp(s.aUp, 0, s.bb);
    s.cU = clamp(s.cU, 0, 1); s.rendement = clamp(s.rendement, 0, 1); s.pertes = clamp(s.pertes, 0, 100);
    s.Qn = Math.max(0, s.Qn); s.Qc = Math.max(0, s.Qc); s.module = Math.max(0, s.module);
    s.pente = Math.max(1e-6, s.pente);
    s.echB = Math.max(0, s.echB); s.echP = clamp(s.echP, 0, s.H); s.buseD = Math.max(0, s.buseD); s.buseZ = Math.max(0, s.buseZ);
    s.hRang = Math.max(0.1, s.hRang); s.dispo = clamp(s.dispo, 0, 1); s.qMinFrac = clamp(s.qMinFrac, 0, 1);
    if (!Array.isArray(s.debitsMois) || s.debitsMois.length !== 12) s.debitsMois = null;
    else s.debitsMois = s.debitsMois.map(function (v) { v = Number(v); return isFinite(v) && v >= 0 ? v : s.module; });
    if (!ESPECES[s.espece]) s.espece = 'truite';
    s.fruitBerge = Math.max(0, s.fruitBerge); s.bergePente = Math.max(0.2, s.bergePente); s.solPhi = clamp(s.solPhi, 0, 45); s.solC = Math.max(0, s.solC);
    s.solGamma = Math.max(10.5, s.solGamma); s.zoneSismique = clamp(Math.round(s.zoneSismique), 1, 5); s.d90 = Math.max(0.1, s.d90);
    if (['DA1', 'DA2', 'DA3'].indexOf(s.approcheEC7) < 0) s.approcheEC7 = 'DA2';
    return s;
  }

  function fmt(v, d) {
    if (v === Infinity) return '∞';
    if (typeof v !== 'number' || !isFinite(v)) return '—';
    return v.toLocaleString('fr-FR', {minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d});
  }

  var API = {
    G: G, RHO: RHO, GW: GW, TYPES: TYPES, LITS: LITS, TURBINES: TURBINES, ESPECES: ESPECES, LANE: LANE, MOIS: MOIS,
    villemonte: villemonte, debitOuvrage: debitOuvrage, niveauAmont: niveauAmont, pousseeNiveau: pousseeNiveau, stabilitePoids: stabilitePoids,
    penteFrottement: penteFrottement, remous: remous, protectionAval: protectionAval, erosionInterne: erosionInterne,
    tcKirpich: tcKirpich, intensiteMontana: intensiteMontana, debitRationnel: debitRationnel, crupedix: crupedix, crueBassin: crueBassin,
    poissons: poissons, rentabilite: rentabilite,
    geomLit: geomLit, hauteurCritiqueLit: hauteurCritiqueLit, facteursPortance: facteursPortance, portanceSol: portanceSol, bishop: bishop, bishopCercle: bishopCercle,
    bishopBerge: bishopBerge, bishopDigue: bishopDigue, infiltration: infiltration, blum: blum, laminage: laminage, affouillement: affouillement,
    embacle: embacle, seisme: seisme, eurocode7: eurocode7, APPROCHES: APPROCHES, AGR: AGR, PERMEA: PERMEA, GE_ADM: GE_ADM,
    sensibilite: sensibilite, monteCarlo: monteCarlo, critere: critere, PARAMS_SENS: PARAMS_SENS,
    scenarioDefaut: scenarioDefaut, normaliser: normaliser, calculer: calculer, cas: cas, verdictCas: verdictCas,
    debitStrickler: debitStrickler, hauteurNormale: hauteurNormale, hauteurCritique: hauteurCritique,
    debitSeuil: debitSeuil, lameDeversante: lameDeversante, debitFlotteur: debitFlotteur,
    section: section, pousseeAmont: pousseeAmont, pousseeTriangle: pousseeTriangle, coefKa: coefKa,
    energie: energie, reglementation: reglementation, fmt: fmt
  };
  racine.FDR = API;
  /* Point d'entrée surveillé par le contrôle qualité */
  racine.fdrCalculer = calculer;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
