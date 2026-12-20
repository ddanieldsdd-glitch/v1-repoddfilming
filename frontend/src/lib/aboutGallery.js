import { tr } from "./i18n";
import { safeHref } from "./safeUrl";
import { homeCropFromPanZoom, normalizeCrop } from "./crop";

/** Marco de «Sobre mí»: vertical 2:3, como una foto de 35 mm en vertical. */
export const PORTRAIT_ASPECT = 2 / 3;

/** Una foto horizontal (o casi cuadrada) pierde demasiado en el marco: hay que encuadrarla. */
export const needsPortraitCrop = (w, h) => !!w && !!h && w / h > 0.85;

/** Ventana vertical 2:3 (fracciones 0–1) sobre una foto de w×h. zoom 1 = la más grande posible. */
export const portraitCrop = (panX, panY, zoom, w, h) =>
  homeCropFromPanZoom(panX, panY, zoom, PORTRAIT_ASPECT * (h / w), w, h);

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
        crop: item?.crop ? normalizeCrop(item.crop) : null,
        caption: tr(item?.caption, lang).trim(),
        projectTitle: project?.title || "",
        projectSlug: project?.slug || "",
      };
    })
    .filter((item) => item.url);
}
