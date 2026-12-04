/*
 * La Force du Ruisseau 2.0 — note de calcul détaillée (style bureau d'études)
 * Produit un document HTML paginé à l'impression (sommaire, sections numérotées,
 * formules avec les valeurs remplacées pas à pas).
 */
(function (racine) {
  'use strict';
  var F = racine.FDR || (typeof require !== 'undefined' ? require('./calculs.js') : null);
  var f = function (v, d) { return F.fmt(v, d == null ? 2 : d); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

  var CSS = '' +
    '.note{font:10.5pt/1.45 Inter,"Segoe UI",Arial,sans-serif;color:#111}' +
    '.note h1{font-size:20pt;color:#1F7A52;margin:0 0 4px}.note h2{font-size:13pt;color:#1F7A52;border-bottom:1.5px solid #1F7A52;padding-bottom:2px;margin:18px 0 8px;break-after:avoid}' +
    '.note h3{font-size:11pt;margin:12px 0 4px;break-after:avoid}.note table{width:100%;border-collapse:collapse;margin:6px 0 10px;break-inside:avoid}' +
    '.note td,.note th{border:1px solid #bbb;padding:3px 6px;font-size:9.5pt;text-align:left;vertical-align:top}.note th{background:#E3F1EA}' +
    '.note td.n,.note th.n{text-align:right;font-variant-numeric:tabular-nums}' +
    '.note .eq{font-family:"Cambria Math",Cambria,Georgia,serif;margin:3px 0 3px 12px;break-inside:avoid}.note .eq b{font-family:Inter,Arial,sans-serif}' +
    '.note .ok{color:#1F7A52;font-weight:700}.note .ko{color:#B83A2E;font-weight:700}.note .lim{color:#B7791F;font-weight:700}' +
    '.note .garde{border:2px solid #1F7A52;padding:18px;margin-bottom:14px}.note .sommaire li{margin:2px 0}.note .ref{font-size:9pt;color:#555}' +
    '.note .saut{break-before:page}.note .res{background:#F3F7F4;border-left:3px solid #1F7A52;padding:4px 8px;margin:6px 0}' +
    '@media print{@page{size:A4;margin:16mm 14mm 18mm;@bottom-right{content:"Page " counter(page) " / " counter(pages);font:8pt Arial;color:#555}@bottom-left{content:"La Force du Ruisseau — note de calcul";font:8pt Arial;color:#555}}}';

  function verdict(ok, lim) { return ok ? '<span class="ok">VÉRIFIÉ</span>' : lim ? '<span class="lim">LIMITE</span>' : '<span class="ko">NON VÉRIFIÉ</span>'; }
  function eq(nom, formule, subst, res) { return '<div class="eq"><b>' + nom + '</b> : ' + formule + (subst ? ' = ' + subst : '') + ' = <b>' + res + '</b></div>'; }
  function tab(entetes, lignes, numCols) {
    numCols = numCols || [];
    return '<table><thead><tr>' + entetes.map(function (h, i) { return '<th' + (numCols.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      lignes.map(function (l) { return '<tr>' + l.map(function (c, i) { return '<td' + (numCols.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }

  function note(R, etude, reglages, extras) {
    extras = extras || {};
    var s = R.s, T = R.type, P = T.famille === 'poids', g = F.GW, sec = [], num = 0;
    function section(titre, html, saut) { num++; sec.push({n: num, titre: titre, html: '<h2' + (saut ? ' class="saut"' : '') + ' id="s' + num + '">' + num + '. ' + titre + '</h2>' + html}); }
    var cN = R.cas[0], cC = R.cas[1], cS = R.cas[2];

    /* 1. Objet */
    section('Objet et description de l’ouvrage',
      '<p>La présente note justifie le pré-dimensionnement de l’ouvrage « ' + esc(s.nom) + ' » (' + esc(T.nom.toLowerCase()) + ') de l’étude « ' + esc(etude.nom) + ' »' + (etude.chantier ? ', chantier ' + esc(etude.chantier) : '') + (etude.commune ? ' à ' + esc(etude.commune) : '') + '.</p>' +
      '<p>Ouvrage transversal au lit d’un ruisseau : hauteur ' + f(s.H) + ' m au-dessus du fond, crête déversante de ' + f(s.L) + ' m' + (P ? ', base ' + f(s.bb) + ' m, crête ' + f(s.bc) + ' m, fruit amont ' + f(s.aUp) + ' m' : ', écran fiché de ' + f(s.fiche) + ' m') + '.' +
      (s.echB > 0 && s.echP > 0 ? ' Échancrure de ' + f(s.echB) + ' × ' + f(s.echP) + ' m.' : '') + (s.buseD > 0 ? ' Buse de vidange Ø ' + f(s.buseD * 1000, 0) + ' mm.' : '') + '</p>');

    /* 2. Hypothèses */
    section('Hypothèses, méthodes et références',
      '<ul><li>Hydrostatique : γw = 9,81 kN/m³ ; poussée intégrée sur la hauteur mouillée.</li>' +
      '<li>Débit sur la crête : Q = Cd·L·√(2g)·h^1,5, correction de Villemonte en cas de noyage ; orifice : Q = 0,6·A·√(2g·Δh).</li>' +
      '<li>Hauteur normale : Manning-Strickler, lit trapézoïdal (fruit ' + f(s.fruitBerge) + ') ; courbe de remous par intégration Runge-Kutta 4.</li>' +
      '<li>Sous-pression linéaire de l’amont vers l’aval, coefficient ' + f(s.cU) + ' ; sédiments : Rankine, Ka = tan²(45° − φ/2).</li>' +
      '<li>Stabilité externe : glissement, renversement autour du pied aval, tiers central, contraintes de Navier ; portance EN 1997-1 annexe D.</li>' +
      '<li>Eurocode 7 : approches 1, 2, 3 (NF EN 1997-1 et annexe nationale) ; renversement à l’EQU (1,1 / 0,9).</li>' +
      '<li>Écoulements souterrains : Lane (cheminement pondéré), Khosla (gradient de sortie), Darcy.</li>' +
      '<li>Écrans : bois C24 (NF EN 338), NF EN 1995-1-1 (kmod, γM = 1,3) ; fiche par la méthode de Blum.</li>' +
      '<li>Protection aval : ressaut (Bélanger), Isbash ; affouillement : Veronese, Schoklitsch.</li>' +
      '<li>Hydrologie : méthode rationnelle (Montana, Kirpich), CRUPEDIX ; laminage par la retenue (Runge-Kutta).</li>' +
      '<li>Actions accidentelles : séisme pseudo-statique (zonage du 22/10/2010, Westergaard), embâcle.</li>' +
      '<li>Réglementation : code de l’environnement, R214-1 (rubrique 3.1.1.0), R214-112, L214-18.</li></ul>' +
      '<p class="ref">Pré-dimensionnement : la note ne remplace pas une étude géotechnique (mission G2) ni la validation d’un bureau d’études pour un ouvrage à enjeu.</p>');

    /* 3. Données */
    section('Données d’entrée',
      '<h3>Ruisseau</h3>' + tab(['Grandeur', 'Valeur'], [['Largeur au fond B', f(s.B) + ' m'], ['Fruit des berges', f(s.fruitBerge)], ['Pente du lit I', f(s.pente * 100, 2) + ' %'], ['Rugosité de Strickler K', f(s.K, 0)],
        ['Débit courant Qn', f(s.Qn, 3) + ' m³/s'], ['Débit de crue Qc', f(s.Qc, 3) + ' m³/s'], ['Module', f(s.module, 3) + ' m³/s'], ['Hauteur des berges', f(s.hBerge) + ' m'], ['Lit aval', esc(F.LITS[s.lit].nom)]], [1]) +
      '<h3>Ouvrage et matériaux</h3>' + tab(['Grandeur', 'Valeur'], [['Type', esc(T.nom)], ['Hauteur H', f(s.H) + ' m'], ['Longueur de crête L', f(s.L) + ' m']].concat(P ? [['Largeur de base / crête', f(s.bb) + ' / ' + f(s.bc) + ' m'], ['Fruit amont', f(s.aUp) + ' m'], ['Poids volumique', f(s.gamma, 1) + ' kN/m³'], ['Frottement de base μ', f(s.mu)], ['Encastrement (bêche amont)', f(s.ancrage) + ' m'], ['Bêche aval', f(s.becheAval) + ' m']] :
        [['Entraxe des pieux', f(s.entraxe) + ' m'], ['Madriers', f(s.epMadrier * 100, 1) + ' × ' + f(s.hMadrier * 100, 0) + ' cm, fm,k = ' + f(s.fmk, 0) + ' MPa'], ['Fiche', f(s.fiche) + ' m'], ['Pieux', 'Ø ' + f(s.pieuD * 100, 0) + ' cm']]), [1]) +
      '<h3>Sol</h3>' + tab(['Grandeur', 'Valeur'], [['Cohésion c′', f(s.solC, 1) + ' kPa'], ['Angle de frottement φ′', f(s.solPhi, 1) + '°'], ['Poids volumique saturé', f(s.solGamma, 1) + ' kN/m³'], ['Sédiments déposés', f(s.hs) + ' m (φ = ' + f(s.phi, 0) + '°, γ′ = ' + f(s.gammaSed, 1) + ' kN/m³)'],
        ['Perméabilité k', (R.infiltration.k).toExponential(1) + ' m/s'], ['d90 du lit', f(s.d90, 0) + ' mm'], ['Zone de sismicité', String(s.zoneSismique)]], [1]));

    /* 4. Hydrologie */
    var cr = R.crue, lam = R.laminage;
    section('Hydrologie',
      eq('Temps de concentration (Kirpich)', 'tc = 0,0195·L^0,77·I^−0,385', '0,0195 × ' + f(s.bvL, 0) + '^0,77 × ' + f(s.bvPente, 3) + '^−0,385', f(cr.tc, 1) + ' min') +
      eq('Intensité (Montana)', 'i = 60·a·tc^−b', '60 × ' + f(s.montanaA) + ' × ' + f(cr.tc, 1) + '^−' + f(s.montanaB), f(cr.intensite, 1) + ' mm/h') +
      eq('Méthode rationnelle', 'Q = C·i·A / 3,6', f(s.bvC) + ' × ' + f(cr.intensite, 1) + ' × ' + f(s.bvS) + ' / 3,6', f(cr.rationnelle, 2) + ' m³/s') +
      eq('CRUPEDIX', 'Q10 = R·S^0,8·(Pj10/80)²', f(s.crupR) + ' × ' + f(s.bvS) + '^0,8 × (' + f(s.pj10, 0) + '/80)²', f(cr.crupedix, 2) + ' m³/s') +
      '<p>Débit de crue retenu pour les calculs : <b>' + f(s.Qc, 3) + ' m³/s</b>.</p>' +
      '<h3>Hydrogramme et laminage</h3><p>Hydrogramme triangulaire : montée en ' + f(lam.tp, 2) + ' h, base ' + f(lam.tb, 2) + ' h, volume ' + f(lam.volumeCrue, 0) + ' m³. Retenue initiale ≈ ' + f(lam.volumeRetenue, 0) + ' m³.</p>' +
      tab(['Grandeur', 'Valeur'], [['Débit de pointe entrant', f(lam.Qpic, 3) + ' m³/s'], ['Débit de pointe sortant', f(lam.Opic, 3) + ' m³/s'], ['Écrêtement', f(lam.attenuation * 100, 1) + ' %'], ['Retard du pic', f(lam.retard * 60, 0) + ' min'], ['Cote maximale', f(lam.Zpic, 3) + ' m']], [1]) +
      '<p class="ref">Un petit seuil ne lamine presque pas la crue : les calculs de stabilité utilisent le débit de pointe entrant (sécurité).</p>');

    /* 5. Hydraulique */
    var h = '';
    [cN, cC].forEach(function (r) {
      h += '<h3>' + esc(r.libelle) + ' — Q = ' + f(r.Q, 3) + ' m³/s</h3>';
      h += eq('Hauteur normale (Manning-Strickler)', 'Q = K·A·R^(2/3)·√I', 'résolution numérique', f(r.hn, 3) + ' m') + eq('Vitesse dans le lit', 'v = Q / A', '', f(r.vCours, 2) + ' m/s');
      h += eq('Niveau amont', 'Σ Q(crête, échancrure, buse) = Q', 'résolution numérique', f(r.Hup, 3) + ' m au-dessus du fond (lame ' + f(r.hd * 100, 1) + ' cm)');
      if (r.hd > 0) h += eq('Contrôle (crête seule, dénoyée)', 'h = (Q/(Cd·L·√(2g)))^(2/3)', '(' + f(r.debits.crete, 3) + ' / (' + f(s.Cd) + ' × ' + f(s.L) + ' × 4,429))^(2/3)', f(Math.pow(r.debits.crete / (s.Cd * Math.max(1e-9, s.L - (s.echB > 0 && s.echP > 0 ? s.echB : 0)) * Math.sqrt(2 * 9.81)), 2 / 3), 3) + ' m');
      h += tab(['Passage', 'Débit'], [['Crête', f(r.debits.crete, 3) + ' m³/s'], ['Échancrure', f(r.debits.echancrure, 3) + ' m³/s'], ['Buse', f(r.debits.buse, 3) + ' m³/s']], [1]);
    });
    var l1 = R.lignes[1], pas = Math.max(1, Math.floor(l1.pts.length / 12));
    h += '<h3>Courbe de remous en crue</h3>' + tab(['Distance amont (m)', 'Hauteur d’eau (m)', 'Cote / fond au barrage (m)', 'Berges'], l1.pts.filter(function (p, i) { return i % pas === 0 || i === l1.pts.length - 1; }).map(function (p) { return [f(p.d, 1), f(p.h, 3), f(p.z, 3), p.h > s.hBerge ? '<span class="ko">débordement</span>' : 'ok']; }), [0, 1, 2]);
    h += '<p>Longueur d’influence : ' + f(l1.longueur, 0) + ' m (contrôle : surélévation / pente = ' + f(l1.estimationSimple, 0) + ' m).</p>';
    section('Hydraulique', h, true);

    /* 6. Actions */
    h = '';
    R.cas.forEach(function (r) {
      var Z = r.Hup, hw = Math.min(Z, s.H);
      h += '<h3>' + esc(r.libelle) + '</h3>';
      h += eq('Poussée amont', 'F = γw·L·(Z·hw − hw²/2)', '9,81 × ' + f(s.L) + ' × (' + f(Z, 3) + ' × ' + f(hw, 3) + ' − ' + f(hw, 3) + '²/2)', f(r.Feau, 2) + ' kN') + '<div class="eq">appliquée à z = ' + f(r.zEau, 3) + ' m du fond</div>';
      h += eq('Contre-poussée aval', 'F = γw·L·h²/2', '9,81 × ' + f(s.L) + ' × ' + f(Math.min(r.hav, s.H), 3) + '²/2', f(r.Faval, 2) + ' kN');
      if (r.Fsed > 0) h += eq('Poussée des sédiments', 'F = ½·Ka·γ′·hs²·L', '0,5 × ' + f(r.Ka, 3) + ' × ' + f(s.gammaSed, 1) + ' × ' + f(s.hs, 2) + '² × ' + f(s.L), f(r.Fsed, 2) + ' kN');
      if (P) {
        h += eq('Poids propre', 'W = γ·A·L', f(s.gamma, 1) + ' × ' + f(r.A, 3) + ' × ' + f(s.L), f(r.W, 2) + ' kN') + '<div class="eq">bras de levier / pied aval = ' + f(r.lW, 3) + ' m</div>';
        h += eq('Sous-pression', 'U = L·B·(p1 + p2)/2', f(s.L) + ' × ' + f(s.bb) + ' × (' + f(r.p1, 2) + ' + ' + f(r.p2, 2) + ')/2', f(r.U, 2) + ' kN') + '<div class="eq">bras de levier = ' + f(r.lU, 3) + ' m</div>';
        if (r.Wv + r.Wa > 0) h += eq('Eau sur les parements', 'Wv + Wa', f(r.Wv, 2) + ' + ' + f(r.Wa, 2), f(r.Wv + r.Wa, 2) + ' kN');
        if (r.Fp > 0) h += eq('Butée devant la bêche (50 %)', 'Fp = 0,5·Kp·γ′·D²/2·L', '0,5 × ' + f(1 / F.coefKa(s.phi), 3) + ' × 10 × ' + f(s.ancrage, 2) + '²/2 × ' + f(s.L), f(r.Fp, 2) + ' kN');
      }
    });
    section('Actions', h, true);

    /* 7. Stabilité externe */
    if (P) {
      h = '';
      R.cas.forEach(function (r, k) {
        var vis = k === 0 ? s.fsNormal : s.fsCrue;
        h += '<h3>' + esc(r.libelle) + ' (coefficient visé ' + f(vis, 1) + ')</h3>';
        h += eq('Charge verticale nette', 'N = W + Wv + Wa − U', f(r.W, 2) + ' + ' + f(r.Wv, 2) + ' + ' + f(r.Wa, 2) + ' − ' + f(r.U, 2), f(r.N, 2) + ' kN');
        h += eq('Effort horizontal', 'T = F + Fsed − Faval', f(r.Feau, 2) + ' + ' + f(r.Fsed, 2) + ' − ' + f(r.Faval, 2), f(r.T, 2) + ' kN');
        h += eq('Glissement', 'Fg = (μ·N + Fp) / T', '(' + f(s.mu) + ' × ' + f(r.N, 2) + ' + ' + f(r.Fp, 2) + ') / ' + f(r.T, 2), f(r.FSg, 3)) + '<div class="res">' + verdict(r.FSg >= vis, r.FSg >= 1) + '</div>';
        h += eq('Renversement', 'Fr = Ms / Mr', f(r.Ms, 2) + ' / ' + f(r.Mr, 2), f(r.FSr, 3)) + '<div class="res">' + verdict(r.FSr >= vis, r.FSr >= 1) + '</div>';
        h += eq('Excentricité', 'e = B/2 − (Ms − Mr)/N', f(s.bb / 2, 3) + ' − (' + f(r.Ms, 2) + ' − ' + f(r.Mr, 2) + ') / ' + f(r.N, 2), f(r.e, 3) + ' m') + '<div class="eq">B/6 = ' + f(s.bb / 6, 3) + ' m → ' + (r.tiers ? 'tiers central respecté' : 'hors du tiers central') + '</div>';
        h += eq('Contrainte maximale', r.tiers ? 'σ = N/(B·L)·(1 + 6e/B)' : 'σ = 2N/(3·L·(B/2 − e))', '', f(r.sMax, 1) + ' kPa');
        var pp = R.portance && R.portance[k];
        if (pp) {
          h += eq('Facteurs de portance (φ′ = ' + f(s.solPhi, 1) + '°)', 'Nq, Nc, Nγ', '', f(pp.Nq, 2) + ' ; ' + f(pp.Nc, 2) + ' ; ' + f(pp.Ng, 2));
          h += eq('Largeur effective', 'B′ = B − 2e', f(s.bb) + ' − 2 × ' + f(Math.abs(r.e), 3), f(pp.Bp, 3) + ' m');
          h += eq('Inclinaison', 'iq ; iγ ; ic', '', f(pp.iq, 3) + ' ; ' + f(pp.ig, 3) + ' ; ' + f(pp.ic, 3));
          h += eq('Portance ultime', 'q_ult = c′·Nc·ic + q′·Nq·iq + ½·γ′·B′·Nγ·iγ', f(s.solC, 1) + '×' + f(pp.Nc, 2) + '×' + f(pp.ic, 3) + ' + ' + f(pp.q, 2) + '×' + f(pp.Nq, 2) + '×' + f(pp.iq, 3) + ' + 0,5×' + f(s.solGamma - 9.81, 2) + '×' + f(pp.Bp, 3) + '×' + f(pp.Ng, 2) + '×' + f(pp.ig, 3), f(pp.qult, 1) + ' kPa');
          h += eq('Sécurité portance', 'q_ult / (V/B′)', f(pp.qult, 1) + ' / ' + f(pp.qd, 2), f(pp.fs, 2)) + '<div class="res">' + verdict(pp.fs >= 3, pp.fs >= 2) + '</div>';
        }
      });
      section('Stabilité externe', h, true);

      /* 8. Eurocode 7 */
      h = '';
      R.ec7.forEach(function (lst, k) {
        h += '<h3>' + esc(R.cas[k].libelle) + '</h3>' + tab(['Approche', 'Ed (kN)', 'Rd,h (kN)', 'Glissement', 'Vd (kN/m)', 'Rd,v (kN/m)', 'Portance', 'Renversement EQU'],
          lst.map(function (a) { return [esc(a.nom), f(a.Ed, 1), f(a.Rh, 1), f(a.tauxG * 100, 0) + ' %', f(a.Vd, 1), f(a.Rv, 1), f(a.tauxV * 100, 0) + ' %', f(a.tauxR * 100, 0) + ' %']; }), [1, 2, 3, 4, 5, 6, 7]);
      });
      section('Vérifications à l’Eurocode 7', '<p>Taux de travail = effet des actions / résistance de calcul (≤ 100 % : vérifié). Facteurs : A1 = 1,35 sur les actions défavorables, M2 = 1,25 sur tan φ, R2 = 1,1 (glissement) et 1,4 (portance).</p>' + h);

      /* 9. Stabilité interne */
      if (T.rangs) {
        h = '';
        R.cas.forEach(function (r, k) {
          var vis = k === 0 ? s.fsNormal : s.fsCrue;
          h += '<h3>' + esc(r.libelle) + '</h3>' + tab(['Coupe (m)', 'Largeur (m)', 'Poids (kN)', 'Poussée (kN)', 'Sous-pression (kN)', 'Glissement', 'Renversement', 'Verdict'],
            r.rangs.map(function (x) { return [f(x.y0), f(x.largeur), f(x.W, 1), f(x.T, 1), f(x.U, 1), f(x.FSg, 2), f(x.FSr, 2), verdict(x.FSg >= vis && x.FSr >= vis && x.N > 0, x.FSg >= 1 && x.FSr >= 1)]; }), [0, 1, 2, 3, 4, 5, 6]);
        });
        section('Stabilité interne (rangée par rangée)', '<p>Frottement entre rangées μ = ' + f(s.muInt) + ', hauteur de rangée ' + f(s.hRang) + ' m.</p>' + h);
      }
    } else {
      var b = R.blum;
      h = '<h3>Madriers</h3>';
      R.cas.forEach(function (r) {
        h += eq(esc(r.libelle) + ' — charge sur le madrier du bas', 'q = 1,35·γw·Z·h', '1,35 × 9,81 × ' + f(r.Hup, 3) + ' × ' + f(s.hMadrier, 2), f(r.qMadrier, 2) + ' kN/m') +
          eq('Moment', 'M = q·e²/8', f(r.qMadrier, 2) + ' × ' + f(s.entraxe, 2) + '² / 8', f(r.Mmadrier, 3) + ' kN·m') +
          eq('Contrainte', 'σ = M / (h·t²/6)', '', f(r.sigma, 2) + ' MPa') + eq('Résistance', 'fm,d = fm,k·kmod/γM', f(s.fmk, 0) + ' × ' + f(r.kmod, 2) + ' / 1,3', f(r.fmd, 2) + ' MPa') +
          '<div class="res">' + verdict(r.tauxMadrier <= 1, r.tauxMadrier <= 1.1) + ' (taux ' + f(r.tauxMadrier * 100, 0) + ' %)</div>';
      });
      h += '<h3>Fiche (méthode de Blum, crue)</h3>' + eq('Coefficients de Rankine', 'Ka ; Kp', '', f(b.Ka, 3) + ' ; ' + f(b.Kp, 3)) +
        eq('Fiche d’équilibre', 'ΣM(pied) = 0', 'résolution numérique (butée ÷ 1,5)', f(b.D0, 2) + ' m') + eq('Fiche à prévoir', 'D = 1,2·D0', '1,2 × ' + f(b.D0, 2), f(b.Dreq, 2) + ' m') +
        '<div class="res">' + verdict(b.ok) + ' (fiche actuelle ' + f(s.fiche, 2) + ' m)</div>' + eq('Moment maximal', 'M max', 'à ' + f(b.zMmax, 2) + ' m sous le fond', f(b.Mmax, 2) + ' kN·m/m') +
        (s.type === 'palplanches' ? eq('Module de flexion', 'W = 1,35·M / fy', '1,35 × ' + f(b.Mmax, 2) + ' / 235', f(b.Wacier, 0) + ' cm³/m') :
          eq('Pieu (par entraxe)', 'd = (32·M / (π·fm,d))^(1/3)', 'M = ' + f(b.Mpieu, 2) + ' kN·m', f(b.dPieuReq * 100, 1) + ' cm') + '<div class="res">' + verdict(b.pieuOk) + ' (Ø prévu ' + f(s.pieuD * 100, 0) + ' cm)</div>');
      section('Vérification de l’écran', h, true);
    }

    /* 10. Stabilité générale */
    h = tab(['Situation', 'Coefficient', 'Cercle critique (centre, rayon)', 'Visé', 'Verdict'], R.bishop.map(function (b, k) {
      var vis = k === 1 ? 1.2 : k === 2 ? 1.3 : 1.5;
      return [esc(b.libelle), f(b.F, 3), b.R ? '(' + f(b.xc, 2) + ' ; ' + f(b.yc, 2) + ') R = ' + f(b.R, 2) + ' m' : '—', f(vis, 1), verdict(b.F >= vis, b.F >= vis - 0.2)];
    }), [1, 3]);
    section('Stabilité générale des berges (Bishop simplifié)', '<p>Berge de hauteur ' + f(s.hBerge) + ' m, talus ' + f(s.bergePente, 2) + ' H / 1 V ; sol c′ = ' + f(s.solC, 1) + ' kPa, φ′ = ' + f(s.solPhi, 1) + '°. Recherche du cercle critique sur une grille de centres et de rayons (30 tranches).</p>' +
      '<div class="eq">F = Σ[(c′·b + (W − u·b)·tan φ′) / mα] / Σ W·sin α, avec mα = cos α + sin α·tan φ′ / F</div>' + h);

    /* 11. Écoulements souterrains */
    var e = R.erosion, inf = R.infiltration;
    section('Écoulements sous l’ouvrage',
      eq('Lane — cheminement pondéré', 'Lw = ΣLv + ΣLh/3', f(e.Lv, 2) + ' + ' + f(e.Lh, 2) + '/3', f(e.Lw, 2) + ' m') + eq('Lane — nécessaire', 'C·ΔH', f(e.C, 1) + ' × ' + f(e.chute, 3), f(e.besoin, 2) + ' m') + '<div class="res">' + verdict(e.ok, e.taux >= 0.9) + '</div>' +
      eq('Khosla — paramètres', 'α = b/d ; λ = (1 + √(1 + α²))/2', f(inf.b, 2) + ' / ' + f(inf.d, 2), 'α = ' + f(inf.alpha, 2) + ' ; λ = ' + f(inf.lambda, 3)) +
      eq('Gradient de sortie', 'GE = (H/d)·1/(π·√λ)', '(' + f(e.chute, 3) + ' / ' + f(inf.d, 2) + ') / (π × √' + f(inf.lambda, 3) + ')', f(inf.GE, 4)) +
      '<div class="eq">admissible pour ce sol : ' + f(inf.adm, 3) + ' ; gradient critique i_c = γ′/γw = ' + f(inf.ic, 3) + '</div><div class="res">' + verdict(inf.ok, inf.GE <= inf.adm * 1.25) + '</div>' +
      eq('Débit de fuite (Darcy)', 'Q = k·T·ΔH/Lw·L', inf.k.toExponential(1) + ' × ' + f(s.epPermeable, 1) + ' × ' + f(e.chute, 3) + ' / ' + f(e.Lw, 2) + ' × ' + f(s.L), (inf.qFuite * 1000).toFixed(3).replace('.', ',') + ' L/s') +
      (inf.traverse ? '<p class="ref">L’ouvrage est perméable dans sa masse : une partie du débit le traverse, ce qui est normal et sans danger si le géotextile retient les fines.</p>' : ''));

    /* 12. Protection aval */
    h = '';
    R.cas.forEach(function (r, k) {
      var a = R.aval[k], af = R.affouillement[k];
      if (!a.utile) return;
      h += '<h3>' + esc(r.libelle) + '</h3>' + eq('Lame à l’impact', 'y1 = q / v1', f(a.q, 3) + ' / ' + f(a.v1, 2), f(a.y1, 3) + ' m') + eq('Froude', 'Fr1 = v1/√(g·y1)', '', f(a.Fr1, 2)) +
        eq('Hauteur conjuguée', 'y2 = y1/2·(√(1 + 8·Fr1²) − 1)', '', f(a.y2, 3) + ' m') + eq('Radier', 'Lr ≈ 6·y2', '', f(a.Lradier, 2) + ' m') + eq('Fosse', 'p = 1,1·y2 − h_aval', '1,1 × ' + f(a.y2, 3) + ' − ' + f(r.hav, 3), f(a.fosse, 3) + ' m') +
        eq('Blocs (Isbash)', 'D = v²/(2g·Δ·C²)', f(a.v1, 2) + '² / (2 × 9,81 × 1,65 × 0,86²)', f(a.Dimpact, 3) + ' m ≈ ' + f(a.Mimpact, 0) + ' kg');
      if (af.utile) h += eq('Affouillement (Veronese)', 'Ys = 1,90·H^0,225·q^0,54', '1,90 × ' + f(af.H, 3) + '^0,225 × ' + f(af.q, 3) + '^0,54', f(af.Yveronese, 3) + ' m → ' + f(af.dVeronese, 3) + ' m sous le lit') +
        eq('Affouillement (Schoklitsch)', 'Ys = 4,75·H^0,2·q^0,57 / d90^0,32', '', f(af.Yschoklitsch, 3) + ' m → ' + f(af.dSchoklitsch, 3) + ' m sous le lit');
    });
    section('Protection aval et affouillement', h || '<p>Pas de chute significative.</p>');

    /* 13. Accidentel */
    var se = R.seisme, em = R.embacle;
    h = eq('Séisme — accélération', 'kh = ag·S/g', f(se.ag, 2) + ' × ' + f(s.solS, 2) + ' / 9,81', f(se.kh, 4)) + eq('Surpression de Westergaard', 'Pe = 7/12·kh·γw·Hw²·L', '', f(se.Pe, 2) + ' kN à ' + f(se.zPe, 2) + ' m');
    if (se.FSg != null) h += eq('Glissement sous séisme', '', '', f(se.FSg, 3)) + eq('Renversement sous séisme', '', '', f(se.FSr, 3)) + '<div class="res">' + verdict(se.ok) + ' (visé ≥ 1,1)</div>';
    if (em) {
      h += eq('Embâcle — choc d’un tronc', 'F = m·v/Δt', f(em.masse, 0) + ' kg × ' + f(em.v, 2) + ' / 0,1 s', f(em.Fchoc, 2) + ' kN') + eq('Embâcle — radeau de débris', 'F = ½·ρ·Cd·v²·A', '', f(em.Fdeb, 2) + ' kN');
      if (em.FSg != null) h += eq('Glissement avec embâcle', '', '', f(em.FSg, 3)) + eq('Renversement avec embâcle', '', '', f(em.FSr, 3)) + '<div class="res">' + verdict(em.ok) + '</div>';
    } else h += '<p>Embâcle non retenu dans cette étude.</p>';
    section('Situations accidentelles', h);

    /* 14. Fiabilité */
    h = '';
    if (extras.sens) h += '<h3>Sensibilité (±20 %)</h3>' + tab(['Paramètre', '−20 %', 'Référence', '+20 %'], extras.sens.map(function (x) { return [esc(x.nom), f(x.moins20, 2), f(x.base, 2), f(x.plus20, 2)]; }), [1, 2, 3]);
    if (extras.mc) h += '<h3>Monte-Carlo (' + extras.mc.n + ' tirages)</h3>' + tab(['Indicateur', 'Valeur'], [['Coefficient moyen', f(extras.mc.moyenne, 3)], ['Écart-type', f(extras.mc.ecartType, 3)], ['Fractile 5 %', f(extras.mc.p5, 3)], ['Probabilité de rupture', (extras.mc.pf * 100).toFixed(2).replace('.', ',') + ' %'], ['Indice de fiabilité β', f(extras.mc.beta, 2)]], [1]);
    if (h) section('Fiabilité', h);

    /* 15. Continuité, réglementation */
    var po = R.poissons, rg = R.reglementation;
    section('Continuité écologique et réglementation',
      '<p>Chute au débit courant : ' + f(po.chute, 2) + ' m pour ' + esc(po.espece.nom) + ' (chute entre bassins ' + f(po.espece.dh, 2) + ' m, ' + po.espece.pv + ' W/m³). ' +
      (po.franchissable ? 'Chute faible.' : 'Passe à ' + po.nbBassins + ' bassin(s) de ' + f(po.lgBassin, 2) + ' m (volume ≥ ' + f(po.Vmin, 2) + ' m³) ou rampe de ' + f(po.rampeLongueur, 1) + ' m.') + '</p>' +
      tab(['Point', 'Résultat'], [['Différence de niveau au module', f(rg.deltaNiveau * 100, 0) + ' cm → rubrique 3.1.1.0 : ' + (rg.rubrique3110 === 'A' ? 'autorisation' : rg.rubrique3110 === 'D' ? 'déclaration' : 'sous le seuil')],
        ['Classe de barrage', rg.classe], ['Débit réservé minimal', f(rg.reserveMin * 1000, 0) + ' L/s']]));

    /* 16. Conclusion */
    var lst = [];
    R.verdicts.forEach(function (v, k) { v.points.forEach(function (p) { lst.push([esc(R.cas[k].libelle), esc(p.nom), p.etat === 'ok' ? '<span class="ok">ok</span>' : p.etat === 'limite' ? '<span class="lim">à surveiller</span>' : '<span class="ko">non vérifié</span>', esc(p.txt)]); }); });
    R.complements.forEach(function (p) { lst.push(['Complément', esc(p.nom), p.etat === 'ok' ? '<span class="ok">ok</span>' : p.etat === 'limite' ? '<span class="lim">à surveiller</span>' : '<span class="ko">non vérifié</span>', esc(p.txt)]); });
    section('Synthèse et conclusion', tab(['Situation', 'Vérification', 'État', 'Détail'], lst) +
      '<p><b>Conclusion : ' + (R.etat === 'ok' ? 'ouvrage vérifié en pré-dimensionnement.' : R.etat === 'limite' ? 'ouvrage stable, points à surveiller listés ci-dessus.' : 'ouvrage NON vérifié : modifier la conception avant exécution.') + '</b></p>' +
      (R.avertissements.length ? '<p>Réserves : ' + R.avertissements.map(esc).join(' ') + '</p>' : ''), true);

    if (extras.photos && extras.photos.length) section('Reportage photographique', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + extras.photos.map(function (p, i) { return '<figure style="margin:0;page-break-inside:avoid"><img src="' + esc(p.url) + '" style="width:100%;border:1px solid #bbb"><figcaption style="font-size:8.5pt;color:#333">Photo ' + (i + 1) + ' — ' + esc(p.etape) + ' — ' + esc(String(p.date || '').split('-').reverse().join('/')) + '<br>' + esc(p.legende) + '</figcaption></figure>'; }).join('') + '</div>', true);
    if (extras.biblio && extras.biblio.length) section('Références bibliographiques', '<ol>' + extras.biblio.map(function (b) { return '<li>' + esc(b.auteurs) + '. <i>' + esc(b.titre) + '</i>. ' + esc(b.editeur) + (b.annee ? ', ' + esc(String(b.annee)) : '') + (b.isbn ? ', ISBN ' + esc(b.isbn) : '') + '.</li>'; }).join('') + '</ol>');

    var garde = '<div class="garde"><div style="display:flex;justify-content:space-between"><b style="color:#1F7A52;font-size:13pt">' + esc((reglages && reglages.entreprise) || '') + '</b><span>' + new Date().toLocaleDateString('fr-FR') + '</span></div>' +
      '<h1>Note de calcul</h1><div style="font-size:13pt">' + esc(etude.nom) + ' — ' + esc(s.nom) + '</div><div>' + esc(T.nom) + ' · H = ' + f(s.H) + ' m · L = ' + f(s.L) + ' m</div>' +
      '<p>Établie par : ' + esc((reglages && reglages.nom) || '') + ' — logiciel La Force du Ruisseau ' + esc(extras.version || '') + '</p><p>Verdict global : ' + (R.etat === 'ok' ? '<span class="ok">VÉRIFIÉ</span>' : R.etat === 'limite' ? '<span class="lim">À SURVEILLER</span>' : '<span class="ko">NON VÉRIFIÉ</span>') + '</p></div>' +
      '<h2>Sommaire</h2><ol class="sommaire">' + sec.map(function (x) { return '<li>' + esc(x.titre) + '</li>'; }).join('') + '</ol>';
    return '<style>' + CSS + '</style><div class="note">' + garde + sec.map(function (x) { return x.html; }).join('') + '</div>';
  }

  var API = {note: note};
  racine.FDR_NOTE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
