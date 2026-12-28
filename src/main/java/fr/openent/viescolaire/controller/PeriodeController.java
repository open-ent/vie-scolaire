/*
 * Copyright (c) Région Hauts-de-France, Département de la Seine-et-Marne, Région Nouvelle Aquitaine, Mairie de Paris, CGI, 2016.
 * This file is part of OPEN ENT NG. OPEN ENT NG is a versatile ENT Project based on the JVM and ENT Core Project.
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation (version 3 of the License).
 * For the sake of explanation, any module that communicate over native
 * Web protocols, such as HTTP, with OPEN ENT NG is outside the scope of this
 * license and could be license under its own terms. This is merely considered
 * normal use of OPEN ENT NG, and does not fall under the heading of "covered work".
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 */

package fr.openent.viescolaire.controller;

import fr.openent.Viescolaire;
import fr.openent.viescolaire.security.AdminRightPeriode;
import fr.openent.viescolaire.security.AdminOwnStructureRight;
import fr.openent.viescolaire.security.AdminRightStructure;
import fr.openent.viescolaire.security.PeriodManageStructure;
import fr.openent.viescolaire.security.WorkflowActionUtils;
import fr.openent.viescolaire.service.PeriodeService;
import fr.openent.viescolaire.service.UtilsService;
import fr.openent.viescolaire.service.impl.DefaultPeriodeService;
import fr.openent.viescolaire.service.impl.DefaultUtilsService;
import fr.wseduc.rs.*;
import fr.wseduc.security.ActionType;
import fr.wseduc.security.SecuredAction;
import fr.wseduc.webutils.http.Renders;
import fr.wseduc.webutils.request.RequestUtils;
import org.entcore.common.controller.ControllerHelper;
import org.entcore.common.http.filter.ResourceFilter;
import org.entcore.common.user.UserInfos;
import org.entcore.common.user.UserUtils;
import io.vertx.core.Handler;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.json.JsonObject;
import static org.entcore.common.http.response.DefaultResponseHandler.arrayResponseHandler;
import static org.entcore.common.http.response.DefaultResponseHandler.defaultResponseHandler;
import static org.entcore.common.http.response.DefaultResponseHandler.notEmptyResponseHandler;

/**
 * Created by ledunoiss on 18/10/2016.
 */
public class PeriodeController extends ControllerHelper {

    private final PeriodeService periodeService;
    private final UtilsService utilsService;

    public PeriodeController () {
        pathPrefix = Viescolaire.VSCO_PATHPREFIX;
        periodeService = new DefaultPeriodeService();
        utilsService = new DefaultUtilsService();
    }

