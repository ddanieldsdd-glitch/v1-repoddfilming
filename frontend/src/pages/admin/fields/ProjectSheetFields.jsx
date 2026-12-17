import { CREDIT_ROLES, GAUGES, MEDIUMS, emptyCredit, emulsionsForGauge, isCreditFolded, withEssentialCredits } from "../../../lib/projectSheet";
import { Field } from "./Field";
import { inputCls, textareaCls } from "../styles";

const smallBtn =
  "border border-white/15 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-neutral-400 hover:text-white hover:border-white/40 disabled:opacity-30 disabled:hover:text-neutral-400 disabled:hover:border-white/15";

const RATIOS = ["1.33:1", "1.66:1", "1.85:1", "2:1", "2.39:1", "2.76:1", "1.78:1 (16:9)", "4:5", "9:16"];

/** Créditos: una fila por persona (función + nombre). */
export const CreditsField = ({ items = [], onChange }) => {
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
    <div className="md:col-span-2 space-y-3" data-testid="admin-credits">
      <p className="text-[11px] text-neutral-500">
        Una fila por persona. Si varias comparten función (p. ej. dos en Producción) se agrupan solas en la web. Dirección y Productora ya salen de «Básico»; añádelas aquí solo si quieres más de una.
        En ordenador, si hay más de seis créditos, salen los marcados «A la vista» y el resto se abre con «Ver más». En el móvil salen solo dirección y producción, y el resto se abre con «Ver más».
      </p>
      {list.map((item, i) => (
        <div key={i} className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 items-start">
          <div className="space-y-2">
            <select aria-label="Función" className={inputCls} value={item.role || "other"} onChange={(e) => set(i, { role: e.target.value })}>
              {CREDIT_ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.es}</option>
              ))}
            </select>
            {item.role === "other" && (
              <div className="grid grid-cols-2 gap-2">
                <input aria-label="Función ES" className={inputCls} placeholder="Función ES" value={item.label?.es || ""} onChange={(e) => set(i, { label: { ...(item.label || {}), es: e.target.value } })} />
                <input aria-label="Función EN" className={inputCls} placeholder="Role EN" value={item.label?.en || ""} onChange={(e) => set(i, { label: { ...(item.label || {}), en: e.target.value } })} />
              </div>
            )}
          </div>
          <input aria-label="Nombre" className={inputCls} placeholder={item.role === "location" ? "p. ej. Córdoba, España" : "Nombre y apellidos"} value={item.name || ""} onChange={(e) => set(i, { name: e.target.value })} />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className={`${smallBtn} w-[92px] ${isCreditFolded(item) ? "" : "!text-white !border-white/40"}`}
              onClick={() => set(i, { more: !isCreditFolded(item) })}
              aria-pressed={!isCreditFolded(item)}
              title="A la vista o dentro de «Ver más»"
              data-testid={`admin-credit-visible-${i}`}
            >
              {isCreditFolded(item) ? "En ver más" : "A la vista"}
            </button>
            <button type="button" className={smallBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
            <button type="button" className={smallBtn} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Bajar">↓</button>
            <button type="button" className={smallBtn} onClick={() => onChange(list.filter((_, idx) => idx !== i))} aria-label="Quitar">✕</button>
          </div>
        </div>
      ))}
      <button
        type="button"
        data-testid="admin-add-credit"
        className="border border-white/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] hover:border-white/50"
        onClick={() => onChange([...list, emptyCredit()])}
      >
        + Añadir crédito
      </button>
      {withEssentialCredits(list).length > list.length && (
        <button
          type="button"
          className="ml-2 border border-white/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-neutral-400 hover:text-white hover:border-white/40"
          onClick={() => onChange(withEssentialCredits(list))}
        >
          + Puestos esenciales
        </button>
      )}
    </div>
  );
};

