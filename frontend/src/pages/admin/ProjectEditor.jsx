import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { newProjectId } from "../../lib/contentStore";
import { useAdminContent } from "./hooks/useAdminContent";
import { PROJECT_TABS, ProjectForm, tabOfError } from "./ProjectForm";
import { AdminButton, adminButtonCls } from "./AdminButton";
import { AdminSection, AdminTabs } from "./AdminSection";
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
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [tab, setTab] = useState(PROJECT_TABS[0].id);
  const [tried, setTried] = useState(!isNew); // en uno nuevo, los avisos salen al intentar guardar
  const errors = validateProject(draft, content.projects);
  const dirty = !sameValue(draft, initial);
  const saving = saveStates.projects === "saving";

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
      const [key, message] = Object.entries(errors)[0];
      setTried(true);
      setTab(tabOfError(key));
      toast.error(message);
      return;
    }
    if (saving) return;
    savedRef.current = true; // ya no hay que conservar copia de este borrador
    try {
      if (isNew) await saveNewProject(draft);
      else await saveProject(draft);
    } catch {
      savedRef.current = false; // el aviso ya lo muestra useAdminContent
      return;
    }
    clearProjectDraft(draftKey);
    if (isNew) navigate(`/admin/projects/${draft.id}`, { replace: true });
    else savedRef.current = false;
  };

  if (!isNew && !existing) {
    return <p className="text-neutral-500">Proyecto no encontrado.</p>;
  }

  const shownErrors = tried ? errors : {};
  const alerts = new Set(Object.keys(shownErrors).map(tabOfError));

  return (
    <AdminSection
      title={
        <span className="flex min-w-0 items-center gap-3">
          <Link
            to="/admin/projects"
            aria-label="Volver a Proyectos"
            title="Volver a Proyectos"
            onClick={(e) => { if (dirty) { e.preventDefault(); setConfirmLeave(true); } }}
            className="-ml-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <span className="truncate">{draft.title || (isNew ? "Nuevo proyecto" : "Sin título")}</span>
        </span>
      }
      actions={
        <>
          {dirty && !isNew && (
            <>
              <span className="hidden text-[13px] text-amber-400 sm:inline">Sin guardar</span>
              <AdminButton variant="ghost" className="!px-2" onClick={() => setConfirmDiscard(true)}>Descartar</AdminButton>
            </>
          )}
          {!isNew && existing.slug && (
            <Link to={`/project/${existing.slug}`} target="_blank" rel="noopener noreferrer" aria-label="Ver ficha" className={`${adminButtonCls("secondary")} !px-3 sm:!px-4`}>
              <span className="hidden sm:inline">Ver ficha</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          <AdminButton data-testid="admin-save-project" variant="primary" disabled={saving || (!isNew && !dirty)} onClick={handleSave}>
            {saving ? "Guardando…" : isNew ? "Crear proyecto" : dirty ? "Guardar" : "Guardado"}
          </AdminButton>
        </>
      }
      tabs={
        <AdminTabs
          active={tab}
          onChange={(id) => { setTab(id); window.scrollTo({ top: 0, behavior: "instant" }); }}
          tabs={PROJECT_TABS.map((t) => ({ ...t, count: t.countOf?.(draft), alert: alerts.has(t.id) }))}
        />
      }
    >
      <ProjectForm value={draft} onChange={setDraft} errors={shownErrors} tab={tab} />
      <AdminDialog
        open={confirmLeave}
        title="Cambios sin guardar"
        description="Puedes salir: lo que has escrito te espera aquí mientras no cierres esta pestaña del navegador, pero no se verá en la web hasta que lo guardes."
        confirmLabel="Salir sin guardar"
        confirmVariant="primary"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => navigate("/admin/projects")}
      />
      <AdminDialog
        open={confirmDiscard}
        title="Descartar cambios"
        description="El proyecto vuelve a como estaba la última vez que lo guardaste."
        confirmLabel="Descartar"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => { setDraft(initial); setConfirmDiscard(false); }}
      />
    </AdminSection>
  );
};
