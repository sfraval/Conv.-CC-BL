// Convention d'assistance dite de « Concarneau » : calcul, sans interface.
// Texte appliqué : modèle de police de France Assureurs, convention annexée,
// titres III et IV, et avenant (conditions de remboursement). Les étapes
// portent les numéros du titre III. Banc d'essai : tests/banc-concarneau.mjs.

import { n } from "./nombres.js";

export const VERSION_CONCARNEAU = "3.2.0";

// Paragraphe E. min = première puissance de la tranche ; une puissance
// décimale (conversion de kW) reste dans la tranche où elle est entrée.
// Le texte imprime « 400 et 499 CV » au m) puis « 450 et 499 CV » au n) :
// 400 à 449 retenu pour le m).
export const E_TABLE = [
  { min: 0, coeff: 1.0, label: "< 35 CV" },
  { min: 35, coeff: 1.15, label: "35 à 49 CV" },
  { min: 50, coeff: 1.22, label: "50 à 74 CV" },
  { min: 75, coeff: 1.3, label: "75 à 100 CV" },
  { min: 101, coeff: 1.4, label: "101 à 124 CV" },
  { min: 125, coeff: 1.5, label: "125 à 149 CV" },
  { min: 150, coeff: 1.6, label: "150 à 174 CV" },
  { min: 175, coeff: 1.7, label: "175 à 199 CV" },
  { min: 200, coeff: 1.85, label: "200 à 249 CV" },
  { min: 250, coeff: 2.0, label: "250 à 299 CV" },
  { min: 300, coeff: 2.15, label: "300 à 349 CV" },
  { min: 350, coeff: 2.3, label: "350 à 399 CV" },
  { min: 400, coeff: 2.4, label: "400 à 449 CV" },
  { min: 450, coeff: 2.55, label: "450 à 499 CV" },
  { min: 500, coeff: 2.75, label: "500 à 599 CV" },
  { min: 600, coeff: 3.0, label: "600 à 699 CV" },
  { min: 700, coeff: 3.25, label: "700 à 799 CV" },
  { min: 800, coeff: 3.4, label: "800 à 899 CV" },
];
export const coeffPuissance = (cv) => E_TABLE.filter((r) => cv >= r.min).pop() || E_TABLE[0];

// Paragraphe A, 4° : à partir de la force 6, à partir de la force 9.
export const A4_OPTS = [
  { coeff: "1", label: "Temps normal (force 0 à 5) : 1" },
  { coeff: "1.25", label: "Mauvais temps (force 6 à 8) : 1,25" },
  { coeff: "1.75", label: "Gros mauvais temps (à partir de la force 9) : 1,75" },
  { coeff: "moyen", label: "Temps variable : coefficient moyen, à saisir" },
];

// Paragraphe B : nombre entier de jours le plus proche.
export const coeffB = (j) => (j <= 10 ? 1 : j <= 12 ? 0.95 : 0.9);

// Paragraphe C : « Interpoler les coefficients ci-dessus entre deux jours
// entiers consécutifs. »
const C_JOURS = [[5, 1], [6, 0.98], [7, 0.94], [8, 0.84], [9, 0.65], [10, 0.3], [11, 0.15], [12, 0.07], [13, 0.03], [14, 0]];
export const coeffC = (j) => {
  if (j <= 5) return 1;
  if (j >= 14) return 0;
  const i = Math.floor(j) - 5;
  const [j0, c0] = C_JOURS[i], c1 = C_JOURS[i + 1][1];
  return c0 + (j - j0) * (c1 - c0);
};

const ATTENTE_MAX = 73.18;
const SEUIL_300_KW = 407.6; // CV, avenant 3° b) et 4°

// Une valeur par attente, séparées par « ; » : chaque attente a son plafond.
export const listeHeures = (v) =>
  String(v ?? "").split(/[;/+]/).map((x) => x.trim()).filter(Boolean).map(n).filter((x) => x > 0);

