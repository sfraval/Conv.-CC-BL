// Banc d'essai de la convention de Boulogne, valeurs calculées à la main d'après
// le texte (chapitres I à III, articles 1 à 9).
import { calculBoulogne as calc } from "../src/lib/boulogne.js";
import { avecResultats, sansResultats } from "../src/lib/resultats.js";
import { banc } from "./outil.mjs";
const { v, fin } = banc("Boulogne");

const ref = { W: "700", V: "18000", H: "72", A: "72", R: "0", p: "0.8", drReel: "8", m: "1.3", avaries: "6000", immo: "3000" };
const b = { ...ref, W: "800", V: "0", A: "0", avaries: "0", immo: "0", drReel: "20" };
v("cas de référence 2020, inchangé", calc(ref, 4.05).total, 28799.93);
v("700 CV : alerte", calc(ref, 4.05).alertes.length, 1);
v("701 CV : pas d'alerte", calc({ ...ref, W: "701" }, 4.05).alertes.length, 0);
// 8 x (8,5 x 800 + 16 475) / 1 150 x 4,40 / 6,55957
v("indemnité horaire, 800 CV, 2023", calc(b, 4.4).I, 108.60733, 1e-4);
v("durée fictive de 12 heures", calc({ ...b, drReel: "3" }, 4.4).dr, 12);
v("durée réelle au-delà de 12 heures", calc(b, 4.4).dr, 20);
// article 7 : coefficient moyen 1,40 pendant 20 h
v("temps variable, coefficient moyen", calc({ ...b, m: "moyen", mMoyen: "1,4" }, 4.4).Y, 3041.00527, 1e-3);
v("coefficient moyen non saisi : bloqué", calc({ ...b, m: "moyen" }, 4.4).bloquants.length, 1);
v("coefficient moyen de 3,5 : bloqué", calc({ ...b, m: "moyen", mMoyen: "3.5" }, 4.4).bloquants.length, 1);
v("remorque, 25 % de Y", calc(b, 4.4).remorque / calc(b, 4.4).Y, 0.25, 1e-9);
// article 4 : T = 60 + 20 - 2 x 0,5 x 20 = 60 ; X = 1 000 / 10 x 60
v("temps perdu T", calc({ ...b, A: "60", R: "20", p: "0,5" }, 4.4).T, 60);
v("p limité à 1", calc({ ...b, A: "60", R: "20", p: "1.4" }, 4.4).T, 40);
v("poste X", calc({ ...b, V: "1000", H: "10", A: "60", R: "20", p: "0.5" }, 4.4).X, 6000);
// article 9 : 40 000 - 12 000 - 5 000
const im = { ...b, immoMode: "detail", immoVentes: "40 000", immoSalaires: "5000", immo: "999" };
v("immobilisation depuis les ventes", calc(im, 4.4).immo, 23000);
v("immobilisation négative : zéro", calc({ ...im, immoSalaires: "30000" }, 4.4).immo, 0);
v("ancien dossier : montant repris", calc({ ...b, immo: "3000" }, 4.4).immo, 3000);
// chapitre I
v("plafond : valeur des choses sauvées", calc({ ...ref, valeurSauvee: "20000" }, 4.05).total, 20000);
v("plafond : montant d'avant gardé", calc({ ...ref, valeurSauvee: "20000" }, 4.05).avantPlafond, 28799.93);
v("plafond non atteint", calc({ ...ref, valeurSauvee: "50000" }, 4.05).total, 28799.93);
v("perdition : bloqué", calc({ ...ref, perdition: true }, 4.05).bloquants.length, 1);
v("H absent : bloqué", calc({ ...ref, H: "" }, 4.05).bloquants.length, 1);

// export
const dos = [{ id: "a", type: "boulogne", data: { ...ref, kb: 4.05 } }, { id: "b", type: "abordage", data: {} },
  { id: "c", type: "boulogne", data: { ...ref, kb: 4.05, perdition: true } },
  { id: "d", type: "concarneau", data: { W: "475", N1: "260", Nrem: "260", a4: "1", jours: "3", dureeMaree: "14", dRefuge: "180", avaries: "1800", Wassiste: "500", kc: 8.44 } }];
const e = avecResultats(dos);
v("export : résultat joint", e[0].resultats.valeurs.total, 28799.93);
v("export : abordage sans résultat", "resultats" in e[1], false);
v("export : calcul bloqué, aucune valeur", e[2].resultats.valeurs, null);
v("export : Concarneau", e[3].resultats.valeurs.indemnite, 17689.69);
v("import : résultat retiré", JSON.stringify(sansResultats(e[0])), JSON.stringify(dos[0]));
fin();
