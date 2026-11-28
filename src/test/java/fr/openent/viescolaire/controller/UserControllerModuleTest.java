package fr.openent.viescolaire.controller;

import org.junit.Assert;
import org.junit.Test;

/**
 * Le nom de module de la route {@code /user/structures/actives} est collé dans la requête SQL comme nom de schéma :
 * seuls les modules connus sont acceptés.
 */
public class UserControllerModuleTest {

    @Test
    public void acceptsKnownModules() {
        Assert.assertTrue(UserController.isActivatableModule("notes"));
        Assert.assertTrue(UserController.isActivatableModule("presences"));
    }

    @Test
    public void rejectsUnknownOrDangerousModules() {
        Assert.assertFalse(UserController.isActivatableModule(null));
        Assert.assertFalse(UserController.isActivatableModule(""));
        Assert.assertFalse(UserController.isActivatableModule("diary"));
        Assert.assertFalse(UserController.isActivatableModule("notes; DROP TABLE x"));
        Assert.assertFalse(UserController.isActivatableModule("public.users --"));
    }
}
