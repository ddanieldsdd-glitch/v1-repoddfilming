/** Cómo se ve la parte izquierda de una píldora de enlace. */
export const LINK_STYLES = [
  { id: "logo_image", es: "Logo sobre imagen oscurecida", image: true, logo: true },
  { id: "logo", es: "Solo logo, con texto", image: false, logo: true },
  { id: "image", es: "Solo imagen, con texto", image: true, logo: false },
  { id: "logo_only", es: "Solo logo, sin texto", image: false, logo: true },
  { id: "text", es: "Sin imagen ni logo", image: false, logo: false },
];

export const DEFAULT_LINK_STYLE = "logo_image";

const find = (id) => LINK_STYLES.find((s) => s.id === id);

/** Estilo efectivo: el del enlace → el general de la web → el de fábrica. */
export function getLinkStyle(style, siteStyle) {
  return find(style) || find(siteStyle) || find(DEFAULT_LINK_STYLE);
}

/**
 * Qué pintar en la píldora. `name` es el nombre de la plataforma, que hace de logo
 * mientras no haya uno subido. Si falta todo lo que pide el estilo, queda un icono.
 */
export function resolveLinkVisual({ style, siteStyle, image = "", logo = "", name = "" }) {
  const s = getLinkStyle(style, siteStyle);
  const out = {
    style: s.id,
    image: s.image ? image : "",
    logo: s.logo ? logo : "",
    name: s.logo && !logo ? name : "",
  };
  const hasMark = Boolean(out.logo || out.name);
  return {
    ...out,
    hasMark,
    hideLabel: s.id === "logo_only" && hasMark,
    icon: s.id !== "text" && !hasMark && !out.image,
  };
}

/** Texto de un enlace de visionado / ficha / web. Nombra la plataforma solo si no se ve ya en el logo. */
export function watchLinkLabel(link, hasMark, lang = "es") {
  const es = lang === "es";
  const name = hasMark ? "" : link.platform?.name || "";
  if (link.role === "watch") {
    if (name) return es ? `Ver en ${name}` : `Watch on ${name}`;
    return es ? "Ver proyecto" : "Watch";
  }
  if (link.role === "info") return name || (es ? "Ficha" : "Credits");
  return es ? "Web del proyecto" : "Project site";
}
