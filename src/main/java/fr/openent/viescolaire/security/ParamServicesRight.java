package fr.openent.viescolaire.security;

import fr.openent.Viescolaire;
import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.logging.Logger;
import io.vertx.core.logging.LoggerFactory;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

public class ParamServicesRight implements ResourcesProvider {

    protected static final Logger log = LoggerFactory.getLogger(ParamServicesRight.class);

    @Override
    public void authorize(final HttpServerRequest resourceRequest, Binding binding, UserInfos user, final Handler<Boolean> handler) {
        // Le super-administrateur de la plateforme n'est rattaché à aucun établissement et n'a aucun rôle : il paramètre tous les établissements.
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        handler.handle(WorkflowActionUtils.hasRight(user, WorkflowActionUtils.PARAM_SERVICES_RIGHT));
    }
}

