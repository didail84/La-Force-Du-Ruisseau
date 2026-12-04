/* =====================================================================
 *  La Force du Ruisseau — moteur « Photos du site » (2.2)
 *  Fonctions pures (testables sans écran) :
 *   - lecture EXIF (date, GPS, orientation, focale) et taille JPEG
 *   - homographie (4 points ou plus), redressement d'un plan
 *   - mesures sur photo (étalon 2 points ou rectangle connu)
 *   - profil en travers tracé sur photo → largeur, berges, fruit, débit plein bord
 *   - position de l'appareil (photomontage) à partir de 4 points au sol
 *   - nuages de points / maillages OBJ et PLY → profils, pente, MNT, volumes
 *   - sauvegarde complète .zip (écriture « stockée », lecture stockée ou compressée)
 *  Repère de l'ouvrage : x vers l'aval, y vers le haut, z en travers (rive droite > 0).
 * ===================================================================== */
(function (racine) {
  'use strict';

  /* ---------------- 1. EXIF ---------------- */
  function lireExif(buf) {
    var d = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    var res = {largeur: null, hauteur: null, orientation: 1, date: null, marque: '', modele: '', focale: null, focale35: null, gps: null, direction: null};
    if (d.byteLength < 4 || d.getUint16(0) !== 0xFFD8) return res;
    var o = 2;
    while (o + 4 <= d.byteLength) {
      if (d.getUint8(o) !== 0xFF) { o++; continue; }
      var m = d.getUint8(o + 1), lg = d.getUint16(o + 2);
      if (m === 0xD9 || m === 0xDA) break;
      if (m === 0xE1 && d.getUint32(o + 4) === 0x45786966) tiff(d, o + 10, res);
      if ((m >= 0xC0 && m <= 0xC3) || (m >= 0xC5 && m <= 0xC7) || (m >= 0xC9 && m <= 0xCB)) { res.hauteur = d.getUint16(o + 5); res.largeur = d.getUint16(o + 7); }
      o += 2 + lg;
    }
    return res;
  }
  function tiff(d, t, res) {
    var le = d.getUint16(t) === 0x4949;
    function u16(p) { return d.getUint16(p, le); } function u32(p) { return d.getUint32(p, le); }
    function ifd(p) {
      var n = u16(p), tags = {};
      for (var i = 0; i < n; i++) {
        var e = p + 2 + i * 12, tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), taille = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][type] || 1;
        var v = cnt * taille > 4 ? t + u32(e + 8) : e + 8;
        tags[tag] = {type: type, cnt: cnt, p: v};
      }
      return tags;
    }
    function val(x) {
      if (!x) return null;
      if (x.type === 2) { var s = ''; for (var i = 0; i < x.cnt - 1; i++) s += String.fromCharCode(d.getUint8(x.p + i)); return s.replace(/\0+$/, ''); }
      if (x.type === 3) return x.cnt === 1 ? u16(x.p) : Array.apply(null, Array(x.cnt)).map(function (_, i) { return u16(x.p + 2 * i); });
      if (x.type === 4) return u32(x.p);
      if (x.type === 5 || x.type === 10) { var a = []; for (var j = 0; j < x.cnt; j++) { var nu = u32(x.p + 8 * j), de = u32(x.p + 8 * j + 4); a.push(de ? nu / de : 0); } return x.cnt === 1 ? a[0] : a; }
      if (x.type === 1 || x.type === 7) return d.getUint8(x.p);
      if (x.type === 11) return d.getFloat32(x.p, le);
      if (x.type === 12) return d.getFloat64(x.p, le);
      return null;
    }
    var i0 = ifd(t + u32(t + 4));
    res.marque = val(i0[0x010F]) || ''; res.modele = val(i0[0x0110]) || ''; res.orientation = val(i0[0x0112]) || 1;
    if (i0[0x8769]) {
      var ex = ifd(t + val(i0[0x8769]));
      var dt = val(ex[0x9003]) || val(i0[0x0132]);
      if (dt) { var mm = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(dt); if (mm) res.date = mm[1] + '-' + mm[2] + '-' + mm[3] + 'T' + mm[4] + ':' + mm[5] + ':' + mm[6]; }
      res.focale = val(ex[0x920A]); res.focale35 = val(ex[0xA405]) || null;
    }
    if (i0[0x8825]) {
      var g = ifd(t + val(i0[0x8825]));
      var la = val(g[2]), lo = val(g[4]);
      if (la && lo && la.length === 3 && lo.length === 3) {
        var lat = la[0] + la[1] / 60 + la[2] / 3600, lon = lo[0] + lo[1] / 60 + lo[2] / 3600;
        if (val(g[1]) === 'S') lat = -lat; if (val(g[3]) === 'W') lon = -lon;
        var alt = val(g[6]); if (alt != null && val(g[5]) === 1) alt = -alt;
        res.gps = {lat: lat, lon: lon, alt: alt == null ? null : alt};
      }
      if (g[0x11]) res.direction = val(g[0x11]);
    }
  }
  /* focale équivalente 24×36 → focale en pixels (diagonale 43,27 mm) */
  function focalePx(focale35, largeur, hauteur) {
    var f35 = focale35 || 28, diag = Math.sqrt(largeur * largeur + hauteur * hauteur);
    return f35 / 43.2666 * diag;
  }

  /* ---------------- 2. Algèbre ---------------- */
  function resoudre(A, b) { // Gauss avec pivot partiel
    var n = b.length, M = A.map(function (r, i) { return r.slice().concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (var r2 = c + 1; r2 < n; r2++) { var k = M[r2][c] / M[c][c]; for (var j = c; j <= n; j++) M[r2][j] -= k * M[c][j]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = M[i][n]; for (var j2 = i + 1; j2 < n; j2++) s -= M[i][j2] * x[j2]; x[i] = s / M[i][i]; }
    return x;
  }
  /* Homographie src → dst (h33 = 1), moindres carrés si plus de 4 points */
  function homographie(src, dst) {
    if (src.length < 4 || src.length !== dst.length) return null;
    var A = [], b = [];
    src.forEach(function (p, i) {
      var X = p[0], Y = p[1], u = dst[i][0], v = dst[i][1];
      A.push([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); b.push(u);
      A.push([0, 0, 0, X, Y, 1, -v * X, -v * Y]); b.push(v);
    });
    var AtA = [], Atb = [];
    for (var i = 0; i < 8; i++) { AtA.push([]); Atb.push(0); for (var j = 0; j < 8; j++) { var s = 0; for (var k = 0; k < A.length; k++) s += A[k][i] * A[k][j]; AtA[i].push(s); } for (var k2 = 0; k2 < A.length; k2++) Atb[i] += A[k2][i] * b[k2]; }
    var h = resoudre(AtA, Atb); if (!h) return null;
    return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
  }
  function appliquer(H, p) { var w = H[2][0] * p[0] + H[2][1] * p[1] + H[2][2]; return [(H[0][0] * p[0] + H[0][1] * p[1] + H[0][2]) / w, (H[1][0] * p[0] + H[1][1] * p[1] + H[1][2]) / w]; }
  function inverse3(M) {
    var a = M[0][0], b = M[0][1], c = M[0][2], d = M[1][0], e = M[1][1], f = M[1][2], g = M[2][0], h = M[2][1], i = M[2][2];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-18) return null;
    return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
  }
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }

  /* ---------------- 3. Mesures sur photo ---------------- */
  /* Convertisseur image → mètres dans le plan mesuré (x à droite, y vers le haut)
     m = {etalon:{p1,p2,L}} (plan face à l'appareil) ou {rect:{pts:[4 coins image dans l'ordre bas-g, bas-d, haut-d, haut-g], W, H}} */
  function convertisseur(m) {
    if (m && m.rect && m.rect.pts && m.rect.pts.length === 4 && m.rect.W > 0 && m.rect.H > 0) {
      var W = m.rect.W, Hh = m.rect.H, H = homographie(m.rect.pts, [[0, 0], [W, 0], [W, Hh], [0, Hh]]);
      if (H) return {type: 'rect', f: function (p) { return appliquer(H, p); }, precision: 'plan redressé'};
    }
    if (m && m.etalon && m.etalon.p1 && m.etalon.p2 && m.etalon.L > 0) {
      var k = m.etalon.L / dist(m.etalon.p1, m.etalon.p2);
      if (isFinite(k) && k > 0) return {type: 'etalon', k: k, f: function (p) { return [p[0] * k, -p[1] * k]; }, precision: 'étalon (plan face à l’appareil)'};
    }
    return null;
  }
  function mesurer(conv, a, b) { if (!conv) return null; return dist(conv.f(a), conv.f(b)); }

  /* Profil en travers : points image tracés de rive gauche à rive droite (vu de l'aval) */
  function profil(conv, ptsImg, eauImg) {
    if (!conv || !ptsImg || ptsImg.length < 3) return null;
    var p = ptsImg.map(conv.f).sort(function (a, b) { return a[0] - b[0]; });
    var x0 = p[0][0], ymin = Infinity, imin = 0;
    p.forEach(function (q, i) { if (q[1] < ymin) { ymin = q[1]; imin = i; } });
    var pts = p.map(function (q) { return [q[0] - x0, q[1] - ymin]; });
    var hG = pts[0][1], hD = pts[pts.length - 1][1], hb = Math.min(hG, hD);
    var tol = Math.max(0.03, 0.08 * hb), fond = pts.filter(function (q) { return q[1] <= tol; });
    var fG = fond[0][0], fD = fond[fond.length - 1][0], B = fD - fG;
    var mG = hG > 0.01 ? (fG - pts[0][0]) / hG : 0, mD = hD > 0.01 ? (pts[pts.length - 1][0] - fD) / hD : 0;
    var milieu = (fG + fD) / 2;
    var res = {pts: pts.map(function (q) { return [q[0] - milieu, q[1]]; }), B: B, hBerge: hb, hG: hG, hD: hD, mG: Math.max(0, mG), mD: Math.max(0, mD),
      fruit: Math.max(0, (mG + mD) / 2), gueule: pts[pts.length - 1][0] - pts[0][0], methode: conv.precision};
    var gp = geomNiveau(res.pts, hb); res.Aplein = gp.A; res.Pplein = gp.P; res.Lplein = gp.L;
    if (eauImg && eauImg.length === 2) { var ye = (conv.f(eauImg[0])[1] + conv.f(eauImg[1])[1]) / 2 - ymin; res.tirant = Math.max(0, ye); var ge = geomNiveau(res.pts, res.tirant); res.Aeau = ge.A; res.Leau = ge.L; }
    return res;
  }
  /* Surface mouillée, périmètre et largeur au miroir sous le niveau Z d'un profil [[z,y]] trié */
  function geomNiveau(pts, Z) {
    var A = 0, P = 0, xs = [];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if (a[1] >= Z && b[1] >= Z) continue;
      var x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1];
      if (y1 > Z) { var t = (y1 - Z) / (y1 - y2); x1 = a[0] + t * (b[0] - a[0]); y1 = Z; xs.push(x1); }
      if (y2 > Z) { var t2 = (Z - y1) / (y2 - y1); x2 = x1 + t2 * (b[0] - x1); y2 = Z; xs.push(x2); }
      A += (x2 - x1) * (Z - (y1 + y2) / 2);
      P += Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
    }
    var L = xs.length >= 2 ? Math.max.apply(null, xs) - Math.min.apply(null, xs) : (A > 0 ? pts[pts.length - 1][0] - pts[0][0] : 0);
    return {A: Math.abs(A), P: P, L: L};
  }
  function debitPleinBord(prof, pente, K) {
    if (!prof || !(pente > 0) || !(prof.Aplein > 0)) return 0;
    var Rh = prof.Aplein / prof.Pplein; return K * prof.Aplein * Math.pow(Rh, 2 / 3) * Math.sqrt(pente);
  }
  /* Interpolation du lit réel : profils [{pk, pts:[[z,y]]}] ; renvoie y(x, z) ou null */
  function hauteurProfil(pts, z) {
    if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    for (var i = 1; i < pts.length; i++) if (z <= pts[i][0]) { var a = pts[i - 1], b = pts[i], t = (z - a[0]) / ((b[0] - a[0]) || 1); return a[1] + t * (b[1] - a[1]); }
    return pts[pts.length - 1][1];
  }
  function litReel(profils) {
    var P = (profils || []).filter(function (p) { return p && p.pts && p.pts.length >= 3; }).sort(function (a, b) { return (a.pk || 0) - (b.pk || 0); });
    if (!P.length) return null;
    return function (x, z) {
      if (P.length === 1 || x <= (P[0].pk || 0)) return hauteurProfil(P[0].pts, z);
      var last = P[P.length - 1]; if (x >= (last.pk || 0)) return hauteurProfil(last.pts, z);
      for (var i = 1; i < P.length; i++) if (x <= P[i].pk) { var t = (x - P[i - 1].pk) / ((P[i].pk - P[i - 1].pk) || 1); return (1 - t) * hauteurProfil(P[i - 1].pts, z) + t * hauteurProfil(P[i].pts, z); }
      return hauteurProfil(last.pts, z);
    };
  }

  /* ---------------- 4. Photomontage : position de l'appareil ----------------
     sol : 4 points (x, z) du plan y = 0 (repère de l'ouvrage) ; img : leurs pixels ; f : focale en px ; cx, cy : centre */
  function pose(sol, img, f, cx, cy) {
    var Hn = homographie(sol, img); if (!Hn) return null;
    var Ki = [[1 / f, 0, -cx / f], [0, 1 / f, -cy / f], [0, 0, 1]];
    var M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) M[i][j] += Ki[i][k] * Hn[k][j];
    var h1 = [M[0][0], M[1][0], M[2][0]], h2 = [M[0][1], M[1][1], M[2][1]], h3 = [M[0][2], M[1][2], M[2][2]];
    var n1 = norme(h1), n2 = norme(h2), lam = 2 / (n1 + n2);
    if (h3[2] * lam < 0) lam = -lam; // l'ouvrage doit être devant l'appareil
    var rx = mul(h1, lam), rz = mul(h2, lam), t = mul(h3, lam);
    // orthonormalisation symétrique de (rx, rz)
    var a = unit(rx), b = unit(rz), c = unit(add(a, b)), dd = unit(sub(a, b));
    rx = unit(add(c, dd)); rz = unit(sub(c, dd));
    var ry = croix(rz, rx);
    var R = [[rx[0], ry[0], rz[0]], [rx[1], ry[1], rz[1]], [rx[2], ry[2], rz[2]]]; // colonnes = axes monde dans le repère caméra (OpenCV)
    var C = [-(R[0][0] * t[0] + R[1][0] * t[1] + R[2][0] * t[2]), -(R[0][1] * t[0] + R[1][1] * t[1] + R[2][1] * t[2]), -(R[0][2] * t[0] + R[1][2] * t[1] + R[2][2] * t[2])];
    var po = {R: R, t: t, C: C, f: f, cx: cx, cy: cy};
    po.erreur = Math.max.apply(null, sol.map(function (s, i) { return dist(projeter(po, [s[0], 0, s[1]]), img[i]); }));
    return po;
  }
  function projeter(po, P) {
    var R = po.R, x = R[0][0] * P[0] + R[0][1] * P[1] + R[0][2] * P[2] + po.t[0], y = R[1][0] * P[0] + R[1][1] * P[1] + R[1][2] * P[2] + po.t[1], z = R[2][0] * P[0] + R[2][1] * P[1] + R[2][2] * P[2] + po.t[2];
    return [po.f * x / z + po.cx, po.f * y / z + po.cy];
  }
  /* Paramètres pour une caméra Three.js : position, matrice monde→caméra (lignes), angle vertical */
  function cameraThree(po, hauteurImg) {
    var R = po.R, Rt = [[R[0][0], -R[1][0], -R[2][0]], [R[0][1], -R[1][1], -R[2][1]], [R[0][2], -R[1][2], -R[2][2]]]; // (D·R)ᵀ = axes caméra dans le monde
    return {position: po.C, base: Rt, fov: 2 * Math.atan(hauteurImg / 2 / po.f) * 180 / Math.PI};
  }
  function norme(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function unit(v) { var n = norme(v) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
  function mul(v, k) { return [v[0] * k, v[1] * k, v[2] * k]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  /* ---------------- 5. Nuages de points / maillages ---------------- */
  function texte(u8) { return typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8').decode(u8) : Buffer.from(u8).toString('utf8'); }
  function lireOBJ(src) {
    var t = typeof src === 'string' ? src : texte(src), X = [], C = [], F = 0, couleur = false;
    t.split(/\r?\n/).forEach(function (l) {
      if (l.charCodeAt(0) === 118 && l.charCodeAt(1) === 32) { var a = l.trim().split(/\s+/); X.push(+a[1], +a[2], +a[3]); if (a.length >= 7) { couleur = true; C.push(+a[4] > 1 ? a[4] / 255 : +a[4], +a[5] > 1 ? a[5] / 255 : +a[5], +a[6] > 1 ? a[6] / 255 : +a[6]); } else C.push(0.6, 0.6, 0.6); }
      else if (l.charCodeAt(0) === 102 && l.charCodeAt(1) === 32) F++;
    });
    return {n: X.length / 3, xyz: new Float32Array(X), rgb: couleur ? new Float32Array(C) : null, faces: F, format: 'OBJ'};
  }
  function lirePLY(buf) {
    var u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), fin = -1;
    for (var i = 0; i < Math.min(u8.length, 65536) - 10; i++) if (u8[i] === 101 && texte(u8.subarray(i, i + 10)) === 'end_header') { fin = i + 10; while (u8[fin] === 13 || u8[fin] === 10) { fin++; if (u8[fin - 1] === 10) break; } break; }
    if (fin < 0) throw new Error('Fichier PLY sans en-tête');
    var ent = texte(u8.subarray(0, fin)).split(/\r?\n/), fmt = 'ascii', nV = 0, nF = 0, props = [], dansV = false;
    ent.forEach(function (l) { var a = l.trim().split(/\s+/);
      if (a[0] === 'format') fmt = a[1];
      if (a[0] === 'element') { dansV = a[1] === 'vertex'; if (dansV) nV = +a[2]; if (a[1] === 'face') nF = +a[2]; }
      if (a[0] === 'property' && dansV) props.push({type: a[1], nom: a[2]}); });
    var T = {char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8};
    var ix = props.findIndex(function (p) { return p.nom === 'x'; }), iy = props.findIndex(function (p) { return p.nom === 'y'; }), iz = props.findIndex(function (p) { return p.nom === 'z'; });
    var ir = props.findIndex(function (p) { return p.nom === 'red' || p.nom === 'r'; }), ig = props.findIndex(function (p) { return p.nom === 'green' || p.nom === 'g'; }), ib = props.findIndex(function (p) { return p.nom === 'blue' || p.nom === 'b'; });
    if (ix < 0 || iy < 0 || iz < 0) throw new Error('PLY sans coordonnées x y z');
    var xyz = new Float32Array(nV * 3), rgb = ir >= 0 ? new Float32Array(nV * 3) : null;
    if (fmt === 'ascii') {
      var lignes = texte(u8.subarray(fin)).split(/\r?\n/), k = 0;
      for (var v = 0; v < nV && k < lignes.length; k++) { var a = lignes[k].trim(); if (!a) continue; a = a.split(/\s+/); xyz[3 * v] = +a[ix]; xyz[3 * v + 1] = +a[iy]; xyz[3 * v + 2] = +a[iz]; if (rgb) { rgb[3 * v] = a[ir] / 255; rgb[3 * v + 1] = a[ig] / 255; rgb[3 * v + 2] = a[ib] / 255; } v++; }
    } else {
      var le = fmt === 'binary_little_endian', dv = new DataView(u8.buffer, u8.byteOffset + fin, u8.length - fin), off = 0;
      var lit = function (type, o) { switch (type) { case 'float': case 'float32': return dv.getFloat32(o, le); case 'double': case 'float64': return dv.getFloat64(o, le); case 'uchar': case 'uint8': return dv.getUint8(o); case 'char': case 'int8': return dv.getInt8(o); case 'short': case 'int16': return dv.getInt16(o, le); case 'ushort': case 'uint16': return dv.getUint16(o, le); case 'int': case 'int32': return dv.getInt32(o, le); default: return dv.getUint32(o, le); } };
      for (var w = 0; w < nV; w++) {
        var vals = [];
        props.forEach(function (p) { vals.push(lit(p.type, off)); off += T[p.type] || 4; });
        xyz[3 * w] = vals[ix]; xyz[3 * w + 1] = vals[iy]; xyz[3 * w + 2] = vals[iz];
        if (rgb) { rgb[3 * w] = vals[ir] / 255; rgb[3 * w + 1] = vals[ig] / 255; rgb[3 * w + 2] = vals[ib] / 255; }
      }
    }
    return {n: nV, xyz: xyz, rgb: rgb, faces: nF, format: 'PLY ' + fmt};
  }
  /* Met le nuage dans le repère de l'ouvrage. o = {vertical:'z'|'y', echelle, rotation (°, autour de la verticale), auto} */
  function aligner(nuage, o) {
    o = Object.assign({vertical: 'z', echelle: 1, rotation: 0, auto: true}, o || {});
    var n = nuage.n, H = new Float64Array(n), A = new Float64Array(n), Bv = new Float64Array(n), s = o.echelle;
    for (var i = 0; i < n; i++) {
      var x = nuage.xyz[3 * i] * s, y = nuage.xyz[3 * i + 1] * s, z = nuage.xyz[3 * i + 2] * s;
      if (o.vertical === 'y') { A[i] = x; Bv[i] = z; H[i] = y; } else { A[i] = x; Bv[i] = y; H[i] = z; }
    }
    var ma = 0, mb = 0; for (i = 0; i < n; i++) { ma += A[i]; mb += Bv[i]; } ma /= n; mb /= n;
    var ang = o.rotation * Math.PI / 180;
    if (o.auto) { // axe principal de l'emprise = axe du ruisseau
      var saa = 0, sbb = 0, sab = 0; for (i = 0; i < n; i++) { var da = A[i] - ma, db = Bv[i] - mb; saa += da * da; sbb += db * db; sab += da * db; }
      ang = 0.5 * Math.atan2(2 * sab, saa - sbb) + o.rotation * Math.PI / 180;
    }
    var ca = Math.cos(ang), sa = Math.sin(ang), X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n);
    for (i = 0; i < n; i++) { var a = A[i] - ma, b = Bv[i] - mb; X[i] = a * ca + b * sa; Z[i] = -a * sa + b * ca; Y[i] = H[i]; }
    // sens : l'aval est le côté le plus bas
    var xmin = Infinity, xmax = -Infinity; for (i = 0; i < n; i++) { if (X[i] < xmin) xmin = X[i]; if (X[i] > xmax) xmax = X[i]; }
    var bas = function (s0) { var m = Infinity; for (var j = 0; j < n; j++) if ((s0 ? X[j] > xmax - (xmax - xmin) * 0.15 : X[j] < xmin + (xmax - xmin) * 0.15)) m = Math.min(m, Y[j]); return m; };
    if (o.auto && bas(true) > bas(false)) for (i = 0; i < n; i++) { X[i] = -X[i]; Z[i] = -Z[i]; }
    // origine : point le plus bas autour du centre (thalweg)
    var bandeX = Math.max(0.3, (xmax - xmin) * 0.01), y0 = Infinity;
    for (i = 0; i < n; i++) if (Math.abs(X[i]) < bandeX && Y[i] < y0) y0 = Y[i];
    if (!isFinite(y0)) { for (i = 0; i < n; i++) y0 = Math.min(y0, Y[i]); }
    var sz = 0, nz = 0; for (i = 0; i < n; i++) if (Math.abs(X[i]) < bandeX && Y[i] < y0 + 0.04) { sz += Z[i]; nz++; }
    var zc = nz ? sz / nz : 0; // milieu du fond = thalweg
    for (i = 0; i < n; i++) { Y[i] -= y0; Z[i] -= zc; }
    return {n: n, x: X, y: Y, z: Z, rgb: nuage.rgb, angle: ang * 180 / Math.PI};
  }
  function etendue(p) { var e = {x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity}; for (var i = 0; i < p.n; i++) { if (p.x[i] < e.x0) e.x0 = p.x[i]; if (p.x[i] > e.x1) e.x1 = p.x[i]; if (p.y[i] < e.y0) e.y0 = p.y[i]; if (p.y[i] > e.y1) e.y1 = p.y[i]; if (p.z[i] < e.z0) e.z0 = p.z[i]; if (p.z[i] > e.z1) e.z1 = p.z[i]; } return e; }
  function sectionTransversale(p, x0, bande, pas) {
    bande = bande || 0.25; pas = pas || 0.1; var m = {};
    for (var i = 0; i < p.n; i++) if (Math.abs(p.x[i] - x0) <= bande) { var k = Math.round(p.z[i] / pas); if (m[k] == null || p.y[i] < m[k]) m[k] = p.y[i]; }
    return Object.keys(m).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return [k * pas, m[k]]; });
  }
  function profilLong(p, pas, demiLargeur) {
    pas = pas || 0.5; demiLargeur = demiLargeur || 0.75; var m = {};
    for (var i = 0; i < p.n; i++) if (Math.abs(p.z[i]) <= demiLargeur) { var k = Math.round(p.x[i] / pas); if (m[k] == null || p.y[i] < m[k]) m[k] = p.y[i]; }
    var pts = Object.keys(m).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return [k * pas, m[k]]; });
    var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0; pts.forEach(function (q) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; });
    var pente = n > 1 ? -(n * sxy - sx * sy) / (n * sxx - sx * sx) : 0;
    return {pts: pts, pente: pente};
  }
  /* Modèle numérique de terrain : grille de cellules (altitude la plus basse) */
  function mnt(p, cell) {
    cell = cell || 0.25; var e = etendue(p), nx = Math.max(1, Math.ceil((e.x1 - e.x0) / cell) + 1), nz = Math.max(1, Math.ceil((e.z1 - e.z0) / cell) + 1), h = new Float32Array(nx * nz).fill(NaN);
    for (var i = 0; i < p.n; i++) { var ix = Math.floor((p.x[i] - e.x0) / cell), iz = Math.floor((p.z[i] - e.z0) / cell), k = iz * nx + ix; if (!(h[k] <= p.y[i])) h[k] = p.y[i]; }
    return {x0: e.x0, z0: e.z0, nx: nx, nz: nz, cell: cell, h: h};
  }
  function volumeRetenue(g, cote) { var v = 0, a = g.cell * g.cell; for (var iz = 0; iz < g.nz; iz++) for (var ix = 0; ix < g.nx; ix++) { var x = g.x0 + (ix + 0.5) * g.cell, y = g.h[iz * g.nx + ix]; if (x < 0 && y === y && y < cote) v += (cote - y) * a; } return v; }
  function deblai(g, x0, x1, z0, z1, fond) { var v = 0, a = g.cell * g.cell; for (var iz = 0; iz < g.nz; iz++) for (var ix = 0; ix < g.nx; ix++) { var x = g.x0 + (ix + 0.5) * g.cell, z = g.z0 + (iz + 0.5) * g.cell, y = g.h[iz * g.nx + ix]; if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y === y && y > fond) v += (y - fond) * a; } return v; }
  function souspartie(p, max) { if (p.n <= max) return p; var pas = p.n / max, o = {n: max, x: new Float32Array(max), y: new Float32Array(max), z: new Float32Array(max), rgb: p.rgb ? new Float32Array(max * 3) : null}; for (var i = 0; i < max; i++) { var j = Math.floor(i * pas); o.x[i] = p.x[j]; o.y[i] = p.y[j]; o.z[i] = p.z[j]; if (o.rgb) { o.rgb[3 * i] = p.rgb[3 * j]; o.rgb[3 * i + 1] = p.rgb[3 * j + 1]; o.rgb[3 * i + 2] = p.rgb[3 * j + 2]; } } return o; }

  /* ---------------- 6. ZIP ---------------- */
  var TCRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = TCRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); return new Uint8Array(Buffer.from(s, 'utf8')); }
  function ecrireZip(fichiers) {
    var parts = [], centre = [], off = 0;
    fichiers.forEach(function (f) {
      var nom = utf8(f.nom), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nom.length, true);
      parts.push(new Uint8Array(h.buffer), nom, data);
      var c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nom.length, true); c.setUint32(42, off, true);
      centre.push(new Uint8Array(c.buffer), nom);
      off += 30 + nom.length + data.length;
    });
    var tc = centre.reduce(function (s, x) { return s + x.length; }, 0), fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true); fin.setUint32(12, tc, true); fin.setUint32(16, off, true);
    var tout = parts.concat(centre, [new Uint8Array(fin.buffer)]), n = tout.reduce(function (s, x) { return s + x.length; }, 0), o = new Uint8Array(n), p = 0;
    tout.forEach(function (x) { o.set(x, p); p += x.length; });
    return o;
  }
  /* Lecture immédiate des fichiers « stockés » (sans compression), comme ceux écrits par ecrireZip */
  function lireZipSync(u8) {
    var d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1, o = [];
    for (var i = u8.length - 22; i >= 0; i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Ce n’est pas un fichier .zip');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true);
    for (var k = 0; k < n; k++) {
      var meth = d.getUint16(p + 10, true), crc = d.getUint32(p + 16, true), tc = d.getUint32(p + 20, true), ln = d.getUint16(p + 28, true), loc = d.getUint32(p + 42, true);
      var nom = texte(u8.subarray(p + 46, p + 46 + ln)), deb = loc + 30 + d.getUint16(loc + 26, true) + d.getUint16(loc + 28, true), data = u8.subarray(deb, deb + tc);
      o.push({nom: nom, methode: meth, data: data, crcOk: meth === 0 && crc32(data) === crc});
      p += 46 + ln + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    }
    return o;
  }
  /* Lecture : renvoie une promesse [{nom, data}] ; gère les fichiers stockés et compressés (deflate) */
  function lireZip(u8) {
    var d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return Promise.reject(new Error('Ce n’est pas un fichier .zip'));
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true), lst = [];
    for (var k = 0; k < n; k++) {
      var meth = d.getUint16(p + 10, true), crc = d.getUint32(p + 16, true), tc = d.getUint32(p + 20, true), ln = d.getUint16(p + 28, true), lx = d.getUint16(p + 30, true), lk = d.getUint16(p + 32, true), loc = d.getUint32(p + 42, true);
      var nom = texte(u8.subarray(p + 46, p + 46 + ln)), deb = loc + 30 + d.getUint16(loc + 26, true) + d.getUint16(loc + 28, true);
      lst.push({nom: nom, meth: meth, crc: crc, brut: u8.subarray(deb, deb + tc)});
      p += 46 + ln + lx + lk;
    }
    return Promise.all(lst.map(function (f) {
      if (f.nom.slice(-1) === '/') return null;
      if (f.meth === 0) return Promise.resolve({nom: f.nom, data: f.brut, crcOk: crc32(f.brut) === f.crc});
      if (f.meth === 8 && typeof DecompressionStream !== 'undefined') return new Response(new Blob([f.brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { var u = new Uint8Array(b); return {nom: f.nom, data: u, crcOk: crc32(u) === f.crc}; });
      return Promise.reject(new Error('Compression non prise en charge pour ' + f.nom));
    })).then(function (r) { return r.filter(Boolean); });
  }

  /* ---------------- 7. Constantes métier ---------------- */
  var ETAPES = {initial: 'État initial', chantier: 'Chantier', reception: 'Réception', crue: 'Après une crue', suivi: 'Suivi / visite', projet: 'Photomontage du projet'};
  var DESORDRES = ['Affouillement au pied de l’ouvrage', 'Érosion ou effondrement de berge', 'Contournement de l’ouvrage par une rive', 'Embâcle (bois, déchets) contre l’ouvrage', 'Gabion percé ou grillage rompu', 'Fuite ou renard sous l’ouvrage', 'Dépôt de sédiments à l’amont', 'Espèce exotique envahissante (mimosa, renouée, canne de Provence…)', 'Végétation à entretenir'];

  var API = {lireExif: lireExif, focalePx: focalePx, resoudre: resoudre, homographie: homographie, appliquer: appliquer, inverse3: inverse3, dist: dist,
    convertisseur: convertisseur, mesurer: mesurer, profil: profil, geomNiveau: geomNiveau, debitPleinBord: debitPleinBord, hauteurProfil: hauteurProfil, litReel: litReel,
    pose: pose, projeter: projeter, cameraThree: cameraThree,
    lireOBJ: lireOBJ, lirePLY: lirePLY, aligner: aligner, etendue: etendue, sectionTransversale: sectionTransversale, profilLong: profilLong, mnt: mnt, volumeRetenue: volumeRetenue, deblai: deblai, souspartie: souspartie,
    crc32: crc32, ecrireZip: ecrireZip, lireZip: lireZip, lireZipSync: lireZipSync, ETAPES: ETAPES, DESORDRES: DESORDRES};
  racine.FDR_PHOTOS = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
