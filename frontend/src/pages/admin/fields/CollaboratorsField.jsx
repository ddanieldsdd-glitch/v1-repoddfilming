import { emptyCollaborator } from "../../../lib/collaborators";
import { ImageUrlField } from "./ImageUrlField";
import { Field } from "./Field";
import { inputCls } from "../styles";

const smallBtn =
  "border border-white/15 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 hover:text-white hover:border-white/40 disabled:opacity-30 disabled:hover:text-neutral-400 disabled:hover:border-white/15";

/** Productoras colaboradoras del footer: nombre, logo y web. */
export const CollaboratorsField = ({ items = [], onChange, errors = {} }) => {
  const list = Array.isArray(items) ? items : [];
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="md:col-span-2 space-y-3" data-testid="admin-collaborators">
      <p className="text-[11px] text-neutral-500">
        Salen al final de cada página, en el footer, como una fila de logos que llevan a la web de cada productora. Mejor logos en PNG con fondo transparente. «Logo en blanco» lo pinta blanco para que se vea sobre el negro; desmárcalo si el logo ya es claro o tiene colores que quieras conservar.
      </p>

      {list.map((item, i) => (
        <div key={i} className="border border-white/10 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] tracking-[0.22em] uppercase text-neutral-500">
              {item.name || `Productora ${String(i + 1).padStart(2, "0")}`}
            </span>
            <div className="flex gap-1.5">
              <button type="button" className={smallBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
              <button type="button" className={smallBtn} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Bajar">↓</button>
              <button type="button" className={smallBtn} onClick={() => onChange(list.filter((_, idx) => idx !== i))} aria-label="Quitar productora">✕</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nombre">
              <input className={inputCls} placeholder="p. ej. Saturno Films" value={item.name || ""} onChange={(e) => set(i, { name: e.target.value })} />
            </Field>
            <div>
              <Field label="Web">
                <input className={inputCls} placeholder="https://…" value={item.url || ""} onChange={(e) => set(i, { url: e.target.value.trim() })} />
              </Field>
              {errors[`collaborators.${i}.url`] && (
                <p className="mt-1 text-[11px] text-amber-400">{errors[`collaborators.${i}.url`]}</p>
              )}
            </div>
            <ImageUrlField
              label="Logo"
              value={item.logo || ""}
              onChange={(logo) => set(i, { logo })}
              assetType="site"
              previewFit="contain"
              previewBg="bg-black"
            />
            <label className="flex items-center gap-3 cursor-pointer self-center text-[12px] text-neutral-300">
              <input type="checkbox" className="accent-white w-4 h-4" checked={item.invert !== false} onChange={(e) => set(i, { invert: e.target.checked })} />
              Logo en blanco
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        data-testid="admin-add-collaborator"
        className="border border-white/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:border-white/50"
        onClick={() => onChange([...list, emptyCollaborator()])}
      >
        + Añadir productora
      </button>
    </div>
  );
};
