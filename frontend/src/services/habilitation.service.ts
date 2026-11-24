import { HabilitationRow, habilitationPayload, Personnel } from "../lib/habilitations";
import { http, JSON_HEADERS } from "./http";

/** Le client HTTP ne lève pas sur un statut d'erreur : on lit l'état de la dernière réponse juste après l'appel. */
const unwrap = <T>(res: T): T => {
  if (http().isResponseError()) throw new Error(String(http().latestResponse?.status ?? "http"));
  return res;
};

/** Habilitations d'inspection, gérées par le module cahier de textes (diary). */
export const habilitationService = {
  /** Personnels de l'établissement, parmi lesquels on choisit l'inspecteur (comme l'écran AngularJS). */
  personnels: async (structureId: string) =>
    unwrap(await http().get<Personnel[]>(`/viescolaire/user/list?profile=Personnel&structureId=${structureId}`)) ?? [],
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
