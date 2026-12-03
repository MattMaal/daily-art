// =====================================================================
// Daily Art — widget Scriptable pour l'écran verrouillé de l'iPhone
// Affiche un fait d'histoire de l'art (peinture, musique, cinéma)
// lié à la date du jour. Les faits sont lus en ligne dans facts.json.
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

const cle = DATE_TEST ?? cleDuJour(new Date());

// ---------- 2. Télécharger les faits ----------

let faitsDuJour = [];
let messageErreur = null;

try {
  const tousLesFaits = await new Request(URL_FAITS).loadJSON();
  faitsDuJour = tousLesFaits[cle] ?? []; // liste vide si le jour n'existe pas
} catch (erreur) {
  messageErreur = "Pas de connexion";
}

// ---------- 3. Construire le widget ----------

const widget = new ListWidget();

if (messageErreur) {
  widget.addText(messageErreur);
} else if (faitsDuJour.length === 0) {
  widget.addText("Daily Art : aucun fait aujourd'hui");
} else {
  // Pour l'instant, on affiche toujours le premier fait du jour
  const fait = faitsDuJour[0];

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

// Demander à iOS de rafraîchir le widget après minuit (iOS décide du moment exact)
const demainMinuit = new Date();
demainMinuit.setHours(24, 0, 0, 0);
widget.refreshAfterDate = demainMinuit;

// ---------- 4. Afficher ----------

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
