import { useEffect, useMemo, useRef, useState } from "react";
import {
  defaultHomeCrop,
  defaultWorkCrop,
  FULL_CROP,
  homeCropFromPanZoom,
  normalizeCrop,
  panZoomFromCrop,
  workCropFromPanZoom,
} from "../../lib/crop";

const ASPECT_PRESETS = [
  { id: "native", label: "Original" },
  { id: "16:9", label: "16:9" },
  { id: "2.39", label: "2.39" },
  { id: "4:3", label: "4:3" },
];

export function CropEditor({
  imageUrl,
  crop,
  onChange,
  mode = "free",
  label = "Recorte",
}) {
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [panX, setPanX] = useState(0.5);
  const [panY, setPanY] = useState(0.5);
  const [zoom, setZoom] = useState(1);
  const [aspectId, setAspectId] = useState("native");
  const drag = useRef(null);

  useEffect(() => {
    if (!imageUrl) return;
    const img = new Image();
    img.onload = () => {
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (!dims.w || !dims.h) return;
    const parsed = panZoomFromCrop(crop, dims.w, dims.h, mode === "16:9" ? "16:9" : "free");
    setPanX(parsed.panX);
    setPanY(parsed.panY);
    setZoom(parsed.zoom);
    if (mode === "free") setAspectId(presetFromWH(parsed.aspectWH, dims.w, dims.h));
  }, [crop, dims.w, dims.h, mode]);

  const aspectWH = useMemo(() => {
    if (mode === "16:9") return null;
    if (aspectId === "native" && dims.w && dims.h) {
      const c = normalizeCrop(crop);
      return c.w / c.h;
    }
    if (aspectId === "16:9") return (16 / 9) * (dims.h / dims.w);
    if (aspectId === "2.39") return 2.39 * (dims.h / dims.w);
    if (aspectId === "4:3") return (4 / 3) * (dims.h / dims.w);
    return 1;
  }, [aspectId, dims, crop, mode]);

  const apply = (nextPanX, nextPanY, nextZoom, nextAspectId = aspectId) => {
    if (!dims.w || !dims.h) return;
    let next;
    if (mode === "16:9") {
      next = workCropFromPanZoom(nextPanX, nextPanY, nextZoom, dims.w, dims.h);
    } else {
      let wh = aspectWH;
      if (nextAspectId !== aspectId) {
        if (nextAspectId === "native") wh = dims.w / dims.h;
        else if (nextAspectId === "16:9") wh = (16 / 9) * (dims.h / dims.w);
        else if (nextAspectId === "2.39") wh = 2.39 * (dims.h / dims.w);
        else if (nextAspectId === "4:3") wh = (4 / 3) * (dims.h / dims.w);
      }
      next = homeCropFromPanZoom(nextPanX, nextPanY, nextZoom, wh, dims.w, dims.h);
    }
    onChange(next);
  };

  const reset = () => {
    if (mode === "16:9") {
      onChange(defaultWorkCrop(dims.w, dims.h));
    } else {
      onChange(defaultHomeCrop());
      setAspectId("native");
    }
  };

  if (!imageUrl) {
    return (
      <p className="text-xs text-neutral-500">Elige un still para ajustar el recorte.</p>
    );
  }

  const previewCrop = mode === "16:9"
    ? workCropFromPanZoom(panX, panY, zoom, dims.w, dims.h)
    : homeCropFromPanZoom(panX, panY, zoom, aspectWH || 1, dims.w, dims.h);

  const pan = (x, y) => {
    const nx = Math.min(1, Math.max(0, x));
    const ny = Math.min(1, Math.max(0, y));
    setPanX(nx);
    setPanY(ny);
    apply(nx, ny, zoom);
  };
  // La imagen sigue al ratón: mover la foto a la derecha enseña lo que hay a la izquierda.
  const startDrag = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, panX, panY, w: box.width, h: box.height };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveDrag = (e) => {
    const d = drag.current;
    if (!d) return;
    const roomX = 1 - previewCrop.w;
    const roomY = 1 - previewCrop.h;
    pan(
      roomX > 0.001 ? d.panX - ((e.clientX - d.x) / d.w) * (previewCrop.w / roomX) : d.panX,
      roomY > 0.001 ? d.panY - ((e.clientY - d.y) / d.h) * (previewCrop.h / roomY) : d.panY,
    );
  };
  const nudge = (e) => {
    const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (!step) return;
    e.preventDefault();
    pan(panX + step[0], panY + step[1]);
  };

  return (
    <div className="space-y-3" data-testid={`crop-editor-${mode}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-neutral-300">{label}</p>
        <button
          type="button"
          onClick={reset}
          className="text-[13px] text-neutral-400 hover:text-white transition"
        >
          Centrar
        </button>
      </div>
      <div
        role="application"
        tabIndex={0}
        aria-label="Arrastra la imagen para encuadrarla, o usa las flechas"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={nudge}
        className="relative aspect-video max-w-xl cursor-move touch-none select-none overflow-hidden rounded-lg border border-white/10 bg-black outline-none focus-visible:ring-1 focus-visible:ring-white/60"
      >
        <CropPreview imageUrl={imageUrl} crop={previewCrop} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
        {mode === "free" && (
          <label className="block text-[13px] text-neutral-400">
            Proporción
            <select
              className="mt-1 w-full bg-black border border-white/15 rounded px-2 py-1.5 text-sm text-white"
              value={aspectId}
              onChange={(e) => {
                setAspectId(e.target.value);
                apply(panX, panY, zoom, e.target.value);
              }}
            >
              {ASPECT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-[13px] text-neutral-400">
          Acercar
          <input
            type="range"
            min={0}
            max={0.85}
            step={0.01}
            value={1 - zoom}
            onChange={(e) => {
              const z = 1 - parseFloat(e.target.value);
              setZoom(z);
              apply(panX, panY, z);
            }}
            className="mt-1 w-full accent-white"
          />
        </label>
      </div>
    </div>
  );
}

function CropPreview({ imageUrl, crop }) {
  const c = normalizeCrop(crop);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        src={imageUrl}
        alt=""
        className="absolute max-w-none"
        style={{
          width: `${100 / c.w}%`,
          height: `${100 / c.h}%`,
          left: `${(-c.x / c.w) * 100}%`,
          top: `${(-c.y / c.h) * 100}%`,
        }}
      />
    </div>
  );
}

function presetFromWH(wh, imgW, imgH) {
  if (!imgW || !imgH) return "native";
  const native = imgW / imgH;
  const cropAr = wh * (imgW / imgH);
  if (Math.abs(cropAr - native) < 0.05) return "native";
  if (Math.abs(cropAr - 16 / 9) < 0.05) return "16:9";
  if (Math.abs(cropAr - 2.39) < 0.08) return "2.39";
  if (Math.abs(cropAr - 4 / 3) < 0.05) return "4:3";
  return "native";
}

export { FULL_CROP, defaultHomeCrop, defaultWorkCrop };
