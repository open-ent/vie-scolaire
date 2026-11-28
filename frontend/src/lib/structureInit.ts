/** Initialisation d'un établissement : année scolaire, trame horaire par défaut, vacances, matière et service par défaut. */

/** Réponse de `GET /viescolaire/structures/:id/initialization`. */
export interface InitStatus {
  initialized?: boolean;
}

/** Réponse de `GET /viescolaire/structures/:id/initialization/teachers` (le nombre peut manquer : on compte la liste). */
export interface TeachersInitStatus {
  teachers?: unknown[];
  count?: number;
}

export const teachersCount = (s: TeachersInitStatus | null | undefined): number =>
  typeof s?.count === "number" ? s.count : Array.isArray(s?.teachers) ? s.teachers.length : 0;

/** Zones de vacances acceptées par le serveur (valeurs de `ZoneEnum`). */
export const INIT_ZONES = ["Zone A", "Zone B", "Zone C", "Corse", "Guadeloupe", "Guyane", "Martinique", "Mayotte", "Nouvelle Calédonie", "Polynésie", "Réunion", "Saint Pierre et Miquelon", "Wallis et Futuna"];

/**
 * Trame horaire par défaut : établissement standard, du lundi au vendredi, mercredi après-midi libre. Le serveur
 * exige les quatre heures mais ne retient que le début du matin et la fin de l'après-midi pour calculer les créneaux.
 */
export const DEFAULT_TIMETABLE = {
  morning: { startHour: "08:00", endHour: "12:00" },
  afternoon: { startHour: "13:00", endHour: "17:00" },
  fullDays: ["MONDAY", "TUESDAY", "THURSDAY", "FRIDAY"],
  halfDays: ["WEDNESDAY"],
};

/** Année scolaire proposée par défaut : du 1er septembre de l'année en cours au 4 juillet suivant. */
export const defaultYear = (now: Date = new Date()) => ({ start: `${now.getFullYear()}-09-01`, end: `${now.getFullYear() + 1}-07-04` });

/** Valide si les dates sont renseignées, la fin après le début, et la zone choisie. */
export const isValidInit = (start: string, end: string, zone: string): boolean => !!start && !!end && start < end && !!zone;

/** Corps de `POST /viescolaire/structures/:id/initialize` (second degré). */
export const initPayload = (start: string, end: string, zone: string) => ({
  schoolYear: { startDate: start, endDate: end },
  timetable: DEFAULT_TIMETABLE,
  holidays: { system: "FRENCH", zone },
  initType: "TWO_D",
});
