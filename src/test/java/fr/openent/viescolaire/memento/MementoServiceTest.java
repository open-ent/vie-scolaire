package fr.openent.viescolaire.memento;
import fr.openent.Viescolaire;
import fr.openent.viescolaire.db.DB;
import fr.openent.viescolaire.service.MementoService;
import fr.openent.viescolaire.service.impl.DefaultMementoService;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import io.vertx.ext.unit.TestContext;
import io.vertx.ext.unit.junit.VertxUnitRunner;
import org.entcore.common.neo4j.Neo4j;
import org.entcore.common.sql.Sql;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.mockito.Mockito;
import org.mockito.stubbing.Answer;
import org.powermock.reflect.Whitebox;

import java.util.Arrays;


@RunWith(VertxUnitRunner.class)
public class MementoServiceTest {

    Neo4j neo4j = Mockito.mock(Neo4j.class);
    Sql sql = Mockito.mock(Sql.class);
    private MementoService mementoService;


    @Before
    public void setUp() {
        DB.getInstance().init(neo4j, sql, null);
        this.mementoService = new DefaultMementoService();
    }

    private static final String POST_QUERY = "INSERT INTO " + Viescolaire.MEMENTO_SCHEMA + ".comments (student, owner, comment, shared) VALUES (?, ?, ?, COALESCE(?::boolean, false)) " +
            "ON CONFLICT ON CONSTRAINT uniq_comment DO UPDATE SET comment = ?, shared = COALESCE(?::boolean, comments.shared) WHERE comments.owner = ? AND comments.student = ?;";

    /** Capture la requête et les paramètres envoyés à PostgreSQL. */
    private void captureSql(String[] query, JsonArray[] params) {
        Mockito.doAnswer((Answer<Void>) invocation -> {
            query[0] = invocation.getArgument(0);
            params[0] = invocation.getArgument(1);
            return null;
        }).when(sql).prepared(Mockito.anyString(), Mockito.any(JsonArray.class), Mockito.any(Handler.class));
    }

    @Test
    public void postComment_partage_le_memo_quand_shared_est_vrai(TestContext ctx) {
        String[] query = new String[1];
        JsonArray[] params = new JsonArray[1];
        captureSql(query, params);

        mementoService.postComment("studentId", "owner", "comment", true, null);

        ctx.assertEquals(POST_QUERY, query[0]);
        ctx.assertEquals(new JsonArray().add("studentId").add("owner").add("comment").add(true).add("comment").add(true).add("owner").add("studentId"), params[0]);
    }

    @Test
    public void postComment_retire_le_partage_quand_shared_est_faux(TestContext ctx) {
        String[] query = new String[1];
        JsonArray[] params = new JsonArray[1];
        captureSql(query, params);

        mementoService.postComment("studentId", "owner", "comment", false, null);

        ctx.assertEquals(false, params[0].getBoolean(3));
        ctx.assertEquals(false, params[0].getBoolean(5));
    }

    @Test
    public void postComment_sans_choix_conserve_le_partage_existant(TestContext ctx) {
        String[] query = new String[1];
        JsonArray[] params = new JsonArray[1];
        captureSql(query, params);

        mementoService.postComment("studentId", "owner", "comment", null, null);

        // valeur nulle : COALESCE garde l'ancien choix à la mise à jour, et le mémo neuf reste privé
        ctx.assertNull(params[0].getValue(3));
        ctx.assertNull(params[0].getValue(5));
        ctx.assertTrue(query[0].contains("COALESCE(?::boolean, comments.shared)"));
        ctx.assertTrue(query[0].contains("COALESCE(?::boolean, false)"));
    }

    @Test
    public void postComment_ne_modifie_que_le_memo_de_son_auteur(TestContext ctx) {
        String[] query = new String[1];
        JsonArray[] params = new JsonArray[1];
        captureSql(query, params);

        mementoService.postComment("studentId", "owner", "comment", true, null);

        // la mise à jour est limitée au couple (auteur, élève) de l'utilisateur courant
        ctx.assertTrue(query[0].contains("WHERE comments.owner = ? AND comments.student = ?"));
        ctx.assertEquals("owner", params[0].getString(6));
    }

    @Test
    public void getStudentComment_should_use_proper_query(TestContext ctx) throws Exception {
        String PROPER_QUERY = "SELECT comment, shared FROM " + Viescolaire.MEMENTO_SCHEMA + ".comments WHERE owner = ? AND student = ?;";

        String studentId = "studentId";
        String owner = "owner";

        Mockito.doAnswer((Answer<Void>) invocation -> {
            String query = invocation.getArgument(0);
            JsonArray params = invocation.getArgument(1);
            ctx.assertEquals(query, PROPER_QUERY);
            ctx.assertEquals(params,  new JsonArray(Arrays.asList(owner, studentId)));
            return null;
        }).when(sql).prepared(Mockito.anyString(), Mockito.any(JsonArray.class), Mockito.any(Handler.class));

        Whitebox.invokeMethod(mementoService, "getStudentComment", studentId, owner, null);
    }

    @Test
    public void getSharedComments_ne_lit_que_les_memos_partages_des_autres(TestContext ctx) throws Exception {
        String[] query = new String[1];
        JsonArray[] params = new JsonArray[1];
        captureSql(query, params);

        Whitebox.invokeMethod(mementoService, "getSharedComments", "studentId", "owner", null);

        // seuls les mémos partagés, d'un autre auteur que l'utilisateur courant, non vides
        ctx.assertTrue(query[0].contains("shared = true"));
        ctx.assertTrue(query[0].contains("owner <> ?"));
        ctx.assertTrue(query[0].contains("comment <> ''"));
        ctx.assertEquals(new JsonArray().add("studentId").add("owner"), params[0]);
    }

