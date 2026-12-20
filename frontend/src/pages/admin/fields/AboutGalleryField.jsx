import { useCallback, useState } from "react";
import { Images } from "lucide-react";
import { ImageUrlField } from "./ImageUrlField";
import { Field } from "./Field";
import { btnCls, hintCls, inputCls } from "../styles";
import { ProjectPhotosDialog } from "./ProjectPhotosDialog";
import { PortraitReframe } from "./PortraitReframe";
import { FoldRow, useOpenRow } from "./FoldRow";
import { needsPortraitCrop } from "../../../lib/aboutGallery";
import { cropImageStyle, normalizeCrop } from "../../../lib/crop";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";
import { Sortable, moveItem } from "../Sortable";

const emptyItem = () => ({ url: "", project_slug: "", caption: { es: "", en: "" } });

/** Miniatura tal como sale en la web. Avisa si es horizontal y falta encuadrarla. */
const Thumb = ({ item, onPending }) => (
  <span className="relative block w-11 shrink-0 overflow-hidden rounded bg-neutral-900" style={{ aspectRatio: "2 / 3" }}>
    {item.url && (
      <img
        src={optimizeCloudinaryUrl(item.url, { width: 400 })}
        alt=""
        className={item.crop ? "" : "h-full w-full object-cover"}
        style={item.crop ? cropImageStyle(normalizeCrop(item.crop)) : undefined}
        onLoad={(e) => onPending(needsPortraitCrop(e.target.naturalWidth, e.target.naturalHeight))}
      />
    )}
  </span>
);

/** Fotos de «Sobre mí»: imagen + proyecto del que es + pie (ES/EN). */
export const AboutGalleryField = ({ items = [], projects = [], onChange }) => {
  const list = Array.isArray(items) ? items : [];
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const { open, setOpen, toggle, onMoved, onRemoved } = useOpenRow();
  const [landscape, setLandscape] = useState({}); // url → foto horizontal
  const [picking, setPicking] = useState(false);
  const closePicker = useCallback(() => setPicking(false), []);
  // Al elegirla de un proyecto, la foto ya queda ligada a él.
  const togglePhoto = (url, project) => {
    setOpen(null);
    onChange(
      list.some((g) => g.url === url)
        ? list.filter((g) => g.url !== url)
        : [...list.filter((g) => g.url), { ...emptyItem(), url, project_slug: project.slug }],
    );
  };
  const setCaption = (i, lang, v) => set(i, { caption: { ...(list[i]?.caption || {}), [lang]: v } });

  return (
    <div className="md:col-span-2 space-y-3" data-testid="admin-about-gallery">
      <p className={hintCls}>
        Van pasando solas, en este orden, siempre en vertical. La primera es la que se ve al compartir la página. Pulsa una para cambiarla, encuadrarla o ponerle pie.
      </p>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={() => { setOpen(list.length); onChange([...list, emptyItem()]); }}>
          + Añadir foto
        </button>
        <button type="button" data-testid="admin-about-pick" className={btnCls} onClick={() => setPicking(true)}>
          <Images className="h-4 w-4" aria-hidden="true" />
          Elegir BTS o fotogramas
        </button>
      </div>
      <Sortable
        items={list}
        onMove={(from, to) => { onMoved(from, to); onChange(moveItem(list, from, to)); }}
        className="space-y-2"
        itemClassName="rounded-lg border border-white/10 bg-[#0a0a0a] p-3"
        renderItem={(item, i, handle) => (
          <FoldRow
            handle={handle}
            thumb={<Thumb item={item} onPending={(wide) => setLandscape((m) => (!!m[item.url] === wide ? m : { ...m, [item.url]: wide }))} />}
            title={item.caption?.es || projects.find((p) => p.slug === item.project_slug)?.title || `Foto ${i + 1}`}
            detail={item.caption?.es ? projects.find((p) => p.slug === item.project_slug)?.title : ""}
            alert={!item.url ? "Falta la imagen" : landscape[item.url] && !item.crop ? "Horizontal: falta encuadrarla" : ""}
            open={open === i}
            onToggle={() => toggle(i)}
            removeLabel="Quitar foto"
            onRemove={() => { onRemoved(i); onChange(list.filter((_, idx) => idx !== i)); }}
          >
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
          </FoldRow>
        )}
      />
      <ProjectPhotosDialog open={picking} onClose={closePicker} projects={projects} selected={list.map((g) => g.url)} onPick={togglePhoto} initialKind="bts" />
    </div>
  );
};
