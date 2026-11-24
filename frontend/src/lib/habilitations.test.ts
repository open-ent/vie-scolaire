import { describe, expect, it } from "vitest";
import { availableTeachers, habilitatedTeacherIds, habilitationPayload, personnelLabel, sortPersonnels } from "./habilitations";

describe("habilitations d'inspection", () => {
  it("nomme un personnel par son nom affiché, sinon NOM Prénom", () => {
    expect(personnelLabel({ id: "1", displayName: "LEFEVRE Claire" })).toBe("LEFEVRE Claire");
    expect(personnelLabel({ id: "1", lastName: "LEFEVRE", firstName: "Claire" })).toBe("LEFEVRE Claire");
    expect(personnelLabel({ id: "1" })).toBe("1");
  });
  it("trie les personnels par nom", () => {
    expect(sortPersonnels([{ id: "b", displayName: "Zola" }, { id: "a", displayName: "Arnaud" }]).map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("extrait les enseignants habilités, sans doublon, et tolère une réponse inattendue", () => {
    const rows = [
      { inspector_id: "i", teacher_id: "t1", structure_id: "s" },
      { inspector_id: "i", teacher_id: "t1", structure_id: "s" },
      { inspector_id: "i", teacher_id: "t2", structure_id: "s" },
    ];
    expect(habilitatedTeacherIds(rows)).toEqual(["t1", "t2"]);
    expect(habilitatedTeacherIds({ error: "x" })).toEqual([]);
  });
  it("ne propose que les enseignants pas encore habilités, triés", () => {
    const teachers = [{ id: "t2", displayName: "MARTIN Amélie" }, { id: "t1", displayName: "DURAND Paul" }, { id: "t3", displayName: "ALBERT Léa" }];
    expect(availableTeachers(teachers, ["t2"]).map((t) => t.id)).toEqual(["t3", "t1"]);
  });
  it("envoie le corps attendu par le serveur (camelCase)", () => {
    expect(habilitationPayload("i", "t", "s")).toEqual({ inspectorId: "i", teacherId: "t", structureId: "s" });
  });
});
