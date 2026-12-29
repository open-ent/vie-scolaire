import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Finder } from "../components/Finder";
import { useStructure } from "../components/StructureContext";
import { authorOf, effectiveShared, memoChanged } from "../lib/memento";
import { canSummon, summonsLink } from "../lib/summons";
import { Found } from "../lib/trombinoscope";
import { mementoService } from "../services/memento.service";
import { useMe } from "../services/queries";

const TITLE = { fontSize: 15, fontWeight: 700 } as const;

/** Mémo de l'utilisateur courant sur l'élève : texte, case de partage et mémos partagés par les autres, en lecture seule. */
const StudentMemo = ({ studentId }: { studentId: string }) => {
  const { t } = useTranslation("viescolaire");
  const tr = (k: string, d: string) => t(k, { defaultValue: d });
  const qc = useQueryClient();
  const structure = useStructure();
  const me = useMe();
  const student = useQuery({ queryKey: ["memento", studentId], queryFn: () => mementoService.student(studentId) });
  const [comment, setComment] = useState("");
  const [shared, setShared] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const data = student.data;
  useEffect(() => {
    if (data) {
      setComment(data.comment ?? "");
      setShared(!!data.shared);
    }
  }, [data]);

  if (student.isLoading) return <p>{tr("viescolaire.loading", "Chargement…")}</p>;
  if (student.isError || !data) return <p className="text-danger">{tr("viescolaire.memento.student.error", "La fiche de l'élève n'a pas pu être chargée.")}</p>;
  const saved = { comment: data.comment ?? "", shared: !!data.shared };
  const draft = { comment, shared: effectiveShared(comment, shared) };
  const save = async () => {
    try {
      await mementoService.saveComment(studentId, comment, draft.shared);
      await qc.invalidateQueries({ queryKey: ["memento", studentId] });
      setMessage({ ok: true, text: draft.shared ? tr("viescolaire.memento.saved.shared", "Mémo enregistré et partagé.") : tr("viescolaire.memento.saved.private", "Mémo enregistré, visible de vous seul.") });
    } catch {
      setMessage({ ok: false, text: tr("viescolaire.memento.student.comment.error", "Une erreur est survenue lors de l'enregistrement du commentaire") });
    }
  };
  return (
    <div data-vsco-memento-student={data.name}>
      <h2 className="h4" data-vsco-memento-name>
        {data.name}
      </h2>
      <p className="text-muted">{[...(data.classes ?? []), ...(data.groups ?? [])].join(", ")}</p>
      {canSummon(me.data?.actions) && (
        <a className="btn btn-outline-primary mb-16" href={summonsLink({ id: studentId, name: data.name }, structure.id)} data-vsco-memento-summon>
          {tr("viescolaire.memento.summon", "Convoquer cet élève")}
        </a>
      )}

      <div className="mb-16" data-vsco-memento-mine>
        <label htmlFor="memento-comment" className="form-label" style={TITLE}>
          {tr("viescolaire.memento.mine", "Mon mémo sur cet élève")}
        </label>
        <textarea id="memento-comment" className="form-control" rows={4} value={comment} onChange={(e) => { setComment(e.target.value); setMessage(null); }} data-vsco-memento-comment />
        <div className="form-check mt-8">
          <input id="memento-shared" type="checkbox" className="form-check-input" checked={draft.shared} disabled={comment.trim().length === 0} onChange={(e) => { setShared(e.target.checked); setMessage(null); }} data-vsco-memento-shared />
          <label htmlFor="memento-shared" className="form-check-label">
            {tr("viescolaire.memento.share", "Partager ce mémo")}
          </label>
        </div>
        <p className="text-muted small mb-8" data-vsco-memento-share-hint>
          {tr("viescolaire.memento.share.hint", "Décochée, seul vous lisez ce mémo. Cochée, les autres enseignants et personnels ayant accès au mémento de cet élève le lisent, sans pouvoir le modifier. Vous pouvez la décocher à tout moment : le mémo redevient aussitôt privé.")}{" "}
          <span className="d-block">{tr("viescolaire.memento.share.example", "Exemple : « Allergie aux arachides, protocole connu de l'infirmerie » partagé aide toute l'équipe ; « Parent difficile à joindre, voir avec la direction » peut rester privé.")}</span>
        </p>
        <button type="button" className="btn btn-primary" disabled={!memoChanged(saved, draft)} onClick={save} data-vsco-memento-save>
          {tr("viescolaire.memento.save", "Enregistrer")}
        </button>
        {message && (
          <span className={`ms-8 ${message.ok ? "text-success" : "text-danger"}`} role="status" data-vsco-memento-message>
            {message.text}
          </span>
        )}
      </div>

      <div data-vsco-memento-others>
        <h3 style={TITLE}>{tr("viescolaire.memento.others", "Mémos partagés par les autres personnels")}</h3>
        {data.shared_comments.length === 0 ? (
          <p className="text-muted" data-vsco-memento-none>
            {tr("viescolaire.memento.others.none", "Aucun autre membre du personnel n'a partagé de mémo sur cet élève.")}
          </p>
        ) : (
          <ul className="list-unstyled">
            {data.shared_comments.map((m) => (
              <li key={m.owner} className="card p-8 mb-8" data-vsco-memento-shared-memo>
                <div className="small text-muted">{authorOf(m, tr("viescolaire.memento.author.unknown", "Ancien compte"))}</div>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.comment}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

/** Mémento élève : recherche d'un élève de l'établissement, puis son mémo (avec choix du partage) et ceux partagés par les autres. */
export const Memento = () => {
  const { t } = useTranslation("viescolaire");
  const structure = useStructure();
  const [picked, setPicked] = useState<Found | null>(null);
  useEffect(() => setPicked(null), [structure.id]);
  return (
    <div data-vsco-memento>
      <Finder
        label={t("viescolaire.memento.search", { defaultValue: "Rechercher un élève" })}
        placeholder={t("viescolaire.memento.search.placeholder", { defaultValue: "Nom ou prénom (2 lettres minimum)" })}
        search={(q) => mementoService.searchStudents(structure.id, q)}
        onPick={setPicked}
        attr="memento"
      />
      {picked && (
        <div className="mt-16">
          <StudentMemo key={picked.id} studentId={picked.id} />
        </div>
      )}
    </div>
  );
};
