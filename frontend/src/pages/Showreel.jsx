import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Volume2, VolumeX, Maximize, Minimize } from "lucide-react";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { VideoPlayer } from "../components/VideoPlayer";
import { getVimeoPosterUrl } from "../lib/vimeo";
import { getSiteDescription } from "../lib/seo";
import { parseVideoUrl } from "../lib/videoSeo";
import { getPlayer } from "../lib/videoStore";

function ControlButton({ onClick, label, ariaLabel, active = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={active}
      className={`flex min-h-12 min-w-[7.5rem] items-center justify-center gap-2 rounded-full border px-4 text-[11px] font-medium tracking-[0.12em] uppercase backdrop-blur-md transition active:scale-95 ${
        active
          ? "border-white/40 bg-white/15 text-white"
          : "border-white/20 bg-black/50 text-white/90 hover:border-white/35 hover:bg-black/70"
      }`}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export default function Showreel() {
  const content = useContent();
  const [lang] = useLang();
  const playerWrapRef = useRef(null);
  const [muted, setMuted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const url = content.site?.showreel_url;
  const watchVideo = parseVideoUrl(url);
  const poster = getVimeoPosterUrl(url) || watchVideo?.defaultThumbnail;
  const name = content.site?.name || "Dani Díaz";
  const title = `${tr(T.hero.showreel, lang)} — ${name}`;
  const description =
    lang === "es"
      ? `Showreel de ${name}, Director de Fotografía. Selección de trabajos en ficción, documental, publicidad y videoclips.`
      : `Showreel by ${name}, Cinematographer. A selection of fiction, documentary, commercials and music videos.`;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const syncExpanded = () => {
      const nativeFs = Boolean(document.fullscreenElement);
      setExpanded(nativeFs);
    };
    document.addEventListener("fullscreenchange", syncExpanded);
    document.addEventListener("webkitfullscreenchange", syncExpanded);
    return () => {
      document.removeEventListener("fullscreenchange", syncExpanded);
      document.removeEventListener("webkitfullscreenchange", syncExpanded);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        if (expanded) setExpanded(false);
        else window.history.back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  useEffect(() => {
    if (!watchVideo) return undefined;
    // El servidor (api/og.js) ya inyecta el VideoObject del showreel con la
    // fecha real de Vimeo; no duplicarlo con datos distintos.
    const serverJsonLd = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    ).some((el) => el.id !== "showreel-jsonld" && el.textContent.includes("/showreel#video"));
    if (serverJsonLd) return undefined;

    const thumb = poster || content.site?.logo_white || "";
    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": "https://ddanidiaz.com/showreel#webpage",
          url: "https://ddanidiaz.com/showreel",
          name: title,
          description: getSiteDescription(content, lang) || description,
          inLanguage: lang,
          mainEntity: { "@id": "https://ddanidiaz.com/showreel#video" },
        },
        {
          "@type": "VideoObject",
          "@id": "https://ddanidiaz.com/showreel#video",
          name: title,
          description,
          thumbnailUrl: thumb,
          contentUrl: watchVideo.contentUrl,
          embedUrl: watchVideo.embedUrl,
          url: "https://ddanidiaz.com/showreel",
          isPartOf: { "@id": "https://ddanidiaz.com/showreel#webpage" },
          uploadDate: "2024-01-01T00:00:00+00:00",
        },
      ],
    };

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "showreel-jsonld";
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => document.getElementById("showreel-jsonld")?.remove();
  }, [content, lang, watchVideo, poster, title, description]);

  const requestNativeFullscreen = useCallback(async (el) => {
    if (!el) return false;
    const req =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.webkitEnterFullscreen;
    if (!req) return false;
    try {
      await req.call(el);
      return true;
    } catch {
      return false;
    }
  }, []);

  const exitNativeFullscreen = useCallback(async () => {
    const exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.webkitCancelFullScreen;
    if (!exit) return false;
    try {
      await exit.call(document);
      return true;
    } catch {
      return false;
    }
  }, []);

  const toggleMute = useCallback(async () => {
    const player = getPlayer("showreel-page");
    if (!player) return;
    const next = !muted;
    try {
      await player.setMuted(next);
      if (!next) await player.setVolume(0.85);
      setMuted(next);
    } catch {}
  }, [muted]);

  const toggleExpand = useCallback(async () => {
    const player = getPlayer("showreel-page");
    const el = playerWrapRef.current;

    if (expanded) {
      try {
        if (player?.exitFullscreen) await player.exitFullscreen();
      } catch {}
      await exitNativeFullscreen();
      setExpanded(false);
      return;
    }

    try {
      if (player?.requestFullscreen) {
        await player.requestFullscreen();
        setExpanded(true);
        return;
      }
    } catch {}

    if (await requestNativeFullscreen(el)) {
      setExpanded(true);
      return;
    }

    setExpanded(true);
  }, [expanded, exitNativeFullscreen, requestNativeFullscreen]);

  const handlePlayerReady = useCallback(() => {
    const player = getPlayer("showreel-page");
    if (!player) return;
    try {
      player.setMuted(false).catch(() => {});
      player.setVolume(0.85).catch(() => {});
      player.play().catch(() => {});
      setMuted(false);
    } catch {}
  }, []);

  if (!url) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center px-6">
        <Link
          to="/"
          className="text-sm text-white/50 hover:text-white border-b border-white/30 pb-1"
          aria-label={lang === "es" ? "Volver al inicio" : "Back to home"}
        >
          ←
        </Link>
      </div>
    );
  }

  const muteLabel = muted
    ? lang === "es"
      ? "Sonido"
      : "Unmute"
    : lang === "es"
      ? "Silenciar"
      : "Mute";

  const expandLabel = expanded
    ? lang === "es"
      ? "Reducir"
      : "Shrink"
    : lang === "es"
      ? "Ampliar"
      : "Expand";

  return (
    <div
      data-testid="showreel-page"
      className="fixed inset-0 z-40 flex flex-col pt-[calc(env(safe-area-inset-top,0px)+3.5rem)] md:pt-[calc(env(safe-area-inset-top,0px)+4.5rem)]"
    >
      {/* Título visible: deja claro que es el reel, alineado con el reproductor */}
      {!expanded && (
        <header className="mx-auto w-full max-w-5xl shrink-0 px-4 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-2 md:pt-8 ">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-white/45 mb-1.5 sm:mb-2">
              {name} · {tr(content.site?.title, lang)}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light tracking-[-0.035em] leading-[0.9] text-white">
              Showreel
            </h1>
          </div>
        </header>
      )}
      {expanded && <h1 className="sr-only">{title}</h1>}

      <div className="flex flex-1 min-h-0 items-stretch justify-center sm:items-center sm:px-6 sm:pb-10 sm:pt-4">
        <div
          ref={playerWrapRef}
          className={`hero-player showreel-player relative flex min-h-0 w-full flex-col bg-black overflow-hidden ${
            expanded
              ? "fixed inset-0 z-[55] max-h-none rounded-none"
              : "h-full max-h-none flex-1 sm:h-auto sm:max-h-[calc(100svh-17rem)] md:max-h-[calc(100svh-19rem)] sm:flex-none sm:aspect-video sm:max-w-5xl sm:rounded-2xl sm:shadow-[0_32px_100px_-24px_rgba(0,0,0,0.95)] sm:ring-1 sm:ring-white/10"
          }`}
        >
          <div className="relative min-h-0 flex-1">
            <VideoPlayer
              url={url}
              playerKey="showreel-page"
              autoplay
              muted={false}
              className="absolute inset-0 h-full w-full"
              testId="showreel-player"
              interactive
              onReady={handlePlayerReady}
              onFirstFrame={() => setFrameReady(true)}
            />
            {poster && (
              <img
                src={poster}
                alt=""
                className={`pointer-events-none absolute inset-0 z-[2] h-full w-full bg-black object-cover transition-opacity duration-500 ${
                  frameReady ? "opacity-0" : "opacity-100"
                }`}
              />
            )}
          </div>

          {/* Barra táctil — siempre visible encima del vídeo (móvil + desktop) */}
          <div
            className="relative z-30 flex shrink-0 items-center justify-center gap-3 border-t border-white/10 bg-black/85 px-4 py-3 backdrop-blur-md sm:gap-4 sm:py-4"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
          >
            <ControlButton
              onClick={toggleMute}
              label={muteLabel}
              ariaLabel={muteLabel}
              active={muted}
            >
              {muted ? (
                <VolumeX className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              ) : (
                <Volume2 className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              )}
            </ControlButton>
            <ControlButton
              onClick={toggleExpand}
              label={expandLabel}
              ariaLabel={expandLabel}
              active={expanded}
            >
              {expanded ? (
                <Minimize className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              ) : (
                <Maximize className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              )}
            </ControlButton>
          </div>
        </div>
      </div>
    </div>
  );
}
