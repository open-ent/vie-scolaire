/** Habilitations d'inspection (cahier de textes) : un inspecteur est habilité, dans un établissement, pour des enseignants précis. */

/** Personnel de l'établissement, candidat inspecteur (réponse de /viescolaire/user/list?profile=Personnel). */
export interface Personnel {
  id: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
}

/** Ligne de diary.inspector_habilitation renvoyée par GET /diary/inspector-habilitations/:inspecteur/:établissement. */
export interface HabilitationRow {
  inspector_id: string;
  teacher_id: string;
  structure_id: string;
}

/** Nom affiché d'un personnel. Ex. : {lastName: "LEFEVRE", firstName: "Claire"} → « LEFEVRE Claire ». */
export const personnelLabel = (p: Personnel): string =>
  (p.displayName ?? `${p.lastName ?? ""} ${p.firstName ?? ""}`).trim() || p.id;

/** Personnels triés par nom, pour la liste de choix de l'inspecteur. */
export const sortPersonnels = (list: Personnel[]): Personnel[] =>
  [...list].sort((a, b) => personnelLabel(a).localeCompare(personnelLabel(b), "fr"));

/** Identifiants des enseignants habilités (une habilitation par ligne, doublons ignorés). */
export const habilitatedTeacherIds = (rows: HabilitationRow[] | unknown): string[] =>
  Array.isArray(rows) ? [...new Set((rows as HabilitationRow[]).map((r) => r.teacher_id).filter(Boolean))] : [];

/**
 * Enseignants encore habilitables pour cet inspecteur : ceux de l'établissement sans habilitation, triés par nom.
 * Ex. : enseignants [Martin, Durand], habilité pour Martin → [Durand].
 */
export const availableTeachers = <T extends { id: string; displayName: string }>(teachers: T[], habilitated: string[]): T[] =>
  teachers.filter((t) => !habilitated.includes(t.id)).sort((a, b) => a.displayName.localeCompare(b.displayName, "fr"));

/** Corps attendu par POST /diary/inspector-habilitation (noms en camelCase, lus tels quels par le serveur). */
export const habilitationPayload = (inspectorId: string, teacherId: string, structureId: string) => ({ inspectorId, teacherId, structureId });
