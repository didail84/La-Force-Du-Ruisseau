'use strict';
/*
 * La Force du Ruisseau — application de bureau (Windows / macOS / Linux).
 * La page vit dans « app/ » et s'ouvre à l'adresse fixe app://la-force-du-ruisseau/index.html,
 * pour que les études enregistrées (localStorage) soient retrouvées à chaque lancement.
 * La même page sert aussi de page Claude (mode réduit) : une seule base de code.
 */
const {app, BrowserWindow, protocol, net, shell, ipcMain, dialog, Menu, screen, Notification} = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const {pathToFileURL} = require('node:url');

const PKG = require('./package.json');
const CFG = PKG.desktop || {};
const SCHEME = 'app';
const HOST = CFG.host || 'local';
const APP_DIR = path.join(__dirname, 'app');
const START_URL = `${SCHEME}://${HOST}/index.html`;

/* Banc d'essai (npm test) : fenêtre cachée, données dans un dossier temporaire vide */
const BANC = process.argv.includes('--banc-essai');
if (BANC) app.setPath('userData', path.join(require('node:os').tmpdir(), `${PKG.name}-banc-essai-${process.pid}`));

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: {standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true}
}]);

if (!BANC && !app.requestSingleInstanceLock()) app.quit();

let win = null;

/* ---------- Fichiers de l'appli ---------- */
function serveApp() {
  protocol.handle(SCHEME, async (req) => {
    const u = new URL(req.url);
    if (u.host !== HOST) return new Response('Introuvable', {status: 404});
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('Interdit', {status: 403});
    try {
      await fs.access(file);
      return net.fetch(pathToFileURL(file).toString());
    } catch (e) {
      return new Response('Introuvable', {status: 404});
    }
  });
}

/* ---------- Liens externes : dans le navigateur habituel ---------- */
const isAppUrl = (url) => url.startsWith(`${SCHEME}://${HOST}/`);
function openOutside(url) { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); }
function guardWindow(w) {
  w.webContents.setWindowOpenHandler(({url}) => { openOutside(url); return {action: 'deny'}; });
  w.webContents.on('will-navigate', (ev, url) => { if (!isAppUrl(url)) { ev.preventDefault(); openOutside(url); } });
}

/* ---------- Fonctions réservées à l'appli installée (window.fdrDesk) ---------- */
function setupIpc() {
  /* 2.2 : photos du site, rangées dans le dossier des données de l'appli (pas dans la sauvegarde JSON) */
  const dossierPhotos = () => path.join(app.getPath('userData'), 'photos');
  const idOk = (id) => /^[\w-]{3,80}$/.test(String(id || ''));
  ipcMain.handle('desk:photo-ecrire', async (ev, id, data) => {
    if (!idOk(id)) throw new Error('identifiant de photo invalide');
    await fs.mkdir(dossierPhotos(), {recursive: true});
    await fs.writeFile(path.join(dossierPhotos(), id + (String(id).startsWith('nuage-') ? '.bin' : '.jpg')), Buffer.from(data));
    return true;
  });
  ipcMain.handle('desk:photo-lire', async (ev, id) => {
    if (!idOk(id)) return null;
    try { const b = await fs.readFile(path.join(dossierPhotos(), id + (String(id).startsWith('nuage-') ? '.bin' : '.jpg'))); return new Uint8Array(b); } catch (e) { return null; }
  });
  ipcMain.handle('desk:photo-supprimer', async (ev, id) => {
    if (!idOk(id)) return false;
    try { await fs.unlink(path.join(dossierPhotos(), id + (String(id).startsWith('nuage-') ? '.bin' : '.jpg'))); return true; } catch (e) { return false; }
  });
  ipcMain.handle('desk:photo-dossier', async () => { await fs.mkdir(dossierPhotos(), {recursive: true}); shell.openPath(dossierPhotos()); return dossierPhotos(); });
  /* Fiche PDF : impression de la page en PDF, enregistrée où l'utilisateur veut */
  ipcMain.handle('desk:pdf', async (ev, nom, format) => {
    const sender = BrowserWindow.fromWebContents(ev.sender);
    const propre = String(nom || 'Fiche.pdf').replace(/[^\p{L}\p{N} ._-]+/gu, '').slice(0, 90) || 'Fiche.pdf';
    const r = await dialog.showSaveDialog(sender, {
      title: 'Enregistrer la fiche PDF',
      defaultPath: path.join(app.getPath('documents'), propre.endsWith('.pdf') ? propre : propre + '.pdf'),
      filters: [{name: 'PDF', extensions: ['pdf']}]
    });
    if (r.canceled || !r.filePath) return false;
    const f = format || {};
    const data = await ev.sender.printToPDF({pageSize: f.pageSize || 'A4', landscape: !!f.landscape, printBackground: true, margins: {marginType: 'default'}, displayHeaderFooter: false, preferCSSPageSize: true});
    await fs.writeFile(r.filePath, data);
    shell.openPath(r.filePath);
    return true;
  });
}

