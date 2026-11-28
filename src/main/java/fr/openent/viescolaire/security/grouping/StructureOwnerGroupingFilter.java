package fr.openent.viescolaire.security.grouping;

import fr.openent.viescolaire.core.constants.Field;
import fr.openent.viescolaire.security.WorkflowActionUtils;
import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

public class StructureOwnerGroupingFilter implements ResourcesProvider {
    @Override
    public void authorize(final HttpServerRequest resourceRequest, Binding binding, final UserInfos user, final Handler<Boolean> handler) {
        // Le super-administrateur de la plateforme n'est rattaché à aucun établissement et n'a aucun rôle : il paramètre tous les établissements.
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        handler.handle(WorkflowActionUtils.hasRight(user, WorkflowActionUtils.ADMIN_RIGHT)
                && user.getStructures().contains(resourceRequest.getParam(Field.ID)));
    }
}
