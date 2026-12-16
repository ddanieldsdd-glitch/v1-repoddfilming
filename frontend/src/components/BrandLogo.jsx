import { useEffect, useState } from "react";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";
import { whitenLogo } from "../lib/logoMask";

const MAX_SIDE = 480;
const cache = new Map(); // url → Promise<{ src, ratio, filter }>

function processLogo(url, white) {
  const key = `${white}|${url}`;
  if (cache.has(key)) return cache.get(key);
  const src = optimizeCloudinaryUrl(url, { width: MAX_SIDE }).replace("f_auto", "f_png");

  const load = (cors) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      if (cors) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const promise = load(true)
    .then((img) => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight, 1));
      const w = Math.max(1, Math.round((img.naturalWidth || MAX_SIDE) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || MAX_SIDE) * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const source = ctx.getImageData(0, 0, w, h);
      const result = whitenLogo(source.data, w, h);
      if (!result) return { src, ratio: w / h, filter: false };
      // "plate": solo se toca lo que trae fondo o placa; el resto conserva su dibujo.
      const recolor = white === "plate" ? result.kind !== "glyph" : white;
      if (recolor) source.data.set(result.data);
      const { box } = result;
      canvas.width = box.w;
      canvas.height = box.h;
      ctx.putImageData(source, -box.x, -box.y);
      return { src: canvas.toDataURL("image/png"), ratio: box.w / box.h, filter: false };
    })
    // Servidor sin CORS: se enseña tal cual, con el filtro CSS de siempre.
    .catch(() => load(false).then((img) => ({ src, ratio: img.naturalWidth / img.naturalHeight || 2, filter: white === true })));

  cache.set(key, promise);
  promise.catch(() => cache.delete(key));
  return promise;
}

/**
 * Logo en blanco, sin márgenes sobrantes y con tamaño óptico parejo: los alargados
 * salen más bajos y los compactos más altos. El tamaño va en la variable CSS
 * `--logo` (lado de un logo cuadrado), p. ej. className="[--logo:36px]".
 * white="plate" solo limpia los que traen fondo (premios: el laurel conserva su detalle).
 */
export const BrandLogo = ({ url, name = "", white = true, className = "", fallback = null }) => {
  const [logo, setLogo] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setLogo(null);
    setFailed(false);
    processLogo(url, white)
      .then((next) => alive && setLogo(next))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [url, white]);

  if (failed) return fallback;
  const k = logo ? 1 / Math.sqrt(Math.max(logo.ratio, 1)) : 0.6;
  return (
    <span
      className={`inline-block shrink-0 transition-opacity duration-500 ${logo ? "opacity-100" : "opacity-0"} ${className}`}
      // Ancho explícito: con aspect-ratio, Safari reserva el ancho natural de la imagen y apila los logos.
      style={{
        height: `calc(var(--logo, 36px) * ${k.toFixed(3)})`,
        width: `calc(var(--logo, 36px) * ${(k * (logo?.ratio || 2)).toFixed(3)})`,
      }}
    >
      {logo && (
        <img
          src={logo.src}
          alt={name}
          draggable={false}
          className={`block h-full w-full object-contain ${logo.filter ? "[filter:grayscale(1)_brightness(0)_invert(1)]" : ""}`}
        />
      )}
    </span>
  );
};
