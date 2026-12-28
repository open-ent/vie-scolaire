import { Action, App, canAccessApp, hasWorkflow, isDirector1DNonAdmc, RIGHTS } from "./access";

/** Services activés pour la plateforme (variable `window.vscoServices` posée par la vue). */
export interface Services {
  competences?: boolean;
  presences?: boolean;
  diary?: boolean;
  edt?: boolean;
}

export type SectionId = "ecole" | "competences" | "presences" | "diary" | "edt" | "memento";
export const SCHOOL_TAB_IDS = ["annee", "periodes", "exclusions", "creneaux", "services", "regroupements", "trombinoscope", "initialisation"] as const;
export type SchoolTabId = "annee" | "periodes" | "exclusions" | "creneaux" | "services" | "regroupements" | "trombinoscope" | "initialisation";

export interface Context {
  actions?: Action[];
  apps?: App[];
  superAdmin?: boolean;
  services?: Services;
  /** Accès au mémento élève (enseignant ou personnel), connu par `GET /viescolaire/memento/access`. */
  memento?: boolean;
}

/** Onglets principaux visibles : « École » toujours, les autres selon l'application accessible et le service activé (le super-administrateur accède à toutes les applications). */
export const visibleSections = (c: Context): SectionId[] => {
  const s = c.services ?? {};
  const out: SectionId[] = ["ecole"];
  if (s.competences && (c.superAdmin || canAccessApp(c.apps, "/competences"))) out.push("competences");
  if (s.presences && (c.superAdmin || canAccessApp(c.apps, "/presences")) && !isDirector1DNonAdmc(c.actions, !!c.superAdmin)) out.push("presences");
  if (s.diary && (c.superAdmin || canAccessApp(c.apps, "/diary"))) out.push("diary");
  if (s.edt && (c.superAdmin || canAccessApp(c.apps, "/edt")) && !isDirector1DNonAdmc(c.actions, !!c.superAdmin)) out.push("edt");
  if (c.memento) out.push("memento");
  return out;
};

/** Sous-onglets de l'onglet « École » visibles (certains exigent un droit de gestion). */
export const visibleSchoolTabs = (c: Context): SchoolTabId[] => {
  // Le super-administrateur n'a ni droits nominatifs ni applications rattachées : il voit tout.
  const can = (r: string) => !!c.superAdmin || hasWorkflow(c.actions, r);
  const out: SchoolTabId[] = [];
  if (can(RIGHTS.periodYearManage)) out.push("annee");
  out.push("periodes");
  if (can(RIGHTS.periodYearManage)) out.push("exclusions");
  if (can(RIGHTS.timeSlotsManage)) out.push("creneaux");
  if (can(RIGHTS.paramServices)) out.push("services");
  out.push("regroupements");
  if (can(RIGHTS.paramTrombinoscope)) out.push("trombinoscope");
  // Initialisation : administrateur de l'établissement (droit d'initialisation) ou super-administrateur.
  if (can(RIGHTS.initData)) out.push("initialisation");
  return out;
};

/** Sous-onglet affiché à l'ouverture : « Périodes » (comme l'AngularJS), sinon le premier visible. */
export const defaultSchoolTab = (tabs: SchoolTabId[]): SchoolTabId | undefined =>
  tabs.includes("periodes") ? "periodes" : tabs[0];
