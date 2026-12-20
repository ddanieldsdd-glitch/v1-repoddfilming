import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { RemoveButton } from "./RemoveButton";

/** Qué fila de una lista está abierta (una como mucho), siguiéndola al ordenar o quitar. */
export const useOpenRow = () => {
  const [open, setOpen] = useState(null);
  return {
    open,
    setOpen,
    toggle: (i) => setOpen((o) => (o === i ? null : i)),
    onMoved: (from, to) =>
      setOpen((o) => {
        if (o === null) return o;
        if (o === from) return to;
        if (from < o && to >= o) return o - 1;
        if (from > o && to <= o) return o + 1;
        return o;
      }),
    onRemoved: (i) => setOpen((o) => (o === null || o === i ? null : o > i ? o - 1 : o)),
  };
};

/** Fila plegable. El contenido sigue montado al cerrarla: así no se corta una subida a medias. */
export const FoldRow = ({ handle, thumb, title, detail, alert, open, onToggle, removeLabel, onRemove, children }) => (
  <div data-fold-row="">
    <div className="flex items-center gap-2">
      {handle}
      <button type="button" aria-expanded={open} onClick={onToggle} className="group flex min-w-0 flex-1 items-center gap-3 text-left">
        {thumb}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] text-white">{title}</span>
          {detail && <span className="block truncate text-[13px] text-neutral-500">{detail}</span>}
          {alert && <span className="block text-[13px] text-amber-300">{alert}</span>}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform group-hover:text-white ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <RemoveButton label={removeLabel} onClick={onRemove} />
    </div>
    <div hidden={!open}>
      <div className="mt-4 space-y-4 border-t border-white/10 pt-4">{children}</div>
    </div>
  </div>
);
