import { safeHref } from "./safeUrl";
import { getAboutGalleryItems } from "./aboutGallery";

/**
 * Fotos de Contacto, elegidas aparte de las de «Sobre mí» (nunca se comparten).
 * contact_images (varias) → contact_image (antigua, una) → un still de un proyecto publicado.
 */
export function getContactImages(site = {}, projects = []) {
  const list = (Array.isArray(site.contact_images) ? site.contact_images : []).map(safeHref).filter(Boolean);
  if (list.length) return list;
  const single = safeHref(site.contact_image);
  if (single) return [single];
  const about = new Set(getAboutGalleryItems(site).map((g) => g?.url));
  const still = projects
    .filter((p) => p?.published !== false)
    .flatMap((p) => (Array.isArray(p.stills) ? p.stills : []))
    .map(safeHref)
    .find((u) => u && !about.has(u));
  return still ? [still] : [];
}
