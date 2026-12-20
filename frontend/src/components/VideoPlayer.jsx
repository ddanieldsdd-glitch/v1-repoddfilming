import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import Player from "@vimeo/player";
import {
  registerPlayer,
  unregisterPlayer,
  getGlobalMuted,
  getSavedTime,
  pausePlayer,
  resumePlayer,
} from "../lib/videoStore";
import { computeVideoCoverVars, computeLetterboxFillVars } from "../lib/videoCover";

/**
 * Vimeo: @vimeo/player SDK.
 * YouTube (tarjetas / background): IFrame Player API (play/pause al hover).
 * YouTube (hero / interactivo): iframe embed directo (más fiable).
 */
export const VideoPlayer = ({
  url,
  playerKey,
  autoplay = false,
  background = false,
  muted = false,
  loop = false,
  playing,
  className = "",
  testId,
  interactive = true,
  /** Recorta el iframe para llenar el marco. Por defecto sigue a `background`. */
  cover,
  /** Relación ancho/alto real del vídeo (p. ej. desde oEmbed de Vimeo). */
  previewVideoRatio,
  /** Ventana 16:9 sobre el vídeo (miniatura / preview en tarjetas). */
  crop,
  /** 0 = contain, 1 = cover. Por defecto cover completo. */
  coverAmount,
  /** Relación de la imagen útil si el archivo trae bandas negras (llena el marco con ella). */
  pictureRatio,
  onReady,
  onPlay,
  onPause,
  onError,
  onRef,
  /** Primer fotograma pintado (timeupdate), no el evento play. */
  onFirstFrame,
}) => {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytCoveredUntilRef = useRef(0);
  const playingRef = useRef(playing);
  const [ready, setReady] = useState(false);
  const [painted, setPainted] = useState(false);
  const [containerRatio, setContainerRatio] = useState(16 / 9);
  const readyCalledRef = useRef(false);
  const paintedRef = useRef(false);
  const onFirstFrameRef = useRef(onFirstFrame);
  onFirstFrameRef.current = onFirstFrame;
  // Siempre el callback del último render: los eventos del SDK se registran una sola vez.
  const onPlayRef = useRef(onPlay);
  const onPauseRef = useRef(onPause);
  onPlayRef.current = onPlay;
  onPauseRef.current = onPause;

  const vimeoId = extractVimeoId(url);
  const ytId = !vimeoId ? extractYoutubeId(url) : null;
  // API solo en tarjetas (background + control playing); hero usa iframe directo
  const useYtApi = Boolean(ytId && background);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const handleReady = useCallback(() => {
    if (readyCalledRef.current) return;
    readyCalledRef.current = true;
    setReady(true);
    onReady?.();
  }, [onReady]);

  // — Init Vimeo Player via SDK —
  useEffect(() => {
    if (!vimeoId || !containerRef.current) return undefined;

    readyCalledRef.current = false;
    paintedRef.current = false;
    setReady(false);
    setPainted(false);

    const iframe = containerRef.current;
    const player = new Player(iframe);
    playerRef.current = player;

    const safetyTimer = setTimeout(() => {
      handleReady();
    }, 1500);

    player.ready()
      .then(() => {
        if (playerRef.current !== player) return;

        registerPlayer(playerKey, player, { forceMuted: background || muted });
        onRef?.(player, iframe);
        handleReady();

        if (background || getGlobalMuted() || muted) {
          player.setMuted(true).catch(() => {});
        }
        if (background) {
          player.setLoop(true).catch(() => {});
        }

        const currentPlaying = playingRef.current;
        const shouldAutoplay =
          currentPlaying !== false && (autoplay || background || currentPlaying === true);

        const attemptAutoplay = (retries = 0) => {
          if (playerRef.current !== player || !shouldAutoplay) return;
          const saved = getSavedTime(playerKey);
          const resume = () => {
            const seek =
              saved > 0.2 && player.setCurrentTime
                ? player.setCurrentTime(saved).catch(() => {})
                : Promise.resolve();
            return seek.then(() => player.play());
          };
          const start = player.getPaused
            ? player.getPaused().then((paused) => {
                if (!paused || playerRef.current !== player) return undefined;
                return resume();
              })
            : resume();
          Promise.resolve(start).catch(() => {
            if (retries < 8) {
              window.setTimeout(() => attemptAutoplay(retries + 1), 180 + retries * 120);
            }
          });
        };

        if (shouldAutoplay) {
          attemptAutoplay();
        } else {
          player.pause().catch(() => {});
        }
      })
      .catch(() => {
        handleReady();
      });

    const markFrame = () => {
      if (paintedRef.current || playerRef.current !== player) return;
      paintedRef.current = true;
      setPainted(true);
      onFirstFrameRef.current?.();
    };
    const onPlayEvent = () => {
      if (playingRef.current === false) {
        player.pause().catch(() => {});
        return;
      }
      onPlayRef.current?.();
    };
    const onPauseEvent = () => {
      onPauseRef.current?.();
    };
    const onErrorEvent = (err) => {
      console.warn("[VideoPlayer] error:", err?.message || err);
      onError?.(err);
    };
    const onLoadedEvent = () => {
      const currentPlaying = playingRef.current;
      const shouldAutoplay =
        currentPlaying !== false && (autoplay || background || currentPlaying === true);
      if (!shouldAutoplay) {
        player.pause().catch(() => {});
        return;
      }
      if (!player.getPaused) return;
      player
        .getPaused()
        .then((paused) => {
          if (paused && playerRef.current === player) player.play().catch(() => {});
        })
        .catch(() => {});
    };

    player.on("play", onPlayEvent);
    player.on("playing", markFrame);
    player.on("pause", onPauseEvent);
    player.on("timeupdate", markFrame);
    player.on("error", onErrorEvent);
    player.on("loaded", onLoadedEvent);

    return () => {
      clearTimeout(safetyTimer);
      onRef?.(null, null);
      playerRef.current = null;
      pausePlayer(playerKey);
      try {
        player.pause().catch(() => {});
        player.setMuted(true).catch(() => {});
      } catch {}
      unregisterPlayer(playerKey);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vimeoId, playerKey]);

  // — Init YouTube Player via IFrame API (solo tarjetas background) —
  useEffect(() => {
    if (!useYtApi || !containerRef.current) return undefined;

    readyCalledRef.current = false;
    paintedRef.current = false;
    setReady(false);
    setPainted(false);

    let cancelled = false;
    // La API sustituye por un iframe el nodo que recibe: se le da uno propio, fuera de React.
    const mount = document.createElement("div");
    containerRef.current.replaceChildren(mount);
    const host = containerRef.current;
    let chromeTimer = 0;
    let seekTimer = 0;
    ytCoveredUntilRef.current = 0;
    // Bucle propio: antes de acabar se tapa con la foto, vuelve al principio y se
    // descubre otra vez cuando los botones de YouTube ya no están.
    const loopTimer = setInterval(() => {
      const player = ytPlayerRef.current;
      const end = player?.getDuration?.() || 0;
      if (end < 8 || player.getCurrentTime() < end - 2 || Date.now() < ytCoveredUntilRef.current) return;
      ytCoveredUntilRef.current = Date.now() + 600 + YT_CHROME_MS;
      onPauseRef.current?.();
      seekTimer = setTimeout(() => player.seekTo(0, true), 600);
    }, 300);
    const hideCaptions = (player) => {
      try {
        player.unloadModule?.("captions");
        player.setOption?.("captions", "track", {});
      } catch {}
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;

        const shouldMute = background || muted || getGlobalMuted();
        const shouldLoop = loop || background;

        const ytPlayer = new YT.Player(mount, {
          videoId: ytId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            mute: shouldMute ? 1 : 0,
            loop: shouldLoop ? 1 : 0,
            ...(shouldLoop ? { playlist: ytId } : {}),
            fs: 0,
            disablekb: 1,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;

              const adapter = createYoutubeAdapter(event.target);
              playerRef.current = adapter;
              ytPlayerRef.current = event.target;
              registerPlayer(playerKey, adapter, { forceMuted: background || muted });
              onRef?.(adapter, host);

              handleReady();

              if (playingRef.current === true) {
                event.target.playVideo();
              }
            },
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                hideCaptions(event.target);
                if (playingRef.current === false) {
                  event.target.pauseVideo();
                  return;
                }
                if (Date.now() >= ytCoveredUntilRef.current) onPlayRef.current?.();
                // Al arrancar, YouTube enseña sus botones unos segundos: se descubre después.
                if (!paintedRef.current) {
                  paintedRef.current = true;
                  chromeTimer = setTimeout(() => {
                    setPainted(true);
                    onFirstFrameRef.current?.();
                  }, YT_CHROME_MS);
                }
              }
              if (event.data === YT.PlayerState.PAUSED) onPauseRef.current?.();
            },
            onApiChange: (event) => hideCaptions(event.target),
            onError: () => {
              onError?.();
              handleReady();
            },
          },
        });

        ytPlayerRef.current = ytPlayer;
      })
      .catch(() => {
        handleReady();
      });

    return () => {
      cancelled = true;
      clearTimeout(chromeTimer);
      clearInterval(loopTimer);
      clearTimeout(seekTimer);
      onRef?.(null, null);
      playerRef.current = null;
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {}
      host.replaceChildren();
      ytPlayerRef.current = null;
      pausePlayer(playerKey);
      unregisterPlayer(playerKey);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytId, playerKey, useYtApi]);

  // Play / pause (Vimeo SDK y adaptador YouTube API)
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !ready || playing === undefined) return undefined;

    let cancelled = false;
    let busy = false;
    let timer = null;

    if (playing) {
      // Solo se avisa cuando de verdad está en marcha; si el navegador o una pausa
      // cruzada lo frenan, se vuelve a intentar mientras siga pedido.
      const ensure = async () => {
        if (cancelled || busy || document.hidden) return;
        busy = true;
        try {
          await resumePlayer(playerKey, timer ? Infinity : 0);
          const paused = player.getPaused ? await player.getPaused() : false;
          if (!cancelled && !paused && Date.now() >= ytCoveredUntilRef.current) onPlayRef.current?.();
        } catch {
          /* siguiente intento */
        } finally {
          busy = false;
        }
      };
      ensure();
      if (background) timer = window.setInterval(ensure, 1200);
    } else {
      pausePlayer(playerKey);
      player
        .pause()
        .then(() => {
          if (!cancelled) onPauseRef.current?.();
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
    };
  }, [playing, ready, playerKey, background]);

  const vimeoSrc = useMemo(() => {
    if (!vimeoId) return null;
    return buildVimeoSrc(vimeoId, {
      autoplay,
      background,
      muted: muted || background,
      loop: loop || background,
      controls: !background,
    });
    // El mute en caliente no debe recargar el iframe (reinicia el vídeo).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vimeoId, autoplay, background, loop]);
  const ytSrc = useMemo(() => {
    if (!ytId || useYtApi) return null;
    return buildYtSrc(ytId, { autoplay, muted, background, loop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytId, useYtApi, autoplay, background, loop]);

  if (!vimeoId && !ytId) {
    return (
      <div
        data-testid={testId}
        className={`flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 text-neutral-500 text-sm ${className}`}
      >
        Video URL invalid
      </div>
    );
  }

  const iframeCls = `absolute inset-0 h-full w-full border-0 bg-black [color-scheme:dark] ${interactive ? "" : "pointer-events-none"}`;
  const shouldCover = cover === true;

  useEffect(() => {
    if (!shouldCover || !wrapperRef.current) return undefined;

    const el = wrapperRef.current;
    const read = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setContainerRatio(width / height);
      }
    };

    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();

    return () => ro.disconnect();
  }, [shouldCover]);

  const coverStyle = useMemo(() => {
    if (!shouldCover) return undefined;
    if (pictureRatio) {
      return computeLetterboxFillVars({
        pictureRatio,
        fileRatio: previewVideoRatio,
        containerRatio,
      });
    }
    return computeVideoCoverVars({
      previewVideoRatio,
      containerRatio,
      crop,
      coverAmount,
    });
  }, [shouldCover, previewVideoRatio, containerRatio, crop, coverAmount, pictureRatio]);

  // La capa negra tapa la carga. En un reproductor con controles se quita en cuanto está listo:
  // el iframe directo de YouTube nunca avisa del primer fotograma, y si el navegador bloquea
  // el autoplay hay que poder ver el botón de play.
  const uncovered = painted || (ready && interactive && !background);

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full h-full bg-black ${shouldCover ? "video-bg-cover" : ""} ${useYtApi ? "video-bg-yt" : ""} ${className} ${interactive ? "" : "pointer-events-none"}`}
      data-testid={testId}
      style={coverStyle}
    >
      {vimeoId ? (
        <iframe
          ref={containerRef}
          src={vimeoSrc || ""}
          title="Video player"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          onLoad={background ? handleReady : undefined}
          className={iframeCls}
        />
      ) : useYtApi ? (
        <div
          ref={containerRef}
          className={`absolute inset-0 h-full w-full overflow-hidden bg-black ${interactive ? "" : "pointer-events-none"}`}
        />
      ) : (
        <iframe
          ref={containerRef}
          src={ytSrc || ""}
          title="Video player"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          onLoad={handleReady}
          className={iframeCls}
        />
      )}
      <div
        className={`pointer-events-none absolute inset-0 z-[2] bg-black transition-opacity duration-500 ${uncovered ? "opacity-0" : "opacity-100"}`}
      />
    </div>
  );
};

/* — Helpers — */

const YT_CHROME_MS = 3800;

let ytApiPromise = null;

const loadYouTubeApi = () => {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => reject(new Error("YouTube API failed to load"));
    document.head.appendChild(tag);
  });

  return ytApiPromise;
};

const createYoutubeAdapter = (player) => ({
  /** Sigue en marcha tapado: cada arranque volvería a enseñar los botones de YouTube. */
  keepAlive: true,
  play: () =>
    new Promise((resolve, reject) => {
      try {
        player.playVideo();
        resolve();
      } catch (err) {
        reject(err);
      }
    }),
  pause: () =>
    new Promise((resolve) => {
      try {
        player.pauseVideo();
      } catch {}
      resolve();
    }),
  setMuted: (val) =>
    new Promise((resolve) => {
      try {
        if (val) player.mute();
        else player.unMute();
      } catch {}
      resolve();
    }),
  getCurrentTime: async () => player.getCurrentTime(),
  setCurrentTime: async (seconds) => player.seekTo(seconds, true),
  getPaused: () =>
    new Promise((resolve) => {
      try {
        const state = player.getPlayerState();
        resolve(
          state !== window.YT.PlayerState.PLAYING &&
            state !== window.YT.PlayerState.BUFFERING,
        );
      } catch {
        resolve(true);
      }
    }),
});

const extractVimeoId = (url) => {
  const m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
};

const extractYoutubeId = (url) => {
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/,
  );
  return m ? m[1] : null;
};

const buildVimeoSrc = (id, { autoplay, background, muted, loop, controls = true }) => {
  const params = new URLSearchParams({
    title: "0",
    byline: "0",
    portrait: "0",
    dnt: "1",
    color: "000000",
    transparent: "0",
    playsinline: "1",
  });
  if (autoplay) params.set("autoplay", "1");
  if (background) {
    params.set("background", "1");
  } else if (controls) {
    params.set("controls", "1");
    params.set("pip", "1");
  }
  if (background || muted) params.set("muted", "1");
  else if (getGlobalMuted()) params.set("muted", "1");
  if (loop || background) {
    params.set("loop", "1");
    params.set("autopause", "0");
  }
  return `https://player.vimeo.com/video/${id}?${params.toString()}`;
};

const buildYtSrc = (id, { autoplay, muted, background, loop }) => {
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    enablejsapi: "1",
    playsinline: "1",
  });
  if (autoplay) params.set("autoplay", "1");
  if (getGlobalMuted() || muted || background) params.set("mute", "1");
  if (loop || background) {
    params.set("loop", "1");
    params.set("playlist", id);
  }
  if (background) params.set("controls", "0");
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
};
