import { describe, expect, it } from "vitest";
import { defaultYear, initPayload, isValidInit, teachersCount } from "./structureInit";

describe("initialisation de l'établissement", () => {
  it("propose l'année du 1er septembre au 4 juillet suivant", () => {
    expect(defaultYear(new Date("2026-10-12"))).toEqual({ start: "2026-09-01", end: "2027-07-04" });
  });
  it("exige des dates dans l'ordre et une zone de vacances", () => {
    expect(isValidInit("2026-09-01", "2027-07-04", "Zone B")).toBe(true);
    expect(isValidInit("2027-07-04", "2026-09-01", "Zone B")).toBe(false);
    expect(isValidInit("2026-09-01", "2027-07-04", "")).toBe(false);
    expect(isValidInit("", "2027-07-04", "Zone B")).toBe(false);
  });
  it("construit le corps attendu par le serveur", () => {
    const p = initPayload("2026-09-01", "2027-07-04", "Zone B");
    expect(p.schoolYear).toEqual({ startDate: "2026-09-01", endDate: "2027-07-04" });
    expect(p.holidays).toEqual({ system: "FRENCH", zone: "Zone B" });
    expect(p.initType).toBe("TWO_D");
    expect(p.timetable.halfDays).toEqual(["WEDNESDAY"]);
  });
  it("compte les enseignants initialisés", () => {
    expect(teachersCount({ count: 12 })).toBe(12);
    expect(teachersCount({ teachers: [1, 2, 3] })).toBe(3);
    expect(teachersCount(null)).toBe(0);
  });
});
