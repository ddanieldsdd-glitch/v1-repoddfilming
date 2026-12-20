import { useCallback, useRef, useState } from "react";
import { Images } from "lucide-react";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";
import { NEWS_KINDS, emptyNews, newsFromProjectLink } from "../../../lib/news";
import { linkHost, linkTypeLabel, sameLinkKey } from "../../../lib/projectLinks";
import { AdminDialog } from "../AdminDialog";
import { Sortable, moveItem } from "../Sortable";
import { btnCls, hintCls, inputCls, textareaCls } from "../styles";
import { Field } from "./Field";
import { ImageUrlField } from "./ImageUrlField";
import { ProjectPhotosDialog } from "./ProjectPhotosDialog";
import { FoldRow, useOpenRow } from "./FoldRow";

async function fetchArticle(url) {
  const res = await fetch("/api/link-preview", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, article: true }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

/** Novedades de Dani o sus proyectos. Si hay enlace, rellena lo demás. */
export const NewsField = ({ items = [], projects = [], onChange, errors = {} }) => {
  const list = Array.isArray(items) ? items : [];
  const [loading, setLoading] = useState(null);
  const { open, setOpen, toggle, onMoved, onRemoved } = useOpenRow();
  const [importing, setImporting] = useState(false);
  const [photoFor, setPhotoFor] = useState(null); // noticia para la que se elige foto
  const closeImport = useCallback(() => setImporting(false), []);
  const closePhotos = useCallback(() => setPhotoFor(null), []);
  const published = projects.filter((p) => p.published !== false);
  const withLinks = published
    .map((p) => ({ project: p, links: (p.links || []).filter((l) => l?.label && /^https?:\/\//i.test(l.url || "")) }))
    .filter((g) => g.links.length);
  const indexOfLink = (url) => list.findIndex((n) => n.url && sameLinkKey(n.url) === sameLinkKey(url));
  const toggleLink = (project, link) => {
    const at = indexOfLink(link.url);
    setOpen(null);
    onChange(at >= 0 ? list.filter((_, i) => i !== at) : [newsFromProjectLink(project, link), ...list]);
  };
  // La consulta tarda: al volver se aplica sobre la lista de ese momento.
  const latest = useRef({ list, onChange });
  latest.current = { list, onChange };
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));

  const fill = async (i) => {
    const url = String(list[i]?.url || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("Primero pega el enlace del artículo");
      return;
    }
    setLoading(url);
    try {
      const info = await fetchArticle(url);
      // Lo que ya esté escrito se respeta.
      latest.current.onChange(
        latest.current.list.map((item) =>
          item.url === url
            ? {
                ...item,
                title: { ...item.title, es: item.title?.es || info.title || "" },
                source: item.source || info.source || "",
                year: item.year || info.year || "",
                image: item.image || info.image || "",
              }
            : item,
        ),
      );
      if (info.image) toast.success("Datos rellenados. Repásalos.");
      else toast.info("Datos rellenados, sin foto: esa web no la deja coger. Súbela a mano.");
    } catch (err) {
      toast.error(err.message || "No se pudo leer esa web. Rellénalo a mano.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-3 md:col-span-2" data-testid="admin-news">
      <p className={hintCls}>
        Salen debajo de tu texto, en este orden. Pulsa una para editarla; solo hace falta el titular.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-testid="admin-add-news" className={btnCls} onClick={() => { setOpen(0); onChange([emptyNews(), ...list]); }}>
          + Añadir noticia
        </button>
        <button type="button" data-testid="admin-import-news" className={btnCls} onClick={() => setImporting(true)}>
          Traer de los proyectos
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
            thumb={
              <span className="block aspect-video w-20 shrink-0 overflow-hidden rounded bg-neutral-900">
                {item.image && <img src={optimizeCloudinaryUrl(item.image, { width: 300 })} alt="" className="h-full w-full object-cover" />}
              </span>
            }
            title={item.title?.es || "Noticia nueva"}
            detail={[NEWS_KINDS.find((k) => k.id === item.kind)?.es, item.source, item.year, projects.find((p) => p.slug === item.project_slug)?.title].filter(Boolean).join(" · ")}
            alert={errors[`news.${i}.title`] || errors[`news.${i}.url`] ? "Falta algo por corregir" : ""}
            open={open === i}
            onToggle={() => toggle(i)}
            removeLabel="Quitar noticia"
            onRemove={() => { onRemoved(i); onChange(list.filter((_, idx) => idx !== i)); }}
          >
            <div>
              <Field label="Enlace (opcional)" as="div">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input aria-label="Enlace" className={inputCls} placeholder="https://…" value={item.url || ""} onChange={(e) => set(i, { url: e.target.value.trim() })} />
                  <button type="button" className={`${btnCls} shrink-0 justify-center`} onClick={() => fill(i)} disabled={loading !== null}>
                    {loading && loading === item.url ? "Leyendo…" : "Rellenar desde el enlace"}
                  </button>
                </div>
              </Field>
              {errors[`news.${i}.url`] && <p className="mt-1 text-[13px] text-amber-400">{errors[`news.${i}.url`]}</p>}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Field label="Titular (español)">
                  <input className={inputCls} value={item.title?.es || ""} onChange={(e) => set(i, { title: { ...item.title, es: e.target.value } })} />
                </Field>
                {errors[`news.${i}.title`] && <p className="mt-1 text-[13px] text-amber-400">{errors[`news.${i}.title`]}</p>}
              </div>
              <Field label="Titular (inglés)">
                <input className={inputCls} placeholder="Vacío: sale el español" value={item.title?.en || ""} onChange={(e) => set(i, { title: { ...item.title, en: e.target.value } })} />
              </Field>
              <Field label="Texto (español, opcional)">
                <textarea className={textareaCls} value={item.text?.es || ""} onChange={(e) => set(i, { text: { ...item.text, es: e.target.value } })} />
              </Field>
              <Field label="Texto (inglés)">
                <textarea className={textareaCls} placeholder="Vacío: sale el español" value={item.text?.en || ""} onChange={(e) => set(i, { text: { ...item.text, en: e.target.value } })} />
              </Field>
              <Field label="Medio o lugar">
                <input className={inputCls} placeholder="p. ej. Fotogramas" value={item.source || ""} onChange={(e) => set(i, { source: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Tipo">
                  <select className={inputCls} value={item.kind || "news"} onChange={(e) => set(i, { kind: e.target.value })}>
                    {NEWS_KINDS.map((k) => <option key={k.id} value={k.id}>{k.es}</option>)}
                  </select>
                </Field>
                <Field label="Año">
                  <input className={inputCls} inputMode="numeric" value={item.year || ""} onChange={(e) => set(i, { year: e.target.value })} />
                </Field>
              </div>
            </div>
            <div>
              <Field label="Proyecto">
                <select data-testid="admin-news-project" className={inputCls} value={item.project_slug || ""} onChange={(e) => set(i, { project_slug: e.target.value })}>
                  <option value="">— Ninguno —</option>
                  {projects.map((p) => <option key={p.id || p.slug} value={p.slug}>{p.title}</option>)}
                </select>
              </Field>
              {item.project_slug && (
                <p className="mt-1 text-[13px] text-neutral-500">
                  {item.url ? "Sale también en la ficha del proyecto, junto a sus enlaces." : "Para salir también en la ficha del proyecto necesita un enlace. Sin él, la noticia lleva a esa ficha."}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <ImageUrlField label="Foto" value={item.image || ""} onChange={(image) => set(i, { image })} assetType="site" />
              <button type="button" className={btnCls} onClick={() => setPhotoFor(i)}>
                <Images className="h-4 w-4" aria-hidden="true" />
                Elegir de los proyectos
              </button>
            </div>
          </FoldRow>
        )}
      />
      <ProjectPhotosDialog
        open={photoFor !== null}
        onClose={closePhotos}
        title="Elegir foto"
        projects={projects}
        first={list[photoFor]?.project_slug}
        selected={list[photoFor]?.image ? [list[photoFor].image] : []}
        onPick={(image) => { set(photoFor, { image }); closePhotos(); }}
      />
      <AdminDialog open={importing} wide title="Noticias de tus proyectos" description="Los enlaces que ya tienen las fichas. Al elegir uno se añade a News; luego puedes cambiarle el titular." cancelLabel="Hecho" onCancel={closeImport} testId="admin-news-import">
        <div className="max-h-[56vh] space-y-6 overflow-y-auto pr-1">
          {withLinks.map(({ project, links }) => (
            <section key={project.id || project.slug}>
              <h4 className="mb-2 text-[13px] text-neutral-300">{project.title}</h4>
              <ul className="space-y-2">
                {links.map((link) => {
                  const added = indexOfLink(link.url) >= 0;
                  return (
                    <li key={link.url}>
                      <button
                        type="button"
                        aria-pressed={added}
                        onClick={() => toggleLink(project, link)}
                        className={`flex w-full items-center gap-4 rounded-md border p-2 text-left transition-colors ${added ? "border-white" : "border-white/10 hover:border-white/40"}`}
                      >
                        <span className="aspect-video w-24 shrink-0 overflow-hidden rounded bg-neutral-900">
                          {link.image && <img src={optimizeCloudinaryUrl(link.image, { width: 300 })} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] text-white">{link.label}</span>
                          <span className="block truncate text-[13px] text-neutral-500">{linkTypeLabel(link.type)} · {linkHost(link.url)}</span>
                        </span>
                        <span className={`shrink-0 pr-2 text-[13px] ${added ? "text-white" : "text-neutral-400"}`}>{added ? "Añadida ✓" : "Añadir"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {!withLinks.length && <p className="text-[14px] text-neutral-400">Ningún proyecto tiene enlaces todavía.</p>}
        </div>
      </AdminDialog>
    </div>
  );
};
