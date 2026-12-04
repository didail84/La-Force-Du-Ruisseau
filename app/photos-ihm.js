/* =====================================================================
 *  La Force du Ruisseau 2.2 — interface « Photos du site »
 *  Photothèque par étude, plan des prises de vue, atelier de mesure
 *  (étalon, rectangle, mesures, profil en travers, niveau d'eau, calage),
 *  photomontage, modèle 3D importé (OBJ/PLY), suivi dans le temps,
 *  lecture des photos par l'IA, sauvegarde complète .zip.
 *  Utilise les fonctions communes de index.html (D, IHM, esc, fmt, toast…).
 * ===================================================================== */
window.FDR_PHOTOS_IHM_MODULE = function (G) {
  'use strict';
  var P = window.FDR_PHOTOS;
  /* fonctions communes fournies par index.html */
  var esc = G.esc, fmt = G.fmt, toast = G.toast, voile = G.voile, confirmer = G.confirmer, sauver = G.sauver, aller = G.aller, etude = G.etude, scenario = G.scenario, resultat = G.resultat,
    carte2 = G.carte2, imprimer = G.imprimer, telecharger = G.telecharger, uid = G.uid, aujourd = G.aujourd, ouvrirDetail = G.ouvrirDetail, fermerDetail = G.fermerDetail,
    $ = G.$, $$ = G.$$, F = G.F, DESK = G.DESK, REDUIT = G.REDUIT, VERSION = G.VERSION;
  var MEM = {}, URLS = {}, NUAGES = {}; // page Claude : photos gardées en mémoire ; URLs des photos chargées ; nuages par étude
  var PH = {onglet: 'galerie', photo: null, mode: 'etalon', etape: '', q: '', sel: [], cmp: [null, null], cmpPos: 50, alignNuage: {vertical: 'z', echelle: 1, rotation: 0, auto: true}};
  window.FDR_PHOTOS_ETAT = PH;
  var ONGLETS = [['galerie', 'Photothèque'], ['carte', 'Plan des prises de vue'], ['atelier', 'Mesurer et tracer'], ['montage', 'Photomontage'], ['nuage', 'Modèle 3D importé'], ['suivi', 'Suivi et visites']];
  var EXEMPLES = [
    ['IMG_0073', 'Vue d’ensemble depuis le replat : ravine boisée, bord de berge et tas de bois à droite'],
    ['IMG_0074', 'Berge couverte de mimosas, bloc sombre dans le lit'],
    ['IMG_0075', 'Petite chute sur dalle rocheuse et vasque, touffes de laîche'],
    ['IMG_0076', 'Lit vers l’amont : tronc couché en travers (embâcle), berge gauche à nu'],
    ['IMG_0077', 'Pied de berge rocheux, laîches et mimosas'],
    ['IMG_0078', 'Berge haute effondrée : terre et cailloux à nu, quasi verticale'],
    ['IMG_0079', 'Rive gauche : souche, blocs et broussailles denses'],
    ['IMG_0081', 'Lit à gros blocs, berge droite raide en terre'],
    ['IMG_0080', 'Même endroit, plus près : berge droite érodée, pied affouillé']
  ];

  /* ---------------- Données ---------------- */
  function E() { var e = etude(); if (!e) return null; if (!e.photos) e.photos = []; if (!e.profils) e.profils = []; if (!e.visites) e.visites = []; return e; }
  function trouver(id) { var e = E(); return e ? e.photos.find(function (p) { return p.id === id; }) : null; }
  function urlSync(p) { return p ? (p.src || URLS[p.id] || p.mini || '') : ''; }
  function urlPhoto(p) {
    if (!p) return Promise.resolve('');
    if (p.src) return Promise.resolve(p.src);
    if (URLS[p.id]) return Promise.resolve(URLS[p.id]);
    if (MEM[p.id]) { URLS[p.id] = URL.createObjectURL(MEM[p.id]); return Promise.resolve(URLS[p.id]); }
    if (DESK && DESK.photoLire) return DESK.photoLire(p.id).then(function (u8) { if (!u8) return p.mini || ''; URLS[p.id] = URL.createObjectURL(new Blob([u8], {type: 'image/jpeg'})); return URLS[p.id]; });
    return Promise.resolve(p.mini || '');
  }
  function octetsPhoto(p) {
    if (MEM[p.id]) return MEM[p.id].arrayBuffer().then(function (b) { return new Uint8Array(b); });
    if (DESK && DESK.photoLire && !p.src) return DESK.photoLire(p.id);
    return urlPhoto(p).then(function (u) { return u ? fetch(u).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }) : null; });
  }
  function charger(url) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('image illisible')); }; i.src = url; }); }
  function versCanvas(img, max) { var k = Math.min(1, max / Math.max(img.width || img.naturalWidth, img.height || img.naturalHeight)), w = Math.round((img.width || img.naturalWidth) * k), h = Math.round((img.height || img.naturalHeight) * k), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); return c; }
  function canvasBlob(c, q) { return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', q || 0.88); }); }
  function enregistrerOctets(id, blob) {
    if (DESK && DESK.photoEcrire) return blob.arrayBuffer().then(function (b) { return DESK.photoEcrire(id, new Uint8Array(b)); });
    MEM[id] = blob; return Promise.resolve(true);
  }
  function nouvellePhoto(o) {
    return Object.assign({id: 'ph-' + uid(), nom: '', legende: '', etape: 'initial', date: aujourd(), tags: [], l: 0, h: 0, focale35: null, gps: null, direction: null, pos: null, dir: 0,
      mesures: {etalon: null, rect: null, segments: [], profil: [], eau: [], calage: [], pk: 0}, choix: {note: false, plans: false, devis: false, texture: false}, ia: null, mini: ''}, o || {});
  }
  /* Import de fichiers JPEG/PNG (glisser-déposer ou bouton) */
  function importer(fichiers, fin) {
    var e = E(); if (!e) return toast('Ouvre d’abord une étude.');
    var liste = Array.prototype.slice.call(fichiers).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic)$/i.test(f.name); });
    if (!liste.length) return toast('Aucune image dans la sélection.');
    var n = 0; toast('Import de ' + liste.length + ' photo(s)…');
    liste.reduce(function (pr, f) {
      return pr.then(function () { return f.arrayBuffer(); }).then(function (buf) {
        var ex = P.lireExif(buf), blob = new Blob([buf], {type: f.type || 'image/jpeg'});
        var bm = typeof createImageBitmap === 'function' ? createImageBitmap(blob, {imageOrientation: 'from-image'}) : charger(URL.createObjectURL(blob));
        return bm.then(function (img) {
          var grand = versCanvas(img, 2400), mini = versCanvas(img, 320);
          var p = nouvellePhoto({nom: f.name.replace(/\.[^.]+$/, ''), date: ex.date ? ex.date.slice(0, 10) : (f.lastModified ? new Date(f.lastModified).toISOString().slice(0, 10) : aujourd()), heure: ex.date ? ex.date.slice(11, 16) : '',
            l: grand.width, h: grand.height, focale35: ex.focale35 || null, appareil: (ex.marque + ' ' + ex.modele).trim(), gps: ex.gps, direction: ex.direction, mini: mini.toDataURL('image/jpeg', 0.72)});
          return canvasBlob(grand, 0.88).then(function (b) { return enregistrerOctets(p.id, b).then(function () { if (!DESK) URLS[p.id] = URL.createObjectURL(b); e.photos.push(p); n++; }); });
        });
      }).catch(function (er) { toast('« ' + f.name + ' » : ' + er.message); if (window.Qualite) Qualite.noterErreur('Import photo : ' + er.message, 'photos'); });
    }, Promise.resolve()).then(function () { sauver(); toast(n + ' photo(s) ajoutée(s)' + (REDUIT ? ' — page Claude : elles disparaîtront à la fermeture (seules les miniatures restent).' : '.')); if (fin) fin(); });
  }
  function exemples(e) {
    e = e || E(); if (!e) return;
    EXEMPLES.forEach(function (x) {
      if (e.photos.some(function (p) { return p.src === 'exemple-photos/' + x[0] + '.jpg'; })) return;
      e.photos.push(nouvellePhoto({nom: x[0], legende: x[1], src: 'exemple-photos/' + x[0] + '.jpg', mini: 'exemple-photos/' + x[0] + '.jpg', l: 1024, h: 768, date: '2026-12-03', etape: 'initial',
        tags: /mimosa/i.test(x[1]) ? ['mimosa'] : /effondr|érod|nu/.test(x[1]) ? ['érosion'] : /embâcle/.test(x[1]) ? ['embâcle'] : [], legendeProposee: true}));
    });
  }
  window.FDR_PHOTOS_EXEMPLES = exemples;

  /* ---------------- Rubrique ---------------- */
  window.vuePhotos = function (c) {
    var e = E(); if (!e) { c.innerHTML = '<div class="vide">Ouvre d’abord une étude.</div>'; return; }
    var h = '<div class="carte" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;margin-bottom:10px">' + ONGLETS.map(function (o) { return '<button class="btn s' + (PH.onglet === o[0] ? ' p' : '') + '" data-po="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
      '<span style="flex:1"></span><span class="sous">' + e.photos.length + ' photo(s) · ' + esc(e.nom) + '</span></div><div id="ph-z"></div>';
    c.innerHTML = h; c.oninput = null; c.onchange = null;
    c.onclick = function (ev) { var b = ev.target.closest('[data-po]'); if (b) { PH.onglet = b.dataset.po; window.vuePhotos(c); } };
    var z = $('#ph-z', c);
    try { ({galerie: galerie, carte: carte, atelier: atelier, montage: montage, nuage: vueNuage, suivi: suivi}[PH.onglet] || galerie)(z, e); }
    catch (er) { z.innerHTML = '<div class="avert">Erreur : ' + esc(er.message) + '</div>'; if (window.Qualite) Qualite.noterErreur(er.message, 'photos ' + PH.onglet); console.error(er); }
  };
  function rafraichir() { var c = $('#contenu'); if (G.IHM().vue === 'photos') window.vuePhotos(c); }

  /* ---------- 1. Photothèque ---------- */
  function badges(p) {
    var m = p.mesures || {}, t = [];
    if (m.etalon || m.rect) t.push('📏'); if (m.profil && m.profil.length >= 3) t.push('〰'); if (m.calage && m.calage.length === 4) t.push('🎯');
    if (p.ia) t.push('🤖'); if (p.gps) t.push('📍'); if (p.pos) t.push('🗺');
    return t.join(' ');
  }
  function galerie(z, e) {
    var liste = e.photos.filter(function (p) { return (!PH.etape || p.etape === PH.etape) && (!PH.q || (p.nom + ' ' + p.legende + ' ' + (p.tags || []).join(' ')).toLowerCase().indexOf(PH.q.toLowerCase()) >= 0); });
    var h = '<div class="carte" id="ph-depot" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;border:2px dashed var(--bord)">' +
      '<button class="btn p" data-a="imp">+ Ajouter des photos</button><span class="sous">ou glisse-les ici (JPEG, PNG). Date, GPS et focale sont lus automatiquement.</span><span style="flex:1"></span>' +
      '<input type="text" id="ph-q" placeholder="Légende, étiquette…" value="' + esc(PH.q) + '" style="max-width:200px"><select id="ph-et"><option value="">Toutes les étapes</option>' + Object.keys(P.ETAPES).map(function (k) { return '<option value="' + k + '"' + (PH.etape === k ? ' selected' : '') + '>' + P.ETAPES[k] + '</option>'; }).join('') + '</select>' +
      (e.photos.some(function (p) { return p.src; }) ? '' : '<button class="btn s" data-a="ex">Charger les 9 photos du jeu d’essai</button>') + (DESK && DESK.photoDossier ? '<button class="btn s" data-a="dos">Dossier des photos</button>' : '') + '</div>';
    if (!e.photos.length) h += '<div class="vide">Pas encore de photo pour cette étude. Ajoute celles du site : état initial, berges, lit, chute existante, accès.</div>';
    var groupes = {}; liste.forEach(function (p) { (groupes[p.etape] = groupes[p.etape] || []).push(p); });
    Object.keys(P.ETAPES).forEach(function (k) {
      if (!groupes[k]) return;
      h += '<h3 style="margin:14px 0 8px">' + P.ETAPES[k] + ' <span class="sous">(' + groupes[k].length + ')</span></h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">' +
        groupes[k].sort(function (a, b) { return (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || '')); }).map(function (p) {
          return '<div class="carte" data-ph="' + p.id + '" style="padding:0;overflow:hidden;cursor:pointer' + (PH.photo === p.id ? ';outline:2px solid var(--acc)' : '') + '"><div style="aspect-ratio:4/3;background:#222 center/cover no-repeat url(\'' + esc(p.mini || urlSync(p)) + '\')"></div>' +
            '<div style="padding:8px"><div style="display:flex;justify-content:space-between;gap:6px"><b style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.nom || 'Photo') + '</b><span class="sous">' + dateFr(p.date) + '</span></div>' +
            '<div class="sous" style="height:34px;overflow:hidden">' + esc(p.legende || '—') + '</div><div style="font-size:12px;margin-top:2px">' + badges(p) + ' ' + (p.tags || []).map(function (t) { return '<span class="tag neutre">' + esc(t) + '</span>'; }).join(' ') + '</div></div></div>';
        }).join('') + '</div>';
    });
    z.innerHTML = h;
    var depot = $('#ph-depot', z);
    depot.ondragover = function (ev) { ev.preventDefault(); depot.style.borderColor = 'var(--acc)'; };
    depot.ondragleave = function () { depot.style.borderColor = 'var(--bord)'; };
    depot.ondrop = function (ev) { ev.preventDefault(); depot.style.borderColor = 'var(--bord)'; importer(ev.dataTransfer.files, rafraichir); };
    z.oninput = function (ev) { if (ev.target.id === 'ph-q') { PH.q = ev.target.value; clearTimeout(z._t); z._t = setTimeout(function () { galerie(z, e); var q = $('#ph-q', z); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 300); } };
    z.onchange = function (ev) { if (ev.target.id === 'ph-et') { PH.etape = ev.target.value; galerie(z, e); } };
    z.onclick = function (ev) {
      var a = ev.target.closest('[data-a]');
      if (a) {
        if (a.dataset.a === 'imp') { var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/*'; i.onchange = function () { importer(i.files, rafraichir); }; i.click(); }
        if (a.dataset.a === 'ex') { exemples(e); sauver(); rafraichir(); toast('9 photos du jeu d’essai ajoutées (légendes proposées, à corriger).'); }
        if (a.dataset.a === 'dos') DESK.photoDossier();
        return;
      }
      var c2 = ev.target.closest('[data-ph]'); if (c2) { PH.photo = c2.dataset.ph; detail(c2.dataset.ph); galerie(z, e); }
    };
  }
  function dateFr(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''; }

  /* ---------- Panneau de détail d'une photo ---------- */
  function detail(id) {
    var p = trouver(id); if (!p) return;
    var B = function (t, o) { return window.Qualite ? Qualite.badge(t, o) : ''; };
    var dirs = [[0, 'vers l’aval'], [90, 'vers rive droite'], [180, 'vers l’amont'], [270, 'vers rive gauche']];
    var h = '<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">' + esc(p.nom || 'Photo') + '</h3><button class="btn s" data-d="fermer">✕</button></div>' +
      '<img id="ph-grande" src="' + esc(urlSync(p)) + '" style="width:100%;border-radius:8px;margin:8px 0;cursor:zoom-in" alt="">' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn s p" data-d="atelier">📏 Mesurer / tracer</button><button class="btn s" data-d="montage">🎯 Photomontage</button><button class="btn s" data-d="ia">🤖 Analyser (IA)</button><button class="btn s" data-d="tel">Télécharger</button><button class="btn s d" data-d="sup">Supprimer</button></div>' +
      '<div class="ch"><label>Nom</label><input data-f="nom" value="' + esc(p.nom) + '"></div>' +
      '<div class="sous">Légende' + (p.legendeProposee ? ' ' + B('a-confirmer', {origine: 'Légende proposée par Claude d’après la photo : à corriger'}) : '') + '</div><textarea data-f="legende" rows="2" style="width:100%">' + esc(p.legende) + '</textarea>' +
      '<div class="ch"><label>Étape</label><select data-f="etape">' + Object.keys(P.ETAPES).map(function (k) { return '<option value="' + k + '"' + (p.etape === k ? ' selected' : '') + '>' + P.ETAPES[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="ch"><label>Date</label><input type="date" data-f="date" value="' + esc(p.date) + '"></div>' +
      '<div class="ch"><label>Étiquettes (virgules)</label><input data-f="tags" value="' + esc((p.tags || []).join(', ')) + '"></div>' +
      '<div class="ch"><label>Focale équiv. 24×36</label><div class="u"><input type="number" data-f="focale35" step="1" value="' + (p.focale35 || '') + '" placeholder="28"><span>mm</span></div></div>' +
      '<h4 style="margin:12px 0 4px">Position sur le plan</h4><div class="sous">Repère de l’ouvrage : x vers l’aval (m), z vers la rive droite (m). Tu peux aussi la placer à la souris dans « Plan des prises de vue ».</div>' +
      '<div class="ch"><label>x (aval +)</label><div class="u"><input type="number" step="0.5" data-pos="x" value="' + (p.pos ? p.pos.x : '') + '"><span>m</span></div></div>' +
      '<div class="ch"><label>z (rive droite +)</label><div class="u"><input type="number" step="0.5" data-pos="z" value="' + (p.pos ? p.pos.z : '') + '"><span>m</span></div></div>' +
      '<div class="ch"><label>Direction de visée</label><div class="u"><input type="number" step="5" data-f="dir" value="' + (p.dir || 0) + '"><span>°</span></div></div><div style="display:flex;gap:4px;flex-wrap:wrap">' + dirs.map(function (d) { return '<button class="btn s" data-dir="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div>' +
      '<h4 style="margin:12px 0 4px">Utiliser cette photo</h4>' + [['note', 'Annexe de la note de calcul'], ['plans', 'Planche des plans 2D'], ['devis', 'Page de garde du devis'], ['texture', 'Texture des berges en 3D']].map(function (x) { return '<label style="display:flex;gap:6px;align-items:center;margin:3px 0"><input type="checkbox" data-c="' + x[0] + '"' + (p.choix && p.choix[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') +
      '<h4 style="margin:12px 0 4px">Fichier</h4><div class="sous">' + (p.l ? p.l + ' × ' + p.h + ' px' : '') + (p.appareil ? ' · ' + esc(p.appareil) : '') + (p.heure ? ' · ' + esc(p.heure) : '') +
      (p.gps ? '<br>📍 ' + p.gps.lat.toFixed(6) + ', ' + p.gps.lon.toFixed(6) + (p.gps.alt != null ? ' · ' + fmt(p.gps.alt, 0) + ' m' : '') + ' — <a href="https://www.openstreetmap.org/?mlat=' + p.gps.lat + '&mlon=' + p.gps.lon + '#map=18/' + p.gps.lat + '/' + p.gps.lon + '" target="_blank" rel="noopener">voir sur la carte ↗</a>' : '<br>Pas de position GPS dans la photo.') +
      (p.direction != null ? '<br>Boussole : ' + fmt(p.direction, 0) + '°' : '') + '</div>' +
      (p.ia ? '<h4 style="margin:12px 0 4px">🤖 Lecture par l’IA ' + B('ia', {origine: p.ia.modele + ', le ' + dateFr(p.ia.date)}) + '</h4><div class="ia-rep" style="white-space:pre-wrap;font-size:12.5px">' + esc(p.ia.texte) + '</div><div class="sous">Estimation à confirmer sur place.</div>' : '');
    ouvrirDetail(h);
    var d = $('#detail-in');
    urlPhoto(p).then(function (u) { var im = $('#ph-grande', d); if (im && u) im.src = u; });
    d.oninput = function (ev) {
      var t = ev.target;
      if (t.dataset.f) { var v = t.value; if (t.dataset.f === 'tags') v = v.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (t.dataset.f === 'focale35' || t.dataset.f === 'dir') v = t.value === '' ? null : Number(t.value); p[t.dataset.f] = v; if (t.dataset.f === 'legende') p.legendeProposee = false; sauver(); }
      if (t.dataset.pos) { var x = Number($('[data-pos=x]', d).value), z = Number($('[data-pos=z]', d).value); p.pos = ($('[data-pos=x]', d).value === '' || $('[data-pos=z]', d).value === '') ? null : {x: x, z: z}; sauver(); }
    };
    d.onchange = function (ev) { var t = ev.target; if (t.dataset.c) { p.choix = p.choix || {}; p.choix[t.dataset.c] = t.checked; sauver(); toast('Photo ' + (t.checked ? 'ajoutée' : 'retirée') + '.'); } if (t.dataset.f === 'etape' || t.dataset.f === 'nom') rafraichir(); };
    d.onclick = function (ev) {
      var t = ev.target;
      if (t.id === 'ph-grande') return voile('<img src="' + esc(t.src) + '" style="width:100%;border-radius:6px"><div style="text-align:right;margin-top:8px"><button class="btn p" data-o>Fermer</button></div>', function (v) { $('[data-o]', v).onclick = function () { v.remove(); }; $('.dlg', v).style.width = 'min(1300px,96vw)'; });
      var di = t.closest('[data-dir]'); if (di) { p.dir = +di.dataset.dir; $('[data-f=dir]', d).value = p.dir; sauver(); return; }
      var a = t.closest('[data-d]'); if (!a) return;
      var k = a.dataset.d;
      if (k === 'fermer') return fermerDetail();
      if (k === 'atelier' || k === 'montage') { PH.photo = p.id; PH.onglet = k; fermerDetail(); if (G.IHM().vue !== 'photos') aller('photos'); else rafraichir(); return; }
      if (k === 'ia') return analyserIA(p);
      if (k === 'tel') return urlPhoto(p).then(function (u) { if (REDUIT) { voile('<img src="' + esc(u) + '" style="width:100%"><p class="sous">Clic droit › Enregistrer l’image (la page Claude ne télécharge pas).</p><div style="text-align:right"><button class="btn p" data-o>Fermer</button></div>', function (v) { $('[data-o]', v).onclick = function () { v.remove(); }; }); return; } var l = document.createElement('a'); l.href = u; l.download = (p.nom || 'photo') + '.jpg'; l.click(); });
      if (k === 'sup') return confirmer('Supprimer cette photo de l’étude ?', function () { var e = E(); e.photos = e.photos.filter(function (x) { return x.id !== p.id; }); e.profils = e.profils.filter(function (x) { return x.photo !== p.id; }); if (DESK && DESK.photoSupprimer && !p.src) DESK.photoSupprimer(p.id); delete MEM[p.id]; sauver(); fermerDetail(); rafraichir(); toast('Photo supprimée.'); });
    };
  }
  window.FDR_PHOTOS_DETAIL = detail;

  /* ---------- IA : lecture d'une photo ---------- */
  var QUESTION_IA = 'Tu es un expert des petits cours d’eau et des ouvrages de génie civil/génie végétal en France. Analyse cette photo de chantier d’un ruisseau. Réponds en français, de façon concise, avec ces rubriques : ' +
    '1) Lit : matériaux visibles et taille estimée des galets/blocs (d50 en cm, fourchette) ; 2) Berges : hauteur et pente estimées, état (stable, érodée, effondrée, affouillée) ; 3) Embâcles et obstacles ; ' +
    '4) Végétation : espèces reconnaissables, espèces exotiques envahissantes éventuelles ; 5) Désordres ou risques visibles ; 6) Conseils pour un petit seuil ou une protection de berge à cet endroit. ' +
    'Précise pour chaque point ton niveau de confiance et ce qu’il faudrait mesurer sur place.';
  function analyserIA(p) {
    var cle = G.D().reglages && G.D().reglages.gemini;
    if (REDUIT || !cle) {
      try { navigator.clipboard.writeText(QUESTION_IA); } catch (e) { /* rien */ }
      return voile('<h4>🤖 Lecture de la photo par l’IA</h4><p class="sous">' + (REDUIT ? 'Dans la page Claude : glisse la photo dans la conversation avec Claude et colle la question ci-dessous (déjà copiée).' : 'Colle ta clé Gemini dans Réglages pour obtenir la lecture ici. En attendant, la question est copiée : colle-la avec la photo dans Claude ou Gemini.') + '</p><div class="ia-rep" style="white-space:pre-wrap">' + esc(QUESTION_IA) + '</div>' +
        '<p class="sous">Tu peux coller la réponse ici pour la garder avec la photo :</p><textarea id="ia-txt" rows="5" style="width:100%"></textarea><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button class="btn" data-n>Fermer</button><button class="btn p" data-o>Garder la réponse</button></div>',
        function (v) { $('[data-n]', v).onclick = function () { v.remove(); }; $('[data-o]', v).onclick = function () { var t = $('#ia-txt', v).value.trim(); if (t) { p.ia = {texte: t, date: aujourd(), modele: 'réponse collée'}; sauver(); detail(p.id); } v.remove(); }; });
    }
    toast('Analyse de la photo par Gemini…');
    urlPhoto(p).then(charger).then(function (img) {
      var b64 = versCanvas(img, 1280).toDataURL('image/jpeg', 0.85).split(',')[1];
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(G.D().reglages.modele || 'gemini-2.5-flash') + ':generateContent?key=' + encodeURIComponent(cle), {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: QUESTION_IA + (p.legende ? ' Légende de l’utilisateur : ' + p.legende : '')}, {inline_data: {mime_type: 'image/jpeg', data: b64}}]}]})});
    }).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts ? j.candidates[0].content.parts.map(function (x) { return x.text || ''; }).join('') : '';
      if (!t) throw new Error(j && j.error ? j.error.message : 'réponse vide');
      p.ia = {texte: t.trim(), date: aujourd(), modele: G.D().reglages.modele || 'gemini'}; sauver(); detail(p.id); toast('Lecture IA enregistrée avec la photo.');
    }).catch(function (e) { toast('Gemini n’a pas répondu : ' + e.message); });
  }

  /* ---------- 2. Plan des prises de vue ---------- */
  function carte(z, e) {
    var s = scenario(), R = resultat(s), bb = R.type.famille === 'poids' ? s.bb : 0.2, B = s.B, m = s.fruitBerge || 0.35, hb = s.hBerge, haut = B / 2 + m * hb;
    var places = e.photos.filter(function (p) { return p.pos; }), xs = [-15, 15], zs = [-haut - 4, haut + 4];
    places.forEach(function (p) { xs.push(p.pos.x - 3, p.pos.x + 3); zs.push(p.pos.z - 3, p.pos.z + 3); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
    var W = 1000, k = W / (x1 - x0), Hh = Math.max(260, (z1 - z0) * k);
    var X = function (x) { return (x - x0) * k; }, Z = function (zz) { return (zz - z0) * k; };
    var svg = '<svg id="ph-carte" viewBox="0 0 ' + W + ' ' + Hh.toFixed(0) + '" style="width:100%;background:#eef3ea;border-radius:8px;touch-action:none;cursor:crosshair">' +
      '<rect x="0" y="' + Z(-haut) + '" width="' + W + '" height="' + (2 * haut * k) + '" fill="#d8ccb4"/>' +
      '<rect x="0" y="' + Z(-B / 2) + '" width="' + W + '" height="' + (B * k) + '" fill="#9cc3e4"/>' +
      '<rect x="' + X(0) + '" y="' + Z(-s.L / 2) + '" width="' + Math.max(3, bb * k) + '" height="' + (s.L * k) + '" fill="#8c8370" stroke="#333"/>' +
      '<text x="' + (X(0) + 4) + '" y="' + (Z(-s.L / 2) - 6) + '" font-size="13" fill="#333">' + esc(s.nom) + '</text>' +
      '<text x="8" y="' + (Z(0) + 4) + '" font-size="12" fill="#1d4f7a">amont</text><text x="' + (W - 8) + '" y="' + (Z(0) + 4) + '" font-size="12" fill="#1d4f7a" text-anchor="end">aval →</text>' +
      '<text x="8" y="16" font-size="12" fill="#555">rive gauche</text><text x="8" y="' + (Hh - 6).toFixed(0) + '" font-size="12" fill="#555">rive droite</text>';
    for (var g = Math.ceil(x0 / 5) * 5; g <= x1; g += 5) svg += '<line x1="' + X(g) + '" y1="0" x2="' + X(g) + '" y2="' + Hh + '" stroke="rgba(0,0,0,.07)"/><text x="' + (X(g) + 2) + '" y="' + (Hh - 18) + '" font-size="10" fill="#888">' + g + ' m</text>';
    places.forEach(function (p) {
      var d = (p.dir || 0) * Math.PI / 180, cx = X(p.pos.x), cy = Z(p.pos.z), L = 34, a1 = d - 0.45, a2 = d + 0.45;
      svg += '<g data-mk="' + p.id + '" style="cursor:move"><path d="M' + cx + ',' + cy + ' L' + (cx + L * Math.cos(a1)) + ',' + (cy + L * Math.sin(a1)) + ' L' + (cx + L * Math.cos(a2)) + ',' + (cy + L * Math.sin(a2)) + 'Z" fill="rgba(31,122,82,.25)" stroke="#1F7A52"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="' + (PH.photo === p.id ? '#C2571A' : '#1F7A52') + '" stroke="#fff" stroke-width="2"/><text x="' + (cx + 10) + '" y="' + (cy - 8) + '" font-size="11" fill="#123">' + esc(p.nom) + '</text></g>';
    });
    svg += '</svg>';
    var nonPlacees = e.photos.filter(function (p) { return !p.pos; }), gps = e.photos.filter(function (p) { return p.gps; }), o = e.ouvrageGPS || {};
    var h = '<div class="carte">' + svg + '<div class="sous" style="margin-top:6px">Glisse un point pour déplacer une photo · clic sur un point : sa fiche · choisis une photo ci-dessous puis clique sur le plan pour la placer. La direction se règle dans la fiche.</div></div>' +
      '<div class="grille g2" style="margin-top:12px"><div class="carte"><h3>Photos à placer (' + nonPlacees.length + ')</h3>' + (nonPlacees.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px">' + nonPlacees.map(function (p) { return '<button class="btn s' + (PH.aPlacer === p.id ? ' p' : '') + '" data-pl="' + p.id + '"><img src="' + esc(p.mini || urlSync(p)) + '" style="width:48px;height:36px;object-fit:cover;border-radius:4px;vertical-align:middle"> ' + esc(p.nom) + '</button>'; }).join('') + '</div>' : '<div class="sous">Toutes les photos sont placées.</div>') + '</div>' +
      '<div class="carte"><h3>Placement par GPS</h3><div class="sous">' + gps.length + ' photo(s) avec position GPS. Indique la position de l’ouvrage et la direction du courant pour les placer automatiquement.</div>' +
      '<div class="ch"><label>Latitude ouvrage</label><input type="number" step="0.000001" data-og="lat" value="' + (o.lat || '') + '"></div><div class="ch"><label>Longitude ouvrage</label><input type="number" step="0.000001" data-og="lon" value="' + (o.lon || '') + '"></div>' +
      '<div class="ch"><label>Azimut du courant (vers l’aval)</label><div class="u"><input type="number" step="5" data-og="azimut" value="' + (o.azimut != null ? o.azimut : '') + '"><span>°</span></div></div><button class="btn s" data-a="gps"' + (gps.length ? '' : ' disabled') + '>Placer les photos d’après leur GPS</button></div></div>';
    z.innerHTML = h;
    var sv = $('#ph-carte', z), glisse = null;
    function coord(ev) { var b = sv.getBoundingClientRect(), sx = W / b.width; return {x: x0 + (ev.clientX - b.left) * sx / k, z: z0 + (ev.clientY - b.top) * sx / k}; }
    sv.onpointerdown = function (ev) { var mk = ev.target.closest('[data-mk]'); if (mk) { glisse = {id: mk.dataset.mk, x: ev.clientX, y: ev.clientY, bouge: false}; sv.setPointerCapture(ev.pointerId); } };
    sv.onpointermove = function (ev) { if (!glisse) return; if (Math.abs(ev.clientX - glisse.x) + Math.abs(ev.clientY - glisse.y) > 3) glisse.bouge = true; if (glisse.bouge) { var p = trouver(glisse.id), c = coord(ev); p.pos = {x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10}; var g2 = $('[data-mk="' + glisse.id + '"]', sv); if (g2) g2.setAttribute('transform', 'translate(' + (ev.clientX - glisse.x) * W / sv.getBoundingClientRect().width + ',' + (ev.clientY - glisse.y) * W / sv.getBoundingClientRect().width + ')'); } };
    sv.onpointerup = function (ev) {
      if (glisse) { var id = glisse.id, b2 = glisse.bouge; glisse = null; if (b2) { sauver(); carte(z, e); } else { PH.photo = id; detail(id); carte(z, e); } return; }
      if (PH.aPlacer) { var p = trouver(PH.aPlacer), c = coord(ev); if (p) { p.pos = {x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10}; PH.aPlacer = null; sauver(); carte(z, e); toast('Photo placée. Règle sa direction dans sa fiche.'); } }
    };
    z.oninput = function (ev) { var t = ev.target; if (t.dataset.og) { e.ouvrageGPS = e.ouvrageGPS || {}; e.ouvrageGPS[t.dataset.og] = t.value === '' ? null : Number(t.value); sauver(); } };
    z.onchange = null;
    z.onclick = function (ev) {
      var b = ev.target.closest('[data-pl]'); if (b) { PH.aPlacer = PH.aPlacer === b.dataset.pl ? null : b.dataset.pl; carte(z, e); if (PH.aPlacer) toast('Clique sur le plan à l’endroit de la prise de vue.'); return; }
      var a = ev.target.closest('[data-a=gps]'); if (a) {
        var og = e.ouvrageGPS || {}; if (!(og.lat && og.lon) || og.azimut == null) return toast('Indique la position GPS de l’ouvrage et l’azimut du courant.');
        var n = 0; gps.forEach(function (p) { var r = gpsVersLocal(og, p.gps); p.pos = {x: Math.round(r.x * 10) / 10, z: Math.round(r.z * 10) / 10}; if (p.direction != null) p.dir = ((p.direction - og.azimut) % 360 + 360) % 360; n++; });
        sauver(); carte(z, e); toast(n + ' photo(s) placée(s) d’après le GPS (précision du téléphone : 3 à 10 m).');
      }
    };
  }
  function gpsVersLocal(o, g) { // projection locale équirectangulaire, puis rotation selon l'azimut du courant
    var dE = (g.lon - o.lon) * Math.cos(o.lat * Math.PI / 180) * 111320, dN = (g.lat - o.lat) * 110540, a = o.azimut * Math.PI / 180;
    return {x: dE * Math.sin(a) + dN * Math.cos(a), z: dE * Math.cos(a) - dN * Math.sin(a)};
  }
  window.FDR_GPS_LOCAL = gpsVersLocal;

  /* ---------- 3. Atelier : mesurer et tracer ---------- */
  var MODES = [['etalon', 'Étalon (2 points)', 'Clique les 2 bouts d’un objet de longueur connue (mire, mètre, madrier) puis indique sa longueur.'],
    ['rect', 'Rectangle connu (4 pts)', 'Plus précis : clique 4 coins d’un rectangle connu dans le plan à mesurer, dans l’ordre bas-gauche, bas-droite, haut-droite, haut-gauche.'],
    ['mesure', 'Mesurer', 'Clique 2 points : la distance s’affiche (dans le plan de l’étalon).'],
    ['profil', 'Profil en travers', 'Vu de l’aval ou de l’amont, clique le terrain d’une rive à l’autre : haut de berge, pied, fond du lit, pied, haut de berge.'],
    ['eau', 'Niveau d’eau', 'Clique 2 points sur la ligne d’eau (bord gauche, bord droit).'],
    ['calage', 'Calage photomontage (4 pts)', 'Clique, au niveau du lit, l’emplacement des 4 coins de l’ouvrage : 1 amont rive gauche, 2 amont rive droite, 3 aval rive droite, 4 aval rive gauche.'],
    ['deplacer', 'Déplacer un point', 'Attrape un point et glisse-le.']];
  var COUL = {etalon: '#ffd400', rect: '#00e5ff', mesure: '#ff8a00', profil: '#ff3b3b', eau: '#3d8bff', calage: '#22e06b'};
  function choixPhoto(e, onglet) {
    return '<select id="ph-choix" style="max-width:320px">' + e.photos.map(function (p) { return '<option value="' + p.id + '"' + (p.id === PH.photo ? ' selected' : '') + '>' + esc(p.nom || 'Photo') + ' — ' + esc((p.legende || '').slice(0, 50)) + '</option>'; }).join('') + '</select>';
  }
  function atelier(z, e) {
    if (!e.photos.length) { z.innerHTML = '<div class="vide">Ajoute d’abord des photos dans la photothèque.</div>'; return; }
    var p = trouver(PH.photo) || e.photos[0]; PH.photo = p.id; p.mesures = p.mesures || {segments: [], profil: [], eau: [], calage: []};
    var m = p.mesures, mode = MODES.find(function (x) { return x[0] === PH.mode; }) || MODES[0];
    z.innerHTML = '<div class="carte" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;margin-bottom:8px">' + choixPhoto(e) + '<span style="width:10px"></span>' +
      MODES.map(function (x) { return '<button class="btn s' + (PH.mode === x[0] ? ' p' : '') + '" data-m="' + x[0] + '"' + (COUL[x[0]] ? ' style="border-left:4px solid ' + COUL[x[0]] + '"' : '') + '>' + x[1] + '</button>'; }).join('') +
      '<span style="flex:1"></span><button class="btn s" data-a="annuler">↶ Retirer le dernier point</button><button class="btn s d" data-a="vider">Effacer ce tracé</button><button class="btn s" data-a="ajuster">Ajuster</button></div>' +
      '<div class="calc" style="grid-template-columns:minmax(0,1fr) 340px"><div><div class="info" style="margin:0 0 6px">' + esc(mode[2]) + ' <span class="sous">Molette : zoom · clic droit ou Maj + glisser : se déplacer.</span></div>' +
      '<div id="ph-cv-z" style="position:relative;height:calc(100vh - 300px);min-height:380px;background:#1b1b1b;border-radius:10px;overflow:hidden"><canvas id="ph-cv" style="width:100%;height:100%;display:block;touch-action:none"></canvas></div></div><div id="ph-res"></div></div>';
    var cv = $('#ph-cv', z), zc = $('#ph-cv-z', z), g = cv.getContext('2d'), img = null, V = PH.vueImg && PH.vueImg.id === p.id ? PH.vueImg : null;
    function taille() { var b = zc.getBoundingClientRect(); cv.width = Math.max(10, b.width * (window.devicePixelRatio || 1)); cv.height = Math.max(10, b.height * (window.devicePixelRatio || 1)); }
    function ajuster() { if (!img) return; var k = Math.min(cv.width / p.l, cv.height / p.h); V = PH.vueImg = {id: p.id, k: k, ox: (cv.width - p.l * k) / 2, oy: (cv.height - p.h * k) / 2, auto: true}; dessin(); }
    function versImg(ev) { var b = cv.getBoundingClientRect(), r = cv.width / b.width; return [((ev.clientX - b.left) * r - V.ox) / V.k, ((ev.clientY - b.top) * r - V.oy) / V.k]; }
    function E2(q) { return [V.ox + q[0] * V.k, V.oy + q[1] * V.k]; }
    function dessin() {
      g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, cv.width, cv.height);
      if (!img || !V) return;
      g.drawImage(img, V.ox, V.oy, p.l * V.k, p.h * V.k);
      var dp = window.devicePixelRatio || 1; g.lineWidth = 2.5 * dp; g.font = (13 * dp) + 'px Inter, Arial';
      function pt(q, c, n) { var a = E2(q); g.fillStyle = c; g.strokeStyle = '#000'; g.beginPath(); g.arc(a[0], a[1], 5 * dp, 0, 7); g.fill(); g.stroke(); if (n) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3 * dp; g.strokeText(n, a[0] + 8 * dp, a[1] - 8 * dp); g.fillText(n, a[0] + 8 * dp, a[1] - 8 * dp); g.lineWidth = 2.5 * dp; } }
      function ligne(pts, c, ferme) { if (!pts.length) return; g.strokeStyle = c; g.beginPath(); pts.forEach(function (q, i) { var a = E2(q); if (i) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); }); if (ferme) g.closePath(); g.stroke(); }
      function texte(q, t, c) { var a = E2(q); g.fillStyle = c || '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4 * dp; g.strokeText(t, a[0], a[1]); g.fillText(t, a[0], a[1]); g.lineWidth = 2.5 * dp; }
      var conv = P.convertisseur(m);
      if (m.etalon && m.etalon.p1) { ligne([m.etalon.p1, m.etalon.p2 || m.etalon.p1], COUL.etalon); pt(m.etalon.p1, COUL.etalon); if (m.etalon.p2) { pt(m.etalon.p2, COUL.etalon); texte([(m.etalon.p1[0] + m.etalon.p2[0]) / 2, (m.etalon.p1[1] + m.etalon.p2[1]) / 2], 'étalon ' + fmt(m.etalon.L, 2) + ' m', COUL.etalon); } }
      if (m.rect && m.rect.pts) { ligne(m.rect.pts, COUL.rect, m.rect.pts.length === 4); m.rect.pts.forEach(function (q, i) { pt(q, COUL.rect, String(i + 1)); }); }
      (m.segments || []).forEach(function (sg) { ligne([sg.a, sg.b || sg.a], COUL.mesure); pt(sg.a, COUL.mesure); if (sg.b) { pt(sg.b, COUL.mesure); var d = P.mesurer(conv, sg.a, sg.b); texte([(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2], (sg.lib ? sg.lib + ' ' : '') + (d != null ? fmt(d, 2) + ' m' : '? (pas d’étalon)'), COUL.mesure); } });
      if (m.profil && m.profil.length) { ligne(m.profil, COUL.profil); m.profil.forEach(function (q) { pt(q, COUL.profil); }); }
      if (m.eau && m.eau.length) { ligne(m.eau, COUL.eau); m.eau.forEach(function (q) { pt(q, COUL.eau); }); }
      if (m.calage && m.calage.length) { ligne(m.calage, COUL.calage, m.calage.length === 4); m.calage.forEach(function (q, i) { pt(q, COUL.calage, String(i + 1)); }); }
    }
    function points() { return [].concat(m.etalon && m.etalon.p1 ? [m.etalon.p1] : [], m.etalon && m.etalon.p2 ? [m.etalon.p2] : [], m.rect && m.rect.pts ? m.rect.pts : [], (m.segments || []).reduce(function (a, s) { return a.concat([s.a], s.b ? [s.b] : []); }, []), m.profil || [], m.eau || [], m.calage || []); }
    function proche(q) { var best = null, dmin = 10 / V.k; points().forEach(function (x) { var d = P.dist(x, q); if (d < dmin) { dmin = d; best = x; } }); return best; }
    function ajout(q) {
      var M = PH.mode;
      if (M === 'etalon') {
        if (!m.etalon || m.etalon.p2) m.etalon = {p1: q, p2: null, L: m.etalon ? m.etalon.L : 1};
        else { m.etalon.p2 = q; demande('Longueur réelle de l’étalon', m.etalon.L || 1, 'm', function (v) { m.etalon.L = v; maj(); }); }
      } else if (M === 'rect') {
        if (!m.rect || m.rect.pts.length >= 4) m.rect = {pts: [], W: m.rect ? m.rect.W : 1, H: m.rect ? m.rect.H : 1};
        m.rect.pts.push(q);
        if (m.rect.pts.length === 4) demande2('Dimensions réelles du rectangle', m.rect.W, m.rect.H, function (W, H) { m.rect.W = W; m.rect.H = H; maj(); });
      } else if (M === 'mesure') {
        var sgs = m.segments = m.segments || []; var last = sgs[sgs.length - 1];
        if (last && !last.b) last.b = q; else sgs.push({a: q, b: null, lib: ''});
      } else if (M === 'profil') (m.profil = m.profil || []).push(q);
      else if (M === 'eau') { m.eau = m.eau && m.eau.length < 2 ? m.eau : []; m.eau.push(q); }
      else if (M === 'calage') { m.calage = m.calage && m.calage.length < 4 ? m.calage : []; m.calage.push(q); }
      maj();
    }
    function maj() { sauver(); dessin(); resultats(); }
    function resultats() { $('#ph-res', z).innerHTML = resultatsHTML(p, e); }
    var glisse = null;
    cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    cv.onpointerdown = function (ev) {
      if (!V) return; cv.setPointerCapture(ev.pointerId);
      var q = versImg(ev), pr = proche(q);
      if (ev.button === 2 || ev.shiftKey || ev.button === 1) glisse = {pan: true, x: ev.clientX, y: ev.clientY, ox: V.ox, oy: V.oy};
      else if (pr && (PH.mode === 'deplacer' || ev.altKey || true)) glisse = {pt: pr, x: ev.clientX, y: ev.clientY, bouge: false, q: q};
      else glisse = {clic: true, x: ev.clientX, y: ev.clientY, q: q};
    };
    cv.onpointermove = function (ev) {
      if (!glisse) return; var r = cv.width / cv.getBoundingClientRect().width;
      if (glisse.pan) { V.auto = false; V.ox = glisse.ox + (ev.clientX - glisse.x) * r; V.oy = glisse.oy + (ev.clientY - glisse.y) * r; dessin(); return; }
      if (glisse.pt && (Math.abs(ev.clientX - glisse.x) + Math.abs(ev.clientY - glisse.y) > 3)) { glisse.bouge = true; var q = versImg(ev); glisse.pt[0] = q[0]; glisse.pt[1] = q[1]; dessin(); }
    };
    cv.onpointerup = function (ev) {
      var gl = glisse; glisse = null; if (!gl) return;
      if (gl.pt) { if (gl.bouge) maj(); else if (PH.mode !== 'deplacer') ajout(gl.q); return; }
      if (gl.clic && Math.abs(ev.clientX - gl.x) + Math.abs(ev.clientY - gl.y) < 5 && PH.mode !== 'deplacer') ajout(gl.q);
    };
    cv.onwheel = function (ev) { ev.preventDefault(); if (!V) return; var b = cv.getBoundingClientRect(), r = cv.width / b.width, mx = (ev.clientX - b.left) * r, my = (ev.clientY - b.top) * r, f = ev.deltaY < 0 ? 1.15 : 1 / 1.15; V.ox = mx - (mx - V.ox) * f; V.oy = my - (my - V.oy) * f; V.k *= f; V.auto = false; dessin(); };
    taille();
    var ro = new ResizeObserver(function () { if (!document.body.contains(zc)) { ro.disconnect(); return; } taille(); if (V && V.auto) ajuster(); else if (V) dessin(); }); ro.observe(zc);
    urlPhoto(p).then(charger).then(function (im) { img = im; if (!p.l || Math.abs(p.l / p.h - im.naturalWidth / im.naturalHeight) > 0.01 || p.l !== im.naturalWidth) { var kx = im.naturalWidth / (p.l || im.naturalWidth); if (p.l && kx !== 1) echellerMesures(m, kx); p.l = im.naturalWidth; p.h = im.naturalHeight; } if (!V) ajuster(); else dessin(); resultats(); }).catch(function (er) { toast('Photo illisible : ' + er.message); });
    resultats();
    z.onchange = function (ev) { var t = ev.target; if (t.id === 'ph-choix') { PH.photo = t.value; PH.vueImg = null; atelier(z, e); } if (t.dataset.pk != null) { m.pk = Number(t.value) || 0; sauver(); } };
    z.oninput = function (ev) { var t = ev.target; if (t.dataset.lib != null) { m.segments[+t.dataset.lib].lib = t.value; sauver(); dessin(); } };
    z.onclick = function (ev) {
      var b = ev.target.closest('[data-m]'); if (b) { PH.mode = b.dataset.m; atelier(z, e); return; }
      var a = ev.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a;
      if (k === 'ajuster') return ajuster();
      if (k === 'annuler') { var M = PH.mode; if (M === 'etalon') m.etalon = null; else if (M === 'rect' && m.rect) m.rect.pts.pop(); else if (M === 'mesure') { var sg = m.segments[m.segments.length - 1]; if (sg && sg.b) sg.b = null; else m.segments.pop(); } else if (m[M] && m[M].pop) m[M].pop(); maj(); return; }
      if (k === 'vider') { var M2 = PH.mode; if (M2 === 'etalon') m.etalon = null; else if (M2 === 'rect') m.rect = null; else if (M2 === 'mesure') m.segments = []; else if (m[M2]) m[M2] = []; maj(); return; }
      if (k === 'supseg') { m.segments.splice(+a.dataset.i, 1); maj(); return; }
      if (k === 'envoyer') return envoyer(p, e);
      if (k === 'lit') return ajouterLit(p, e);
      if (k === 'vers-montage') { PH.onglet = 'montage'; rafraichir(); }
    };
  }
  function echellerMesures(m, k) { function f(q) { if (q) { q[0] *= k; q[1] *= k; } } if (m.etalon) { f(m.etalon.p1); f(m.etalon.p2); } if (m.rect) (m.rect.pts || []).forEach(f); (m.segments || []).forEach(function (s) { f(s.a); f(s.b); }); ['profil', 'eau', 'calage'].forEach(function (x) { (m[x] || []).forEach(f); }); }
  function demande(titre, v, u, ok) { voile('<h4>' + esc(titre) + '</h4><div class="ch"><label>Valeur</label><div class="u"><input type="number" step="any" id="dv" value="' + v + '"><span>' + u + '</span></div></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn p" data-o>Valider</button></div>', function (w) { var i = $('#dv', w); i.focus(); i.select(); function f() { var x = Number(i.value); if (!(x > 0)) return toast('Valeur positive attendue.'); w.remove(); ok(x); } $('[data-o]', w).onclick = f; i.onkeydown = function (e) { if (e.key === 'Enter') f(); }; }); }
  function demande2(titre, a, b, ok) { voile('<h4>' + esc(titre) + '</h4><div class="ch"><label>Largeur (bas)</label><div class="u"><input type="number" step="any" id="dw" value="' + a + '"><span>m</span></div></div><div class="ch"><label>Hauteur</label><div class="u"><input type="number" step="any" id="dh" value="' + b + '"><span>m</span></div></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn p" data-o>Valider</button></div>', function (w) { $('[data-o]', w).onclick = function () { var W = Number($('#dw', w).value), H = Number($('#dh', w).value); if (!(W > 0 && H > 0)) return toast('Dimensions positives attendues.'); w.remove(); ok(W, H); }; }); }
  function resultatsHTML(p, e) {
    var m = p.mesures, conv = P.convertisseur(m), s = scenario(), h = '<div class="carte"><h3>Échelle</h3>';
    h += conv ? '<div><b>' + esc(conv.precision) + '</b>' + (conv.k ? ' · 1 pixel = ' + fmt(conv.k * 1000, 2) + ' mm' : '') + '</div><div class="sous">Les mesures ne sont justes que dans le plan de l’étalon (ou du rectangle). Plus l’étalon est grand et proche de ce qu’on mesure, mieux c’est.</div>' : '<div class="avert">Pas encore d’échelle : pose un étalon (2 points) ou un rectangle connu.</div>';
    h += '</div>';
    if ((m.segments || []).length) h += '<div class="carte"><h3>Mesures</h3>' + m.segments.map(function (sg, i) { var d = sg.b ? P.mesurer(conv, sg.a, sg.b) : null; return '<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><input data-lib="' + i + '" value="' + esc(sg.lib || '') + '" placeholder="nom (largeur du lit…)" style="flex:1"><b style="min-width:70px;text-align:right">' + (d != null ? fmt(d, 2) + ' m' : '—') + '</b><button class="btn s d" data-a="supseg" data-i="' + i + '">✕</button></div>'; }).join('') + '</div>';
    var pr = conv && m.profil && m.profil.length >= 3 ? P.profil(conv, m.profil, m.eau && m.eau.length === 2 ? m.eau : null) : null;
    if (pr) {
      var Q = P.debitPleinBord(pr, s.pente, s.K), crue = s.Qc;
      h += '<div class="carte"><h3>Profil en travers</h3><table class="t">' + [['Largeur du fond', fmt(pr.B, 2) + ' m'], ['Hauteur de berge (la plus basse)', fmt(pr.hBerge, 2) + ' m'], ['Rive gauche / droite', fmt(pr.hG, 2) + ' / ' + fmt(pr.hD, 2) + ' m'], ['Fruit des berges (H/V)', fmt(pr.fruit, 2) + ' (G ' + fmt(pr.mG, 2) + ' · D ' + fmt(pr.mD, 2) + ')'], ['Largeur en gueule', fmt(pr.gueule, 2) + ' m'], ['Section à pleins bords', fmt(pr.Aplein, 2) + ' m²']]
        .concat(pr.tirant != null ? [['Tirant d’eau du jour', fmt(pr.tirant, 2) + ' m'], ['Largeur au miroir', fmt(pr.Leau, 2) + ' m']] : []).concat([['Débit à pleins bords (pente ' + fmt(s.pente * 100, 1) + ' %, K ' + fmt(s.K, 0) + ')', fmt(Q, 2) + ' m³/s']]).map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n"><b>' + r[1] + '</b></td></tr>'; }).join('') + '</table>' +
        (Q < crue ? '<div class="avert" style="margin-top:6px">La crue de calcul (' + fmt(crue, 2) + ' m³/s) déborde du lit à cet endroit : prévoir l’encastrement et la protection des berges.</div>' : '<div class="info" style="margin-top:6px">Le lit contient la crue de calcul (' + fmt(crue, 2) + ' m³/s).</div>') +
        '<svg viewBox="0 0 300 110" style="width:100%;margin-top:6px;background:#fff;border-radius:6px">' + miniProfil(pr) + '</svg>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn s p" data-a="envoyer">Envoyer au scénario « ' + esc(s.nom) + ' »</button></div>' +
        '<div class="ch"><label>Position le long du ruisseau (PK, aval +)</label><div class="u"><input type="number" step="0.5" data-pk value="' + (m.pk || 0) + '"><span>m</span></div></div><button class="btn s" data-a="lit">Ajouter au lit réel (3D)</button> <span class="sous">' + e.profils.length + ' profil(s) dans le lit réel</span></div>';
    } else if (m.profil && m.profil.length) h += '<div class="carte sous">Profil : ' + m.profil.length + ' point(s). Il faut une échelle et au moins 3 points.</div>';
    h += '<div class="carte"><h3>Calage du photomontage</h3>' + (m.calage && m.calage.length === 4 ? '<div>4 points posés ✔</div><button class="btn s p" data-a="vers-montage" style="margin-top:6px">Voir le photomontage</button>' : '<div class="sous">' + ((m.calage || []).length) + ' / 4 points. Mode « Calage photomontage ».</div>') + '</div>';
    return h;
  }
  function miniProfil(pr) {
    var xs = pr.pts.map(function (q) { return q[0]; }), ys = pr.pts.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y1 = Math.max.apply(null, ys) || 1;
    var k = Math.min(280 / (x1 - x0 || 1), 90 / y1), X = function (x) { return 10 + (x - x0) * k; }, Y = function (y) { return 100 - y * k; };
    var o = '<polygon points="' + pr.pts.map(function (q) { return X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1); }).join(' ') + ' ' + X(x1) + ',105 ' + X(x0) + ',105" fill="#d8ccb4" stroke="#6b5434" stroke-width="1.5"/>';
    if (pr.tirant != null) o += '<line x1="' + X(x0) + '" x2="' + X(x1) + '" y1="' + Y(pr.tirant) + '" y2="' + Y(pr.tirant) + '" stroke="#3d8bff" stroke-dasharray="4 3"/>';
    return o;
  }
  function envoyer(p, e) {
    var s = scenario(), m = p.mesures, pr = P.profil(P.convertisseur(m), m.profil, m.eau && m.eau.length === 2 ? m.eau : null); if (!pr) return;
    var r2 = function (v) { return Math.round(v * 100) / 100; };
    confirmer('Mettre dans « ' + s.nom + ' » : largeur du lit ' + fmt(pr.B, 2) + ' m, hauteur de berge ' + fmt(pr.hBerge, 2) + ' m, fruit ' + fmt(pr.fruit, 2) + ', et le profil réel pour les plans ?', function () {
      s.B = r2(Math.max(0.2, pr.B)); s.hBerge = r2(Math.max(0.2, pr.hBerge)); s.fruitBerge = r2(pr.fruit); s.profilReel = pr.pts.map(function (q) { return [r2(q[0]), r2(q[1])]; }); s.profilSource = p.nom;
      sauver(); toast('Scénario mis à jour d’après la photo. Les calculs sont refaits.');
    });
  }
  function ajouterLit(p, e) {
    var m = p.mesures, pr = P.profil(P.convertisseur(m), m.profil, null); if (!pr) return;
    e.profils = e.profils.filter(function (x) { return x.photo !== p.id; });
    e.profils.push({photo: p.id, pk: m.pk || 0, pts: pr.pts.map(function (q) { return [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]; }), source: p.nom});
    sauver(); toast('Profil ajouté au lit réel (PK ' + fmt(m.pk || 0, 1) + ' m). Visible dans la maquette 3D.'); rafraichir();
  }

  /* ---------- 4. Photomontage ---------- */
  function coinsOuvrage(s, R) { var bb = R.type.famille === 'poids' ? s.bb : 0.2; return [[0, -s.L / 2], [0, s.L / 2], [bb, s.L / 2], [bb, -s.L / 2]]; }
  function montage(z, e) {
    var cal = e.photos.filter(function (p) { return p.mesures && p.mesures.calage && p.mesures.calage.length === 4; });
    var p = trouver(PH.photo); if (!p || !(p.mesures && p.mesures.calage && p.mesures.calage.length === 4)) p = cal[0];
    if (!p) { z.innerHTML = '<div class="vide">Aucune photo calée. Dans « Mesurer et tracer », mode « Calage photomontage », clique au niveau du lit l’emplacement des 4 coins du futur ouvrage (1 amont rive gauche, 2 amont rive droite, 3 aval rive droite, 4 aval rive gauche).</div>'; return; }
    PH.photo = p.id; var o = p.montage = Object.assign({focale35: p.focale35 || 28, opacite: 0.95, dx: 0, dz: 0}, p.montage || {});
    z.innerHTML = '<div class="carte" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:8px;margin-bottom:8px"><select id="pm-ph">' + cal.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '</select>' +
      '<label class="sous">Focale (équiv. 24×36) <input type="range" min="13" max="80" step="1" id="pm-f" value="' + o.focale35 + '"> <b id="pm-fv">' + o.focale35 + ' mm</b></label>' +
      '<label class="sous">Opacité <input type="range" min="0.2" max="1" step="0.05" id="pm-o" value="' + o.opacite + '"></label>' +
      '<label class="sous"><input type="checkbox" id="pm-av"' + (PH.avant ? ' checked' : '') + '> Voir l’avant</label><span style="flex:1"></span><button class="btn s p" data-a="garder">Enregistrer le photomontage</button></div>' +
      '<div style="position:relative;background:#111;border-radius:10px;overflow:hidden"><canvas id="pm-cv" style="width:100%;display:block"></canvas><div id="pm-3d" style="position:absolute;left:-10000px;top:0;width:800px;height:600px"></div></div>' +
      '<div class="sous" id="pm-info" style="margin-top:6px"></div>';
    var cv = $('#pm-cv', z), s = scenario(), R = resultat(s), V = null, img = null, rendu = null;
    function calcul() {
      var f = P.focalePx(o.focale35, p.l, p.h), sol = coinsOuvrage(s, R).map(function (c) { return [c[0] + o.dx, c[1] + o.dz]; });
      var po = P.pose(sol, p.mesures.calage, f, p.l / 2, p.h / 2);
      if (!po) { $('#pm-info', z).innerHTML = '<span style="color:var(--ko)">Calage impossible : les 4 points sont alignés ou confondus.</span>'; return null; }
      var cam = P.cameraThree(po, p.h);
      $('#pm-info', z).innerHTML = 'Appareil estimé à ' + fmt(Math.hypot(po.C[0], po.C[2]), 1) + ' m de l’ouvrage, ' + fmt(po.C[1], 1) + ' m au-dessus du lit (angle de champ ' + fmt(cam.fov, 0) + '°). ' + (po.C[1] < 0 ? '<span style="color:var(--ko)">Appareil sous le lit : vérifie l’ordre des 4 points.</span> ' : '') + 'Si l’ouvrage paraît trop haut ou trop bas, ajuste la focale (la focale du téléphone est en général 26 à 28 mm).';
      return cam;
    }
    function composer() {
      if (!img) return; cv.width = p.l; cv.height = p.h; var g = cv.getContext('2d'); g.drawImage(img, 0, 0, p.l, p.h);
      if (!PH.avant && rendu) { g.globalAlpha = o.opacite; g.drawImage(rendu, 0, 0, p.l, p.h); g.globalAlpha = 1; }
      g.font = Math.round(p.h / 40) + 'px Inter, Arial'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, p.h - p.h / 22, p.l, p.h / 22); g.fillStyle = '#1F7A52'; g.fillText((PH.avant ? 'État actuel' : 'Projet') + ' — ' + s.nom + ' — ' + (G.D().reglages.entreprise || ''), 10, p.h - p.h / 70);
    }
    function rendre() {
      var cam = calcul(); if (!cam || !window.FDR_3D || !FDR_3D.disponible()) { composer(); return; }
      if (!V) { V = FDR_3D.creer($('#pm-3d', z), {qualite: 'moyenne', decor: false, engins: false, efforts: false, cotes: false, phase: 4}); if (!V) { $('#pm-info', z).innerHTML += ' <span style="color:var(--ko)">3D indisponible sur cet ordinateur.</span>'; composer(); return; } V.maj(R, {}, {}); }
      var u = V.montage(cam, Math.min(2000, p.l), Math.round(Math.min(2000, p.l) * p.h / p.l)); charger(u).then(function (i) { rendu = i; composer(); });
    }
    urlPhoto(p).then(charger).then(function (i) { img = i; if (p.l !== i.naturalWidth) { echellerMesures(p.mesures, i.naturalWidth / p.l); p.l = i.naturalWidth; p.h = i.naturalHeight; } rendre(); });
    z.oninput = function (ev) { var t = ev.target; if (t.id === 'pm-f') { o.focale35 = +t.value; $('#pm-fv', z).textContent = t.value + ' mm'; clearTimeout(z._t); z._t = setTimeout(function () { sauver(); rendre(); }, 120); } if (t.id === 'pm-o') { o.opacite = +t.value; composer(); sauver(); } };
    z.onchange = function (ev) { var t = ev.target; if (t.id === 'pm-ph') { PH.photo = t.value; if (V) V.detruire(); montage(z, e); } if (t.id === 'pm-av') { PH.avant = t.checked; composer(); } };
    z.onclick = function (ev) {
      var a = ev.target.closest('[data-a=garder]'); if (!a || !img) return;
      PH.avant = false; composer();
      canvasBlob(cv, 0.88).then(function (b) {
        var n = nouvellePhoto({nom: 'Photomontage ' + s.nom, legende: 'Projet « ' + s.nom + ' » incrusté sur la photo ' + p.nom, etape: 'projet', date: aujourd(), l: cv.width, h: cv.height, mini: versCanvas(cv, 320).toDataURL('image/jpeg', 0.72), choix: {note: true, plans: false, devis: true, texture: false}, origine: p.id});
        return enregistrerOctets(n.id, b).then(function () { if (!DESK) URLS[n.id] = URL.createObjectURL(b); e.photos.push(n); sauver(); toast('Photomontage enregistré dans la photothèque (page de garde du devis et note de calcul).'); });
      });
    };
    var obs = new MutationObserver(function () { if (!document.body.contains(cv)) { if (V) V.detruire(); obs.disconnect(); } }); obs.observe(document.body, {childList: true, subtree: true});
  }

  /* ---------- 5. Modèle 3D importé ---------- */
  function vueNuage(z, e) {
    var N = NUAGES[e.id], mo = e.modele3d, s = scenario(), R = resultat(s), al = PH.alignNuage;
    var h = '<div class="grille g2"><div class="carte"><h3>Importer un modèle 3D du site</h3><p class="sous">Fichier <b>OBJ</b> ou <b>PLY</b> (nuage de points ou maillage) fabriqué à partir de tes photos par un logiciel gratuit de photogrammétrie (Meshroom, COLMAP sur PC) ou une appli de scan. Ton vieux Mac ne peut pas le calculer lui-même : le logiciel lit le résultat.</p>' +
      '<button class="btn p" data-a="imp">Choisir un fichier OBJ / PLY…</button>' + (mo ? '<p class="sous" style="margin-top:8px">Dernier modèle : <b>' + esc(mo.nom) + '</b> (' + esc(mo.format) + ', ' + fmt(mo.n, 0) + ' points' + (N ? '' : ' — à réimporter pour le revoir en 3D') + ').</p>' : '') + '</div>' +
      '<div class="carte"><h3>Mise en place</h3><div class="ch"><label>Axe vertical du fichier</label><select data-al="vertical"><option value="z"' + (al.vertical === 'z' ? ' selected' : '') + '>Z (Meshroom, géomètres)</option><option value="y"' + (al.vertical === 'y' ? ' selected' : '') + '>Y (scans de téléphone, Blender)</option></select></div>' +
      '<div class="ch"><label>Échelle (si le modèle n’est pas en mètres)</label><input type="number" step="any" data-al="echelle" value="' + al.echelle + '"></div>' +
      '<div class="ch"><label>Rotation supplémentaire</label><div class="u"><input type="number" step="5" data-al="rotation" value="' + al.rotation + '"><span>°</span></div></div>' +
      '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-al="auto"' + (al.auto ? ' checked' : '') + '> Trouver seul l’axe du ruisseau et le sens du courant</label>' + (N ? '<button class="btn s" data-a="recaler" style="margin-top:8px">Recaler</button>' : '') + '</div></div>';
    if (mo && mo.resultats) {
      var r = mo.resultats;
      h += '<div class="grille g3" style="margin-top:12px">' + carte2('Pente mesurée', fmt(r.pente * 100, 2) + ' %', 'sur ' + fmt(r.longueur, 1) + ' m de lit') + carte2('Volume retenu à la crête', fmt(r.volume, 1) + ' m³', 'crête à ' + fmt(s.H, 2) + ' m au-dessus du lit') + carte2('Déblai d’emprise', fmt(r.deblai, 1) + ' m³', 'fond de fouille à ' + fmt(s.ancrage || 0, 2) + ' m sous le lit') + '</div>' +
        '<div class="carte" style="margin-top:12px"><h3>Profils en travers tirés du modèle</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">' + r.sections.map(function (sc, i) { return '<div><div class="sous">PK ' + fmt(sc.pk, 1) + ' m · fond ' + fmt(sc.B, 2) + ' m · berge ' + fmt(sc.hb, 2) + ' m</div><svg viewBox="0 0 300 110" style="width:100%;background:#fff;border-radius:6px">' + miniProfil({pts: sc.pts}) + '</svg></div>'; }).join('') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn s p" data-a="pente">Mettre la pente dans le scénario</button><button class="btn s" data-a="volume">Mettre le volume retenu (réglementation)</button><button class="btn s" data-a="lit3d">Utiliser ces profils comme lit réel</button><button class="btn s" data-a="profil0">Profil à l’ouvrage → scénario et plans</button>' + (N ? '<button class="btn s" data-a="voir">Voir dans la maquette 3D</button>' : '') + '</div></div>';
    }
    z.innerHTML = h;
    function traiter(nuage, nom) {
      var A = P.aligner(nuage, al), g = P.mnt(A, 0.25), pl = P.profilLong(A, 0.5), et = P.etendue(A), bb = R.type.famille === 'poids' ? s.bb : 0.2;
      var pks = []; for (var x = Math.ceil(et.x0 + 1); x <= et.x1 - 1; x += Math.max(1, Math.round((et.x1 - et.x0) / 6))) pks.push(x); if (pks.indexOf(0) < 0) pks.push(0); pks.sort(function (a, b) { return a - b; });
      var sections = pks.map(function (pk) { var pts = P.sectionTransversale(A, pk, 0.3, 0.1); if (pts.length < 3) return null; var ymin = Math.min.apply(null, pts.map(function (q) { return q[1]; })); pts = pts.map(function (q) { return [q[0], q[1] - ymin]; }); var fond = pts.filter(function (q) { return q[1] < 0.08; }); return {pk: pk, pts: pts, B: fond.length ? fond[fond.length - 1][0] - fond[0][0] : 0, hb: Math.min(pts[0][1], pts[pts.length - 1][1])}; }).filter(Boolean);
      NUAGES[e.id] = P.souspartie(A, 150000);
      e.modele3d = {nom: nom, format: nuage.format, n: nuage.n, date: aujourd(), resultats: {pente: Math.max(0, pl.pente), longueur: et.x1 - et.x0, volume: P.volumeRetenue(g, s.H), deblai: P.deblai(g, 0, bb, -s.L / 2, s.L / 2, -(s.ancrage || 0)), sections: sections}};
      sauver(); vueNuage(z, e); toast('Modèle lu : ' + fmt(nuage.n, 0) + ' points, axe tourné de ' + fmt(A.angle, 0) + '°.');
      if (DESK && DESK.photoEcrire) { var S = NUAGES[e.id], buf = new Float32Array(S.n * 6); for (var i = 0; i < S.n; i++) { buf[6 * i] = S.x[i]; buf[6 * i + 1] = S.y[i]; buf[6 * i + 2] = S.z[i]; buf[6 * i + 3] = S.rgb ? S.rgb[3 * i] : -1; buf[6 * i + 4] = S.rgb ? S.rgb[3 * i + 1] : -1; buf[6 * i + 5] = S.rgb ? S.rgb[3 * i + 2] : -1; } DESK.photoEcrire('nuage-' + e.id, new Uint8Array(buf.buffer)); }
    }
    PH.lireModele = function (f) { toast('Lecture du modèle…'); return f.arrayBuffer().then(function (b) { var u8 = new Uint8Array(b), n = /\.ply$/i.test(f.name) ? P.lirePLY(u8) : P.lireOBJ(u8); if (!n.n) throw new Error('aucun point trouvé'); PH.brut = n; traiter(n, f.name); }).catch(function (er) { toast('Modèle illisible : ' + er.message); }); };
    z.onchange = function (ev) { var t = ev.target; if (t.dataset.al) { al[t.dataset.al] = t.type === 'checkbox' ? t.checked : t.dataset.al === 'vertical' ? t.value : Number(t.value) || (t.dataset.al === 'echelle' ? 1 : 0); } };
    z.oninput = null;
    z.onclick = function (ev) {
      var a = ev.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a;
      if (k === 'imp') { var i = document.createElement('input'); i.type = 'file'; i.accept = '.obj,.ply'; i.onchange = function () { if (i.files[0]) PH.lireModele(i.files[0]); }; i.click(); }
      if (k === 'recaler' && PH.brut) traiter(PH.brut, e.modele3d.nom);
      var r = e.modele3d && e.modele3d.resultats; if (!r) return;
      if (k === 'pente') { s.pente = Math.round(Math.max(0.0005, r.pente) * 10000) / 10000; sauver(); toast('Pente du scénario : ' + fmt(s.pente * 100, 2) + ' %.'); }
      if (k === 'volume') { s.volume = Math.round(r.volume); sauver(); toast('Volume retenu : ' + fmt(s.volume, 0) + ' m³ (onglet Réglementation).'); }
      if (k === 'lit3d') { e.profils = e.profils.filter(function (x) { return !x.modele; }).concat(r.sections.map(function (sc) { return {modele: true, pk: sc.pk, pts: sc.pts, source: e.modele3d.nom}; })); sauver(); toast(r.sections.length + ' profils ajoutés au lit réel.'); }
      if (k === 'profil0') { var s0 = r.sections.reduce(function (b, x) { return !b || Math.abs(x.pk) < Math.abs(b.pk) ? x : b; }, null); if (!s0) return; var fond = s0.pts.filter(function (q) { return q[1] < 0.08; }), mil = fond.length ? (fond[0][0] + fond[fond.length - 1][0]) / 2 : 0; s.profilReel = s0.pts.map(function (q) { return [Math.round((q[0] - mil) * 100) / 100, Math.round(q[1] * 100) / 100]; }); s.B = Math.max(0.2, Math.round(s0.B * 100) / 100); s.hBerge = Math.max(0.2, Math.round(s0.hb * 100) / 100); s.profilSource = e.modele3d.nom; sauver(); toast('Profil à l’ouvrage envoyé au scénario.'); }
      if (k === 'voir') aller('maquette');
    };
  }
  function chargerNuage(e) {
    if (NUAGES[e.id] || !e.modele3d || !DESK || !DESK.photoLire) return Promise.resolve(NUAGES[e.id] || null);
    return DESK.photoLire('nuage-' + e.id).then(function (u8) {
      if (!u8) return null; var f = new Float32Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)), n = f.length / 6, o = {n: n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), rgb: f[3] >= 0 ? new Float32Array(n * 3) : null};
      for (var i = 0; i < n; i++) { o.x[i] = f[6 * i]; o.y[i] = f[6 * i + 1]; o.z[i] = f[6 * i + 2]; if (o.rgb) { o.rgb[3 * i] = f[6 * i + 3]; o.rgb[3 * i + 1] = f[6 * i + 4]; o.rgb[3 * i + 2] = f[6 * i + 5]; } }
      NUAGES[e.id] = o; return o;
    });
  }

  /* ---------- 6. Suivi et visites ---------- */
  function suivi(z, e) {
    var ph = e.photos;
    if (!PH.cmp[0] && ph.length) PH.cmp[0] = ph[0].id; if (!PH.cmp[1] && ph.length > 1) PH.cmp[1] = ph[ph.length - 1].id;
    var A = trouver(PH.cmp[0]), Bp = trouver(PH.cmp[1]);
    var sel = function (k) { return '<select data-cmp="' + k + '">' + ph.map(function (p) { return '<option value="' + p.id + '"' + (PH.cmp[k] === p.id ? ' selected' : '') + '>' + dateFr(p.date) + ' — ' + esc(p.nom) + '</option>'; }).join('') + '</select>'; };
    var h = '<div class="carte"><h3>Comparer deux photos</h3>' + (ph.length < 2 ? '<div class="sous">Il faut au moins 2 photos.</div>' :
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px">Avant ' + sel(0) + ' Après ' + sel(1) + '<label class="sous"><input type="checkbox" id="cmp-cote"' + (PH.cmpCote ? ' checked' : '') + '> Côte à côte</label></div>' +
      (PH.cmpCote ? '<div class="grille g2"><img src="' + esc(urlSync(A)) + '" data-u="0" style="width:100%;border-radius:8px"><img src="' + esc(urlSync(Bp)) + '" data-u="1" style="width:100%;border-radius:8px"></div>' :
        '<div id="cmp" style="position:relative;max-width:1100px;border-radius:8px;overflow:hidden;user-select:none;touch-action:none;cursor:ew-resize"><img src="' + esc(urlSync(A)) + '" data-u="0" style="width:100%;display:block"><div id="cmp-b" style="position:absolute;inset:0;clip-path:inset(0 0 0 ' + PH.cmpPos + '%)"><img src="' + esc(urlSync(Bp)) + '" data-u="1" style="width:100%;height:100%;object-fit:cover;display:block"></div><div id="cmp-l" style="position:absolute;top:0;bottom:0;left:' + PH.cmpPos + '%;width:3px;background:#fff;box-shadow:0 0 4px #000"></div>' +
        '<span style="position:absolute;left:8px;top:8px" class="tag neutre">' + dateFr(A.date) + '</span><span style="position:absolute;right:8px;top:8px" class="tag neutre">' + dateFr(Bp.date) + '</span></div>')) + '</div>';
    h += '<div class="carte" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Visites de l’ouvrage</h3><button class="btn s p" data-a="visite">+ Nouvelle visite</button></div>' +
      (e.visites.length ? '<table class="t"><thead><tr><th>Date</th><th>Par</th><th>Désordres</th><th>Photos</th><th></th></tr></thead><tbody>' + e.visites.slice().reverse().map(function (v) { var i = e.visites.indexOf(v); return '<tr><td>' + dateFr(v.date) + '</td><td>' + esc(v.par || '') + '</td><td>' + (v.desordres.filter(Boolean).length ? v.desordres.map(function (x, j) { return x ? esc(P.DESORDRES[j]) : ''; }).filter(Boolean).join(' · ') : '<span class="tag ok">aucun</span>') + '</td><td>' + (v.photos || []).length + '</td><td><button class="btn s" data-vis="' + i + '">Ouvrir</button> <button class="btn s p" data-vpdf="' + i + '">Fiche PDF</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="sous">Aucune visite. Une visite par an et après chaque forte crue est conseillée (voir le guide de surveillance des petits barrages dans la bibliothèque).</div>') + '</div>';
    z.innerHTML = h;
    $$('[data-u]', z).forEach(function (im) { urlPhoto(im.dataset.u === '0' ? A : Bp).then(function (u) { if (u) im.src = u; }); });
    var cmp = $('#cmp', z);
    if (cmp) { var go = false; var pos = function (ev) { var b = cmp.getBoundingClientRect(); PH.cmpPos = Math.max(0, Math.min(100, (ev.clientX - b.left) / b.width * 100)); $('#cmp-b', z).style.clipPath = 'inset(0 0 0 ' + PH.cmpPos + '%)'; $('#cmp-l', z).style.left = PH.cmpPos + '%'; }; cmp.onpointerdown = function (ev) { go = true; cmp.setPointerCapture(ev.pointerId); pos(ev); }; cmp.onpointermove = function (ev) { if (go) pos(ev); }; cmp.onpointerup = function () { go = false; }; }
    z.oninput = null;
    z.onchange = function (ev) { var t = ev.target; if (t.dataset.cmp) { PH.cmp[+t.dataset.cmp] = t.value; suivi(z, e); } if (t.id === 'cmp-cote') { PH.cmpCote = t.checked; suivi(z, e); } };
    z.onclick = function (ev) {
      var a = ev.target.closest('[data-a=visite]'); if (a) return ficheVisite(e, null);
      var o = ev.target.closest('[data-vis]'); if (o) return ficheVisite(e, +o.dataset.vis);
      var pd = ev.target.closest('[data-vpdf]'); if (pd) return pdfVisite(e, e.visites[+pd.dataset.vpdf]);
    };
  }
  function ficheVisite(e, i) {
    var v = i == null ? {date: aujourd(), par: G.D().reglages.nom || '', meteo: '', debit: '', desordres: P.DESORDRES.map(function () { return false; }), observations: '', actions: '', photos: e.photos.filter(function (p) { return p.date === aujourd(); }).map(function (p) { return p.id; })} : JSON.parse(JSON.stringify(e.visites[i]));
    voile('<h4>Visite de l’ouvrage</h4><div class="ch"><label>Date</label><input type="date" id="v-date" value="' + esc(v.date) + '"></div><div class="ch"><label>Par</label><input id="v-par" value="' + esc(v.par) + '"></div><div class="ch"><label>Débit observé</label><input id="v-deb" value="' + esc(v.debit) + '" placeholder="étiage, moyen, crue…"></div>' +
      '<div class="sous" style="margin-top:6px">Désordres constatés</div>' + P.DESORDRES.map(function (d, j) { return '<label style="display:flex;gap:6px;align-items:center;margin:2px 0"><input type="checkbox" data-ds="' + j + '"' + (v.desordres[j] ? ' checked' : '') + '> ' + esc(d) + '</label>'; }).join('') +
      '<div class="sous" style="margin-top:6px">Observations</div><textarea id="v-obs" rows="3" style="width:100%">' + esc(v.observations) + '</textarea><div class="sous">Travaux à prévoir</div><textarea id="v-act" rows="2" style="width:100%">' + esc(v.actions) + '</textarea>' +
      '<div class="sous" style="margin-top:6px">Photos de la visite</div><div style="display:flex;flex-wrap:wrap;gap:4px;max-height:150px;overflow:auto">' + e.photos.map(function (p) { return '<label style="position:relative"><input type="checkbox" data-vp="' + p.id + '"' + (v.photos.indexOf(p.id) >= 0 ? ' checked' : '') + ' style="position:absolute;left:3px;top:3px"><img src="' + esc(p.mini || urlSync(p)) + '" style="width:80px;height:60px;object-fit:cover;border-radius:4px"></label>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">' + (i != null ? '<button class="btn d" data-x>Supprimer</button>' : '') + '<button class="btn" data-n>Annuler</button><button class="btn p" data-o>Enregistrer</button></div>', function (w) {
      $('.dlg', w).style.width = 'min(720px,96vw)'; $('.dlg', w).style.maxHeight = '86vh'; $('.dlg', w).style.overflow = 'auto';
      $('[data-n]', w).onclick = function () { w.remove(); };
      if (i != null) $('[data-x]', w).onclick = function () { e.visites.splice(i, 1); sauver(); w.remove(); rafraichir(); };
      $('[data-o]', w).onclick = function () {
        v.date = $('#v-date', w).value; v.par = $('#v-par', w).value; v.debit = $('#v-deb', w).value; v.observations = $('#v-obs', w).value; v.actions = $('#v-act', w).value;
        v.desordres = P.DESORDRES.map(function (_, j) { return $('[data-ds="' + j + '"]', w).checked; }); v.photos = $$('[data-vp]', w).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.vp; });
        if (i == null) e.visites.push(v); else e.visites[i] = v; sauver(); w.remove(); rafraichir(); toast('Visite enregistrée.');
      };
    });
  }
  function pdfVisite(e, v) {
    var ps = (v.photos || []).map(trouver).filter(Boolean);
    Promise.all(ps.map(urlPhoto)).then(function (us) {
      var s = scenario(), h = '<div style="font:10pt Inter,Arial;color:#111"><div style="display:flex;justify-content:space-between;border-bottom:2px solid #1F7A52;padding-bottom:6px;margin-bottom:10px"><div><b style="font-size:15pt;color:#1F7A52">' + esc(G.D().reglages.entreprise || '') + '</b><br>Fiche de visite d’ouvrage</div><div style="text-align:right">' + dateFr(v.date) + '<br>' + esc(v.par || '') + '</div></div>' +
        '<p><b>' + esc(e.nom) + '</b>' + (e.chantier ? ' — ' + esc(e.chantier) : '') + (e.commune ? ' — ' + esc(e.commune) : '') + '<br>Ouvrage : ' + esc(s.nom) + ' (' + esc(F.TYPES[s.type].nom) + '), H ' + fmt(s.H, 2) + ' m, L ' + fmt(s.L, 2) + ' m' + (v.debit ? '<br>Débit observé : ' + esc(v.debit) : '') + '</p>' +
        '<table style="width:100%;border-collapse:collapse">' + P.DESORDRES.map(function (d, j) { return '<tr><td style="border:1px solid #ccc;padding:3px 6px">' + esc(d) + '</td><td style="border:1px solid #ccc;padding:3px 6px;width:70px;text-align:center;font-weight:700;color:' + (v.desordres[j] ? '#B83A2E' : '#1F7A52') + '">' + (v.desordres[j] ? 'OUI' : 'non') + '</td></tr>'; }).join('') + '</table>' +
        (v.observations ? '<h3 style="color:#1F7A52">Observations</h3><p style="white-space:pre-wrap">' + esc(v.observations) + '</p>' : '') + (v.actions ? '<h3 style="color:#1F7A52">Travaux à prévoir</h3><p style="white-space:pre-wrap">' + esc(v.actions) + '</p>' : '') +
        (ps.length ? '<h3 style="color:#1F7A52">Photos</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + ps.map(function (p, i) { return '<figure style="margin:0;page-break-inside:avoid"><img src="' + esc(us[i]) + '" style="width:100%;border:1px solid #ccc"><figcaption style="font-size:8.5pt;color:#444">' + dateFr(p.date) + ' — ' + esc(p.legende || p.nom) + '</figcaption></figure>'; }).join('') + '</div>' : '') +
        '<p style="font-size:8pt;color:#666;margin-top:10px">Fiche établie avec La Force du Ruisseau ' + VERSION + '.</p></div>';
      imprimer(h, 'Visite-' + e.nom.replace(/[^\w\- ]+/g, '').slice(0, 40) + '-' + v.date + '.pdf', {pageSize: 'A4'});
    });
  }

  /* ---------------- Liens avec les autres rubriques ---------------- */
  function choisies(e, usage) { return ((e && e.photos) || []).filter(function (p) { return p.choix && p.choix[usage]; }); }
  /* Précharge les photos choisies (note, plans, devis) puis rappelle « fin » si de nouvelles URL sont prêtes */
  function precharger(e, usage, fin) { var l = choisies(e, usage).filter(function (p) { return !p.src && !URLS[p.id]; }); if (!l.length) return; Promise.all(l.map(urlPhoto)).then(function () { if (fin) fin(); }); }
  function pourDocuments(e, usage) { return choisies(e, usage).map(function (p) { return {url: urlSync(p), legende: p.legende || p.nom, date: p.date, etape: P.ETAPES[p.etape] || '', nom: p.nom}; }); }
  function extra3D(e, opt) {
    var x = {};
    if (!e) return x;
    if (e.profils && e.profils.length && opt.litReel !== false) x.lit = e.profils;
    if (opt.photos !== false) x.panneaux = (e.photos || []).filter(function (p) { return p.pos; }).map(function (p) { return {id: p.id, pos: p.pos, dir: p.dir || 0, url: p.mini || urlSync(p), titre: (p.nom || 'Photo') + (p.date ? ' · ' + dateFr(p.date) : ''), l: p.l, h: p.h}; });
    var t = choisies(e, 'texture')[0]; if (t) x.texBerge = urlSync(t);
    if (NUAGES[e.id] && opt.nuage !== false) { x.nuage = NUAGES[e.id]; x.terrainNuage = !!opt.terrainNuage; }
    return x;
  }
  /* Sauvegarde complète : données + photos + modèles 3D */
  function sauvegardeZip() {
    if (REDUIT) { toast('La page Claude ne peut pas enregistrer de fichier : fais la sauvegarde complète dans l’appli installée.'); return Promise.resolve(); }
    var fichiers = [{nom: 'sauvegarde.json', data: JSON.stringify(G.D())}], liste = [];
    G.D().etudes.forEach(function (e) { (e.photos || []).forEach(function (p) { if (!p.src) liste.push(p); }); });
    toast('Préparation de la sauvegarde complète (' + liste.length + ' photo(s))…');
    return liste.reduce(function (pr, p) { return pr.then(function () { return octetsPhoto(p).then(function (u8) { if (u8) fichiers.push({nom: 'photos/' + p.id + '.jpg', data: u8 instanceof Uint8Array ? u8 : new Uint8Array(u8)}); }).catch(function () {}); }); }, Promise.resolve())
      .then(function () { return G.D().etudes.reduce(function (pr, e) { return pr.then(function () { if (!e.modele3d || !DESK || !DESK.photoLire) return; return DESK.photoLire('nuage-' + e.id).then(function (u8) { if (u8) fichiers.push({nom: 'modeles/nuage-' + e.id + '.bin', data: u8}); }); }); }, Promise.resolve()); })
      .then(function () { var z = P.ecrireZip(fichiers); telecharger('La-Force-du-Ruisseau-complet-' + aujourd() + '.zip', z, 'application/zip'); toast('Sauvegarde complète : ' + (fichiers.length - 1) + ' fichier(s) joint(s), ' + fmt(z.length / 1048576, 1) + ' Mo.'); });
  }
  function restaurerZip(fin) {
    var i = document.createElement('input'); i.type = 'file'; i.accept = '.zip,application/zip';
    i.onchange = function () { var f = i.files[0]; if (!f) return; f.arrayBuffer().then(function (b) { return P.lireZip(new Uint8Array(b)); }).then(function (lst) {
      var js = lst.find(function (x) { return x.nom === 'sauvegarde.json'; }); if (!js) throw new Error('pas de sauvegarde.json dans le zip');
      var d = window.FDR_MIGRER(JSON.parse(new TextDecoder().decode(js.data))), n = 0;
      d.etudes.forEach(function (e) { var k = G.D().etudes.findIndex(function (x) { return x.id === e.id; }); if (k >= 0) G.D().etudes[k] = e; else G.D().etudes.push(e); n++; });
      if (d.prix && d.prix.length) G.D().prix = d.prix; if (d.biblio) G.D().biblio = d.biblio;
      return lst.filter(function (x) { return /^(photos|modeles)\//.test(x.nom); }).reduce(function (pr, x) { return pr.then(function () { var id = x.nom.replace(/^.*\//, '').replace(/\.(jpg|bin)$/, ''); if (DESK && DESK.photoEcrire) return DESK.photoEcrire(id, x.data); MEM[id] = new Blob([x.data], {type: 'image/jpeg'}); }); }, Promise.resolve()).then(function () { sauver(); if (fin) fin(); toast(n + ' étude(s) et ' + lst.filter(function (x) { return /^photos\//.test(x.nom); }).length + ' photo(s) restaurées.'); });
    }).catch(function (er) { toast('Sauvegarde illisible : ' + er.message); }); };
    i.click();
  }
  window.FDR_PHOTOS_IHM = {extra3D: extra3D, pourDocuments: pourDocuments, precharger: precharger, sauvegardeZip: sauvegardeZip, restaurerZip: restaurerZip, chargerNuage: chargerNuage, urlPhoto: urlPhoto, detail: detail, exemples: exemples, importer: importer};
};
