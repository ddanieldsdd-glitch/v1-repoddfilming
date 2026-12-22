import { useRef, useMemo, useEffect, useCallback, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Award, ChevronDown, Globe, Link2, Newspaper } from "lucide-react";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { VideoPlayer } from "../components/VideoPlayer";
import { isCrawler } from "../lib/crawler";
import { getActiveCategories } from "../lib/contentStore";
import { ProjectCard } from "../components/ProjectCard";
import { CategoryExploreLinks } from "../components/CategoryExploreLinks";
import { ImageLightbox } from "../components/ImageLightbox";
import { useImageLightbox } from "../hooks/useImageLightbox";
import { optimizeCloudinaryUrl, cloudinaryResponsive, IMG, STILL_PRESETS, COVER_PRESET, prefetchCloudinaryImages } from "../lib/cloudinary";
import { getProjectVideoUrl, buildProjectVideoGraph } from "../lib/videoSeo";
import { getAlternates } from "../lib/seo";
import { getDetailRecognitions } from "../lib/recognitions";
import { getProjectLinks, linkHost, linkTypeLabel } from "../lib/projectLinks";
import { splitProjectCredits, getTechnicalNotes, getBrandLogos, getMobileCredits, getProjectBrands, sheetLabel } from "../lib/projectSheet";
import { CodedLines } from "../components/CodedLines";
import { BrandLogo } from "../components/BrandLogo";
import { LinkPill } from "../components/LinkPill";
import { getLinkStyle, resolveLinkVisual, watchLinkLabel } from "../lib/linkStyles";
import { getWatchLinks } from "../lib/watchLinks";

const LINK_ICONS = { press: Newspaper, festival: Award, other: Link2 };

/** Clases de una fila (o del botón) según se vea en móvil y en escritorio. */
const showOn = (mobile, desktop, display) => {
  if (mobile && desktop) return display.base;
  if (mobile) return `${display.base} md:hidden`;
  return desktop ? `hidden ${display.md}` : "hidden";
};
const ROW = { base: "contents", md: "md:contents" };
const TOGGLE = { base: "flex", md: "md:flex" };

/** Con una sola fila plegada, el botón ocuparía lo mismo que la fila: se deja a la vista. */
const worthFolding = (n) => (n > 1 ? n : 0);

/**
 * Filas «etiqueta → valor» de créditos y notas técnicas, con un «Ver más».
 * `foldMobile` / `foldDesktop` marcan las filas que se pliegan en cada tamaño.
 */
const SheetList = ({ rows, id, lang }) => {
  const [open, setOpen] = useState(false);
  const mobile = worthFolding(rows.filter((r) => r.foldMobile).length);
  const desktop = rows.filter((r) => r.foldDesktop).length;
  const more = lang === "es" ? "Ver más" : "Show more";
  return (
    <>
      <dl id={id} className="grid grid-cols-[8.75rem_1fr] sm:grid-cols-[minmax(6.5rem,auto)_1fr] gap-x-4 sm:gap-x-5 border-t border-white/[0.06]">
        {rows.map((r) => (
          <div key={r.label} className={showOn(open || !mobile || !r.foldMobile, open || !r.foldDesktop, ROW)}>
            <dt className="py-2.5 sm:py-2 border-b border-white/[0.06] text-[10px] tracking-[0.14em] sm:tracking-[0.2em] uppercase text-neutral-500 leading-[1.9]">
              {r.label}
            </dt>
            <dd className="py-2.5 sm:py-2 border-b border-white/[0.06] text-[14px] sm:text-[13px] leading-snug text-neutral-200 min-w-0">{r.value}</dd>
          </div>
        ))}
      </dl>
      {(mobile > 0 || desktop > 0) && (
        <button
          type="button"
          data-testid={`${id}-toggle`}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className={`${showOn(mobile > 0, desktop > 0, TOGGLE)} w-full min-h-[44px] items-center justify-between text-[10px] tracking-[0.2em] uppercase text-neutral-400 outline-none transition-colors hover:text-white focus-visible:ring-1 focus-visible:ring-white/40`}
          style={{ WebkitTapHighlightColor: "transparent" }}
        >
          {open ? (
            <span>{lang === "es" ? "Ver menos" : "Show less"}</span>
          ) : (
            <>
              <span className="md:hidden">{more} ({mobile})</span>
              <span className="hidden md:inline">{more} ({desktop})</span>
            </>
          )}
          <ChevronDown className={`h-4 w-4 text-white/45 transition-transform duration-300 ${open ? "rotate-180" : ""}`} strokeWidth={1.5} />
        </button>
      )}
    </>
  );
};

