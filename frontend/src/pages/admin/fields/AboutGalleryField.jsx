import { ImageUrlField } from "./ImageUrlField";
import { Field } from "./Field";
import { inputCls } from "../styles";

const smallBtn =
  "border border-white/15 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 hover:text-white hover:border-white/40 disabled:opacity-30 disabled:hover:text-neutral-400 disabled:hover:border-white/15";

const emptyItem = () => ({ url: "", project_slug: "", caption: { es: "", en: "" } });

/** Fotos de «Sobre mí»: imagen + proyecto del que es + pie (ES/EN). */
export const AboutGalleryField = ({ items = [], projects = [], onChange }) => {
  const list = Array.isArray(items) ? items : [];
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const setCaption = (i, lang, v) => set(i, { caption: { ...(list[i]?.caption || {}), [lang]: v } });
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="md:col-span-2 space-y-3" data-testid="admin-about-gallery">
      <p className="text-[11px] text-neutral-500">
        Las fotos van pasando solas en «Sobre mí». Debajo de cada una se ve el proyecto (con enlace a su ficha) y el pie que escribas. La primera es la que se usa al compartir la página.
      </p>

      {list.map((item, i) => (
        <div key={i} className="border border-white/10 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] tracking-[0.22em] uppercase text-neutral-500">Foto {String(i + 1).padStart(2, "0")}</span>
            <div className="flex gap-1.5">
              <button type="button" className={smallBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
              <button type="button" className={smallBtn} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Bajar">↓</button>
              <button type="button" className={smallBtn} onClick={() => onChange(list.filter((_, idx) => idx !== i))} aria-label="Quitar foto">✕</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUrlField label="Imagen" value={item.url || ""} onChange={(url) => set(i, { url })} assetType="site" />
            <Field label="Proyecto">
              <select className={inputCls} value={item.project_slug || ""} onChange={(e) => set(i, { project_slug: e.target.value })}>
                <option value="">— Ninguno (retrato, rodaje…) —</option>
                {projects.map((p) => (
                  <option key={p.id || p.slug} value={p.slug}>{p.title}</option>
                ))}
              </select>
            </Field>
            <Field label="Pie ES">
              <input className={inputCls} placeholder="p. ej. Rodaje en Córdoba, 2024" value={item.caption?.es || ""} onChange={(e) => setCaption(i, "es", e.target.value)} />
            </Field>
            <Field label="Pie EN">
              <input className={inputCls} placeholder="e.g. On set in Córdoba, 2024" value={item.caption?.en || ""} onChange={(e) => setCaption(i, "en", e.target.value)} />
            </Field>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="border border-white/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:border-white/50"
        onClick={() => onChange([...list, emptyItem()])}
      >
        + Añadir foto
      </button>
    </div>
  );
};
