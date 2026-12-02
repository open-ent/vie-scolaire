/**
 * Onglet sélectionné d'une autre couleur que les autres : la couleur principale du thème (celle des boutons
 * principaux, ex. vert pour l'établissement du premier degré, une autre teinte pour le second degré) en fond, texte
 * blanc. Le thème n'expose pas cette couleur en variable : on la relève sur un bouton principal invisible, puis on la
 * pose dans `--vsco-tab-active`. Les listes d'onglets portent la classe `vsco-tabs`.
 */
const STYLE_ID = "vsco-tabs-style";
const FALLBACK = "#1a7a38";

export const installTabStyle = (): void => {
  if (typeof document === "undefined") return;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
.vsco-tabs { row-gap: 4px; }
.vsco-tabs .nav-link { white-space: nowrap; }
.vsco-tabs .nav-link.active,
.vsco-tabs .nav-link[aria-selected="true"] {
  background-color: var(--vsco-tab-active, ${FALLBACK});
  border-color: var(--vsco-tab-active, ${FALLBACK});
  color: #fff !important;
  font-weight: 600;
}
.vsco-tabs .nav-link:not(.active):not([aria-selected="true"]):hover { background-color: rgba(0, 0, 0, 0.06); }
/* second niveau : pilules compactes dans un bandeau gris, sur une ligne tant que la largeur le permet */
.vsco-subtabs {
  display: inline-flex; flex-wrap: wrap; gap: 4px; max-width: 100%;
  padding: 4px; border: 0; border-radius: 10px; background: #f1f3f5;
}
.vsco-subtabs .nav-item { margin: 0; }
.vsco-subtabs .nav-link {
  margin: 0; border: 0; border-radius: 8px; padding: 6px 14px; line-height: 1.4;
  color: #3d4852; background: transparent; font-size: 15px;
}
.vsco-subtabs .nav-link.active,
.vsco-subtabs .nav-link[aria-selected="true"] { box-shadow: 0 1px 2px rgba(0, 0, 0, .12); }
.vsco-subtabs .nav-link:not(.active):not([aria-selected="true"]):hover { background-color: #fff; }
/* encarts d'explication : discrets, ils accompagnent le réglage sans le concurrencer */
.vsco-hint.alert {
  border: 0; border-left: 3px solid var(--vsco-tab-active, ${FALLBACK}); border-radius: 6px;
  background: #f7f9fb; color: #3d4852; font-size: 15px; line-height: 1.5;
}
.vsco-hint.alert::before { display: none; }
`;
    document.head.appendChild(style);
  }
  // Le thème se charge après le démarrage de l'application : on réessaie jusqu'à obtenir sa couleur (5 s au plus).
  let tries = 0;
  const readThemeColor = () => {
    const probe = document.createElement("button");
    probe.className = "btn btn-filled btn-primary btn-md";
    probe.setAttribute("aria-hidden", "true");
    probe.tabIndex = -1;
    probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
    // Dans la racine de l'application : le thème s'applique à ce conteneur, pas à `body`.
    (document.getElementById("root") ?? document.body).appendChild(probe);
    const bg = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const valid = !!bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== "rgb(255, 255, 255)";
    if (valid) document.documentElement.style.setProperty("--vsco-tab-active", bg);
    else if (++tries < 10) window.setTimeout(readThemeColor, 500);
  };
  readThemeColor();
};
