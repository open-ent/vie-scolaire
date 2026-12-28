import { Button, Modal } from "@open-ent/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { HintText } from "../components/HintText";
import { useStructure } from "../components/StructureContext";
import { canManagePeriods } from "../lib/access";
import { httpStatus } from "../lib/httpError";
import {
  buildDrafts, byClass, checkDrafts, checkSpecific, classesDiffer, currentPeriod, Draft, emptySpecificDraft, filterClasses, hasError, hasSpecificError, periodFamilies, periodName, periodsPayload, regularPeriods, sortDrafts, SpecificDraft, specificGroups, SpecificGroup, specificPayload, toDrafts, toSpecificDraft,
} from "../lib/periods";
import { toInputDate } from "../lib/schoolYear";
import { useMe } from "../services/queries";
import { periodService, timeSlotService } from "../services/settings.service";

const FAMILY_LABEL: Record<number, string> = { 1: "Année", 2: "Semestre", 3: "Trimestre" };

const fmt = (d?: string) => (d ? new Date(`${toInputDate(d)}T00:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "");

/** Périodes des classes : liste filtrable par type, sélection de classes, saisie des dates, publication des bulletins. */
export const Periods = () => {
  const { t } = useTranslation("viescolaire");
  const structure = useStructure();
  const qc = useQueryClient();
  const me = useMe();
  // le serveur refuse (403) l'écriture à qui n'administre pas l'établissement : on ne propose alors que la consultation
  const canWrite = !!me.data && canManagePeriods(me.data.actions, me.data.superAdmin, me.data.adminLocalScope, me.data.structureIds, structure.id);
  const classesQ = useQuery({ queryKey: ["classes", structure.id], queryFn: () => timeSlotService.classes(structure.id) });
  const periodsQ = useQuery({ queryKey: ["periods", structure.id], queryFn: () => periodService.list(structure.id) });
  const typesQ = useQuery({ queryKey: ["periodTypes", structure.id], queryFn: () => periodService.types(structure.id), staleTime: Infinity });

  const [family, setFamily] = useState<number | null>(0);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [chosenFamily, setChosenFamily] = useState<number>(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [failed, setFailed] = useState(false);
  // période spécifique : null = fenêtre fermée ; id_type 0 = création
  const [specOpen, setSpecOpen] = useState(false);
  const [specId, setSpecId] = useState(0);
  const [specDraft, setSpecDraft] = useState<SpecificDraft>(emptySpecificDraft(new Date().toISOString().slice(0, 10)));
  const [specClasses, setSpecClasses] = useState<string[]>([]);
  const [specError, setSpecError] = useState<"" | "save" | "notes">("");

  const types = typesQ.data ?? [];
  const families = periodFamilies(types);
  const periods = useMemo(() => byClass(regularPeriods(periodsQ.data ?? [])), [periodsQ.data]);
  const specifics = useMemo(() => specificGroups(periodsQ.data ?? []), [periodsQ.data]);
  const classes = classesQ.data ?? [];
  const visible = filterClasses(classes, periods, family, name);
  const selectedClasses = classes.filter((c) => selected.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name));
  const errors = checkDrafts(drafts);
  const label = (f: number) => t(`viescolaire.periode.${f}`, { defaultValue: FAMILY_LABEL[f] ?? String(f) });

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const allVisible = visible.length > 0 && visible.every((c) => selected.includes(c.id));

  const openEditor = () => {
    const first = periods.get(selectedClasses[0]?.id ?? "") ?? [];
    setDrafts(toDrafts(first));
    setChosenFamily(first.length);
    setFailed(false);
    setOpen(true);
  };

  const setField = (i: number, key: keyof Draft, value: string | boolean) => setDrafts((all) => sortDrafts(all.map((d, j) => (j === i ? { ...d, [key]: value } : d))));

  const save = async () => {
    try {
      await periodService.save(periodsPayload(structure.id, selectedClasses.map((c) => c.id), drafts));
      setOpen(false);
      setSelected([]);
      await qc.invalidateQueries({ queryKey: ["periods", structure.id] });
    } catch {
      setFailed(true);
    }
  };

  const publish = async (periodId: number | undefined, value: boolean) => {
    if (periodId === undefined) return;
    await periodService.publish(periodId, value);
    await qc.invalidateQueries({ queryKey: ["periods", structure.id] });
  };

  const today = new Date().toISOString().slice(0, 10);

  const openSpecific = (g?: SpecificGroup) => {
    setSpecId(g?.id_type ?? 0);
    setSpecDraft(g ? toSpecificDraft(g) : emptySpecificDraft(today));
    setSpecClasses(g?.classIds ?? []);
    setSpecError("");
    setSpecOpen(true);
  };
  const specErrors = checkSpecific(specDraft, specClasses, specId === 0);
  const saveSpecific = async () => {
    try {
      if (specId === 0) await periodService.createSpecific(structure.id, specificPayload(specDraft, specClasses));
      else await periodService.updateSpecific(structure.id, specId, specificPayload(specDraft));
      setSpecOpen(false);
      await Promise.all([qc.invalidateQueries({ queryKey: ["periods", structure.id] }), qc.invalidateQueries({ queryKey: ["periodTypes", structure.id] })]);
    } catch {
      setSpecError("save");
    }
  };
  const removeSpecific = async (g: SpecificGroup) => {
    if (!window.confirm(t("viescolaire.periode.specifique.confirm", { defaultValue: "Supprimer la période « [[name]] » ?", name: g.libelle }))) return;
    try {
      await periodService.removeSpecific(structure.id, g.id_type);
      setDeleteError("");
      await Promise.all([qc.invalidateQueries({ queryKey: ["periods", structure.id] }), qc.invalidateQueries({ queryKey: ["periodTypes", structure.id] })]);
    } catch (e) {
      // 409 : des notes ou appréciations sont rattachées à la période, elle n'est pas supprimée
      setDeleteError(httpStatus(e) === 409 ? "notes" : "save");
    }
  };
  const [deleteError, setDeleteError] = useState<"" | "save" | "notes">("");
  const classNames = (ids: string[]) => classes.filter((c) => ids.includes(c.id)).map((c) => c.name).sort().join(", ");

  return (
    <section data-vsco-periods>
      <h2 className="h4 mb-16">{t("viescolaire.periode.set", { defaultValue: "Paramétrage des périodes" })}</h2>

      <ul className="nav nav-tabs vsco-tabs vsco-subtabs mb-16" role="tablist" data-vsco-period-families>
        {families.map((f) => (
          <li key={f} className="nav-item" role="presentation">
            <button type="button" role="tab" aria-selected={family === f} className={`nav-link${family === f ? " active" : ""}`} onClick={() => { setFamily(f); setSelected([]); }} data-vsco-period-family={f}>
              {label(f)}
            </button>
          </li>
        ))}
        <li className="nav-item" role="presentation">
          <button type="button" role="tab" aria-selected={family === 0} className={`nav-link${family === 0 ? " active" : ""}`} onClick={() => { setFamily(0); setSelected([]); }} data-vsco-period-family="0">
            {t("viescolaire.periode.notset", { defaultValue: "Non initialisées" })}
          </button>
        </li>
      </ul>

      <div className="d-flex gap-16 align-items-end flex-wrap mb-16">
        <div style={{ minWidth: 260 }}>
          <label htmlFor="vsco-period-search" className="form-label">
            {t("viescolaire.viescolaire.rechercheClasse", { defaultValue: "Rechercher une classe" })}
          </label>
          <input id="vsco-period-search" className="form-control" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom de la classe" data-vsco-period-search />
        </div>
        <Button type="button" color="primary" disabled={selectedClasses.length === 0} onClick={openEditor} data-vsco-period-edit>
          {t("viescolaire.periode.edit", { defaultValue: "Modifier les périodes" })}
        </Button>
      </div>

      {(classesQ.isError || periodsQ.isError) && (
        <p className="text-danger" role="alert">
          {t("viescolaire.error.sync", { defaultValue: "Une erreur est survenue lors de la récupération des données." })}
        </p>
      )}
      {visible.length === 0 && !classesQ.isLoading && <p className="text-muted">{t("viescolaire.periode.none", { defaultValue: "Aucune classe." })}</p>}

      {visible.length > 0 && (
        <table className="table" data-vsco-period-table>
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={allVisible} onChange={() => setSelected(allVisible ? [] : visible.map((c) => c.id))} aria-label="Tout sélectionner" data-vsco-period-all />
              </th>
              <th>{t("viescolaire.utils.class", { defaultValue: "Classe" })}</th>
              <th>{t("viescolaire.utils.periode", { defaultValue: "Période" })}</th>
              <th>{t("viescolaire.utils.datedebut", { defaultValue: "Date de début" })}</th>
              <th>{t("viescolaire.utils.datefin", { defaultValue: "Date de fin" })}</th>
              <th>{t("viescolaire.utils.datefinsaisie", { defaultValue: "Date de fin de saisie" })}</th>
              <th>{t("viescolaire.utils.date.conseil.classe", { defaultValue: "Date conseil de classe" })}</th>
              <th title={t("viescolaire.utils.publication.bulletin.explication", { defaultValue: "une fois cette case cochée aucune saisie ne sera possible pour la période concernée" })}>
                {t("viescolaire.utils.publication.bulletin", { defaultValue: "Visibilité des bulletins aux parents" })}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => {
              const current = currentPeriod(periods.get(c.id) ?? []);
              const n = periodName(current, types);
              return (
                <tr key={c.id} data-vsco-period-row={c.name}>
                  <td>
                    <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} aria-label={c.name} data-vsco-period-select={c.name} />
                  </td>
                  <td>{c.name}</td>
                  <td>{n ? `${t("viescolaire.periode.encours", { defaultValue: "Actuelle" })} : ${label(n.type)} ${n.ordre}` : ""}</td>
                  <td>{fmt(current?.timestamp_dt)}</td>
                  <td>{fmt(current?.timestamp_fn)}</td>
                  <td>{fmt(current?.date_fin_saisie)}</td>
                  <td>{fmt(current?.date_conseil_classe)}</td>
                  <td>
                    {current && (
                      <input type="checkbox" checked={!!current.publication_bulletin} onChange={(e) => publish(current.id, e.target.checked)} disabled={!canWrite} title={canWrite ? undefined : t("viescolaire.utils.publication.bulletin.reserve", { defaultValue: "Réservé à l'administrateur de l'établissement" })} aria-label={`${t("viescolaire.utils.publication.bulletin", { defaultValue: "Visibilité des bulletins aux parents" })} ${c.name}`} data-vsco-period-publish={c.name} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <section className="mt-32" data-vsco-specific>
        <h3 className="h5 mb-8">{t("viescolaire.periode.specifique.titre", { defaultValue: "Périodes spécifiques (brevet blanc, bac blanc…)" })}</h3>
        <HintText id="school.periodes.specifiques" />
        {canWrite ? (
          <Button type="button" color="primary" className="mb-16" onClick={() => openSpecific()} data-vsco-specific-add>
            {t("viescolaire.periode.specifique.ajouter", { defaultValue: "Ajouter une période spécifique" })}
          </Button>
        ) : (
          me.data && (
            <p className="text-muted" data-vsco-specific-readonly>
              {t("viescolaire.periode.specifique.lectureSeule", { defaultValue: "Seule la direction de l'établissement peut créer, modifier ou supprimer une période. Exemple : un brevet blanc de mars." })}
            </p>
          )
        )}
        {deleteError === "notes" && (
          <p className="text-danger" role="alert" data-vsco-specific-delete-error>
            {t("viescolaire.periode.specifique.notes", { defaultValue: "Suppression impossible : des notes ou des appréciations sont rattachées à cette période." })}
          </p>
        )}
        {deleteError === "save" && <p className="text-danger" role="alert">{t("viescolaire.error.sauvegarde", { defaultValue: "Une erreur est survenue lors de la sauvegarde." })}</p>}
        {specifics.length === 0 ? (
          <p className="text-muted" data-vsco-specific-none>{t("viescolaire.periode.specifique.aucune", { defaultValue: "Aucune période spécifique." })}</p>
        ) : (
          <table className="table" data-vsco-specific-table>
            <thead>
              <tr>
                <th>{t("viescolaire.periode.specifique.nom", { defaultValue: "Nom" })}</th>
                <th>{t("viescolaire.periode.specifique.classes", { defaultValue: "Classes" })}</th>
                <th>{t("viescolaire.utils.datedebut", { defaultValue: "Date de début" })}</th>
                <th>{t("viescolaire.utils.datefin", { defaultValue: "Date de fin" })}</th>
                <th>{t("viescolaire.utils.datefinsaisie", { defaultValue: "Date de fin de saisie" })}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {specifics.map((g) => (
                <tr key={g.id_type} data-vsco-specific-row={g.libelle}>
                  <td>{g.libelle}</td>
                  <td>{classNames(g.classIds)}</td>
                  <td>{fmt(g.timestamp_dt)}</td>
                  <td>{fmt(g.timestamp_fn)}</td>
                  <td>{fmt(g.date_fin_saisie)}</td>
                  <td className="text-nowrap">
                    {canWrite && (
                      <>
                        <Button type="button" color="tertiary" variant="ghost" onClick={() => openSpecific(g)} data-vsco-specific-edit={g.libelle}>
                          {t("viescolaire.utils.modifier", { defaultValue: "Modifier" })}
                        </Button>
                        <Button type="button" color="danger" variant="ghost" onClick={() => removeSpecific(g)} data-vsco-specific-delete={g.libelle}>
                          {t("viescolaire.utils.supprimer", { defaultValue: "Supprimer" })}
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <Modal id="vsco-specific-modal" isOpen={specOpen} onModalClose={() => setSpecOpen(false)} size="lg" scrollable>
        <Modal.Header onModalClose={() => setSpecOpen(false)}>
          {specId === 0
            ? t("viescolaire.periode.specifique.ajouter", { defaultValue: "Ajouter une période spécifique" })
            : t("viescolaire.periode.specifique.modifier", { defaultValue: "Modifier la période spécifique" })}
        </Modal.Header>
        <Modal.Body>
          <div className="mb-16">
            <label className="form-label" htmlFor="vsco-specific-name">{t("viescolaire.periode.specifique.nom", { defaultValue: "Nom" })}</label>
            <input id="vsco-specific-name" className="form-control" maxLength={100} value={specDraft.libelle} onChange={(e) => setSpecDraft({ ...specDraft, libelle: e.target.value })} data-vsco-specific-name />
            <div className="form-text">{t("viescolaire.periode.specifique.nom.aide", { defaultValue: "Le nom affiché dans les notes et les bulletins. Exemple : « Brevet blanc » ou « Bac blanc de mars »." })}</div>
          </div>
          <div className="d-flex gap-8 flex-wrap mb-16">
            {(
              [["timestamp_dt", "evaluations.remplacement.debut", "Début"], ["timestamp_fn", "evaluations.remplacement.fin", "Fin"], ["date_fin_saisie", "viescolaire.fin.saisie", "Fin de saisie"], ["date_conseil_classe", "viescolaire.utils.date.conseil.classe", "Date conseil de classe"]] as const
            ).map(([key, i18nKey, fallback]) => (
              <div key={key}>
                <label className="form-label" htmlFor={`vsco-specific-${key}`}>{t(i18nKey, { defaultValue: fallback })}</label>
                <input id={`vsco-specific-${key}`} type="date" className="form-control" value={specDraft[key]} onChange={(e) => setSpecDraft({ ...specDraft, [key]: e.target.value })} data-vsco-specific-field={key} />
              </div>
            ))}
          </div>
          <div className="form-text mb-16">{t("viescolaire.periode.specifique.dates.aide", { defaultValue: "La période peut chevaucher un trimestre : exemple, un brevet blanc du 3 au 7 février pendant le trimestre 2. « Fin de saisie » : date après laquelle les enseignants ne saisissent plus de notes." })}</div>
          {specId === 0 ? (
            <fieldset className="mb-16">
              <legend className="fs-6">{t("viescolaire.periode.specifique.classes", { defaultValue: "Classes" })}</legend>
              <div className="form-text mb-8">{t("viescolaire.periode.specifique.classes.aide", { defaultValue: "Cochez les classes concernées. Exemple : 3e A et 3e B pour un brevet blanc. Les classes d'une période déjà créée ne peuvent plus changer : créez une autre période." })}</div>
              <div className="d-flex flex-wrap gap-16">
                {[...classes].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                  <label key={c.id}>
                    <input type="checkbox" checked={specClasses.includes(c.id)} onChange={() => setSpecClasses((l) => (l.includes(c.id) ? l.filter((x) => x !== c.id) : [...l, c.id]))} data-vsco-specific-class={c.name} /> {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-muted">{t("viescolaire.periode.specifique.classes", { defaultValue: "Classes" })} : {classNames(specClasses)}</p>
          )}
          <div role="alert" data-vsco-specific-errors>
            {specErrors.label && <p className="text-danger mb-4">{t("viescolaire.periode.specifique.err.nom", { defaultValue: "Le nom est obligatoire (100 caractères au plus)." })}</p>}
            {specErrors.dates && <p className="text-danger mb-4">{t("viescolaire.dateFin.anterieure.dateDebut", { defaultValue: "La date de fin ne peut être antérieure à la date de début." })}</p>}
            {specErrors.entry && <p className="text-danger mb-4">{t("viescolaire.dateFinSaisie.anterieure.dateDebut", { defaultValue: "La date de fin de saisie ne peut être antérieure à la date de début." })}</p>}
            {specErrors.classes && <p className="text-danger mb-4">{t("viescolaire.periode.specifique.err.classes", { defaultValue: "Cochez au moins une classe." })}</p>}
            {specError === "save" && <p className="text-danger mb-4">{t("viescolaire.error.sauvegarde", { defaultValue: "Une erreur est survenue lors de la sauvegarde." })}</p>}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" color="tertiary" variant="ghost" onClick={() => setSpecOpen(false)}>
            {t("viescolaire.utils.cancel", { defaultValue: "Annuler" })}
          </Button>
          <Button type="button" color="primary" disabled={hasSpecificError(specErrors)} onClick={saveSpecific} data-vsco-specific-save>
            {t("viescolaire.utils.save", { defaultValue: "Enregistrer" })}
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal id="vsco-period-modal" isOpen={open} onModalClose={() => setOpen(false)} size="lg" scrollable>
        <Modal.Header onModalClose={() => setOpen(false)}>
          {t("viescolaire.parametrage.classes.selected", { defaultValue: "Paramétrage des classes sélectionnées" })} ({selectedClasses.map((c) => c.name).join(", ")})
        </Modal.Header>
        <Modal.Body>
          {classesDiffer(selectedClasses, periods, drafts) && selectedClasses.length > 1 && (
            <p className="text-warning" data-vsco-period-differ>
              {t("viescolaire.differentes.periodes", { defaultValue: "Attention les classes que vous avez sélectionnées n’ont pas les mêmes dates de période." })} {t("viescolaire.dates.premiere.classe", { defaultValue: "Les dates de la première classe ont été chargées." })}
            </p>
          )}
          <fieldset className="mb-16">
            <legend className="fs-6">{t("viescolaire.type.config", { defaultValue: "Type de configuration" })}</legend>
            {families.map((f) => (
              <label key={f} className="me-16">
                <input type="radio" name="vsco-family" checked={chosenFamily === f} onChange={() => { setChosenFamily(f); setDrafts(buildDrafts(f, today)); }} data-vsco-period-type={f} /> {label(f)}
              </label>
            ))}
          </fieldset>
          {drafts.map((d, i) => (
            <div key={i} className="d-flex gap-8 flex-wrap align-items-end mb-8" data-vsco-draft={i}>
              <strong style={{ minWidth: 110 }}>
                {label(chosenFamily)} {i + 1}
              </strong>
              {(
                [["timestamp_dt", "evaluations.remplacement.debut", "Début"], ["timestamp_fn", "evaluations.remplacement.fin", "Fin"], ["date_fin_saisie", "viescolaire.fin.saisie", "Fin de saisie"], ["date_conseil_classe", "viescolaire.utils.date.conseil.classe", "Date conseil de classe"]] as const
              ).map(([key, i18nKey, fallback]) => (
                <div key={key}>
                  <label className="form-label" htmlFor={`vsco-d-${i}-${key}`}>
                    {t(i18nKey, { defaultValue: fallback })}
                  </label>
                  <input id={`vsco-d-${i}-${key}`} type="date" className="form-control" value={d[key]} onChange={(e) => setField(i, key, e.target.value)} data-vsco-draft-field={`${i}:${key}`} />
                </div>
              ))}
              <label className="mb-8">
                <input type="checkbox" checked={d.publication_bulletin} onChange={(e) => setField(i, "publication_bulletin", e.target.checked)} /> {t("viescolaire.utils.publication.bulletin", { defaultValue: "Visibilité des bulletins aux parents" })}
              </label>
            </div>
          ))}
          <div role="alert" data-vsco-period-errors>
            {errors.fn && <p className="text-danger mb-4">{t("viescolaire.dateFin.anterieure.dateDebut", { defaultValue: "La date de fin ne peut être antérieure à la date de début." })}</p>}
            {errors.fnS && <p className="text-danger mb-4">{t("viescolaire.dateFinSaisie.anterieure.dateDebut", { defaultValue: "La date de fin de saisie ne peut être antérieure à la date de début." })}</p>}
            {errors.over && <p className="text-danger mb-4">{t("viescolaire.chevauchement.periodes", { defaultValue: "Les périodes ne doivent pas se chevaucher." })}</p>}
            {errors.contig && <p className="text-danger mb-4">{t("viescolaire.periodes.contigues", { defaultValue: "Les périodes doivent être contigues." })}</p>}
            {failed && <p className="text-danger mb-4">{t("viescolaire.error.sauvegarde", { defaultValue: "Une erreur est survenue lors de la sauvegarde." })}</p>}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" color="tertiary" variant="ghost" onClick={() => setOpen(false)}>
            {t("viescolaire.utils.cancel", { defaultValue: "Annuler" })}
          </Button>
          <Button type="button" color="primary" disabled={drafts.length === 0 || hasError(errors)} onClick={save} data-vsco-period-save>
            {t("viescolaire.utils.save", { defaultValue: "Enregistrer" })}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  );
};
