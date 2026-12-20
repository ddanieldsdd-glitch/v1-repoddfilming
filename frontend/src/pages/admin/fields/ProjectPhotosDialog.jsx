import { useState } from "react";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinary";
import { AdminDialog } from "../AdminDialog";

const KINDS = [
  { id: "stills", label: "Fotogramas" },
  { id: "bts", label: "BTS" },
];

/**
 * Fotogramas y BTS de los proyectos. `selected` = URLs ya elegidas, en orden (se numeran).
 * `onPick(url, project)` añade o quita. `first` pone un proyecto el primero.
 */
export const ProjectPhotosDialog = ({ open, onClose, projects = [], selected = [], onPick, title = "Elegir fotos", first = "", initialKind = "stills" }) => {
  const [chosenKind, setKind] = useState(null);
  const kind = chosenKind || initialKind;
  const list = projects
    .filter((p) => p.published !== false && p[kind]?.some(Boolean))
    .sort((a, b) => (b.slug === first) - (a.slug === first));

  return (
    <AdminDialog open={open} wide title={title} cancelLabel="Hecho" onCancel={onClose} testId="admin-stills-dialog">
      <div role="radiogroup" aria-label="Qué fotos" className="mb-5 flex gap-2">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={kind === k.id}
            onClick={() => setKind(k.id)}
            className={`rounded-full border px-4 py-1.5 text-[13px] transition-colors ${kind === k.id ? "border-white bg-white text-black" : "border-white/20 text-neutral-300 hover:border-white/50"}`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="max-h-[56vh] space-y-6 overflow-y-auto pr-1">
        {list.map((p) => (
          <section key={p.id || p.slug}>
            <h4 className="mb-2 text-[13px] text-neutral-300">{p.title}</h4>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {p[kind].filter(Boolean).map((url, i) => {
                const at = selected.indexOf(url);
                return (
                  <button
                    key={url}
                    type="button"
                    data-photo=""
                    aria-pressed={at >= 0}
                    aria-label={`${kind === "bts" ? "BTS" : "Fotograma"} ${i + 1} de ${p.title}`}
                    onClick={() => onPick(url, p)}
                    className={`relative aspect-video overflow-hidden rounded-md border-2 bg-neutral-900 transition-colors ${at >= 0 ? "border-white" : "border-transparent hover:border-white/50"}`}
                  >
                    <img src={optimizeCloudinaryUrl(url, { width: 400 })} alt="" loading="lazy" className={`h-full w-full ${kind === "bts" ? "object-contain" : "object-cover"}`} />
                    {at >= 0 && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-medium text-black">{at + 1}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!list.length && <p className="text-[14px] text-neutral-400">Ningún proyecto tiene fotos de este tipo.</p>}
      </div>
    </AdminDialog>
  );
};
