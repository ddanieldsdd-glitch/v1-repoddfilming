import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { optimizeCloudinaryUrl, IMG } from "../lib/cloudinary";

const AUTO_ADVANCE_MS = 6500;

/**
 * Galería de «Sobre mí»: fotos que se funden una en otra, con pie que cuenta de
 * qué proyecto es. El marco ocupa todo el alto de su columna (lo marca el texto
 * de al lado), así que no queda hueco debajo.
 */
export function AboutGallery({ items, lang, fallbackCaption, onOpen }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const current = items[Math.min(index, count - 1)];

  const go = useCallback((dir) => setIndex((i) => (i + dir + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setTimeout(() => go(1), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [count, paused, index, go]);

  if (!current) return null;
  const es = lang === "es";

  return (
    <figure
      className="flex h-full flex-col"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="group relative aspect-[4/5] md:aspect-auto md:flex-1 md:min-h-[24rem] overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-900">
        <button
          type="button"
          onClick={() => onOpen(index)}
          className="absolute inset-0 cursor-zoom-in outline-none"
          aria-label={es ? "Ampliar foto" : "Expand photo"}
        >
          {items.map((item, i) => (
            <img
              key={`${item.url}-${i}`}
              src={optimizeCloudinaryUrl(item.url, { width: IMG.about })}
              alt={item.projectTitle || item.caption || ""}
              data-testid={i === 0 ? "about-photo" : undefined}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-out group-hover:scale-[1.02] ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
        </button>

        {count > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-3 md:p-4">
            <span className="rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-medium tracking-[0.22em] text-white/80 backdrop-blur-md">
              {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
            <span className="pointer-events-auto flex gap-1.5">
              {[
                { dir: -1, Icon: ArrowLeft, label: es ? "Foto anterior" : "Previous photo" },
                { dir: 1, Icon: ArrowRight, label: es ? "Foto siguiente" : "Next photo" },
              ].map(({ dir, Icon, label }) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => go(dir)}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 backdrop-blur-md transition hover:border-white/40 hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              ))}
            </span>
          </div>
        )}
      </div>

      <figcaption className="mt-3 min-h-[2.75rem] shrink-0" aria-live="polite">
        {current.projectTitle ? (
          <Link
            to={`/project/${current.projectSlug}`}
            className="text-[11px] font-medium tracking-[0.22em] uppercase text-white/80 hover:text-white transition-colors"
          >
            {current.projectTitle} ↗
          </Link>
        ) : (
          <span className="text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
            {current.caption ? "" : fallbackCaption}
          </span>
        )}
        {current.caption && (
          <p className="mt-1 text-[13px] leading-relaxed text-neutral-400">{current.caption}</p>
        )}
      </figcaption>
    </figure>
  );
}
