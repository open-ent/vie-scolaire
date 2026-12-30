package fr.openent.viescolaire.worker;

import fr.openent.viescolaire.service.InitService;
import io.vertx.core.Future;
import io.vertx.core.Promise;
import io.vertx.core.eventbus.Message;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import org.junit.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

/** Un collège ne reçoit ni matière, ni services, ni cours « ÉCOLE » ; une école reçoit tout, comme avant. */
public class InitWorkerTest {

    /** Note les étapes lancées au lieu de les exécuter. */
    private static class RecordingWorker extends InitWorker {
        final List<String> steps;
        /** Si présente, la trame horaire de l'école attend cette promesse : l'autre initialisation passe pendant ce temps. */
        Future<Void> schoolWaits = Future.succeededFuture();

        RecordingWorker(List<String> steps) {
            this.steps = steps;
        }

        @Override
        protected InitWorker newJob() {
            RecordingWorker job = new RecordingWorker(steps);
            job.schoolWaits = schoolWaits;
            return job;
        }

        private Future<Void> step(String name) {
            steps.add("etab".equals(structureId) ? name : structureId + ":" + name);
            return "ecole".equals(structureId) && "trame".equals(name) ? schoolWaits : Future.succeededFuture();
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

    private List<String> run(Future<Boolean> primary) {
        RecordingWorker worker = new RecordingWorker(new ArrayList<>());
        worker.initService = Mockito.mock(InitService.class);
        Mockito.when(worker.initService.isPrimarySchool("etab")).thenReturn(primary);
        worker.dispatch(message("etab"));
        return worker.steps;
    }

    @SuppressWarnings("unchecked")
    private Message<JsonObject> message(String structureId) {
        JsonObject hours = new JsonObject().put("startHour", "08:00").put("endHour", "12:00");
        Message<JsonObject> message = Mockito.mock(Message.class);
        Mockito.when(message.body()).thenReturn(new JsonObject()
                .put("structureId", structureId).put("structureName", "Établissement")
                .put("owner", new JsonObject().put("id", "u1").put("displayName", "Marc"))
                .put("i18nParams", new JsonObject())
                .put("params", new JsonObject()
                        .put("schoolYear", new JsonObject().put("startDate", "2026-09-01").put("endDate", "2027-07-04"))
                        .put("timetable", new JsonObject().put("morning", hours).put("afternoon", hours)
                                .put("fullDays", new JsonArray().add("MONDAY")).put("halfDays", new JsonArray()))
                        .put("holidays", new JsonObject().put("system", "FRENCH").put("zone", "Zone B"))
                        .put("initType", "TWO_D")));
        return message;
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
    public void ecoleEtCollegeLancesEnsembleNeSeMelangentPas() {
        Promise<Void> pause = Promise.promise();
        RecordingWorker worker = new RecordingWorker(new ArrayList<>());
        worker.schoolWaits = pause.future();
        worker.initService = Mockito.mock(InitService.class);
        Mockito.when(worker.initService.isPrimarySchool("ecole")).thenReturn(Future.succeededFuture(true));
        Mockito.when(worker.initService.isPrimarySchool("college")).thenReturn(Future.succeededFuture(false));

        worker.dispatch(message("ecole"));
        worker.dispatch(message("college"));
        pause.complete();

        assertTrue(worker.steps.contains("ecole:cours"));
        assertFalse(worker.steps.contains("college:cours"));
        assertTrue(worker.steps.contains("college:fini"));
    }

    @Test
    public void rienNEstCreeSiLeTypeNePeutPasEtreLu() {
        assertEquals(Arrays.asList("erreur"), run(Future.failedFuture("annuaire indisponible")));
    }
}
