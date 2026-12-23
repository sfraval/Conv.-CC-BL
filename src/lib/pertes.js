// Perte de pêche : calcul, sans interface. Banc d'essai : tests/banc-pertes.mjs.
// Seule la part économisée pendant l'arrêt est déduite ; l'expert décide charge par charge.
import { n } from "./nombres.js";

export const ECONOMIE_OPTS = [
  { v: "", label: "À décider" },
  { v: "oui", label: "Oui" },
  { v: "non", label: "Non" },
  { v: "partie", label: "En partie" },
];

const somme = (marees) => {
  let totalCA = 0, totalJours = 0;
  for (const m of marees || []) { totalCA += n(m.ca); totalJours += n(m.j); }
  return { totalCA, totalJours, caJournalier: totalJours > 0 ? totalCA / totalJours : 0 };
};

export function calculPertes(d) {
  const alertes = [], bloquants = [];
  // 1. Coefficient pondérateur ; un navire de référence sans jours n'entre pas dans la moyenne
  const refsDetail = (d.references || []).map((r) => somme(r.marees));
  const utiles = refsDetail.filter((r) => r.totalJours > 0);
  if (utiles.length < refsDetail.length) alertes.push("Navire de référence sans jours de mer : laissé hors de la moyenne.");
  const caJournalierRefMoy = utiles.length ? utiles.reduce((a, b) => a + b.caJournalier, 0) / utiles.length : 0;
  if (!caJournalierRefMoy) bloquants.push("Navires de référence non saisis.");
  const s = somme(d.sinistreMareesRef);
  if (!s.totalJours) bloquants.push("Marées de référence du navire sinistré non saisies.");
  const coeffPond = caJournalierRefMoy > 0 ? s.caJournalier / caJournalierRefMoy : 0;

  // 2. Chiffre d'affaires brut perdu
  const hist = somme((d.historique || []).flatMap((an) => an.marees));
  if (!hist.totalJours) bloquants.push("Historique du navire sinistré non saisi.");
  const joursArret = n(d.joursArret);
  if (joursArret <= 0) bloquants.push("Nombre de jours d'arrêt non saisi.");
  const caBrutPerdu = joursArret * hist.caJournalier * coeffPond;

  // 3. Charges : part économisée pendant l'arrêt
  const joursCharges = n(d.joursCharges);
  const chargesDetail = (d.charges || []).map((c) => {
    const montant = n(c.montant);
    let part = c.economie === "oui" ? 1 : c.economie === "partie" ? n(c.part) / 100 : 0;
    const nom = c.label || "sans nom";
    if (montant && !c.economie) alertes.push(`Charge « ${nom} » : économisée ou non, à décider ; non déduite pour l'instant.`);
    if (c.economie === "partie" && (part <= 0 || part >= 1)) { bloquants.push(`Charge « ${nom} » : part économisée à saisir, entre 0 et 100 %.`); part = 0; }
    if (montant && c.economie && !String(c.piece || "").trim()) alertes.push(`Charge « ${nom} » : pièce justificative non indiquée.`);
    return { label: c.label || "", montant, economie: c.economie || "", part, piece: c.piece || "", economisee: montant * part };
  });
  const totalCharges = chargesDetail.reduce((a, c) => a + c.montant, 0);
  const totalEconomise = chargesDetail.reduce((a, c) => a + c.economisee, 0);
  if (totalCharges > 0 && joursCharges <= 0) bloquants.push("Nombre de jours du calcul de charges non saisi.");
  const chargeJour = joursCharges > 0 ? totalEconomise / joursCharges : 0;
  const chargesDeduire = chargeJour * joursArret;

  // 4. Perte retenue
  const perteRetenue = caBrutPerdu - chargesDeduire;
  if (perteRetenue < 0) alertes.push("Charges économisées supérieures au chiffre d'affaires perdu : résultat négatif, à revoir.");
  return {
    refsDetail, caJournalierRefMoy,
    sinistreTotalCA: s.totalCA, sinistreTotalJours: s.totalJours, caJournalierSinistre: s.caJournalier,
    coeffPond, caHistTotal: hist.totalCA, joursHistTotal: hist.totalJours, caJourHist: hist.caJournalier, joursArret, caBrutPerdu,
    chargesDetail, totalCharges, totalEconomise, chargeJour, chargesDeduire, perteRetenue, alertes, bloquants,
  };
}
