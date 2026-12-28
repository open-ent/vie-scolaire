/** Mémo d'un autre membre du personnel, partagé en lecture seule. */
export interface SharedMemo {
  owner: string;
  owner_name: string;
  comment: string;
}

/** Fiche de l'élève renvoyée par `GET /viescolaire/memento/students/:id` (les champs utiles à l'écran). */
export interface MementoStudent {
  id: string;
  name: string;
  birth_date?: string;
  classes?: string[];
  groups?: string[];
  comment: string;
  /** Vrai si l'auteur du mémo (l'utilisateur courant) l'a partagé. */
  shared: boolean;
  shared_comments: SharedMemo[];
}

/** Le bouton « Enregistrer » n'est actif que si le texte ou le choix de partage a changé depuis la dernière sauvegarde. */
export const memoChanged = (saved: { comment: string; shared: boolean }, draft: { comment: string; shared: boolean }): boolean =>
  saved.comment !== draft.comment || saved.shared !== draft.shared;

/**
 * Un mémo vide n'a rien à partager : la case est proposée seulement quand il y a du texte, et un mémo vidé redevient privé.
 */
export const effectiveShared = (comment: string, shared: boolean): boolean => shared && comment.trim().length > 0;

/** Auteur affiché au-dessus d'un mémo partagé : le nom, ou « Ancien compte » quand le compte n'existe plus. */
export const authorOf = (m: SharedMemo, fallback = "Ancien compte"): string => (m.owner_name.trim() ? m.owner_name : fallback);
