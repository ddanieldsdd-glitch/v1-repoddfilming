import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { uploadImageFile } from "../../../lib/uploadImage";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";
import { ImageDropZone } from "../../../components/admin/ImageDropZone";
import { Field } from "./Field";
import { btnCls, inputCls } from "../styles";

const NO_SLUG = "Pon primero el título del proyecto";

/** Una imagen: se ve, se cambia (subir, arrastrar o pegar) y se quita. El enlace queda a un clic. */
export const ImageUrlField = ({
  label,
  value,
  onChange,
  projectSlug,
  assetType,
  testId,
  placeholder = "https://…",
  previewFit = "cover",
  previewBg = "bg-neutral-900",
  onUploadStart,
  showPreview = true,
}) => {
  const fileRef = useRef(null);
  // La subida tarda: al acabar se aplica sobre el formulario de ese momento.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [uploading, setUploading] = useState(false);
  const [editUrl, setEditUrl] = useState(false);
  const [broken, setBroken] = useState(false);
  const canUpload = assetType === "site" || !!projectSlug;

  useEffect(() => setBroken(false), [value]);

  const handleUpload = async (files) => {
    const file = Array.isArray(files) ? files[0] : files?.[0];
    if (!file) return;
    if (!canUpload) {
      toast.error(NO_SLUG);
      return;
    }
    onUploadStart?.();
    setUploading(true);
    try {
      const url = await uploadImageFile(file, { projectSlug, assetType });
      onChangeRef.current(url);
      setEditUrl(false);
      toast.success("Imagen subida");
    } catch (err) {
      toast.error(err.message || "Error al subir");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const pick = () => (canUpload ? fileRef.current?.click() : toast.error(NO_SLUG));
  const urlOpen = editUrl || (!!value && broken);

  return (
    <Field label={label} as="div">
      <ImageDropZone onFiles={handleUpload} disabled={!canUpload} disabledMessage={NO_SLUG} uploading={uploading} multiple={false} className="p-3">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label={label} onChange={(e) => handleUpload(e.target.files)} />
        <div className="flex items-center gap-4">
          {showPreview && (
            <button
              type="button"
              onClick={pick}
              aria-label={value ? `Cambiar ${label}` : `Subir ${label}`}
              className={`flex aspect-video w-32 shrink-0 items-center justify-center overflow-hidden rounded-md text-neutral-500 transition-colors hover:text-white ${previewBg}`}
            >
              {value && !broken ? (
                <img
                  src={optimizeCloudinaryUrl(value, { width: 400 })}
                  alt=""
                  className={`h-full w-full ${previewFit === "contain" ? "object-contain p-2" : "object-cover"}`}
                  onError={() => setBroken(true)}
                />
              ) : (
                <ImagePlus className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          )}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button type="button" onClick={pick} disabled={uploading} className={btnCls}>
              {value ? "Cambiar" : "Subir imagen"}
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className="px-2 py-2 text-[13px] text-neutral-400 transition-colors hover:text-red-300">
                Quitar
              </button>
            )}
            <button type="button" onClick={() => setEditUrl((v) => !v)} aria-expanded={urlOpen} className="px-2 py-2 text-[13px] text-neutral-400 transition-colors hover:text-white">
              Enlace
            </button>
          </div>
        </div>
        {urlOpen && (
          <input
            data-testid={testId}
            aria-label={`Enlace de ${label}`}
            className={`${inputCls} mt-3`}
            value={value || ""}
            onChange={(e) => onChange(e.target.value.trim())}
            placeholder={placeholder}
          />
        )}
      </ImageDropZone>
    </Field>
  );
};
