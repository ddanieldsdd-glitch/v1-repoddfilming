/**
 * Idioma según la dirección: "/…" en español y "/en/…" en inglés, para que
 * Google tenga una página propia en cada idioma. El router usa "/en" como
 * basename, así que los enlaces internos se escriben siempre sin prefijo.
 */
const KEY = "ddp_lang";

export const splitLocale = (pathname) =>
  /^\/en(\/|$)/.test(pathname)
    ? { lang: "en", path: pathname.slice(3) || "/" }
    : { lang: "es", path: pathname || "/" };

export const localizedPath = (path, lang) => (lang === "en" ? `/en${path === "/" ? "" : path}` : path);

const store = (lang) => {
  try { localStorage.setItem(KEY, lang); } catch { /* almacenamiento bloqueado */ }
};

const moveTo = (lang) => {
  const { pathname, search, hash } = window.location;
  window.history.replaceState(window.history.state, "", localizedPath(splitLocale(pathname).path, lang) + search + hash);
};

let current = typeof window === "undefined" ? "es" : splitLocale(window.location.pathname).lang;

if (typeof window !== "undefined") {
  // Quien ya eligió inglés y vuelve a entrar por la portada sigue en inglés.
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* almacenamiento bloqueado */ }
  if (window.location.pathname === "/" && saved === "en") {
    current = "en";
    moveTo("en");
  }
  // «Atrás» tras cambiar de idioma: misma página, en el idioma actual. Va antes que el router.
  window.addEventListener("popstate", () => {
    if (splitLocale(window.location.pathname).lang !== current) moveTo(current);
  });
}

export const getLang = () => current;

export const setLang = (lang) => {
  if (lang === current) return;
  current = lang;
  store(lang);
  moveTo(lang);
  window.dispatchEvent(new CustomEvent("ddp-lang-change", { detail: lang }));
  // El router relee la dirección a la vez que cambia el idioma.
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
};
