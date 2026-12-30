package fr.openent.viescolaire.worker;

import fr.openent.viescolaire.service.InitService;
import io.vertx.core.Future;
import io.vertx.core.eventbus.Message;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import org.junit.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.junit.Assert.assertEquals;

/** Un collège ne reçoit ni matière, ni services, ni cours « ÉCOLE » ; une école reçoit tout, comme avant. */
public class InitWorkerTest {

    /** Note les étapes lancées au lieu de les exécuter. */
    private static class RecordingWorker extends InitWorker {
        final List<String> steps = new ArrayList<>();

        private Future<Void> step(String name) {
            steps.add(name);
            return Future.succeededFuture();
        }

        @Override protected Future<Void> initTimeSlots() { return step("trame"); }
        @Override protected Future<Void> initSubjects() { return step("matière"); }
        @Override protected Future<Void> initServices() { return step("services"); }
        @Override protected Future<Void> initSchoolYear() { return step("année"); }
        @Override protected Future<Void> initExclusionPeriods() { return step("vacances"); }
        @Override protected Future<Void> initCourses() { return step("cours"); }
        @Override protected Future<Void> initPresences() { return step("présences"); }
        @Override protected Future<Void> setInitStatus() { return step("état"); }
        @Override protected Future<Void> sendNotification(String userId, boolean isError) { return step(isError ? "erreur" : "fini"); }
    }

    @SuppressWarnings("unchecked")
    private List<String> run(Future<Boolean> primary) {
        RecordingWorker worker = new RecordingWorker();
        worker.initService = Mockito.mock(InitService.class);
        Mockito.when(worker.initService.isPrimarySchool("etab")).thenReturn(primary);
        JsonObject hours = new JsonObject().put("startHour", "08:00").put("endHour", "12:00");
        Message<JsonObject> message = Mockito.mock(Message.class);
        Mockito.when(message.body()).thenReturn(new JsonObject()
                .put("structureId", "etab").put("structureName", "Établissement")
                .put("owner", new JsonObject().put("id", "u1").put("displayName", "Marc"))
                .put("i18nParams", new JsonObject())
                .put("params", new JsonObject()
                        .put("schoolYear", new JsonObject().put("startDate", "2026-09-01").put("endDate", "2027-07-04"))
                        .put("timetable", new JsonObject().put("morning", hours).put("afternoon", hours)
                                .put("fullDays", new JsonArray().add("MONDAY")).put("halfDays", new JsonArray()))
                        .put("holidays", new JsonObject().put("system", "FRENCH").put("zone", "Zone B"))
                        .put("initType", "TWO_D")));
        worker.run(message);
        return worker.steps;
    }

    @Test
    public void collegeSansCoursEcole() {
        assertEquals(Arrays.asList("état", "trame", "année", "vacances", "fini"), run(Future.succeededFuture(false)));
    }

    @Test
    public void ecoleInchangee() {
        assertEquals(Arrays.asList("état", "trame", "matière", "services", "année", "vacances", "cours", "présences", "fini"),
                run(Future.succeededFuture(true)));
    }

    @Test
    public void rienNEstCreeSiLeTypeNePeutPasEtreLu() {
        assertEquals(Arrays.asList("erreur"), run(Future.failedFuture("annuaire indisponible")));
    }
}
