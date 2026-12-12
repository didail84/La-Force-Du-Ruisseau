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
  var VERSION = '2.5.0';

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

  /* ---------- Socle 3.0 : Le Carrefour — nouveautés, prochainement, liens avec les autres logiciels ---------- */
  SC.conf.nouveautes = [{version: '2.5.0', date: '2026-12-12', lignes: [
    "Envoyer (📤 en bas de la fenêtre, Ctrl+Maj+E) : par WhatsApp ou par mail, avec le PDF de l’écran affiché ; carnet de contacts commun à tous les logiciels.",
    "Imprimer (🖨, Ctrl+P) : avec l’en-tête de la société, la date, les numéros de page et la mention © DIDIER BELTRAN en pied de page.",
    "Documents et photos (📎, Ctrl+Maj+J) : pièces jointes rangées par dossier ; Numériser avec le scanner de l’ordinateur, la caméra ou une photo — recadrée, contrastée, plusieurs pages réunies en un seul PDF."
  ]}, {version: '2.4.1', date: '2026-12-09', lignes: [
    'Mention de propriété en bas de la fenêtre : © DIDIER BELTRAN — Toute reproduction et modification du logiciel est interdite.',
    'Fiabilité : une hauteur ou une dimension impossible (ex. 99 999 999 999 m) ne fige plus le logiciel : la valeur est ramenée à sa limite et signalée.',
    'Maquette 3D : au-delà de 4 000 cages, un bloc par rangée (évite le plantage de la fenêtre sur un très grand ouvrage).',
    'Banc d’essai : 4 nouveaux cas (sédiments, séisme, pieux bois, laminage de crue) ajoutés grâce au « test du test ».'
  ]}, {version: '2.4.0', date: '2026-12-05', lignes: [
    {texte: 'Le Carrefour (Ctrl+Maj+K) : tous vos logiciels en tuiles, « Reprendre » là où vous en étiez, chercher dans tous les logiciels, santé de l’ensemble, copie de toutes les sauvegardes sur clé USB ou NAS.', aller: function () { window.Socle.carrefour.ouvrir(); }},
    {texte: 'Réglages communs : thème, taille du texte, densité, langue, niveau d’affichage, clé de l’assistant IA, code de verrouillage, profils et en-tête société (PDF, devis) — changés une fois, appliqués dans tous les logiciels.', aller: function () { window.Socle.ui.reglages('communs'); }},
    {texte: 'Fenêtre : Ctrl+Alt+← → ↑ ↓ rangent la fenêtre sur une moitié de l’écran (Ctrl+Alt+Entrée : grande), bords des panneaux à tirer à la souris, dispositions mémorisées, mode chantier à gros boutons (Ctrl+Alt+M).', aller: function () { window.Socle.fenetre.ouvrirDispositions(); }},
    'Passer d’un logiciel à l’autre : Ctrl+Maj+1 à 9 pour vos favoris, « Côte à côte » pour en ouvrir un à droite de celui-ci, fiche chantier commune, presse-papiers chantier.',
    'Niveau d’affichage des calculs : Simple (la réponse en clair), Détail ou Expert (Réglages communs › Affichage).',
    {texte: 'Prochainement : votez pour les nouveautés qui vous serviraient et notez vos idées (Ctrl+K › « Mon idée »).', aller: function () { window.Socle.carrefour.ouvrirProchainement(); }}
  ]}].concat(SC.conf.nouveautes || []);
  SC.conf.prochainement = [
    {id: "remous", titre: "Courbe de remous", texte: "Hauteur d’eau en amont du seuil sur toute la retenue (Manning multi-sections)."},
    {id: "poissons", titre: "Passe à poissons dimensionnée", texte: "Bassins successifs, chutes et débit d’attrait."},
    {id: "production", titre: "Production annuelle d’électricité", texte: "Selon la courbe des débits classés du ruisseau."}
  ];
})();
