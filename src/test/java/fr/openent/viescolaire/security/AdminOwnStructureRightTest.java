package fr.openent.viescolaire.security;

import io.vertx.core.MultiMap;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.impl.headers.HeadersAdaptor;
import io.netty.handler.codec.http.DefaultHttpHeaders;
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

/** Écriture des périodes spécifiques et des coefficients par période : direction/ADML de l'établissement visé seulement. */
public class AdminOwnStructureRightTest {
    private static final String MINE = "structA";
    private static final String OTHER = "structB";
    private AdminOwnStructureRight filter;
    private MultiMap params;
    private HttpServerRequest request;

    @Before
    public void setUp() {
        filter = new AdminOwnStructureRight();
        params = new HeadersAdaptor(new DefaultHttpHeaders());
        request = Mockito.mock(HttpServerRequest.class);
        Mockito.doReturn(params).when(request).params();
    }

    private static UserInfos user(String structure, String... rights) {
        UserInfos u = new UserInfos();
        u.setStructures(new ArrayList<>(Arrays.asList(structure)));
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

    private boolean authorize(UserInfos u) {
        AtomicReference<Boolean> out = new AtomicReference<>();
        filter.authorize(request, null, u, out::set);
        return out.get();
    }

    @Test
    public void directionDeLEtablissementAutorisee() {
        params.set("idEtablissement", MINE);
        assertEquals(true, authorize(user(MINE, WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void lectureSeuleRefusee() {
        // Le rôle « viescolaire - Lecture » porte Viescolaire.view : suffisant pour AdminRightStructure, pas ici.
        params.set("idEtablissement", MINE);
        assertEquals(false, authorize(user(MINE, WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void administrateurDUnAutreEtablissementRefuse() {
        params.set("idEtablissement", OTHER);
        assertEquals(false, authorize(user(MINE, WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void pollutionDeParametreRefusee() {
        // Autorisé sur MINE via id_structure, mais le contrôleur exécuterait sur OTHER.
        params.set("id_structure", MINE);
        params.set("idEtablissement", OTHER);
        assertEquals(false, authorize(user(MINE, WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void parametreAbsentRefuse() {
        assertEquals(false, authorize(user(MINE, WorkflowActionUtils.PERIOD_YEAR_MANAGE)));
    }

    @Test
    public void admlDeLEtablissementAutorise() {
        params.set("idEtablissement", OTHER);
        UserInfos u = user(MINE);
        UserInfos.Function f = new UserInfos.Function();
        f.setScope(new ArrayList<>(Arrays.asList(OTHER)));
        u.getFunctions().put(org.entcore.common.user.DefaultFunctions.ADMIN_LOCAL, f);
        assertEquals(true, authorize(u));
    }

    @Test
    public void admlDUnAutreEtablissementRefuse() {
        params.set("idEtablissement", MINE);
        UserInfos u = user("x");
        UserInfos.Function f = new UserInfos.Function();
        f.setScope(new ArrayList<>(Arrays.asList(OTHER)));
        u.getFunctions().put(org.entcore.common.user.DefaultFunctions.ADMIN_LOCAL, f);
        assertEquals(false, authorize(u));
    }

    @Test
    public void superAdminAutorise() {
        params.set("idEtablissement", OTHER);
        UserInfos u = user(MINE);
        u.getFunctions().put(org.entcore.common.user.DefaultFunctions.SUPER_ADMIN, new UserInfos.Function());
        assertEquals(true, authorize(u));
    }
}
