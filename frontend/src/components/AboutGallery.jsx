import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { optimizeCloudinaryUrl, IMG } from "../lib/cloudinary";
import { PORTRAIT_ASPECT } from "../lib/aboutGallery";
import { cropImageStyle } from "../lib/crop";

const SLIDE_MS = 6000;
const FADE_MS = 1600;
const SWIPE_PX = 40;

/** Foto dentro del marco vertical: con su encuadre del admin o, si no tiene, centrada. */
const PortraitPhoto = ({ item, eager, onLoad }) => {
  // Con recorte se amplía la imagen: se pide más grande para que no pierda nitidez.
  const width = item.crop ? Math.min(2800, Math.round(IMG.about / item.crop.w)) : IMG.about;
  return (
    <img
      src={optimizeCloudinaryUrl(item.url, { width, quality: "good" })}
      alt={item.projectTitle || item.caption || ""}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={onLoad}
      onError={onLoad}
      className={item.crop ? "" : "absolute inset-0 h-full w-full object-cover"}
      style={item.crop ? cropImageStyle(item.crop) : undefined}
    />
  );
};

/**
 * Galería de «Sobre mí»: marco vertical fijo y fundido entre fotos. Las fotos pasan solas hasta que el visitante
 * toma el control (desliza o pulsa una raya); desde ahí solo se mueven con él. El pase se
 * detiene con el ratón o el foco encima, y no arranca si el sistema pide menos movimiento.
 */
export function AboutGallery({ items, lang, fallbackCaption, onOpen, paused = false }) {
  const [auto, setAuto] = useState(true);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [loaded, setLoaded] = useState({});
  // La segunda foto y las siguientes se piden cuando la primera ya está en pantalla.
  const [rest, setRest] = useState(false);
  const count = items.length;
  const active = count ? index % count : 0;
  const current = items[active];
  const es = lang === "es";

  useEffect(() => {
    if (loaded[items[0]?.url]) setRest(true);
  }, [loaded, items]);

  // La foto saliente se queda entera debajo mientras la nueva aparece: el fundido no pasa por negro.
  const [pair, setPair] = useState({ active, previous: -1 });
  if (pair.active !== active) setPair({ active, previous: pair.active });
  const previous = pair.active !== active ? pair.active : pair.previous;

  const swipe = useRef(null);
  const swiped = useRef(false);
  const onPointerDown = (e) => {
    swiped.current = false;
    swipe.current = e.button > 0 ? null : e.clientX;
  };
  const onPointerMove = (e) => {
    if (swipe.current === null || count < 2) return;
    const dx = e.clientX - swipe.current;
    if (Math.abs(dx) < SWIPE_PX) return;
    swipe.current = null;
    swiped.current = true; // al soltar no se abre la foto
    setAuto(false);
    setIndex((active + (dx < 0 ? 1 : count - 1)) % count);
  };
  const endSwipe = () => { swipe.current = null; };

  if (!current) return null;

  const next = items[(active + 1) % count];
  // Sin la siguiente foto cargada no se avanza: nunca se pasa a un marco vacío.
  const waiting = paused || held || !loaded[current.url] || !loaded[next.url];

  return (
    <figure
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        data-testid="about-photo"
        role="group"
        aria-roledescription="carousel"
        aria-label={es ? "Fotos de Dani Díaz" : "Photos of Dani Díaz"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
        onPointerLeave={endSwipe}
        style={{ aspectRatio: PORTRAIT_ASPECT }}
        className="relative touch-pan-y select-none overflow-hidden rounded-[0.375rem] bg-neutral-950 md:rounded-[0.5rem]"
      >
        {items.map((item, i) => {
          const on = i === active;
          return (
            <button
              key={`${item.url}-${i}`}
              type="button"
              onClick={() => !swiped.current && onOpen(i)}
              tabIndex={on ? 0 : -1}
              aria-hidden={!on}
              aria-label={es ? "Ampliar foto" : "Expand photo"}
              className={`absolute inset-0 block h-full w-full outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-white/60 ${on ? "" : "pointer-events-none"}`}
              style={{
                opacity: on || i === previous ? 1 : 0,
                zIndex: on ? 2 : i === previous ? 1 : 0,
                transition: on ? `opacity ${FADE_MS}ms cubic-bezier(0.45, 0, 0.25, 1)` : "none",
              }}
            >
              {(i === 0 || rest) && (
                <PortraitPhoto
                  item={item}
                  eager
                  onLoad={() => setLoaded((l) => (l[item.url] ? l : { ...l, [item.url]: true }))}
                />
              )}
            </button>
          );
        })}
      </div>

      {count > 1 && (
        <div className="mt-3 flex gap-2" role="group" aria-label={es ? "Fotos" : "Photos"}>
          {items.map((item, i) => (
            <button
              key={`${item.url}-${i}`}
              type="button"
              aria-current={i === active}
              aria-label={item.projectTitle || item.caption || `${es ? "Foto" : "Photo"} ${i + 1}`}
              onClick={() => {
                setAuto(false);
                setIndex(i);
              }}
              className="group flex-1 py-2.5 outline-none"
            >
              <span className="block h-px w-full overflow-hidden bg-white/20 transition-colors group-hover:bg-white/45 group-focus-visible:bg-white">
                {i === active && (
                  <span
                    key={active}
                    onAnimationEnd={() => setIndex((active + 1) % count)}
                    style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: waiting ? "paused" : "running" }}
                    className={`block h-full w-full origin-left bg-white/90 ${auto ? "about-progress" : ""}`}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Los pies comparten celda: el hueco es el del más alto y la página no salta. */}
      <figcaption className={`grid ${count > 1 ? "mt-1.5" : "mt-4"}`}>
        {items.map((item, i) => (
          <div
            key={`${item.url}-${i}`}
            aria-hidden={i !== active}
            className={`col-start-1 row-start-1 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 transition-[opacity,visibility] duration-700 ${
              i === active ? "visible opacity-100" : "invisible opacity-0"
            }`}
          >
            {item.projectTitle ? (
              <Link
                to={`/project/${item.projectSlug}`}
                className="text-[11px] font-medium tracking-[0.22em] uppercase text-white/80 transition-colors hover:text-white"
              >
                {item.projectTitle} ↗
              </Link>
            ) : (
              !item.caption && (
                <span className="text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">{fallbackCaption}</span>
              )
            )}
            {item.caption && <span className="text-[13px] leading-relaxed text-neutral-400">{item.caption}</span>}
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
