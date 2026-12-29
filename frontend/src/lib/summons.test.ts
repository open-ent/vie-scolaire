import { describe, expect, it } from "vitest";
import { canSummon, summonsLink } from "./summons";

const right = (name: string) => ({ name: `fr.openent.${name}` });

describe("convocation depuis le mémento", () => {
  it("est proposée à qui peut punir ou sanctionner, sauf dans le 1er degré", () => {
    expect(canSummon([right("incidents.controller.FakeRight|punishmentCreate")])).toBe(true);
    expect(canSummon([right("incidents.controller.FakeRight|sanctionCreate")])).toBe(true);
    expect(canSummon([right("incidents.controller.FakeRight|punishmentsView")])).toBe(false);
    expect(canSummon([right("incidents.controller.FakeRight|punishmentCreate"), right("presences.controller.FakeRight|presences1D")])).toBe(false);
    expect(canSummon(undefined)).toBe(false);
  });
  it("ouvre le formulaire rempli avec l'élève, l'origine et l'établissement", () => {
    expect(summonsLink({ id: "e1", name: "MARTIN Léa" }, "s1")).toBe("/incidents?ui=react#/convocations?students=e1%7EMARTIN%2520L%25C3%25A9a&origin=RECORD&structure=s1");
  });
});
