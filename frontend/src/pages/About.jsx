import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { getAboutGallery } from "../lib/aboutGallery";
import { AboutGallery } from "../components/AboutGallery";
import { ImageLightbox } from "../components/ImageLightbox";
import { useImageLightbox } from "../hooks/useImageLightbox";

/** Evita que el nombre del autor se parta en dos líneas (p. ej. Roger Deakins). */
/**
 * Cita + autor. El autor va siempre en su propia línea y entero
 * («— Roger Deakins»), aunque en el admin se separe con espacios o con «—».
 */
function Tagline({ text, className = "" }) {
  const raw = String(text || "").trim();
  const match = raw.match(/^([\s\S]+?)(?:\s{2,}|\n|\s[—–-]\s)\s*[—–-]?\s*([^\n]+)$/);
  const stripQuotes = (q) => q.trim().replace(/^["«“'']+|["»”'']+$/g, "").trim();
  const quote = stripQuotes(match ? match[1] : raw);
  const author = match ? match[2].trim() : "";
  return (
    <figure className={className}>
      <blockquote className="italic">“{quote}”</blockquote>
      {author && (
        <figcaption className="mt-2 not-italic text-[11px] tracking-[0.18em] uppercase whitespace-nowrap">
          — {author}
        </figcaption>
      )}
    </figure>
  );
}

export default function About() {
  const content = useContent();
  const [lang] = useLang();
  const {
    open: lightboxOpen,
    closing: lightboxClosing,
    images: lightboxImages,
    index: lightboxIndex,
    setIndex: setLightboxIndex,
    label: lightboxLabel,
    title: lightboxTitle,
    openLightbox,
    closeLightbox,
  } = useImageLightbox();

  const text = tr(content.about, lang);
  const paragraphs = String(text).split("\n").filter(Boolean);
  const gallery = getAboutGallery(content, lang);
  const { name, title, tagline } = content.site;

  return (
    <>
      <ImageLightbox
        open={lightboxOpen}
        closing={lightboxClosing}
        onClose={closeLightbox}
        images={lightboxImages}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        label={lightboxLabel}
        title={lightboxTitle}
        lang={lang}
      />

      {/* ── Página ─────────────────────────────────────────────────────── */}
      <div
        data-testid="about-page"
        className="cinema-page pt-28 sm:pt-32 md:pt-40 pb-28 md:pb-36 transition-colors duration-500 min-h-screen"
      >
        <div className="px-6 md:px-12 lg:px-16">

          {/* Cabecera */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 border-b border-black/10 dark:border-white/10 mb-14">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[var(--cinema-muted)] mb-5">
                {tr(T.about.title, lang)}
              </p>
              <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl tracking-[-0.045em] font-light leading-[0.9] text-[var(--cinema-fg)]">
                {name}
              </h1>
              <p className="mt-4 text-[11px] tracking-[0.16em] uppercase text-[var(--cinema-muted)]">
                {tr(title, lang)}
              </p>
            </div>
            {tagline && (
              <Tagline
                text={tr(tagline, lang)}
                className="hidden lg:block text-[13px] text-neutral-400 dark:text-neutral-500 max-w-[22rem] text-right leading-relaxed"
              />
            )}
          </div>

          {/* Grid principal */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 lg:gap-14 md:items-start">

            {/* ── Columna foto: entera, fija mientras se lee el texto ─── */}
            <div className="md:col-span-5 md:sticky md:top-28">
              {gallery.length > 0 && (
                <AboutGallery
                  items={gallery}
                  lang={lang}
                  fallbackCaption={`${name} · ${tr(title, lang)}`}
                  onOpen={(index) =>
                    openLightbox({
                      images: gallery.map((g) => g.url),
                      index,
                      label: lang === "es" ? "Sobre mí" : "About",
                      title: gallery[index]?.projectTitle || gallery[index]?.caption || name,
                    })
                  }
                />
              )}
            </div>

            {/* ── Columna texto ───────────────────────────────────────── */}
            <div className="md:col-span-6 md:col-start-7">
              {/* Primer párrafo destacado */}
              {paragraphs.length > 0 && (
                <p className="text-xl md:text-2xl font-light leading-[1.55] text-black dark:text-white mb-8">
                    {paragraphs[0]}
                </p>
              )}

              {paragraphs.length > 1 && (
                <div className="space-y-5 text-[16px] md:text-[17px] leading-[1.78] text-neutral-600 dark:text-neutral-300">
                  {paragraphs.slice(1).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}

              {/* Tagline móvil */}
              {tagline && (
                <Tagline
                  text={tr(tagline, lang)}
                  className="lg:hidden mt-10 text-[13px] text-neutral-400 dark:text-neutral-500 leading-relaxed border-t border-black/10 dark:border-white/10 pt-8"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
