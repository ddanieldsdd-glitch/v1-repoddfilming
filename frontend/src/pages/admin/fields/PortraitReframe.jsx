import { useRef, useState } from "react";
import { PORTRAIT_ASPECT, needsPortraitCrop, portraitCrop } from "../../../lib/aboutGallery";
import { cropImageStyle, normalizeCrop } from "../../../lib/crop";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";

const btn = "border px-3 py-1.5 text-[13px] transition-colors";
const MIN_ZOOM = 0.35;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Mueve la ventana sin que se salga de la foto. */
const place = (win, x, y) => ({ ...win, x: clamp(x, 0, 1 - win.w), y: clamp(y, 0, 1 - win.h) });

/**
 * Encuadre vertical de una foto de «Sobre mí». Se arrastra el marco sobre la foto entera
 * y se acerca con el deslizador. Con una foto horizontal sin encuadrar se abre solo.
 */
export const PortraitReframe = ({ url, crop, onChange }) => {
  const [dims, setDims] = useState(null);
  const [open, setOpen] = useState(null); // null = todavía no lo ha tocado el usuario
  const [draft, setDraft] = useState(null);
  const areaRef = useRef(null);
  const drag = useRef(null);
  const src = optimizeCloudinaryUrl(url, { width: 1000 });

  const pending = !!dims && !crop && needsPortraitCrop(dims.w, dims.h);
  const isOpen = open ?? pending;
  const full = dims && portraitCrop(0.5, 0.5, 1, dims.w, dims.h);
  const win = draft || (crop ? normalizeCrop(crop) : full);
  const zoom = full && win ? win.h / full.h : 1;

  const setZoom = (z) => {
    const next = { ...win, w: full.w * z, h: full.h * z };
    // Acerca o aleja desde el centro de la ventana actual.
    setDraft(place(next, win.x + (win.w - next.w) / 2, win.y + (win.h - next.h) / 2));
  };

  const onPointerDown = (e) => {
    const box = areaRef.current.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width;
    const py = (e.clientY - box.top) / box.height;
    const inside = px >= win.x && px <= win.x + win.w && py >= win.y && py <= win.y + win.h;
    // Pulsando fuera del marco, salta a ese punto.
    const start = inside ? win : place(win, px - win.w / 2, py - win.h / 2);
    drag.current = { box, dx: px - start.x, dy: py - start.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft(start);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    setDraft(place(win, (e.clientX - d.box.left) / d.box.width - d.dx, (e.clientY - d.box.top) / d.box.height - d.dy));
  };
  const onKeyDown = (e) => {
    const step = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
    if (!step) return;
    e.preventDefault();
    setDraft(place(win, win.x + step[0], win.y + step[1]));
  };
  const close = () => {
    setDraft(null);
    setOpen(false);
  };

  return (
    <div data-testid="portrait-reframe" className={`border p-3 ${pending ? "border-amber-300/40 bg-amber-300/[0.04]" : "border-white/10"}`}>
      {/* Solo para saber la proporción real de la foto */}
      {!dims && <img src={src} alt="" className="hidden" onLoad={(e) => setDims({ w: e.target.naturalWidth, h: e.target.naturalHeight })} />}

      <div className="flex items-center gap-4">
        {/* Cerrado: la foto tal como sale en la web */}
        {dims && !isOpen && (
          <div data-testid="portrait-thumb" className="relative w-20 shrink-0 overflow-hidden rounded bg-neutral-900" style={{ aspectRatio: PORTRAIT_ASPECT }}>
            <img src={src} alt="" style={cropImageStyle(win)} />
          </div>
        )}
        <p className={`min-w-0 flex-1 text-[13px] ${pending ? "text-amber-200" : "text-neutral-500"}`}>
          {pending
            ? "Foto horizontal: elige qué parte se ve en vertical. Mientras tanto sale centrada."
            : crop
              ? "Así se ve en la web, con tu encuadre."
              : "Así se ve en la web, en vertical (2:3)."}
        </p>
        {dims && !isOpen && (
          <button type="button" className={`${btn} border-white/20 hover:border-white/50`} onClick={() => setOpen(true)}>
            Reencuadrar
          </button>
        )}
      </div>

      {isOpen && win && (
        <div className="mt-3 space-y-3">
          <div className="flex items-start gap-4">
            <div
              ref={areaRef}
              role="application"
              tabIndex={0}
              aria-label="Arrastra el marco para encuadrar la foto, o usa las flechas"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              onKeyDown={onKeyDown}
              className="relative min-w-0 max-w-xl flex-1 cursor-move touch-none select-none overflow-hidden rounded outline-none focus-visible:ring-1 focus-visible:ring-white/60"
              style={{ aspectRatio: dims.w / dims.h }}
            >
              <img src={src} alt="" draggable={false} className="block h-full w-full" />
              <div
                data-testid="portrait-window"
                className="pointer-events-none absolute border border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.65)]"
                style={{ left: `${win.x * 100}%`, top: `${win.y * 100}%`, width: `${win.w * 100}%`, height: `${win.h * 100}%` }}
              />
            </div>
            <div className="relative w-24 shrink-0 overflow-hidden rounded sm:w-32" style={{ aspectRatio: PORTRAIT_ASPECT }}>
              <img src={src} alt="Así se verá" style={cropImageStyle(win)} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-3 text-[13px] text-neutral-400">
              Acercar
              <input
                type="range"
                min={0}
                max={1 - MIN_ZOOM}
                step={0.01}
                value={1 - zoom}
                onChange={(e) => setZoom(1 - parseFloat(e.target.value))}
                className="w-40 accent-white"
              />
            </label>
            <div className="ml-auto flex gap-2">
              {!pending && (
                <button type="button" className={`${btn} border-white/15 text-neutral-400 hover:text-white`} onClick={close}>
                  Cancelar
                </button>
              )}
              <button
                type="button"
                className={`${btn} border-white bg-white text-black hover:bg-white/85`}
                onClick={() => { onChange(win); close(); }}
              >
                Usar este encuadre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
