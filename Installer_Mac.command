#!/bin/bash
# Installation de La Force du Ruisseau sur Mac (double-clic)
cd "$(dirname "$0")"
echo "============================================"
echo "  Installation de La Force du Ruisseau"
echo "============================================"
if ! command -v node >/dev/null 2>&1; then
  echo "[1/4] Node.js n'est pas installé."
  echo "Télécharge la version LTS sur https://nodejs.org (fichier .pkg), installe-la, puis relance ce fichier."
  open "https://nodejs.org/fr/download"
  read -p "Appuie sur Entrée pour fermer…"
  exit 1
fi
echo "[1/4] Node.js est présent ($(node -v))."
echo "[2/4] Téléchargement des composants (quelques minutes)…"
npm install || { echo "ERREUR pendant npm install. Vérifie la connexion Internet puis relance."; read -p "Entrée pour fermer…"; exit 1; }
echo "[3/4] Vérification des calculs (banc d'essai)…"
npm test || { echo "ERREUR : le banc d'essai a trouvé un calcul faux. Copie ce texte et colle-le dans Claude."; read -p "Entrée pour fermer…"; exit 1; }
echo "[4/4] Fabrication de l'application Mac…"
npm run dist:mac || { echo "ERREUR pendant la fabrication. Copie ce texte et colle-le dans Claude."; read -p "Entrée pour fermer…"; exit 1; }
echo "Terminé ! Ouverture du fichier .dmg…"
open dist/*.dmg
read -p "Appuie sur Entrée pour fermer…"
