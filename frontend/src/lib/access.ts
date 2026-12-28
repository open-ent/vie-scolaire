/** Une action du bureau (droit « workflow ») telle que la renvoie `/auth/oauth2/userinfo`. */
export interface Action {
  name?: string;
  displayName?: string;
}

/** Application accessible à l'usager (`apps` de userinfo). */
export interface App {
  address?: string;
}

/** Droits de paramétrage du module (noms d'affichage de leurs actions). */
export const RIGHTS = {
  periodYearManage: "period.year.manage",
  timeSlotsManage: "time.slot.manage",
  paramServices: "viescolaire.paramServices",
  paramTrombinoscope: "viescolaire.trombinoscope.manage",
  initData: "viesco.setting.initalisation.data",
} as const;

/** Vrai si l'usager porte ce droit (par nom d'affichage ou par nom complet). */
export const hasWorkflow = (actions: Action[] | undefined, right: string): boolean =>
  (actions ?? []).some((a) => a.displayName === right || a.name === right);

/** Vrai si l'application de cette adresse (`/presences`…) fait partie de celles de l'usager. */
export const canAccessApp = (apps: App[] | undefined, address: string): boolean =>
  (apps ?? []).some((a) => a.address === address);

/**
 * Directeur d'école primaire sans être super-administrateur : l'onglet « Emploi du temps » lui est masqué
 * (il s'initialise depuis l'application Présences), comme dans l'AngularJS.
 */
export const isDirector1DNonAdmc = (actions: Action[] | undefined, superAdmin: boolean): boolean =>
  hasWorkflow(actions, "presences.init.settings.1d") && hasWorkflow(actions, "presences.init.popup") && !superAdmin;

/**
 * Qui peut créer, modifier ou supprimer une période spécifique : même règle que le serveur (`AdminOwnStructureRight`).
 * Super-administrateur, ou droit « period.year.manage » sur un établissement de l'usager, ou fonction ADML
 * (administrateur local) dont le périmètre contient l'établissement.
 * Exemple : une directrice ADML de l'établissement A le peut sur A, pas sur B ; un enseignant ne le peut jamais.
 * `adminLocalScope` vient de `functions.ADMIN_LOCAL.scope` de userinfo ; absent, on suppose « pas ADML » (le serveur reste juge).
 */
export const canManagePeriods = (
  actions: Action[] | undefined,
  superAdmin: boolean,
  adminLocalScope: string[] | undefined,
  userStructureIds: string[] | undefined,
  structureId: string,
): boolean =>
  superAdmin
  || ((userStructureIds ?? []).includes(structureId) && hasWorkflow(actions, RIGHTS.periodYearManage))
  || (adminLocalScope ?? []).includes(structureId);
