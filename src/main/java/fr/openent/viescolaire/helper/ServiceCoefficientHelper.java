package fr.openent.viescolaire.helper;

import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import java.util.HashMap;
import java.util.Map;

/**
 * Coefficient d'un service par période : surcharge optionnelle du coefficient du service pour une période
 * (ex. service « Mathématiques » à 2, porté à 3 pour le « Brevet blanc »). Règles et requêtes, sans accès base.
 */
public class ServiceCoefficientHelper {

    public static final int COEFFICIENT_MAX = 100;

    private ServiceCoefficientHelper() {
        throw new IllegalStateException("Utility class");
    }

    private static String key(String teacher, String subject, String group) {
        return teacher + "|" + subject + "|" + group;
    }

    /**
     * Remplace le coefficient des services qui ont une surcharge pour la période. Les autres services sont
     * inchangés : sans surcharge, le résultat est identique à celui d'avant.
     * Ex. service (prof, maths, 3eA) coefficient 2 et surcharge 3 → coefficient 3 et {@code coefficient_service} 2.
     */
    public static JsonArray applyOverrides(JsonArray services, JsonArray overrides) {
        if (services == null || overrides == null || overrides.isEmpty()) {
            return services;
        }
        Map<String, Integer> byKey = new HashMap<>();
        for (Object o : overrides) {
            JsonObject ov = (JsonObject) o;
            byKey.put(key(ov.getString("id_enseignant"), ov.getString("id_matiere"), ov.getString("id_groupe")), ov.getInteger("coefficient"));
        }
        for (Object o : services) {
            JsonObject service = (JsonObject) o;
            Integer coefficient = byKey.get(key(service.getString("id_enseignant"), service.getString("id_matiere"), service.getString("id_groupe")));
            if (coefficient != null) {
                service.put("coefficient_service", service.getValue("coefficient"));
                service.put("coefficient", coefficient);
            }
        }
        return services;
    }

    /** Saisie valide : le service (enseignant, matière, classe), la période, et un coefficient entier de 0 à 100 (null = retirer la surcharge). */
    public static boolean isValid(JsonObject body) {
        if (body == null || isBlank(body.getString("id_enseignant")) || isBlank(body.getString("id_matiere"))
                || isBlank(body.getString("id_groupe")) || !(body.getValue("id_type_periode") instanceof Number)) {
            return false;
        }
        Object coefficient = body.getValue("coefficient");
        if (coefficient == null) {
            return true;
        }
        if (!(coefficient instanceof Integer)) {
            return false;
        }
        int c = (Integer) coefficient;
        return c >= 0 && c <= COEFFICIENT_MAX;
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    /** Pose ou modifie la surcharge ; ne fait rien si le service n'existe pas dans l'établissement ou si la période n'est pas accessible. */
    public static JsonObject upsertStatement(String structureId, JsonObject body) {
        String query = "INSERT INTO viesco.service_periode_coefficient (id_enseignant, id_matiere, id_groupe, id_type_periode, coefficient) "
                + "SELECT s.id_enseignant, s.id_matiere, s.id_groupe, ?, ? FROM viesco.services s "
                + "WHERE s.id_etablissement = ? AND s.id_enseignant = ? AND s.id_matiere = ? AND s.id_groupe = ? "
                + "AND EXISTS (SELECT 1 FROM viesco.rel_type_periode t WHERE t.id = ? AND (t.id_etablissement IS NULL OR t.id_etablissement = ?)) "
                + "ON CONFLICT (id_enseignant, id_matiere, id_groupe, id_type_periode) DO UPDATE SET coefficient = EXCLUDED.coefficient";
        long period = body.getLong("id_type_periode");
        JsonArray values = new JsonArray().add(period).add(body.getInteger("coefficient")).add(structureId)
                .add(body.getString("id_enseignant")).add(body.getString("id_matiere")).add(body.getString("id_groupe"))
                .add(period).add(structureId);
        return new JsonObject().put("statement", query).put("values", values).put("action", "prepared");
    }

    /** Retire la surcharge : le coefficient du service s'applique de nouveau. */
    public static JsonObject deleteStatement(String structureId, JsonObject body) {
        String query = "DELETE FROM viesco.service_periode_coefficient o USING viesco.services s "
                + "WHERE s.id_etablissement = ? AND o.id_enseignant = s.id_enseignant AND o.id_matiere = s.id_matiere "
                + "AND o.id_groupe = s.id_groupe AND o.id_enseignant = ? AND o.id_matiere = ? AND o.id_groupe = ? AND o.id_type_periode = ?";
        JsonArray values = new JsonArray().add(structureId).add(body.getString("id_enseignant")).add(body.getString("id_matiere"))
                .add(body.getString("id_groupe")).add(body.getLong("id_type_periode"));
        return new JsonObject().put("statement", query).put("values", values).put("action", "prepared");
    }

    /** Surcharges de l'établissement (toutes périodes), ou d'une seule période si {@code periodId} est fourni. */
    public static JsonObject listQuery(String structureId, Long periodId) {
        String query = "SELECT o.id_enseignant, o.id_matiere, o.id_groupe, o.id_type_periode, o.coefficient "
                + "FROM viesco.service_periode_coefficient o JOIN viesco.services s ON s.id_enseignant = o.id_enseignant "
                + "AND s.id_matiere = o.id_matiere AND s.id_groupe = o.id_groupe WHERE s.id_etablissement = ?"
                + (periodId != null ? " AND o.id_type_periode = ?" : "");
        JsonArray values = new JsonArray().add(structureId);
        if (periodId != null) {
            values.add(periodId);
        }
        return new JsonObject().put("statement", query).put("values", values);
    }
}
