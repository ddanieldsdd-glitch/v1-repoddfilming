import { useEffect, useRef, useState } from "react";
import { T, tr } from "../lib/i18n";

const LINE = 1.625; // interlineado (leading-relaxed)
const FADE = "linear-gradient(to bottom, #000 45%, transparent)";

/** Texto con saltos de línea. Con `lines` > 0 enseña solo esas líneas y «Leer más» si queda texto. */
export const ExpandableText = ({ text, lines = 0, lang, className = "", testId }) => {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const limit = lines > 0 && !open;

  useEffect(() => {
    const el = ref.current;
    if (!el || !lines) {
      setCut(false);
      return undefined;
    }
    const check = () => {
      const max = lines * LINE * parseFloat(getComputedStyle(el).fontSize);
      setCut(el.scrollHeight > max + 6);
    };
    check();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines, text]);

  const paragraphs = String(text || "").split("\n").filter((p) => p.trim());
  if (!paragraphs.length) return null;
  return (
    <div data-testid={testId} className={className}>
      <div
        ref={ref}
        className="space-y-4 overflow-hidden leading-relaxed"
        style={limit ? { maxHeight: `${lines * LINE}em`, ...(cut && { maskImage: FADE, WebkitMaskImage: FADE }) } : undefined}
      >
        {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      {cut && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-3 text-[13px] text-neutral-500 transition-colors hover:text-white focus-visible:text-white"
        >
          {tr(open ? T.about.readLess : T.about.readMore, lang)}
        </button>
      )}
    </div>
  );
};
