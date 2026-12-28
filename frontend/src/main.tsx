import { AppHeader, EdificeThemeProvider, Layout } from "@open-ent/react";
import { useQuery } from "@tanstack/react-query";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider, useTranslation } from "react-i18next";
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Structure, StructureContext } from "./components/StructureContext";
import i18n from "./i18n";
import { hasWorkflow } from "./lib/access";
import { defaultSchoolTab, SchoolTabId, SectionId, visibleSchoolTabs, visibleSections } from "./lib/tabs";
import { CdtSettings } from "./pages/CdtSettings";
import { CompetencesSettings } from "./pages/CompetencesSettings";
import { HintText } from "./components/HintText";
import { EdtSettings } from "./pages/EdtSettings";
import { Exclusions } from "./pages/Exclusions";
import { Memento } from "./pages/Memento";
import { mementoService } from "./services/memento.service";
import { Groupings } from "./pages/Groupings";
import { Periods } from "./pages/Periods";
import { PresencesSettings } from "./pages/PresencesSettings";
import { Placeholder } from "./pages/Placeholder";
import { SchoolYear } from "./pages/SchoolYear";
import { Services } from "./pages/Services";
import { TimeSlots } from "./pages/TimeSlots";
import { StructureInit } from "./pages/StructureInit";
import { Trombinoscope } from "./pages/Trombinoscope";
import { http } from "./services/http";
import { SearchableSelect } from "./components/SearchableSelect";
import { installTabStyle } from "./lib/tabStyle";
import { Providers } from "./providers";
import { contextOf, useMe } from "./services/queries";

// Le thème de la plateforme rend les `.btn-link` quasi invisibles (même couleur que le fond) : ils reprennent la couleur du texte, soulignés.
const style = document.createElement("style");
style.textContent =
  ".btn-link{color:inherit !important;text-decoration:underline}" +
  // l'onglet actif reprend la couleur du texte (le thème le rend presque invisible)
  ".nav-tabs .nav-link.active{color:#212529 !important;font-weight:600}";
document.head.appendChild(style);

const SECTION_LABEL: Record<SectionId, [string, string]> = {
  ecole: ["viescolaire.utils.school", "Établissement"],
  competences: ["evaluations.competences.title", "Compétences"],
  presences: ["viescolaire.presences.title", "Présences"],
  diary: ["viescolaire.cdt.title", "Cahier de textes"],
  edt: ["viescolaire.edt.title", "Emploi du temps"],
  memento: ["viescolaire.memento.onglet.title", "Mémento élève"],
};

const SCHOOL_LABEL: Record<SchoolTabId, [string, string]> = {
  annee: ["viescolaire.tab.annee", "Année scolaire"],
  periodes: ["viescolaire.tab.periodes", "Périodes"],
  exclusions: ["viescolaire.tab.exclusions", "Périodes d'exclusion"],
  creneaux: ["viescolaire.tab.creneaux", "Plages horaires"],
  services: ["viescolaire.tab.services", "Services"],
  regroupements: ["viescolaire.tab.regroupements", "Regroupements, niveaux"],
  trombinoscope: ["viescolaire.tab.trombinoscope", "Trombinoscope"],
  initialisation: ["viescolaire.tab.initialisation", "Initialisation"],
};

/**
 * Onglets : liens de navigation (l'adresse porte l'onglet, on peut donc partager ou recharger la page).
 * `sub` : second niveau (pilules compactes), distinct des onglets de rubrique.
 */