    @Get("/periodes")
    @ApiDoc("Retourne les periodes en fonction des paramètres passés")
    @SecuredAction(value="", type = ActionType.AUTHENTICATED)
    public void getPeriodes(final HttpServerRequest request){
        UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
            @Override
            public void handle(UserInfos user) {
                if (user != null) {
                    final String idEtablissement = request.params().get("idEtablissement");
                    final String[] idGroupes = request.params().getAll("idGroupe").toArray(new String[0]);

                    if (idEtablissement == null && idGroupes.length == 0) {
                        badRequest(request);
                        log.error("getPeriodes : incorrect parameter");
                    }

                    periodeService.getPeriodes(idEtablissement, idGroupes, arrayResponseHandler(request));
                } else {
                    unauthorized(request);
                }
            }
        });
    }

    @Get("/periodes/types")
    @ApiDoc("Retourne les types de periodes (génériques + périodes spécifiques de l'établissement idEtablissement, s'il est fourni)")
    @SecuredAction(value = "", type = ActionType.AUTHENTICATED)
    public void getTypePeriodes(final HttpServerRequest request){
        UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
            @Override
            public void handle(UserInfos user) {
                if (user != null) {
                    periodeService.getTypePeriodes(request.params().get("idEtablissement"), arrayResponseHandler(request));
                } else {
                    unauthorized(request);
                }
            }
        });
    }


    /**
     * @param request
     * @queryParam {idEtablissement} mandatory
     */
    @Put("/periodes")
    @ApiDoc("Met à jour des periodes")
    @SecuredAction(value="", type = ActionType.RESOURCE)
    @ResourceFilter(PeriodManageStructure.class)
    public void updatePeriodes(final HttpServerRequest request){
        UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
            @Override
            public void handle(final UserInfos user) {
                if (user != null) {
                    RequestUtils.bodyToJson(request, new Handler<JsonObject>() {
                        @Override
                        public void handle(JsonObject resource) {
                            final String idEtablissement = resource.getString("idEtablissement");
                            // Le filtre a autorisé l'établissement de l'URL : le corps ne peut pas en viser un autre
                            // (exemple : ?idEtablissement=A autorisé, corps {"idEtablissement":"B"} modifierait B).
                            if (idEtablissement == null || !WorkflowActionUtils.allStructureParamsEqual(request, idEtablissement)
                                    || !(user.isADMC() || WorkflowActionUtils.isInMyStructures(user, idEtablissement))) {
                                Renders.unauthorized(request);
                                return;
                            }
                            final String[] idClasses = (String[]) resource.getJsonArray("idClasses").getList().toArray(new String[0]);
                            final JsonObject[] periodes = utilsService.convertTo(resource.getJsonArray("periodes").getList().toArray());

                            if (idEtablissement == null || idClasses.length == 0 || periodes.length == 0) {
                                badRequest(request);
                                log.error("updatePeriodes : incorrect parameter");
                            } else {
                                periodeService.updatePeriodes(idEtablissement, idClasses, periodes, arrayResponseHandler(request));
                            }
                        }
                    });
                }else {
                    log.debug("User not found in session.");
                    Renders.unauthorized(request);
                }
            }
        });
    }

    @Put("/periode/:id")
    @ApiDoc("Met à jour la publication du bulletin pour une période")
    // Ouverte à tout utilisateur connecté jusqu'ici : n'importe qui pouvait publier ou dépublier les
    // bulletins d'une période. Désormais réservée à l'administrateur vie scolaire de l'établissement.
    @SecuredAction(value="", type = ActionType.RESOURCE)
    @ResourceFilter(AdminRightPeriode.class)
    public void updatePublication (HttpServerRequest request){
        UserUtils.getUserInfos(eb, request, new Handler<UserInfos>() {
            @Override
            public void handle(final UserInfos user) {
                if (user != null) {
                    final Integer idPeriode = Integer.valueOf(request.params().get("id"));
                    final Boolean publiBulletin = Boolean.valueOf(request.params().get("publication"));

                    periodeService.updatePublicationBulletin(idPeriode, publiBulletin, notEmptyResponseHandler(request));

                } else {
                    log.debug("User not found in session.");
                    Renders.unauthorized(request);
                }
            }
        });
    }

    @Post("/periodes/specifiques")
    @ApiDoc("Crée une période de notation spécifique (brevet blanc, bac blanc…) pour des classes. Corps : idClasses, libelle, timestamp_dt, timestamp_fn, date_fin_saisie, date_conseil_classe. Paramètre : idEtablissement")
    @SecuredAction(value = "", type = ActionType.RESOURCE)
    @ResourceFilter(AdminOwnStructureRight.class)
    public void createSpecificPeriode(final HttpServerRequest request) {
        RequestUtils.bodyToJson(request, body -> {
            final String idEtablissement = request.params().get("idEtablissement");
            if (idEtablissement == null || body.getJsonArray("idClasses") == null) {
                badRequest(request);
            } else {
                periodeService.createSpecificPeriode(idEtablissement, body.getJsonArray("idClasses"), body, arrayResponseHandler(request));
            }
        });
    }

    @Put("/periodes/specifiques/:id")
    @ApiDoc("Modifie le nom et les dates d'une période spécifique pour toutes ses classes. Paramètre : idEtablissement")
    @SecuredAction(value = "", type = ActionType.RESOURCE)
    @ResourceFilter(AdminOwnStructureRight.class)
    public void updateSpecificPeriode(final HttpServerRequest request) {
        RequestUtils.bodyToJson(request, body -> {
            final String idEtablissement = request.params().get("idEtablissement");
            final Long idType = parseId(request.params().get("id"));
            if (idEtablissement == null || idType == null) {
                badRequest(request);
            } else {
                periodeService.updateSpecificPeriode(idEtablissement, idType, body, arrayResponseHandler(request));
            }
        });
    }

    @Delete("/periodes/specifiques/:id")
    @ApiDoc("Supprime une période spécifique ; refusée (409) si des notes ou appréciations y sont rattachées. Paramètre : idEtablissement")
    @SecuredAction(value = "", type = ActionType.RESOURCE)
    @ResourceFilter(AdminOwnStructureRight.class)
    public void deleteSpecificPeriode(final HttpServerRequest request) {
        final String idEtablissement = request.params().get("idEtablissement");
        final Long idType = parseId(request.params().get("id"));
        if (idEtablissement == null || idType == null) {
            badRequest(request);
            return;
        }
        periodeService.deleteSpecificPeriode(idEtablissement, idType, result -> {
            if (result.isRight()) {
                Renders.renderJson(request, new JsonObject().put("status", "ok"));
            } else if (result.left().getValue().contains("has notes")) {
                Renders.renderError(request, new JsonObject().put("error", "period.has.notes"), 409, "period.has.notes");
            } else {
                badRequest(request, result.left().getValue());
            }
        });
    }

    private static Long parseId(String value) {
        try {
            return value == null ? null : Long.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
