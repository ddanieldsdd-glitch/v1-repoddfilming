import { useCallback, useRef, useState } from "react";
import { Images, Upload } from "lucide-react";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";
import { stillSrc } from "../../../lib/contactStill";
import { uploadImageFile } from "../../../lib/uploadImage";
import { ImageDropZone } from "../../../components/admin/ImageDropZone";
import { AdminDialog } from "../AdminDialog";
import { Sortable, moveItem } from "../Sortable";
import { btnCls, hintCls } from "../styles";
import { RemoveButton } from "./RemoveButton";

/** Lista de fotos: se eligen entre los fotogramas de los proyectos o se suben, y se ordenan. */
export const StillPickerField = ({ hint, urls, projects, onChange }) => {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  // La subida tarda: al acabar se añade a la lista de ese momento.
  const latest = useRef({ urls, onChange });
  latest.current = { urls, onChange };
  const close = useCallback(() => setOpen(false), []);
  const toggle = (url) => onChange(urls.includes(url) ? urls.filter((u) => u !== url) : [...urls, url]);

  const upload = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setUploading(true);
    try {
      const added = [];
      for (const file of list) added.push(await uploadImageFile(file, { assetType: "site" }));
      latest.current.onChange([...latest.current.urls, ...added]);
      toast.success(added.length > 1 ? "Fotos añadidas" : "Foto añadida");
    } catch (err) {
      toast.error(err.message || "Error al subir");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3 md:col-span-2" data-testid="admin-contact-photos">
      <p className={hintCls}>{hint}</p>
      <ImageDropZone onFiles={upload} uploading={uploading} multiple className="p-4">
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label="Subir fotos" onChange={(e) => upload(e.target.files)} />
        {urls.length > 0 && (
          <Sortable
            grid
            items={urls}
            getKey={(url) => url}
            onMove={(from, to) => onChange(moveItem(urls, from, to))}
            className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            itemClassName="overflow-hidden rounded-md border border-white/10 bg-[#0a0a0a]"
            renderItem={(url, i, handle) => (
              <>
                <img src={stillSrc(url, 600)} alt="" loading="lazy" className="aspect-[2.2/1] w-full object-cover" />
                <div className="flex items-center gap-1 px-1 py-1">
                  {handle}
                  <span className="text-[13px] text-neutral-400">Foto {i + 1}</span>
                  <RemoveButton label="Quitar foto" className="ml-auto" onClick={() => onChange(urls.filter((u) => u !== url))} />
                </div>
              </>
            )}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnCls} onClick={() => setOpen(true)} data-testid="admin-pick-still">
            <Images className="h-4 w-4" aria-hidden="true" />
            Elegir de los proyectos
          </button>
          <button type="button" className={btnCls} onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Subir
          </button>
        </div>
      </ImageDropZone>
      <AdminDialog open={open} wide title="Elegir fotos" cancelLabel="Hecho" onCancel={close} testId="admin-stills-dialog">
        <div className="max-h-[60vh] space-y-6 overflow-y-auto pr-1">
          {projects.filter((p) => p.published !== false && p.stills?.length).map((p) => (
            <section key={p.id || p.slug}>
              <h4 className="mb-2 text-[13px] text-neutral-300">{p.title}</h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {p.stills.filter(Boolean).map((still) => {
                  const at = urls.indexOf(still);
                  return (
                    <button
                      key={still}
                      type="button"
                      aria-pressed={at >= 0}
                      aria-label={`Fotograma de ${p.title}`}
                      onClick={() => toggle(still)}
                      className={`relative aspect-video overflow-hidden rounded-md border-2 bg-neutral-900 transition-colors ${at >= 0 ? "border-white" : "border-transparent hover:border-white/50"}`}
                    >
                      <img src={optimizeCloudinaryUrl(still, { width: 400 })} alt="" loading="lazy" className="h-full w-full object-cover" />
                      {at >= 0 && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-medium text-black">{at + 1}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </AdminDialog>
    </div>
  );
};
