import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { resolveHomeStill, stillChoices } from "../../lib/homeGrid";
import { SHOWREEL_PLACEMENTS } from "../../lib/crop";
import { Field } from "./fields/Field";
import { btnCls, hintCls, inputCls } from "./styles";
import { AdminGroup, AdminSection } from "./AdminSection";
import { SaveStatus } from "./SaveStatus";
import { useAdminContent } from "./hooks/useAdminContent";
import { useSectionDraft } from "./hooks/useSectionDraft";
import { useCallback, useMemo, useState } from "react";
import { optimizeCloudinaryUrl } from "../../lib/cloudinary";
import { adminButtonCls } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { RemoveButton } from "./fields/RemoveButton";
import { Sortable, moveItem } from "./Sortable";

const snapshot = (content) => ({
  home_max: content.site?.home_max ?? 12,
  showreel_url: content.site?.showreel_url || "",
  showreel_placement: content.site?.showreel_placement || "nav",
  rows: (content.projects || []).map((p, i) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    cover: p.cover,
    poster: p.poster,
    stills: p.stills || [],
    home_featured: p.home_featured !== false,
    home_order: Number.isFinite(Number(p.home_order)) ? Number(p.home_order) : i + 1,
    home_size: p.home_size || "medium",
    home_still: p.home_still || "",
    home_still_ratio:
      Number.isFinite(Number(p.home_still_ratio)) && Number(p.home_still_ratio) > 0
        ? Number(p.home_still_ratio)
        : null,
  })),
});

const isVideoUrl = (url) => /vimeo\.com|youtube\.com|youtu\.be/.test(url);

const naturalRatio = (image) => {
  if (!image?.naturalWidth || !image?.naturalHeight) return null;
  return Number((image.naturalWidth / image.naturalHeight).toFixed(6));
};

