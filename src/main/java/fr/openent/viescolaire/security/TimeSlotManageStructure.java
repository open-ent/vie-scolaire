package fr.openent.viescolaire.security;

import fr.wseduc.webutils.http.Binding;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import org.entcore.common.http.filter.ResourcesProvider;
import org.entcore.common.user.UserInfos;

/**
 * Modification des plages horaires réservée à l'administrateur de l'établissement visé ({@code time.slot.manage}, rôle « viescolaire - Administration »,
 * ou fonction ADML) ; le super-administrateur passe partout. Un enseignant qui n'a que « viescolaire - Lecture »
 * est refusé.
 */
public class TimeSlotManageStructure implements ResourcesProvider {
    @Override
    public void authorize(final HttpServerRequest request, Binding binding, final UserInfos user, final Handler<Boolean> handler) {
        if (user != null && user.isADMC()) {
            handler.handle(true);
            return;
        }
        handler.handle(WorkflowActionUtils.isStructureManager(user, WorkflowActionUtils.getParamStructure(request), WorkflowActionUtils.TIME_SLOTS_MANAGE));
    }
}
