/**
 * Líneas de soporte en tipografía: texto + código en color. Película con el
 * color del fabricante (amarillo Kodak, verde Fuji, blanco B/N) y digital en un
 * azul grisáceo frío. Sin logotipos ni cajas.
 */
const TONE = {
  kodak: "text-[#F6B21B]",
  fuji: "text-[#2BB673]",
  mono: "text-white",
  digital: "text-[#9FB7C9]",
};

export function CodedLines({ lines }) {
  return (
    <ul className="space-y-1">
      {lines.map((l, i) => (
        <li key={`${l.text}-${i}`}>
          {l.text}
          {l.code && (
            <span className={`ml-2 font-mono text-[11px] tracking-[0.08em] uppercase ${TONE[l.tone] || TONE.kodak}`}>{l.code}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
