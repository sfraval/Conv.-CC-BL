// Banc d'essai de la convention de Concarneau. Valeurs attendues calculées à
// la main d'après le texte (titres III et IV, avenant). Lancé avant chaque
// construction : un écart arrête la mise en ligne.
import { calculConcarneau as calc, coeffC, coeffPuissance } from "../src/lib/concarneau.js";

const base = { W: "475", N1: "260", Nrem: "260", a4: "1", jours: "3", dureeMaree: "14", dRefuge: "180",
  da: "0", db: "0", hAttenteEntree: "0", hAttenteRupture: "0", avaries: "1800", immoLong: "0",
  pannesPropulsives: "0", Wassiste: "500", appliquerPlafond: true };
const zero = { ...base, N1: "0", Nrem: "0", dRefuge: "0", avaries: "0" };
let ko = 0, ok = 0;
const v = (nom, obtenu, attendu, tol = 0.005) => {
  const bon = typeof attendu === "number" ? Math.abs(obtenu - attendu) <= tol : obtenu === attendu;
  if (bon) ok++; else ko++;
  console.log(`${bon ? "[ok]" : "[KO]"} ${nom} : ${typeof obtenu === "number" ? obtenu.toFixed(4) : obtenu} (attendu ${attendu})`);
};

v("cas de référence 2020, inchangé", calc(base, 8.44).indemnite, 17689.69);
// 2 x 38,11 = 76,22 ; x 2,55 x 9,06 x 1,20 = 2 113,09
v("immobilisation de 24 heures, avant les coefficients", calc({ ...zero, da: "2" }, 9.06).indemnite, 2113.09);
// (76,22 + 3 x 30,49 = 167,69) x 2,55 x 9,06 x 1,20 = 4 648,97
v("immobilisation de deux jours et demi", calc({ ...zero, da: "2", db: "3" }, 9.06).indemnite, 4648.97);
v("demi-journée commencée comptée en entier", calc({ ...zero, da: "1.2" }, 9.06).D_immo, 76.22);
v("alinéa c) ajouté après les coefficients", calc({ ...zero, immoLong: "5000" }, 9.06).indemnite, 5000);
// 5 x 4,57 = 22,85 ; x 1,75 = 39,9875
v("force 9", calc({ ...zero, Nrem: "5", a4: "1.75" }, 1).A23meteo, 39.9875);
v("temps variable, coefficient moyen 1,40", calc({ ...zero, Nrem: "5", a4: "moyen", a4moyen: "1,4" }, 1).A23meteo, 31.99);
v("météo : le déroutement n'est pas majoré", calc({ ...zero, N1: "100", a4: "1.75" }, 1).A_total, 91);
// 450 milles : 22,85 + 54,90 + 318,50 + 30,50 = 426,75
v("remorquage de 450 milles", calc({ ...zero, Nrem: "450" }, 1).A23, 426.75);
// 700 milles : 22,85 + 54,90 + 318,50 + 122 + 30 = 548,25
v("remorquage de 700 milles", calc({ ...zero, Nrem: "700" }, 1).A23, 548.25);
// 7 jours sur une marée de 12 : 8,1667 ; C = 0,84 - 0,1667 x 0,19 = 0,80833
v("coefficient C interpolé", calc({ ...base, jours: "7", dureeMaree: "12" }, 1).C_coeff, 0.808333, 1e-5);
v("coefficient C, jour entier", coeffC(9), 0.65);
v("coefficient C, 14 jours", coeffC(14), 0);
v("coefficient B, 11 jours", calc({ ...base, jours: "11" }, 1).B, 0.95);
v("coefficient B, 13 jours", calc({ ...base, jours: "13" }, 1).B, 0.9);
v("port étranger, 13 jours", calc({ ...base, jours: "13", portEtranger: true }, 1).C_coeff, 0.8);
v("marée moyenne de 4 jours : C égal à 1", calc({ ...base, jours: "3", dureeMaree: "4" }, 1).C_coeff, 1);
v("marée moyenne de 4 jours : B égal à 1", calc({ ...base, jours: "4", dureeMaree: "4" }, 1).B, 1);
// 8 h : 48,80 ; 14 h : 85,40 ramené à 73,18
v("deux attentes, un plafond chacune", calc({ ...zero, hAttenteRupture: "8 ; 14" }, 1).D_attente, 121.98);
v("attente à l'entrée du port, 30 h", calc({ ...zero, hAttenteEntree: "30" }, 1).D_attente, 73.18);
v("puissance 34,5 CV", coeffPuissance(34.5).coeff, 1);
v("puissance 449,9 CV", coeffPuissance(449.9).coeff, 2.4);
v("puissance 450 CV", coeffPuissance(450).coeff, 2.55);
// remboursement : indemnité 10 000, assisté de 250 CV
const r = (o) => calc({ ...zero, avaries: "10000", Wassiste: "250", ...o }, 9.06);
v("sans panne, assureurs 9/10", r({}).part_assureur, 9000);
v("1re panne : l'indemnité reste entière", r({ pannesPropulsives: "1" }).indemnite, 10000);
v("1re panne : assureurs 9 000 moins 1/10", r({ pannesPropulsives: "1" }).part_assureur, 8100);
v("2e panne : part de l'assuré", r({ pannesPropulsives: "2" }).part_assure, 7750);
v("3e panne : assureurs", r({ pannesPropulsives: "3" }).part_assureur, 0);
v("assisté de 500 CV : panne sans effet", r({ Wassiste: "500", pannesPropulsives: "2" }).part_assureur, 10000);
// plafond 850 x 9,06 = 7 701
v("dixième plafonné", r({ avaries: "100000" }).part_assure, 7701);
v("900 CV : alerte", calc({ ...base, W: "900" }, 1).alertes.length, 1);
// titre IV f) : 100 milles de déroutement, 60 pour rejoindre l'assisté : 60 x 0,91
v("déroutement ramené aux milles pour rejoindre", calc({ ...zero, N1: "100", N1joindre: "60" }, 1).A1, 54.6);
v("déroutement sous le plafond, inchangé", calc({ ...zero, N1: "50", N1joindre: "60" }, 1).A1, 45.5);
v("milles pour rejoindre non saisis : inchangé", calc({ ...zero, N1: "100" }, 1).A1, 91);
v("plafond : valeur des choses sauvées", calc({ ...base, valeurSauvee: "15000" }, 8.44).indemnite, 15000);
v("plafond : part des assureurs", r({ avaries: "10000", valeurSauvee: "5000" }).part_assureur, 4500);
v("perdition : bloqué", calc({ ...base, perdition: true }, 8.44).bloquants.length, 1);
v("coefficient moyen non saisi : bloqué", calc({ ...base, a4: "moyen" }, 8.44).bloquants.length, 1);
v("puissance absente : bloqué", calc({ ...base, W: "" }, 8.44).bloquants.length, 1);
console.log(`\nRÉSULTAT : ${ok} conforme(s), ${ko} en échec`);
if (ko) process.exit(1);