export function calculConcarneau(d, kc) {
  const alertes = [], bloquants = [];
  // Titre IV f) : déroutement effectif limité aux milles parcourus pour rejoindre l'assisté
  const N1saisi = n(d.N1), joindre = n(d.N1joindre);
  const n1 = joindre > 0 ? Math.min(N1saisi, joindre) : N1saisi;
  if (n1 < N1saisi) alertes.push("Déroutement ramené aux milles parcourus pour rejoindre l'assisté (titre IV, f).");
  if (d.perdition) bloquants.push("Navire en perdition : le barème ne s'applique pas (chapitre II).");
  if (!(kc > 0)) bloquants.push("Coefficient Kc non saisi.");
  const w = n(d.W), nrem = n(d.Nrem), dRef = n(d.dRefuge);
  const meteoMul = d.a4 === "moyen" ? n(d.a4moyen) : n(d.a4);
  if (d.a4 === "moyen" && (meteoMul < 1 || meteoMul > 1.75)) bloquants.push("Coefficient météo moyen à saisir, entre 1 et 1,75.");
  if (w >= 900) alertes.push("Puissance de 900 CV ou plus : la convention de Concarneau ne s'applique pas.");
  if (w <= 0) bloquants.push("Puissance de l'assistant non saisie.");

  // 1° indemnité de base A
  const A1 = 0.91 * n1;
  const milles_A2 = Math.min(5, nrem), A2 = 4.57 * milles_A2;
  const milles_A3a = Math.max(0, Math.min(nrem - 5, 45)), A3a = 1.22 * milles_A3a;
  const milles_A3b = Math.max(0, Math.min(nrem - 50, 350)), A3b = 0.91 * milles_A3b;
  const milles_A3c = Math.max(0, Math.min(nrem - 400, 200)), A3c = 0.61 * milles_A3c;
  const milles_A3d = Math.max(0, nrem - 600), A3d = 0.30 * milles_A3d;
  const A23 = A2 + A3a + A3b + A3c + A3d;
  const A23meteo = A23 * meteoMul;
  const A_total = A1 + A23meteo;

  // Jours : arrondis à l'entier le plus proche (B et C), puis équivalence sur
  // une marée de 14 jours. L'équivalence n'est pas arrondie pour C, qui
  // s'interpole ; B n'a que des jours entiers.
  const j = Math.max(1, Math.round(n(d.jours)));
  const dMaree = n(d.dureeMaree) > 0 ? n(d.dureeMaree) : 14;
  const joursEquiv = (j * 14) / dMaree;
  const joursB = Math.round(joursEquiv);
  const mareeCourte = !!d.maree4j || dMaree <= 4; // paragraphe F
  let B = coeffB(joursB);
  let C_coeff = d.portEtranger ? (joursB <= 12 ? 1 : 0.8) : coeffC(joursEquiv);
  if (mareeCourte) { B = 1; C_coeff = 1; }
  const apres_B = A_total * B; // 2°
  const C_val = 0.61 * dRef * C_coeff; // 3°

  // 4° immobilisation a) et b), attente d) : AVANT les coefficients
  const da = Math.ceil(n(d.da)), db = Math.ceil(n(d.db)); // demi-journée commencée comptée
  const D_a = 38.11 * da, D_b = 30.49 * db;
  if (da > 2) alertes.push("Alinéa a) : les premières 24 heures font deux demi-journées au plus.");
  if (da < 2 && db > 0) alertes.push("Alinéa b) : saisir d'abord les deux demi-journées des premières 24 heures.");
  if (da + db > 14) alertes.push("Immobilisation de plus de 7 jours : l'alinéa c) prévoit une indemnité sur justifications.");
  if (n(d.immoLong) > 0 && da + db > 0) alertes.push("Alinéa c) saisi en même temps que a) ou b) : vérifier que la même immobilisation n'est pas comptée deux fois.");
  const D_d_entree = Math.min(3.05 * n(d.hAttenteEntree), ATTENTE_MAX);
  const ruptures = listeHeures(d.hAttenteRupture);
  const D_d_rupture = ruptures.reduce((s, h) => s + Math.min(6.10 * h, ATTENTE_MAX), 0);
  const D_immo = D_a + D_b;
  const D_attente = D_d_entree + D_d_rupture;
  const apres_D = apres_B + C_val + D_immo + D_attente;

  const E = coeffPuissance(w);
  const apres_E = apres_D * E.coeff; // 5°
  const apres_Kc = apres_E * kc; // 6°
  const apres_cables = apres_Kc * 1.20; // 7°
  // 8° avaries, 9° immobilisation c)
  const avantPlafond = apres_cables + n(d.avaries) + n(d.immoLong);
  // Titre I : jamais plus que la valeur des choses sauvées
  const valeurSauvee = n(d.valeurSauvee);
  const plafonnee = valeurSauvee > 0 && avantPlafond > valeurSauvee;
  if (plafonnee) alertes.push("Indemnité ramenée à la valeur des choses sauvées (titre I).");
  const indemnite = plafonnee ? valeurSauvee : avantPlafond;

  // Remboursement par les assureurs du navire ASSISTÉ (avenant, 3° et 4°).
  // L'indemnité due à l'assistant, elle, ne change pas.
  const wAssiste = n(d.Wassiste);
  const isPetit = wAssiste > 0 && wAssiste <= SEUIL_300_KW;
  const npp = n(d.pannesPropulsives);
  const panneApplicable = isPetit;
  const coeffPanne = panneApplicable && npp >= 1 ? (npp === 1 ? 0.90 : npp === 2 ? 0.25 : 0) : 1;
  const chargeAssureur = indemnite * coeffPanne;
  const plafond_un_dixieme = isPetit ? 850 * kc : null;
  const dixieme = isPetit && d.appliquerPlafond ? Math.min(chargeAssureur / 10, plafond_un_dixieme) : 0;
  const part_assureur = chargeAssureur - dixieme;
  const part_assure = indemnite - part_assureur;

  return {
    N1: n1, N1saisi, avantPlafond, valeurSauvee, plafonnee, bloquants,
    A1, A2, milles_A2, A3a, milles_A3a, A3b, milles_A3b, A3c, milles_A3c, A3d, milles_A3d,
    A23, A23meteo, meteoMul, A_total, j, joursEquiv, joursB, mareeCourte, B, C_coeff, C_val, apres_B,
    da, db, D_a, D_b, D_immo, D_d_entree, ruptures, D_d_rupture, D_attente, apres_D,
    E, apres_E, apres_Kc, apres_cables, indemnite,
    coeffPanne, panneApplicable, chargeAssureur, dixieme, part_assureur, part_assure, plafond_un_dixieme, isPetit,
    alertes,
  };
}
