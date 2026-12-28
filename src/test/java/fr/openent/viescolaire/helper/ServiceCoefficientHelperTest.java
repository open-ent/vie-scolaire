package fr.openent.viescolaire.helper;

import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import org.junit.Assert;
import org.junit.Test;

public class ServiceCoefficientHelperTest {

    private JsonObject service(String teacher, String subject, String group, int coefficient) {
        return new JsonObject().put("id_enseignant", teacher).put("id_matiere", subject).put("id_groupe", group).put("coefficient", coefficient);
    }

    private JsonObject override(String teacher, String subject, String group, int coefficient) {
        return service(teacher, subject, group, coefficient).put("id_type_periode", 9);
    }

    @Test
    public void overrideReplacesTheServiceCoefficientForThePeriod() {
        JsonArray services = new JsonArray().add(service("p", "maths", "3A", 2)).add(service("p", "maths", "3B", 2));
        JsonArray result = ServiceCoefficientHelper.applyOverrides(services, new JsonArray().add(override("p", "maths", "3A", 3)));
        Assert.assertEquals(Integer.valueOf(3), result.getJsonObject(0).getInteger("coefficient"));
        Assert.assertEquals(Integer.valueOf(2), result.getJsonObject(0).getInteger("coefficient_service"));
        // l'autre classe n'a pas de surcharge : inchangée
        Assert.assertEquals(Integer.valueOf(2), result.getJsonObject(1).getInteger("coefficient"));
        Assert.assertFalse(result.getJsonObject(1).containsKey("coefficient_service"));
    }

    @Test
    public void withoutOverrideNothingChanges() {
        JsonArray services = new JsonArray().add(service("p", "maths", "3A", 2));
        JsonArray before = services.copy();
        Assert.assertEquals(before, ServiceCoefficientHelper.applyOverrides(services, new JsonArray()));
        Assert.assertEquals(before, ServiceCoefficientHelper.applyOverrides(services, null));
    }

    @Test
    public void zeroIsAValidOverride() {
        JsonArray result = ServiceCoefficientHelper.applyOverrides(new JsonArray().add(service("p", "maths", "3A", 2)),
                new JsonArray().add(override("p", "maths", "3A", 0)));
        Assert.assertEquals(Integer.valueOf(0), result.getJsonObject(0).getInteger("coefficient"));
    }

    @Test
    public void validationAcceptsIntegerBetweenZeroAndMaxOrNullToRemove() {
        JsonObject ok = override("p", "maths", "3A", 3);
        Assert.assertTrue(ServiceCoefficientHelper.isValid(ok));
        Assert.assertTrue(ServiceCoefficientHelper.isValid(ok.copy().putNull("coefficient")));
        Assert.assertTrue(ServiceCoefficientHelper.isValid(ok.copy().put("coefficient", 0)));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("coefficient", -1)));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("coefficient", 101)));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("coefficient", 2.5)));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("coefficient", "3")));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("id_type_periode", "9")));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(ok.copy().put("id_matiere", " ")));
        Assert.assertFalse(ServiceCoefficientHelper.isValid(null));
    }

    @Test
    public void statementsBindEveryPlaceholder() {
        JsonObject body = override("p", "maths", "3A", 3);
        for (JsonObject st : new JsonObject[]{ServiceCoefficientHelper.upsertStatement("s", body),
                ServiceCoefficientHelper.deleteStatement("s", body), ServiceCoefficientHelper.listQuery("s", 9L),
                ServiceCoefficientHelper.listQuery("s", null)}) {
            long placeholders = st.getString("statement").chars().filter(c -> c == '?').count();
            Assert.assertEquals(st.getString("statement"), placeholders, st.getJsonArray("values").size());
        }
    }

    @Test
    public void upsertOnlyTouchesAServiceOfTheStructureAndAnAccessiblePeriod() {
        String sql = ServiceCoefficientHelper.upsertStatement("s", override("p", "maths", "3A", 3)).getString("statement");
        Assert.assertTrue(sql.contains("s.id_etablissement = ?"));
        Assert.assertTrue(sql.contains("t.id_etablissement IS NULL OR t.id_etablissement = ?"));
    }
}
