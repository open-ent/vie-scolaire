package fr.openent.viescolaire.helper;

import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/**
 * Périodes de notation spécifiques (brevet blanc, bac blanc…) : famille 4 de {@code viesco.rel_type_periode},
 * propre à un établissement et nommée librement. Règles de saisie et construction des requêtes, sans accès base.
 */
public class SpecificPeriodHelper {

    /** Famille des périodes spécifiques (1 année, 2 semestre, 3 trimestre, 4 spécifique). */
    public static final int FAMILY = 4;
    public static final int LABEL_MAX_LENGTH = 100;

    private SpecificPeriodHelper() {
        throw new IllegalStateException("Utility class");
    }

    /**
     * Erreurs de saisie d'une période spécifique ; liste vide si la saisie est valide.
     * Ex. {libelle: "Brevet blanc", timestamp_dt: "2025-02-03", timestamp_fn: "2025-02-07"} → aucune erreur ;
     * fin avant début → "dates".
     */
    public static List<String> validate(JsonObject body) {
        List<String> errors = new ArrayList<>();
        if (body == null) {
            errors.add("body");
            return errors;
        }
        String libelle = body.getString("libelle");
        if (libelle == null || libelle.trim().isEmpty() || libelle.trim().length() > LABEL_MAX_LENGTH) {
            errors.add("libelle");
        }
        LocalDate debut = parse(body.getString("timestamp_dt"));
        LocalDate fin = parse(body.getString("timestamp_fn"));
        if (debut == null || fin == null || fin.isBefore(debut)) {
            errors.add("dates");
        }
        String finSaisieRaw = body.getString("date_fin_saisie");
        LocalDate finSaisie = finSaisieRaw == null ? fin : parse(finSaisieRaw);
        if (finSaisie == null || (debut != null && finSaisie.isBefore(debut))) {
            errors.add("date_fin_saisie");
        }
        return errors;
    }

