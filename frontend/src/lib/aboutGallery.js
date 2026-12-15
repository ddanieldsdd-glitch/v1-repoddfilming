import { tr } from "./i18n";
import { safeHref } from "./safeUrl";

/**
 * Fotos de «Sobre mí». Cada una puede ir ligada a un proyecto y llevar pie propio.
 * Sin galería se usa la foto única antigua (about_image + about_photo_caption).
 */
export function getAboutGalleryItems(site = {}) {
  const gallery = Array.isArray(site.about_gallery) ? site.about_gallery : [];
  if (gallery.length) return gallery;
  return site.about_image
    ? [{ url: site.about_image, project_slug: "", caption: { es: site.about_photo_caption || "", en: site.about_photo_caption || "" } }]
    : [];
}

/** Lista lista para pintar: URL segura, proyecto enlazado (si está publicado) y pie en el idioma. */
export function getAboutGallery(content, lang = "es") {
  const projects = (content?.projects || []).filter((p) => p.published !== false);
  return getAboutGalleryItems(content?.site)
    .map((item) => {
      const url = safeHref(item?.url);
      const project = item?.project_slug ? projects.find((p) => p.slug === item.project_slug) : null;
      return {
        url,
        caption: tr(item?.caption, lang).trim(),
        projectTitle: project?.title || "",
        projectSlug: project?.slug || "",
      };
    })
    .filter((item) => item.url);
}
