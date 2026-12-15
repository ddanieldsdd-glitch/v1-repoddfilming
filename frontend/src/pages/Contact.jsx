import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { formatPhoneDisplay, telHref } from "../lib/utils";
import { safeHref } from "../lib/safeUrl";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";
import { getContactImages } from "../lib/contactImages";

/** Con varias fotos, pasa de una a otra con un fundido lento. */
function useRotation(count, ms = 6500) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (count < 2) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setI((v) => (v + 1) % count), ms);
    return () => clearInterval(t);
  }, [count, ms]);
  return count ? i % count : 0;
}

const Row = ({ label, children }) => (
  <div className="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 border-b border-white/[0.08] py-3.5">
    <span className="text-[10px] tracking-[0.2em] uppercase text-neutral-500">{label}</span>
    <div className="min-w-0 text-[15px] text-neutral-200">{children}</div>
  </div>
);

export default function Contact() {
  const content = useContent();
  const [lang] = useLang();
  const site = content.site;
  const s = site.social;
  const es = lang === "es";
  const images = getContactImages(site, content.projects || []);
  const active = useRotation(images.length);
  const image = images[0];

  const links = [
    { key: "instagram", label: "Instagram", href: safeHref(s.instagram) },
    { key: "vimeo", label: "Vimeo", href: safeHref(s.vimeo) },
    { key: "linkedin", label: "LinkedIn", href: safeHref(s.linkedin) },
    { key: "imdb", label: "IMDb", href: safeHref(s.imdb) },
  ].filter((l) => l.href);

  return (
    <div data-testid="contact-page" className="cinema-page pt-24 md:pt-28 pb-16 md:pb-20 min-h-screen">
      <div className="px-4 sm:px-6 md:px-12 lg:px-16 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-14 lg:gap-20 md:items-start">
        {/* ── Imagen vertical a toda altura ──────────────────────── */}
        {image && (
          <div className="md:col-span-5 md:sticky md:top-24">
            <div className="relative h-[52svh] md:h-[calc(100svh-8.5rem)] overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950">
              {images.map((url, i) => (
                <img
                  key={url}
                  src={optimizeCloudinaryUrl(url, { width: 1200 })}
                  alt={i === active ? site.name || "" : ""}
                  aria-hidden={i !== active}
                  style={{ transitionDuration: "1600ms" }}
                  loading={i === 0 ? "eager" : "lazy"}
                  data-testid={i === 0 ? "contact-image" : undefined}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity ease-out ${i === active ? "opacity-100" : "opacity-0"}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── Datos ──────────────────────────────────────────────── */}
        <div className={`${image ? "md:col-span-7" : "md:col-span-8"} md:pt-6 lg:pt-10`}>
          <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500 mb-5">
            {tr(T.contact.title, lang)}
          </p>
          <h1 className="font-display text-2xl md:text-3xl lg:text-4xl tracking-[-0.03em] font-light leading-[1.15] max-w-xl text-[var(--cinema-fg)]">
            {tr(T.contact.intro, lang)}
          </h1>

          <a
            href={`mailto:${s.email}`}
            data-testid="contact-email-link"
            className="group mt-10 md:mt-14 inline-flex max-w-full items-baseline gap-3 font-display text-[1.6rem] sm:text-4xl lg:text-5xl tracking-[-0.035em] font-light text-white"
          >
            <span className="min-w-0 break-all sm:break-normal border-b border-white/20 pb-1 transition-colors duration-300 group-hover:border-white">
              {s.email}
            </span>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-white/40 transition group-hover:text-white group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} />
          </a>

          <div className="mt-10 md:mt-14 border-t border-white/[0.08]">
            {s.phone && (
              <Row label={tr(T.contact.phone, lang)}>
                <a href={telHref(s.phone)} data-testid="contact-phone-link" className="whitespace-nowrap hover:text-white transition-colors">
                  {formatPhoneDisplay(s.phone)}
                </a>
              </Row>
            )}
            {site.location && <Row label={es ? "Base" : "Based in"}>{tr(site.location, lang)}</Row>}
            {links.length > 0 && (
              <Row label={tr(T.contact.follow, lang)}>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                  {links.map((l) => (
                    <a
                      key={l.key}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`contact-${l.key}`}
                      className="group inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      {l.label}
                      <ArrowUpRight className="h-3 w-3 text-white/35 transition group-hover:text-white" strokeWidth={1.5} />
                    </a>
                  ))}
                </div>
              </Row>
            )}
            {site.showreel_url && (
              <Row label="Showreel">
                <Link to="/showreel" className="group inline-flex items-center gap-1 hover:text-white transition-colors">
                  {es ? "Ver showreel" : "Watch showreel"}
                  <ArrowUpRight className="h-3 w-3 text-white/35 transition group-hover:text-white" strokeWidth={1.5} />
                </Link>
              </Row>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
