package fr.openent.viescolaire.helper;

import java.text.Normalizer;
import java.util.Locale;

/** Reconnaît une école du premier degré d'après son type dans l'annuaire, ou son nom si le type manque. */
public final class PrimarySchoolHelper {

    private PrimarySchoolHelper() {
    }

    /**
     * Ex. type « ECOLE DE NIVEAU ELEMENTAIRE » : true ; type « COLLEGE » : false ; sans type, « École Jules Ferry » : true,
     * « Collège André Malraux-Dijon » : false. En cas de doute : false, pour ne jamais créer de cours « ÉCOLE » à tort.
     */
    public static boolean isPrimarySchool(String type, String name) {
        String normalizedType = normalize(type);
        return startsWithSchool(normalizedType.isEmpty() ? normalize(name) : normalizedType);
    }

    private static boolean startsWithSchool(String value) {
        return value.matches("ECOLES?( .*)?");
    }

    /** Ex. « École  élémentaire-Rennes » devient « ECOLE ELEMENTAIRE RENNES ». */
    private static String normalize(String value) {
        if (value == null) {
            return "";
        }
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", " ")
                .trim();
    }
}
