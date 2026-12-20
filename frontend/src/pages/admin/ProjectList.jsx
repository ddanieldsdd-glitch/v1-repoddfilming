import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { CATEGORIES } from "../../lib/contentStore";
import { fetchVimeoMeta } from "../../lib/vimeoMeta";
import { useAdminContent } from "./hooks/useAdminContent";
import { AdminSection } from "./AdminSection";
import { adminButtonCls } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { ProjectRow, needsRatio } from "./ProjectRow";
import { SaveStatus } from "./SaveStatus";
import { Sortable } from "./Sortable";
import { canReorderProjects, filterProjects, moveInSubsequence } from "./lib/filterProjects";
import { btnCls, inputCls } from "./styles";

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] transition-colors ${
      active ? "border-white bg-white text-black" : "border-white/15 text-neutral-300 hover:border-white/50"
    }`}
  >
    {children}
  </button>
);

export const ProjectList = () => {
  const { content, removeProject, moveProjects, saveProject, saveStates, reload } = useAdminContent();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("position");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [order, setOrder] = useState(null); // orden recién soltado, mientras se guarda

  const projects = useMemo(() => {
    if (!order) return content.projects;
    const byId = new Map(content.projects.map((p) => [p.id, p]));
    return order.map((id) => byId.get(id)).filter(Boolean);
  }, [content.projects, order]);

  const filtered = useMemo(
    () => filterProjects(projects, { query, status, category, sort }),
    [category, projects, query, sort, status],
  );
  const saving = saveStates.projects === "saving";
  const canReorder = canReorderProjects({ query, sort });
  const drafts = content.projects.filter((p) => p.published === false).length;
  const ratioPending = content.projects.filter(needsRatio);
  const filtering = query.trim() || status !== "all" || category !== "all";

  const move = async (from, to) => {
    const next = moveInSubsequence(projects, filtered.map(({ project }) => project.id), from, to);
    setOrder(next);
    try {
      await moveProjects(next);
    } catch {
      // el aviso ya lo muestra useAdminContent
    } finally {
      setOrder((current) => (current === next ? null : current)); // si ya hay otro en cola, manda ese
    }
  };

  const fixRatios = async () => {
    for (const project of ratioPending) {
      try {
        const meta = await fetchVimeoMeta(project.preview_url);
        if (meta?.aspect_ratio) await saveProject({ ...project, preview_video_ratio: meta.aspect_ratio });
      } catch {
        // sigue con el siguiente
      }
    }
  };

  return (
    <AdminSection
      title="Proyectos"
      actions={
        <>
          <SaveStatus saveState={saveStates.projects} onReload={reload} />
          <Link to="/admin/projects/new" data-testid="admin-add-project" className={adminButtonCls("primary")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Añadir proyecto
          </Link>
        </>
      }
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" aria-hidden="true" />
          <input
            className={`${inputCls} !pl-9`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, dirección o año"
            aria-label="Buscar proyecto"
            data-testid="admin-project-search"
          />
        </div>
        <select aria-label="Ordenar por" className={`${inputCls} sm:!w-52`} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="position">Como en la web</option>
          <option value="title">Por título</option>
          <option value="year">Por año</option>
        </select>
      </div>
      <div className="-mx-5 mb-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        <Chip active={category === "all" && status === "all"} onClick={() => { setCategory("all"); setStatus("all"); }}>Todos</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} active={category === c.id} onClick={() => setCategory(category === c.id ? "all" : c.id)}>{c.es}</Chip>
        ))}
        {(drafts > 0 || status === "draft") && (
          <Chip active={status === "draft"} onClick={() => setStatus(status === "draft" ? "all" : "draft")}>Ocultos ({drafts})</Chip>
        )}
      </div>

      {ratioPending.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-400/30 bg-amber-400/[0.05] px-4 py-3 text-[13px] text-amber-200">
          {ratioPending.length === 1 ? "Falta medir el vídeo de 1 proyecto." : `Falta medir el vídeo de ${ratioPending.length} proyectos.`}
          <button type="button" className={btnCls} disabled={saving} onClick={fixRatios}>Medir ahora</button>
        </div>
      )}

      <p className="mb-3 text-[13px] text-neutral-400">
        {canReorder
          ? "Arrastra desde los puntos para cambiar el orden de Obra. Pulsa un proyecto para editarlo."
          : "Para cambiar el orden, quita la búsqueda y elige «Como en la web»."}
      </p>

      <Sortable
        testId="admin-project-rows"
        items={filtered}
        getKey={({ project }) => project.id}
        onMove={move}
        disabled={!canReorder}
        className="overflow-visible rounded-lg border border-white/10"
        itemClassName="border-b border-white/10 bg-black first:rounded-t-lg last:rounded-b-lg last:border-b-0"
        renderItem={({ project }, i, handle) => (
          <ProjectRow
            project={project}
            handle={handle}
            saving={saving}
            onDelete={setDeleteTarget}
            onTogglePublished={() => saveProject({ ...project, published: project.published === false }).catch(() => {})}
          />
        )}
      />
      {!filtered.length && (
        <p className="py-10 text-center text-[14px] text-neutral-400">
          {filtering ? "Ningún proyecto coincide." : "Todavía no hay proyectos."}
        </p>
      )}

      <AdminDialog
        open={Boolean(deleteTarget)}
        title="Eliminar proyecto"
        description={deleteTarget ? `«${deleteTarget.title || deleteTarget.slug}» dejará de estar en la web. Podrás recuperarlo desde Copias. Si solo quieres que no se vea, ocúltalo con el ojo.` : ""}
        confirmLabel="Eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const target = deleteTarget;
          setDeleteTarget(null);
          await removeProject(target).catch(() => {});
        }}
      />
    </AdminSection>
  );
};
