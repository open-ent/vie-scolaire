import { describe, expect, it } from "vitest";
import i18n from "../i18n";
import frRaw from "../../../src/main/resources/i18n/fr.json?raw";

// L'interpolation de ce front est « [[ ]] » (cf. i18n.ts) : « {{max}} » s'afficherait tel quel à l'écran.
const sources = import.meta.glob<string>("../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

describe("interpolation des libellés", () => {
  it("aucun libellé du front n'utilise {{ }} (réservé aux styles en ligne)", () => {
    const fautifs = Object.entries(sources)
      .filter(([f, code]) => !/\.test\./.test(f) && /defaultValue:\s*"[^"]*\{\{/.test(code))
      .map(([f]) => f);
    expect(fautifs).toEqual([]);
  });

  it("les messages à paramètre (fr.json) sont bien interpolés", () => {
    const fr = JSON.parse(frRaw);
    i18n.addResourceBundle("fr", "common", fr, true, true);
    expect(i18n.t("viescolaire.service.coefficient.invalide", { max: 100 })).toBe("Le coefficient est un nombre entier de 0 à 100, ou vide pour garder celui du service.");
    expect(i18n.t("viescolaire.periode.specifique.confirm", { name: "Brevet blanc" })).toBe("Supprimer la période « Brevet blanc » ?");
  });

  it("l'ancienne forme {{max}} n'est pas interpolée (reproduit le défaut)", () => {
    expect(i18n.t("cle.absente", { defaultValue: "de 0 à {{max}}", max: 100 })).toBe("de 0 à {{max}}");
  });
});
