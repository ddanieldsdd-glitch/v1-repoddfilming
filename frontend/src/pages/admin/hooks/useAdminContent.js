import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  fetchContent,
  createProject,
  updateProject,
  deleteProject,
  reorderProjects,
  updateSite,
  updateHomeLayout,
  pushContent,
  getDefaultContent,
  ContentConflictError,
} from "../../../lib/contentStore";

const AdminContentContext = createContext(null);

export const AdminContentProvider = ({ initialContent, children }) => {
  const [content, setContentState] = useState(initialContent);
  // Última versión conocida y cola: cada guardado sale cuando ha acabado el anterior,
  // así ninguno se apoya en datos viejos ni pisa al otro.
  const contentRef = useRef(initialContent);
  const queue = useRef(Promise.resolve());
  const setContent = useCallback((next) => {
    contentRef.current = next;
    setContentState(next);
  }, []);
  const [saveStates, setSaveStates] = useState({
    site: "idle",
    home: "idle",
    projects: "idle",
  });
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const reload = useCallback(async () => {
    const next = await fetchContent();
    setContent(next);
    setSaveStates({ site: "idle", home: "idle", projects: "idle" });
    return next;
  }, [setContent]);

  const run = useCallback((scope, action, successMessage) => {
    const task = async () => {
      setSaveStates((prev) => ({ ...prev, [scope]: "saving" }));
      try {
        const next = await action(contentRef.current);
        setContent(next);
        setSaveStates((prev) => ({ ...prev, [scope]: "saved" }));
        setLastSavedAt(new Date());
        if (successMessage) toast.success(successMessage);
        return next;
      } catch (err) {
        if (err instanceof ContentConflictError) {
          setSaveStates((prev) => ({ ...prev, [scope]: "conflict" }));
          toast.error("Este contenido se modificó en otra sesión. Recarga antes de guardar.");
        } else {
          setSaveStates((prev) => ({ ...prev, [scope]: "error" }));
          toast.error(err.message || "Error al guardar");
        }
        throw err;
      }
    };
    const result = queue.current.then(task);
    queue.current = result.catch(() => {});
    return result;
  }, [setContent]);

  const value = useMemo(
    () => ({
      content,
      saveStates,
      lastSavedAt,
      reload,
      saving: Object.values(saveStates).includes("saving"),
      saveSite: (payload) => run("site", (current) => updateSite(current, payload)),
      saveHome: (payload) => run("home", (current) => updateHomeLayout(current, payload)),
      saveNewProject: (project) =>
        run("projects", (current) => createProject(current, project, { position: "start" }), "Proyecto creado"),
      saveProject: (project) =>
        run("projects", (current) => updateProject(current, project), "Proyecto guardado"),
      removeProject: (project) =>
        run("projects", (current) => deleteProject(current, project), "Proyecto eliminado"),
      moveProjects: (order) =>
        run("projects", (current) => reorderProjects(current, order)),
      importContent: (json) =>
        run("projects", (current) => pushContent({ ...json, updated_at: current.updated_at }), "Importado"),
      resetAll: () =>
        run(
          "projects",
          (current) => pushContent({ ...getDefaultContent(), updated_at: current.updated_at }),
          "Contenido restablecido",
        ),
    }),
    [content, lastSavedAt, reload, run, saveStates],
  );

  return <AdminContentContext.Provider value={value}>{children}</AdminContentContext.Provider>;
};

export const useAdminContent = () => {
  const ctx = useContext(AdminContentContext);
  if (!ctx) throw new Error("useAdminContent must be used inside AdminContentProvider");
  return ctx;
};
