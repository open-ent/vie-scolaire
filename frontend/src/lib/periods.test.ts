import { describe, expect, it } from "vitest";
import { buildDrafts, byClass, checkSpecific, emptySpecificDraft, hasSpecificError, regularPeriods, specificGroups, specificPayload, checkDrafts, classesDiffer, currentPeriod, Draft, filterClasses, hasError, periodFamilies, periodName, periodsPayload, Periode, sortDrafts } from "./periods";

const p = (id_classe: string, dt: string, fn: string, over: Partial<Periode> = {}): Periode => ({ id_classe, timestamp_dt: dt, timestamp_fn: fn, date_fin_saisie: fn, ...over });
const d = (dt: string, fn: string, fs = fn): Draft => ({ timestamp_dt: dt, timestamp_fn: fn, date_fin_saisie: fs, date_conseil_classe: fn, publication_bulletin: false });

describe("périodes par classe", () => {
  it("regroupe par classe, triées par début", () => {
    const m = byClass([p("a", "2026-01-01", "2026-03-31"), p("a", "2025-09-01", "2025-12-31"), p("b", "2025-09-01", "2026-06-30")]);
    expect(m.get("a")?.map((x) => x.timestamp_dt)).toEqual(["2025-09-01", "2026-01-01"]);
    expect(m.get("b")).toHaveLength(1);
  });
  it("choisit la période qui contient aujourd'hui, sinon la plus proche", () => {
    const ps = [p("a", "2025-09-01", "2025-11-30"), p("a", "2025-12-02", "2026-03-31")];
    expect(currentPeriod(ps, new Date("2025-10-10T10:00:00Z"))?.timestamp_dt).toBe("2025-09-01");
    expect(currentPeriod(ps, new Date("2025-12-01T10:00:00Z"))?.timestamp_dt).toBe("2025-09-01");
    expect(currentPeriod(ps, new Date("2026-02-01T10:00:00Z"))?.timestamp_dt).toBe("2025-12-02");
    expect(currentPeriod([], new Date())).toBeUndefined();
  });
  it("nomme la période par son type et liste les familles", () => {
    const types = [{ id: 5, type: 3, ordre: 2 }, { id: 1, type: 1, ordre: 1 }, { id: 4, type: 3, ordre: 1 }];
    expect(periodName({ ...p("a", "x", "y"), id_type: 5 }, types)).toEqual({ type: 3, ordre: 2 });
    expect(periodName(undefined, types)).toBeUndefined();
    expect(periodFamilies(types)).toEqual([1, 3]);
  });
  it("filtre les classes par nombre de périodes et par début de nom", () => {
    const classes = [{ id: "a", name: "6A" }, { id: "b", name: "5B" }, { id: "c", name: "6C" }];
    const periods = byClass([p("a", "2025-09-01", "2026-06-30"), p("b", "2025-09-01", "2025-12-31"), p("b", "2026-01-01", "2026-06-30")]);
    expect(filterClasses(classes, periods, 2, "").map((c) => c.name)).toEqual(["5B"]);
    expect(filterClasses(classes, periods, 0, "").map((c) => c.name)).toEqual(["6C"]);
    expect(filterClasses(classes, periods, null, "6").map((c) => c.name)).toEqual(["6A", "6C"]);
    expect(filterClasses(classes, periods, null, "*")).toHaveLength(3);
  });
});

