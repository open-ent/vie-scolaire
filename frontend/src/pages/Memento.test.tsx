import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StructureContext } from "../components/StructureContext";

const { student, saveComment } = vi.hoisted(() => ({
  student: vi.fn(),
  saveComment: vi.fn(async () => null),
}));
vi.mock("../services/memento.service", () => ({
  mementoService: {
    access: vi.fn(async () => true),
    student,
    saveComment,
    searchStudents: vi.fn(async () => [{ id: "e1", displayName: "MARTIN Léa", idClasse: ["2026$6A"] }]),
  },
}));

import { Memento } from "./Memento";

const fiche = (over: object = {}) => ({
  id: "e1",
  name: "MARTIN Léa",
  classes: ["6A"],
  groups: [],
  comment: "Allergie aux arachides",
  shared: false,
  shared_comments: [{ owner: "u2", owner_name: "DUPONT Claire", comment: "Rendez-vous pris avec la famille" }],
  ...over,
});

const ouvre = async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <StructureContext.Provider value={{ id: "s1", name: "Collège" }}>
        <Memento />
      </StructureContext.Provider>
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Rechercher un élève"), { target: { value: "mar" } });
  fireEvent.click(await screen.findByText("MARTIN Léa - 6A"));
  await screen.findByText("Mon mémo sur cet élève");
};

describe("mémento : partage du mémo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    student.mockResolvedValue(fiche());
  });

  it("affiche mon mémo, la case de partage avec son aide et l'exemple, et les mémos partagés des autres en lecture seule", async () => {
    await ouvre();
    expect(screen.getByLabelText("Partager ce mémo")).not.toBeChecked();
    expect(document.querySelector("[data-vsco-memento-share-hint]")?.textContent).toMatch(/Exemple/);
    expect(screen.getByText("DUPONT Claire")).toBeInTheDocument();
    const autre = screen.getByText("Rendez-vous pris avec la famille");
    expect(autre.closest("textarea")).toBeNull();
  });

  it("n'enregistre qu'après un changement, et envoie le choix de partage", async () => {
    await ouvre();
    const save = screen.getByRole("button", { name: "Enregistrer" });
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Partager ce mémo"));
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() => expect(saveComment).toHaveBeenCalledWith("e1", "Allergie aux arachides", true));
  });

  it("retirer le partage renvoie shared faux", async () => {
    student.mockResolvedValue(fiche({ shared: true }));
    await ouvre();
    const box = screen.getByLabelText("Partager ce mémo");
    expect(box).toBeChecked();
    fireEvent.click(box);
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(saveComment).toHaveBeenCalledWith("e1", "Allergie aux arachides", false));
  });

  it("un mémo vidé ne se partage pas : case inactive et envoi privé", async () => {
    student.mockResolvedValue(fiche({ shared: true }));
    await ouvre();
    fireEvent.change(document.querySelector("textarea")!, { target: { value: "" } });
    expect(screen.getByLabelText("Partager ce mémo")).toBeDisabled();
    expect(screen.getByLabelText("Partager ce mémo")).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(saveComment).toHaveBeenCalledWith("e1", "", false));
  });

  it("sans mémo partagé, le dit en clair", async () => {
    student.mockResolvedValue(fiche({ shared_comments: [] }));
    await ouvre();
    expect(screen.getByText("Aucun autre membre du personnel n'a partagé de mémo sur cet élève.")).toBeInTheDocument();
  });
});
