import React, { useState, useMemo, useEffect } from "react";
import { Save, FileDown, Trash2, FolderOpen, Plus } from "lucide-react";
import { Field, NumInput, TextInput, Select, Section, StepRow, Warn, InfoBox, Btn, ExportModal, fmtEur, num, NAVY, SAND, INK } from "../components/ui.jsx";
import { saveDossier, loadByType, deleteDossier } from "../lib/storage.js";
import { docxConcarneau, downloadDocx } from "../lib/docx.js";

import { A4_OPTS, calculConcarneau, VERSION_CONCARNEAU } from "../lib/concarneau.js";

const fmtNb = (v) => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 4 });

const DEFAULT_DATA = {
  title: "Exemple de calcul, Concarneau",
  missionRef: "",
  W: "475", N1: "260", N1joindre: "", valeurSauvee: "", perdition: false, Nrem: "260", a4: "1", a4moyen: "",
  jours: "3", dureeMaree: "14", dRefuge: "180",
  portEtranger: false, maree4j: false,
  da: "0", db: "0", hAttenteEntree: "0", hAttenteRupture: "0",
  avaries: "1800", immoLong: "0",
  pannesPropulsives: "0", Wassiste: "250", appliquerPlafond: true,
};

export default function Concarneau({ kc, sourceK, onRappelK }) {
  const [d, setD] = useState(DEFAULT_DATA);
  const [currentId, setCurrentId] = useState(null);
  const [showDossiers, setShowDossiers] = useState(false);
  const [dossiers, setDossiers] = useState([]);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => { setDossiers(loadByType("concarneau")); }, [showDossiers]);

  const set = (k) => (v) => setD({ ...d, [k]: v });

  const calc = useMemo(() => calculConcarneau(d, kc), [d, kc]);
  const [ancien, setAncien] = useState(false);

  const onSave = () => {
    const saved = saveDossier({ id: currentId, type: "concarneau", title: d.title || "Sans titre", data: { ...d, kc, sourceK, versionCalcul: VERSION_CONCARNEAU } });
    setCurrentId(saved.id);
    alert(`Dossier sauvegardé : ${saved.id}`);
  };
  const onLoad = (dos) => {
    setD({ ...DEFAULT_DATA, ...dos.data }); setCurrentId(dos.id); setShowDossiers(false);
    setAncien(!dos.data.versionCalcul);
    // le dossier se rouvre avec le coefficient enregistré, pas celui du moment
    if (dos.data.kc) onRappelK("kc", Number(dos.data.kc), dos.data.sourceK);
  };
  const onNew = () => { setD(DEFAULT_DATA); setCurrentId(null); setAncien(false); };
  const onDelete = (id) => {
    if (confirm("Supprimer ce dossier ?")) {
      deleteDossier(id); setDossiers(loadByType("concarneau"));
      if (currentId === id) onNew();
    }
  };
  const onExport = async ({ template, missionRef, includeConclusions }) => {
    setD({ ...d, missionRef });
    const doc = docxConcarneau({ ...d, kc, sourceK }, calc, { template, missionRef, includeConclusions });
    await downloadDocx(doc, `LA_HUNE_Concarneau_${(d.title || "dossier").replace(/[^a-z0-9]/gi, "_")}.docx`);
    setExportOpen(false);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <Btn onClick={onNew} icon={Plus} variant="ghost">Nouveau</Btn>
        <Btn onClick={() => setShowDossiers(!showDossiers)} icon={FolderOpen} variant="ghost">
          Dossiers ({dossiers.length})
        </Btn>
        <Btn onClick={onSave} icon={Save} variant="secondary">Sauvegarder</Btn>
        <Btn onClick={() => setExportOpen(true)} icon={FileDown}>Export Word</Btn>
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExport={onExport}
        defaultTemplate="module"
        currentMissionRef={d.missionRef || ""}
      />

      {showDossiers && (
        <Section title="Dossiers Concarneau enregistrés">
          {dossiers.length === 0 ? (
            <div className="text-sm italic text-gray-500">Aucun dossier sauvegardé.</div>
          ) : (
            <div className="space-y-2">
              {dossiers.map((dos) => (
                <div key={dos.id} className="flex justify-between items-center p-2 rounded border" style={{ borderColor: "#E5E1D8" }}>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: NAVY }}>{dos.title}</div>
                    <div className="text-xs text-gray-500">{dos.id} · {new Date(dos.updatedAt).toLocaleString("fr-FR")}</div>
                  </div>
                  <div className="flex gap-1">
                    <Btn onClick={() => onLoad(dos)} size="sm" variant="ghost">Charger</Btn>
                    <Btn onClick={() => onDelete(dos.id)} size="sm" variant="danger" icon={Trash2} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}

      {ancien && (
        <Warn>
          Dossier enregistré avec la version 3.0 : l'indemnité est recalculée d'après le texte de la convention.
          Le montant peut différer de celui déjà communiqué (immobilisation, force 9, jours, panne).
          Revérifier la météo : « force 6 à 9 » valait 1,25, la force 9 vaut 1,75.
        </Warn>
      )}

      <Section title="Identification du dossier">
        <Field label="Titre du dossier" hint={currentId ? `ID actuel : ${currentId}` : "Nouveau dossier (non sauvegardé)"}>
          <TextInput value={d.title} onChange={set("title")} placeholder="ex. Sinistre St-Guénolé / 15-04-2026" />
        </Field>
        <Field label="N° de mission / référence dossier" hint="Repris en en-tête du rapport Word.">
          <TextInput value={d.missionRef || ""} onChange={set("missionRef")} placeholder="ex. SIN-2026-042" />
        </Field>
      </Section>

      <Section title="Identification">
        <Field label="Puissance W de l'assistant" suffix="CV">
          <NumInput value={d.W} onChange={set("W")} suffix />
        </Field>
        <div className="text-xs px-3 py-2 rounded-md inline-block" style={{ background: NAVY, color: "white" }}>
          Coefficient E retenu : <strong>{fmtNb(calc.E.coeff)}</strong> ({calc.E.label})
        </div>
        {num(d.W) >= 900 && <Warn>W ≥ 900 CV : hors champ de la convention de Concarneau.</Warn>}
      </Section>

      <Section title="Distances et météo (poste A)">
        <Field label="Milles déroutement effectif (N1)" suffix="milles">
          <NumInput value={d.N1} onChange={set("N1")} suffix />
        </Field>
        <Field label="Milles parcourus pour rejoindre l'assisté" suffix="milles" hint="Titre IV f) : le déroutement effectif ne peut pas les dépasser. Vide : plafond non vérifié.">
          <NumInput value={d.N1joindre} onChange={set("N1joindre")} suffix />
        </Field>
        <Field label="Milles à la remorque (total)" suffix="milles" hint="Décomposé automatiquement en tranches A2, A3a, A3b, A3c, A3d.">
          <NumInput value={d.Nrem} onChange={set("Nrem")} suffix />
        </Field>
        <Field label="Coefficient météo A4 (sur A2+A3)">
          <Select value={d.a4} onChange={set("a4")}>
            {A4_OPTS.map((o) => <option key={o.coeff} value={o.coeff}>{o.label}</option>)}
          </Select>
        </Field>
        {d.a4 === "moyen" && (
          <Field label="Coefficient météo moyen" hint="« Si le temps varie pendant le remorquage, c'est le coefficient moyen obtenu par interpolation qui est retenu. »">
            <NumInput value={d.a4moyen} onChange={set("a4moyen")} step="0.01" />
          </Field>
        )}
      </Section>

      <Section title="Marée et coefficients B / C">
        <Field label="Jours écoulés depuis début marée" suffix="j" hint="Arrondis au nombre entier de jours le plus proche.">
          <NumInput value={d.jours} onChange={set("jours")} suffix />
        </Field>
        <Field label="Durée moyenne des marées de référence" suffix="j" hint="Si différent de 14 j, ajustement automatique.">
          <NumInput value={d.dureeMaree} onChange={set("dureeMaree")} suffix />
        </Field>
        {num(d.dureeMaree) !== 14 && (
          <InfoBox>Durée différente de 14 j, jours équivalents : <strong>{fmtNb(calc.joursEquiv)} j</strong> (coefficient C interpolé).</InfoBox>
        )}
        <label className="flex items-center gap-2 my-2 text-sm" style={{ color: INK }}>
          <input type="checkbox" checked={d.maree4j} onChange={(e) => set("maree4j")(e.target.checked)} />
          Marée moyenne ≤ 4 jours (B et C égaux à 1)
        </label>
        {calc.mareeCourte && !d.maree4j && <InfoBox>Durée moyenne de 4 jours ou moins : B et C égaux à 1 (paragraphe F).</InfoBox>}
        <Field label="Distance port refuge / point quitté" suffix="milles">
          <NumInput value={d.dRefuge} onChange={set("dRefuge")} suffix />
        </Field>
        <label className="flex items-center gap-2 my-2 text-sm" style={{ color: INK }}>
          <input type="checkbox" checked={d.portEtranger} onChange={(e) => set("portEtranger")(e.target.checked)} />
          Port étranger au Quartier (C : 1 si ≤ 12 j, 0,80 sinon)
        </label>
        <div className="text-xs mt-2 px-3 py-2 rounded-md" style={{ background: SAND, color: NAVY }}>
          B = <strong>{fmtNb(calc.B)}</strong> · C jours = <strong>{fmtNb(calc.C_coeff)}</strong>
        </div>
      </Section>

      <Section title="Indemnités D">
        <Field label="½ journées immobilisation (premières 24 h)" suffix="½j" hint="38,11 € chacune, deux au plus. Alinéa a). Toute demi-journée commencée compte.">
          <NumInput value={d.da} onChange={set("da")} suffix />
        </Field>
        <Field label="½ journées immobilisation (jours suivants)" suffix="½j" hint="30,49 € chacune. Alinéa b).">
          <NumInput value={d.db} onChange={set("db")} suffix />
        </Field>
        <Field label="Heures attente en mer (entrée port)" suffix="h" hint="3,05 €/h, plafond 73,18 €.">
          <NumInput value={d.hAttenteEntree} onChange={set("hAttenteEntree")} suffix />
        </Field>
        <Field label="Heures attente en mer (rupture)" hint="6,10 €/h, plafond 73,18 € par attente. Plusieurs attentes : les séparer par un point-virgule, par exemple 8 ; 14.">
          <TextInput value={d.hAttenteRupture} onChange={set("hAttenteRupture")} />
        </Field>
      </Section>

      <Section title="Avaries et immobilisation longue">
        <Field label="Avaries assistant" suffix="€">
          <NumInput value={d.avaries} onChange={set("avaries")} suffix />
        </Field>
        <Field label="Immobilisation > 7 jours" suffix="€" hint="Alinéa c), sur justifications. Ajoutée après les coefficients.">
          <NumInput value={d.immoLong} onChange={set("immoLong")} suffix />
        </Field>
      </Section>

      <Section title="Limites de la convention">
        <Field label="Valeur des choses sauvées" suffix="€" hint="Titre I : l'indemnité ne peut pas la dépasser. Vide : plafond non vérifié.">
          <NumInput value={d.valeurSauvee} onChange={set("valeurSauvee")} suffix />
        </Field>
        <label className="flex items-center gap-2 my-2 text-sm" style={{ color: INK }}>
          <input type="checkbox" checked={!!d.perdition} onChange={(e) => set("perdition")(e.target.checked)} />
          Navire en perdition (perte imminente, hors du pouvoir de son équipage)
        </label>
      </Section>

      {calc.panneApplicable && (
        <Section title="Panne propulsive du navire assisté (≤ 300 kW)">
          <Field label="Rang de la panne" hint="Participation des assureurs de l'assisté : 90 %, 25 %, puis 0. L'indemnité due à l'assistant ne change pas.">
            <Select value={d.pannesPropulsives} onChange={set("pannesPropulsives")}>
              <option value="0">Aucune</option>
              <option value="1">1ère panne - 90 %</option>
              <option value="2">2e panne - 25 %</option>
              <option value="3">3e ou + - non indemnisée</option>
            </Select>
          </Field>
        </Section>
      )}

      <Section title="Calcul détaillé" accent>
        <div className="text-xs uppercase tracking-wider font-bold mb-2" style={{ color: NAVY }}>Indemnité de base A</div>
        <StepRow label={`A1 - déroutement (${fmtNb(calc.N1)} × 0,91)`} value={fmtEur(calc.A1)} />
        <StepRow label={`A2 - ${calc.milles_A2} milles × 4,57`} value={fmtEur(calc.A2)} />
        <StepRow label={`A3a - ${calc.milles_A3a} milles × 1,22`} value={fmtEur(calc.A3a)} />
        <StepRow label={`A3b - ${calc.milles_A3b} milles × 0,91`} value={fmtEur(calc.A3b)} />
        <StepRow label={`A3c - ${calc.milles_A3c} milles × 0,61`} value={fmtEur(calc.A3c)} />
        <StepRow label={`A3d - ${calc.milles_A3d} milles × 0,30`} value={fmtEur(calc.A3d)} />
        <StepRow label={`(A2+A3) × A4 (${fmtNb(calc.meteoMul)})`} value={fmtEur(calc.A23meteo)} />
        <StepRow label="A retenu" value={fmtEur(calc.A_total)} />

        <div className="text-xs uppercase tracking-wider font-bold mt-4 mb-2" style={{ color: NAVY }}>Séquence article III</div>
        <StepRow label={`A × B (${fmtNb(calc.B)})`} value={fmtEur(calc.apres_B)} />
        <StepRow label={`+ C (0,61 × ${num(d.dRefuge)} × ${fmtNb(calc.C_coeff)})`} value={fmtEur(calc.C_val)} />
        <StepRow label={`+ D immobilisation au port (${calc.da} et ${calc.db} ½ journées)`} value={fmtEur(calc.D_immo)} />
        <StepRow label="+ D attente en mer" value={fmtEur(calc.D_attente)} />
        <StepRow label={`× E (${fmtNb(calc.E.coeff)})`} value={fmtEur(calc.apres_E)} />
        <StepRow label={`× Kc (${fmtNb(kc)}, ${sourceK})`} value={fmtEur(calc.apres_Kc)} />
        <StepRow label="× 1,20 (câbles)" value={fmtEur(calc.apres_cables)} />
        <StepRow label="+ Avaries" value={fmtEur(num(d.avaries))} />
        <StepRow label="+ Immo > 7 j" value={fmtEur(num(d.immoLong))} />
        {calc.plafonnee && <StepRow label="Avant plafond" value={fmtEur(calc.avantPlafond)} />}
        <StepRow label="Indemnité d'assistance" value={calc.bloquants.length ? "non calculée" : fmtEur(calc.indemnite)} highlight />

        {[...calc.bloquants, ...calc.alertes].map((a) => <Warn key={a}>{a}</Warn>)}
      </Section>

      <Section title="Prise en charge assureur Corps">
        <Field label="Puissance du navire ASSISTÉ" suffix="CV" hint="Détermine la règle de prise en charge (seuil 300 kW = 407,6 CV).">
          <NumInput value={d.Wassiste} onChange={set("Wassiste")} suffix />
        </Field>
        {calc.isPetit ? (
          <>
            <InfoBox>Assisté ≤ 300 kW → 9/10 avec plafond 850 × Kc.</InfoBox>
            <label className="flex items-center gap-2 mb-3 text-sm" style={{ color: INK }}>
              <input type="checkbox" checked={d.appliquerPlafond} onChange={(e) => set("appliquerPlafond")(e.target.checked)} />
              Appliquer le 9/10 + plafond
            </label>
            {calc.coeffPanne !== 1 && <StepRow label={`Indemnité × ${fmtNb(calc.coeffPanne)} (panne)`} value={fmtEur(calc.chargeAssureur)} />}
            <StepRow label="Plafond 1/10 = 850 × Kc" value={fmtEur(calc.plafond_un_dixieme)} />
            <StepRow label={calc.coeffPanne !== 1 ? "Part assuré (panne et 1/10 plafonné)" : "Part assuré (1/10 plafonné)"} value={fmtEur(calc.part_assure)} />
            <StepRow label="Part assureur" value={calc.bloquants.length ? "non calculée" : fmtEur(calc.part_assureur)} highlight />
          </>
        ) : (
          <>
            <InfoBox>Assisté &gt; 300 kW → remboursement intégral 10/10.</InfoBox>
            <StepRow label="Remboursement assureur" value={calc.bloquants.length ? "non calculé" : fmtEur(calc.part_assureur)} highlight />
          </>
        )}
      </Section>
    </div>
  );
}