/** Notas técnicas: cámara, ópticas, ratio, soporte y emulsiones. */
export const TechnicalNotesField = ({ value = {}, onChange }) => {
  const t = value || {};
  const set = (patch) => onChange({ ...t, ...patch });
  const usesFilm = t.medium === "film" || t.medium === "mixed";
  const emulsions = Array.isArray(t.emulsions) ? t.emulsions : [];
  const stocks = emulsionsForGauge(t.gauge);

  return (
    <>
      <Field label="Cámara">
        <input className={inputCls} placeholder="p. ej. ARRIFLEX 435 / Sony FX6" value={t.camera || ""} onChange={(e) => set({ camera: e.target.value })} />
      </Field>
      <Field label="Ópticas">
        <input className={inputCls} placeholder="p. ej. Cooke Mini S4/i" value={t.lenses || ""} onChange={(e) => set({ lenses: e.target.value })} />
      </Field>
      <Field label="Relación de aspecto">
        <input className={inputCls} list="admin-ratios" placeholder="p. ej. 1.85:1" value={t.aspect_ratio || ""} onChange={(e) => set({ aspect_ratio: e.target.value })} />
        <datalist id="admin-ratios">
          {RATIOS.map((r) => <option key={r} value={r} />)}
        </datalist>
      </Field>
      <Field label="Soporte">
        <select className={inputCls} value={t.medium || ""} onChange={(e) => set({ medium: e.target.value })}>
          <option value="">—</option>
          {MEDIUMS.map((m) => <option key={m.id} value={m.id}>{m.es}</option>)}
        </select>
      </Field>
      {t.medium !== "film" && (
        <>
          <Field label="Grabación digital (formato)">
            <input className={inputCls} placeholder="p. ej. ARRIRAW 4.5K / 4K XAVC S-I" value={t.recording || ""} onChange={(e) => set({ recording: e.target.value })} />
          </Field>
          <Field label="Curva de color (sale en azul)">
            <input className={inputCls} placeholder="p. ej. LogC4 / S-Log3" value={t.log || ""} onChange={(e) => set({ log: e.target.value })} />
          </Field>
          <Field label="ISO base">
            <input className={inputCls} inputMode="numeric" placeholder="p. ej. 800" value={t.iso || ""} onChange={(e) => set({ iso: e.target.value })} />
          </Field>
        </>
      )}
      {usesFilm && (
        <>
          <Field label="Formato de película">
            <select className={inputCls} value={t.gauge || ""} onChange={(e) => set({ gauge: e.target.value })}>
              <option value="">—</option>
              {GAUGES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Emulsiones (una por línea)">
            {stocks.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5" data-testid="admin-emulsion-presets">
                {stocks.map((stock) => {
                  const on = emulsions.some((e) => e.trim() === stock);
                  return (
                    <button
                      key={stock}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        set({
                          emulsions: on
                            ? emulsions.filter((e) => e.trim() !== stock)
                            : [...emulsions.map((e) => e.trim()).filter(Boolean), stock],
                        })
                      }
                      className={`border px-2 py-1 text-[11px] transition ${
                        on ? "border-[#F6B21B] text-[#F6B21B]" : "border-white/15 text-neutral-400 hover:text-white hover:border-white/40"
                      }`}
                    >
                      {on ? "✓ " : "+ "}
                      {stock.replace(/^Kodak /, "")}
                    </button>
                  );
                })}
              </div>
            )}
            <textarea
              className={`${textareaCls} min-h-[72px]`}
              placeholder={t.gauge ? "Pulsa una emulsión de arriba o escribe otra" : "Elige primero el formato de película"}
              value={(t.emulsions || []).join("\n")}
              onChange={(e) => set({ emulsions: e.target.value.split("\n") })}
              onBlur={(e) => set({ emulsions: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })}
            />
            <span className="mt-1 block text-[11px] text-neutral-500">
              Los botones son las emulsiones Kodak que existen en {t.gauge || "cada formato"}, con su código correcto. Para otra (Fuji, ORWO…) escríbela con marca, nombre y código.
            </span>
          </Field>
        </>
      )}
    </>
  );
};
