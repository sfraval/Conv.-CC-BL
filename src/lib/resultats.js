// Résultats joints à chaque dossier dans l'export JSON, en pleine précision :
// l'ERP refait le calcul de son côté et compare. Jamais gardés dans le navigateur.
import { calculBoulogne } from "./boulogne.js";
import { calculConcarneau } from "./concarneau.js";
import { calculPertes } from "./pertes.js";

export const VERSION_OUTIL = "3.2.0";

const choisir = (o, cles) => Object.fromEntries(cles.map((c) => [c, o[c]]));

export function resultatsDossier(dossier) {
  const d = dossier.data || {};
  let c, cles;
  if (dossier.type === "boulogne") {
    c = calculBoulogne(d, d.kb);
    cles = ["Q", "T", "X", "I", "m", "dr", "Y", "remorque", "immo", "Z", "avantPlafond", "total"];
  } else if (dossier.type === "concarneau") {
    c = calculConcarneau(d, Number(d.kc) || 0);
    cles = ["N1", "A_total", "B", "C_coeff", "C_val", "D_immo", "D_attente", "apres_cables", "avantPlafond", "indemnite", "part_assureur", "part_assure"];
  } else if (dossier.type === "pertes-peche") {
    c = calculPertes(d);
    cles = ["coeffPond", "caJourHist", "caBrutPerdu", "totalCharges", "totalEconomise", "chargesDeduire", "perteRetenue"];
  } else return null; // abordage : estimation interne, jamais transmise comme un résultat
  const calcule = c.bloquants.length === 0;
  const r = { versionOutil: VERSION_OUTIL, calcule, bloquants: c.bloquants, alertes: c.alertes, valeurs: calcule ? choisir(c, cles) : null };
  if (dossier.type === "pertes-peche" && calcule) r.charges = c.chargesDetail;
  return r;
}

export const avecResultats = (dossiers) => dossiers.map((x) => {
  const { resultats, ...reste } = x;
  const r = resultatsDossier(reste);
  return r ? { ...reste, resultats: r } : reste;
});
export const sansResultats = ({ resultats, ...reste }) => reste;
