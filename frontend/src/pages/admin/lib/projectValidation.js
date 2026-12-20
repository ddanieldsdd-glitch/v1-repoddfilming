const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const URL_RE = /^https?:\/\//i;
const RESERVED = new Set(["admin", "api", "work", "about", "contact", "showreel", "project"]);

export function validateProject(project, allProjects = []) {
  const errors = {};
  if (!String(project.title || "").trim()) errors.title = "El título es obligatorio";
  const slug = String(project.slug || "").trim();
  if (!slug) errors.slug = "El slug es obligatorio";
  else if (!SLUG_RE.test(slug)) errors.slug = "Usa solo minúsculas, números y guiones";
  else if (RESERVED.has(slug)) errors.slug = "Ese slug está reservado";
  else if (allProjects.some((item) => item.slug === slug && item.id !== project.id)) {
    errors.slug = "Ese slug ya está en uso";
  }
  const year = Number(project.year);
  if (project.year && (year < 1900 || year > 2100)) errors.year = "Año no válido";
  if (project.preview_url && !URL_RE.test(project.preview_url)) {
    errors.preview_url = "Introduce una URL válida";
  }
  if (project.external_link && !URL_RE.test(project.external_link)) {
    errors.external_link = "Introduce una URL válida";
  }
  if (project.watch_link && !URL_RE.test(project.watch_link)) {
    errors.watch_link = "Introduce una URL válida";
  }
  (Array.isArray(project.links) ? project.links : []).forEach((link, i) => {
    const label = String(link?.label || "").trim();
    const url = String(link?.url || "").trim();
    if (!label && !url) return; // fila vacía: se descarta al mostrarla
    if (!label) errors[`links.${i}.label`] = "Pon un nombre (revista, festival…)";
    if (!URL_RE.test(url)) errors[`links.${i}.url`] = "Introduce una URL que empiece por https://";
  });
  return errors;
}

export function validateSite(site = {}) {
  const errors = {};
  const email = site.social?.email;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Email no válido";
  const phone = site.social?.phone;
  if (phone && !/^\+?[0-9\s-]{6,}$/.test(phone)) errors.phone = "Teléfono no válido";
  (Array.isArray(site.brand_logos) ? site.brand_logos : []).forEach((b, i) => {
    const url = String(b?.logo || "").trim();
    if (url && !/^https?:\/\//i.test(url)) errors[`brand_logos.${i}.logo`] = "El logo debe ser un enlace https://";
  });
  (Array.isArray(site.news) ? site.news : []).forEach((n, i) => {
    const url = String(n?.url || "").trim();
    const title = String(n?.title?.es || "").trim();
    if (!url && !title) return; // fila vacía: no se pinta
    if (url && !/^https?:\/\//i.test(url)) errors[`news.${i}.url`] = "El enlace debe empezar por https://";
    if (!title) errors[`news.${i}.title`] = "Pon el titular o rellénalo desde el enlace: sin él no sale en la web";
  });
  (Array.isArray(site.collaborators) ? site.collaborators : []).forEach((c, i) => {
    const url = String(c?.url || "").trim();
    if (url && !/^https?:\/\//i.test(url)) errors[`collaborators.${i}.url`] = "La web debe empezar por https://";
  });
  return errors;
}

export { SLUG_RE };
