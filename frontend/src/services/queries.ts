import { useQuery } from "@tanstack/react-query";
import { Action, App } from "../lib/access";
import { Context, Services } from "../lib/tabs";
import { http } from "./http";

export interface Me {
  userId: string;
  structureIds: string[];
  structureNames: string[];
  actions: Action[];
  apps: App[];
  superAdmin: boolean;
  /** Établissements dont l'usager est ADML (`functions.ADMIN_LOCAL.scope`). */
  adminLocalScope: string[];
}

interface UserInfo {
  userId: string;
  structures?: string[];
  structureNames?: string[];
  authorizedActions?: Action[];
  apps?: App[];
  functions?: Record<string, unknown>;
}

/** Établissements de la fonction ADML : `{ ADMIN_LOCAL: { scope: ["A", "B"] } }` donne `["A", "B"]` ; tout autre forme donne `[]`. */
export const adminLocalScopeOf = (functions: Record<string, unknown> | undefined): string[] => {
  const scope = (functions?.ADMIN_LOCAL as { scope?: unknown } | undefined)?.scope;
  return Array.isArray(scope) ? scope.filter((x): x is string => typeof x === "string") : [];
};

/** Identité, établissements, droits et applications de l'usager connecté. */
export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    staleTime: Infinity,
    queryFn: async (): Promise<Me> => {
      const u = await http().get<UserInfo>("/auth/oauth2/userinfo");
      return {
        userId: u.userId,
        structureIds: u.structures ?? [],
        structureNames: u.structureNames ?? [],
        actions: u.authorizedActions ?? [],
        apps: u.apps ?? [],
        superAdmin: !!u.functions && "SUPER_ADMIN" in u.functions,
        adminLocalScope: adminLocalScopeOf(u.functions),
      };
    },
  });

/** Services activés sur la plateforme, posés par la vue (`window.vscoServices`). */
export const platformServices = (): Services =>
  (window as unknown as { vscoServices?: Services }).vscoServices ?? {};

export const contextOf = (me: Me | undefined): Context => ({
  actions: me?.actions,
  apps: me?.apps,
  superAdmin: me?.superAdmin,
  services: platformServices(),
});
