@echo off
chcp 65001 >nul
title Installation de La Force du Ruisseau
echo ============================================
echo   Installation de La Force du Ruisseau
echo ============================================
echo.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [1/4] Node.js n'est pas installe : installation avec winget...
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo.
    echo ERREUR : impossible d'installer Node.js automatiquement.
    echo Installe-le a la main depuis https://nodejs.org ^(version LTS^), puis relance ce fichier.
    pause
    exit /b 1
  )
  echo Node.js installe. Ferme cette fenetre et relance Installer_Windows.bat.
  pause
  exit /b 0
) else (
  echo [1/4] Node.js est present.
)
echo [2/4] Telechargement des composants ^(quelques minutes^)...
call npm install
if errorlevel 1 ( echo ERREUR pendant npm install. Verifie la connexion Internet puis relance. & pause & exit /b 1 )
echo [3/4] Verification des calculs ^(banc d'essai^)...
call npm test
if errorlevel 1 ( echo ERREUR : le banc d'essai a trouve un calcul faux. Copie ce texte et colle-le dans Claude. & pause & exit /b 1 )
echo [4/4] Fabrication de l'installateur Windows...
call npm run dist:win
if errorlevel 1 ( echo ERREUR pendant la fabrication. Copie ce texte et colle-le dans Claude. & pause & exit /b 1 )
echo.
echo Termine ! L'installateur est dans le dossier « dist ». Ouverture...
for %%f in (dist\*.exe) do start "" "%%f"
pause
