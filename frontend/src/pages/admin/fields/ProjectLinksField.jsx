import { useRef, useState } from "react";
import { toast } from "sonner";
import { LINK_TYPES, emptyProjectLink, linkTypeLabel } from "../../../lib/projectLinks";
import { LinkStyleField } from "./LinkStyleField";
import { inputCls } from "../styles";

const smallBtn =
  "border border-white/15 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 hover:text-white hover:border-white/40 disabled:opacity-30 disabled:hover:text-neutral-400 disabled:hover:border-white/15";

async function fetchLinkPreview(url, projectSlug) {
  const res = await fetch("/api/link-preview", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, projectSlug }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.image) throw new Error(data.message || `Error ${res.status}`);
  return data.image;
}

/** Lista editable de enlaces de prensa / festivales de un proyecto. */
export const ProjectLinksField = ({ items = [], onChange, errors = {}, projectSlug, onUploadStart }) => {
  const list = Array.isArray(items) ? items : [];
  const [loadingIndex, setLoadingIndex] = useState(null);
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const setRef = useRef(set);
  setRef.current = set;
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const grabPreview = async (i) => {
    const url = String(list[i]?.url || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("Primero pega la URL del enlace");
      return;
    }
    if (!projectSlug) {
      toast.error("Define el slug del proyecto antes de guardar imágenes");
      return;
    }
    onUploadStart?.();
    setLoadingIndex(i);
    try {
      const image = await fetchLinkPreview(url, projectSlug);
      setRef.current(i, { image });
      toast.success("Miniatura guardada");
    } catch (err) {
      toast.error(err.message || "No se pudo obtener la imagen");
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="space-y-3" data-testid="admin-project-links">
      <p className="text-[11px] text-neutral-500">
        Artículos de revistas, selecciones en festivales, entrevistas… Se muestran en la ficha como botones con una miniatura de la web. «Sacar imagen de la web» toma la imagen de vista previa de esa página; si no tiene, sube una a mano.
      </p>

      {list.map((item, i) => (
        <div key={i} className="border border-white/10 p-3 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-[140px_1fr_1fr_auto] gap-3 items-start">
            <select
              aria-label="Tipo de enlace"
              className={inputCls}
              value={item.type || "press"}
              onChange={(e) => set(i, { type: e.target.value })}
            >
              {LINK_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.es}</option>
              ))}
            </select>
            <div>
              <input
                aria-label="Nombre del enlace"
                className={inputCls}
                placeholder="p. ej. Festival de Málaga"
                value={item.label || ""}
                onChange={(e) => set(i, { label: e.target.value })}
              />
              {errors[`links.${i}.label`] && (
                <p className="mt-1 text-[11px] text-amber-400">{errors[`links.${i}.label`]}</p>
              )}
            </div>
            <div>
              <input
                aria-label="URL del enlace"
                className={inputCls}
                placeholder="https://…"
                value={item.url || ""}
                onChange={(e) => set(i, { url: e.target.value.trim() })}
              />
              {errors[`links.${i}.url`] && (
                <p className="mt-1 text-[11px] text-amber-400">{errors[`links.${i}.url`]}</p>
              )}
            </div>
            <div className="flex gap-1.5">
              <button type="button" className={smallBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
              <button type="button" className={smallBtn} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Bajar">↓</button>
              <button type="button" className={smallBtn} onClick={() => onChange(list.filter((_, idx) => idx !== i))} aria-label="Quitar enlace">✕</button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <LinkStyleField
              value={{ style: item.style, image: item.image, logo: item.logo }}
              onChange={(next) => set(i, next)}
              labelFor={() => item.label || "Nombre"}
              prefix={linkTypeLabel(item.type)}
              projectSlug={projectSlug}
              onUploadStart={onUploadStart}
            />
            <button
              type="button"
              className="border border-white/20 px-3 py-2 text-[10px] uppercase tracking-[0.18em] hover:border-white/50 disabled:opacity-40 justify-self-start"
              onClick={() => grabPreview(i)}
              disabled={loadingIndex !== null}
            >
              {loadingIndex === i ? "Buscando…" : "Sacar imagen de la web"}
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        data-testid="admin-add-link"
        className="border border-white/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:border-white/50"
        onClick={() => onChange([...list, emptyProjectLink()])}
      >
        + Añadir enlace
      </button>
    </div>
  );
};
