package fr.openent.viescolaire.security.Trombinoscope;

import fr.openent.viescolaire.core.constants.Field;
import fr.openent.viescolaire.security.WorkflowActionUtils;
import fr.openent.viescolaire.security.WorkflowActions;
import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

public class ManageTrombinoscope implements ResourcesProvider {
    @Override
    public void authorize(HttpServerRequest request, Binding binding, UserInfos user, Handler<Boolean> handler) {
        // Le super-administrateur de la plateforme n'est rattaché à aucun établissement et n'a aucun rôle : il paramètre tous les établissements.
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        String structure = request.getParam(Field.STRUCTUREID);
        handler.handle(user.getStructures().contains(structure) && WorkflowActionUtils.hasRight(user, WorkflowActions.MANAGE_TROMBINOSCOPE.toString()));
    }
}
