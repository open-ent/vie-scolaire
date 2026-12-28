package fr.openent.viescolaire.security;

import fr.wseduc.webutils.http.Binding;
import io.netty.handler.codec.http.DefaultHttpHeaders;
import io.vertx.core.MultiMap;
import io.vertx.core.http.HttpMethod;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.impl.headers.HeadersAdaptor;
import org.entcore.common.user.UserInfos;
import org.junit.Before;
import org.junit.Test;
import org.mockito.Mockito;

import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.Assert.*;

/**
 * Durcissement des contrôles d'accès : {@code Viescolaire.view} (porté aussi par le rôle de lecture des élèves et
 * parents) ne suffit plus à administrer, et les identifiants de l'URL, du corps et du jeu de données doivent concorder.
 */
public class DurcissementAccesTest {
    private HttpServerRequest request;
    private MultiMap params;
    private final Binding binding = Mockito.mock(Binding.class);

    @Before
    public void setUp() {
        params = new HeadersAdaptor(new DefaultHttpHeaders());
        request = Mockito.mock(HttpServerRequest.class);
        Mockito.doReturn(params).when(request).params();
    }

    private static UserInfos user(String type, String structure, String... actions) {
        UserInfos user = new UserInfos();
        user.setType(type);
        user.setUserId("u1");
        user.setStructures(Collections.singletonList(structure));
        user.setAuthorizedActions(Arrays.stream(actions).map(a -> {
            UserInfos.Action action = new UserInfos.Action();
            action.setDisplayName(a);
            return action;
        }).collect(java.util.stream.Collectors.toList()));
        return user;
    }

    private boolean run(org.entcore.common.http.filter.ResourcesProvider filter, UserInfos user) {
        AtomicReference<Boolean> res = new AtomicReference<>();
        filter.authorize(request, binding, user, res::set);
        return Boolean.TRUE.equals(res.get());
    }

    @Test
    public void unEleveAvecViescolaireViewNePeutPasModifierLesPeriodes() {
        params.set("idEtablissement", "A");
        assertFalse(run(new AdminRightStructure(), user("Student", "A", WorkflowActionUtils.ADMIN_RIGHT)));
        assertFalse(run(new AdminRightStructure(), user("Relative", "A", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void unPersonnelAvecViescolaireViewGardeLAccesDansSonEtablissement() {
        params.set("idEtablissement", "A");
        assertTrue(run(new AdminRightStructure(), user("Personnel", "A", WorkflowActionUtils.ADMIN_RIGHT)));
        params.set("idEtablissement", "B");
        assertFalse(run(new AdminRightStructure(), user("Personnel", "A", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void initialisationDeStructureRefuseeAUnEleve() {
        params.set("structureId", "A");
        assertFalse(run(new AdministratorRight(), user("Student", "A", WorkflowActionUtils.ADMIN_RIGHT)));
        assertTrue(run(new AdministratorRight(), user("Personnel", "A", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void adminRightRefuseAUnParent() {
        assertFalse(run(new AdminRight(), user("Relative", "A", WorkflowActionUtils.ADMIN_RIGHT)));
        assertTrue(run(new AdminRight(), user("Teacher", "A", WorkflowActionUtils.ADMIN_RIGHT)));
    }

    @Test
    public void parentNeVoitQueSesEnfantsMemeAvecViescolaireView() {
        Mockito.doReturn(HttpMethod.GET).when(request).method();
        params.set("idEleve", "e3");
        UserInfos parent = user("Relative", "A", WorkflowActionUtils.ADMIN_RIGHT);
        parent.setChildrenIds(Arrays.asList("e1", "e2"));
        assertFalse(run(new AccessChildrenParentFilter(), parent));
        params.set("idEleve", "e1");
        assertTrue(run(new AccessChildrenParentFilter(), parent));
    }

    @Test
    public void parentSansEnfantsNeLeveAucuneException() {
        Mockito.doReturn(HttpMethod.GET).when(request).method();
        params.set("idEleve", "e1");
        UserInfos parent = user("Relative", "A");
        parent.setChildrenIds(null);
        assertFalse(run(new AccessChildrenParentFilter(), parent));
    }

    @Test
    public void enseignantAccedeToujoursAuxDonneesEleve() {
        Mockito.doReturn(HttpMethod.GET).when(request).method();
        params.set("idEleve", "e9");
        assertTrue(run(new AccessChildrenParentFilter(), user("Teacher", "A")));
    }

    @Test
    public void tousLesParametresEtablissementDoiventConcorder() {
        params.set("idEtablissement", "A");
        assertTrue(WorkflowActionUtils.allStructureParamsEqual(request, "A"));
        assertFalse(WorkflowActionUtils.allStructureParamsEqual(request, "B"));
        params.set("structureId", "B");
        assertFalse(WorkflowActionUtils.allStructureParamsEqual(request, "A"));
        assertFalse(WorkflowActionUtils.allStructureParamsEqual(request, null));
    }

    @Test
    public void hasRightSansActionsNeLevePasDeNullPointer() {
        UserInfos u = new UserInfos();
        u.setType("Teacher");
        assertFalse(WorkflowActionUtils.hasAdminRight(u));
    }
}
