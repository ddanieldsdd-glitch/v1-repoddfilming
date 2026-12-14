import { safeHref } from "./safeUrl";

export const emptyCollaborator = () => ({ name: "", logo: "", url: "", invert: true });

/** Productoras colaboradoras listas para el footer: necesitan nombre o logo. */
export function getCollaborators(site = {}) {
  return (Array.isArray(site.collaborators) ? site.collaborators : [])
    .map((c) => ({
      name: String(c?.name || "").trim(),
      logo: safeHref(c?.logo) || "",
      href: safeHref(c?.url) || "",
      // Por defecto el logo se pinta en blanco para que encaje en el fondo negro.
      invert: c?.invert !== false,
    }))
    .filter((c) => c.name || c.logo);
}
