import { safeHref } from "./safeUrl";
import { tr } from "./i18n";

/** Tipos de novedad de la sección «News» de Sobre mí. */
export const NEWS_KINDS = [
  { id: "news", es: "Noticia", en: "News" },
  { id: "award", es: "Premio", en: "Award" },
  { id: "festival", es: "Festival", en: "Festival" },
  { id: "premiere", es: "Estreno", en: "Premiere" },
  { id: "shoot", es: "Rodaje", en: "Shoot" },
  { id: "interview", es: "Entrevista", en: "Interview" },
  { id: "review", es: "Crítica", en: "Review" },
  { id: "report", es: "Reportaje", en: "Feature" },
];

/** Formatos de la sección, elegibles en el admin. El primero es el de por defecto. */
export const NEWS_STYLES = [
  { id: "editorial", es: "Editorial", hint: "Solo texto" },
  { id: "featured", es: "Destacada", hint: "La primera, en grande" },
  { id: "grid", es: "Cuadrícula", hint: "Foto y titular" },
  { id: "photos", es: "Con fotos", hint: "Foto y texto, una por fila" },
  { id: "caption", es: "Imagen con pie", hint: "Fotos grandes y un pie discreto. Sin foto no salen" },
  { id: "images", es: "Solo imágenes", hint: "Sin ningún texto. Sin foto no salen" },
];
export const getNewsStyle = (id) => (NEWS_STYLES.find((s) => s.id === id) || NEWS_STYLES[0]).id;
/** Formatos que solo enseñan noticias con foto. */
export const isImageNews = (id) => id === "caption" || id === "images";

/** Cuántas noticias se ven de entrada y cuántas líneas de texto (0 = todo). */
export const NEWS_MAX_DEFAULT = 3;
export const toLimit = (value, fallback = 0) => {
  const n = value === null || value === "" ? NaN : Number(value);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

export const emptyNews = () => ({ url: "", title: { es: "", en: "" }, text: { es: "", en: "" }, source: "", kind: "news", year: "", image: "", project_slug: "" });

const inLang = (value, lang) => String(tr(value, lang) || tr(value, "es") || "").trim();

/** Un enlace de la ficha de un proyecto convertido en noticia, vinculada a ese proyecto. */
export const newsFromProjectLink = (project, link) => ({
  ...emptyNews(),
  url: link.url,
  title: { es: `${project.title} · ${String(link.label || "").trim()}`, en: "" },
  kind: link.type === "festival" ? "festival" : "news",
  image: link.image || "",
  project_slug: project.slug,
});

/**
 * Novedades listas para pintar: basta con el titular; enlace, texto y foto son opcionales.
 * Sin enlace propio, una noticia vinculada lleva a la ficha de su proyecto.
 */
export function getNews(site, lang = "es", projects = []) {
  return (Array.isArray(site?.news) ? site.news : [])
    .map((item) => {
      const kind = NEWS_KINDS.find((k) => k.id === item?.kind);
      return {
        href:
          safeHref(item?.url) ||
          (projects.some((p) => p?.slug === item?.project_slug && p.published !== false) ? `/project/${item.project_slug}` : ""),
        title: inLang(item?.title, lang),
        text: inLang(item?.text, lang),
        source: String(item?.source || "").trim(),
        kind: kind ? tr(kind, lang) : "",
        year: String(item?.year || "").trim(),
        image: safeHref(item?.image),
      };
    })
    .filter((item) => item.title);
}
