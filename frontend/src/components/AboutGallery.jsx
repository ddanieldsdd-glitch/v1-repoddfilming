import { useState } from "react";
import { Link } from "react-router-dom";
import { optimizeCloudinaryUrl, IMG } from "../lib/cloudinary";

/**
 * Galería de «Sobre mí»: la foto se ve entera con su proporción real (sin
 * recortes) y queda fija mientras el texto avanza. Las miniaturas cambian de foto
 * y el pie cuenta de qué proyecto es.
 */
export function AboutGallery({ items, lang, fallbackCaption, onOpen }) {
  const [index, setIndex] = useState(0);
  const count = items.length;
  const current = items[Math.min(index, count - 1)];
  if (!current) return null;
  const es = lang === "es";

  return (
    <figure className="flex flex-col">
      <button
        type="button"
        onClick={() => onOpen(index)}
        className="group relative block self-start max-w-full cursor-zoom-in overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950 outline-none focus-visible:ring-1 focus-visible:ring-white/50"
        aria-label={es ? "Ampliar foto" : "Expand photo"}
      >
        <img
          key={current.url}
          src={optimizeCloudinaryUrl(current.url, { width: IMG.about })}
          alt={current.projectTitle || current.caption || ""}
          data-testid="about-photo"
          decoding="async"
          className="block h-auto w-auto max-w-full max-h-[calc(100svh-12rem)] animate-[aboutFade_700ms_ease-out] transition-transform duration-700 ease-out group-hover:scale-[1.015] motion-reduce:animate-none"
        />
      </button>

      {count > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={es ? "Fotos" : "Photos"}>
          {items.map((item, i) => (
            <button
              key={`${item.url}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={item.projectTitle || item.caption || `${es ? "Foto" : "Photo"} ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-11 w-16 overflow-hidden rounded-[3px] outline-none transition duration-300 focus-visible:ring-1 focus-visible:ring-white/60 ${
                i === index ? "opacity-100 ring-1 ring-white/70" : "opacity-45 hover:opacity-80"
              }`}
            >
              <img
                src={optimizeCloudinaryUrl(item.url, { width: 160 })}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <figcaption className="mt-3" aria-live="polite">
        {current.projectTitle ? (
          <Link
            to={`/project/${current.projectSlug}`}
            className="text-[11px] font-medium tracking-[0.22em] uppercase text-white/80 hover:text-white transition-colors"
          >
            {current.projectTitle} ↗
          </Link>
        ) : (
          !current.caption && (
            <span className="text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">{fallbackCaption}</span>
          )
        )}
        {current.caption && <p className="mt-1 text-[13px] leading-relaxed text-neutral-400">{current.caption}</p>}
      </figcaption>
    </figure>
  );
}
