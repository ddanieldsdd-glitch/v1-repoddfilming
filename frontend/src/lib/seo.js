import defaultContent from "../data/content.json";
import SEO from "../data/seo.json";
import { tr } from "./i18n";
import { localizedPath } from "./locale";
import { getActiveCategories } from "./contentStore";
import { getHomeShareImage, getProjectShareImage } from "./ogShare";
import { hasProjectWatchPage } from "./videoSeo";

const BASE_URL = "https://ddanidiaz.com";

export const DEFAULT_META = defaultContent.site?.meta_description || {
  es: "Dani Díaz, Director de Fotografía entre Sevilla y Barcelona. Formado en la ESCAC. Ficción, documental, publicidad y videoclips.",
  en: "Dani Díaz, Cinematographer based between Seville and Barcelona. ESCAC-trained. Fiction, documentary, commercials and music videos.",
};

/** Descripción del sitio para Google (prioriza admin → default). */
export function getSiteDescription(content, lang) {
  return (
    tr(content?.site?.meta_description, lang) ||
    tr(DEFAULT_META, lang) ||
    ""
  );
}

/** Rellena una plantilla de data/seo.json (las mismas que usa el servidor). */
const fill = (lang, key, content, vars = {}) => {
  const values = {
    name: content?.site?.name || "Dani Díaz",
    job: tr(content?.site?.title, lang).trim() || SEO[lang].job,
    ...vars,
  };
  return SEO[lang][key].replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");
};

/** Texto seguido y sin cortes de palabra, para la descripción. */
export const toDescription = (text, max = 300) => {
  const flat = String(text || "").replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
};

export const getAlternates = (pathname) => ({
  es: `${BASE_URL}${pathname}`,
  en: `${BASE_URL}${localizedPath(pathname, "en")}`,
});

/** Meta por ruta para SeoHead. `pathname` va sin el prefijo de idioma. */
export function getPageSeo(pathname, content, lang) {
  const f = (key, vars) => fill(lang, key, content, vars);
  const page = (title, description, extra = {}) => ({
    title,
    description,
    canonical: getAlternates(pathname)[lang],
    ogType: "website",
    image: getHomeShareImage(content),
    imageAlt: f("logo_alt"),
    ...extra,
  });

  const project = (content.projects || []).find((p) => p.slug === pathname.match(/^\/project\/([^/]+)/)?.[1]);
  if (project) {
    const type = tr(project.type, lang).trim();
    const title = f(type ? "project" : "project_untyped", { title: project.title, type });
    return page(title, toDescription(tr(project.synopsis, lang)) || f("project_desc", { title: project.title }), {
      ogType: hasProjectWatchPage(project) ? "video.other" : "article",
      image: getProjectShareImage(project),
      imageAlt: title,
    });
  }

  const category = getActiveCategories(content.projects || []).find((c) => c.id === pathname.match(/^\/work\/([^/]+)/)?.[1]);
  if (category) {
    const list = content.projects.filter((p) => p.category === category.id && p.published !== false).map((p) => p.title).join(", ");
    return page(f("category", { category: category[lang] }), f("category_desc", { category: category[lang], list }));
  }

  if (pathname.startsWith("/work")) return page(f("work"), f("work_desc"));
  if (pathname === "/about") return page(f("about"), toDescription(tr(content?.site?.about_short, lang)) || getSiteDescription(content, lang));
  if (pathname === "/contact") return page(f("contact"), f("contact_desc"));
  if (pathname === "/showreel") return page(f("showreel"), f("showreel_desc"), { ogType: "video.other" });
  return page(f("home"), getSiteDescription(content, lang));
}
