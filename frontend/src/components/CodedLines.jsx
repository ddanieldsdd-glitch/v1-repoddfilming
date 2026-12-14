/**
 * Líneas de soporte en tipografía.
 * - Película: cuatro perforaciones mínimas en el color del fabricante
 *   (amarillo Kodak, verde Fuji, blanco B/N) + nombre + código discreto.
 * - Digital: texto + código (curva de color, ISO) en un azul grisáceo frío.
 * Sin logotipos ni cajas.
 */
const FILM_TONE = {
  kodak: "bg-[#F6B21B]",
  fuji: "bg-[#2BB673]",
  mono: "bg-white/85",
};

const Perforations = ({ tone }) => (
  <span className="grid shrink-0 grid-cols-2 gap-[3px]" aria-hidden>
    {[0, 1, 2, 3].map((i) => (
      <i key={i} className={`block h-[4px] w-[5px] rounded-[1px] ${FILM_TONE[tone] || FILM_TONE.kodak}`} />
    ))}
  </span>
);

export function CodedLines({ lines }) {
  return (
    <ul className="space-y-1.5">
      {lines.map((l, i) =>
        l.tone === "digital" ? (
          <li key={`${l.text}-${i}`}>
            {l.text}
            {l.code && <span className="ml-2 font-mono text-[11px] tracking-[0.08em] uppercase text-[#9FB7C9]">{l.code}</span>}
          </li>
        ) : (
          <li key={`${l.text}-${i}`} className="flex items-center gap-2.5">
            <Perforations tone={l.tone} />
            <span>
              {l.text}
              {l.code && <span className="ml-2 font-mono text-[11px] tracking-[0.08em] text-neutral-500">{l.code}</span>}
            </span>
          </li>
        ),
      )}
    </ul>
  );
}
