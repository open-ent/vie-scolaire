package fr.openent.viescolaire.helper;

import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import org.junit.Assert;
import org.junit.Test;

import java.util.Arrays;
import java.util.Collections;

public class SpecificPeriodHelperTest {

    private JsonObject valid() {
        return new JsonObject().put("libelle", "Brevet blanc")
                .put("timestamp_dt", "2025-02-03").put("timestamp_fn", "2025-02-07");
    }

    @Test
    public void validPeriodHasNoError() {
        Assert.assertEquals(Collections.emptyList(), SpecificPeriodHelper.validate(valid()));
    }

    @Test
    public void emptyOrTooLongLabelIsRejected() {
        Assert.assertEquals(Arrays.asList("libelle"), SpecificPeriodHelper.validate(valid().put("libelle", "  ")));
        Assert.assertEquals(Arrays.asList("libelle"), SpecificPeriodHelper.validate(valid().put("libelle", new String(new char[101]).replace('\0', 'a'))));
    }

    @Test
    public void endBeforeStartIsRejected() {
        Assert.assertTrue(SpecificPeriodHelper.validate(valid().put("timestamp_fn", "2025-02-01")).contains("dates"));
    }

    @Test
    public void invalidDateIsRejected() {
        Assert.assertTrue(SpecificPeriodHelper.validate(valid().put("timestamp_dt", "03/02/2025")).contains("dates"));
    }

    @Test
    public void entryEndBeforeStartIsRejected() {
        Assert.assertEquals(Arrays.asList("date_fin_saisie"), SpecificPeriodHelper.validate(valid().put("date_fin_saisie", "2025-01-01")));
    }

    @Test
    public void defaultsFollowPeriodEnd() {
        Assert.assertEquals("2025-02-07", SpecificPeriodHelper.finSaisie(valid()));
        Assert.assertEquals("2025-02-07", SpecificPeriodHelper.conseilClasse(valid()));
        Assert.assertEquals("2025-02-20", SpecificPeriodHelper.conseilClasse(valid().put("date_conseil_classe", "2025-02-20")));
    }

    @Test
    public void createStatementInsertsOneRowPerClassInFamilyFour() {
        JsonObject st = SpecificPeriodHelper.createStatement("struct", new JsonArray().add("c1").add("c2"), valid());
        String sql = st.getString("statement");
        Assert.assertTrue(sql.contains("VALUES (4, (SELECT COALESCE(MAX(ordre), 0) + 1"));
        Assert.assertTrue(sql.contains("(VALUES (?), (?)) AS c(id_classe)"));
        JsonArray values = st.getJsonArray("values");
        Assert.assertEquals("Brevet blanc", values.getString(0));
        Assert.assertEquals("c1", values.getString(7));
        Assert.assertEquals("c2", values.getString(8));
        Assert.assertEquals(9, values.size());
    }

    @Test
    public void deleteStatementsAreRestrictedToTheStructureAndFamily() {
        JsonArray statements = SpecificPeriodHelper.deleteStatements("struct", 12L);
        Assert.assertEquals(2, statements.size());
        for (Object o : statements) {
            String sql = ((JsonObject) o).getString("statement");
            Assert.assertTrue(sql.contains("type = 4"));
        }
    }

    @Test
    public void usageQueryBindsEveryPlaceholder() {
        JsonObject q = SpecificPeriodHelper.usageQuery("struct", 12L);
        long placeholders = q.getString("statement").chars().filter(c -> c == '?').count();
        Assert.assertEquals(placeholders, q.getJsonArray("values").size());
    }
}