/** A partir de este número de créditos, «Ver más» sale también en ordenador. */
const DESKTOP_CREDITS = 6;

/** Notas técnicas a la vista en el móvil: cámara y ópticas. */
const MOBILE_NOTES = 2;

/** Créditos: en móvil, dirección y producción; en escritorio se pliegan los secundarios si hay muchos. */
const creditRows = ({ main, more }) => {
  const all = [...main, ...more];
  const mobile = getMobileCredits(all);
  const many = all.length > DESKTOP_CREDITS;
  return all.map((c) => ({
    label: c.label,
    foldMobile: !mobile.includes(c),
    foldDesktop: many && more.includes(c),
    value: c.names.map((n, i) => <span key={`${n}-${i}`} className="block">{n}</span>),
  }));
};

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

/** «Festival · Festival de San Sebastián»: el tipo sobra si el nombre ya empieza por él. */
const repeatsType = (link, lang) =>
  (link.label || "").toLowerCase().startsWith((linkTypeLabel(link.type, lang) || "").toLowerCase());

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

    const pageUrl = getAlternates(`/project/${project.slug}`)[lang];
    const scriptId = "project-jsonld";
    // Carga directa de la URL: api/og.js ya sirvió el JSON-LD con la fecha y
    // duración reales de Vimeo. No duplicarlo con datos distintos.
    const fromServer = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    ).some((el) => el.id !== scriptId && el.textContent.includes(`${pageUrl}#webpage`));
    if (fromServer) return undefined;

    const graph = buildProjectVideoGraph(project, pageUrl, content.site?.name || "Dani Díaz", lang);

    document.getElementById(scriptId)?.remove();

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = scriptId;
    script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(script);

    return () => document.getElementById(scriptId)?.remove();
  }, [project, content.site?.name, lang]);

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
  const hasStills = project.stills && project.stills.length > 0;
  const hasBts = project.bts && project.bts.length > 0;
  const detailRecognitions = getDetailRecognitions(project);
  const nextStill =
    nextProject &&
    ((nextProject.cover && !isVideoUrl(nextProject.cover) && nextProject.cover) ||
      nextProject.stills?.[0] ||
      nextProject.poster);
  // Crawlers: sin fotograma encima del reproductor. Googlebot no reproduce el
  // vídeo, así que el fotograma no se quitaría y solo vería una imagen fija.
  const heroStill = !isCrawler() && (
    (project.cover && !isVideoUrl(project.cover) && project.cover) ||
    project.stills?.[0] ||
    getVimeoPosterUrl(heroVideoUrl));
  const hasRecognitions = detailRecognitions.length > 0;
  const projectLinks = getProjectLinks(project, content.site);
  const credits = splitProjectCredits(project, lang);
  const technical = getTechnicalNotes(project, lang);
  const hasSheet = credits.main.length > 0 || technical.rows.length > 0;
  const watchLinks = getWatchLinks(project);
  const hasLinks = projectLinks.length > 0 || watchLinks.length > 0 || hasBts;
  const hasDetails = hasLinks || hasSheet;
  const textColumn = project.poster ? "col-span-2 md:col-span-1 md:col-start-2" : "";
  const brandLogos = getBrandLogos(content.site);
  const projectBrands = getProjectBrands(project).filter((b) => brandLogos[b.id]);
  const synopsis = (tr(project.synopsis, lang) || "").trim();
  const typeLabel = tr(project.type, lang);
  // «Ficción · Cortometraje de Ficción»: si el tipo ya nombra la categoría, basta con el tipo.
  const repeatsCategory = (typeLabel || "").toLowerCase().includes((catLabel || "").toLowerCase());
  const eyebrow = [!(typeLabel && repeatsCategory) && catLabel, typeLabel].filter(Boolean).join(" · ");

  /** Premios: en fila bajo el título; en el móvil, bajo el cartel y el título, a todo el ancho. */
  const renderRecognitions = (className) =>
    hasRecognitions && (
      <ul aria-label={tr(T.project.recognitions, lang)} className={`flex-wrap items-center ${className}`}>
        {detailRecognitions.map((item, i) => (
          <li key={`${item.url}-${i}`} className="flex">
            <button
              type="button"
              onClick={() => openRecognitionsGallery(i)}
              className="flex items-center rounded opacity-70 outline-none transition-opacity duration-300 hover:opacity-100 focus-visible:ring-1 focus-visible:ring-white/40"
              style={{ WebkitTapHighlightColor: "transparent" }}
              aria-label={
                lang === "es"
                  ? `Ampliar reconocimiento ${i + 1} de ${detailRecognitions.length}`
                  : `Expand recognition ${i + 1} of ${detailRecognitions.length}`
              }
            >
              <BrandLogo url={item.url} white="plate" className="grayscale" />
            </button>
          </li>
        ))}
      </ul>
    );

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

      {/* ── FICHA: cartel fijo | título, sinopsis, enlaces, créditos y técnica. Debajo, los
             fotogramas; en el móvil suben justo detrás de la sinopsis ── */}
      <section
        ref={metaRef}
        data-testid="project-sheet"
        className={`reveal px-4 sm:px-6 md:px-10 lg:px-14 pt-7 pb-12 md:pt-10 md:pb-14 grid gap-x-5 md:gap-x-10 lg:gap-x-16 gap-y-6 md:gap-y-7 md:grid-rows-[auto_auto_1fr] md:items-start ${
          project.poster ? "grid-cols-[92px_minmax(0,1fr)] md:grid-cols-[minmax(0,280px)_1fr] lg:grid-cols-[minmax(0,340px)_1fr]" : "grid-cols-1"
        }`}
      >
        {/* Título */}
        <div className={`min-w-0 row-start-1 ${project.poster ? "col-start-2 self-end md:self-start" : ""}`}>
          <p className="text-[10px] md:text-[11px] tracking-[0.14em] md:tracking-[0.22em] uppercase text-neutral-500 mb-2.5">
            {eyebrow}{project.year && ` — ${project.year}`}
          </p>
          <h1
            data-testid="project-title"
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-light tracking-tight leading-none text-white max-w-4xl"
          >
            {project.title}
          </h1>
          {renderRecognitions("hidden md:flex mt-6 gap-x-5 gap-y-3 [--logo:42px]")}
        </div>

        {/* Cartel: pequeño junto al título en móvil; grande y fijo en escritorio */}
        {project.poster && (
          // La columna ocupa el alto de la ficha y frena al cartel antes de los fotogramas.
          <div className="col-start-1 row-start-1 md:row-span-3 md:self-stretch">
            <div className="md:sticky md:top-24">
              <button
                type="button"
                onClick={() => openLightbox([project.poster], 0, "poster")}
                data-testid="project-poster"
                className="group block overflow-hidden rounded-lg ring-1 ring-white/10 hover:ring-white/30 transition-all duration-300 w-full aspect-[2/3] relative outline-none"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                <img
                  src={oimg(project.poster, IMG.poster)}
                  alt="poster"
                  width={720}
                  height={1080}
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
            </div>
          </div>
        )}

        {/* Premios (móvil) y sinopsis */}
        <div className={`min-w-0 row-start-2 ${textColumn}`}>
          {renderRecognitions("flex md:hidden mb-6 gap-x-3.5 gap-y-3 [--logo:34px]")}
          <div
            data-testid="project-synopsis"
            className="max-w-5xl text-[15px] md:text-base leading-relaxed text-neutral-400"
          >
            {synopsis.split(/\n\s*\n/).map((text, i) => (
              <p key={i} className="mb-4 last:mb-0 whitespace-pre-line">
                {text}
              </p>
            ))}
          </div>
        </div>

        {/* Enlaces, créditos y notas técnicas */}
        {hasDetails && (
          <div className={`min-w-0 row-start-4 md:row-start-3 ${textColumn}`}>
            {/* Prensa, festivales, plataformas y BTS, en una sola tira */}
            {hasLinks && (
              <div data-testid="project-links">
                <h2 className="mb-3 text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
                  {tr(T.project.links, lang)}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {projectLinks.map((link, i) => (
                    <LinkPill
                      key={`${link.href}-${i}`}
                      href={link.href}
                      visual={resolveLinkVisual({ ...link, siteStyle: content.site.link_style })}
                      prefix={repeatsType(link, lang) ? "" : linkTypeLabel(link.type, lang)}
                      label={link.label}
                      ariaLabel={`${linkTypeLabel(link.type, lang)} · ${link.label} — ${linkHost(link.href)}`}
                      Icon={LINK_ICONS[link.type] || Link2}
                    />
                  ))}
                  {watchLinks.map((link) => {
                    const visual = resolveLinkVisual({
                      style: link.style,
                      siteStyle: content.site.link_style,
                      image: link.image,
                      logo: link.logo || (link.platform && brandLogos[link.platform.id]) || "",
                      name: link.platform?.name,
                    });
                    return (
                      <LinkPill
                        key={link.href}
                        href={link.href}
                        visual={visual}
                        label={watchLinkLabel(link, visual.hasMark, lang)}
                        ariaLabel={`${watchLinkLabel(link, false, lang)} — ${link.host}`}
                        Icon={Globe}
                        testId={`project-link-${link.role}`}
                      />
                    );
                  })}
                  {hasBts && (
                    <LinkPill
                      onClick={() => openLightbox(project.bts, 0, "bts")}
                      visual={resolveLinkVisual({
                        style: getLinkStyle("", content.site.link_style).id === "text" ? "text" : "image",
                        image: project.bts[0],
                      })}
                      label={`BTS · ${project.bts.length}`}
                      ariaLabel={lang === "es" ? `Ver detrás de cámara (${project.bts.length})` : `View behind the scenes (${project.bts.length})`}
                      arrow={false}
                      testId="project-bts"
                    />
                  )}
                </div>
              </div>
            )}

            {hasSheet && (
              <div className={`${hasLinks ? "mt-9 md:mt-10" : "md:mt-3"} grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-10 lg:gap-12`}>
                {credits.main.length > 0 && (
                  <div>
                    <h2 className="mb-3 text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
                      {sheetLabel("credits", lang)}
                    </h2>
                    <SheetList id="project-credits" rows={creditRows(credits)} lang={lang} />
                  </div>
                )}
                {technical.rows.length > 0 && (
                  <div>
                    <h2 className="mb-3 text-[11px] font-medium tracking-[0.22em] uppercase text-neutral-500">
                      {sheetLabel("technical", lang)}
                    </h2>
                    <SheetList
                      id="project-technical"
                      lang={lang}
                      rows={technical.rows.map((r, i) => ({
                        label: r.label,
                        foldMobile: i >= MOBILE_NOTES,
                        value: r.lines ? (
                          <CodedLines lines={r.lines} />
                        ) : (
                          r.value
                        ),
                      }))}
                    />
                    {projectBrands.length > 0 && (
                      <ul
                        data-testid="project-brands"
                        aria-label={lang === "es" ? "Rodado con" : "Shot with"}
                        className="mt-5 flex min-h-[1rem] flex-wrap items-center gap-x-6 gap-y-3 [--logo:24px] md:[--logo:26px]"
                      >
                        {projectBrands.map((b) => (
                          <li key={b.id} className="flex items-center" title={b.name}>
                            <BrandLogo url={brandLogos[b.id]} name={b.name} className="[&>img]:opacity-60" />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── GALERÍA DE STILLS (casi a sangre: se sale un poco del margen de la ficha) ── */}
        {hasStills && (
          <div
            data-testid="project-stills"
            className="col-span-full row-start-3 md:row-start-4 min-w-0 -mx-2.5 sm:-mx-2 mt-1 mb-3 md:mt-9 md:mb-0"
          >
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
          </div>
        )}
      </section>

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
