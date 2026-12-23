// Banc d'essai de la perte de pêche, valeurs calculées à la main.
import { calculPertes as calc } from "../src/lib/pertes.js";
import { banc } from "./outil.mjs";
const { v, fin } = banc("perte de pêche");
const M = (...x) => x.map(([ca, j]) => ({ ca: String(ca), j: String(j) }));
// référence : 1 000 et 2 000 par jour, moyenne 1 500 ; sinistré 1 200 ; coefficient 0,8
// historique 1 000 par jour, 10 jours d'arrêt : 8 000 perdus
const base = {
  joursArret: "10", joursCharges: "100",
  references: [{ marees: M([10000, 10]) }, { marees: M([40000, 20]) }],
  sinistreMareesRef: M([12000, 10]),
  historique: [{ marees: M([50000, 50]) }, { marees: M([50000, 50]) }],
  charges: [],
};
const c = (economie, o = {}) => ({ label: "Gazole", montant: "20000", economie, piece: "facture", ...o });
const r = (...charges) => calc({ ...base, charges });
v("coefficient pondérateur", r().coeffPond, 0.8);
v("chiffre d'affaires brut perdu", r().caBrutPerdu, 8000);
v("charge économisée, déduite", r(c("oui")).perteRetenue, 6000);
v("charge non économisée, pas déduite", r(c("non")).perteRetenue, 8000);
v("charge économisée à 25 %", r(c("partie", { part: "25" })).perteRetenue, 7500);
v("part à virgule", r(c("partie", { part: "12,5" })).chargesDeduire, 250);
v("charge à décider : pas déduite", r(c("")).perteRetenue, 8000);
v("charge à décider : signalée", r(c("")).alertes.length, 1);
v("pièce absente : signalée", r(c("oui", { piece: " " })).alertes.length, 1);
v("part absente : bloqué", r(c("partie")).bloquants.length, 1);
v("part de 100 % : bloqué", r(c("partie", { part: "100" })).bloquants.length, 1);
v("mélange : 20 000 x (1 + 0 + 0,25) / 100 x 10", r(c("oui"), c("non"), c("partie", { part: "25" })).chargesDeduire, 2500);
v("total examiné", r(c("oui"), c("non")).totalCharges, 40000);
v("navire de référence vide : hors moyenne", calc({ ...base, references: [...base.references, { marees: M(["", ""]) }] }).coeffPond, 0.8);
v("jours d'arrêt absents : bloqué", calc({ ...base, joursArret: "" }).bloquants.length, 1);
v("jours de charges absents : bloqué", calc({ ...base, joursCharges: "", charges: [c("oui")] }).bloquants.length, 1);
v("résultat négatif : signalé", r(c("oui", { montant: "200000" })).alertes.length, 1);
// ancien cas de référence de l'outil, toutes charges dites économisées
const anc = {
  joursArret: "72", joursCharges: "270",
  references: [M([1508489, 49], [769822, 46], [848498, 52]), M([1109737, 49], [1036635, 43], [954250, 48]), M([1678133, 44], [969488, 49], [977009, 51])].map((marees) => ({ marees })),
  sinistreMareesRef: M([1178447, 49], [277742, 35], [1182437, 45]),
  historique: [M([1282668, 43], [790947, 49], [944226, 52]), M([1105162, 49], [941388, 47], [1106128, 50]), M([1528031, 48], [830543, 49], [897806, 51])].map((marees) => ({ marees })),
  charges: [1574261, 674000, 52000, 62000, 78000, 306000, 163000, 24000, 83000, 180000, 39000, 12000].map((m) => ({ label: "x", montant: String(m), economie: "oui", piece: "p" })),
};
v("ancien cas, toutes charges économisées", calc(anc).perteRetenue, 520440.25);
fin();
