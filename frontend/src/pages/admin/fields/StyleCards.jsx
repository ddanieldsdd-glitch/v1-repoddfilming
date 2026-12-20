import { ArrowUpRight } from "lucide-react";

const L = ({ x, y, w, o = 0.75 }) => <rect x={x} y={y} width={w} height="2.5" fill="#fff" opacity={o} />;
const P = (props) => <rect rx="1.5" fill="#fff" opacity="0.22" {...props} />;

/** Esquemas en miniatura (120×68) de cada aspecto. */
const SKETCH = {
  editorial: <>{[14, 31, 48].map((y) => <g key={y}><L x={34} y={y} w={46} /><L x={92} y={y} w={16} o={0.3} /><rect x="34" y={y + 9} width="74" height="0.7" fill="#fff" opacity="0.25" /></g>)}<L x={12} y={14} w={12} o={0.3} /></>,
  featured: <><P x="12" y="8" width="96" height="30" /><L x={12} y={43} w={40} /><L x={12} y={53} w={30} o={0.4} /><L x={12} y={60} w={34} o={0.4} /></>,
  grid: <>{[12, 46, 80].map((x) => <g key={x}><P x={x} y="14" width="28" height="22" /><L x={x} y={42} w={24} /><L x={x} y={49} w={16} o={0.4} /></g>)}</>,
  photos: <>{[10, 38].map((y) => <g key={y}><P x="12" y={y} width="38" height="21" /><L x={58} y={y + 6} w={44} /><L x={58} y={y + 13} w={26} o={0.4} /></g>)}</>,
  caption: <><P x="12" y="8" width="55" height="38" /><P x="70" y="8" width="38" height="38" /><L x={12} y={51} w={30} o={0.5} /><L x={70} y={51} w={22} o={0.5} /></>,
  images: <><P x="12" y="8" width="55" height="24" /><P x="70" y="8" width="38" height="24" /><P x="12" y="35" width="38" height="24" /><P x="53" y="35" width="55" height="24" /></>,
  logo: <><circle cx="60" cy="34" r="13" fill="none" stroke="#fff" /><path d="M54 27.5h3a5 5 0 0 1 0 10h-3zM58 33h3a5 5 0 0 1 0 10h-3z" fill="none" stroke="#fff" strokeWidth="0.9" /></>,
  curtain: <><P x="0" y="19" width="120" height="30" /><rect y="18.5" width="120" height="0.9" fill="#fff" /><rect y="48.8" width="120" height="0.9" fill="#fff" /></>,
  none: <><P x="0" y="0" width="120" height="68" /><path d="M55 27l13 7-13 7z" fill="#fff" opacity="0.8" /></>,
};

/** Elegir un aspecto viendo un esquema de cada uno. `tryUrl(id)` añade un enlace para verlo en la web. */
export const StyleCards = ({ label, options, value, onChange, tryUrl, testId }) => (
  <div role="radiogroup" aria-label={label} data-testid={testId} className="grid grid-cols-2 gap-3 md:col-span-2 lg:grid-cols-3">
    {options.map((o) => {
      const selected = o.id === value;
      return (
        <div key={o.id} className="flex flex-col">
          <button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.id)}
            className={`flex-1 overflow-hidden rounded-md border text-left transition-colors ${selected ? "border-white" : "border-white/10 hover:border-white/40"}`}
          >
            <svg viewBox="0 0 120 68" className="block w-full bg-black" aria-hidden="true">{SKETCH[o.id]}</svg>
            <span className={`block px-3 pt-2.5 text-[14px] ${selected ? "text-white" : "text-neutral-300"}`}>{o.es}</span>
            <span className="block px-3 pb-3 pt-0.5 text-[13px] leading-snug text-neutral-500">{o.hint}</span>
          </button>
          {tryUrl && (
            <a href={tryUrl(o.id)} target="_blank" rel="noopener noreferrer" aria-label={`Ver «${o.es}» en la web`} className="mt-1 inline-flex w-fit items-center gap-1 px-1 py-1.5 text-[13px] text-neutral-400 transition-colors hover:text-white">
              Ver <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      );
    })}
  </div>
);
