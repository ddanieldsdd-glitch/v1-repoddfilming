import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { uploadImageFile } from "../../lib/uploadImage";
import { optimizeCloudinaryUrl } from "../../lib/cloudinary";
import { ImageDropZone, handleTextareaImagePaste } from "../../components/admin/ImageDropZone";
import { Sortable, moveItem } from "./Sortable";
import { btnCls, textareaCls } from "./styles";

const NO_SLUG = "Pon primero el título del proyecto";

/** Varias imágenes en cuadrícula: se suben de golpe, se ordenan arrastrando y se quitan con la X. */
export const MediaUrlList = ({
  label,
  hint,
  items,
  onChange,
  getUrl = (item) => (typeof item === "string" ? item : item.url),
  mapUrl = (url) => url,
  renderExtras,
  projectSlug,
  assetType,
  onUploadStart,
  previewFit = "cover",
  previewBg = "bg-neutral-900",
}) => {
  const [input, setInput] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [progress, setProgress] = useState(null); // { done, total }
  const fileRef = useRef(null);
  const canUpload = !!assetType && (assetType === "site" || !!projectSlug);
  const list = items || [];

  const commitRef = useRef(null);
  commitRef.current = (urls) => {
    const next = [...list];
    urls.forEach((url) => {
      if (!url) return;
      if (next.some((item) => getUrl(item) === url)) return;
      next.push(mapUrl(url));
    });
    onChange(next);
  };

  const handleUpload = async (files) => {
    const fileArray = Array.isArray(files) ? files : Array.from(files || []);
    if (!fileArray.length) return;
    if (!canUpload) {
      toast.error(NO_SLUG);
      return;
    }
    onUploadStart?.();
    const urls = [];
    setProgress({ done: 0, total: fileArray.length });
    try {
      for (const file of fileArray) {
        urls.push(await uploadImageFile(file, { projectSlug, assetType }));
        setProgress({ done: urls.length, total: fileArray.length });
      }
      toast.success(urls.length === 1 ? "Imagen subida" : `${urls.length} imágenes subidas`);
    } catch (err) {
      toast.error(err.message || "Error al subir");
    } finally {
      if (urls.length) commitRef.current(urls); // sobre la lista actual, y sin perder las que sí han subido
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="md:col-span-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-white">
          {label}
          {list.length > 0 && <span className="ml-2 text-[13px] text-neutral-500">{list.length}</span>}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPasteOpen((v) => !v)} aria-expanded={pasteOpen} className="px-2 py-2 text-[13px] text-neutral-400 transition-colors hover:text-white">
            Pegar enlaces
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label={`Subir ${label}`} onChange={(e) => handleUpload(e.target.files)} />
          <button type="button" onClick={() => (canUpload ? fileRef.current?.click() : toast.error(NO_SLUG))} disabled={!!progress} className={btnCls}>
            <ImagePlus className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            {progress ? `Subiendo ${Math.min(progress.done + 1, progress.total)} de ${progress.total}…` : "Subir imágenes"}
          </button>
        </div>
      </div>
      {hint && <p className="mb-3 max-w-2xl text-[13px] leading-relaxed text-neutral-400">{hint}</p>}

      {pasteOpen && (
        <div className="mb-3 flex items-start gap-2">
          <textarea
            aria-label="Enlaces de imágenes, uno por línea"
            className={`${textareaCls} !min-h-[64px] flex-1`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Un enlace por línea"
            onPaste={(e) => handleTextareaImagePaste(e, handleUpload, { disabled: !canUpload, disabledMessage: NO_SLUG })}
          />
          <button
            type="button"
            className={btnCls}
            disabled={!input.trim()}
            onClick={() => {
              commitRef.current(input.split(/[\n\r]+/).map((s) => s.trim()).filter(Boolean));
              setInput("");
              setPasteOpen(false);
            }}
          >
            Añadir
          </button>
        </div>
      )}

      <ImageDropZone onFiles={handleUpload} disabled={!canUpload} disabledMessage={NO_SLUG} uploading={!!progress} multiple className="p-3">
        {list.length > 0 && (
          <Sortable
            grid
            items={list}
            getKey={(item, i) => `${getUrl(item)}-${i}`}
            onMove={(from, to) => onChange(moveItem(list, from, to))}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            itemClassName="group overflow-hidden rounded-md border border-white/10 bg-[#0c0c0c]"
            renderItem={(item, i, handle) => (
              <>
                <div className={`relative aspect-video ${previewBg}`}>
                  <img
                    src={optimizeCloudinaryUrl(getUrl(item), { width: 400 })}
                    alt={`${label} ${i + 1}`}
                    loading="lazy"
                    draggable={false}
                    className={`h-full w-full ${previewFit === "contain" ? "object-contain p-2" : "object-cover"}`}
                  />
                </div>
                <div className="flex items-center">
                  {handle}
                  <span className="text-[12px] tabular-nums text-neutral-500">{i + 1}</span>
                  <button
                    type="button"
                    onClick={() => onChange(list.filter((_, idx) => idx !== i))}
                    aria-label={`Quitar ${label} ${i + 1}`}
                    className="ml-auto inline-flex h-9 w-9 items-center justify-center text-neutral-500 transition-colors hover:text-red-300"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {renderExtras && <div className="px-2 pb-2">{renderExtras(item, i)}</div>}
              </>
            )}
          />
        )}
      </ImageDropZone>
    </div>
  );
};
