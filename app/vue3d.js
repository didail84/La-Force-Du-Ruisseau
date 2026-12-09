/*
 * La Force du Ruisseau 2.0 — maquette 3D haute définition (Three.js r149, hors ligne)
 * Repère : x dans le sens du courant (aval = x positif), y vers le haut, z en travers du lit.
 * L'ouvrage occupe x ∈ [0, B base] ; la crête s'étend en z ∈ [−L/2, L/2].
 */
(function (racine) {
  'use strict';
  var THREE = racine.THREE;

  /* ================= Textures procédurales (canvas) ================= */
  var cacheTex = {};
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function tex(nom, dessin, rep) {
    if (cacheTex[nom]) return cacheTex[nom];
    var c = canvas(512, 512), g = c.getContext('2d'); dessin(g, 512, rnd(nom.length * 7919 + 13));
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
    if (rep) t.repeat.set(rep[0], rep[1]);
    cacheTex[nom] = t; return t;
  }
  function bruit(g, n, r, base, var_, taille) {
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (var i = 0; i < 9000; i++) { var v = (r() - 0.5) * var_; g.fillStyle = 'rgba(' + (v > 0 ? '255,255,255,' + v : '0,0,0,' + (-v)) + ')'; g.fillRect(r() * n, r() * n, taille * (0.5 + r()), taille * (0.5 + r())); }
  }
  var TEX = {
    pierres: function () { return tex('pierres', function (g, n, r) { g.fillStyle = '#5d584f'; g.fillRect(0, 0, n, n); for (var i = 0; i < 260; i++) { var x = r() * n, y = r() * n, rx = 14 + r() * 26, ry = 10 + r() * 20, c = 110 + r() * 90; g.fillStyle = 'rgb(' + (c + 10 | 0) + ',' + (c + 4 | 0) + ',' + (c - 8 | 0) + ')'; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.4, ry * 0.3, 0, 0, 7); g.fill(); } }); },
    grillage: function () { return tex('grillage', function (g, n) { g.clearRect(0, 0, n, n); g.strokeStyle = 'rgba(200,205,210,.95)'; g.lineWidth = 3; var p = 64; for (var y = -p; y < n + p; y += p) for (var x = -p; x < n + p; x += p) { var o = (Math.round(y / p) % 2) * p / 2; g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + o + p / 2, y + p / 2); g.lineTo(x + o, y + p); g.lineTo(x + o - p / 2, y + p / 2); g.closePath(); g.stroke(); } }); },
    beton: function () { return tex('beton', function (g, n, r) { bruit(g, n, r, '#a9aaa4', 0.10, 3); for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,60,60,.15)'; g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 2, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (var y = 0; y < n; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); } }); },
    maconnerie: function () { return tex('maconnerie', function (g, n, r) { g.fillStyle = '#8d8579'; g.fillRect(0, 0, n, n); var h = 48; for (var y = 0; y < n; y += h) { var x = -r() * 80; while (x < n) { var w = 60 + r() * 70, c = 120 + r() * 70; g.fillStyle = 'rgb(' + (c + 15 | 0) + ',' + (c + 5 | 0) + ',' + (c - 10 | 0) + ')'; g.fillRect(x + 3, y + 3, w - 6, h - 6); x += w; } } }); },
    bois: function () { return tex('bois', function (g, n, r) { g.fillStyle = '#9b7046'; g.fillRect(0, 0, n, n); for (var y = 0; y < n; y += 2) { g.fillStyle = 'rgba(' + (r() > 0.5 ? '60,35,15,' : '200,160,110,') + (0.05 + r() * 0.12) + ')'; g.fillRect(0, y, n, 1 + r() * 2); } for (var i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,40,20,.5)'; g.beginPath(); g.ellipse(r() * n, r() * n, 6, 3, 0, 0, 7); g.fill(); } }); },
    acier: function () { return tex('acier', function (g, n, r) { bruit(g, n, r, '#5b5f63', 0.12, 2); for (var i = 0; i < 80; i++) { g.fillStyle = 'rgba(140,70,30,' + (0.05 + r() * 0.2) + ')'; g.beginPath(); g.arc(r() * n, r() * n, 2 + r() * 14, 0, 7); g.fill(); } }); },
    herbe: function () { return tex('herbe', function (g, n, r) { bruit(g, n, r, '#ffffff', 0.25, 2); for (var i = 0; i < 4000; i++) { g.strokeStyle = 'rgba(0,0,0,' + (0.04 + r() * 0.08) + ')'; var x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 6); g.stroke(); } }); },
    gravier: function () { return tex('gravier', function (g, n, r) { g.fillStyle = '#7a6f60'; g.fillRect(0, 0, n, n); for (var i = 0; i < 1800; i++) { var c = 90 + r() * 110; g.fillStyle = 'rgb(' + (c + 8 | 0) + ',' + (c | 0) + ',' + (c - 12 | 0) + ')'; g.beginPath(); g.ellipse(r() * n, r() * n, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); g.fill(); } }); },
    sac: function () { return tex('sac', function (g, n, r) { bruit(g, n, r, '#e4dfd2', 0.08, 2); g.strokeStyle = 'rgba(0,0,0,.08)'; for (var i = 0; i < n; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); } g.fillStyle = '#d65a1c'; g.fillRect(n * 0.18, 0, 26, n); g.fillRect(n * 0.74, 0, 26, n); }); },
    eauNormale: function () {
      if (cacheTex.eauN) return cacheTex.eauN;
      var n = 256, c = canvas(n, n), g = c.getContext('2d'), h = new Float32Array(n * n), r = rnd(4242);
      var ondes = []; for (var k = 0; k < 14; k++) ondes.push([1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6), r() * 6.28, 0.3 + r()]);
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var v = 0; ondes.forEach(function (o) { v += o[3] * Math.sin(2 * Math.PI * (o[0] * x + o[1] * y) / n + o[2]); }); h[y * n + x] = v; }
      var im = g.createImageData(n, n);
      for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) { var dx = h[y2 * n + (x2 + 1) % n] - h[y2 * n + (x2 - 1 + n) % n], dy = h[((y2 + 1) % n) * n + x2] - h[((y2 - 1 + n) % n) * n + x2]; var i = 4 * (y2 * n + x2); im.data[i] = 128 + dx * 22; im.data[i + 1] = 128 + dy * 22; im.data[i + 2] = 255; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0);
      var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; cacheTex.eauN = t; return t;
    },
    ecorce: function () { return tex('ecorce', function (g, n, r) { g.fillStyle = '#5a4330'; g.fillRect(0, 0, n, n); for (var i = 0; i < 300; i++) { g.strokeStyle = 'rgba(0,0,0,' + (0.1 + r() * 0.25) + ')'; g.lineWidth = 1 + r() * 3; var x = r() * n; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 20, n); g.stroke(); } }); }
  };

  /* ================= Petits utilitaires ================= */
  function mat(o) { return new THREE.MeshStandardMaterial(o); }
  function etiquette(texte, couleur, taille) {
    var c = canvas(512, 128), g = c.getContext('2d');
    g.font = 'bold 52px Inter, Arial, sans-serif'; var w = Math.min(500, g.measureText(texte).width + 40);
    g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect ? g.roundRect(256 - w / 2, 24, w, 80, 18) : g.rect(256 - w / 2, 24, w, 80); g.fill();
    g.fillStyle = couleur || '#1b2420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, 256, 66);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true}));
    var k = (taille || 0.5) * 1.5; sp.scale.set(4 * k, k, 1); sp.renderOrder = 10; return sp;
  }
  function boite(lx, ly, lz, m) { return new THREE.Mesh(new THREE.BoxGeometry(lx, ly, lz), m); }
  function ombre(o, porte, recoit) { o.traverse(function (c) { if (c.isMesh) { c.castShadow = porte !== false; c.receiveShadow = recoit !== false; } }); return o; }
  function bloc(rayon, seed) { // rocher irrégulier
    var g = new THREE.DodecahedronGeometry(rayon, 1), p = g.attributes.position, r = rnd(seed);
    for (var i = 0; i < p.count; i++) { var k = 0.78 + r() * 0.42; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); }
    g.computeVertexNormals(); return g;
  }

  /* ================= La scène ================= */
  function creer(conteneur, options) {
    if (!THREE) { conteneur.innerHTML = '<div style="padding:30px;color:#B83A2E">La bibliothèque 3D n’a pas pu se charger.</div>'; return null; }
    var opt = Object.assign({qualite: 'moyenne', heure: 'jour', saison: 'ete', debit: 'courant', phase: 4, efforts: true, cotes: true, decor: true, engins: true, coupe: false}, options || {});
    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true}); }
    catch (e) { conteneur.innerHTML = '<div style="padding:30px;color:#B83A2E">La 3D (WebGL) n’est pas disponible sur cet ordinateur.</div>'; return null; }
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.localClippingEnabled = true;
    conteneur.innerHTML = ''; conteneur.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block'; renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; renderer.domElement.style.touchAction = 'none';
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.05, 600);
    var groupe = new THREE.Group(); scene.add(groupe);
    var hemi = new THREE.HemisphereLight(0xdfefff, 0x5a4a35, 0.7); scene.add(hemi);
    var soleil = new THREE.DirectionalLight(0xffffff, 1.6); scene.add(soleil); scene.add(soleil.target);
    var ciel = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false,
      uniforms: {haut: {value: new THREE.Color(0x6fa8dc)}, bas: {value: new THREE.Color(0xdfeaf2)}},
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 haut; uniform vec3 bas; varying vec3 p; void main(){ float t = clamp(p.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bas,haut,t),1.0); }'}));
    scene.add(ciel);
    var plan = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), plans = [];
    var EXTRA = {}, panneauxClic = [], chargeur = new THREE.TextureLoader();
    var anim = [], mousses = null, temps = 0, R = null, cible = new THREE.Vector3(1, 0.5, 0), sph = {r: 14, th: 0.9, ph: 1.05}, enVue = true, arret = false;

    function appliquerQualite() {
      var q = opt.qualite;
      renderer.setPixelRatio(q === 'haute' ? Math.min(2, racine.devicePixelRatio || 1) : 1);
      renderer.shadowMap.enabled = q !== 'basse'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      soleil.castShadow = q !== 'basse';
      var t = q === 'haute' ? 2048 : 1024; soleil.shadow.mapSize.set(t, t);
      var c = soleil.shadow.camera; c.left = -22; c.right = 22; c.top = 22; c.bottom = -22; c.near = 1; c.far = 120; soleil.shadow.bias = -0.0006; c.updateProjectionMatrix();
      if (soleil.shadow.map) { soleil.shadow.map.dispose(); soleil.shadow.map = null; }
    }
    function ambiance() {
      var soir = opt.heure === 'soir', nuit = opt.heure === 'nuit';
      soleil.position.set(soir ? -18 : 10, soir ? 6 : 22, soir ? 14 : 12); soleil.target.position.set(2, 0, 0);
      soleil.color.set(soir ? 0xffb070 : nuit ? 0x8899cc : 0xfff4e0); soleil.intensity = nuit ? 0.35 : soir ? 1.6 : 2.2;
      hemi.intensity = nuit ? 0.25 : soir ? 0.55 : 0.75; hemi.color.set(nuit ? 0x334466 : soir ? 0xffd2a8 : 0xdfefff);
      ciel.material.uniforms.haut.value.set(nuit ? 0x0b1630 : soir ? 0x5d6fa8 : 0x5c9bd6); ciel.material.uniforms.bas.value.set(nuit ? 0x1b2440 : soir ? 0xf4b183 : 0xe3edf3);
      scene.fog = new THREE.Fog(nuit ? 0x1b2440 : soir ? 0xe9b996 : 0xdfeaf2, 45, 160);
      renderer.toneMappingExposure = nuit ? 0.8 : 1.0;
    }
    var COUL_SAISON = {printemps: [0x7fb24a, 0x6aa83c], ete: [0x5f8f3a, 0x4f7f30], automne: [0xc08a3a, 0xa3632a], hiver: [0xb9b8ad, 0x9a9a90]};

    /* ---------- Géométrie du site ---------- */
    function construire() {
      while (groupe.children.length) { var o = groupe.children.pop(); o.traverse(function (c) { if (c.geometry) c.geometry.dispose(); }); }
      anim = []; mousses = null; plans = opt.coupe ? [plan] : [];
      if (!R) return;
      var s = R.s, P = R.type.famille === 'poids', I = s.pente, B = s.B, hb = s.hBerge, mB = s.fruitBerge > 0 ? s.fruitBerge : 0.35;
      var bb = P ? s.bb : 0.15, k = opt.debit === 'crue' ? 1 : 0, cas = R.cas[k], ligne = R.lignes[k];
      var Lup = Math.min(45, Math.max(16, ligne.longueur * 0.7)), Ldn = 24, Wt = Math.max(28, B + 2 * mB * hb + 20);
      var phase = opt.phase, sec = phase === 1 || phase === 2 || phase === 3, nivA = null; // chantier à sec
      var r = rnd(99);
      function fond(x) { return -I * x; }
      function haut(x, z) { // terrain naturel
        var az = Math.abs(z), y = fond(x);
        if (az <= B / 2) y += Math.sin(x * 1.7 + z * 2.3) * 0.02;
        else if (az <= B / 2 + mB * hb) y += (az - B / 2) / mB;
        else y += hb + 0.12 * Math.sin(x * 0.31) * Math.cos(z * 0.27) + 0.06 * Math.sin(x * 1.3 + z);
        if (phase === 2 && x > -1 && x < bb + 1 && az < Math.max(B, s.L) / 2 + 0.3) y -= Math.max(0.3, (s.ancrage || 0) + 0.2);
        return y;
      }
      /* 2.2 : lit réel mesuré sur photo ou modèle 3D (profils en travers) */
      var litF = EXTRA.lit && EXTRA.lit.length && racine.FDR_PHOTOS ? racine.FDR_PHOTOS.litReel(EXTRA.lit) : null;
      if (litF) haut = function (x, z) {
        var y = fond(x) + litF(x, z);
        if (phase === 2 && x > -1 && x < bb + 1 && Math.abs(z) < Math.max(B, s.L) / 2 + 0.3) y -= Math.max(0.3, (s.ancrage || 0) + 0.2);
        return y;
      };
      ciel.visible = !EXTRA.montage;
      /* Terrain */
      var nx = opt.qualite === 'basse' ? 90 : 160, nz = opt.qualite === 'basse' ? 60 : 110;
      var gT = new THREE.PlaneGeometry(Lup + Ldn, Wt, nx, nz); gT.rotateX(-Math.PI / 2); gT.translate((Ldn - Lup) / 2, 0, 0);
      var pos = gT.attributes.position, cols = new Float32Array(pos.count * 3), cs = COUL_SAISON[opt.saison] || COUL_SAISON.ete, cH = new THREE.Color(cs[0]), cG = new THREE.Color(0x8b7d68), cT = new THREE.Color(0x7a5c3e), tmp = new THREE.Color();
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), z = pos.getZ(i), y = haut(x, z); pos.setY(i, y);
        var az = Math.abs(z);
        if (az <= B / 2 + 0.05) tmp.copy(cG); else if (az <= B / 2 + mB * hb) tmp.copy(cT).lerp(cH, Math.max(0, (az - B / 2) / (mB * hb) - 0.6)); else tmp.copy(cH).offsetHSL(0, 0, (r() - 0.5) * 0.06);
        if (phase === 2 && x > -1 && x < bb + 1 && az < Math.max(B, s.L) / 2 + 0.3) tmp.copy(cT);
        cols[3 * i] = tmp.r; cols[3 * i + 1] = tmp.g; cols[3 * i + 2] = tmp.b;
      }
      gT.setAttribute('color', new THREE.BufferAttribute(cols, 3)); gT.computeVertexNormals();
      var tH = TEX.herbe().clone(); tH.needsUpdate = true; tH.repeat.set((Lup + Ldn) / 2, Wt / 2);
      if (EXTRA.texBerge) { tH = chargeur.load(EXTRA.texBerge); tH.wrapS = tH.wrapT = THREE.RepeatWrapping; tH.encoding = THREE.sRGBEncoding; tH.repeat.set((Lup + Ldn) / 5, Wt / 5); for (var ic = 0; ic < cols.length; ic++) cols[ic] = 0.55 + cols[ic] * 0.45; }
      var terrain = new THREE.Mesh(gT, mat({vertexColors: true, map: tH, roughness: 0.95, clippingPlanes: plans}));
      terrain.receiveShadow = true; if (!EXTRA.montage && !(EXTRA.nuage && EXTRA.terrainNuage)) groupe.add(terrain);
      var tGr = TEX.gravier().clone(); tGr.needsUpdate = true; tGr.repeat.set((Lup + Ldn) / 3, B / 3);
      var lit = new THREE.Mesh(new THREE.PlaneGeometry(Lup + Ldn, B, 40, 6), mat({map: tGr, roughness: 1, clippingPlanes: plans}));
      lit.geometry.rotateX(-Math.PI / 2); lit.geometry.translate((Ldn - Lup) / 2, 0, 0);
      var lp = lit.geometry.attributes.position; for (var j = 0; j < lp.count; j++) lp.setY(j, haut(lp.getX(j), lp.getZ(j)) + 0.008); lit.geometry.computeVertexNormals();
      lit.receiveShadow = true; if (!EXTRA.montage && !(EXTRA.nuage && EXTRA.terrainNuage)) groupe.add(lit);

      /* Ouvrage */
      var ouv = new THREE.Group(); if (phase >= 3) groupe.add(ouv);
      var hMax = phase === 3 ? s.H * 0.55 : s.H;
      var L = s.L, eB = s.echB > 0 && s.echP > 0 ? Math.min(s.echB, L) : 0;
      var segments = eB > 0 ? [[-L / 2, -eB / 2, s.H], [-eB / 2, eB / 2, s.H - s.echP], [eB / 2, L / 2, s.H]] : [[-L / 2, L / 2, s.H]];
      var w3 = Math.max(0, s.bb - s.aUp - s.bc);
      function xu(y) { return s.aUp * y / s.H; } function xd(y) { return s.bb - w3 * y / s.H; }
      function extrusion(z0, z1, ht, m) {
        ht = Math.min(ht, hMax); if (ht <= 0.01) return;
        var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s.bb, 0); sh.lineTo(xd(ht), ht); sh.lineTo(xu(ht), ht); sh.closePath();
        var g = new THREE.ExtrudeGeometry(sh, {depth: z1 - z0, bevelEnabled: false}); g.translate(0, 0, z0);
        var me = new THREE.Mesh(g, m); ouv.add(ombre(me));
        // la base suit la pente du lit : on abaisse légèrement pour l'encastrer
        me.position.y = -0.02;
      }
      var tp = [];
      function m2(t, rep, extra) { var tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rep[0], rep[1]); return mat(Object.assign({map: tt, roughness: 0.9, clippingPlanes: plans}, extra || {})); }
      if (s.type === 'gabion') {
        var hr = s.hRang >= 0.75 ? 1 : 0.5, nR = Math.max(1, Math.round(s.H / hr)), mP = m2(TEX.pierres(), [1, 1]), mG = new THREE.MeshStandardMaterial({map: TEX.grillage(), transparent: true, alphaTest: 0.4, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide, clippingPlanes: plans});
        TEX.grillage().repeat.set(2, 2);
        /* Garde-fou : au-delà de 4 000 cages, la maquette dessine un bloc par rangée (sinon des millions d'objets 3D bloquent l'ordinateur) */
        var nCages = 0; segments.forEach(function (sg) { nCages += Math.ceil(Math.max(0, sg[1] - sg[0]) / 2); }); nCages *= nR * Math.max(1, Math.round((s.bb || 1)));
        var simplifie = !(nCages <= 4000);
        for (var kR = 0; kR < nR; kR++) {
          var y0 = kR * hr, ym = y0 + hr / 2; if (y0 + hr > hMax + 1e-6) break;
          var a = xu(ym), b = xd(ym), nL = simplifie ? 1 : Math.max(1, Math.round(b - a)), lw = (b - a) / nL;
          segments.forEach(function (sg) {
            if (y0 + hr > sg[2] + 1e-6) return;
            for (var li = 0; li < nL; li++) {
              var zc = sg[0], zf = sg[1];
              while (zc < zf - 0.05) {
                var lg = simplifie ? zf - zc : Math.min(2, zf - zc), cx = a + (li + 0.5) * lw, cz = zc + lg / 2;
                var cage = boite(lw - 0.02, hr - 0.02, lg - 0.02, mP); cage.position.set(cx, y0 + hr / 2, cz); ouv.add(ombre(cage));
                var fil = boite(lw, hr, lg, mG); fil.position.copy(cage.position); ouv.add(fil);
                zc += lg;
              }
            }
          });
        }
      } else if (s.type === 'beton' || s.type === 'maconnerie' || s.type === 'terre') {
        var m = s.type === 'beton' ? m2(TEX.beton(), [0.5, 0.5]) : s.type === 'maconnerie' ? m2(TEX.maconnerie(), [0.6, 0.6]) : m2(TEX.herbe(), [1, 1], {color: COUL_SAISON[opt.saison][1]});
        segments.forEach(function (sg) { extrusion(sg[0], sg[1], sg[2], m); });
      } else if (s.type === 'enrochement') {
        segments.forEach(function (sg) { extrusion(sg[0], sg[1], sg[2] - 0.15, mat({color: 0x6b655c, roughness: 1, clippingPlanes: plans})); });
        var mB2 = mat({color: 0x8a847a, roughness: 0.95, flatShading: true, clippingPlanes: plans}), nb = Math.round(L * s.bb * s.H * 6), gB = bloc(0.32, 7);
        var inst = new THREE.InstancedMesh(gB, mB2, nb), d = new THREE.Object3D(), cpt = 0, essais = 0;
        while (cpt < nb && essais < nb * 20) {
          essais++; var yy = r() * Math.min(s.H, hMax), xx = xu(yy) + r() * (xd(yy) - xu(yy)), zz = -L / 2 + r() * L, sgm = segments.find(function (q) { return zz >= q[0] && zz <= q[1]; });
          if (!sgm || yy > sgm[2] - 0.1) continue;
          d.position.set(xx, yy, zz); d.rotation.set(r() * 6, r() * 6, r() * 6); var sc = 0.8 + r() * 0.6; d.scale.set(sc, sc, sc); d.updateMatrix(); inst.setMatrixAt(cpt++, d.matrix);
        }
        inst.count = cpt; ombre(inst); ouv.add(inst);
      } else if (s.type === 'sacs') {
        var mS = m2(TEX.sac(), [1, 1]), hs = 0.9;
        for (var ys = 0; ys + 0.05 < Math.min(s.H, hMax); ys += hs) {
          var hh = Math.min(hs, s.H - ys), aa = xu(ys + hh / 2), bb2 = xd(ys + hh / 2), n2 = Math.max(1, Math.round((bb2 - aa) / 1));
          for (var q2 = 0; q2 < n2; q2++) for (var zz2 = -L / 2 + 0.5; zz2 < L / 2; zz2 += 1) {
            var sgm2 = segments.find(function (q) { return zz2 >= q[0] && zz2 <= q[1]; }); if (ys + hh > sgm2[2] + 0.05) continue;
            var sac = boite(0.95, hh * 0.96, 0.95, mS); sac.position.set(aa + (q2 + 0.5) * (bb2 - aa) / n2, ys + hh / 2, zz2); sac.rotation.y = (r() - 0.5) * 0.12; ouv.add(ombre(sac));
          }
        }
      } else if (s.type === 'bois') {
        var mW = m2(TEX.bois(), [2, 0.3]), mE = m2(TEX.ecorce(), [1, 2]);
        for (var ym2 = 0; ym2 < Math.min(s.H, hMax) - 1e-6; ym2 += s.hMadrier) {
          segments.forEach(function (sg) {
            if (ym2 + s.hMadrier > sg[2] + 1e-6) return;
            var md = boite(s.epMadrier, s.hMadrier * 0.97, sg[1] - sg[0], mW); md.position.set(s.epMadrier / 2, ym2 + s.hMadrier / 2, (sg[0] + sg[1]) / 2); ouv.add(ombre(md));
          });
        }
        var np = R.cas[0].nPieux || 2;
        for (var ip = 0; ip < np; ip++) { var zp = -L / 2 + L * ip / (np - 1), pi = new THREE.Mesh(new THREE.CylinderGeometry(s.pieuD / 2, s.pieuD / 2 * 0.9, s.H + 0.25 + 0.6, 14), mE); pi.position.set(s.epMadrier + s.pieuD / 2, (s.H + 0.25 - 0.6) / 2, zp); ouv.add(ombre(pi)); }
      } else if (s.type === 'palplanches') {
        var mA = m2(TEX.acier(), [2, 1], {metalness: 0.6, roughness: 0.5});
        var sh2 = new THREE.Shape(), pas = 0.6, amp = 0.12, zz3 = -L / 2; sh2.moveTo(-L / 2, 0);
        while (zz3 < L / 2) { sh2.lineTo(Math.min(L / 2, zz3 + pas * 0.25), amp); sh2.lineTo(Math.min(L / 2, zz3 + pas * 0.5), amp); sh2.lineTo(Math.min(L / 2, zz3 + pas * 0.75), 0); zz3 += pas * 0.75; }
        sh2.lineTo(L / 2, 0.012); zz3 = L / 2; var pts2 = sh2.getPoints(); var sh3 = new THREE.Shape(pts2.concat(pts2.slice().reverse().map(function (p) { return new THREE.Vector2(p.x, p.y + 0.012); })));
        var gP = new THREE.ExtrudeGeometry(sh3, {depth: Math.min(s.H, hMax) + 0.8, bevelEnabled: false}); gP.rotateX(-Math.PI / 2); gP.rotateY(Math.PI / 2);
        var palp = new THREE.Mesh(gP, mA); palp.position.set(0, -0.8, 0); ouv.add(ombre(palp));
      }
      // Buse de vidange
      if (s.buseD > 0 && phase >= 3) {
        var bu = new THREE.Mesh(new THREE.CylinderGeometry(s.buseD / 2, s.buseD / 2, bb + 0.4, 24, 1, true), mat({color: 0x2c2f33, side: THREE.DoubleSide, roughness: 0.5, clippingPlanes: plans}));
        bu.rotation.z = Math.PI / 2; bu.position.set(bb / 2, s.buseZ + s.buseD / 2, 0); ouv.add(bu);
      }
      // Bêche, radier / fosse en enrochement
      var av = R.aval[1];
      if (s.protectionAval && av && av.utile && phase >= 3) {
        var Lr = av.Lradier, rB = Math.max(0.12, Math.min(0.3, av.Dimpact / 3)), nbR = Math.round(Lr * B / (rB * rB * 3.2)), gR = bloc(rB, 3), iR = new THREE.InstancedMesh(gR, mat({color: 0x7d776d, roughness: 1, clippingPlanes: plans}), nbR), dR = new THREE.Object3D();
        for (var ir = 0; ir < nbR; ir++) { var xr = bb + r() * Lr, zr = -B / 2 + r() * B; dR.position.set(xr, fond(xr) - rB * 0.45, zr); dR.rotation.set(r() * 0.6, r() * 6, r() * 0.6); var sr = 0.75 + r() * 0.5; dR.scale.set(sr, sr * 0.55, sr); dR.updateMatrix(); iR.setMatrixAt(ir, dR.matrix); }
        ombre(iR); groupe.add(iR);
      }
      // Passe à poissons
      var po = R.poissons;
      if (s.passePrevue && !po.franchissable && po.nbBassins > 0 && phase >= 3) {
        var mPb = m2(TEX.beton(), [0.4, 0.4]), z0 = L / 2 + 0.15 + s.largeurBassin / 2, xb = bb;
        for (var ib = 0; ib < po.nbBassins; ib++) {
          var x1 = xb - (ib + 1) * (po.lgBassin + 0.15), radier = fond(x1) + cas.hav + ib * po.dh - s.tirantBassin + 0.0;
          var pb = new THREE.Group();
          var fondB = boite(po.lgBassin + 0.15, 0.15, s.largeurBassin + 0.3, mPb); fondB.position.set(x1 + po.lgBassin / 2, radier - 0.075, z0); pb.add(fondB);
          [-1, 1].forEach(function (sg) { var mur = boite(po.lgBassin + 0.15, s.tirantBassin + 0.4, 0.15, mPb); mur.position.set(x1 + po.lgBassin / 2, radier + (s.tirantBassin + 0.4) / 2, z0 + sg * (s.largeurBassin / 2 + 0.075)); pb.add(mur); });
          var cl = boite(0.15, s.tirantBassin + 0.3, s.largeurBassin * 0.75, mPb); cl.position.set(x1, radier + (s.tirantBassin + 0.3) / 2, z0 - s.largeurBassin * 0.125); pb.add(cl);
          var eb = new THREE.Mesh(new THREE.PlaneGeometry(po.lgBassin, s.largeurBassin), eauMat()); eb.rotation.x = -Math.PI / 2; eb.position.set(x1 + po.lgBassin / 2, radier + s.tirantBassin, z0); pb.add(eb);
          groupe.add(ombre(pb));
        }
      }

      /* Eau */
      function eauMat() {
        var n = TEX.eauNormale(); return new THREE.MeshStandardMaterial({color: opt.heure === 'nuit' ? 0x1b3550 : 0x2f6f8f, transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.15, normalMap: n, normalScale: new THREE.Vector2(0.45, 0.45), clippingPlanes: plans, side: THREE.DoubleSide});
      }
      var mE2 = eauMat(); anim.push(function (t) { mE2.normalMap.offset.set(t * 0.05, t * 0.02); });
      function bande(xs, ys, demiLarg) { // ruban d'eau suivant (x, y(x)), largeur fonction de la hauteur
        var g = new THREE.BufferGeometry(), v = [], uv = [], id = [], nzS = 8;
        for (var a2 = 0; a2 < xs.length; a2++) for (var b2 = 0; b2 <= nzS; b2++) { var zw = -demiLarg[a2] + 2 * demiLarg[a2] * b2 / nzS; v.push(xs[a2], ys[a2], zw); uv.push(xs[a2] / 4, zw / 4); }
        for (var a3 = 0; a3 < xs.length - 1; a3++) for (var b3 = 0; b3 < nzS; b3++) { var p0 = a3 * (nzS + 1) + b3, p1 = p0 + nzS + 1; id.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
        return new THREE.Mesh(g, mE2);
      }
      if (EXTRA.montage) { /* photomontage : l'ouvrage seul, posé sur la photo */ } else if (!sec) {
        var naturel = phase === 0;
        var xsU = [], ysU = [], lU = [], pts = ligne.pts;
        function hA(d) { if (naturel) return Math.max(0.03, cas.hn); if (!pts.length) return cas.Hup; if (d <= pts[0].d) return pts[0].h; for (var q3 = 1; q3 < pts.length; q3++) if (d <= pts[q3].d) { var A0 = pts[q3 - 1], A1 = pts[q3]; return A0.h + (A1.h - A0.h) * (d - A0.d) / (A1.d - A0.d); } return Math.max(cas.hn, pts[pts.length - 1].h); }
        var xFace = naturel ? bb + Ldn : (P ? xu(Math.min(cas.Hup, s.H)) : 0);
        for (var xi = 0; xi <= 80; xi++) { var x4 = -Lup + (xFace + Lup) * xi / 80, h4 = hA(Math.max(0, -x4)); xsU.push(x4); ysU.push(fond(Math.max(x4, -Lup)) + Math.max(0.02, h4) - (x4 > 0 ? 0 : 0)); lU.push(B / 2 + mB * Math.min(h4, hb) + 0.05); }
        if (!naturel) { for (var w4 = 0; w4 < xsU.length; w4++) if (xsU[w4] > 0) ysU[w4] = cas.Hup + fond(0) * 0; }
        groupe.add(bande(xsU, ysU, lU));
        nivA = function (x) { return fond(x) + Math.max(0.02, hA(Math.max(0, -x))); };
        if (!naturel) {
          var hav = Math.max(0.03, cas.hav), xsD = [], ysD = [], lD = [];
          for (var xj = 0; xj <= 40; xj++) { var x5 = bb + (Ldn) * xj / 40; xsD.push(x5); ysD.push(fond(x5) + hav); lD.push(B / 2 + mB * Math.min(hav, hb) + 0.05); }
          groupe.add(bande(xsD, ysD, lD));
          // lame déversante
          if (cas.hd > 0.003) {
            var x0 = P ? Math.min(s.aUp + s.bc, s.bb) : s.epMadrier + 0.02, v0 = Math.sqrt(9.81 * Math.max(0.005, cas.hd) * 0.67), yA = s.H + cas.hd * 0.6, g2 = new THREE.BufferGeometry(), V = [], U = [], ID = [], n3 = 24, lgN = (eB > 0 && cas.Hup < s.H) ? eB : L;
            var xsC = [], ysC = [];
            for (var it2 = 0; it2 <= n3; it2++) { var tt = it2 / n3 * Math.sqrt(2 * Math.max(0.05, yA - hav + 0.2) / 9.81), xx2 = x0 + v0 * tt, yy2 = yA - 4.905 * tt * tt; if (P && xx2 < xd(Math.max(0, yy2))) { var fr = Math.max(0, yy2); xx2 = Math.max(xx2, xd(fr) + 0.02); } xsC.push(xx2); ysC.push(Math.max(yy2, fond(xx2) + hav)); }
            // plan horizontal sur la crête
            xsC.unshift(P ? s.aUp : 0); ysC.unshift(s.H + cas.hd * 0.85);
            for (var a5 = 0; a5 < xsC.length; a5++) { V.push(xsC[a5], ysC[a5], -lgN / 2, xsC[a5], ysC[a5], lgN / 2); U.push(a5 / 6, 0, a5 / 6, lgN); }
            for (var a6 = 0; a6 < xsC.length - 1; a6++) { var q0 = 2 * a6; ID.push(q0, q0 + 2, q0 + 1, q0 + 1, q0 + 2, q0 + 3); }
            g2.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.setIndex(ID); g2.computeVertexNormals();
            var mL = new THREE.MeshStandardMaterial({color: 0xcfe6f2, transparent: true, opacity: 0.72, roughness: 0.2, normalMap: TEX.eauNormale(), side: THREE.DoubleSide, clippingPlanes: plans});
            groupe.add(new THREE.Mesh(g2, mL));
            // écume
            var nM = opt.qualite === 'basse' ? 150 : 500, gM = new THREE.BufferGeometry(), pM = new Float32Array(nM * 3), vit = [];
            var xi0 = xsC[xsC.length - 1];
            for (var im = 0; im < nM; im++) { pM[3 * im] = xi0 + r() * 2.5; pM[3 * im + 1] = fond(xi0) + hav + r() * 0.08; pM[3 * im + 2] = -lgN / 2 + r() * lgN; vit.push(0.3 + r() * 0.9); }
            gM.setAttribute('position', new THREE.BufferAttribute(pM, 3));
            mousses = new THREE.Points(gM, new THREE.PointsMaterial({color: 0xffffff, size: opt.qualite === 'haute' ? 0.07 : 0.09, transparent: true, opacity: 0.85, depthWrite: false}));
            groupe.add(mousses);
            anim.push(function (t, dt) { var a = mousses.geometry.attributes.position; for (var i = 0; i < nM; i++) { var x = a.getX(i) + vit[i] * dt; if (x > xi0 + 3) x = xi0 + r() * 0.3; a.setX(i, x); a.setY(i, fond(x) + hav + 0.02 + 0.05 * Math.abs(Math.sin(t * 3 + i))); } a.needsUpdate = true; });
          }
        }
      } else {
        // chantier à sec : batardeaux en big bags et dérivation par pompage
        var mS2 = m2(TEX.sac(), [1, 1]);
        [-5, bb + 4].forEach(function (xbat, ii) {
          for (var zb = -B / 2 - 0.3; zb < B / 2 + 0.3; zb += 1) { var sc2 = boite(0.95, 0.9, 0.95, mS2); sc2.position.set(xbat, fond(xbat) + 0.45, zb + 0.5); groupe.add(ombre(sc2)); }
          var hE = ii === 0 ? Math.max(0.1, R.cas[0].hn + 0.15) : Math.max(0.05, R.cas[0].hn);
          var xsB = [], ysB = [], lB = []; var xa = ii === 0 ? -Lup : xbat + 0.5, xbF = ii === 0 ? xbat - 0.5 : bb + Ldn;
          for (var q4 = 0; q4 <= 20; q4++) { var x6 = xa + (xbF - xa) * q4 / 20; xsB.push(x6); ysB.push(fond(x6) + hE); lB.push(B / 2 + mB * hE + 0.05); }
          groupe.add(bande(xsB, ysB, lB));
        });
        var tuyau = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-6, fond(-6) + 0.2, -B / 2 + 0.4), new THREE.Vector3(-5, hb + 0.2, -B / 2 - mB * hb - 0.6), new THREE.Vector3(bb + 4, hb + 0.2 - I * (bb + 4), -B / 2 - mB * hb - 0.6), new THREE.Vector3(bb + 5.5, fond(bb + 5.5) + 0.3, -B / 2 + 0.4)]), 60, 0.1, 10, false), mat({color: 0x2a6db5, roughness: 0.5}));
        groupe.add(ombre(tuyau));
        var pompe = boite(0.7, 0.5, 0.5, mat({color: 0xd14b1f, roughness: 0.6})); pompe.position.set(-5.5, hb + 0.25, -B / 2 - mB * hb - 1.2); groupe.add(ombre(pompe));
        if (phase === 2) { // tas de déblais
          var tas = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.0, 18), mat({color: 0x6e5236, roughness: 1})); tas.position.set(bb + 2, hb + 0.45 - I * (bb + 2), B / 2 + mB * hb + 2.5); groupe.add(ombre(tas));
        }
      }

      /* 2.2 : panneaux photo et modèle 3D importé */
      panneauxClic = [];
      if (!EXTRA.montage) { panneaux(haut); nuage(); }
      if (EXTRA.montage) { cible.set(bb / 2, s.H / 2, 0); return; }
      /* Décor */
      if (opt.decor) decor(r, fond, haut, B, mB, hb, Lup, Ldn, Wt, bb, cas, sec, s, nivA);
      if (opt.engins && phase >= 1 && phase <= 3) engins(r, haut, B, mB, hb, bb, s);
      personnes(r, haut, B, mB, hb, bb, s, phase);
      if (opt.efforts && phase >= 4 && P) efforts(s, cas, bb);
      if (opt.efforts && phase >= 4 && !P) efforts(s, cas, bb);
      if (opt.cotes && phase >= 3) cotes(s, cas, bb, L, haut);
      cible.set(bb / 2, s.H / 2, 0);
    }

    function panneaux(haut) {
      (EXTRA.panneaux || []).forEach(function (p) {
        if (!p.pos || !p.url) return;
        var g = new THREE.Group(), y0 = haut(p.pos.x, p.pos.z), ratio = (p.h && p.l) ? p.h / p.l : 0.75, Lp = 1.6, Hp = Lp * ratio;
        var poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), mat({color: 0x6b4f33, roughness: 0.9})); poteau.position.y = 0.65; g.add(poteau);
        var t = chargeur.load(p.url); t.encoding = THREE.sRGBEncoding;
        var cadre = boite(Lp + 0.08, Hp + 0.08, 0.03, mat({color: 0xf4f4f0, roughness: 0.6})); cadre.position.y = 1.3 + Hp / 2; g.add(cadre);
        var ph = new THREE.Mesh(new THREE.PlaneGeometry(Lp, Hp), new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, toneMapped: false})); ph.position.set(0, 1.3 + Hp / 2, 0.02); g.add(ph);
        ph.userData.photo = p.id; cadre.userData.photo = p.id; panneauxClic.push(ph, cadre);
        // la photo regarde vers l'opérateur : on la voit en regardant dans la même direction que lui
        var dir = (p.dir || 0) * Math.PI / 180; g.rotation.y = Math.atan2(-Math.cos(dir), -Math.sin(dir));
        g.position.set(p.pos.x, y0, p.pos.z);
        var et = etiquette(p.titre || 'Photo', '#1F7A52', 0.24); if (et) { et.position.set(0, 1.3 + Hp + 0.25, 0); g.add(et); }
        groupe.add(ombre(g));
      });
    }
    function nuage() {
      var n = EXTRA.nuage; if (!n || !n.n) return;
      var g = new THREE.BufferGeometry(), P = new Float32Array(n.n * 3), Cc = new Float32Array(n.n * 3), e = {y0: Infinity, y1: -Infinity};
      for (var i = 0; i < n.n; i++) { if (n.y[i] < e.y0) e.y0 = n.y[i]; if (n.y[i] > e.y1) e.y1 = n.y[i]; }
      var c = new THREE.Color();
      for (var j = 0; j < n.n; j++) {
        P[3 * j] = n.x[j]; P[3 * j + 1] = n.y[j] + 0.01; P[3 * j + 2] = n.z[j];
        if (n.rgb) { Cc[3 * j] = n.rgb[3 * j]; Cc[3 * j + 1] = n.rgb[3 * j + 1]; Cc[3 * j + 2] = n.rgb[3 * j + 2]; }
        else { c.setHSL(0.6 - 0.6 * (n.y[j] - e.y0) / ((e.y1 - e.y0) || 1), 0.7, 0.5); Cc[3 * j] = c.r; Cc[3 * j + 1] = c.g; Cc[3 * j + 2] = c.b; }
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
      groupe.add(new THREE.Points(g, new THREE.PointsMaterial({size: EXTRA.taillePoint || 0.07, vertexColors: true})));
    }

    function decor(r, fond, haut, B, mB, hb, Lup, Ldn, Wt, bb, cas, sec, s, nivA) {
      var q = opt.qualite, cs = COUL_SAISON[opt.saison] || COUL_SAISON.ete, hiver = opt.saison === 'hiver';
      // Arbres
      var nA = q === 'basse' ? 14 : q === 'haute' ? 42 : 26, mTr = mat({map: TEX.ecorce(), roughness: 1});
      var feuilles = [mat({color: cs[0], roughness: 0.9, flatShading: true}), mat({color: cs[1], roughness: 0.9, flatShading: true}), mat({color: new THREE.Color(cs[0]).offsetHSL(0.03, 0, -0.06), roughness: 0.9, flatShading: true})];
      for (var i = 0; i < nA; i++) {
        var cote = r() < 0.5 ? -1 : 1, z = cote * (B / 2 + mB * hb + 1.5 + r() * (Wt / 2 - B / 2 - mB * hb - 3)), x = -Lup + 2 + r() * (Lup + Ldn - 4);
        if (Math.abs(x - bb / 2) < 6 && Math.abs(z) < B / 2 + mB * hb + 4) continue;
        var arbre = new THREE.Group(), hT = 3 + r() * 5, saule = r() < 0.35;
        var tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.1 + r() * 0.08, 0.2 + r() * 0.12, hT, 8), mTr); tronc.position.y = hT / 2; arbre.add(tronc);
        if (!hiver) {
          var nb = saule ? 7 : 4 + Math.floor(r() * 4);
          for (var k = 0; k < nb; k++) {
            var g = new THREE.IcosahedronGeometry((saule ? 1.0 : 1.2) + r() * 0.9, 1), p = g.attributes.position;
            for (var v = 0; v < p.count; v++) { var f = 0.85 + r() * 0.3; p.setXYZ(v, p.getX(v) * f, p.getY(v) * f * (saule ? 1.3 : 1), p.getZ(v) * f); }
            g.computeVertexNormals();
            var bo = new THREE.Mesh(g, feuilles[k % 3]); bo.position.set((r() - 0.5) * 2, hT + (r() - 0.3) * 1.6 - (saule ? 0.8 : 0), (r() - 0.5) * 2); arbre.add(bo);
          }
        } else {
          for (var kb = 0; kb < 5; kb++) { var br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 1.6 + r(), 5), mTr); br.position.set(0, hT - 0.4 + r() * 0.6, 0); br.rotation.set((r() - 0.5) * 1.6, r() * 6, (r() - 0.5) * 1.6); br.translateY(0.7); arbre.add(br); }
        }
        arbre.position.set(x, haut(x, z) - 0.05, z); arbre.rotation.y = r() * 6; var sc = 0.8 + r() * 0.5; arbre.scale.set(sc, sc, sc);
        groupe.add(ombre(arbre));
      }
      // Roseaux et hélophytes le long de l'eau
      var nR = q === 'basse' ? 250 : q === 'haute' ? 1600 : 800, gR = new THREE.ConeGeometry(0.025, 1, 4); gR.translate(0, 0.5, 0);
      var iR = new THREE.InstancedMesh(gR, mat({color: hiver ? 0xb59f73 : opt.saison === 'automne' ? 0xa48a45 : 0x6f9a3e, roughness: 0.9}), nR), d = new THREE.Object3D(), c = 0;
      for (var j = 0; j < nR; j++) {
        var cote2 = r() < 0.5 ? -1 : 1, x2 = -Lup + r() * (Lup + Ldn); if (x2 > -2 && x2 < bb + 2) continue;
        var z2 = cote2 * (B / 2 - 0.1 + r() * (mB * hb * 0.8 + 0.4));
        d.position.set(x2, haut(x2, z2), z2); d.rotation.set((r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25); var hh = 0.6 + r() * 1.2; d.scale.set(1, hh, 1); d.updateMatrix(); iR.setMatrixAt(c++, d.matrix);
      }
      iR.count = c; groupe.add(ombre(iR, true, false));
      // Touffes d'herbe
      if (q !== 'basse') {
        var nH = q === 'haute' ? 2500 : 1200, gH = new THREE.ConeGeometry(0.06, 0.25, 3); gH.translate(0, 0.12, 0);
        var iH = new THREE.InstancedMesh(gH, mat({color: cs[1], roughness: 1}), nH), cH = 0;
        for (var h = 0; h < nH; h++) { var x3 = -Lup + r() * (Lup + Ldn), z3 = (r() < 0.5 ? -1 : 1) * (B / 2 + mB * hb + r() * (Wt / 2 - B / 2 - mB * hb)); d.position.set(x3, haut(x3, z3), z3); d.rotation.set(0, r() * 6, 0); var s3 = 0.6 + r(); d.scale.set(s3, s3, s3); d.updateMatrix(); iH.setMatrixAt(cH++, d.matrix); }
        groupe.add(iH);
      }
      // Rochers
      var nRo = q === 'basse' ? 12 : 30, iRo = new THREE.InstancedMesh(bloc(0.35, 11), mat({color: 0x8a8378, roughness: 1, flatShading: true}), nRo);
      for (var k2 = 0; k2 < nRo; k2++) { var x4 = -Lup + r() * (Lup + Ldn); if (x4 > -1.5 && x4 < bb + 1.5) x4 += 5; var z4 = (r() - 0.5) * (B + 2 * mB * hb + 6); d.position.set(x4, haut(x4, z4) - 0.08, z4); d.rotation.set(r(), r() * 6, r()); var s4 = 0.5 + r() * 1.3; d.scale.set(s4, s4 * 0.7, s4); d.updateMatrix(); iRo.setMatrixAt(k2, d.matrix); }
      groupe.add(ombre(iRo));
      // Animaux : héron à l'aval, canards à l'amont
      if (!sec && nivA) {
        var heron = new THREE.Group(), mGr = mat({color: 0x8d949b, roughness: 0.8}), mBl = mat({color: 0xe8e8e4, roughness: 0.8}), mJa = mat({color: 0xd6a238});
        var corps = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mGr); corps.scale.set(1.5, 0.9, 0.8); corps.position.y = 0.75; heron.add(corps);
        var cou = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6), mBl); cou.position.set(0.25, 1.0, 0); cou.rotation.z = -0.5; heron.add(cou);
        var tete = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mBl); tete.position.set(0.38, 1.22, 0); heron.add(tete);
        var bec = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.22, 5), mJa); bec.rotation.z = -Math.PI / 2; bec.position.set(0.52, 1.2, 0); heron.add(bec);
        [-0.06, 0.06].forEach(function (zz) { var pa = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 4), mJa); pa.position.set(0, 0.33, zz); heron.add(pa); });
        var xh = bb + 7; heron.position.set(xh, haut(xh, B / 2 - 0.4) + Math.max(0, cas.hav * 0.5), B / 2 - 0.4); heron.rotation.y = 2.4; groupe.add(ombre(heron));
        for (var cn = 0; cn < 3; cn++) (function (cn) {
          var ca = new THREE.Group(), mC = mat({color: cn === 0 ? 0x2f5d3a : 0x8a6a48, roughness: 0.7});
          var co = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mC); co.scale.set(1.5, 0.8, 1); ca.add(co);
          var te = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat({color: cn === 0 ? 0x1f6b3a : 0x7a5a38})); te.position.set(0.18, 0.12, 0); ca.add(te);
          var be = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.05), mJa); be.position.set(0.28, 0.1, 0); ca.add(be);
          var xc = -8 - cn * 1.2, zc = (cn - 1) * 0.6;
          groupe.add(ombre(ca));
          anim.push(function (t) { var xx = xc + Math.sin(t * 0.2 + cn) * 1.5; ca.position.set(xx, nivA(xx) + 0.03 + Math.sin(t * 2 + cn) * 0.015, zc + Math.cos(t * 0.25 + cn) * 0.4); ca.rotation.y = Math.PI + Math.cos(t * 0.2 + cn) * 0.6; });
        })(cn);
      }
    }
    function personnes(r, haut, B, mB, hb, bb, s, phase) {
      var gilet = mat({color: 0xf27a1d, roughness: 0.7, emissive: 0x220a00}), peau = mat({color: 0xe0b18f}), jean = mat({color: 0x2f3b55}), casque = mat({color: phase >= 1 && phase <= 3 ? 0xf4d21f : 0xf6f6f6, roughness: 0.4}), bande = mat({color: 0xe8ffe0, emissive: 0x334433});
      var places = [[bb + 1.2, B / 2 + mB * hb + 1.2, -2.2], [-1.5, -(B / 2 + mB * hb + 1.4), 0.6]];
      if (phase >= 1 && phase <= 3) places.push([bb / 2, 0.8, 0], [bb / 2 + 1, -0.6, 1.6]);
      places.forEach(function (pl, i) {
        var p = new THREE.Group();
        [-0.09, 0.09].forEach(function (z) { var j = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.85, 8), jean); j.position.set(0, 0.43, z); p.add(j); });
        var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.62, 10), gilet); tr.position.y = 1.17; p.add(tr);
        var bd = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.05, 10), bande); bd.position.y = 1.05; p.add(bd);
        [-0.22, 0.22].forEach(function (z) { var b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.6, 6), gilet); b.position.set(0.02, 1.15, z); b.rotation.x = z > 0 ? 0.15 : -0.15; p.add(b); });
        var t = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), peau); t.position.y = 1.6; p.add(t);
        var c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, 6.3, 0, 1.6), casque); c.position.y = 1.63; p.add(c);
        if (i === 0) { var mire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2, 0.06), mat({color: 0xf5f5f0})); mire.position.set(0.35, 1.0, 0); p.add(mire); }
        p.position.set(pl[0], haut(pl[0], pl[1]), pl[1]); p.rotation.y = pl[2]; groupe.add(ombre(p));
      });
    }
    function engins(r, haut, B, mB, hb, bb, s) {
      var jaune = mat({color: 0xf2b705, roughness: 0.5, metalness: 0.2}), noir = mat({color: 0x222222, roughness: 0.8}), vitre = mat({color: 0x203040, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.7});
      var pelle = new THREE.Group(), z0 = -(B / 2 + mB * hb + 2.4), x0 = -2.5;
      [-0.55, 0.55].forEach(function (z) { var ch = boite(1.9, 0.35, 0.35, noir); ch.position.set(0, 0.18, z); pelle.add(ch); });
      var tour = boite(1.5, 0.6, 1.3, jaune); tour.position.set(-0.1, 0.7, 0); pelle.add(tour);
      var cab = boite(0.8, 0.9, 0.8, jaune); cab.position.set(-0.3, 1.45, -0.2); pelle.add(cab);
      var vi = boite(0.82, 0.55, 0.6, vitre); vi.position.set(-0.3, 1.55, -0.2); pelle.add(vi);
      var bras = new THREE.Group(); bras.position.set(0.5, 1.0, 0.25);
      var f1 = boite(1.7, 0.18, 0.16, jaune); f1.position.set(0.8, 0.35, 0); f1.rotation.z = 0.45; bras.add(f1);
      var f2 = boite(1.2, 0.14, 0.14, jaune); f2.position.set(1.9, 0.25, 0); f2.rotation.z = -0.9; bras.add(f2);
      var gd = boite(0.45, 0.35, 0.5, noir); gd.position.set(2.25, -0.25, 0); bras.add(gd);
      pelle.add(bras); pelle.rotation.y = Math.PI / 2 + 0.4; pelle.position.set(x0, haut(x0, z0), z0); groupe.add(ombre(pelle));
      var orange = mat({color: 0xe0641b, roughness: 0.6}), dumper = new THREE.Group(), x1 = bb + 3.5, z1 = B / 2 + mB * hb + 3;
      var ch2 = boite(2.0, 0.4, 1.1, orange); ch2.position.y = 0.6; dumper.add(ch2);
      var benne = boite(1.1, 0.6, 1.2, orange); benne.position.set(0.45, 1.05, 0); benne.rotation.z = 0.1; dumper.add(benne);
      [[-0.65, 0.55], [-0.65, -0.55], [0.6, 0.55], [0.6, -0.55]].forEach(function (p) { var rd = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 16), noir); rd.rotation.x = Math.PI / 2; rd.position.set(p[0], 0.33, p[1]); dumper.add(rd); });
      var arc = boite(0.08, 0.8, 0.9, noir); arc.position.set(-0.55, 1.2, 0); dumper.add(arc);
      dumper.position.set(x1, haut(x1, z1), z1); dumper.rotation.y = 0.3; groupe.add(ombre(dumper));
    }
    function fleche(dir, orig, lg, coul, texte) {
      var a = new THREE.ArrowHelper(dir.clone().normalize(), orig, lg, coul, Math.min(0.35, lg * 0.3), Math.min(0.2, lg * 0.18));
      a.line.material.linewidth = 3; a.cone.material.depthTest = false; a.line.material.depthTest = false; a.renderOrder = 9; groupe.add(a);
      if (texte) { var e = etiquette(texte, '#' + new THREE.Color(coul).getHexString(), 0.32); e.position.copy(orig).add(dir.clone().normalize().multiplyScalar(-0.3)).add(new THREE.Vector3(0, 0.35, 0)); groupe.add(e); }
    }
    function efforts(s, r, bb) {
      var k = 1.2 / Math.max(5, r.Feau);
      fleche(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.2 - Math.max(0.6, r.Feau * k * 3), r.zEau, 0), Math.max(0.6, r.Feau * k * 3), 0xc2571a, 'Poussée ' + F().fmt(r.Feau, 1) + ' kN');
      if (r.Faval > 0.1) fleche(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(bb + 0.3 + Math.max(0.4, r.Faval * k * 3), r.zAval, 0), Math.max(0.4, r.Faval * k * 3), 0x2f75b5, 'Aval ' + F().fmt(r.Faval, 1) + ' kN');
      if (r.W) { var sec = F().section(s); fleche(new THREE.Vector3(0, -1, 0), new THREE.Vector3(sec.xg, s.H + 1.0, -s.L / 2 - 0.3), 1.0, 0x1f7a52, 'Poids ' + F().fmt(r.W, 0) + ' kN'); }
      if (r.U > 0.1) for (var i = 0; i <= 4; i++) { var x = s.bb * i / 4, p = r.p1 + (r.p2 - r.p1) * i / 4, lg = Math.max(0.15, p / Math.max(1, r.p1) * 0.7); fleche(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, -0.05 - lg, -s.L / 2 - 0.3), lg, 0x6a45a8, i === 2 ? 'Sous-pression ' + F().fmt(r.U, 1) + ' kN' : null); }
    }
    function cotes(s, r, bb, L, haut) {
      var e1 = etiquette('H = ' + F().fmt(s.H, 2) + ' m', '#B83A2E', 0.3); e1.position.set(-0.4, s.H / 2, L / 2 + 0.4); groupe.add(e1);
      var e2 = etiquette('L = ' + F().fmt(L, 2) + ' m', '#B83A2E', 0.3); e2.position.set(bb / 2, s.H + 0.55, 0); groupe.add(e2);
      if (R.type.famille === 'poids') { var e3 = etiquette('Base ' + F().fmt(s.bb, 2) + ' m', '#B83A2E', 0.3); e3.position.set(bb / 2, -0.25, L / 2 + 0.6); groupe.add(e3); }
      var e4 = etiquette('Eau amont ' + F().fmt(r.Hup, 2) + ' m', '#2F75B5', 0.3); e4.position.set(-3, r.Hup + 0.4, 0); groupe.add(e4);
      var mL = new THREE.LineBasicMaterial({color: 0xB83A2E, depthTest: false});
      [[[-0.4, 0, L / 2 + 0.4], [-0.4, s.H, L / 2 + 0.4]], [[0, s.H + 0.3, -L / 2], [0, s.H + 0.3, L / 2]]].forEach(function (seg) { var g = new THREE.BufferGeometry().setFromPoints(seg.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })); var l = new THREE.Line(g, mL); l.renderOrder = 9; groupe.add(l); });
    }
    function F() { return racine.FDR; }

    /* ---------- Caméra orbitale ---------- */
    function placerCamera() {
      var x = cible.x + sph.r * Math.sin(sph.ph) * Math.cos(sph.th), y = cible.y + sph.r * Math.cos(sph.ph), z = cible.z + sph.r * Math.sin(sph.ph) * Math.sin(sph.th);
      camera.position.set(x, Math.max(y, cible.y - 2), z); camera.lookAt(cible);
    }
    var VUES = {'3d': {r: 13, th: 0.75, ph: 1.08}, amont: {r: 12, th: Math.PI, ph: 1.25}, aval: {r: 12, th: 0.0001, ph: 1.25}, dessus: {r: 16, th: 0.0001, ph: 0.06}, cote: {r: 12, th: Math.PI / 2, ph: 1.45}, pieton: {r: 7, th: 0.5, ph: 1.42}};
    var tween = null;
    function vue(nom) { var v = VUES[nom] || VUES['3d']; var d = {r: sph.r, th: sph.th, ph: sph.ph}, t0 = performance.now(); tween = function (t) { var k = Math.min(1, (t - t0) / 700), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; sph.r = d.r + (v.r - d.r) * e; sph.th = d.th + (v.th - d.th) * e; sph.ph = d.ph + (v.ph - d.ph) * e; if (k >= 1) tween = null; }; }
    var el = renderer.domElement, glisse = null, pinch = null;
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) { el.setPointerCapture(e.pointerId); glisse = {x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey}; tween = null; });
    el.addEventListener('pointermove', function (e) {
      if (!glisse) return; var dx = e.clientX - glisse.x, dy = e.clientY - glisse.y; glisse.x = e.clientX; glisse.y = e.clientY;
      if (glisse.pan) { var dir = new THREE.Vector3(); camera.getWorldDirection(dir); var droite = new THREE.Vector3().crossVectors(dir, camera.up).normalize(); var k = sph.r * 0.0016; cible.addScaledVector(droite, -dx * k); cible.y += dy * k; }
      else { sph.th += dx * 0.006; sph.ph = Math.max(0.05, Math.min(1.55, sph.ph - dy * 0.005)); }
    });
    var depart = null, rayon = new THREE.Raycaster();
    el.addEventListener('pointerdown', function (e) { depart = {x: e.clientX, y: e.clientY}; });
    el.addEventListener('pointerup', function (e) {
      glisse = null;
      if (!depart || !panneauxClic.length || typeof opt.surPanneau !== 'function') return;
      if (Math.abs(e.clientX - depart.x) + Math.abs(e.clientY - depart.y) > 5) return;
      var b = el.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
      rayon.setFromCamera(v, camera); var hit = rayon.intersectObjects(panneauxClic, false)[0];
      if (hit) opt.surPanneau(hit.object.userData.photo);
    });
    el.addEventListener('wheel', function (e) { e.preventDefault(); sph.r = Math.max(2, Math.min(90, sph.r * (1 + Math.sign(e.deltaY) * 0.1))); }, {passive: false});
    el.addEventListener('touchstart', function (e) { if (e.touches.length === 2) { glisse = null; var dx = e.touches[0].clientX - e.touches[1].clientX, dy = e.touches[0].clientY - e.touches[1].clientY; pinch = {d: Math.sqrt(dx * dx + dy * dy), r: sph.r}; } }, {passive: true});
    el.addEventListener('touchmove', function (e) { if (pinch && e.touches.length === 2) { var dx = e.touches[0].clientX - e.touches[1].clientX, dy = e.touches[0].clientY - e.touches[1].clientY; sph.r = Math.max(2, Math.min(90, pinch.r * pinch.d / Math.max(10, Math.sqrt(dx * dx + dy * dy)))); } }, {passive: true});
    el.addEventListener('touchend', function () { pinch = null; });

    /* ---------- Boucle d'affichage ---------- */
    function taille() { var w = conteneur.clientWidth || 800, h = conteneur.clientHeight || 500; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(taille) : null; if (ro) ro.observe(conteneur);
    var io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (l) { enVue = l[0].isIntersecting; }) : null; if (io) io.observe(conteneur);
    var dernier = performance.now(), tourAuto = null;
    function boucle(t) {
      if (arret) return;
      requestAnimationFrame(boucle);
      var dt = Math.min(0.1, (t - dernier) / 1000); dernier = t;
      if (!enVue || document.hidden) return;
      temps += dt;
      if (tween) tween(t);
      if (tourAuto) tourAuto(dt);
      if (opt.coupe) { plan.constant = Math.sin(temps * 0.4) * (R ? R.s.L / 2 : 1); }
      anim.forEach(function (f) { f(temps, dt); });
      placerCamera(); renderer.render(scene, camera);
    }
    appliquerQualite(); ambiance(); taille(); vue('3d'); sph.r = 13; requestAnimationFrame(boucle);

    return {
      maj: function (res, o, extra) { R = res; if (o) Object.assign(opt, o); if (extra) EXTRA = extra; appliquerQualite(); ambiance(); construire(); },
      extra: function (x) { EXTRA = x || {}; construire(); },
      /* Photomontage : rendu de l'ouvrage seul vu depuis l'appareil photo (fond transparent) */
      montage: function (cam, w, h) {
        var ancien = EXTRA, vis = ciel.visible, fog = scene.fog, pr = renderer.getPixelRatio();
        EXTRA = Object.assign({}, EXTRA, {montage: true}); construire(); scene.fog = null;
        var c2 = new THREE.PerspectiveCamera(cam.fov, w / h, 0.05, 600);
        c2.position.set(cam.position[0], cam.position[1], cam.position[2]);
        var M = new THREE.Matrix4().makeBasis(new THREE.Vector3(cam.base[0][0], cam.base[1][0], cam.base[2][0]), new THREE.Vector3(cam.base[0][1], cam.base[1][1], cam.base[2][1]), new THREE.Vector3(cam.base[0][2], cam.base[1][2], cam.base[2][2]));
        c2.quaternion.setFromRotationMatrix(M); c2.updateMatrixWorld(true);
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x000000, 0);
        anim.forEach(function (f) { f(temps, 0); }); renderer.render(scene, c2);
        var url = renderer.domElement.toDataURL('image/png');
        EXTRA = ancien; construire(); scene.fog = fog; ciel.visible = vis; renderer.setPixelRatio(pr); taille();
        return url;
      },
      option: function (k, v) { opt[k] = v; if (k === 'qualite') appliquerQualite(); if (k === 'heure') ambiance(); if (k === 'coupe') plan.constant = 0; construire(); },
      options: function () { return Object.assign({}, opt); },
      vue: vue,
      image: function (facteur) {
        facteur = facteur || 2; var w = conteneur.clientWidth || 800, h = conteneur.clientHeight || 500, pr = renderer.getPixelRatio();
        renderer.setPixelRatio(1); renderer.setSize(w * facteur, h * facteur, false); placerCamera(); renderer.render(scene, camera);
        var url = renderer.domElement.toDataURL('image/png');
        renderer.setPixelRatio(pr); taille(); return url;
      },
      video: function (secondes, fini) {
        if (!renderer.domElement.captureStream || typeof MediaRecorder === 'undefined') { fini(null, 'L’enregistrement vidéo n’est pas disponible ici.'); return; }
        var flux = renderer.domElement.captureStream(30), morceaux = [], rec;
        try { rec = new MediaRecorder(flux, {mimeType: 'video/webm;codecs=vp9'}); } catch (e) { try { rec = new MediaRecorder(flux); } catch (e2) { fini(null, 'Format vidéo non pris en charge.'); return; } }
        rec.ondataavailable = function (e) { if (e.data.size) morceaux.push(e.data); };
        rec.onstop = function () { tourAuto = null; fini(new Blob(morceaux, {type: 'video/webm'})); };
        var vitesse = 2 * Math.PI / secondes; tourAuto = function (dt) { sph.th += vitesse * dt; };
        rec.start(); setTimeout(function () { rec.stop(); }, secondes * 1000);
      },
      detruire: function () { arret = true; if (ro) ro.disconnect(); if (io) io.disconnect(); renderer.dispose(); conteneur.innerHTML = ''; }
    };
  }

  racine.FDR_3D = {creer: creer, disponible: function () { return !!racine.THREE; }};
})(typeof window !== 'undefined' ? window : globalThis);
