import { Action, hasWorkflow } from "./access";

/** Droits du module Présences et incidents : qui peut punir ou sanctionner peut convoquer. */
const PUNISH = ["fr.openent.incidents.controller.FakeRight|punishmentCreate", "fr.openent.incidents.controller.FakeRight|sanctionCreate"];
const PRIMARY_SCHOOL = "fr.openent.presences.controller.FakeRight|presences1D";

/** Le bouton « Convoquer » est-il proposé ? Jamais dans le 1er degré, comme dans l'application Présences. */
export const canSummon = (actions: Action[] | undefined): boolean =>
  PUNISH.some((right) => hasWorkflow(actions, right)) && !hasWorkflow(actions, PRIMARY_SCHOOL);

/**
 * Formulaire de convocation de l'application Incidents, déjà rempli pour cet élève (origine : dossier de l'élève).
 * Le nom est encodé une première fois : il peut contenir une virgule ou un « ~ », qui servent de séparateurs.
 */
export const summonsLink = (student: { id: string; name: string }, structureId: string): string =>
  `/incidents?ui=react#/convocations?${new URLSearchParams({ students: `${student.id}~${encodeURIComponent(student.name)}`, origin: "RECORD", structure: structureId })}`;
