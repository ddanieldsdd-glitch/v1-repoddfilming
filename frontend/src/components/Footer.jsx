import { useLocation } from "react-router-dom";
import { useContent, useLang } from "../lib/useContent";
import { tr } from "../lib/i18n";
import { safeHref } from "../lib/safeUrl";
import { getCollaborators } from "../lib/collaborators";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";

export const Footer = () => {
  const content = useContent();
  const [lang] = useLang();
  const location = useLocation();
  if (location.pathname.startsWith("/admin")) return null;
  if (location.pathname.startsWith("/contact")) return null;
  if (location.pathname === "/showreel") return null;

  const s = content.site.social;
  const instagram = safeHref(s.instagram);
  const vimeo = safeHref(s.vimeo);
  const year = new Date().getFullYear();
  const collaborators = getCollaborators(content.site);

  return (
    <footer
      data-testid="site-footer"
      className="cinema-page border-t border-white/10 mt-0 px-6 md:px-12 lg:px-16 py-12 md:py-16 transition-colors duration-500"
    >
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-7">
          <p className="font-display font-light text-xl tracking-[-0.02em] text-[var(--cinema-fg)] md:text-2xl">
            {content.site.name}
          </p>
          <p className="mt-1.5 text-[11px] tracking-[0.16em] uppercase text-[var(--cinema-muted)]">
            {tr(content.site.title, lang)}
          </p>
          {content.site.location && (
            <p className="mt-6 text-xs text-white/60">
              {tr(content.site.location, lang)}
            </p>
          )}
        </div>
        <div className="flex flex-col items-start gap-3 md:col-span-5 md:items-end">
          {instagram && (
            <a data-testid="footer-instagram" href={instagram} target="_blank" rel="noreferrer" className="text-xs text-[var(--cinema-fg)] hover:opacity-60">Instagram ↗</a>
          )}
          {vimeo && (
            <a data-testid="footer-vimeo" href={vimeo} target="_blank" rel="noreferrer" className="text-xs text-[var(--cinema-fg)] hover:opacity-60">Vimeo ↗</a>
          )}
          <a data-testid="footer-email" href={`mailto:${s.email}`} className="text-xs text-[var(--cinema-fg)] hover:opacity-60">Email ↗</a>
        </div>
      </div>
      {collaborators.length > 0 && (
        <div className="mt-12 md:mt-16 pt-8 border-t border-white/10" data-testid="footer-collaborators">
          <p className="mb-6 text-[10px] font-medium tracking-[0.22em] uppercase text-white/40">
            {lang === "es" ? "Productoras con las que he trabajado" : "Production companies I've worked with"}
          </p>
          <ul className="flex flex-wrap items-center gap-x-10 gap-y-6 md:gap-x-14">
            {collaborators.map((c, i) => {
              const inner = c.logo ? (
                <img
                  src={optimizeCloudinaryUrl(c.logo, { width: 320 })}
                  alt={c.name}
                  loading="lazy"
                  decoding="async"
                  className={`h-7 md:h-9 w-auto max-w-[9rem] md:max-w-[11rem] object-contain opacity-55 transition-opacity duration-300 group-hover:opacity-100 ${
                    c.invert ? "[filter:grayscale(1)_brightness(0)_invert(1)]" : "grayscale group-hover:grayscale-0"
                  }`}
                />
              ) : (
                <span className="font-display text-lg md:text-xl font-light tracking-[-0.01em] text-white/55 transition-colors duration-300 group-hover:text-white">
                  {c.name}
                </span>
              );
              return (
                <li key={`${c.name}-${i}`}>
                  {c.href ? (
                    <a
                      href={c.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={c.name}
                      aria-label={c.name}
                      className="group block outline-none focus-visible:ring-1 focus-visible:ring-white/50 rounded"
                    >
                      {inner}
                    </a>
                  ) : (
                    <span className="group block" title={c.name}>{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div className="mt-12 md:mt-16 pt-6 border-t border-white/10 flex flex-col md:flex-row justify-between gap-2 text-[10px] tracking-[0.14em] uppercase text-white/55">
        <span>© {year} {content.site.name}</span>
      </div>
    </footer>
  );
};
