package fr.openent.viescolaire.security;

import io.netty.handler.codec.http.DefaultHttpHeaders;
import io.vertx.core.MultiMap;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.impl.headers.HeadersAdaptor;
import org.entcore.common.user.DefaultFunctions;
import org.entcore.common.user.UserInfos;
import org.junit.Before;
import org.junit.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.Assert.assertEquals;

/** Périodes et plages horaires : administrateur local seul (droit de gestion ou fonction ADML), pas l'enseignant en lecture. */
public class GestionPeriodesPlagesAdminLocalTest {
    private static final String MINE = "structA";
    private static final String OTHER = "structB";
    private MultiMap params;
    private HttpServerRequest request;

    @Before
    public void setUp() {
        params = new HeadersAdaptor(new DefaultHttpHeaders());
        request = Mockito.mock(HttpServerRequest.class);
        Mockito.doReturn(params).when(request).params();
    }

    private static UserInfos user(String type, String... rights) {
        UserInfos u = new UserInfos();
        u.setType(type);
        u.setStructures(new ArrayList<>(Arrays.asList(MINE)));
        List<UserInfos.Action> actions = new ArrayList<>();
        for (String r : rights) {
            UserInfos.Action a = new UserInfos.Action();
            a.setDisplayName(r);
            actions.add(a);
        }
        u.setAuthorizedActions(actions);
        u.setFunctions(new HashMap<>());
        return u;
    }

    private static UserInfos adml(String structure) {
        UserInfos u = user("Teacher", WorkflowActionUtils.ADMIN_RIGHT);
        UserInfos.Function f = new UserInfos.Function();
        f.setScope(Arrays.asList(structure));
        u.getFunctions().put(DefaultFunctions.ADMIN_LOCAL, f);
        return u;
    }

    private boolean authorize(org.entcore.common.http.filter.ResourcesProvider filter, UserInfos u) {
        AtomicReference<Boolean> out = new AtomicReference<>();
        filter.authorize(request, null, u, out::set);
        return out.get();
    }

    @Test
    public void periodes_enseignantEnLectureRefuse() {
        params.set("idEtablissement", MINE);
        assertEquals(false, authorize(new PeriodManageStructure(), user("Teacher", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void periodes_administrationAutorisee() {
        params.set("idEtablissement", MINE);
        assertEquals(true, authorize(new PeriodManageStructure(), user("Teacher", WorkflowActionUtils.ADMIN_RIGHT, WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void periodes_admlAutorise_autreEtablissementRefuse() {
        params.set("idEtablissement", MINE);
        assertEquals(true, authorize(new PeriodManageStructure(), adml(MINE)));
        params.set("idEtablissement", OTHER);
        assertEquals(false, authorize(new PeriodManageStructure(), adml(MINE)));
    }

    @Test
    public void periodes_parentAvecDroitRefuse() {
        params.set("idEtablissement", MINE);
        assertEquals(false, authorize(new PeriodManageStructure(), user("Relative", WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void plages_enseignantEnLectureRefuse() {
        params.set("structureId", MINE);
        assertEquals(false, authorize(new TimeSlotManageStructure(), user("Teacher", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void plages_administrationEtAdmlAutorises() {
        params.set("structureId", MINE);
        assertEquals(true, authorize(new TimeSlotManageStructure(), user("Personnel", WorkflowActionUtils.TIME_SLOTS_MANAGE)));
        assertEquals(true, authorize(new TimeSlotManageStructure(), adml(MINE)));
    }

    @Test
    public void plages_sansEtablissementRefuse() {
        assertEquals(false, authorize(new TimeSlotManageStructure(), adml(MINE)));
    }
}