    /** Date au format {@code AAAA-MM-JJ}, ou null si absente ou invalide. */
    public static LocalDate parse(String value) {
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** Date de fin de saisie (défaut : fin de période) et date du conseil de classe (défaut : fin de période). */
    public static String finSaisie(JsonObject body) {
        return body.getString("date_fin_saisie") != null ? body.getString("date_fin_saisie") : body.getString("timestamp_fn");
    }

    public static String conseilClasse(JsonObject body) {
        return body.getString("date_conseil_classe") != null ? body.getString("date_conseil_classe") : body.getString("timestamp_fn");
    }

    /**
     * Création : un nouveau type de période (rang = max + 1 de la famille) puis une période par classe, en une
     * seule requête. Le rang reste unique grâce à la contrainte {@code (type, ordre)} existante.
     */
    public static JsonObject createStatement(String structureId, JsonArray classIds, JsonObject body) {
        StringBuilder query = new StringBuilder()
                .append("WITH nt AS (INSERT INTO viesco.rel_type_periode (type, ordre, libelle, id_etablissement) ")
                .append("VALUES (").append(FAMILY).append(", (SELECT COALESCE(MAX(ordre), 0) + 1 FROM viesco.rel_type_periode WHERE type = ")
                .append(FAMILY).append("), ?, ?) RETURNING id) ")
                .append("INSERT INTO viesco.periode (id_etablissement, id_classe, id_type, timestamp_dt, timestamp_fn, ")
                .append("date_fin_saisie, date_conseil_classe, publication_bulletin) ")
                .append("SELECT ?, c.id_classe, nt.id, to_timestamp(?, 'YYYY-MM-DD'), to_timestamp(?, 'YYYY-MM-DD'), ")
                .append("to_timestamp(?, 'YYYY-MM-DD'), to_timestamp(?, 'YYYY-MM-DD'), FALSE FROM nt, (VALUES ");
        JsonArray values = new JsonArray()
                .add(body.getString("libelle").trim()).add(structureId).add(structureId)
                .add(body.getString("timestamp_dt")).add(body.getString("timestamp_fn"))
                .add(finSaisie(body)).add(conseilClasse(body));
        for (int i = 0; i < classIds.size(); i++) {
            query.append(i == 0 ? "(?)" : ", (?)");
            values.add(classIds.getString(i));
        }
        query.append(") AS c(id_classe) RETURNING id_type");
        return new JsonObject().put("statement", query.toString()).put("values", values).put("action", "prepared");
    }

    /** Libellé de la période (type) de l'établissement. */
    public static JsonObject renameStatement(String structureId, long typeId, String libelle) {
        return new JsonObject()
                .put("statement", "UPDATE viesco.rel_type_periode SET libelle = ? WHERE id = ? AND type = " + FAMILY
                        + " AND id_etablissement = ?")
                .put("values", new JsonArray().add(libelle.trim()).add(typeId).add(structureId))
                .put("action", "prepared");
    }

    /** Dates de la période pour toutes les classes qui la portent. */
    public static JsonObject datesStatement(String structureId, long typeId, JsonObject body) {
        return new JsonObject()
                .put("statement", "UPDATE viesco.periode SET timestamp_dt = to_timestamp(?, 'YYYY-MM-DD'), "
                        + "timestamp_fn = to_timestamp(?, 'YYYY-MM-DD'), date_fin_saisie = to_timestamp(?, 'YYYY-MM-DD'), "
                        + "date_conseil_classe = to_timestamp(?, 'YYYY-MM-DD') WHERE id_type = ? AND id_etablissement = ? "
                        + "AND id_type IN (SELECT id FROM viesco.rel_type_periode WHERE type = " + FAMILY + ")")
                .put("values", new JsonArray().add(body.getString("timestamp_dt")).add(body.getString("timestamp_fn"))
                        .add(finSaisie(body)).add(conseilClasse(body)).add(typeId).add(structureId))
                .put("action", "prepared");
    }

    /**
     * Nombre de lignes de notation rattachées à une période spécifique de l'établissement (devoirs, moyennes
     * finales, appréciations, positionnements). Supprimer la période est refusé tant que ce nombre n'est pas 0.
     */
    public static JsonObject usageQuery(String structureId, long typeId) {
        String query = "SELECT (SELECT COUNT(*) FROM notes.devoirs WHERE id_periode = ? AND id_etablissement = ?) "
                + "+ (SELECT COUNT(*) FROM notes.moyenne_finale WHERE id_periode = ? AND id_classe IN "
                + "(SELECT id_classe FROM viesco.periode WHERE id_type = ? AND id_etablissement = ?)) "
                + "+ (SELECT COUNT(*) FROM notes.appreciation_matiere_periode WHERE id_periode = ? AND id_classe IN "
                + "(SELECT id_classe FROM viesco.periode WHERE id_type = ? AND id_etablissement = ?)) "
                + "+ (SELECT COUNT(*) FROM notes.appreciation_classe WHERE id_periode = ? AND id_classe IN "
                + "(SELECT id_classe FROM viesco.periode WHERE id_type = ? AND id_etablissement = ?)) "
                + "+ (SELECT COUNT(*) FROM notes.positionnement WHERE id_periode = ? AND id_classe IN "
                + "(SELECT id_classe FROM viesco.periode WHERE id_type = ? AND id_etablissement = ?)) AS nb";
        JsonArray values = new JsonArray().add(typeId).add(structureId);
        for (int i = 0; i < 4; i++) {
            values.add(typeId).add(typeId).add(structureId);
        }
        return new JsonObject().put("statement", query).put("values", values);
    }

    /** Suppression : les périodes des classes puis le type, uniquement s'il est de l'établissement et de famille 4. */
    public static JsonArray deleteStatements(String structureId, long typeId) {
        JsonObject periods = new JsonObject()
                .put("statement", "DELETE FROM viesco.periode WHERE id_type = ? AND id_etablissement = ? AND id_type IN "
                        + "(SELECT id FROM viesco.rel_type_periode WHERE type = " + FAMILY + " AND id_etablissement = ?)")
                .put("values", new JsonArray().add(typeId).add(structureId).add(structureId))
                .put("action", "prepared");
        JsonObject type = new JsonObject()
                .put("statement", "DELETE FROM viesco.rel_type_periode WHERE id = ? AND type = " + FAMILY + " AND id_etablissement = ?")
                .put("values", new JsonArray().add(typeId).add(structureId))
                .put("action", "prepared");
        return new JsonArray().add(periods).add(type);
    }
}
