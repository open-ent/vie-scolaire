import { describe, expect, it } from "vitest";
import { authorOf, effectiveShared, memoChanged } from "./memento";

describe("mémo de l'élève", () => {
  it("détecte un changement de texte ou de partage", () => {
    const saved = { comment: "Allergie aux arachides", shared: false };
    expect(memoChanged(saved, { ...saved })).toBe(false);
    expect(memoChanged(saved, { ...saved, comment: "Allergie aux arachides et au lait" })).toBe(true);
    expect(memoChanged(saved, { ...saved, shared: true })).toBe(true);
  });
  it("ne partage jamais un mémo vide : il redevient privé", () => {
    expect(effectiveShared("Allergie aux arachides", true)).toBe(true);
    expect(effectiveShared("Allergie aux arachides", false)).toBe(false);
    expect(effectiveShared("   ", true)).toBe(false);
    expect(effectiveShared("", true)).toBe(false);
  });
  it("affiche l'auteur d'un mémo partagé, ou « Ancien compte » si son compte n'existe plus", () => {
    expect(authorOf({ owner: "u1", owner_name: "DUPONT Claire", comment: "x" })).toBe("DUPONT Claire");
    expect(authorOf({ owner: "u2", owner_name: "", comment: "x" })).toBe("Ancien compte");
  });
});
