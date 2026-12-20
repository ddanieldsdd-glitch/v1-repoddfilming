import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { formatPhoneDisplay, telHref } from "../lib/utils";
import { safeHref } from "../lib/safeUrl";
import { getContactStill, stillSrc } from "../lib/contactStill";
import { StillLink } from "../components/StillLink";

const linkCls = "outline-none transition-colors hover:text-white focus-visible:underline focus-visible:underline-offset-4";

/**
 * Cita + autor. El autor va siempre en su propia línea y entero
 * («— Roger Deakins»), aunque en el admin se separe con espacios o con «—».
 */
function splitTagline(text) {
  const raw = String(text || "").trim();
  const match = raw.match(/^([\s\S]+?)(?:\s{2,}|\n|\s[—–-]\s)\s*[—–-]?\s*([^\n]+)$/);
  const stripQuotes = (q) => q.trim().replace(/^["«“'']+|["»”'']+$/g, "").trim();
  return { quote: stripQuotes(match ? match[1] : raw), author: match ? match[2].trim() : "" };
}

const VISITS_KEY = "ddp_contact_visits";
const readVisits = () => {
  try {
    return Number(localStorage.getItem(VISITS_KEY)) || 0;
  } catch {
    return 0;
  }
};

/** Un fotograma, la cita y los datos: todo en una pantalla. */
export default function Contact() {
  const content = useContent();
  const [lang] = useLang();
  // Con varias fotos elegidas, cada visita abre con la siguiente; mientras miras no cambia.
  const [visit] = useState(readVisits);
  useEffect(() => {
    try {
      localStorage.setItem(VISITS_KEY, String(visit + 1));
    } catch { /* almacenamiento bloqueado: siempre la primera */ }
  }, [visit]);
  const { tagline, location, social, showreel_url: showreel } = content.site;
  const opening = getContactStill(content.site, content.projects || [], visit);
  const invite = String(tr(content.site.contact_invite, lang) || "").trim();
  const { quote, author } = splitTagline(tr(tagline, lang));
  const links = [
    ["instagram", "Instagram"],
    ["vimeo", "Vimeo"],
    ["linkedin", "LinkedIn"],
    ["imdb", "IMDb"],
  ].map(([key, label]) => ({ key, label, href: safeHref(social[key]) })).filter((l) => l.href);

  return (
    <div
      data-testid="contact-page"
      className="cinema-page flex min-h-[100svh] flex-col gap-9 px-5 pb-10 pt-20 sm:px-8 md:gap-11 md:px-12 md:pt-24 lg:px-16"
    >
      <h1 className="sr-only">{tr(T.contact.title, lang)}</h1>
      {opening && (
        <StillLink still={opening} className="relative aspect-[3/2] w-full overflow-hidden bg-neutral-950 md:aspect-auto md:min-h-[18rem] md:flex-1">
          <img
            src={stillSrc(opening.url, 2000)}
            alt={opening.projectTitle}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </StillLink>
      )}

      <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between md:gap-16">
        {quote && (
          <figure>
            <blockquote lang="en" className="max-w-[19ch] text-balance font-display text-[clamp(2.1rem,9.4vw,3rem)] font-light leading-[1.06] tracking-[-0.045em] text-white md:text-[min(4.3vw,8svh)]">
              {quote}
            </blockquote>
            {author && <figcaption className={`mt-5 text-[11px] uppercase tracking-[0.18em] text-neutral-500`}>— {author}</figcaption>}
          </figure>
        )}

        <div className="flex shrink-0 flex-col gap-4 text-[15px] text-neutral-400">
          {invite && <p className="max-w-[34ch] whitespace-pre-line text-neutral-200">{invite}</p>}
          <a
            href={`mailto:${social.email}`}
            data-testid="contact-email-link"
            className="w-fit border-b border-white/30 pb-1 text-xl text-white outline-none transition-colors duration-300 hover:border-white focus-visible:border-white md:text-2xl"
          >
            {social.email}
          </a>
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            {social.phone && (
              <a href={telHref(social.phone)} data-testid="contact-phone-link" className={linkCls}>{formatPhoneDisplay(social.phone)}</a>
            )}
            {location && <span>{tr(location, lang)}</span>}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) => (
              <a key={l.key} href={l.href} target="_blank" rel="noopener noreferrer" data-testid={`contact-${l.key}`} className={linkCls}>{l.label}</a>
            ))}
            {showreel && <Link to="/showreel" className={linkCls}>Showreel</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}
