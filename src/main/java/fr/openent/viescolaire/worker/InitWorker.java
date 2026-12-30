package fr.openent.viescolaire.worker;

import fr.openent.viescolaire.core.constants.*;
import fr.openent.viescolaire.helper.*;
import fr.openent.viescolaire.model.*;
import fr.openent.viescolaire.model.InitForm.*;
import fr.openent.viescolaire.model.Person.*;
import fr.openent.viescolaire.model.SlotProfile.*;
import fr.openent.viescolaire.service.*;
import fr.openent.viescolaire.service.impl.*;
import fr.wseduc.mongodb.*;
import io.vertx.core.*;
import io.vertx.core.eventbus.*;
import io.vertx.core.json.*;
import io.vertx.core.logging.*;
import org.entcore.common.neo4j.*;
import org.entcore.common.notification.*;
import org.entcore.common.sql.*;

import java.util.*;

public abstract class InitWorker extends AbstractVerticle {
    protected final Logger log = LoggerFactory.getLogger(InitWorker.class);

    protected Context initContext;
    protected String structureId;
    protected String structureName;
    protected User owner;
    protected InitFormModel form;

    // I18N PARAMS
    protected String locale;
    protected String acceptLanguage;

    protected SubjectModel mainSubject;
    protected List<Timeslot> timeslots;

    private TimelineHelper timelineHelper;
    protected InitService initService;
    protected PeriodeAnneeService periodeAnneeService;

    @Override
    public void start() {
        initContext = vertx.getOrCreateContext();
        String launchLog = String.format("[Viescolaire@%s::start] Launching worker %s, deploy verticle %s",
                this.getClass().getSimpleName(), this.getClass().getSimpleName(), initContext.deploymentID());
        log.info(launchLog);

        ServiceFactory serviceFactory = new ServiceFactory(vertx.eventBus(), Sql.getInstance(), Neo4j.getInstance(),
                MongoDb.getInstance(), config());

        timelineHelper = new TimelineHelper(vertx, vertx.eventBus(), config());

        initService = new DefaultInitService(serviceFactory);
        periodeAnneeService = new DefaultPeriodeAnneeService();

        vertx.eventBus().consumer(this.getClass().getName(), this::dispatch);
    }

    /**
     * Chaque initialisation a sa propre instance, donc son propre établissement. Sans cela, une école et un collège lancés
     * à la même seconde se mélangent : les cours « ÉCOLE » de l'école sont créés dans le collège.
     */
    protected void dispatch(Message<JsonObject> event) {
        InitWorker job = newJob();
        job.init(vertx, context);
        job.initContext = initContext;
        job.timelineHelper = timelineHelper;
        job.initService = initService;
        job.periodeAnneeService = periodeAnneeService;
        job.run(event);
    }

    /** Nouvelle instance vierge du même type. */
    protected abstract InitWorker newJob();

    protected void run(Message<JsonObject> event) {
        form = new InitFormModel(event.body().getJsonObject(Field.PARAMS));
        structureId = event.body().getString(Field.STRUCTUREID);
        structureName = event.body().getString(Field.STRUCTURENAME);
        owner = new User(event.body().getJsonObject(Field.OWNER));
        locale = event.body().getJsonObject(Field.I18N_PARAMS).getString(Field.LANGUAGE);
        acceptLanguage = event.body().getJsonObject(Field.I18N_PARAMS).getString(Field.ACCEPT_LANGUAGE);

        log.info(String.format("[Viescolaire@%s::run] Starting worker %s process, initializing structure %s",
                this.getClass().getSimpleName(), this.getClass().getSimpleName(), structureId));

        // Matière, services et cours « ÉCOLE » : écoles du premier degré seulement. Ex. un collège reçoit l'année, la trame
        // horaire et les vacances, mais pas de cours « ÉCOLE » de 8 h à 12 h et de 13 h à 17 h dans chaque classe.
        initService.isPrimarySchool(structureId)
                .compose(primary -> primary ? initPrimarySchool() : initSecondarySchool())
                .compose(r -> sendNotification(owner.getId(), false))
                .onSuccess(r -> {
                    log.info(String.format("[Viescolaire@%s::run] Structure %s initialized",
                            this.getClass().getSimpleName(), structureId));
                    event.reply(new JsonObject().put(Field.STATUS,Field.OK));
                })
                .onFailure(err -> {
                    log.error(String.format("[Viescolaire@%s::run] Failed to initialize structure %s : %s",
                            this.getClass().getSimpleName(), structureId, err.getMessage()), err);
                    sendNotification(owner.getId(), true);
                });
    }

    private Future<Void> initPrimarySchool() {
        return Future.all(Arrays.asList(setInitStatus(), initTimeSlots(), initSubjects()))
                .compose(r -> initServices())
                .compose(r -> initSchoolYear())
                .compose(r -> initExclusionPeriods())
                .compose(r -> initCourses())
                .compose(r -> initPresences());
    }

    private Future<Void> initSecondarySchool() {
        log.info(String.format("[Viescolaire@%s::run] Structure %s is not a primary school : no default subject, services, " +
                "courses nor primary presences settings", this.getClass().getSimpleName(), structureId));
        return Future.all(Arrays.asList(setInitStatus(), initTimeSlots()))
                .compose(r -> initSchoolYear())
                .compose(r -> initExclusionPeriods());
    }

    protected Future<Void> sendNotification(String userId, boolean isError) {
        Promise<Void> promise = Promise.promise();

        JsonObject params = new JsonObject()
                .put(Field.PUSHNOTIF, new JsonObject()
                    .put(Field.TITLE,"push.notif.viescolaire.new.notification")
                    .put(Field.BODY, ""));

        timelineHelper.notifyTimeline(null, isError ? "viescolaire.initialization_error"
                        : "viescolaire.initialization_done", null,
                Collections.singletonList(userId), userId, params);
        promise.complete();
        return promise.future();
    }

    protected abstract Future<Void> initTimeSlots();

    protected abstract Future<Void> initSubjects();

    protected abstract Future<Void> initServices();

    protected abstract Future<Void> initSchoolYear();
    protected abstract Future<Void> initExclusionPeriods();

    protected abstract Future<Void> initCourses();

    protected abstract Future<Void> initPresences();

    protected abstract Future<Void> setInitStatus();



}
