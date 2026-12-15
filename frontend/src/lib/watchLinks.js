import { safeHref } from "./safeUrl";

/**
 * Plataformas reconocidas por la dirección del enlace. El logo oficial se sube
 * una vez en el admin (site.brand_logos, mismo sistema que cámaras y ópticas).
 */
export const PLATFORMS = [
  { id: "imdb", name: "IMDb", kind: "info", match: /(^|\.)imdb\.com$/ },
  { id: "letterboxd", name: "Letterboxd", kind: "info", match: /(^|\.)letterboxd\.com$|^boxd\.it$/ },
  { id: "filmaffinity", name: "FilmAffinity", kind: "info", match: /(^|\.)filmaffinity\.com$/ },
  { id: "filmin", name: "Filmin", kind: "watch", match: /(^|\.)filmin\.(es|pt|com)$/ },
  { id: "vimeo", name: "Vimeo", kind: "watch", match: /(^|\.)vimeo\.com$/ },
  { id: "youtube", name: "YouTube", kind: "watch", match: /(^|\.)(youtube\.com|youtu\.be)$/ },
  { id: "movistar", name: "Movistar Plus+", kind: "watch", match: /(^|\.)movistarplus\.es$/ },
  { id: "rtve", name: "RTVE Play", kind: "watch", match: /(^|\.)rtve\.es$/ },
  { id: "mubi", name: "MUBI", kind: "watch", match: /(^|\.)mubi\.com$/ },
  { id: "netflix", name: "Netflix", kind: "watch", match: /(^|\.)netflix\.com$/ },
  { id: "prime", name: "Prime Video", kind: "watch", match: /(^|\.)(primevideo\.com|amazon\.[a-z.]+)$/ },
  { id: "max", name: "Max", kind: "watch", match: /(^|\.)(max\.com|hbomax\.com)$/ },
  { id: "apple", name: "Apple TV", kind: "watch", match: /(^|\.)tv\.apple\.com$/ },
  { id: "flixole", name: "FlixOlé", kind: "watch", match: /(^|\.)flixole\.com$/ },
  { id: "atresplayer", name: "atresplayer", kind: "watch", match: /(^|\.)atresplayer\.com$/ },
  { id: "canalsur", name: "Canal Sur Más", kind: "watch", match: /(^|\.)canalsur(mas)?\.es$/ },
];

function hostOf(href) {
  try {
    return new URL(href).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

/** Plataforma a la que apunta un enlace, o null. */
export function detectPlatform(href) {
  const host = hostOf(href);
  if (!host) return null;
  return PLATFORMS.find((p) => p.match.test(host)) || null;
}

/** Imágenes automáticas de los enlaces: un fotograma distinto para cada uno. */
export function getAutoLinkImages(project = {}) {
  const stills = (Array.isArray(project.stills) ? project.stills : []).map(safeHref).filter(Boolean);
  const poster = safeHref(project.poster) || "";
  return {
    watch: stills[0] || poster,
    external: stills[1] || poster || stills[0] || "",
  };
}

/**
 * Enlaces de visionado y ficha, en orden:
 *  1. watch_link → plataforma de visionado
 *  2. external_link → IMDb / Letterboxd… o la web del proyecto; si es una plataforma
 *     de visionado y no hay watch_link, hace de visionado.
 * El aspecto de cada uno va en project.link_display.{watch,external}.
 */
export function getWatchLinks(project = {}) {
  const watch = safeHref(project.watch_link);
  const external = safeHref(project.external_link);
  const auto = getAutoLinkImages(project);
  const build = (slot, href, role) => {
    const display = project.link_display?.[slot] || {};
    return {
      role,
      href,
      platform: detectPlatform(href),
      host: hostOf(href),
      style: display.style || "",
      image: safeHref(display.image) || auto[slot],
      logo: safeHref(display.logo) || "",
    };
  };

  const out = [];
  if (watch) out.push(build("watch", watch, "watch"));
  if (external && external !== watch) out.push(build("external", external, externalRole(external, watch)));
  return out;
}

/** Papel del enlace de ficha: "watch", "info" o "site". */
export function externalRole(external, watch) {
  const platform = detectPlatform(external);
  if (!platform) return "site";
  return platform.kind === "watch" && !watch ? "watch" : platform.kind;
}
