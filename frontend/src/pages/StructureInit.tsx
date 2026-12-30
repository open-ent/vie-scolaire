import { Button, Modal } from "@open-ent/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useStructure } from "../components/StructureContext";
import { defaultYear, INIT_ZONES, initPayload, isValidInit, teachersCount } from "../lib/structureInit";
import { isForbidden } from "../lib/httpError";
import { initService, ModulesConfig } from "../services/init.service";

type Notice = { ok: boolean; text: string } | null;

/** Applications de vie scolaire proposées par la plateforme : nom, rôle en une phrase, exemple d'usage. */
const MODULES: Array<{ key: keyof ModulesConfig; label: [string, string]; desc: [string, string] }> = [
  { key: "competences", label: ["viescolaire.modules.competences", "Compétences"], desc: ["viescolaire.modules.competences.desc", "Évaluation par compétences et niveaux. Exemple : le niveau « Maîtrise satisfaisante » d'un élève figure sur son bulletin."] },
  { key: "presences", label: ["viescolaire.modules.presences", "Présences"], desc: ["viescolaire.modules.presences.desc", "Gestion des absences et retards. Exemple : l'enseignant fait l'appel de 8 h à 9 h en 6e A."] },
  { key: "diary", label: ["viescolaire.modules.diary", "Cahier de texte"], desc: ["viescolaire.modules.diary.desc", "Journal de bord et devoirs. Exemple : « Exercices 3 et 4 page 52 » à rendre pour jeudi."] },
  { key: "edt", label: ["viescolaire.modules.edt", "Emploi du temps"], desc: ["viescolaire.modules.edt.desc", "Planification des cours et des créneaux. Exemple : mathématiques en 6e A le lundi de 8 h à 9 h."] },
  { key: "massmailing", label: ["viescolaire.modules.massmailing", "Envoi massif"], desc: ["viescolaire.modules.massmailing.desc", "Communication en masse aux familles. Exemple : un courrier à toutes les familles de la 6e A."] },
];

/**
 * Initialisation de l'établissement (second degré) : crée d'un coup l'année scolaire, la trame horaire par défaut, les
 * vacances de la zone choisie ; pour une école seulement, la matière « École », ses services et ses cours. Réservé à l'administrateur de l'établissement.
 * Ex. du 01/09/2026 au 04/07/2027, zone B (Morlaix) : l'établissement passe à « Initialisé ».
 */
