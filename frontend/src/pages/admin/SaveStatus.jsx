const LABELS = {
  saving: "Guardando…",
  dirty: "Guardando en un momento…",
  invalid: "Sin guardar: revisa lo marcado",
  saved: "Guardado",
  error: "No se ha podido guardar",
  conflict: "Hay una versión más nueva",
};

/** Estado del guardado automático. En reposo recuerda que se guarda solo. */
export const SaveStatus = ({ saveState, onReload }) => {
  const problem = ["error", "conflict", "invalid"].includes(saveState);
  const busy = saveState === "saving" || saveState === "dirty";
  return (
    <div
      className={`flex items-center gap-2 text-[13px] ${problem ? "text-amber-400" : "text-neutral-400"}`}
      data-testid="admin-save-status"
      role="status"
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${problem ? "bg-amber-400" : busy ? "animate-pulse bg-white" : "bg-emerald-400"}`}
      />
      {LABELS[saveState] || "Se guarda solo"}
      {saveState === "conflict" && onReload && (
        <button type="button" onClick={onReload} className="rounded-md border border-amber-400/40 px-2 py-1 text-[12px] transition-colors hover:bg-amber-400 hover:text-black">
          Recargar
        </button>
      )}
    </div>
  );
};