export const HomeLayoutSection = () => {
  const { content, saveHome, saveStates, reload } = useAdminContent();
  const initial = useMemo(() => snapshot(content), [content]);
  const [editingId, setEditingId] = useState(null);
  const closePicker = useCallback(() => setEditingId(null), []);

  const { draft, setDraft, status } = useSectionDraft({
    initial,
    debounceMs: 1800,
    onSave: async (next) => {
      await saveHome({
        home_max: Number(next.home_max) || 12,
        showreel_url: next.showreel_url,
        showreel_placement: next.showreel_placement,
        projects: next.rows.map((row) => ({
          id: row.id,
          home_featured: row.home_featured,
          home_order: row.home_order,
          home_size: row.home_size,
          home_still: row.home_still,
          home_still_ratio: row.home_still_ratio,
        })),
      });
    },
  });

  const patch = (id, next) =>
    setDraft((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.id === id ? { ...row, ...next } : row)),
    }));

  const selectStill = (id, url) => {
    patch(id, { home_still: url, home_still_ratio: null });
    // Se mide el original, no la miniatura, para que la cuadrícula no baile.
    const probe = new Image();
    probe.onload = () => {
      const measured = naturalRatio(probe);
      if (!measured) return;
      setDraft((current) => ({
        ...current,
        rows: current.rows.map((row) =>
          row.id === id && row.home_still === url
            ? { ...row, home_still_ratio: measured }
            : row,
        ),
      }));
    };
    probe.src = url;
  };

  const sorted = [...draft.rows].sort(
    (a, b) => Number(a.home_order) - Number(b.home_order) || a.title.localeCompare(b.title),
  );
  const featured = sorted.filter((row) => row.home_featured);
  const rest = sorted.filter((row) => !row.home_featured);
  const max = Number(draft.home_max) || 12;

  const setFeatured = (list) =>
    setDraft((current) => ({
      ...current,
      rows: current.rows.map((row) => {
        const idx = list.findIndex((item) => item.id === row.id);
        return idx >= 0 ? { ...row, home_featured: true, home_order: idx + 1 } : row;
      }),
    }));

  const editing = featured.find((row) => row.id === editingId);
  const editingProject = editing && content.projects.find((p) => p.id === editing.id);

  return (
    <AdminSection
      title="Portada"
      actions={
        <>
          <SaveStatus saveState={status === "idle" || status === "saved" ? saveStates.home : status} onReload={reload} />
          <Link to="/" target="_blank" rel="noopener noreferrer" className={adminButtonCls("secondary")}>
            Ver portada
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      }
      testId="admin-home-layout"
    >
      <p className={`${hintCls} mb-4`}>
        Arrastra desde los puntos para ordenar. Pulsa una foto para elegir otra de ese proyecto.
      </p>
      <Sortable
        grid
        testId="admin-home-grid"
        items={featured}
        getKey={(row) => row.id}
        onMove={(from, to) => setFeatured(moveItem(featured, from, to))}
        className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
        itemClassName="overflow-hidden rounded-lg border border-white/10 bg-[#0a0a0a]"
        renderItem={(row, i, handle) => {
          const still = resolveHomeStill(row);
          return (
            <div className={i >= max ? "opacity-45" : ""}>
              <button type="button" onClick={() => setEditingId(row.id)} aria-label={`Elegir foto de ${row.title}`} className="group relative block aspect-video w-full overflow-hidden bg-neutral-900">
                {still && (
                  <img
                    src={optimizeCloudinaryUrl(still, { width: 600 })}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-cover"
                    onLoad={(event) => {
                      const ratio = naturalRatio(event.currentTarget);
                      // Solo si falta: la miniatura puede redondear distinto que el original.
                      if (ratio && !row.home_still_ratio) patch(row.id, { home_still_ratio: ratio });
                    }}
                  />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[13px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  Cambiar foto
                </span>
              </button>
              <div className="flex items-center py-1 pr-1">
                {handle}
                <span className="min-w-0 flex-1 truncate text-[14px] text-white">
                  <span className="mr-2 text-[12px] tabular-nums text-neutral-500">{i + 1}</span>
                  {row.title}
                </span>
                <RemoveButton label={`Quitar ${row.title} de la portada`} onClick={() => patch(row.id, { home_featured: false })} />
              </div>
              {i >= max && <p className="px-3 pb-2 text-[12px] text-neutral-300">No se ve: pasa del máximo</p>}
            </div>
          );
        }}
      />

      {rest.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[15px] text-white">Fuera de la portada</h2>
          <div className="flex flex-wrap gap-2">
            {rest.map((row) => (
              <button key={row.id} type="button" className={btnCls} onClick={() => setFeatured([...featured, row])}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {row.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 border-t border-white/10 pt-8">
        <AdminGroup title="Ajustes">
          <Field label="Enlace del showreel">
            <input className={inputCls} value={draft.showreel_url} onChange={(e) => setDraft((d) => ({ ...d, showreel_url: e.target.value }))} />
          </Field>
          <Field label="Dónde mostrar el showreel">
            <select className={inputCls} value={draft.showreel_placement} onChange={(e) => setDraft((d) => ({ ...d, showreel_placement: e.target.value }))}>
              {SHOWREEL_PLACEMENTS.map((p) => <option key={p.id} value={p.id}>{p.es}</option>)}
            </select>
          </Field>
          <Field label="Máximo de proyectos en la portada">
            <input type="number" min={1} max={24} className={inputCls} value={draft.home_max} data-testid="site-home-max" onChange={(e) => setDraft((d) => ({ ...d, home_max: parseInt(e.target.value, 10) || 12 }))} />
          </Field>
        </AdminGroup>
      </div>

      <AdminDialog
        open={Boolean(editing)}
        wide
        title={editing ? `Foto de «${editing.title}» en la portada` : ""}
        cancelLabel="Cerrar"
        onCancel={closePicker}
        testId="admin-still-picker"
      >
        {editing && (
          <>
            <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
              {stillChoices(editingProject || editing).filter((url) => !isVideoUrl(url)).map((url) => {
                const selected = resolveHomeStill(editing) === url;
                return (
                  <button
                    key={url}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => { selectStill(editing.id, url); closePicker(); }}
                    className={`relative aspect-video overflow-hidden rounded-md border-2 bg-neutral-900 transition-colors ${selected ? "border-white" : "border-transparent hover:border-white/50"}`}
                  >
                    <img src={optimizeCloudinaryUrl(url, { width: 400 })} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
            <Link to={`/admin/projects/${editing.id}`} className="mt-4 inline-block text-[13px] text-neutral-400 underline underline-offset-4 hover:text-white">
              Añadir más fotos en el proyecto
            </Link>
          </>
        )}
      </AdminDialog>
    </AdminSection>
  );
};
