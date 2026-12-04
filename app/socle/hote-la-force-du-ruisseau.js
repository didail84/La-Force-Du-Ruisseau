/*
 * La Force du Ruisseau — branchement du socle 2.0 (mode intégré)
 * ------------------------------------------------------------------
 * Le logiciel garde sa recherche Ctrl+K, ses raccourcis Ctrl+N / Ctrl+S / Ctrl+P, sa barre d'état,
 * son thème, son contrôle qualité 🛡 et sa sauvegarde .zip. Le socle ajoute :
 *  - sauvegardes automatiques dans Documents/Didail/Sauvegardes (une par jour, toutes les 30 min
 *    si modifié, avant chaque mise à jour), 2ᵉ copie vers un NAS ou Drive, restauration en un clic ;
 *  - Annuler / Rétablir (Ctrl+Z / Ctrl+Maj+Z) sur les études, corbeille 30 jours ;
 *  - base commune : les chantiers des études sont partagés avec Roseau Gestion, PhotoMaster… ;
 *  - journal des plantages, code de verrouillage, mode démo, Réglages communs (Ctrl+,).
 */
(function () {
  'use strict';
  var SC = window.Socle;
  if (!SC) return;
  var VERSION = '2.3.0';

  SC.init({
    logiciel: 'La Force du Ruisseau', version: VERSION, suite: 'chantier',
    cles: ['fdr-donnees'], depot: 'didail84/la-force-du-ruisseau',
    recharger: function () { location.reload(); },
    demo: {noms: ['nom', 'chantier', 'entreprise'], villes: ['commune'], prix: ['prix', 'pu', 'montant']}
  });
  /* Ctrl+K reste la recherche du logiciel */
  SC.raccourcis = SC.raccourcis.filter(function (r) { return ['Ctrl+K', 'Ctrl+Maj+D'].indexOf(r.combo) < 0; });
  SC.ui.installer({barre: false});
  var st = document.createElement('style');
  st.textContent = '.sc-panneau{bottom:30px}footer.etat .fdr-sc{background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:0 6px;opacity:.85}footer.etat .fdr-sc:hover{opacity:1;text-decoration:underline}';
  document.head.appendChild(st);

  function poser() {
    var b = document.querySelector('footer.etat'), v = document.getElementById('etat-ver');
    if (!b || b.querySelector('.fdr-sc')) return;
    var n = document.createElement('button'); n.type = 'button'; n.className = 'fdr-sc'; n.textContent = '🔔'; n.title = 'Notifications';
    n.onclick = function () { SC.notifications.ouvrirCentre(); };
    var x = document.createElement('button'); x.type = 'button'; x.className = 'fdr-sc'; x.textContent = '⚙ Sauvegardes et réglages';
    x.title = 'Réglages communs : sauvegardes, corbeille, base commune, verrouillage, mode démo (Ctrl+,)';
    x.onclick = function () { SC.ui.reglages(); };
    b.insertBefore(n, v || null); b.insertBefore(x, v || null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poser); else poser();

  function etudes() { try { return (window.FDR_IHM && FDR_IHM.donnees().etudes) || []; } catch (e) { return []; } }

  /* ---------- Base commune : le chantier de chaque étude ---------- */
  function partager() {
    SC.base.liste('chantier').then(function (liste) {
      var connus = liste.map(function (c) { return SC.u.norm(c.nom); });
      etudes().forEach(function (e) {
        var nom = (e.chantier || '').trim();
        if (!nom || /^exemple/i.test(nom) || connus.indexOf(SC.u.norm(nom)) >= 0) return;
        connus.push(SC.u.norm(nom));
        SC.base.enregistrer('chantier', {nom: nom, ville: e.commune || '', source: 'La Force du Ruisseau'}, true);
      });
    }).catch(function () {});
  }
  setTimeout(partager, 5000);
  SC.recherche.commande('Partager les chantiers des études dans la base commune', function () { partager(); SC.notifications.toast('Chantiers partagés', 'ok'); });

  /* ---------- Badges ---------- */
  SC.badges.definir({id: 'fdr-5-etudes', nom: '5 études de ruisseau', icone: '🌊', compteur: 'etude-creee', seuil: 5});
  var nb0 = etudes().length;
  SC.sur('modification', function () { var n = etudes().length; if (n > nb0) SC.badges.gagner('etude-creee', 5, 'Nouvelle étude'); nb0 = n; });

  /* ---------- Aide ---------- */
  SC.aide.page({titre: 'Sauvegardes, annuler, corbeille', texte: 'Bouton « ⚙ Sauvegardes et réglages » en bas (ou Ctrl+,) › Sauvegardes : une copie par jour, une toutes les 30 minutes si quelque chose a changé, une avant chaque mise à jour, dans Documents/Didail/Sauvegardes. Ctrl+Z annule la dernière modification des études, Ctrl+Maj+Z la rétablit. La sauvegarde complète .zip (avec les photos) reste dans le menu Sauvegarde.'});
  SC.aide.page({titre: 'Chantiers partagés', texte: 'Le chantier indiqué dans chaque étude est partagé avec Roseau Gestion, PhotoMaster, la Vigie des Risques… (fichier Documents/Didail/base-commune.json). Rien n’est jamais écrasé.'});
})();
