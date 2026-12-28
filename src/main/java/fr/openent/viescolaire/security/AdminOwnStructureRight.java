package fr.openent.viescolaire.security;

import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

import java.util.Arrays;
import java.util.List;

import static org.entcore.common.user.DefaultFunctions.ADMIN_LOCAL;
import static org.entcore.common.user.DefaultFunctions.SUPER_ADMIN;

/**
 * Écriture réservée à qui administre l'établissement visé par `idEtablissement` : le droit de gestion des
 * périodes ({@code period.year.manage}, rôle « viescolaire - Administration ») sur un établissement de
 * l'utilisateur, ou la fonction ADML sur cet établissement ; le super-admin passe partout.
 * <p>
 * Différence avec {@link AdminRightStructure} : celui-ci n'exige que {@code Viescolaire.view}, que porte aussi le
 * rôle « viescolaire - Lecture » (élèves, parents). Ici l'établissement est lu sur le seul paramètre
 * `idEtablissement`, celui qu'utilise le contrôleur : `?id_structure=A&idEtablissement=B` (A = mon établissement,
 * B = un autre) est refusé au lieu d'être autorisé sur A puis exécuté sur B.
 */
public class AdminOwnStructureRight implements ResourcesProvider {
    private static final String STRUCTURE_PARAM = "idEtablissement";
    private static final List<String> OTHER_STRUCTURE_PARAMS = Arrays.asList("id_structure", "id_etablissement", "idStructure", "structureId", "structure");

    @Override
    public void authorize(final HttpServerRequest request, Binding binding, final UserInfos user, final Handler<Boolean> handler) {
        if (user == null) {
            handler.handle(false);
            return;
        }
        if (user.isADMC() || (user.getFunctions() != null && user.getFunctions().containsKey(SUPER_ADMIN))) {
            handler.handle(true);
            return;
        }
        final String structureId = request.params().get(STRUCTURE_PARAM);
        if (structureId == null || structureId.isEmpty()) {
            handler.handle(false);
            return;
        }
        for (String name : OTHER_STRUCTURE_PARAMS) {
            String other = request.params().get(name);
            if (other != null && !other.isEmpty() && !other.equals(structureId)) {
                handler.handle(false);
                return;
            }
        }
        handler.handle(isManager(user, structureId) || isLocalAdmin(user, structureId));
    }

    private static boolean isManager(UserInfos user, String structureId) {
        return user.getStructures() != null && user.getStructures().contains(structureId)
                && user.getAuthorizedActions() != null && WorkflowActionUtils.hasRight(user, WorkflowActionUtils.PERIOD_YEAR_MANAGE);
    }

    private static boolean isLocalAdmin(UserInfos user, String structureId) {
        if (user.getFunctions() == null) return false;
        UserInfos.Function adml = user.getFunctions().get(ADMIN_LOCAL);
        return adml != null && adml.getScope() != null && adml.getScope().contains(structureId);
    }
}