const Tabs = ({ items, base, label, attr, sub }: { items: Array<{ id: string; text: string }>; base: string; label: string; attr: string; sub?: boolean }) => {
  const { pathname } = useLocation();
  return (
    <ul className={`nav nav-tabs vsco-tabs${sub ? " vsco-subtabs" : ""} mb-16`} role="tablist" aria-label={label}>
      {items.map((x) => {
        const active = pathname === `${base}${x.id}` || pathname.startsWith(`${base}${x.id}/`);
        return (
          <li key={x.id} className="nav-item" role="presentation">
            <NavLink to={`${base}${x.id}`} role="tab" aria-selected={active} className={`nav-link${active ? " active" : ""}`} {...{ [attr]: x.id }}>
              {x.text}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
};

const School = ({ tabs }: { tabs: SchoolTabId[] }) => {
  const { t } = useTranslation("viescolaire");
  const { tab } = useParams();
  const fallback = defaultSchoolTab(tabs);
  if (!tabs.includes(tab as SchoolTabId)) return fallback ? <Navigate to={`/ecole/${fallback}`} replace /> : null;
  const current = tab as SchoolTabId;
  return (
    <div data-vsco-section="ecole">
      <HintText id="tab.ecole" />
      <Tabs
        items={tabs.map((id) => ({ id, text: t(SCHOOL_LABEL[id][0], { defaultValue: SCHOOL_LABEL[id][1] }) }))}
        base="/ecole/"
        label={t("viescolaire.utils.school", { defaultValue: "Établissement" })}
        attr="data-vsco-school-tab"
        sub
      />
      <div data-vsco-panel={current}>
        <HintText id={`school.${current}`} />
        {current === "annee" ? <SchoolYear /> : current === "creneaux" ? <TimeSlots /> : current === "periodes" ? <Periods /> : current === "exclusions" ? <Exclusions /> : current === "regroupements" ? <Groupings /> : current === "services" ? <Services /> : current === "trombinoscope" ? <Trombinoscope /> : current === "initialisation" ? <StructureInit /> : <Placeholder id={current} />}
      </div>
    </div>
  );
};

const Section = ({ sections, canInitEdt }: { sections: SectionId[]; canInitEdt: boolean }) => {
  const { section } = useParams();
  const id = sections.find((s) => s === section);
  if (!id) return <Navigate to="/ecole" replace />;
  return (
    <div data-vsco-section={id}>
      <HintText id={`tab.${id}`} />
      {id === "memento" ? <Memento /> : id === "edt" ? <EdtSettings canInit={canInitEdt} /> : id === "diary" ? <CdtSettings /> : id === "presences" ? <PresencesSettings /> : id === "competences" ? <CompetencesSettings /> : <Placeholder id={id} />}
    </div>
  );
};

const App = () => {
  const { t } = useTranslation("viescolaire");
  useEffect(() => installTabStyle(), []);
  const me = useMe();
  const ctx = useMemo(() => contextOf(me.data), [me.data]);
  // Mémento élève : proposé aux enseignants et personnels (le serveur tranche, `GET /memento/access`).
  const mementoAccess = useQuery({ queryKey: ["memento-access"], staleTime: Infinity, queryFn: () => mementoService.access().catch(() => false) });
  const sections = useMemo(() => visibleSections({ ...ctx, memento: !!mementoAccess.data }), [ctx, mementoAccess.data]);
  const schoolTabs = useMemo(() => visibleSchoolTabs(ctx), [ctx]);
  // Super-administrateur : aucun établissement n'est « rattaché » à son compte, on lui propose tous ceux de la plateforme.
  const allStructures = useQuery({
    queryKey: ["all-structures"],
    enabled: !!me.data?.superAdmin,
    staleTime: Infinity,
    queryFn: () => http().get<Array<{ id: string; name: string; UAI?: string }>>("/directory/structure/admin/list"),
  });
  const structures = useMemo<Structure[]>(() => {
    if (me.data?.superAdmin && allStructures.data?.length) return allStructures.data.map((s) => ({ id: s.id, name: s.name + (s.UAI ? ` (${s.UAI})` : "") }));
    return (me.data?.structureIds ?? []).map((id, i) => ({ id, name: me.data?.structureNames[i] ?? id }));
  }, [me.data, allStructures.data]);
  const pickOne = !me.data?.superAdmin; // un super-administrateur choisit lui-même (la première de 500 serait arbitraire)
  // `?structure=<id>` (lien depuis une autre application, ex. le planificateur) présélectionne l'établissement.
  const [structureId, setStructureId] = useState<string>(() => new URLSearchParams(window.location.search).get("structure") ?? "");
  useEffect(() => {
    if (!structures.length) return;
    const known = structures.some((s) => s.id === structureId);
    if (structureId && !known && !(me.data?.superAdmin && allStructures.isLoading)) setStructureId(pickOne ? structures[0].id : "");
    else if (pickOne && !structureId) setStructureId(structures[0].id);
  }, [structures, structureId, pickOne, me.data?.superAdmin, allStructures.isLoading]);
  const structure = structures.find((s) => s.id === structureId) ?? (pickOne ? structures[0] : undefined);

  return (
    <Layout>
      <AppHeader>
        <h1 className="h2" data-vsco-title>
          {t("viescolaire.param", { defaultValue: "Paramétrages" })}
        </h1>
      </AppHeader>
      {me.isLoading && <p>{t("viescolaire.loading", { defaultValue: "Chargement…" })}</p>}
      {(me.isLoading || allStructures.isLoading) && <p>{t("viescolaire.loading", { defaultValue: "Chargement…" })}</p>}
      {me.data && structures.length > 1 && (
        <div className="mb-16" style={{ maxWidth: 520 }}>
          <SearchableSelect
            id="vsco-structure"
            label={t("viescolaire.structure", { defaultValue: "Établissement" })}
            value={structure?.id ?? ""}
            onChange={setStructureId}
            options={structures.map((s) => ({ value: s.id, label: s.name }))}
            placeholder={t("viescolaire.structure.choose", { defaultValue: "Choisir un établissement" })}
            hint={t("viescolaire.structure.hint", { defaultValue: "Saisissez une partie du nom ou le numéro UAI pour réduire la liste. Exemple : « Mendès » ou « 0291104T »." })}
          />
        </div>
      )}
      {me.data && !structure && structures.length > 1 && <p className="text-muted">{t("viescolaire.structure.pick", { defaultValue: "Choisissez un établissement pour afficher ses paramétrages." })}</p>}
      {me.data && !structure && structures.length <= 1 && !allStructures.isLoading && <p className="text-muted">{t("viescolaire.no.structure", { defaultValue: "Aucun établissement rattaché à ce compte." })}</p>}
      {structure && (
        <StructureContext.Provider value={structure}>
          <HashRouter>
            <Tabs
              items={sections.map((id) => ({ id, text: t(SECTION_LABEL[id][0], { defaultValue: SECTION_LABEL[id][1] }) }))}
              base="/"
              label={t("viescolaire.param", { defaultValue: "Paramétrages" })}
              attr="data-vsco-tab"
            />
            <Routes>
              <Route path="/" element={<Navigate to="/ecole" replace />} />
              <Route path="/ecole/:tab?" element={<School tabs={schoolTabs} />} />
              <Route path="/:section" element={<Section sections={sections} canInitEdt={hasWorkflow(me.data?.actions, "viesco.setting.initalisation.data") || hasWorkflow(me.data?.actions, "fr.cgi.edt.controllers.InitController|initPeriod")} />} />
            </Routes>
          </HashRouter>
        </StructureContext.Provider>
      )}
    </Layout>
  );
};

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Providers>
        <I18nextProvider i18n={i18n}>
          <EdificeThemeProvider>
            <App />
          </EdificeThemeProvider>
        </I18nextProvider>
      </Providers>
    </StrictMode>,
  );
}
