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

/**
 * Enlaces del bloque «Dónde verla», en orden:
 *  1. watch_link → «Ver en {plataforma}» (destacado)
 *  2. external_link → IMDb / Letterboxd… si se reconoce; si es una plataforma de
 *     visionado y no hay watch_link, pasa a ser el de visionado; si no, «Web del proyecto».
 */
export function getWatchLinks(project = {}) {
  const out = [];
  const watch = safeHref(project.watch_link);
  const external = safeHref(project.external_link);
  const extPlatform = external ? detectPlatform(external) : null;

  if (watch) {
    out.push({ role: "watch", href: watch, platform: detectPlatform(watch), host: hostOf(watch) });
  } else if (external && extPlatform?.kind === "watch") {
    out.push({ role: "watch", href: external, platform: extPlatform, host: hostOf(external) });
  }
  if (external && external !== watch && !(extPlatform?.kind === "watch" && !watch)) {
    out.push({
      role: extPlatform ? "info" : "site",
      href: external,
      platform: extPlatform,
      host: hostOf(external),
    });
  }
  return out;
}
