import { ArrowUpRight, ChevronRight, Globe } from "lucide-react";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";

const thumb = (url, width = 200) => (url ? optimizeCloudinaryUrl(url, { width, quality: "good" }) : "");

/** Logo oficial subido en el admin (en blanco) o, sin él, el nombre de la plataforma. */
const PlatformMark = ({ platform, logo }) => {
  if (!platform) return null;
  if (logo) {
    return (
      <img
        src={optimizeCloudinaryUrl(logo, { width: 200 })}
        alt={platform.name}
        loading="lazy"
        decoding="async"
        className="h-4 w-auto max-w-[5.5rem] object-contain [filter:grayscale(1)_brightness(0)_invert(1)]"
      />
    );
  }
  return (
    <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] leading-none tracking-normal text-white/85">
      {platform.name}
    </span>
  );
};

const rowCls =
  "group flex w-full items-center gap-3.5 px-3 py-3 md:px-4 text-left transition-colors duration-300 hover:bg-white/[0.03] outline-none focus-visible:bg-white/[0.05]";
const eyebrowCls = "block text-[10px] tracking-[0.22em] uppercase text-neutral-500";

/**
 * Bloque «Dónde verla»: plataforma de visionado, ficha (IMDb…) o web del proyecto,
 * y el detrás de cámara. En móvil la primera fila lleva el cartel como imagen del proyecto
 * (en escritorio el cartel grande ya está al lado, así que las miniaturas se ocultan).
 */
export const WatchBlock = ({ links = [], poster, bts = [], logos = {}, lang = "es", onOpenBts }) => {
  const es = lang === "es";
  const hasBts = bts.length > 0;
  if (!links.length && !hasBts) return null;

  const Lead = ({ first, fallback }) =>
    first && poster ? (
      <span className="md:hidden h-[3.25rem] w-[2.2rem] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/10 bg-neutral-900">
        <img src={thumb(poster, 120)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </span>
    ) : (
      fallback
    );

  const label = (link) => {
    if (link.role === "watch") return es ? "Ver ahora" : "Watch now";
    if (link.role === "info") return es ? "Ficha completa" : "Full credits";
    return link.host;
  };
  const eyebrow = (link) => {
    if (link.role === "watch") return es ? "Dónde verla" : "Where to watch";
    if (link.role === "info") return es ? "Ficha" : "Listing";
    return es ? "Web del proyecto" : "Project site";
  };

  return (
    <div
      data-testid="project-watch"
      className="mt-7 max-w-md overflow-hidden rounded-[10px] border border-white/10 divide-y divide-white/[0.07]"
    >
      {links.map((link, i) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`project-watch-${link.role}`}
          className={rowCls}
          style={{ WebkitTapHighlightColor: "transparent" }}
        >
          <Lead
            first={i === 0}
            fallback={
              <span className="flex h-8 w-[2.2rem] shrink-0 items-center justify-center md:hidden">
                {link.role === "site" && <Globe className="h-4 w-4 text-white/45" strokeWidth={1.5} />}
              </span>
            }
          />
          <span className="min-w-0 flex-1">
            {i === 0 && <span className={eyebrowCls}>{eyebrow(link)}</span>}
            <span className={`flex items-center gap-2.5 text-[13px] text-neutral-200 ${i === 0 ? "mt-1.5" : ""}`}>
              <PlatformMark platform={link.platform} logo={link.platform && logos[link.platform.id]} />
              <span className="truncate">{label(link)}</span>
            </span>
          </span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-white/40 transition duration-300 group-hover:text-white group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            strokeWidth={1.5}
          />
        </a>
      ))}
      {hasBts && (
        <button
          type="button"
          onClick={onOpenBts}
          data-testid="project-watch-bts"
          className={rowCls}
          style={{ WebkitTapHighlightColor: "transparent" }}
          aria-label={es ? `Ver detrás de cámara (${bts.length})` : `View behind the scenes (${bts.length})`}
        >
          <Lead
            first={!links.length}
            fallback={
              <span className="md:hidden h-8 w-[2.2rem] shrink-0 overflow-hidden rounded-[3px] bg-neutral-900">
                <img src={thumb(bts[0], 120)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover grayscale group-hover:grayscale-0 transition duration-500" />
              </span>
            }
          />
          <span className="min-w-0 flex-1 text-[13px] text-neutral-200">
            {es ? "Detrás de cámara" : "Behind the scenes"} <span className="text-neutral-500">· {bts.length}</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/40 transition group-hover:text-white group-hover:translate-x-0.5" strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
};
