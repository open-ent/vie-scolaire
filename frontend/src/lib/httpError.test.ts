import { describe, expect, it } from "vitest";
import { httpStatus, isForbidden } from "./httpError";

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
