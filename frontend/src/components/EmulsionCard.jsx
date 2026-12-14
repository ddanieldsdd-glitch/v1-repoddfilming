/**
 * Emulsión en versión discreta: una fila con una línea fina en el color del
 * fabricante (amarillo Kodak, verde Fuji, blanco para B/N) como único guiño.
 * Solo color y tipografía, sin logotipos.
 */
const ACCENT = {
  kodak: "bg-[#F6B21B]",
  fuji: "bg-[#2BB673]",
  mono: "bg-white/80",
};

export function EmulsionCard({ emulsion, gauge, label }) {
  const accent = ACCENT[emulsion.brand] || ACCENT.kodak;
  return (
    <div
      className="flex items-stretch gap-3 border-b border-white/[0.06] py-2.5"
      aria-label={`${label}: ${emulsion.raw}`}
    >
      <span className={`w-[2px] shrink-0 rounded-full ${accent}`} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="text-[13px] text-neutral-200">{emulsion.stock}</span>
        {gauge && <span className="text-[10px] tracking-[0.2em] uppercase text-neutral-500">{gauge}</span>}
      </div>
      {emulsion.code && (
        <span className="self-center font-mono text-[10px] tracking-[0.18em] text-neutral-500">{emulsion.code}</span>
      )}
    </div>
  );
}
