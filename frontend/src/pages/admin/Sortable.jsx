import { useCallback, useEffect, useId, useRef, useState } from "react";
import { GripVertical } from "lucide-react";

export const moveItem = (list, from, to) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

const EDGE = 90; // px desde el borde de la ventana donde la página se desplaza sola

/** Distancia de un punto a un rectángulo (0 si está dentro). */
const distance = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));

/**
 * Lista o cuadrícula que se reordena arrastrando el asa (ratón y dedo) o con las flechas
 * del teclado. `onMove(from, to)` recibe las posiciones. `renderItem(item, i, handle)`.
 */
export const Sortable = ({
  items,
  onMove,
  getKey = (_, i) => i,
  renderItem,
  grid = false,
  disabled = false,
  className = "",
  itemClassName = "",
  testId,
}) => {
  const id = useId();
  const rootRef = useRef(null);
  const [drag, setDrag] = useState(null); // { from, over, dx, dy }
  const session = useRef(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const nodes = useCallback(
    () => [...(rootRef.current?.children || [])].filter((el) => el.dataset.sort === id),
    [id],
  );

  const stop = useCallback(() => {
    session.current?.cleanup();
    session.current = null;
    setDrag(null);
  }, []);
  useEffect(() => () => session.current?.cleanup(), []);

  const start = (from) => (event) => {
    if (disabled || event.button > 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const s = { x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY, scroll0: window.scrollY, over: from, raf: 0 };

    const update = () => {
      const dx = s.x - s.x0;
      const dy = s.y - s.y0 + window.scrollY - s.scroll0;
      let best = Infinity;
      nodes().forEach((el, i) => {
        let r = el.getBoundingClientRect();
        // El que se arrastra cuenta por su hueco, no por donde va el dedo.
        if (i === from) r = { left: r.left - s.dx, right: r.right - s.dx, top: r.top - s.dy, bottom: r.bottom - s.dy };
        const d = distance(r, s.x, s.y);
        if (d < best) { best = d; s.over = i; }
      });
      s.dx = dx;
      s.dy = dy;
      setDrag({ from, over: s.over, dx, dy });
    };
    s.dx = 0;
    s.dy = 0;

    const move = (e) => { s.x = e.clientX; s.y = e.clientY; s.moved = true; };
    const end = () => {
      const { over, moved } = s;
      stop();
      if (moved && over !== from) onMoveRef.current(from, over);
    };
    const key = (e) => { if (e.key === "Escape") stop(); };
    const tick = () => {
      if (s.moved) {
        const speed = s.y < EDGE ? s.y - EDGE : s.y > window.innerHeight - EDGE ? s.y - window.innerHeight + EDGE : 0;
        if (speed) window.scrollBy({ top: speed / 6, behavior: "instant" });
        update();
      }
      s.raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", key);
    s.raf = requestAnimationFrame(tick);
    s.cleanup = () => {
      cancelAnimationFrame(s.raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", key);
    };
    session.current = s;
  };

  const onKeyDown = (i) => (event) => {
    const dir = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    const to = i + dir;
    if (!dir || disabled || to < 0 || to >= items.length) return;
    event.preventDefault();
    onMoveRef.current(i, to);
    requestAnimationFrame(() => nodes()[to]?.querySelector("[data-sort-handle]")?.focus());
  };

  const cue = (i) => {
    if (!drag || drag.over !== i || drag.from === i) return undefined;
    const side = drag.from < i ? 3 : -3;
    return grid ? `${side}px 0 0 #fff` : `0 ${side}px 0 #fff`;
  };

  return (
    <ul ref={rootRef} className={className} data-testid={testId}>
      {items.map((item, i) => {
        const active = drag?.from === i;
        const handle = (
          <button
            type="button"
            data-sort-handle=""
            onPointerDown={start(i)}
            onKeyDown={onKeyDown(i)}
            disabled={disabled || items.length < 2}
            aria-label={`Mover (posición ${i + 1} de ${items.length}): arrastra o usa las flechas`}
            title="Arrastra para ordenar"
            className="inline-flex h-9 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded text-neutral-500 transition-colors hover:text-white active:cursor-grabbing disabled:cursor-default disabled:opacity-25"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        );
        return (
          <li
            key={getKey(item, i)}
            data-sort={id}
            className={itemClassName}
            style={
              active
                ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: "relative", zIndex: 30, opacity: 0.9, pointerEvents: "none" }
                : { boxShadow: cue(i) }
            }
          >
            {renderItem(item, i, handle)}
          </li>
        );
      })}
    </ul>
  );
};
