import { ImageUrlField } from "./ImageUrlField";
import { Field } from "./Field";
import { btnCls, hintCls, inputCls } from "../styles";
import { PortraitReframe } from "./PortraitReframe";
import { RemoveButton } from "./RemoveButton";
import { Sortable, moveItem } from "../Sortable";

const emptyItem = () => ({ url: "", project_slug: "", caption: { es: "", en: "" } });

/** Fotos de «Sobre mí»: imagen + proyecto del que es + pie (ES/EN). */
export const AboutGalleryField = ({ items = [], projects = [], onChange }) => {
  const list = Array.isArray(items) ? items : [];
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const setCaption = (i, lang, v) => set(i, { caption: { ...(list[i]?.caption || {}), [lang]: v } });

  return (
    <div className="md:col-span-2 space-y-3" data-testid="admin-about-gallery">
      <p className={hintCls}>
        Las fotos van pasando solas en «Sobre mí» hasta que el visitante las arrastra, siempre en vertical (2:3). Si subes una horizontal, te pedirá encuadrarla. Debajo de cada una se ve el proyecto (con enlace a su ficha) y el pie que escribas. La primera es la que se usa al compartir la página.
      </p>

      <Sortable
        items={list}
        onMove={(from, to) => onChange(moveItem(list, from, to))}
        className="space-y-4"
        itemClassName="rounded-lg border border-white/10 bg-[#0a0a0a] p-4"
        renderItem={(item, i, handle) => (
          <div className="space-y-4">
          <div className="flex items-center gap-2">
            {handle}
            <span className="text-[14px] text-white">Foto {i + 1}</span>
            <RemoveButton label="Quitar foto" className="ml-auto" onClick={() => onChange(list.filter((_, idx) => idx !== i))} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUrlField label="Imagen" value={item.url || ""} onChange={(url) => set(i, { url, crop: undefined })} assetType="site" showPreview={false} />
            <Field label="Proyecto">
              <select className={inputCls} value={item.project_slug || ""} onChange={(e) => set(i, { project_slug: e.target.value })}>
                <option value="">— Ninguno (retrato, rodaje…) —</option>
                {projects.map((p) => (
                  <option key={p.id || p.slug} value={p.slug}>{p.title}</option>
                ))}
              </select>
            </Field>
            <Field label="Pie (español)">
              <input className={inputCls} placeholder="p. ej. Rodaje en Córdoba, 2024" value={item.caption?.es || ""} onChange={(e) => setCaption(i, "es", e.target.value)} />
            </Field>
            <Field label="Pie (inglés)">
              <input className={inputCls} placeholder="e.g. On set in Córdoba, 2024" value={item.caption?.en || ""} onChange={(e) => setCaption(i, "en", e.target.value)} />
            </Field>
          </div>
          {item.url && <PortraitReframe key={item.url} url={item.url} crop={item.crop} onChange={(crop) => set(i, { crop })} />}
          </div>
        )}
      />

      <button
        type="button"
        className={btnCls}
        onClick={() => onChange([...list, emptyItem()])}
      >
        + Añadir foto
      </button>
    </div>
  );
};
