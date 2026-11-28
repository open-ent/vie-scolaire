/** Code HTTP d'une erreur d'appel (client de la plateforme, `fetch` encapsulé, ou message « Request failed with status code 401 »). */
export const httpStatus = (e: unknown): number | undefined => {
  const o = e as { response?: { status?: number }; status?: number; message?: string } | null | undefined;
  if (!o) return undefined;
  if (typeof o.response?.status === "number") return o.response.status;
  if (typeof o.status === "number") return o.status;
  const m = /\b(40[0-9]|50[0-9])\b/.exec(String(o.message ?? ""));
  return m ? Number(m[1]) : undefined;
};

/** Vrai si l'erreur signifie « droit manquant » (401 ou 403). */
export const isForbidden = (e: unknown): boolean => {
  const s = httpStatus(e);
  return s === 401 || s === 403;
};
