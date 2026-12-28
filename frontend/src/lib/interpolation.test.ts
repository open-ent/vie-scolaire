import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import i18n from "../i18n";

// L'interpolation de ce front est « [[ ]] » (cf. i18n.ts) : « {{max}} » s'afficherait tel quel à l'écran.
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

describe("interpolation des libellés", () => {
  it("aucun libellé du front n'utilise {{ }} (réservé aux styles en ligne)", () => {
    const src = path.resolve(__dirname, "..");
    const fautifs = walk(src)
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
      .filter((f) => /defaultValue:\s*"[^"]*\{\{/.test(fs.readFileSync(f, "utf8")));
    expect(fautifs).toEqual([]);
  });

  it("les messages à paramètre (fr.json) sont bien interpolés", () => {
    const fr = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../src/main/resources/i18n/fr.json"), "utf8"));
    i18n.addResourceBundle("fr", "common", fr, true, true);
    expect(i18n.t("viescolaire.service.coefficient.invalide", { max: 100 })).toBe("Le coefficient est un nombre entier de 0 à 100, ou vide pour garder celui du service.");
    expect(i18n.t("viescolaire.periode.specifique.confirm", { name: "Brevet blanc" })).toBe("Supprimer la période « Brevet blanc » ?");
  });

  it("l'ancienne forme {{max}} n'est pas interpolée (reproduit le défaut)", () => {
    expect(i18n.t("cle.absente", { defaultValue: "de 0 à {{max}}", max: 100 })).toBe("de 0 à {{max}}");
  });
});
