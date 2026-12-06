// =====================================================================
// Daily Art — widget Scriptable pour l'écran verrouillé de l'iPhone
// Deux rectangles côte à côte, avec le même script :
//   - rectangle « 1 » (gauche) : une musique classique ou un film créé
//     ce jour-là (date complète, œuvre, auteur, type) ;
//   - rectangle « 2 » (droite) : une œuvre d'art de la MÊME ANNÉE
//     (année, œuvre, auteur ou ville, type).
// Toucher un rectangle ouvre l'article Wikipédia de ce qu'il affiche.
// Les faits sont lus en ligne dans facts.json (sur GitHub).
//
// Paramètre du widget (ligne « Parameter » dans les réglages du widget) :
//   "1" → rectangle de gauche ; "2" → rectangle de droite.
// =====================================================================

// ---------- Réglages ----------

// Adresse « brute » du fichier de faits sur GitHub
const URL_FAITS = "https://raw.githubusercontent.com/MattMaal/daily-art/main/facts.json";

// Mode test : mettre une clé "MM-JJ" (ex. "12-05") pour simuler ce jour-là.
// Laisser null pour utiliser la vraie date du jour.
const DATE_TEST = null;

// Noms des mois en français (la case 0 est vide : janvier = 1)
const MOIS = ["", "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// ---------- 1. Trouver la clé du jour ----------

// Transforme une date en clé "MM-JJ" (ex. 4 décembre → "12-04")
function cleDuJour(date) {
  const mois = String(date.getMonth() + 1).padStart(2, "0"); // getMonth() compte de 0 à 11
  const jour = String(date.getDate()).padStart(2, "0");
  return mois + "-" + jour;
}

const maintenant = new Date();
const cle = DATE_TEST ?? cleDuJour(maintenant);

// ---------- 2. Télécharger les faits ----------

let faitsDuJour = [];
let messageErreur = null;

try {
  const tousLesFaits = await new Request(URL_FAITS).loadJSON();
  faitsDuJour = tousLesFaits[cle] ?? []; // liste vide si le jour n'existe pas
} catch (erreur) {
  messageErreur = "Pas de connexion";
}

// ---------- 3. Choisir le fait du moment ----------

// Le paramètre saisi dans les réglages du widget ("1", "2" ou rien)
const position = (args.widgetParameter ?? "").trim();

// Les DEUX rectangles choisissent le même fait de gauche, selon l'heure :
// avec 2 faits (musique puis film), heures paires → musique, impaires → film.
// Ainsi, le rectangle de droite montre toujours l'œuvre d'art de la même
// année que le rectangle de gauche.
let fait = null;
if (faitsDuJour.length > 0) {
  fait = faitsDuJour[maintenant.getHours() % faitsDuJour.length];
}

// ---------- 4. Petite fonction d'affichage (3 lignes) ----------

// Ajoute au widget : une ligne en gras (date ou année), le titre de l'œuvre,
// puis l'auteur et le type en plus petit, côte à côte.
function afficher(widget, texteHaut, oeuvre, auteur, type) {
  const ligneHaut = widget.addText(texteHaut);
  ligneHaut.font = Font.boldSystemFont(13);

  const ligneOeuvre = widget.addText(oeuvre);
  ligneOeuvre.font = Font.semiboldSystemFont(14);
  ligneOeuvre.lineLimit = 1;
  ligneOeuvre.minimumScaleFactor = 0.6; // réduit si le titre est trop long

  const ligneBas = widget.addStack();
  ligneBas.layoutHorizontally();
  ligneBas.centerAlignContent();

  if (auteur) {
    const texteAuteur = ligneBas.addText(auteur);
    texteAuteur.font = Font.systemFont(12);
    texteAuteur.lineLimit = 1;
    texteAuteur.minimumScaleFactor = 0.7;
    ligneBas.addText("  ·  ").font = Font.systemFont(10);
  }
  const texteType = ligneBas.addText(type);
  texteType.font = Font.systemFont(10);
  texteType.textOpacity = 0.7; // un peu plus discret
}

// ---------- 5. Construire le widget ----------

const widget = new ListWidget();

if (messageErreur) {
  widget.addText(messageErreur);
} else if (fait === null) {
  const ligne = widget.addText("Daily Art : aucun fait aujourd'hui");
  ligne.font = Font.systemFont(11);
  ligne.textOpacity = 0.7;
} else if (position === "2") {
  // Rectangle de droite : l'œuvre d'art de la même année
  // (rien du tout si aucune œuvre assez célèbre n'existe pour cette année)
  if (fait.art) {
    afficher(widget, String(fait.art.annee), fait.art.oeuvre, fait.art.auteur, fait.art.type);
    widget.url = fait.art.source; // toucher → article Wikipédia de l'œuvre d'art
  }
} else {
  // Rectangle de gauche (paramètre « 1 » ou vide) : le fait du jour
  const [mois, jour] = cle.split("-");
  const texteDate = Number(jour) + " " + MOIS[Number(mois)] + " " + fait.annee;
  afficher(widget, texteDate, fait.oeuvre, fait.auteur, fait.type);
  widget.url = fait.source; // toucher → article Wikipédia du fait
}

// Demander à iOS de rafraîchir au début de l'heure suivante
// (pour l'alternance, et pour changer de jour après minuit).
// iOS décide du moment exact : cela peut arriver un peu plus tard.
const heureSuivante = new Date(maintenant);
heureSuivante.setHours(maintenant.getHours() + 1, 0, 0, 0);
widget.refreshAfterDate = heureSuivante;

// ---------- 6. Afficher ----------

if (config.runsInAccessoryWidget || config.runsInWidget) {
  // Lancé depuis l'écran verrouillé (ou d'accueil) : on donne le widget à iOS
  Script.setWidget(widget);
} else if (typeof widget.presentAccessoryRectangular === "function") {
  // Lancé depuis l'application : aperçu au format écran verrouillé
  await widget.presentAccessoryRectangular();
} else {
  // Ancienne version de Scriptable : aperçu au format petit widget
  await widget.presentSmall();
}

Script.complete();
