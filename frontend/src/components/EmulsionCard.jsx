/**
 * Tarjeta de emulsión: guiño a las cajas de película (colores del fabricante,
 * perforaciones y código de borde). Solo colores y tipografía, sin logotipos.
 */
const THEMES = {
  kodak: { body: "bg-[#F6B21B] text-black", strip: "bg-black", hole: "bg-[#F6B21B]", edge: "text-[#F6B21B]/80", chip: "bg-black text-[#F6B21B]", accent: "bg-[#D62E1F]" },
  fuji: { body: "bg-[#00924A] text-white", strip: "bg-black", hole: "bg-[#00924A]", edge: "text-[#7CDCA6]/80", chip: "bg-white text-[#00924A]", accent: "bg-white" },
  mono: { body: "bg-[#F2F0EA] text-black", strip: "bg-black", hole: "bg-[#F2F0EA]", edge: "text-white/70", chip: "bg-black text-white", accent: "bg-black" },
};

const Perforations = ({ theme, edgeText }) => (
  <div className={`relative flex h-4 items-center justify-between px-1.5 ${theme.strip}`} aria-hidden>
    {Array.from({ length: 16 }, (_, i) => (
      <span key={i} className={`h-[7px] w-[9px] rounded-[1.5px] ${theme.hole}`} />
    ))}
    {edgeText && (
      <span className={`pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[7px] font-bold tracking-[0.35em] ${theme.edge} mix-blend-normal`}>
        <span className="bg-black px-1.5">{edgeText}</span>
      </span>
    )}
  </div>
);

export function EmulsionCard({ emulsion, gauge, label }) {
  const theme = THEMES[emulsion.brand] || THEMES.kodak;
  const edge = emulsion.code ? `◀ ${emulsion.code} ◀ ${emulsion.code} ◀` : "";
  return (
    <figure
      className="group w-full sm:w-[15rem] overflow-hidden rounded-[3px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)] ring-1 ring-black/40 transition-transform duration-500 hover:-translate-y-1 hover:-rotate-[0.6deg] motion-reduce:transition-none motion-reduce:hover:transform-none"
      aria-label={`${label}: ${emulsion.raw}`}
    >
      <Perforations theme={theme} />
      <div className={`relative px-4 pt-3 pb-4 ${theme.body}`}>
        <div className="flex items-center justify-between text-[9px] font-bold tracking-[0.24em] uppercase opacity-80">
          <span>{label}</span>
          {gauge && <span>{gauge}</span>}
        </div>
        <div className="mt-2 flex items-end gap-3">
          <span className="font-display text-[2.6rem] font-bold leading-[0.85] tracking-[-0.04em]">
            {emulsion.speed || emulsion.stock.split(" ")[0]}
          </span>
          <span className={`mb-1 h-6 w-1.5 ${theme.accent}`} aria-hidden />
        </div>
        <p className="mt-2 text-[12px] font-bold uppercase tracking-[0.08em] leading-tight">{emulsion.stock}</p>
        {emulsion.code && (
          <span className={`mt-3 inline-block rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] ${theme.chip}`}>
            {emulsion.code}
          </span>
        )}
      </div>
      <Perforations theme={theme} edgeText={edge} />
    </figure>
  );
}
