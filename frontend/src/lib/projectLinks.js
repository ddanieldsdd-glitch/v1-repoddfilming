import { safeHref } from "./safeUrl";

/** Tipos de enlace de un proyecto (prensa, festival, otro). */
export const LINK_TYPES = [
  { id: "press", es: "Prensa", en: "Press" },
  { id: "festival", es: "Festival", en: "Festival" },
  { id: "other", es: "Enlace", en: "Link" },
];

export const emptyProjectLink = () => ({ type: "press", label: "", url: "" });

export function linkTypeLabel(type, lang = "es") {
  const found = LINK_TYPES.find((t) => t.id === type) || LINK_TYPES[2];
  return found[lang] || found.es;
}

/** Misma página aunque cambien la barra final o el «www». */
export const sameLinkKey = (url) => String(url || "").trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");

/** Una noticia de «Sobre mí» como enlace de la ficha de su proyecto. */
const newsAsLink = (item) => ({
  type: item.kind === "award" || item.kind === "festival" ? "festival" : "press",
  label: String(item.source || "").trim() || item.title?.es,
  url: item.url,
  image: item.image,
});

/**
 * Enlaces listos para pintar: los del proyecto y las noticias de «Sobre mí» vinculadas a él
 * (sin repetir página). Solo los que tienen nombre y una URL http(s) válida.
 */
export function getProjectLinks(project, site) {
  const own = Array.isArray(project?.links) ? project.links : [];
  const seen = new Set(own.map((l) => sameLinkKey(l?.url)));
  const linked = (Array.isArray(site?.news) ? site.news : [])
    .filter((n) => n?.project_slug && n.project_slug === project?.slug && String(n.title?.es || "").trim() && !seen.has(sameLinkKey(n.url)))
    .map(newsAsLink);
  return [...own, ...linked]
    .map((link) => ({
      type: LINK_TYPES.some((t) => t.id === link?.type) ? link.type : "other",
      label: String(link?.label || "").trim(),
      href: safeHref(link?.url),
      image: safeHref(link?.image) || "",
      logo: safeHref(link?.logo) || "",
      style: link?.style || "",
    }))
    .filter((link) => link.label && link.href);
}

/** Nombre del sitio a partir de la URL, como pista visual (p. ej. "variety.com"). */
export function linkHost(href) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
