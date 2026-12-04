/*
 * La Force du Ruisseau 2.0 — plans 2D (coupes, plan, élévation), cotation, cartouche, export DXF
 * Les vues sont décrites une seule fois en primitives (mètres) puis rendues en SVG ou en DXF.
 */
(function (racine) {
  'use strict';
  var F = racine.FDR || (typeof require !== 'undefined' ? require('./calculs.js') : null);
  var f = function (v, d) { return F.fmt(v, d == null ? 2 : d); };
  var ECHELLES = [5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000];
  var STYLES = {
    trait: {stroke: '#222', w: 1.4}, fin: {stroke: '#444', w: 0.7}, sol: {stroke: '#8A6A44', w: 1.2}, eau: {stroke: '#2F75B5', w: 1.1}, crue: {stroke: '#2F75B5', w: 1.1, dash: '6 4'},
    cote: {stroke: '#B83A2E', w: 0.6}, axe: {stroke: '#777', w: 0.5, dash: '10 3 2 3'}, cache: {stroke: '#666', w: 0.6, dash: '4 3'}
  };
  var REMPL = {ouvrage: '#C9CCC4', gabion: '#BDB6A6', beton: '#C9CCC4', bois: '#C8A27A', sol: '#E8DCC6', eau: 'rgba(47,117,181,.18)', enroch: '#A7A39A', geo: '#7A9F7A'};
  var CALQUES = {trait: 'OUVRAGE', fin: 'DETAILS', sol: 'TERRAIN', eau: 'EAU', crue: 'EAU_CRUE', cote: 'COTATION', axe: 'AXES', cache: 'CACHE', texte: 'TEXTES'};
  var COUL_DXF = {OUVRAGE: 7, DETAILS: 8, TERRAIN: 32, EAU: 5, EAU_CRUE: 4, COTATION: 1, AXES: 9, CACHE: 8, TEXTES: 7};

  function Vue(titre) { this.titre = titre; this.el = []; }
  Vue.prototype.l = function (x1, y1, x2, y2, c) { this.el.push({t: 'l', x1: x1, y1: y1, x2: x2, y2: y2, c: c || 'trait'}); return this; };
  Vue.prototype.p = function (pts, c, fill) { this.el.push({t: 'p', pts: pts, c: c || 'trait', fill: fill || null}); return this; };
  Vue.prototype.x = function (x, y, txt, h, a, c) { this.el.push({t: 'x', x: x, y: y, txt: txt, h: h || 0.08, a: a || 'start', c: c || 'texte'}); return this; };
  Vue.prototype.c = function (x, y, r, c, fill) { this.el.push({t: 'c', x: x, y: y, r: r, c: c || 'trait', fill: fill || null}); return this; };
  /* Cote : de (x1,y1) à (x2,y2), décalée de d perpendiculairement, avec texte */
  Vue.prototype.cote = function (x1, y1, x2, y2, d, txt, h) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    var a1 = [x1 + nx * d, y1 + ny * d], a2 = [x2 + nx * d, y2 + ny * d], t = 0.06 * Math.max(0.5, Math.abs(d) * 4);
    this.l(x1, y1, a1[0] + nx * 0.05 * Math.sign(d), a1[1] + ny * 0.05 * Math.sign(d), 'cote').l(x2, y2, a2[0] + nx * 0.05 * Math.sign(d), a2[1] + ny * 0.05 * Math.sign(d), 'cote');
    this.l(a1[0], a1[1], a2[0], a2[1], 'cote');
    var ux = dx / L, uy = dy / L, k = Math.min(0.08, L / 6);
    this.l(a1[0], a1[1], a1[0] + (ux + nx * 0.4) * k, a1[1] + (uy + ny * 0.4) * k, 'cote').l(a1[0], a1[1], a1[0] + (ux - nx * 0.4) * k, a1[1] + (uy - ny * 0.4) * k, 'cote');
    this.l(a2[0], a2[1], a2[0] - (ux - nx * 0.4) * k, a2[1] - (uy - ny * 0.4) * k, 'cote').l(a2[0], a2[1], a2[0] - (ux + nx * 0.4) * k, a2[1] - (uy + ny * 0.4) * k, 'cote');
    var ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180;
    this.el.push({t: 'x', x: (a1[0] + a2[0]) / 2 + nx * t * 0.6, y: (a1[1] + a2[1]) / 2 + ny * t * 0.6, txt: txt, h: h || 0.08, a: 'middle', c: 'cote', rot: ang});
    return this;
  };
  Vue.prototype.etendue = function () {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    function e(x, y) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    this.el.forEach(function (o) { if (o.t === 'l') { e(o.x1, o.y1); e(o.x2, o.y2); } else if (o.t === 'p') o.pts.forEach(function (p) { e(p[0], p[1]); }); else if (o.t === 'c') { e(o.x - o.r, o.y - o.r); e(o.x + o.r, o.y + o.r); } else e(o.x, o.y); });
    return {x0: x0, y0: y0, x1: x1, y1: y1};
  };

  function sectionPoly(s, dx) { dx = dx || 0; var a = s.aUp, bc = s.bc; return [[dx, 0], [dx + s.bb, 0], [dx + Math.min(a + bc, s.bb), s.H], [dx + a, s.H]]; }

  /* ---------- 1. Coupe longitudinale ---------- */
  function coupeLongitudinale(R) {
    var s = R.s, P = R.type.famille === 'poids', v = new Vue('Coupe longitudinale (axe du lit)');
    var lA = Math.min(Math.max(6, s.H * 6), Math.max(8, R.lignes[1].longueur * 0.25)), aval = R.aval[1], Lr = aval && aval.utile ? aval.Lradier : 2;
    var xFin = (P ? s.bb : 0.3) + Lr + 3, I = s.pente;
    // terrain
    v.p([[-lA, lA * I], [0, 0], [xFin, -I * xFin], [xFin, -I * xFin - 0.8], [-lA, lA * I - 0.8]], 'sol', REMPL.sol);
    // eau courant + crue (remous)
    var lc = R.lignes[0].pts.filter(function (p) { return p.d <= lA; }), lcr = R.lignes[1].pts.filter(function (p) { return p.d <= lA; });
    if (lc.length > 1) v.p(lc.map(function (p) { return [-p.d, p.z]; }).concat([[-lc[lc.length - 1].d, lc[lc.length - 1].d * I], [0, 0]]), 'eau', REMPL.eau);
    for (var i = 1; i < lcr.length; i++) v.l(-lcr[i - 1].d, lcr[i - 1].z, -lcr[i].d, lcr[i].z, 'crue');
    var xd = P ? s.bb : 0.15;
    var hav = R.cas[0].hav, havC = R.cas[1].hav;
    if (hav > 0.005) v.p([[xd, hav], [xFin, hav - I * xFin], [xFin, -I * xFin], [xd, -I * xd]], 'eau', REMPL.eau);
    if (havC > 0.005) v.l(xd, havC, xFin, havC - I * xFin, 'crue');
    // ouvrage
    if (P) {
      v.p(sectionPoly(s), 'trait', R.s.type === 'gabion' ? REMPL.gabion : REMPL.ouvrage);
      if (s.type === 'gabion') { for (var y = s.hRang; y < s.H - 1e-6; y += s.hRang) { var w3 = s.bb - s.aUp - s.bc; v.l(s.aUp * y / s.H, y, s.bb - w3 * y / s.H, y, 'fin'); } }
      if (s.ancrage > 0) v.p([[0, 0], [0.4, 0], [0.4, -s.ancrage], [0, -s.ancrage]], 'trait', REMPL.ouvrage);
      if (s.becheAval > 0) v.p([[s.bb - 0.4, 0], [s.bb, 0], [s.bb, -s.becheAval], [s.bb - 0.4, -s.becheAval]], 'trait', REMPL.ouvrage);
      v.cote(0, 0, s.bb, 0, -Math.max(0.35, s.ancrage + 0.25), 'B = ' + f(s.bb) + ' m');
      v.cote(s.aUp, s.H, Math.min(s.aUp + s.bc, s.bb), s.H, 0.3, 'b = ' + f(s.bc) + ' m');
      if (s.ancrage > 0) v.cote(0, 0, 0, -s.ancrage, 0.25, f(s.ancrage) + ' m');
    } else {
      v.p([[0, -s.fiche], [0.12, -s.fiche], [0.12, s.H], [0, s.H]], 'trait', REMPL.bois);
      v.l(0.06, -s.fiche, 0.06, s.H + 0.15, 'axe');
      v.cote(0.12, 0, 0.12, -s.fiche, -0.3, 'fiche ' + f(s.fiche) + ' m');
    }
    v.cote(P ? 0 : 0, 0, P ? 0 : 0, s.H, P ? 0.6 + (s.aUp > 0 ? 0 : 0) : 0.5, 'H = ' + f(s.H) + ' m');
    // tapis amont
    if (s.tapisAmont > 0) v.l(-s.tapisAmont, s.tapisAmont * I, 0, 0, 'cache').x(-s.tapisAmont / 2, s.tapisAmont * I / 2 - 0.12, 'tapis étanche ' + f(s.tapisAmont, 1) + ' m', 0.07, 'middle');
    // radier
    if (aval && aval.utile && s.protectionAval) {
      var x0 = xd, ep = Math.max(0.3, Math.min(1.2, aval.Dimpact));
      v.p([[x0, -I * x0], [x0 + Lr, -I * (x0 + Lr)], [x0 + Lr, -I * (x0 + Lr) - ep], [x0, -I * x0 - ep - aval.fosse]], 'trait', REMPL.enroch);
      v.cote(x0, -I * x0 - ep - aval.fosse, x0 + Lr, -I * (x0 + Lr) - ep, -0.3, 'radier ' + f(Lr, 1) + ' m');
    }
    v.x(-lA + 0.2, R.cas[0].Hup + 0.15, 'Amont — courant ' + f(R.cas[0].Hup) + ' m / crue ' + f(R.cas[1].Hup) + ' m', 0.09);
    v.x(xFin - 0.2, havC + 0.15, 'Aval →', 0.09, 'end');
    return v;
  }

  /* ---------- 2. Coupe transversale (vue de l'amont) ---------- */
  function vueFace(R, depuisAval) {
    var s = R.s, v = new Vue(depuisAval ? 'Élévation aval' : 'Coupe transversale (vue de l’amont)');
    var B = s.B, m = s.fruitBerge || 0, hb = s.hBerge, Ltot = Math.max(s.L, B + 2 * m * Math.min(hb, s.H));
    var xg = -B / 2 - m * hb, xd = B / 2 + m * hb, ext = 1.5;
    var PR = Array.isArray(s.profilReel) && s.profilReel.length >= 3 ? s.profilReel.slice().sort(function (p, q) { return p[0] - q[0]; }) : null;
    if (PR) { // lit réel relevé sur photo ou modèle 3D (2.2)
      xg = PR[0][0]; xd = PR[PR.length - 1][0];
      v.p([[xg - ext, PR[0][1]]].concat(PR.map(function (p) { return [p[0], p[1]]; }), [[xd + ext, PR[PR.length - 1][1]], [xd + ext, -0.8], [xg - ext, -0.8]]), 'sol', REMPL.sol);
      v.x(xg - ext, -0.72, 'lit réel relevé sur photo', 0.07);
    } else v.p([[xg - ext, hb], [xg, hb], [-B / 2, 0], [B / 2, 0], [xd, hb], [xd + ext, hb], [xd + ext, -0.8], [xg - ext, -0.8]], 'sol', REMPL.sol);
    var Zv = depuisAval ? R.cas[0].hav : R.cas[0].Hup, Zc = depuisAval ? R.cas[1].hav : R.cas[1].Hup;
    function largeurA(z) { if (PR) { var g = eauReel(PR, z); return g ? Math.max(Math.abs(g.a), Math.abs(g.b)) : B / 2; } return B / 2 + m * z; }
    if (Zv > 0.005) { if (PR) { var pe = polyEau(PR, Zv); if (pe) v.p(pe, 'eau', REMPL.eau); } else v.p([[-largeurA(Zv), Zv], [largeurA(Zv), Zv], [B / 2, 0], [-B / 2, 0]], 'eau', REMPL.eau); }
    if (Zc > 0.005) v.l(-largeurA(Zc) - 0.2, Zc, largeurA(Zc) + 0.2, Zc, 'crue').x(largeurA(Zc) + 0.25, Zc, 'crue ' + f(Zc), 0.08);
    var L = s.L, eB = s.echB > 0 && s.echP > 0 ? Math.min(s.echB, L) : 0;
    var pts = [[-L / 2, -0.2], [L / 2, -0.2], [L / 2, s.H]];
    if (eB > 0) pts.push([eB / 2, s.H], [eB / 2, s.H - s.echP], [-eB / 2, s.H - s.echP], [-eB / 2, s.H]);
    pts.push([-L / 2, s.H]);
    v.p(pts, 'trait', R.type.famille === 'poids' ? (s.type === 'gabion' ? REMPL.gabion : REMPL.ouvrage) : REMPL.bois);
    if (s.type === 'gabion') { for (var x = -L / 2 + 2; x < L / 2 - 0.01; x += 2) v.l(x, -0.2, x, s.H, 'fin'); for (var y = s.hRang; y < s.H; y += s.hRang) v.l(-L / 2, y, L / 2, y, 'fin'); }
    if (s.type === 'bois') { for (var y2 = s.hMadrier; y2 < s.H; y2 += s.hMadrier) v.l(-L / 2, y2, L / 2, y2, 'fin'); var n = R.cas[0].nPieux || 2; for (var k = 0; k < n; k++) { var xp = -L / 2 + L * k / (n - 1); v.c(xp, s.H + 0.02, s.pieuD / 2, 'trait', REMPL.bois); } }
    if (s.buseD > 0) v.c(0, s.buseZ + s.buseD / 2, s.buseD / 2, 'trait', '#fff');
    v.cote(-L / 2, s.H, L / 2, s.H, 0.35, 'L = ' + f(L) + ' m');
    v.cote(L / 2, 0, L / 2, s.H, -0.35, 'H = ' + f(s.H) + ' m');
    v.cote(xd, 0, xd, hb, -0.35 - Math.max(0, L / 2 - xd), 'berge ' + f(hb) + ' m');
    if (eB > 0) v.cote(-eB / 2, s.H - s.echP, eB / 2, s.H - s.echP, -0.25, 'échancrure ' + f(eB) + ' × ' + f(s.echP) + ' m');
    if (s.buseD > 0) v.x(s.buseD / 2 + 0.1, s.buseZ + s.buseD / 2, 'buse Ø ' + f(s.buseD * 1000, 0), 0.07);
    v.cote(-B / 2, 0, B / 2, 0, -0.5, 'lit ' + f(B) + ' m');
    if (L > Ltot + 0.01) v.x(0, -0.65, 'crête encastrée dans les berges', 0.07, 'middle');
    return v;
  }

  /* polygone d'eau sous le niveau Z dans un profil réel [[z, y]] trié */
  function polyEau(P, Z) {
    var o = [];
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      if (i > 0) { var q = P[i - 1]; if ((q[1] - Z) * (p[1] - Z) < 0) { var t = (Z - q[1]) / (p[1] - q[1]); o.push([q[0] + t * (p[0] - q[0]), Z]); } }
      if (p[1] <= Z) o.push([p[0], p[1]]);
    }
    return o.length >= 3 ? o : null;
  }
  function eauReel(P, Z) { var pe = polyEau(P, Z); if (!pe) return null; var xs = pe.map(function (p) { return p[0]; }); return {a: Math.min.apply(null, xs), b: Math.max.apply(null, xs)}; }

  /* ---------- 3. Vue en plan ---------- */
  function vuePlan(R) {
    var s = R.s, v = new Vue('Vue en plan'), P = R.type.famille === 'poids', bb = P ? s.bb : 0.15;
    var aval = R.aval[1], Lr = aval && aval.utile && s.protectionAval ? aval.Lradier : 0, lA = Math.max(4, s.tapisAmont + 2), lV = Math.max(4, Lr + 2);
    var B = s.B, m = s.fruitBerge || 0, hb = s.hBerge, haut = B / 2 + m * hb;
    [-1, 1].forEach(function (sg) { v.l(-lA, sg * B / 2, bb + lV, sg * B / 2, 'sol'); v.l(-lA, sg * haut, bb + lV, sg * haut, 'cache'); });
    v.p([[-lA, -B / 2], [bb + lV, -B / 2], [bb + lV, B / 2], [-lA, B / 2]], 'eau', REMPL.eau);
    v.p([[0, -s.L / 2], [bb, -s.L / 2], [bb, s.L / 2], [0, s.L / 2]], 'trait', P ? (s.type === 'gabion' ? REMPL.gabion : REMPL.ouvrage) : REMPL.bois);
    if (P) { v.l(s.aUp, -s.L / 2, s.aUp, s.L / 2, 'fin'); v.l(Math.min(s.aUp + s.bc, bb), -s.L / 2, Math.min(s.aUp + s.bc, bb), s.L / 2, 'fin'); }
    if (s.echB > 0 && s.echP > 0) v.p([[s.aUp, -s.echB / 2], [Math.min(s.aUp + s.bc, bb), -s.echB / 2], [Math.min(s.aUp + s.bc, bb), s.echB / 2], [s.aUp, s.echB / 2]], 'fin', '#9FC4E6');
    if (s.buseD > 0) v.l(-0.3, 0, bb + 0.3, 0, 'cache').x(bb + 0.35, 0.05, 'buse', 0.07);
    if (Lr > 0) v.p([[bb, -B / 2], [bb + Lr, -B / 2], [bb + Lr, B / 2], [bb, B / 2]], 'trait', REMPL.enroch);
    if (s.tapisAmont > 0) v.p([[-s.tapisAmont, -B / 2], [0, -B / 2], [0, B / 2], [-s.tapisAmont, B / 2]], 'cache', 'rgba(122,159,122,.35)');
    var po = R.poissons;
    if (s.passePrevue && !po.franchissable && po.nbBassins > 0) {
      var y0 = s.L / 2 + 0.2, w = s.largeurBassin, x = bb + 0.2;
      for (var k = 0; k < po.nbBassins; k++) { v.p([[x - (k + 1) * (po.lgBassin + 0.15), y0], [x - k * (po.lgBassin + 0.15) - 0.15, y0], [x - k * (po.lgBassin + 0.15) - 0.15, y0 + w], [x - (k + 1) * (po.lgBassin + 0.15), y0 + w]], 'trait', '#D8E8F6'); }
      v.x(x - po.nbBassins * (po.lgBassin + 0.15) / 2, y0 + w + 0.2, 'passe à poissons (' + po.nbBassins + ' bassins)', 0.08, 'middle');
    }
    v.l(-lA + 0.3, 0, -lA + 1.6, 0, 'eau').l(-lA + 1.6, 0, -lA + 1.35, 0.15, 'eau').l(-lA + 1.6, 0, -lA + 1.35, -0.15, 'eau').x(-lA + 0.3, 0.12, 'écoulement', 0.08);
    v.cote(0, -s.L / 2, bb, -s.L / 2, -0.35, f(bb) + ' m');
    v.cote(bb, -s.L / 2, bb, s.L / 2, -0.45 - Lr, 'L = ' + f(s.L) + ' m');
    if (Lr > 0) v.cote(bb, B / 2, bb + Lr, B / 2, 0.3, 'radier ' + f(Lr, 1) + ' m');
    if (s.tapisAmont > 0) v.cote(-s.tapisAmont, B / 2, 0, B / 2, 0.3, 'tapis ' + f(s.tapisAmont, 1) + ' m');
    return v;
  }

  function vues(R) { return [coupeLongitudinale(R), vueFace(R, false), vuePlan(R), vueFace(R, true)]; }

  /* ---------- Rendu SVG d'une vue (avec échelle normalisée) ---------- */
  function echelleNormalisee(etendue, largeurMm, hauteurMm) {
    var ex = Math.max(etendue.x1 - etendue.x0, 0.5), ey = Math.max(etendue.y1 - etendue.y0, 0.5);
    var e = Math.max(ex * 1000 / largeurMm, ey * 1000 / hauteurMm);
    for (var i = 0; i < ECHELLES.length; i++) if (ECHELLES[i] >= e) return ECHELLES[i];
    return ECHELLES[ECHELLES.length - 1];
  }
  function svg(v, Wpx, Hpx, opt) {
    opt = opt || {};
    var e = v.etendue(), m = 0.3, x0 = e.x0 - m, y0 = e.y0 - m, w = e.x1 - e.x0 + 2 * m, h = e.y1 - e.y0 + 2 * m + 0.4;
    var k = Math.min(Wpx / w, (Hpx - 30) / h), ox = (Wpx - w * k) / 2;
    var X = function (x) { return ox + (x - x0) * k; }, Y = function (y) { return 30 + (e.y1 + m + 0.4 - y) * k; };
    var ech = echelleNormalisee(e, opt.mmL || 190, opt.mmH || 120);
    var o = '<svg viewBox="0 0 ' + Wpx + ' ' + Hpx + '" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif" style="background:#fff">';
    o += '<text x="8" y="18" font-size="13" font-weight="700" fill="#1F7A52">' + v.titre + '</text><text x="' + (Wpx - 8) + '" y="18" font-size="11" text-anchor="end" fill="#555">Échelle 1/' + ech + '</text>';
    v.el.forEach(function (q) {
      var st = STYLES[q.c] || STYLES.trait, sa = 'stroke="' + st.stroke + '" stroke-width="' + st.w + '"' + (st.dash ? ' stroke-dasharray="' + st.dash + '"' : '');
      if (q.t === 'l') o += '<line x1="' + X(q.x1).toFixed(1) + '" y1="' + Y(q.y1).toFixed(1) + '" x2="' + X(q.x2).toFixed(1) + '" y2="' + Y(q.y2).toFixed(1) + '" ' + sa + '/>';
      else if (q.t === 'p') o += '<polygon points="' + q.pts.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '" fill="' + (q.fill || 'none') + '" ' + sa + '/>';
      else if (q.t === 'c') o += '<circle cx="' + X(q.x).toFixed(1) + '" cy="' + Y(q.y).toFixed(1) + '" r="' + Math.max(1.5, q.r * k).toFixed(1) + '" fill="' + (q.fill || 'none') + '" ' + sa + '/>';
      else if (q.t === 'x') {
        var fs = Math.max(9, Math.min(13, q.h * k * 1.2)), col = q.c === 'cote' ? '#B83A2E' : '#222';
        o += '<text x="' + X(q.x).toFixed(1) + '" y="' + Y(q.y).toFixed(1) + '" font-size="' + fs.toFixed(1) + '" text-anchor="' + q.a + '" fill="' + col + '"' + (q.rot ? ' transform="rotate(' + (-q.rot).toFixed(1) + ' ' + X(q.x).toFixed(1) + ' ' + Y(q.y).toFixed(1) + ')"' : '') + ' paint-order="stroke" stroke="#fff" stroke-width="3">' + String(q.txt).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>';
      }
    });
    return o + '</svg>';
  }

  /* ---------- Cartouche ---------- */
  function cartouche(R, etude, reglages, indice) {
    var s = R.s;
    return '<table style="width:100%;border-collapse:collapse;font:11px Inter,Arial;margin-top:8px"><tr>' +
      '<td style="border:1.5px solid #222;padding:6px;width:28%"><b style="color:#1F7A52;font-size:14px">' + esc((reglages && reglages.entreprise) || '') + '</b><br>Suite Chantier — La Force du Ruisseau</td>' +
      '<td style="border:1.5px solid #222;padding:6px"><b>' + esc(etude.nom) + '</b><br>' + esc(etude.chantier || '') + (etude.commune ? ' — ' + esc(etude.commune) : '') + '<br>Ouvrage : ' + esc(s.nom) + ' (' + esc(R.type.nom) + ')</td>' +
      '<td style="border:1.5px solid #222;padding:6px;width:18%">Dessiné par : ' + esc((reglages && reglages.nom) || '') + '<br>Date : ' + new Date().toLocaleDateString('fr-FR') + '</td>' +
      '<td style="border:1.5px solid #222;padding:6px;width:12%;text-align:center">Plan<br><b style="font-size:18px">PRO-01</b><br>Indice ' + esc(indice || 'A') + '</td></tr></table>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

  /* ---------- Export DXF (R12, mètres) ---------- */
  function dxf(R) {
    var V = vues(R), o = [], dy = 0;
    function p(c, v) { o.push(String(c)); o.push(String(v)); }
    p(0, 'SECTION'); p(2, 'HEADER'); p(9, '$INSUNITS'); p(70, 6); p(0, 'ENDSEC');
    p(0, 'SECTION'); p(2, 'TABLES'); p(0, 'TABLE'); p(2, 'LAYER'); p(70, Object.keys(COUL_DXF).length);
    Object.keys(COUL_DXF).forEach(function (n) { p(0, 'LAYER'); p(2, n); p(70, 0); p(62, COUL_DXF[n]); p(6, 'CONTINUOUS'); });
    p(0, 'ENDTAB'); p(0, 'ENDSEC'); p(0, 'SECTION'); p(2, 'ENTITIES');
    function ligne(x1, y1, x2, y2, cal) { p(0, 'LINE'); p(8, cal); p(10, x1.toFixed(4)); p(20, y1.toFixed(4)); p(30, 0); p(11, x2.toFixed(4)); p(21, y2.toFixed(4)); p(31, 0); }
    V.forEach(function (v) {
      var e = v.etendue(), ox = -e.x0, oy = dy - e.y0;
      function txt(x, y, h, t, rot, cal) { p(0, 'TEXT'); p(8, cal); p(10, (x + ox).toFixed(4)); p(20, (y + oy).toFixed(4)); p(30, 0); p(40, h); p(1, String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '')); if (rot) p(50, rot.toFixed(2)); }
      txt(e.x0, e.y1 + 0.3, 0.15, v.titre, 0, 'TEXTES');
      v.el.forEach(function (q) {
        var cal = CALQUES[q.c] || 'OUVRAGE';
        if (q.t === 'l') ligne(q.x1 + ox, q.y1 + oy, q.x2 + ox, q.y2 + oy, cal);
        else if (q.t === 'p') for (var i = 0; i < q.pts.length; i++) { var a = q.pts[i], b = q.pts[(i + 1) % q.pts.length]; ligne(a[0] + ox, a[1] + oy, b[0] + ox, b[1] + oy, cal); }
        else if (q.t === 'c') { p(0, 'CIRCLE'); p(8, cal); p(10, (q.x + ox).toFixed(4)); p(20, (q.y + oy).toFixed(4)); p(30, 0); p(40, q.r.toFixed(4)); }
        else if (q.t === 'x') txt(q.x, q.y, q.h, q.txt, q.rot, q.c === 'cote' ? 'COTATION' : 'TEXTES');
      });
      dy -= (e.y1 - e.y0) + 2;
    });
    p(0, 'ENDSEC'); p(0, 'EOF');
    return o.join('\r\n');
  }

  var API = {vues: vues, coupeLongitudinale: coupeLongitudinale, vueFace: vueFace, vuePlan: vuePlan, svg: svg, cartouche: cartouche, dxf: dxf, echelleNormalisee: echelleNormalisee};
  racine.FDR_PLANS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