    @Test
    public void withAuthorNames_associe_le_nom_de_l_auteur(TestContext ctx) {
        JsonArray rows = new JsonArray()
                .add(new JsonObject().put("owner", "u1").put("comment", "Suivi par l'infirmerie"))
                .add(new JsonObject().put("owner", "u2").put("comment", "Rendez-vous pris"));
        JsonArray users = new JsonArray().add(new JsonObject().put("id", "u1").put("name", "DUPONT Claire"));

        JsonArray out = DefaultMementoService.withAuthorNames(rows, users);

        ctx.assertEquals(2, out.size());
        ctx.assertEquals("DUPONT Claire", out.getJsonObject(0).getString("owner_name"));
        ctx.assertEquals("Suivi par l'infirmerie", out.getJsonObject(0).getString("comment"));
        // auteur absent du graphe : mémo conservé, nom vide
        ctx.assertEquals("", out.getJsonObject(1).getString("owner_name"));
    }

    @Test
    public void retrieveStudentClasses_should_use_proper_query(TestContext ctx) throws Exception {
        String PROPER_QUERY = "MATCH (u:User {id:$id})-[:IN]->(:ProfileGroup)-[:DEPENDS]->(g:Class)" +
                "RETURN collect(g.name) AS classes, collect(g.id) as id";

        String studentId = "studentId";

        Mockito.doAnswer((Answer<Void>) invocation -> {
            String query = invocation.getArgument(0);
            JsonObject params = invocation.getArgument(1);
            ctx.assertEquals(query, PROPER_QUERY);
            ctx.assertEquals(params,  new JsonObject().put("id", studentId));
            return null;
        }).when(DB.getInstance().neo4j()).execute(Mockito.anyString(), Mockito.any(JsonObject.class), Mockito.any(Handler.class));

        Whitebox.invokeMethod(mementoService, "retrieveStudentClasses", studentId, null);
    }

    @Test
    public void retrieveStudentAndItsFunctionalGroups_should_use_proper_query(TestContext ctx) throws Exception {
        String PROPER_QUERY = "MATCH(u:User {id:$id})" +
                "OPTIONAL MATCH (u)-[:IN]-(g:FunctionalGroup) " +
                "RETURN u.id as id, u.lastName + ' ' + u.firstName AS name, u.birthDate as birth_date, " +
                "u.accommodation as accommodation, u.transport as transport, collect(g.name) as groups";
        String studentId = "studentId";

        Mockito.doAnswer((Answer<Void>) invocation -> {
            String query = invocation.getArgument(0);
            JsonObject params = invocation.getArgument(1);
            ctx.assertEquals(query, PROPER_QUERY);
            ctx.assertEquals(params,  new JsonObject().put("id", studentId));
            return null;
        }).when(DB.getInstance().neo4j()).execute(Mockito.anyString(), Mockito.any(JsonObject.class), Mockito.any(Handler.class));

        Whitebox.invokeMethod(mementoService, "retrieveStudentAndItsFunctionalGroups", studentId, null);
    }

    @Test
    public void getAllRelatives_should_use_proper_query(TestContext ctx) throws Exception {
        String PROPER_QUERY = "MATCH(:User {id:$id})-[:RELATED]->(u:User) " +
                "RETURN u.id as id, u.lastName + ' ' + u.firstName AS name, u.title AS title, " +
                "CASE WHEN u.mobilePhone is null THEN u.mobile ELSE u.mobilePhone[0] END AS mobile, " +
                "u.homePhone AS phone, u.address + ' ' + u.zipCode + ' ' + u.city AS address, u.email as email, " +
                "u.activationCode IS NULL AS activated";

        String studentId = "studentId";

        Mockito.doAnswer((Answer<Void>) invocation -> {
            String query = invocation.getArgument(0);
            JsonObject params = invocation.getArgument(1);
            ctx.assertEquals(query, PROPER_QUERY);
            ctx.assertEquals(params,  new JsonObject().put("id", studentId));
            return null;
        }).when(DB.getInstance().neo4j()).execute(Mockito.anyString(), Mockito.any(JsonObject.class), Mockito.any(Handler.class));


        Whitebox.invokeMethod(mementoService, "getAllRelatives", studentId, null);
    }

    @Test
    public void updateRelativePriorities_should_use_proper_query(TestContext ctx) {
        String PROPER_QUERY = "MATCH(u:User {id:$id}) SET u.primaryRelatives = $relativeIds RETURN u.primaryRelatives AS primaryRelatives";
        String studentId = "studentId";
        JsonArray relativeIds = new JsonArray().add("relativeId");

        Mockito.doAnswer((Answer<Void>) invocation -> {
            String query = invocation.getArgument(0);
            JsonObject params = invocation.getArgument(1);
            ctx.assertEquals(query, PROPER_QUERY);
            ctx.assertEquals(params,  new JsonObject().put("id", studentId).put("relativeIds", relativeIds));
            return null;
        }).when(DB.getInstance().neo4j()).execute(Mockito.anyString(), Mockito.any(JsonObject.class), Mockito.any(Handler.class));

        mementoService.updateRelativePriorities(studentId, relativeIds, null);
    }
}
