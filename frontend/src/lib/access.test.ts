import { describe, expect, it } from "vitest";
import { canManagePeriods } from "./access";
import { adminLocalScopeOf } from "../services/queries";

const manage = [{ displayName: "period.year.manage" }];

describe("écriture des périodes spécifiques", () => {
  it("laisse passer le super-administrateur partout", () => {
    expect(canManagePeriods([], true, [], [], "A")).toBe(true);
  });
  it("exige le droit de gestion des périodes sur un établissement de l'usager", () => {
    expect(canManagePeriods(manage, false, [], ["A"], "A")).toBe(true);
    expect(canManagePeriods(manage, false, [], ["A"], "B")).toBe(false); // droit porté, mais établissement B inconnu de l'usager
    expect(canManagePeriods([{ displayName: "autre.droit" }], false, [], ["A"], "A")).toBe(false);
  });
  it("accepte la fonction ADML de l'établissement visé, pas d'un autre", () => {
    expect(canManagePeriods([], false, ["A"], ["A", "B"], "A")).toBe(true);
    expect(canManagePeriods([], false, ["A"], ["A", "B"], "B")).toBe(false);
  });
  it("refuse un enseignant ou un parent (aucun droit, aucune fonction)", () => {
    expect(canManagePeriods(undefined, false, undefined, undefined, "A")).toBe(false);
  });
});

describe("périmètre de la fonction ADML dans userinfo", () => {
  it("lit functions.ADMIN_LOCAL.scope", () => {
    expect(adminLocalScopeOf({ ADMIN_LOCAL: { code: "ADMIN_LOCAL", scope: ["A", "B"] } })).toEqual(["A", "B"]);
  });
  it("tolère l'absence ou une forme inattendue", () => {
    expect(adminLocalScopeOf(undefined)).toEqual([]);
    expect(adminLocalScopeOf({ ADMIN_LOCAL: {} })).toEqual([]);
    expect(adminLocalScopeOf({ ADMIN_LOCAL: { scope: "A" } })).toEqual([]);
    expect(adminLocalScopeOf({ ADMIN_LOCAL: { scope: ["A", 3] } })).toEqual(["A"]);
  });
});
