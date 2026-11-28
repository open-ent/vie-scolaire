import type { InitStatus, TeachersInitStatus } from "../lib/structureInit";
import { http, JSON_HEADERS } from "./http";

/** Applications de vie scolaire disponibles sur la plateforme (`GET /viescolaire/config`). */
export interface ModulesConfig {
  competences?: boolean;
  presences?: boolean;
  diary?: boolean;
  edt?: boolean;
  massmailing?: boolean;
}

export const initService = {
  /** `fetch` direct : le client de la plateforme ne signale pas les erreurs HTTP par une exception. */
  modules: async (): Promise<ModulesConfig> => {
    const res = await fetch("/viescolaire/config", { credentials: "include", headers: { Accept: "application/json" } });
    if (!res.ok) throw Object.assign(new Error(String(res.status)), { status: res.status });
    return (await res.json().catch(() => ({}))) as ModulesConfig;
  },
  status: (structureId: string) => http().get<InitStatus>(`/viescolaire/structures/${structureId}/initialization`),
  teachers: (structureId: string) => http().get<TeachersInitStatus>(`/viescolaire/structures/${structureId}/initialization/teachers`),
  /** Lance l'assistant : le serveur travaille en tâche de fond, quelques secondes sont nécessaires. */
  initialize: (structureId: string, body: object) => http().post<unknown>(`/viescolaire/structures/${structureId}/initialize`, body, JSON_HEADERS),
  /** Remet l'établissement à « non initialisé » (les données déjà créées ne sont pas supprimées). */
  reset: (structureId: string) => http().post<unknown>(`/viescolaire/structures/${structureId}/initialize/reset`, {}, JSON_HEADERS),
};
