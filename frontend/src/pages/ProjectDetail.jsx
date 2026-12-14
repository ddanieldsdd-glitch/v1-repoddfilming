import { useRef, useMemo, useEffect, useCallback, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Award, Link2, Newspaper } from "lucide-react";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { VideoPlayer } from "../components/VideoPlayer";
import { safeHref } from "../lib/safeUrl";
import { getActiveCategories } from "../lib/contentStore";
import { ProjectCard } from "../components/ProjectCard";
import { CategoryExploreLinks } from "../components/CategoryExploreLinks";
import { ImageLightbox } from "../components/ImageLightbox";
import { useImageLightbox } from "../hooks/useImageLightbox";
import { optimizeCloudinaryUrl, cloudinaryResponsive, IMG, STILL_PRESETS, COVER_PRESET, prefetchCloudinaryImages } from "../lib/cloudinary";
import { getProjectVideoUrl, buildProjectVideoGraph } from "../lib/videoSeo";
import { getDetailRecognitions } from "../lib/recognitions";
import { getProjectLinks, linkHost, linkTypeLabel } from "../lib/projectLinks";
import { getProjectCredits, getTechnicalNotes, creditRoleLabel, sheetLabel } from "../lib/projectSheet";
import { EmulsionCard } from "../components/EmulsionCard";

const LINK_ICONS = { press: Newspaper, festival: Award, other: Link2 };
import { getVimeoPosterUrl } from "../lib/vimeo";

const oimg = (url, width = IMG.still, quality = "good") =>
  url ? optimizeCloudinaryUrl(url, { width, quality }) : url;

function ResponsiveImg({ src, preset, eager = false, priority, className = "", alt = "", ...rest }) {
  const cfg =
    preset === "cover" ? COVER_PRESET : STILL_PRESETS[preset] || STILL_PRESETS.row;
  const { src: imgSrc, srcSet, sizes } = cloudinaryResponsive(src, cfg);
  const fetchPriority = eager ? "high" : priority === "low" ? "low" : "auto";

  return (
    <img
      src={imgSrc}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={fetchPriority}
      className={className}
      {...rest}
    />
  );
}

function StillImg({ src, preset = "row", eager = false, priority, className = "" }) {
  return (
    <ResponsiveImg src={src} preset={preset} eager={eager} priority={priority} className={className} />
  );
}

/** Precarga stills/BTS en segundo plano tras cargar la ficha. */
function usePrefetchGalleryImages(stills, bts, slug) {
  useEffect(() => {
    const run = () => {
      if (stills?.length) {
        stills.slice(0, 8).forEach((url, i) => {
          const preset =
            i === 0 ? STILL_PRESETS.hero : i <= 2 ? STILL_PRESETS.side : STILL_PRESETS.row;
          prefetchCloudinaryImages([url], preset);
        });
      }
      if (bts?.length) {
        prefetchCloudinaryImages(bts, STILL_PRESETS.row, { limit: 6 });
      }
    };

    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const t = window.setTimeout(run, 500);
    return () => window.clearTimeout(t);
  }, [slug, stills, bts]);
}

const isVideoUrl = (url) =>
  /vimeo\.com|youtube\.com|youtu\.be/.test(String(url || ""));

/** URL de vídeo del proyecto (preview_url → cover). */
function getHeroVideoUrl(project) {
  if (!project) return "";
  return getProjectVideoUrl(project) || "";
}

