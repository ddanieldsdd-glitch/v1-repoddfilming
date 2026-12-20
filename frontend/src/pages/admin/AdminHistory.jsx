import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";
import { AdminSection } from "./AdminSection";
import { AdminButton } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { useAdminContent } from "./hooks/useAdminContent";
import { historyEffect, historyLabel } from "./lib/adminLabels";

const when = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};

export const AdminHistory = () => {
  const { content, reload, importContent, resetAll } = useAdminContent();
  const [items, setItems] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | error
  const [target, setTarget] = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/content-history", { credentials: "same-origin" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setItems(data.items || []);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const restore = async () => {
    const entry = target;
    setTarget(null);
    setBusy(true);
    try {
      const res = await fetch("/api/content-history", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: entry.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.message || "No se ha podido recuperar la copia");
      await reload();
      toast.success("Copia recuperada");
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const readFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        if (!json.site || !Array.isArray(json.projects)) throw new Error();
        setImportPreview(json);
      } catch {
        toast.error("Ese archivo no es una copia de la web");
      }
    };
    reader.readAsText(file);
  };

  return (
    <AdminSection title="Copias" description="Cada vez que guardas, se queda una copia de cómo estaba antes. Aquí puedes volver a una de las últimas 30.">
      <ul className="divide-y divide-white/10 rounded-lg border border-white/10" data-testid="admin-history">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-[14px] text-white">{historyLabel(item, content.projects)}</p>
              <p className="text-[13px] text-neutral-400">{when(item.createdAt)}</p>
            </div>
            <AdminButton disabled={busy} onClick={() => setTarget(item)}>Recuperar</AdminButton>
          </li>
        ))}
        {!items.length && (
          <li className="px-4 py-8 text-center text-[14px] text-neutral-400">
            {state === "loading" ? "Cargando…" : state === "error" ? "No se han podido cargar las copias." : "Todavía no hay copias."}
          </li>
        )}
      </ul>

      <div className="mt-10 border-t border-white/10 pt-8">
        <h2 className="mb-1 text-[15px] text-white">Copia en tu ordenador</h2>
        <p className="mb-4 max-w-2xl text-[13px] leading-relaxed text-neutral-400">
          Descarga todos los textos, enlaces y el orden en un archivo. Las fotos siguen en Cloudinary; el archivo guarda dónde está cada una.
        </p>
        <div className="flex flex-wrap gap-3">
          <AdminButton data-testid="admin-export" onClick={exportJson}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Descargar copia
          </AdminButton>
          <AdminButton data-testid="admin-import" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Cargar una copia
          </AdminButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            aria-label="Archivo de copia"
            data-testid="admin-import-input"
            onChange={(e) => {
              readFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="mt-10 border-t border-white/10 pt-8">
        <h2 className="mb-1 text-[15px] text-white">Empezar de cero</h2>
        <p className="mb-4 max-w-2xl text-[13px] leading-relaxed text-neutral-400">Sustituye todo por el contenido con el que se creó la web.</p>
        <AdminButton variant="danger" onClick={() => setConfirmReset(true)}>Restablecer</AdminButton>
      </div>

      <AdminDialog
        open={Boolean(target)}
        title="Recuperar esta copia"
        description={target ? `${historyEffect(target.scope)} Lo que hay ahora también se guarda como copia, por si quieres volver.` : ""}
        confirmLabel="Recuperar"
        confirmVariant="primary"
        onCancel={() => setTarget(null)}
        onConfirm={restore}
      />
      <AdminDialog
        open={Boolean(importPreview)}
        title="Cargar una copia"
        description={importPreview ? `Tiene ${importPreview.projects.length} proyectos y sustituye todo el contenido actual de la web.` : ""}
        confirmLabel="Sustituir todo"
        onCancel={() => setImportPreview(null)}
        onConfirm={async () => {
          const json = importPreview;
          setImportPreview(null);
          await importContent(json).then(load).catch(() => {});
        }}
      />
      <AdminDialog
        open={confirmReset}
        title="Restablecer todo"
        description="Se sustituye todo el contenido actual, proyectos incluidos, por el original de la web."
        confirmLabel="Restablecer"
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await resetAll().then(load).catch(() => {});
        }}
      />
    </AdminSection>
  );
};
