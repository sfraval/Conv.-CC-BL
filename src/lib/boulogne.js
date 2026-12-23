// Convention d'assistance dite de « Boulogne » : calcul, sans interface.
// Texte appliqué : modèle de police de France Assureurs, convention annexée,
// chapitres I à III, articles 1 à 9. Banc d'essai : tests/banc-boulogne.mjs.
import { n } from "./nombres.js";

// Article 7. Une valeur par coefficient : le choix affiché reste celui qui a été fait.
export const M_OPTS = [
  { coeff: "1", label: "Forces 0 à 4 : 1" },
  { coeff: "1.3", label: "Forces 5 et 6, ou brume épaisse par temps calme : 1,3" },
  { coeff: "1.75", label: "Forces 7 et 8 : 1,75" },
  { coeff: "2.2", label: "Force 9 : 2,2" },
  { coeff: "3", label: "Force 10 et au-dessus : 3" },
  { coeff: "moyen", label: "Temps variable : coefficient moyen, à saisir" },
];

export function calculBoulogne(d, kb) {
  const alertes = [], bloquants = [];
  const w = n(d.W), v = n(d.V), h = n(d.H), a = n(d.A), r = n(d.R), k = n(kb);
  if (w <= 0) bloquants.push("Puissance de l'assistant non saisie.");
  else if (w <= 700) alertes.push("Puissance de 700 CV ou moins : la convention de Boulogne s'applique au-dessus de 700 CV.");
  if (h <= 0) bloquants.push("Heures sur les lieux de pêche (H) non saisies.");
  if (k <= 0) bloquants.push("Coefficient Kb non saisi.");
  if (d.perdition) bloquants.push("Navire en perdition : la convention ne s'applique pas (chapitre III).");

  // Poste X, articles 1 à 4 ; p limité à 1
  const p = Math.min(n(d.p), 1);
  if (r > 0 && p <= 0) alertes.push("Rapport p non saisi alors que R est rempli.");
  const Q = h > 0 ? v / h : 0;
  const T = a + r - 2 * p * r;
  if (T < 0) bloquants.push("Temps perdu T négatif : revoir A, R et p.");
  const X = Q * T;

  // Poste Y, articles 5 à 7 ; durée fictive de 12 heures au moins
  const m = d.m === "moyen" ? n(d.mMoyen) : n(d.m);
  if (m < 1 || m > 3) bloquants.push("Coefficient météo moyen à saisir, entre 1 et 3.");
  const drReel = n(d.drReel), dr = Math.max(drReel, 12);
  if (drReel <= 0) alertes.push("Durée du remorquage non saisie : le minimum de 12 heures est appliqué.");
  const I = w > 0 ? (w / 100) * ((8.5 * w + 16475) / (w + 350)) * k * (1 / 6.55957) : 0;
  const Y = I * dr * m;

  // Poste Z, articles 8 et 9 ; immobilisation : ventes des bateaux similaires,
  // moins 30 % de frais non exposés, moins les salaires économisés
  const immoDetail = d.immoMode === "detail";
  const fraisNonExposes = immoDetail ? 0.3 * n(d.immoVentes) : 0;
  const immoBrut = immoDetail ? n(d.immoVentes) - fraisNonExposes - n(d.immoSalaires) : n(d.immo);
  if (immoDetail && immoBrut < 0) alertes.push("Immobilisation : les frais et salaires économisés dépassent les ventes, comptée zéro.");
  const immo = Math.max(immoBrut, 0);
  const remorque = 0.25 * Y;
  const Z = n(d.avaries) + remorque + immo;

  // Chapitre I : jamais plus que la valeur des choses sauvées
  const avantPlafond = X + Y + Z;
  const valeurSauvee = n(d.valeurSauvee);
  const plafonnee = valeurSauvee > 0 && avantPlafond > valeurSauvee;
  if (plafonnee) alertes.push("Indemnité ramenée à la valeur des choses sauvées (chapitre I).");
  const total = plafonnee ? valeurSauvee : avantPlafond;
  return {
    Q, T, p, X, I, m, Y, dr, drReel, drForcee: drReel < 12, remorque, immoDetail, fraisNonExposes, immo, Z,
    avantPlafond, valeurSauvee, plafonnee, total, alertes, bloquants,
  };
}
