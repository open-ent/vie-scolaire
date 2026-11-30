import { HabilitationRow, habilitationPayload, Personnel } from "../lib/habilitations";
import { http, JSON_HEADERS } from "./http";

/** Le client HTTP ne lève pas sur un statut d'erreur : on lit l'état de la dernière réponse juste après l'appel. */
const unwrap = <T>(res: T): T => {
  if (http().isResponseError()) throw new Error(String(http().latestResponse?.status ?? "http"));
  return res;
};

/** Habilitations d'inspection, gérées par le module cahier de textes (diary). */
export const habilitationService = {
  /**
   * Inspecteurs de l'établissement : les comptes porteurs de la fonction « Inspection » (services académiques)
   * dont le périmètre couvre l'établissement, et non l'ensemble de ses personnels.
   */
  personnels: async (structureId: string) =>
    unwrap(await http().get<Personnel[]>(`/diary/inspectors/${structureId}`)) ?? [],
  list: async (inspectorId: string, structureId: string) =>
    unwrap(await http().get<HabilitationRow[]>(`/diary/inspector-habilitations/${inspectorId}/${structureId}`)),
  /** Refusé (401) si l'usager n'est ni super-administrateur, ni ADML, ni membre de la direction de l'établissement. */
  create: async (inspectorId: string, teacherId: string, structureId: string) => {
    unwrap(await http().post<unknown>("/diary/inspector-habilitation", habilitationPayload(inspectorId, teacherId, structureId), JSON_HEADERS));
  },
  remove: async (inspectorId: string, teacherId: string, structureId: string) => {
    unwrap(await http().delete<unknown>(`/diary/inspector-habilitation/${inspectorId}/${teacherId}/${structureId}`));
  },
};
