package fr.openent.viescolaire.security;

import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

public class AccessIfMyStructureParamService implements ResourcesProvider {
    @Override
    public void authorize(final HttpServerRequest request, Binding binding, UserInfos user, final Handler<Boolean> handler) {
        // Le super-administrateur de la plateforme n'est rattaché à aucun établissement et n'a aucun rôle : il paramètre tous les établissements.
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        String structureId = WorkflowActionUtils.getParamStructure(request);
        handler.handle(structureId != null && user.getStructures().contains(structureId) && WorkflowActionUtils.hasRight(user, WorkflowActionUtils.PARAM_SERVICES_RIGHT));
    }
}
