import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { coefficientPayload, coefficientRows, COEFFICIENT_MAX, parseCoefficient, Service } from "../lib/services";
import { canManagePeriods } from "../lib/access";
import { specificGroups } from "../lib/periods";
import { useMe } from "../services/queries";
import { periodService, teachingService } from "../services/settings.service";
import { HintText } from "./HintText";

/**
 * Coefficients des services propres à une période spécifique (brevet blanc, bac blanc…) : choix de la période,
 * puis un coefficient par service et par classe. Vide = le coefficient du service s'applique.
 */
export const ServicePeriodCoefficients = ({ structureId, services }: { structureId: string; services: Service[] }) => {
  const { t } = useTranslation("viescolaire");
  const qc = useQueryClient();
  const me = useMe();
  // le serveur refuse (403) l'écriture à qui n'administre pas l'établissement : lecture seule pour les autres
  const canWrite = !!me.data && canManagePeriods(me.data.actions, me.data.superAdmin, me.data.adminLocalScope, me.data.structureIds, structureId);
  const periodsQ = useQuery({ queryKey: ["periods", structureId], queryFn: () => periodService.list(structureId) });
  const specifics = useMemo(() => specificGroups(periodsQ.data ?? []), [periodsQ.data]);
  const [chosen, setChosen] = useState<number | null>(null);
  const periodId = chosen ?? specifics[0]?.id_type ?? null;
  const overridesQ = useQuery({
    queryKey: ["servicePeriodCoefficients", structureId, periodId],
    queryFn: () => teachingService.periodCoefficients(structureId, periodId as number),
    enabled: periodId !== null,
  });
  const rows = useMemo(() => (periodId === null ? [] : coefficientRows(services, overridesQ.data ?? [], periodId)), [services, overridesQ.data, periodId]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (key: string) => {
    const row = rows.find((r) => r.key === key);
    const raw = edits[key];
    if (!canWrite || !row || raw === undefined || periodId === null) return;
    const value = parseCoefficient(raw);
    if (value === undefined) {
      setMessage({ ok: false, text: t("viescolaire.service.coefficient.invalide", { defaultValue: "Le coefficient est un nombre entier de 0 à {{max}}, ou vide pour garder celui du service.", max: COEFFICIENT_MAX }) });
      return;
    }
    try {
      await teachingService.setPeriodCoefficient(structureId, coefficientPayload(row, periodId, value));
      setEdits(({ [key]: _done, ...rest }) => rest);
      setMessage({ ok: true, text: t("viescolaire.service.coefficient.enregistre", { defaultValue: "Le coefficient a bien été enregistré." }) });
      await qc.invalidateQueries({ queryKey: ["servicePeriodCoefficients", structureId, periodId] });
    } catch {
      setMessage({ ok: false, text: t("viescolaire.error.sauvegarde", { defaultValue: "Une erreur est survenue lors de la sauvegarde." }) });
    }
  };

  return (
    <section className="mt-32" data-vsco-period-coefficients>
      <h3 className="h5 mb-8">{t("viescolaire.service.coefficient.titre", { defaultValue: "Coefficients par période spécifique" })}</h3>
      <HintText id="school.services.coefficients" />
      {!canWrite && me.data && (
        <p className="text-muted" data-vsco-coef-readonly>
          {t("viescolaire.service.coefficient.lectureSeule", { defaultValue: "Seule la direction de l'établissement peut modifier ces coefficients. Exemple : donner un coefficient 3 aux mathématiques pour le brevet blanc." })}
        </p>
      )}
      {specifics.length === 0 ? (
        <p className="text-muted" data-vsco-coef-none>
          {t("viescolaire.service.coefficient.aucune", { defaultValue: "Aucune période spécifique : créez-en une dans « Périodes » pour lui donner des coefficients propres." })}
        </p>
      ) : (
        <>
          <div className="mb-16" style={{ maxWidth: 320 }}>
            <label className="form-label" htmlFor="vsco-coef-period">{t("viescolaire.utils.periode", { defaultValue: "Période" })}</label>
            <select id="vsco-coef-period" className="form-select" value={periodId ?? ""} onChange={(e) => { setChosen(Number(e.target.value)); setEdits({}); setMessage(null); }} data-vsco-coef-period>
              {specifics.map((g) => (
                <option key={g.id_type} value={g.id_type}>{g.libelle}</option>
              ))}
            </select>
          </div>
          {message && (
            <p className={message.ok ? "text-success" : "text-danger"} role={message.ok ? "status" : "alert"} data-vsco-coef-message>{message.text}</p>
          )}
          <table className="table" data-vsco-coef-table>
            <thead>
              <tr>
                <th>{t("evaluation.service.columns.matiere", { defaultValue: "Matière" })}</th>
                <th>{t("evaluation.service.columns.classGroup", { defaultValue: "Classe / groupe" })}</th>
                <th>{t("evaluation.service.columns.teacher", { defaultValue: "Enseignant" })}</th>
                <th>{t("viescolaire.service.coefficient.service", { defaultValue: "Coefficient du service" })}</th>
                <th>{t("viescolaire.service.coefficient.periode", { defaultValue: "Coefficient pour cette période" })}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const value = edits[r.key] ?? (r.override === null ? "" : String(r.override));
                return (
                  <tr key={r.key} data-vsco-coef-row={`${r.topicName}|${r.groupName}`}>
                    <td>{r.topicName}</td>
                    <td>{r.groupName}</td>
                    <td>{r.teacherName}</td>
                    <td>{r.base}</td>
                    <td style={{ maxWidth: 160 }}>
                      {canWrite ? (
                        <input
                          className="form-control"
                          inputMode="numeric"
                          value={value}
                          placeholder={t("viescolaire.service.coefficient.commeService", { defaultValue: "comme le service" })}
                          aria-label={`${t("viescolaire.service.coefficient.periode", { defaultValue: "Coefficient pour cette période" })} ${r.topicName} ${r.groupName}`}
                          onChange={(e) => setEdits({ ...edits, [r.key]: e.target.value })}
                          onBlur={() => save(r.key)}
                          onKeyDown={(e) => { if (e.key === "Enter") save(r.key); }}
                          data-vsco-coef-input={`${r.topicName}|${r.groupName}`}
                        />
                      ) : (
                        <span data-vsco-coef-value={`${r.topicName}|${r.groupName}`}>{r.override === null ? t("viescolaire.service.coefficient.commeService", { defaultValue: "comme le service" }) : r.override}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
};
