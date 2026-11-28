package fr.openent.viescolaire.security;

import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

public class PeriodYearManage implements ResourcesProvider {

    @Override
    public void authorize(HttpServerRequest resourceRequest, Binding binding, UserInfos user,
                          Handler<Boolean> handler) {
        // Le super-administrateur de la plateforme n'est rattaché à aucun établissement et n'a aucun rôle : il paramètre tous les établissements.
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        handler.handle(WorkflowActionUtils.hasRight(user, WorkflowActionUtils.PERIOD_YEAR_MANAGE));
    }
}
