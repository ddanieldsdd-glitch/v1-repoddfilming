import { useEffect, useRef, useState } from "react";
import { Switch } from "../../components/ui/switch";
import { CATEGORIES, slugify } from "../../lib/contentStore";
import { CropEditor } from "../../components/admin/CropEditor";
import { fetchVimeoMeta, isVimeoUrl as isVimeoPreviewUrl } from "../../lib/vimeoMeta";
import { AdminGroup, AdminTabPanel } from "./AdminSection";
import { Field } from "./fields/Field";
import { ImageUrlField } from "./fields/ImageUrlField";
import { UrlListField } from "./fields/UrlListField";
import { RecognitionsField } from "./fields/RecognitionsField";
import { ProjectLinksField } from "./fields/ProjectLinksField";
import { CreditsField, TechnicalNotesField } from "./fields/ProjectSheetFields";
import { WatchLinksField } from "./fields/WatchLinksField";
import { I18nField, ValidatedField, inputCls } from "./ValidatedField";
import { btnCls, hintCls } from "./styles";
import { projectVimeoPreview, previewCropGuideUrl } from "./lib/previewHelpers";

const len = (list) => (Array.isArray(list) ? list.length : 0);

/** Pestañas de la ficha, en el orden en que se suele rellenar. */
export const PROJECT_TABS = [
  { id: "data", label: "Datos" },
  { id: "video", label: "Vídeo y portada" },
  { id: "stills", label: "Fotogramas", countOf: (p) => len(p.stills) + len(p.bts) },
  { id: "credits", label: "Créditos", countOf: (p) => len(p.credits) },
  { id: "tech", label: "Notas técnicas" },
  { id: "links", label: "Enlaces y prensa", countOf: (p) => len(p.links) + (p.watch_link ? 1 : 0) + (p.external_link ? 1 : 0) },
  { id: "awards", label: "Premios", countOf: (p) => len(p.recognitions) },
];

export const tabOfError = (key) =>
  key === "preview_url" ? "video" : /^(links|watch_link|external_link)/.test(key) ? "links" : "data";