/** Añade clase "revealed" al entrar en viewport */
function useReveal(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.classList.remove("revealed");
    const raf = requestAnimationFrame(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.disconnect();
          }
        },
        { threshold: 0.06, rootMargin: "0px 0px -40px 0px" },
      );
      observer.observe(el);
    });
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Stagger reveal sobre hijos .reveal-stagger */
function useRevealGrid(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const container = ref.current;
    if (!container) return undefined;
    const items = Array.from(container.querySelectorAll(".reveal-stagger"));
    items.forEach((el) => el.classList.remove("revealed"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -20px 0px" },
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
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
    openLightbox: openLb,
    closeLightbox,
  } = useImageLightbox();

  const projects = content.projects || [];
  const idx = projects.findIndex((p) => p.slug === slug);
  const project = idx >= 0 ? projects[idx] : null;

  const lightboxTypeLabels = useMemo(
    () => ({
      stills: tr(T.project.stills, lang),
      bts: lang === "es" ? "Detrás de cámara" : "Behind the scenes",
      poster: lang === "es" ? "Póster" : "Poster",
      recognitions: lang === "es" ? "Reconocimientos" : "Recognition",
    }),
    [lang],
  );

  const openLightbox = useCallback(
    (images, index = 0, type = "stills") => {
      if (!images?.length) return;
      openLb({
        images,
        index,
        label: lightboxTypeLabels[type] || "",
        title: project?.title ?? "",
      });
    },
    [openLb, lightboxTypeLabels, project?.title],
  );

  const openStillsGallery = useCallback(
    (index = 0) => {
      if (!project?.stills?.length) return;
      openLightbox(project.stills, index, "stills");
    },
    [project?.stills, openLightbox],
  );

  const openRecognitionsGallery = useCallback(
    (index = 0) => {
      const urls = getDetailRecognitions(project).map((r) => r.url);
      if (!urls.length) return;
      openLightbox(urls, index, "recognitions");
    },
    [project, openLightbox],
  );

  const heroVideoUrl = getHeroVideoUrl(project);

  usePrefetchGalleryImages(project?.stills, project?.bts, slug);

  useEffect(() => {
    if (!project) return undefined;

    const pageUrl = `https://ddanidiaz.com/project/${project.slug}`;
    const scriptId = "project-jsonld";
    // Carga directa de la URL: api/og.js ya sirvió el JSON-LD con la fecha y
    // duración reales de Vimeo. No duplicarlo con datos distintos.
    const fromServer = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    ).some((el) => el.id !== scriptId && el.textContent.includes(`${pageUrl}#webpage`));
    if (fromServer) return undefined;

    const graph = buildProjectVideoGraph(project, pageUrl, content.site?.name || "Dani Díaz");

    document.getElementById(scriptId)?.remove();

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = scriptId;
    script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(script);

    return () => document.getElementById(scriptId)?.remove();
  }, [project, content.site?.name]);

  const sameCatProjects = useMemo(() => {
    if (!project) return [];
    return projects.filter(
      (p) => p.slug !== project.slug && p.category === project.category && p.published !== false,
    );
  }, [project, projects]);

  const otherCategories = useMemo(() => {
    if (!project) return [];
    return getActiveCategories(projects).filter((c) => c.id !== project.category);
  }, [project, projects]);

  // Siguiente proyecto publicado (en el orden de Obra, vuelve al primero al final).
  const nextProject = useMemo(() => {
    if (!project) return null;
    const published = projects.filter((p) => p.published !== false);
    if (published.length < 2) return null;
    const at = published.findIndex((p) => p.slug === project.slug);
    return published[(at + 1) % published.length];
  }, [project, projects]);

  // El vídeo del hero tarda en pintar: mientras, un fotograma fijo en su sitio.
  const [heroFrameReady, setHeroFrameReady] = useState(false);
  useEffect(() => setHeroFrameReady(false), [slug]);

  // Refs
  const metaRef    = useReveal([slug]);
  const stillsRef  = useRevealGrid([slug, project?.stills?.length ?? 0]);
  const sameCatRef = useRevealGrid([slug, sameCatProjects.length]);
  const exploreRef = useReveal([slug]);

  if (!project) {
    return (
      <div className="pt-40 pb-24 px-6 md:px-12 lg:px-16 min-h-[70vh] flex flex-col justify-center" data-testid="project-not-found">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[var(--cinema-muted)] mb-4">404</p>
        <h1 className="text-3xl md:text-5xl font-light tracking-[-0.02em] text-white mb-10">
          {tr(T.project.notFound, lang)}
        </h1>
        <Link
          to="/work"
          className="inline-flex w-fit items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-white border-b border-white pb-1 hover:opacity-60 transition"
        >
          {tr(T.work.all, lang)} <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </Link>
      </div>
    );
  }

  const catLabel = getActiveCategories(projects).find((c) => c.id === project.category)?.[lang] || "";
  const externalLink = safeHref(project.external_link);
  const hasStills = project.stills && project.stills.length > 0;
  const hasBts = project.bts && project.bts.length > 0;
  const detailRecognitions = getDetailRecognitions(project);
  const nextStill =
    nextProject &&
    ((nextProject.cover && !isVideoUrl(nextProject.cover) && nextProject.cover) ||
      nextProject.stills?.[0] ||
      nextProject.poster);
  const heroStill =
    (project.cover && !isVideoUrl(project.cover) && project.cover) ||
    project.stills?.[0] ||
    getVimeoPosterUrl(heroVideoUrl);
  const hasRecognitions = detailRecognitions.length > 0;
  const projectLinks = getProjectLinks(project);
  const credits = getProjectCredits(project, lang);
  const technical = getTechnicalNotes(project, lang);
  const directorName =
    credits.find((c) => c.label === creditRoleLabel({ role: "director" }, lang))?.names.join(", ") || project.director;
  const hasSheet = credits.length > 0 || technical.rows.length > 0 || technical.emulsions.length > 0;

  return (
    // key por slug: al saltar entre proyectos se monta todo de nuevo y el
    // navegador no deja a la vista el póster/fotograma del proyecto anterior.
    <div key={slug} data-testid="project-detail-page" className="min-h-screen">

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section data-hero className="pt-16 md:pt-22 px-1.5 sm:px-4 md:px-8 lg:px-12">
        <div className="relative overflow-hidden rounded-[0.5rem] md:rounded-[0.75rem] bg-neutral-950">
          {heroVideoUrl ? (
            <div className="relative w-full aspect-video">
              <VideoPlayer
                key={heroVideoUrl}
                url={heroVideoUrl}
                playerKey={`hero-${slug}`}
                autoplay loop interactive
                className="aspect-video w-full h-full"
                testId="project-hero-video"
                // Quitar el fotograma en cuanto el reproductor está listo: YouTube no
                // avisa del primer fotograma y, si el navegador bloquea el autoplay,
                // hay que ver el botón de play de Vimeo.
                onReady={() => setHeroFrameReady(true)}
                onFirstFrame={() => setHeroFrameReady(true)}
              />
              {heroStill && (
                <ResponsiveImg
                  src={heroStill}
                  preset="cover"
                  eager
                  alt=""
                  className={`pointer-events-none absolute inset-0 z-[2] h-full w-full object-cover transition-opacity duration-700 ${
                    heroFrameReady ? "opacity-0" : "opacity-100"
                  }`}
                />
              )}
            </div>
          ) : project.cover && !isVideoUrl(project.cover) ? (
            <ResponsiveImg
              src={project.cover}
              preset="cover"
              eager
              alt={project.title}
              className="w-full aspect-video object-cover"
              data-testid="project-cover-image"
            />
          ) : project.poster ? (
            <ResponsiveImg
              src={project.poster}
              preset="cover"
              eager
              alt={project.title}
              className="w-full aspect-video object-cover"
              data-testid="project-cover-image"
            />
          ) : (
            <div className="w-full aspect-video bg-neutral-950" />
          )}

          {/* Botón volver flotante */}
          <button
            onClick={() => navigate(-1)}
            data-testid="project-back-btn"
            className="absolute left-3 top-3 z-20 md:left-5 md:top-5 inline-flex items-center gap-2 rounded-full bg-black/45 backdrop-blur-md px-3.5 py-2 text-[11px] tracking-[0.22em] uppercase text-white/80 hover:text-white hover:bg-black/65 transition border border-white/10"
          >
            <ArrowLeft className="w-3 h-3" strokeWidth={2} />
            <span className="hidden sm:inline">{tr(T.project.back, lang)}</span>
          </button>
        </div>
      </section>

      {/* ── META ──────────────────────────────────────────────── */}
      <section
        ref={metaRef}
        className="reveal px-4 sm:px-6 md:px-10 lg:px-14 pt-7 pb-10 md:pt-10 md:pb-14"
      >
        {/* Título */}
        <div className="mb-8 md:mb-10">
          <p className="text-[11px] tracking-[0.22em] uppercase text-neutral-500 mb-2.5">
            {catLabel && `${catLabel} · `}{tr(project.type, lang)} — {project.year}
          </p>
          <h1
            data-testid="project-title"
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-light tracking-tight leading-none text-white max-w-4xl"
          >
            {project.title}
          </h1>
        </div>

        {/* Cuerpo: [poster desktop] | sinopsis+botones | ficha técnica */}
        <div
          className={`grid gap-6 md:gap-8 lg:gap-10 items-start ${
            project.poster
              ? "grid-cols-1 md:grid-cols-[190px_1fr_250px] lg:grid-cols-[230px_1fr_270px]"
              : "grid-cols-1 md:grid-cols-[1fr_250px] lg:grid-cols-[1fr_270px]"
          }`}
        >
          {/* Poster — columna propia solo en desktop */}
          {project.poster && (
            <button
              type="button"
              onClick={() => openLightbox([project.poster], 0, "poster")}
              data-testid="project-poster"
              className="hidden md:block group overflow-hidden rounded-xl ring-1 ring-white/10 hover:ring-white/30 transition-all duration-300 w-full aspect-[2/3] self-start relative outline-none"
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              <img
                src={oimg(project.poster, IMG.poster)}
                alt="poster"
                width={460}
                height={690}
                loading="eager"
                className="absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-[1.04] group-hover:brightness-90"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-400 flex flex-col items-center justify-center gap-1.5">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center gap-1.5">
                  <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                    <ArrowUpRight className="w-3.5 h-3.5 text-white" strokeWidth={2} />
                  </div>
                  <span className="text-[8px] tracking-[0.25em] uppercase text-white/70">
                    {lang === "es" ? "Ampliar" : "Expand"}
                  </span>
                </div>
              </div>
            </button>
          )}

          {/* Sinopsis + acciones */}
          <div className="min-w-0">
            {project.poster && (
              <button
                type="button"
                onClick={() => openLightbox([project.poster], 0, "poster")}
                className="md:hidden float-left mr-4 mb-3 w-[108px] aspect-[2/3] group overflow-hidden rounded-xl ring-1 ring-white/10 hover:ring-white/30 transition-all duration-300 relative outline-none"
                style={{ WebkitTapHighlightColor: "transparent" }}
                aria-label={lang === "es" ? "Ampliar póster" : "Expand poster"}
              >
                <img
                  src={oimg(project.poster, IMG.poster)}
                  alt="poster"
                  width={108}
                  height={162}
                  loading="eager"
                  className="absolute inset-0 w-full h-full object-cover transition duration-300 group-hover:brightness-90"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={2} />
                </div>
              </button>
            )}

            <p className="text-[15px] md:text-base leading-relaxed text-neutral-400 whitespace-pre-line">
              {tr(project.synopsis, lang)}
            </p>

            {hasRecognitions && (
              <div className="mt-6 clear-left md:clear-none">
                <p className="text-[11px] tracking-[0.22em] uppercase text-white/35 mb-4">
                  {tr(T.project.recognitions, lang)}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-4 md:gap-x-6">
                  {detailRecognitions.map((item, i) => (
                    <button
                      key={`${item.url}-${i}`}
                      type="button"
                      onClick={() => openRecognitionsGallery(i)}
                      className="group relative rounded-lg outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 transition-transform duration-300 hover:scale-105 active:scale-[0.98]"
                      style={{ WebkitTapHighlightColor: "transparent" }}
                      aria-label={
                        lang === "es"
                          ? `Ampliar reconocimiento ${i + 1} de ${detailRecognitions.length}`
                          : `Expand recognition ${i + 1} of ${detailRecognitions.length}`
                      }
                    >
                      <img
                        src={oimg(item.url, 280, "best")}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-11 md:h-12 w-auto max-w-[96px] md:max-w-[110px] object-contain grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 transition duration-300"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {projectLinks.length > 0 && (
              <div className="mt-7 clear-left md:clear-none" data-testid="project-links">
                <p className="text-[11px] tracking-[0.22em] uppercase text-white/35 mb-3">
                  {tr(T.project.links, lang)}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {projectLinks.map((link, i) => {
                    const TypeIcon = LINK_ICONS[link.type] || Link2;
                    return (
                      <a
                        key={`${link.href}-${i}`}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`${linkTypeLabel(link.type, lang)} · ${link.label} — ${linkHost(link.href)}`}
                        className="group inline-flex max-w-full items-center overflow-hidden rounded-full border border-white/15 hover:border-white/40 transition-all duration-300 outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                        style={{ WebkitTapHighlightColor: "transparent" }}
                      >
                        <span className="relative h-7 w-11 shrink-0 overflow-hidden bg-white/[0.06]">
                          {link.image ? (
                            <img
                              src={oimg(link.image, IMG.stillThumb)}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                            />
                          ) : (
                            <TypeIcon className="absolute inset-0 m-auto h-3.5 w-3.5 text-white/45 group-hover:text-white transition-colors" strokeWidth={1.5} />
                          )}
                        </span>
                        <span className="pl-3 pr-1.5 text-[10px] tracking-[0.22em] uppercase text-white/35 whitespace-nowrap">
                          {linkTypeLabel(link.type, lang)}
                        </span>
                        <span className="min-w-0 truncate text-[11px] tracking-[0.2em] uppercase text-white/75 group-hover:text-white transition-colors duration-200">
                          {link.label}
                        </span>
                        <ArrowUpRight
                          className="mx-3 h-3 w-3 shrink-0 text-white/45 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition duration-300"
                          strokeWidth={1.5}
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {(externalLink || hasBts) && (
            <div className="mt-6 clear-left md:clear-none flex flex-wrap gap-2.5 items-center">
              {externalLink && (
                <a
                  href={externalLink}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="project-external-link"
                  className="rounded-full border border-white/15 px-4 py-1.5 text-[11px] tracking-[0.24em] uppercase text-white/70 hover:text-white hover:border-white/40 transition inline-flex items-center gap-1.5"
                >
                  {tr(T.project.external, lang)}
                  <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                </a>
              )}
              {hasBts && (
                <button
                  type="button"
                  onClick={() => openLightbox(project.bts, 0, "bts")}
                  className="group inline-flex items-center overflow-hidden rounded-full border border-white/15 hover:border-white/35 transition-all duration-300 outline-none focus:outline-none focus:ring-0"
                  style={{ WebkitTapHighlightColor: "transparent" }}
                  aria-label={`Ver BTS (${project.bts.length})`}
                >
                  <div className="h-7 w-11 overflow-hidden flex-shrink-0">
                    <img
                      src={oimg(project.bts[0], IMG.stillThumb)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                  </div>
                  <span className="px-3 text-[11px] tracking-[0.24em] uppercase text-white/65 group-hover:text-white transition-colors duration-200 whitespace-nowrap">
                    BTS · {project.bts.length}
                  </span>
                </button>
              )}
            </div>
            )}
          </div>

          {/* Ficha técnica — créditos en filas compactas */}
          <div className="w-full">
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 border-t border-white/[0.08]">
              {[
                directorName && [tr(T.project.director, lang), directorName],
                project.year && [tr(T.project.year, lang), project.year],
                tr(project.type, lang) && [tr(T.project.type, lang), tr(project.type, lang)],
              ]
                .filter(Boolean)
                .map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="py-2.5 border-b border-white/[0.08] text-[10px] tracking-[0.22em] uppercase text-neutral-500 leading-[1.6] whitespace-nowrap">
                      {label}
                    </dt>
                    <dd className="py-2.5 border-b border-white/[0.08] text-[13px] text-neutral-200 leading-snug text-right">
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ── CRÉDITOS Y NOTAS TÉCNICAS ─────────────────────────── */}
      {hasSheet && (
        <section className="px-4 sm:px-6 md:px-10 lg:px-14 pb-12 md:pb-16" data-testid="project-sheet">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 lg:gap-24 border-t border-white/[0.08] pt-8 md:pt-10">
            {credits.length > 0 && (
              <div>
                <h2 className="mb-4 text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
                  {sheetLabel("credits", lang)}
                </h2>
                <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-6">
                  {credits.map((c) => (
                    <div key={c.label} className="contents">
                      <dt className="py-2 border-b border-white/[0.06] text-[10px] tracking-[0.2em] uppercase text-neutral-500 leading-[1.9]">
                        {c.label}
                      </dt>
                      <dd className="py-2 border-b border-white/[0.06] text-[13px] leading-snug text-neutral-200">
                        {c.names.map((n, i) => (
                          <span key={`${n}-${i}`} className="block">{n}</span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {(technical.rows.length > 0 || technical.emulsions.length > 0) && (
              <div>
                <h2 className="mb-4 text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
                  {sheetLabel("technical", lang)}
                </h2>
                {technical.rows.length > 0 && (
                  <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-6">
                    {technical.rows.map((r) => (
                      <div key={r.label} className="contents">
                        <dt className="py-2 border-b border-white/[0.06] text-[10px] tracking-[0.2em] uppercase text-neutral-500 leading-[1.9]">
                          {r.label}
                        </dt>
                        <dd className="py-2 border-b border-white/[0.06] text-[13px] leading-snug text-neutral-200">{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {technical.emulsions.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-1 text-[10px] tracking-[0.2em] uppercase text-neutral-500">
                      {sheetLabel("emulsion", lang)}
                    </p>
                    {technical.emulsions.map((e, i) => (
                      <EmulsionCard key={`${e.raw}-${i}`} emulsion={e} gauge={technical.gauge} label={sheetLabel("emulsion", lang)} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── GALERÍA DE STILLS ─────────────────────────────────── */}
      {hasStills && (
        <section className="px-1.5 sm:px-4 md:px-8 lg:px-12 pb-10 md:pb-14">
          <div className="flex items-center gap-4 mb-3 px-1">
            <p className="text-[11px] tracking-[0.22em] uppercase text-neutral-500 shrink-0">
              {lang === "es" ? "Fotogramas" : "Stills"}
            </p>
            <div className="flex-1 h-px bg-white/6" />
          </div>

          <div ref={stillsRef} className="flex flex-col gap-1.5 sm:gap-2">
            {/* Fila principal: 1 grande + 2 apilados */}
            <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => openStillsGallery(0)}
                className="reveal-stagger group relative overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950 aspect-video cursor-zoom-in outline-none transition-all duration-500"
                style={{ "--delay": "0ms" }}
                aria-label={lang === "es" ? "Ver galería completa" : "View full gallery"}
              >
                <StillImg
                  src={project.stills[0]}
                  preset="hero"
                  eager
                  className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.04] group-hover:brightness-[0.88]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-all duration-400 translate-y-1 group-hover:translate-y-0">
                  <span className="inline-flex items-center gap-2 text-[10px] tracking-[0.22em] uppercase text-white/80 bg-black/50 backdrop-blur-md rounded-full px-3.5 py-1.5 border border-white/10">
                    {lang === "es" ? "Ver galería" : "View gallery"} · {project.stills.length}
                  </span>
                </div>
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-[10px] tracking-[0.22em] text-white/55">01</span>
                </div>
              </button>

              {project.stills.length >= 2 && (
                <div className="grid grid-rows-2 gap-1.5 sm:gap-2">
                  {project.stills.slice(1, 3).map((src, i) => (
                      <button
                        key={src + i}
                        type="button"
                        onClick={() => openStillsGallery(i + 1)}
                        className="reveal-stagger group relative overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950 aspect-video sm:aspect-auto cursor-zoom-in outline-none transition-all duration-500"
                        style={{ "--delay": `${(i + 1) * 60}ms` }}
                        aria-label={`${lang === "es" ? "Fotograma" : "Still"} ${i + 2}`}
                      >
                        <StillImg
                          src={src}
                          preset="side"
                          eager
                          className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.05] group-hover:brightness-[0.88]"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-500" />
                        <div className="absolute top-2 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <span className="text-[10px] tracking-[0.22em] text-white/55">
                            {String(i + 2).padStart(2, "0")}
                          </span>
                        </div>
                      </button>
                  ))}
                </div>
              )}
            </div>

            {/* Segunda fila: hasta 4 fotogramas con +N en el último */}
            {project.stills.length > 3 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                {project.stills.slice(3, 7).map((src, i) => {
                  const isLastSlot = i === 3;
                  const remaining = project.stills.length - 7;
                  const showCount = isLastSlot && remaining > 0;
                  return (
                    <button
                      key={src + i}
                      type="button"
                      onClick={() => openStillsGallery(showCount ? 0 : i + 3)}
                      className="reveal-stagger group relative overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950 aspect-video cursor-zoom-in outline-none transition-all duration-500"
                      style={{ "--delay": `${(i + 3) * 55}ms` }}
                      aria-label={`${lang === "es" ? "Fotograma" : "Still"} ${i + 4}`}
                    >
                      <StillImg
                        src={src}
                        preset="row"
                        priority="low"
                        className={`w-full h-full object-cover transition-all duration-700 ${
                          showCount
                            ? "brightness-[0.35]"
                            : "group-hover:scale-[1.05] group-hover:brightness-[0.88]"
                        }`}
                      />
                      {showCount ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="font-display text-white text-2xl sm:text-3xl font-light tracking-tight">
                            +{remaining}
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-500" />
                          <div className="absolute top-2 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <span className="text-[10px] tracking-[0.22em] text-white/55">
                              {String(i + 4).padStart(2, "0")}
                            </span>
                          </div>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── SIGUIENTE PROYECTO ────────────────────────────────── */}
      {nextProject && (
        <section className="border-t border-white/8 px-1.5 sm:px-4 md:px-8 lg:px-12 pt-10 pb-14 md:pt-14 md:pb-20">
          <Link
            to={`/project/${nextProject.slug}`}
            data-testid="project-next"
            className="group relative block h-44 sm:h-52 md:h-64 lg:h-72 overflow-hidden rounded-[0.375rem] md:rounded-[0.5rem] bg-neutral-950"
          >
            {nextStill && (
              <ResponsiveImg
                src={nextStill}
                preset="cover"
                alt={nextProject.title}
                className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-700 group-hover:opacity-90 group-hover:scale-[1.02] motion-reduce:transition-none"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 md:p-7">
              <div>
                <p className="text-[11px] tracking-[0.22em] uppercase text-white/60 mb-2">
                  {lang === "es" ? "Siguiente proyecto" : "Next project"}
                </p>
                <p className="font-display text-2xl md:text-3xl font-light tracking-[-0.02em] text-white">
                  {nextProject.title}
                </p>
              </div>
              <ArrowUpRight
                className="mb-1 h-5 w-5 shrink-0 text-white/60 transition group-hover:text-white group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                strokeWidth={1.5}
              />
            </div>
          </Link>
        </section>
      )}

      {/* ── PROYECTOS DE LA MISMA CATEGORÍA ───────────────────── */}
      {sameCatProjects.length > 0 && (
        <section className="border-t border-white/8 px-1.5 sm:px-4 md:px-8 lg:px-12 pt-10 pb-14 md:pt-14 md:pb-20">
          <div className="px-3 sm:px-0 mb-8">
            <p className="text-[11px] tracking-[0.22em] uppercase text-neutral-600 mb-1">
              {lang === "es" ? "Más en" : "More in"}
            </p>
            <h2 className="text-xl sm:text-2xl font-light tracking-tight text-white">
              {catLabel}
            </h2>
          </div>

          <div
            ref={sameCatRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
          >
            {sameCatProjects.map((p, i) => (
              <div
                key={p.id}
                className="reveal-stagger"
                style={{ "--delay": `${i * 70}ms` }}
              >
                <ProjectCard
                  project={p}
                  lang={lang}
                  cardSurface="work"
                  eager={i < 4}
                  index={i}
                  aspectClass="aspect-video"
                  fit="cover"
                  previewCrop={p.preview_crop ?? p.work_crop}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── EXPLORAR OTRAS CATEGORÍAS ─────────────────────────── */}
      {otherCategories.length > 0 && (
        <section
          ref={exploreRef}
          className="reveal border-t border-white/8 px-4 sm:px-6 md:px-10 lg:px-14 py-10 md:py-14"
        >
          <p className="text-[11px] tracking-[0.22em] uppercase text-neutral-600 mb-6">
            {lang === "es" ? "Explorar otras ramas" : "Explore other categories"}
          </p>
          <CategoryExploreLinks
            projects={projects}
            lang={lang}
            excludeCategoryId={project.category}
          />
        </section>
      )}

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
    </div>
  );
}
