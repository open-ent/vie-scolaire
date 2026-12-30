package fr.openent.viescolaire.helper;

import org.junit.Test;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

/** Valeurs relevées dans l'annuaire : types venus de l'académie (majuscules) et types saisis à la main. */
public class PrimarySchoolHelperTest {

    @Test
    public void reconnaitLesEcolesParLeurType() {
        assertTrue(PrimarySchoolHelper.isPrimarySchool("ECOLE DE NIVEAU ELEMENTAIRE", "E.E.PU-LOUIS GUILLOUX-PLOUFRAGAN"));
        assertTrue(PrimarySchoolHelper.isPrimarySchool("ECOLE MATERNELLE", null));
        assertTrue(PrimarySchoolHelper.isPrimarySchool("Ecole", null));
        assertTrue(PrimarySchoolHelper.isPrimarySchool("École", null));
    }

    @Test
    public void refuseLesAutresTypes() {
        for (String type : new String[]{"COLLEGE", "Collège", "Lycée", "LYCEE PROFESSIONNEL", "LYCEE POLYVALENT", "Médico-social",
                "ETABLISSEMENT REGIONAL D'ENSEIGNT ADAPTE", "RECTORAT"}) {
            assertFalse(type, PrimarySchoolHelper.isPrimarySchool(type, "École Jules Ferry"));
        }
    }

    @Test
    public void sansTypeSeFieAuNom() {
        assertTrue(PrimarySchoolHelper.isPrimarySchool(null, "École élémentaire Jules Ferry"));
        assertTrue(PrimarySchoolHelper.isPrimarySchool(" ", "ECOLE-MATERNELLE PICARDIE"));
        assertFalse(PrimarySchoolHelper.isPrimarySchool(null, "Collège André Malraux-Dijon"));
        assertFalse(PrimarySchoolHelper.isPrimarySchool(null, "Lycée Carnot-Dijon"));
        assertFalse(PrimarySchoolHelper.isPrimarySchool(null, null));
    }
}