export const ProjectForm = ({ value, onChange, errors = {}, tab }) => {
  const update = (patch) => onChange({ ...value, ...patch });
  const updateRef = useRef(update);
  updateRef.current = update;
  const updateI18n = (key, lang, v) =>
    onChange({ ...value, [key]: { ...(value[key] || {}), [lang]: v } });
  const projectSlug = value.slug || slugify(value.title || "");
  const [ratioStatus, setRatioStatus] = useState("idle");
  const ratioRequestRef = useRef(0);
  const ensureSlug = () => {
    if (!value.slug && projectSlug) update({ slug: projectSlug });
  };

  const resolvePreviewRatio = async (url) => {
    const trimmed = String(url || "").trim();
    if (!trimmed || !isVimeoPreviewUrl(trimmed)) {
      setRatioStatus("idle");
      updateRef.current({ preview_url: trimmed, preview_video_ratio: undefined });
      return;
    }
    const requestId = ++ratioRequestRef.current;
    setRatioStatus("loading");
    try {
      const meta = await fetchVimeoMeta(trimmed);
      if (requestId !== ratioRequestRef.current) return;
      updateRef.current({ preview_url: trimmed, preview_video_ratio: meta?.aspect_ratio ?? undefined });
      setRatioStatus(meta?.aspect_ratio ? "ok" : "error");
    } catch {
      if (requestId !== ratioRequestRef.current) return;
      updateRef.current({ preview_url: trimmed });
      setRatioStatus("error");
    }
  };

  useEffect(() => {
    const url = String(value.preview_url || "").trim();
    if (!isVimeoPreviewUrl(url) || (typeof value.preview_video_ratio === "number" && value.preview_video_ratio > 0)) {
      return undefined;
    }
    const timer = window.setTimeout(() => resolvePreviewRatio(url), 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.preview_url, value.preview_video_ratio]);

  return (
    <div data-testid="admin-project-form">
      <AdminTabPanel id="data" active={tab}>
        <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-white/10 bg-white/[0.02] p-4">
          <Switch
            checked={value.published !== false}
            onCheckedChange={(published) => update({ published })}
            data-testid="form-published"
            className="data-[state=checked]:bg-white data-[state=unchecked]:bg-neutral-700 [&>span]:bg-black"
          />
          <span>
            <span className="block text-[14px] text-white">{value.published !== false ? "Visible en la web" : "Oculto"}</span>
            <span className="block text-[13px] text-neutral-400">
              {value.published !== false ? "Sale en Obra. En la portada, según lo que elijas en Portada." : "Solo lo ves tú desde el admin."}
            </span>
          </span>
        </label>
        <AdminGroup>
          <ValidatedField label="Título" error={errors.title}>
            <input
              data-testid="form-title"
              className={inputCls}
              value={value.title || ""}
              onChange={(e) => {
                const title = e.target.value;
                // La dirección sigue al título hasta que se retoca a mano.
                const follows = !value.updated_at && (!value.slug || value.slug === slugify(value.title || ""));
                update({ title, slug: follows ? slugify(title) : value.slug });
              }}
            />
          </ValidatedField>
          <ValidatedField label="Dirección en la web" error={errors.slug} hint={`ddanidiaz.com/project/${projectSlug || "…"}`}>
            <input data-testid="form-slug" className={inputCls} value={value.slug || ""} onChange={(e) => update({ slug: slugify(e.target.value) })} />
          </ValidatedField>
          <Field label="Categoría">
            <select data-testid="form-category" className={inputCls} value={value.category || "fiction"} onChange={(e) => update({ category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.es}</option>)}
            </select>
          </Field>
          <ValidatedField label="Año" error={errors.year}>
            <input data-testid="form-year" type="number" className={inputCls} value={value.year || ""} onChange={(e) => update({ year: parseInt(e.target.value, 10) || "" })} />
          </ValidatedField>
          <Field label="Dirección"><input className={inputCls} value={value.director || ""} onChange={(e) => update({ director: e.target.value })} /></Field>
          <Field label="Productora"><input className={inputCls} value={value.production_company || ""} onChange={(e) => update({ production_company: e.target.value })} /></Field>
          <I18nField label="Tipo" es={value.type?.es} en={value.type?.en} onChangeEs={(v) => updateI18n("type", "es", v)} onChangeEn={(v) => updateI18n("type", "en", v)} />
          <I18nField multiline label="Sinopsis" es={value.synopsis?.es} en={value.synopsis?.en} onChangeEs={(v) => updateI18n("synopsis", "es", v)} onChangeEn={(v) => updateI18n("synopsis", "en", v)} />
        </AdminGroup>
      </AdminTabPanel>

      <AdminTabPanel id="video" active={tab}>
        <AdminGroup title="Vídeo de muestra" hint="Vimeo o YouTube. En Obra se reproduce solo; en la portada, al pasar el cursor.">
          <div className="md:col-span-2">
            <ValidatedField label="Enlace del vídeo" error={errors.preview_url}>
              <input
                data-testid="form-preview"
                className={inputCls}
                placeholder="https://vimeo.com/…"
                value={value.preview_url || ""}
                onChange={(e) => {
                  update({ preview_url: e.target.value, preview_video_ratio: undefined });
                  setRatioStatus(isVimeoPreviewUrl(e.target.value) ? "loading" : "idle");
                }}
              />
            </ValidatedField>
          </div>
          {projectVimeoPreview(value) && (
            <div className="space-y-3 md:col-span-2">
              <CropEditor label="Encuadre de la tarjeta: arrastra la imagen" imageUrl={previewCropGuideUrl(value)} crop={value.preview_crop ?? value.work_crop} onChange={(preview_crop) => update({ preview_crop })} mode="16:9" />
              <p className={hintCls}>Se aplica a la foto y al vídeo, en Obra y en la portada.</p>
              {ratioStatus === "error" && (
                <div className="flex flex-wrap items-center gap-3 text-[13px] text-amber-300">
                  No se ha podido medir el vídeo. Se mostrará en 16:9.
                  <button type="button" className={btnCls} onClick={() => resolvePreviewRatio(value.preview_url)}>Volver a medir</button>
                </div>
              )}
            </div>
          )}
        </AdminGroup>
        <AdminGroup title="Imágenes">
          <ImageUrlField label="Portada (tarjeta del proyecto)" testId="form-cover" value={value.cover || ""} onChange={(url) => update({ cover: url })} projectSlug={projectSlug} assetType="cover" onUploadStart={ensureSlug} />
          <ImageUrlField label="Cartel" testId="form-poster" value={value.poster || ""} onChange={(url) => update({ poster: url })} projectSlug={projectSlug} assetType="poster" onUploadStart={ensureSlug} previewFit="contain" />
        </AdminGroup>
      </AdminTabPanel>

      <AdminTabPanel id="stills" active={tab}>
        <UrlListField label="Fotogramas" hint="Salen en este orden. Arrastra desde los puntos para cambiarlo." urls={value.stills || []} onChange={(next) => update({ stills: next })} projectSlug={projectSlug} assetType="stills" onUploadStart={ensureSlug} />
        <UrlListField label="Detrás de las cámaras" urls={value.bts || []} onChange={(next) => update({ bts: next })} projectSlug={projectSlug} assetType="bts" onUploadStart={ensureSlug} />
      </AdminTabPanel>

      <AdminTabPanel id="credits" active={tab}>
        <CreditsField items={value.credits || []} onChange={(next) => update({ credits: next })} />
      </AdminTabPanel>

      <AdminTabPanel id="tech" active={tab}>
        <AdminGroup>
          <TechnicalNotesField value={value.technical || {}} onChange={(technical) => update({ technical })} />
          {value.format && !value.technical?.camera && (
            <Field label="Captura (campo antiguo)">
              <input className={inputCls} value={value.format || ""} onChange={(e) => update({ format: e.target.value })} />
              <span className="mt-1 block text-[13px] text-neutral-400">Se muestra mientras no rellenes Cámara y Ópticas. Puedes copiarlo a esos campos y vaciarlo.</span>
            </Field>
          )}
        </AdminGroup>
      </AdminTabPanel>

      <AdminTabPanel id="links" active={tab}>
        <div>
          <h2 className="mb-2 text-[15px] text-white">Ver el proyecto y ficha</h2>
          <WatchLinksField value={value} onChange={update} errors={errors} projectSlug={projectSlug} onUploadStart={ensureSlug} />
        </div>
        <div>
          <h2 className="mb-2 text-[15px] text-white">Prensa y festivales</h2>
          <ProjectLinksField items={value.links || []} onChange={(next) => update({ links: next })} errors={errors} projectSlug={projectSlug} onUploadStart={ensureSlug} />
        </div>
      </AdminTabPanel>

      <AdminTabPanel id="awards" active={tab}>
        <RecognitionsField items={value.recognitions || []} onChange={(next) => update({ recognitions: next })} projectSlug={projectSlug} onUploadStart={ensureSlug} />
      </AdminTabPanel>
    </div>
  );
};
