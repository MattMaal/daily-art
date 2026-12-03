// =====================================================================
// Daily Art — widget Scriptable pour l'écran verrouillé de l'iPhone
// Affiche un fait d'histoire de l'art (peinture, musique, cinéma)
// lié à la date du jour. Les faits sont lus en ligne dans facts.json.
//
// Paramètre du widget (ligne « Parameter » dans les réglages du widget) :
//   "1"   → affiche le 1er fait du jour (la peinture s'il y en a une)
//   "2"   → affiche le 2e fait ; s'il y en a 3, alterne entre le 2e et le 3e
//   vide  → alterne entre tous les faits du jour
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

// ---------- 3. Choisir le fait à afficher ----------

// Le paramètre saisi dans les réglages du widget ("1", "2" ou rien)
const position = (args.widgetParameter ?? "").trim();

// Liste des faits parmi lesquels ce widget peut choisir
let candidats;
if (position === "1") {
  candidats = faitsDuJour.slice(0, 1); // seulement le 1er
} else if (position === "2") {
  candidats = faitsDuJour.slice(1);    // le 2e et, s'il existe, le 3e
} else {
  candidats = faitsDuJour;             // tous
}

// Alternance selon l'heure : on garde le reste de la division (opérateur %)
// Ex. avec 2 candidats : heures paires → 1er, heures impaires → 2e
let fait = null;
if (candidats.length > 0) {
  fait = candidats[maintenant.getHours() % candidats.length];
}

// ---------- 4. Construire le widget ----------

const widget = new ListWidget();

if (messageErreur) {
  widget.addText(messageErreur);
} else if (faitsDuJour.length === 0) {
  widget.addText("Daily Art : aucun fait aujourd'hui");
} else if (fait === null) {
  // Widget « 2 » un jour où il n'y a qu'un seul fait
  const ligne = widget.addText("Daily Art : un seul fait aujourd'hui");
  ligne.font = Font.systemFont(11);
  ligne.textOpacity = 0.7;
} else {
  // Ligne 1 : la date complète, en gras (ex. « 5 décembre 1830 »)
  const [mois, jour] = cle.split("-");
  const texteDate = Number(jour) + " " + MOIS[Number(mois)] + " " + fait.annee;
  const ligneDate = widget.addText(texteDate);
  ligneDate.font = Font.boldSystemFont(13);

  // Ligne 2 : le titre de l'œuvre (réduit si trop long, sur une seule ligne)
  const ligneOeuvre = widget.addText(fait.oeuvre);
  ligneOeuvre.font = Font.semiboldSystemFont(14);
  ligneOeuvre.lineLimit = 1;
  ligneOeuvre.minimumScaleFactor = 0.6;

  // Ligne 3 : l'auteur, puis le type d'œuvre en plus petit, côte à côte
  const ligneBas = widget.addStack();
  ligneBas.layoutHorizontally();
  ligneBas.centerAlignContent();

  const texteAuteur = ligneBas.addText(fait.auteur);
  texteAuteur.font = Font.systemFont(12);
  texteAuteur.lineLimit = 1;
  texteAuteur.minimumScaleFactor = 0.7;

  const texteType = ligneBas.addText("  ·  " + fait.type);
  texteType.font = Font.systemFont(10);
  texteType.textOpacity = 0.7; // un peu plus discret
}

// Demander à iOS de rafraîchir au début de l'heure suivante
// (pour l'alternance, et pour changer de jour après minuit).
// iOS décide du moment exact : cela peut arriver un peu plus tard.
const heureSuivante = new Date(maintenant);
heureSuivante.setHours(maintenant.getHours() + 1, 0, 0, 0);
widget.refreshAfterDate = heureSuivante;

// ---------- 5. Afficher ----------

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
