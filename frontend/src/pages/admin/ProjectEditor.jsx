import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { newProjectId } from "../../lib/contentStore";
import { useAdminContent } from "./hooks/useAdminContent";
import { ProjectForm } from "./ProjectForm";
import { AdminButton } from "./AdminButton";
import { AdminSection } from "./AdminSection";
import { AdminDialog } from "./AdminDialog";
import { validateProject } from "./lib/projectValidation";
import { clearProjectDraft, loadProjectDraft, saveProjectDraft } from "./lib/projectDraft";
import { rebaseDraft, sameValue } from "./lib/rebaseDraft";
import { withEssentialCredits } from "../../lib/projectSheet";

const emptyProject = () => ({
  id: newProjectId(),
  slug: "",
  category: "fiction",
  title: "",
  year: new Date().getFullYear(),
  type: { es: "", en: "" },
  director: "",
  production_company: "",
  format: "",
  synopsis: { es: "", en: "" },
  cover: "",
  poster: "",
  preview_url: "",
  stills: [],
  bts: [],
  recognitions: [],
  links: [],
  credits: withEssentialCredits([]),
  technical: {},
  external_link: "",
  watch_link: "",
  published: true,
  preview_crop: { x: 0, y: 0, w: 1, h: 1 },
});

export const ProjectEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { content, saveNewProject, saveProject, saveStates } = useAdminContent();
  const isNew = !id || id === "new";
  const existing = content.projects.find((project) => project.id === id);
  const draftKey = isNew ? "new" : id;
  // Proyectos que nunca han tenido créditos abren con los puestos esenciales vacíos.
  const initial = useMemo(() => {
    if (!existing) return emptyProject();
    return Array.isArray(existing.credits) ? existing : { ...existing, credits: withEssentialCredits([]) };
  }, [existing]);
  const [draft, setDraft] = useState(initial);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const errors = validateProject(draft, content.projects);
  const dirty = !sameValue(draft, initial);

  const loadedKey = useRef(null);
  const baseRef = useRef(initial);
  const savedRef = useRef(false);

  useEffect(() => {
    if (loadedKey.current !== draftKey) {
      // Al abrir: recupera lo que quedó sin guardar, encima de la versión actual.
      loadedKey.current = draftKey;
      const stored = loadProjectDraft(draftKey);
      const usable = stored?.project && (stored.base || stored.project.updated_at === initial.updated_at);
      setDraft(usable ? rebaseDraft(stored.base || initial, stored.project, initial) : initial);
    } else {
      const base = baseRef.current;
      setDraft((current) => rebaseDraft(base, current, initial));
    }
    baseRef.current = initial;
  }, [draftKey, initial]);

  useEffect(() => {
    if (savedRef.current) return;
    if (dirty) saveProjectDraft(draftKey, { project: draft, base: initial });
    else clearProjectDraft(draftKey);
  }, [dirty, draft, draftKey, initial]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "s") {
        event.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const onUnload = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  const handleSave = async () => {
    if (Object.keys(errors).length) {
      toast.error(Object.values(errors)[0]);
      return;
    }
    savedRef.current = true; // ya no hay que conservar copia de este borrador
    try {
      if (isNew) await saveNewProject(draft);
      else await saveProject(draft);
    } catch {
      savedRef.current = false; // el aviso ya lo muestra useAdminContent
      return;
    }
    clearProjectDraft(draftKey);
    navigate("/admin/projects");
  };

  if (!isNew && !existing) {
    return <p className="text-neutral-500">Proyecto no encontrado.</p>;
  }

  return (
    <AdminSection
      title={isNew ? "Nuevo proyecto" : draft.title || "Editar proyecto"}
      description="Guarda de forma explícita. Los cambios se conservan en esta sesión si sales por error."
      actions={
        <div className="flex items-center gap-2">
          {dirty && <span className="text-[10px] uppercase tracking-[0.18em] text-amber-400">Cambios sin guardar</span>}
          <Link to="/admin/projects" onClick={(e) => { if (dirty) { e.preventDefault(); setConfirmLeave(true); } }}>
            <AdminButton variant="ghost">Cancelar</AdminButton>
          </Link>
          <AdminButton data-testid="admin-save-project" variant="primary" disabled={saveStates.projects === "saving"} onClick={handleSave}>
            {saveStates.projects === "saving" ? "Guardando…" : "Guardar"}
          </AdminButton>
        </div>
      }
    >
      <ProjectForm value={draft} onChange={setDraft} errors={errors} />
      <AdminDialog
        open={confirmLeave}
        title="Cambios sin guardar"
        description="Si sales ahora, el borrador se conserva en esta sesión."
        confirmLabel="Salir"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => navigate("/admin/projects")}
      />
    </AdminSection>
  );
};
