import { CATEGORIES } from "../../../lib/contentStore";

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.es || id || "";

const SCOPES = {
  "project-create": (name) => `Antes de añadir ${name || "un proyecto"}`,
  project: (name) => `${name || "Un proyecto"}, antes de editarlo`,
  "project-delete": (name) => `${name || "Un proyecto"}, antes de eliminarlo`,
  site: () => "Sitio: textos, fotos y contacto",
  home: () => "Portada: orden y fotos",
  replace: () => "Todo el contenido",
};

/** Nombre legible de una copia. `projects` sirve para poner el título del proyecto. */
export const historyLabel = (item, projects = []) => {
  const name = item.extra?.title || projects.find((p) => p.id === item.extra?.projectId)?.title;
  return (SCOPES[item.scope] || (() => "Contenido"))(name && `«${name}»`);
};

/** Qué cambia al restaurarla: solo la parte que guarda esa copia. */
export const historyEffect = (scope) =>
  ({
    project: "Solo cambia ese proyecto.",
    "project-delete": "El proyecto vuelve a aparecer el primero de la lista.",
    site: "Solo cambian los datos de Sitio.",
    home: "Solo cambian el orden, las fotos y el showreel de la portada.",
  })[scope] || "Vuelve todo el contenido de ese momento: proyectos, portada y sitio.";
