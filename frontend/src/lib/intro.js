import { useEffect } from "react";
import { whenHomeHeroReady } from "./videoStore";

/** Pantallas de carga del inicio, elegibles en el admin. El primero es el de por defecto. */
export const INTRO_STYLES = [
  { id: "logo", es: "Logo", hint: "Tu logo en el centro, que sube a la cabecera" },
  { id: "curtain", es: "Apertura", hint: "Una línea fina que se abre y descubre el reel" },
  { id: "none", es: "Sin pantalla", hint: "Como antes: la imagen fija y luego el vídeo" },
];
export const getIntroStyle = (id) => (INTRO_STYLES.find((s) => s.id === id) || INTRO_STYLES[0]).id;

/** Guarda el aspecto para la próxima visita: index.html lo lee antes de que arranque la web. */
export function rememberIntro(content) {
  try {
    localStorage.setItem("ddp_intro", `${getIntroStyle(content?.site?.intro_style)}|${content?.site_updated_at || content?.updated_at || ""}`);
  } catch { /* almacenamiento bloqueado: se usa el del servidor */ }
}

const MIN_MS = { logo: 1100, curtain: 1700 }; // que se llegue a ver aunque todo cargue al instante
const MAX_MS = 6000; // con mala conexión se entra igual, con la imagen fija del reel
const SETTLE_MS = 450; // el vídeo termina de aparecer sobre la imagen fija antes de descubrirlo
const EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
const byId = (id) => document.getElementById(id);
const fill = "forwards";

const fadeOut = () => {
  byId("intro").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill });
  return 500;
};

/** El logo centrado viaja hasta el de la cabecera mientras se aclara el fondo. */
function logoOut() {
  const logo = byId("intro-logo");
  const target = document.querySelector('[data-testid="nav-logo"] svg');
  if (!target) return fadeOut();
  const from = logo.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const opacity = getComputedStyle(logo).opacity;
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  logo.style.animation = "none";
  logo.animate(
    [
      { transform: "none", opacity },
      { opacity: 1, offset: 0.25 },
      { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})`, opacity: 1 },
    ],
    { duration: 1000, easing: EASE, fill },
  );
  byId("intro-bg").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: "ease-in-out", fill });
  return 1000;
}

/** La línea cruza la pantalla y se abre en dos, como un encuadre, hasta descubrir el reel. */
function curtainOut(root) {
  const line = byId("intro-line");
  const { opacity, transform } = getComputedStyle(line);
  line.style.animation = "none";
  line.animate([{ transform, opacity }, { transform: "scaleX(1)", opacity: 0.65 }], { duration: 650, easing: EASE, fill });
  line.animate([{ visibility: "visible" }, { visibility: "hidden" }], { delay: 650, duration: 1, fill });
  root.classList.add("intro-open"); // las dos mitades llevan su filo, tapado por la línea hasta que se separan
  const open = { delay: 650, duration: 1250, easing: "cubic-bezier(0.76, 0, 0.18, 1)", fill };
  byId("intro-top").animate([{ transform: "none" }, { transform: "translateY(-101%)" }], open);
  byId("intro-bottom").animate([{ transform: "none" }, { transform: "translateY(101%)" }], open);
  return 1900;
}

/** Pantalla de carga del inicio (está en public/index.html): espera al reel y la cierra. */
export function useIntro(hasReel) {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("intro")) return undefined;
    const style = root.dataset.intro === "curtain" ? "curtain" : "logo";
    const done = () => root.classList.remove("intro", "intro-open");
    let timer;
    let leaving = false;
    let opening = false;
    const leave = (settle = 0) => {
      if (leaving) return;
      leaving = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        opening = true;
        const intro = byId("intro");
        if (!intro?.animate) return done();
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const ms = still ? fadeOut() : style === "curtain" ? curtainOut(root) : logoOut();
        timer = setTimeout(done, ms + 30);
        return undefined;
      }, Math.max(settle, MIN_MS[style] - performance.now()));
    };
    timer = setTimeout(leave, Math.max(0, MAX_MS - performance.now()));
    const stop = hasReel ? whenHomeHeroReady(() => leave(SETTLE_MS)) : undefined;
    if (!hasReel) leave();
    return () => {
      stop?.();
      clearTimeout(timer);
      if (opening) done();
    };
  }, [hasReel]);
}