export const StructureInit = () => {
  const { t } = useTranslation("viescolaire");
  const structure = useStructure();
  const qc = useQueryClient();
  const initial = defaultYear();
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [zone, setZone] = useState("");
  const [confirm, setConfirm] = useState<"init" | "reset" | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const modules = useQuery({ queryKey: ["vsco-modules"], queryFn: () => initService.modules(), retry: false, staleTime: Infinity });
  const statusKey = ["structure-init", structure.id];
  const status = useQuery({ queryKey: [...statusKey, "status"], queryFn: () => initService.status(structure.id), retry: false });
  const teachers = useQuery({ queryKey: [...statusKey, "teachers"], queryFn: () => initService.teachers(structure.id), retry: false });
  const denied = isForbidden(status.error) || isForbidden(teachers.error);
  const initialized = !!status.data?.initialized;
  const count = teachersCount(teachers.data);
  const valid = isValidInit(start, end, zone);

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: statusKey })]);

  const run = async (kind: "init" | "reset") => {
    setConfirm(null);
    setBusy(true);
    setNotice(null);
    try {
      if (kind === "init") {
        await initService.initialize(structure.id, initPayload(start, end, zone));
        setNotice({ ok: true, text: t("viescolaire.init.launched", { defaultValue: "Initialisation lancée : l'année scolaire, la trame horaire et les vacances sont créées en arrière-plan, quelques secondes suffisent." }) });
        // Le serveur travaille en tâche de fond : on relit l'état à quelques reprises.
        for (const delay of [2000, 4000, 6000]) {
          await new Promise((r) => setTimeout(r, delay));
          await refresh();
        }
      } else {
        await initService.reset(structure.id);
        setNotice({ ok: true, text: t("viescolaire.init.resetDone", { defaultValue: "Initialisation réinitialisée : l'établissement est de nouveau « non initialisé »." }) });
        await refresh();
      }
    } catch {
      setNotice({ ok: false, text: t("viescolaire.init.error", { defaultValue: "L'opération a échoué. Vérifiez vos droits sur cet établissement puis réessayez." }) });
    } finally {
      setBusy(false);
    }
  };

  if (denied) {
    return (
      <section data-vsco-init>
        <h2 className="h4 mb-16">{t("viescolaire.init.title", { defaultValue: "Initialisation de l'établissement" })}</h2>
        <p className="text-danger" role="alert">
          {t("viescolaire.init.denied", { defaultValue: "Accès non autorisé : vous n'avez pas les droits nécessaires pour administrer le module Vie Scolaire sur cet établissement. Un compte avec le rôle administrateur Vie Scolaire pour cet établissement est requis." })}
        </p>
      </section>
    );
  }

  return (
    <section data-vsco-init>
      <h2 className="h4 mb-16">{t("viescolaire.init.title", { defaultValue: "Initialisation de l'établissement" })}</h2>
      {/* L'aide « school.initialisation » est déjà affichée par l'onglet Établissement, au-dessus de l'écran. */}
      {notice && (
        <p className={notice.ok ? "text-success" : "text-danger"} role={notice.ok ? "status" : "alert"} data-vsco-message>
          {notice.text}
        </p>
      )}

      <div className="mb-24" data-vsco-init-status>
        <p className="mb-8">
          <strong>{t("viescolaire.init.state", { defaultValue: "État de l'établissement" })} : </strong>
          <span
            // Style entièrement explicite (sans la classe « badge » du thème, dont le texte est petit et fin) : texte blanc de 16 px en gras sur fond plein.
            style={{ display: "inline-block", backgroundColor: initialized ? "#1a7a38" : "#495057", color: "#fff", fontSize: "16px", fontWeight: 700, lineHeight: 1.2, padding: "6px 16px", borderRadius: 6 }}
            data-vsco-init-state={initialized ? "done" : "todo"}
          >
            {status.isLoading ? "…" : initialized ? t("viescolaire.init.done", { defaultValue: "Initialisé" }) : t("viescolaire.init.todo", { defaultValue: "Non initialisé" })}
          </span>
        </p>
        <p className="mb-0">
          <strong>{t("viescolaire.init.teachers", { defaultValue: "Statut d'initialisation des enseignants" })} : </strong>
          {count > 0
            ? t("viescolaire.init.teachersCount", { defaultValue: "[[count]] enseignant(s)", count })
            : t("viescolaire.init.teachersNone", { defaultValue: "aucun enseignant — lancez l'initialisation ci-dessous" })}
        </p>
      </div>

      <h3 className="h5 mb-12">{t("viescolaire.modules.title", { defaultValue: "Modules disponibles" })}</h3>
      <p className="text-muted">
        {t("viescolaire.modules.intro", { defaultValue: "Les applications de vie scolaire proposées par la plateforme. Un module inactif n'a pas d'onglet dans cet écran. Exemple : sans « Envoi massif » actif, aucun courrier de masse n'est possible." })}
      </p>
      <div className="d-flex flex-wrap gap-16 mb-24" data-vsco-modules>
        {modules.isError && <p className="text-danger" role="alert">{t("viescolaire.modules.error", { defaultValue: "Impossible de lire la liste des modules." })}</p>}
        {MODULES.map((m) => {
          const on = !!modules.data?.[m.key];
          return (
            <div key={m.key} className="card p-16" style={{ width: 260 }} data-vsco-module={m.key} data-vsco-module-active={on ? "true" : "false"}>
              <div className="d-flex justify-content-between align-items-start gap-8 mb-8">
                <strong style={{ fontSize: "16px" }}>{t(m.label[0], { defaultValue: m.label[1] })}</strong>
                <span style={{ display: "inline-block", backgroundColor: on ? "#1a7a38" : "#495057", color: "#fff", fontSize: "14px", fontWeight: 700, padding: "3px 10px", borderRadius: 6 }}>
                  {on ? t("viescolaire.modules.on", { defaultValue: "Actif" }) : t("viescolaire.modules.off", { defaultValue: "Inactif" })}
                </span>
              </div>
              <span className="text-muted small">{t(m.desc[0], { defaultValue: m.desc[1] })}</span>
            </div>
          );
        })}
      </div>

      <h3 className="h5 mb-12">{t("viescolaire.init.form", { defaultValue: "Lancer l'initialisation" })}</h3>
      <div className="d-flex gap-16 flex-wrap align-items-end mb-16">
        <div>
          <label htmlFor="vsco-init-start" className="form-label">{t("viescolaire.utils.datedebut", { defaultValue: "Date de début" })}</label>
          <input id="vsco-init-start" type="date" className="form-control" value={start} onChange={(e) => setStart(e.target.value)} data-vsco-init-start />
        </div>
        <div>
          <label htmlFor="vsco-init-end" className="form-label">{t("viescolaire.utils.datefin", { defaultValue: "Date de fin" })}</label>
          <input id="vsco-init-end" type="date" className="form-control" value={end} onChange={(e) => setEnd(e.target.value)} data-vsco-init-end />
        </div>
        <div>
          <label htmlFor="vsco-init-zone" className="form-label">{t("viescolaire.init.zone", { defaultValue: "Zone de vacances scolaires" })} *</label>
          <select id="vsco-init-zone" className="form-select" value={zone} onChange={(e) => setZone(e.target.value)} data-vsco-init-zone>
            <option value="">{t("viescolaire.init.zoneChoose", { defaultValue: "Choisir une zone" })}</option>
            {INIT_ZONES.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
        </div>
        <Button type="button" color="primary" disabled={!valid || busy} onClick={() => setConfirm("init")} data-vsco-init-launch>
          {t("viescolaire.init.launch", { defaultValue: "Lancer l'initialisation" })}
        </Button>
      </div>
      {!valid && (
        <p className="text-muted" data-vsco-init-hint>
          {t("viescolaire.init.invalid", { defaultValue: "Renseignez les deux dates (la fin après le début) et choisissez la zone de vacances." })}
        </p>
      )}

      {initialized && (
        <div className="mt-24">
          <Button type="button" color="danger" variant="outline" disabled={busy} onClick={() => setConfirm("reset")} data-vsco-init-reset>
            {t("viescolaire.init.reset", { defaultValue: "Réinitialiser" })}
          </Button>
        </div>
      )}

      <Modal id="vsco-init-confirm" isOpen={confirm !== null} onModalClose={() => setConfirm(null)}>
        <Modal.Header onModalClose={() => setConfirm(null)}>
          {confirm === "reset" ? t("viescolaire.init.resetTitle", { defaultValue: "Réinitialiser l'initialisation" }) : t("viescolaire.init.title", { defaultValue: "Initialisation de l'établissement" })}
        </Modal.Header>
        <Modal.Body>
          <p>
            {confirm === "reset"
              ? t("viescolaire.init.resetBody", { defaultValue: "L'établissement redevient « non initialisé » : les cours et les services créés avec la matière par défaut sont supprimés. Voulez-vous continuer ?" })
              : t("viescolaire.init.launchBody", { defaultValue: "Vous allez créer l'année scolaire, la trame horaire par défaut et les vacances de cet établissement. Pour une école maternelle ou élémentaire, une matière « École » et ses cours sont aussi créés ; pour un collège ou un lycée, aucun cours n'est créé. Si une année existe déjà, elle est mise à jour. Voulez-vous continuer ?" })}
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" color="tertiary" variant="ghost" onClick={() => setConfirm(null)}>
            {t("viescolaire.utils.cancel", { defaultValue: "Annuler" })}
          </Button>
          <Button type="button" color={confirm === "reset" ? "danger" : "primary"} onClick={() => confirm && run(confirm)} data-vsco-init-confirm>
            {t("viescolaire.utils.confirm", { defaultValue: "Confirmer" })}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  );
};
