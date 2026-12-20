import { safeHref } from "./safeUrl";
import { optimizeCloudinaryUrl } from "./cloudinary";
import { getAboutGalleryItems } from "./aboutGallery";

const stillsOf = (p) => (Array.isArray(p.stills) ? p.stills : []).map(safeHref).filter(Boolean);
const publishedOf = (projects) => (projects || []).filter((p) => p?.published !== false);

/** Si la foto es un still de un proyecto publicado, lleva su título para poder enlazarlo. */
const withProject = (url, published) => {
  const p = published.find((x) => stillsOf(x).includes(url) || safeHref(x.home_still) === url);
  return { url, projectTitle: p?.title || "", projectSlug: p?.slug || "" };
};

/** Fotos elegidas en el admin para Contacto (la foto única antigua cuenta como lista de una). */
export function getContactPhotos(site = {}) {
  const list = Array.isArray(site.contact_images) ? site.contact_images : [];
  return [...new Set([site.contact_image, ...list].map(safeHref).filter(Boolean))];
}

/**
 * Foto de Contacto: { url, projectTitle, projectSlug } o null. Con varias elegidas, a cada
 * `visit` le toca la siguiente. Sin ninguna, la de portada (o el primer still) del primer
 * proyecto que no repita una de «Sobre mí».
 */
export function getContactStill(site = {}, projects = [], visit = 0) {
  const published = publishedOf(projects);
  const chosen = getContactPhotos(site);
  const gallery = new Set(getAboutGalleryItems(site).map((g) => g?.url));
  const url =
    chosen[visit % chosen.length] ||
    published.flatMap((p) => [safeHref(p.home_still), ...stillsOf(p)]).find((u) => u && !gallery.has(u));
  return url ? withProject(url, published) : null;
}

/** Quita las franjas negras que lleva incrustadas un still (4:3, scope…). */
export const stillSrc = (url, width) =>
  optimizeCloudinaryUrl(
    url.includes("res.cloudinary.com/") ? url.replace(/\/upload\/(?=v\d+\/)/, "/upload/e_trim:15:black/") : url,
    { width, quality: "good" },
  );
