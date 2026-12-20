import { Link } from "react-router-dom";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { getAboutGallery } from "../lib/aboutGallery";
import { AboutGallery } from "../components/AboutGallery";
import { ExpandableText } from "../components/ExpandableText";
import { toLimit } from "../lib/news";
import { NewsList } from "../components/NewsList";
import { ImageLightbox } from "../components/ImageLightbox";
import { useImageLightbox } from "../hooks/useImageLightbox";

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

  const { name, title } = content.site;
  const gallery = getAboutGallery(content, lang);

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

      <div data-testid="about-page" className="cinema-page px-5 pb-24 pt-24 sm:px-8 md:px-12 md:pb-32 md:pt-28 lg:px-16">
        <section className="grid grid-cols-1 gap-10 md:grid-cols-[auto_minmax(0,32rem)] md:items-center md:justify-center md:gap-16 lg:gap-24">
          {gallery.length > 0 && (
            <div className="w-full md:w-[min(40vw,calc((100svh-12rem)*2/3))]">
              <AboutGallery
                items={gallery}
                lang={lang}
                paused={lightboxOpen}
                fallbackCaption={`${name} · ${tr(title, lang)}`}
                onOpen={(index) =>
                  openLightbox({
                    images: gallery.map((g) => g.url),
                    index,
                    label: tr(T.nav.about, lang),
                    title: gallery[index]?.projectTitle || gallery[index]?.caption || name,
                  })
                }
              />
            </div>
          )}
          <div>
            <h1 className="font-display text-4xl font-light leading-none tracking-[-0.04em] text-white md:text-5xl">{name}</h1>
            <ExpandableText
              testId="about-bio"
              text={tr(content.site.about_short, lang)}
              lines={toLimit(content.site.about_lines)}
              lang={lang}
              className="mt-6 text-lg font-light text-neutral-300 md:mt-8 md:text-xl"
            />
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[15px] md:mt-10">
              {[
                { to: "/contact", label: tr(T.nav.contact, lang) },
                { to: "/work", label: tr(T.work.viewAll, lang) },
              ].map((l) => (
                <Link key={l.to} to={l.to} className="border-b border-white/25 pb-1.5 text-neutral-200 transition-colors hover:border-white hover:text-white">
                  {l.label} ↗
                </Link>
              ))}
            </div>
          </div>
        </section>

        <NewsList site={content.site} projects={content.projects} lang={lang} />
      </div>
    </>
  );
}
