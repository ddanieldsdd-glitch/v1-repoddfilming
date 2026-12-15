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

/** Enlaces listos para pintar: solo los que tienen nombre y una URL http(s) válida. */
export function getProjectLinks(project) {
  return (Array.isArray(project?.links) ? project.links : [])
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