describe("contrôle des périodes saisies", () => {
  it("accepte des périodes valides et contiguës", () => {
    const e = checkDrafts([d("2025-09-01", "2025-12-31", "2026-01-05"), d("2026-01-01", "2026-03-31", "2026-04-05")]);
    expect(hasError(e)).toBe(false);
  });
  it("refuse une fin qui n'est pas après le début", () => {
    expect(checkDrafts([d("2025-09-01", "2025-09-01")]).fn).toBe(true);
    expect(checkDrafts([d("2025-09-01", "2025-08-01")]).fn).toBe(true);
  });
  it("refuse une fin de saisie qui n'est pas après le début", () => {
    expect(checkDrafts([d("2025-09-01", "2025-12-31", "2025-09-01")]).fnS).toBe(true);
  });
  it("détecte le chevauchement et le trou entre deux périodes", () => {
    expect(checkDrafts([d("2025-09-01", "2025-12-31"), d("2025-12-15", "2026-03-31")]).over).toBe(true);
    expect(checkDrafts([d("2025-09-01", "2025-11-30"), d("2025-12-15", "2026-03-31")]).contig).toBe(true);
    expect(checkDrafts([d("2025-09-01", "2025-11-30"), d("2025-12-01", "2026-03-31")]).contig).toBe(false);
  });
  it("trie les brouillons par début", () => {
    expect(sortDrafts([d("2026-01-01", "2026-03-01"), d("2025-09-01", "2025-12-31")]).map((x) => x.timestamp_dt)).toEqual(["2025-09-01", "2026-01-01"]);
  });
  it("construit des brouillons vierges", () => {
    expect(buildDrafts(3, "2026-11-02")).toHaveLength(3);
    expect(buildDrafts(1, "2026-11-02")[0].publication_bulletin).toBe(false);
  });
  it("avertit quand les classes choisies n'ont pas les mêmes dates", () => {
    const classes = [{ id: "a", name: "6A" }];
    const same = byClass([p("a", "2025-09-01", "2025-12-31")]);
    expect(classesDiffer(classes, same, [d("2025-09-01", "2025-12-31")])).toBe(false);
    expect(classesDiffer(classes, same, [d("2025-09-02", "2025-12-31")])).toBe(true);
    expect(classesDiffer(classes, new Map(), [d("2025-09-01", "2025-12-31")])).toBe(true);
  });
  it("construit le corps de la sauvegarde", () => {
    expect(periodsPayload("s1", ["a", "b"], [d("2025-09-01", "2025-12-31")])).toEqual({
      idEtablissement: "s1",
      idClasses: ["a", "b"],
      periodes: [{ timestamp_dt: "2025-09-01", timestamp_fn: "2025-12-31", date_fin_saisie: "2025-12-31", date_conseil_classe: "2025-12-31", publication_bulletin: false }],
    });
  });
});

describe("périodes spécifiques (brevet blanc, bac blanc…)", () => {
  const spec = (id_classe: string, id_type: number, libelle: string, dt: string, fn: string): Periode => ({ id_classe, id_type, type: 4, libelle, timestamp_dt: dt, timestamp_fn: fn, date_fin_saisie: fn, date_conseil_classe: fn });
  const all = [
    p("a", "2025-09-01", "2025-12-31", { type: 3, id_type: 1 }),
    spec("a", 9, "Brevet blanc", "2026-02-03", "2026-02-07"),
    spec("b", 9, "Brevet blanc", "2026-02-03", "2026-02-07"),
    spec("a", 10, "Bac blanc", "2026-01-12", "2026-01-16"),
  ];
  it("les périodes ordinaires excluent les périodes spécifiques", () => {
    expect(regularPeriods(all)).toHaveLength(1);
    expect(byClass(regularPeriods(all)).get("a")).toHaveLength(1);
  });
  it("regroupe une période spécifique par type, avec toutes ses classes, triée par début", () => {
    const g = specificGroups(all);
    expect(g.map((x) => x.libelle)).toEqual(["Bac blanc", "Brevet blanc"]);
    expect(g[1].classIds).toEqual(["a", "b"]);
  });
  it("la famille spécifique n'est pas une famille ordinaire", () => {
    expect(periodFamilies([{ id: 1, type: 3, ordre: 1 }, { id: 9, type: 4, ordre: 1, libelle: "Brevet blanc" }])).toEqual([3]);
  });
  it("signale nom vide, fin avant début, fin de saisie avant début et absence de classe", () => {
    const ok = { ...emptySpecificDraft("2026-02-03"), libelle: "Brevet blanc", timestamp_fn: "2026-02-07", date_fin_saisie: "2026-02-10" };
    expect(hasSpecificError(checkSpecific(ok, ["a"], true))).toBe(false);
    expect(checkSpecific({ ...ok, libelle: "  " }, ["a"], true).label).toBe(true);
    expect(checkSpecific({ ...ok, timestamp_fn: "2026-02-01" }, ["a"], true).dates).toBe(true);
    expect(checkSpecific({ ...ok, date_fin_saisie: "2026-02-01" }, ["a"], true).entry).toBe(true);
    expect(checkSpecific(ok, [], true).classes).toBe(true);
    expect(checkSpecific(ok, [], false).classes).toBe(false);
  });
  it("le corps de création porte les classes, celui de modification non", () => {
    const d = { ...emptySpecificDraft("2026-02-03"), libelle: " Brevet blanc ", timestamp_fn: "2026-02-07" };
    expect(specificPayload(d, ["a"])).toMatchObject({ idClasses: ["a"], libelle: "Brevet blanc" });
    expect(specificPayload(d)).not.toHaveProperty("idClasses");
  });
});
