/** Code HTTP d'une erreur d'appel (client de la plateforme, `fetch` encapsulé, ou message « Request failed with status code 401 »). */
export const httpStatus = (e: unknown): number | undefined => {
  const o = e as { response?: { status?: number }; status?: number; message?: string } | null | undefined;
  if (!o) return undefined;
  if (typeof o.response?.status === "number") return o.response.status;
  if (typeof o.status === "number") return o.status;
  // corps d'erreur de la plateforme « e403 » (page HTML remplacée par un code)
  if (typeof e === "string") { const c = /^e(40[0-9]|50[0-9])$/.exec(e); if (c) return Number(c[1]); }
  const m = /\b(40[0-9]|50[0-9])\b/.exec(String(o.message ?? ""));
  return m ? Number(m[1]) : undefined;
};

/** Vrai si l'erreur signifie « droit manquant » (401 ou 403). */
export const isForbidden = (e: unknown): boolean => {
  const s = httpStatus(e);
  return s === 401 || s === 403;
};

/**
 * Le client de la plateforme lève le CORPS de la réponse (ex. `{ error: "period.has.notes" }` ou « e403 »),
 * pas la réponse : le code est perdu. On le rattache à l'erreur pour que `httpStatus` le retrouve.
 * Exemple : `withStatus({ error: "period.has.notes" }, 409)` → httpStatus(...) vaut 409.
 */
export const withStatus = (e: unknown, status: number | undefined): Error & { status?: number } => {
  const err: Error & { status?: number } = new Error(typeof e === "string" ? e : (e as { message?: string } | null)?.message ?? JSON.stringify(e) ?? "http");
  err.status = status ?? httpStatus(e);
  return err;
};
