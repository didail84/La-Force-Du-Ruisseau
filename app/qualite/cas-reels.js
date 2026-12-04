/*
 * La Force du Ruisseau — ouvrages réels servant de référence.
 * Pour chaque ouvrage réalisé (ou vérifié par un bureau d'études) : ce qui est
 * saisi dans le logiciel (scenario) et les valeurs connues (reel). Le banc
 * d'essai vérifie que le logiciel retombe sur ces chiffres, à la tolérance près.
 *
 * Exemple (à remplacer par un vrai ouvrage fourni par Didier) :
 *   {nom: 'Seuil gabions ruisseau de X — 2025 (note BET Y)',
 *    scenario: {type: 'gabion', H: 1.2, L: 4, bb: 3, bc: 1, aUp: 1, B: 4, pente: 0.008, Qn: 0.3, Qc: 3},
 *    reel: {pousseeCrue: 45.2, glissementCrue: 1.42, lameCrue: 0.55},
 *    tolerance: 0.05}
 */
window.FDR_CAS_REELS = [
];
