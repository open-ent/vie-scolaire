import type { InitStatus, TeachersInitStatus } from "../lib/structureInit";
import { http, JSON_HEADERS } from "./http";

export const initService = {
  status: (structureId: string) => http().get<InitStatus>(`/viescolaire/structures/${structureId}/initialization`),
  teachers: (structureId: string) => http().get<TeachersInitStatus>(`/viescolaire/structures/${structureId}/initialization/teachers`),
  /** Lance l'assistant : le serveur travaille en tâche de fond, quelques secondes sont nécessaires. */
  initialize: (structureId: string, body: object) => http().post<unknown>(`/viescolaire/structures/${structureId}/initialize`, body, JSON_HEADERS),
  /** Remet l'établissement à « non initialisé » (les données déjà créées ne sont pas supprimées). */
  reset: (structureId: string) => http().post<unknown>(`/viescolaire/structures/${structureId}/initialize/reset`, {}, JSON_HEADERS),
};
