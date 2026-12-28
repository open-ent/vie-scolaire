import { describe, expect, it } from "vitest";
import { httpStatus, isForbidden, withStatus } from "./httpError";

describe("erreurs HTTP", () => {
  it("lit le code dans les différentes formes d'erreur", () => {
    expect(httpStatus({ response: { status: 403 } })).toBe(403);
    expect(httpStatus({ status: 401 })).toBe(401);
    expect(httpStatus(new Error("401"))).toBe(401);
    expect(httpStatus(new Error("Request failed with status code 500"))).toBe(500);
    expect(httpStatus(null)).toBeUndefined();
  });
  it("reconnaît un droit manquant", () => {
    expect(isForbidden(new Error("403"))).toBe(true);
    expect(isForbidden({ response: { status: 401 } })).toBe(true);
    expect(isForbidden(new Error("500"))).toBe(false);
  });
});

describe("erreur levée par le client de la plateforme (409 suppression de période)", () => {
  it("le corps levé seul ne donne pas le code, withStatus le rétablit", () => {
    const corps = { error: "period.has.notes" };
    expect(httpStatus(corps)).toBeUndefined();
    expect(httpStatus(withStatus(corps, 409))).toBe(409);
    expect(httpStatus("e403")).toBe(403);
  });
  it("forme réelle : periodService.removeSpecific sur un 409 du serveur", async () => {
    const { odeServices } = await import("@open-ent/client");
    const { periodService } = await import("../services/settings.service");
    const axios = (odeServices.http() as unknown as { axios: { defaults: { adapter: unknown } } }).axios;
    axios.defaults.adapter = async () => {
      throw Object.assign(new Error("Request failed"), { response: { status: 409, statusText: "Conflict", headers: {}, data: { error: "period.has.notes" } } });
    };
    const e = await periodService.removeSpecific("s1", 5).catch((x) => x);
    expect(httpStatus(e)).toBe(409);
  });
});
