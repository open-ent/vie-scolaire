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
.vsco-tabs .nav-link.active,
.vsco-tabs .nav-link[aria-selected="true"] {
  background-color: var(--vsco-tab-active, ${FALLBACK});
  border-color: var(--vsco-tab-active, ${FALLBACK});
  color: #fff !important;
  font-weight: 600;
}
.vsco-tabs .nav-link:not(.active):not([aria-selected="true"]):hover { background-color: rgba(0, 0, 0, 0.06); }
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