/* ---------- Taille et position de la fenêtre mémorisées ---------- */
const fenetreFichier = () => path.join(app.getPath('userData'), 'fenetre.json');
function lireFenetre() {
  try {
    const f = JSON.parse(fsSync.readFileSync(fenetreFichier(), 'utf8'));
    const ecran = screen.getDisplayMatching(f).workArea;
    if (f.x < ecran.x - 50 || f.y < ecran.y - 50 || f.x > ecran.x + ecran.width - 100 || f.y > ecran.y + ecran.height - 100) return {width: f.width, height: f.height};
    return f;
  } catch (e) { return {width: 1400, height: 900}; }
}
function memoriserFenetre(w) {
  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(() => { try { if (!w.isDestroyed() && !w.isMinimized()) fsSync.writeFileSync(fenetreFichier(), JSON.stringify({...w.getNormalBounds(), max: w.isMaximized()})); } catch (e) { /* rien */ } }, 400); };
  w.on('resize', save); w.on('move', save); w.on('maximize', save); w.on('unmaximize', save);
}

/* ---------- Nouvelle version sur GitHub ? (compatible Relais) ---------- */
const newer = (a, b) => {
  const pa = String(a).replace(/^v/i, '').split('.').map(Number), pb = String(b).replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
};
async function checkUpdate() {
  if (!CFG.repo) return;
  try {
    const r = await net.fetch(`https://api.github.com/repos/${CFG.repo}/releases/latest`, {headers: {'Accept': 'application/vnd.github+json', 'User-Agent': PKG.name}});
    if (!r.ok) return;
    const rel = await r.json();
    if (!rel.tag_name || !newer(rel.tag_name, app.getVersion())) return;
    const {response} = await dialog.showMessageBox(win, {
      type: 'info', buttons: ['Télécharger', 'Plus tard'], defaultId: 0, cancelId: 1,
      message: `Une nouvelle version de ${PKG.productName} est disponible (${rel.tag_name.replace(/^v/i, '')}).`,
      detail: `Tu as la version ${app.getVersion()}. Tes études sont conservées lors de la mise à jour.`
    });
    if (response === 0) shell.openExternal(rel.html_url);
  } catch (e) { /* hors ligne : on réessaiera au prochain lancement */ }
}

/* ---------- Fenêtre principale ---------- */
function createWindow() {
  const args = [];
  if (CFG.api) args.push('--desk-api=' + CFG.api);
  const pos = BANC ? {width: 1400, height: 900} : lireFenetre();
  win = new BrowserWindow({
    ...pos, minWidth: 380, minHeight: 500,
    title: PKG.productName, backgroundColor: CFG.background || '#111111', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, additionalArguments: args, spellcheck: true}
  });
  guardWindow(win);
  if (!BANC) { memoriserFenetre(win); win.once('ready-to-show', () => { if (pos.max) win.maximize(); win.show(); }); }
  win.on('page-title-updated', (e) => e.preventDefault());
  if (BANC) require('./tests/banc-essai.js')(win, PKG);
  win.loadURL(START_URL);
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  app.setName(PKG.productName);
  app.userAgentFallback = app.userAgentFallback.normalize('NFD').replace(/[^\x20-\x7E]/g, '');
  /* Les menus Fichier / Édition / Affichage / Outils / Aide sont dans la page (identiques dans la page Claude) */
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  serveApp();
  setupIpc();
  require('./socle-main.js').installer({app, ipcMain, shell, dialog, Notification, PKG, fenetre: () => win});
  createWindow();
  if (!BANC) setTimeout(checkUpdate, 8000);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); else if (win) win.show(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
