import { http, JSON_HEADERS } from "./http";
import type { Found } from "../lib/trombinoscope";
import type { MementoStudent } from "../lib/memento";

export const mementoService = {
  /** Vrai si l'utilisateur courant a accès au mémento (enseignant ou personnel). */
  access: async () => !!(await http().get<{ access: boolean }>("/viescolaire/memento/access"))?.access,
  student: (id: string) => http().get<MementoStudent>(`/viescolaire/memento/students/${id}`),
  /** `shared` : vrai = partagé en lecture avec les autres personnels, faux = privé. */
  saveComment: (id: string, comment: string, shared: boolean) => http().post<unknown>(`/viescolaire/memento/students/${id}/comments`, { comment, shared }, JSON_HEADERS),
  searchStudents: (structureId: string, q: string) =>
    http().get<Found[]>(`/viescolaire/user/search?q=${encodeURIComponent(q.replace("\\s", "").toLowerCase())}&structureId=${structureId}&field=lastName&field=firstName&field=displayName&profile=Student`),
};
