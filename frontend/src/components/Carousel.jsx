import { useEffect, useRef } from "react";
import useEmblaCarousel from "embla-carousel-react";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/**
 * Paso de fotos del visor: se arrastra con el dedo o el ratón y la foto sigue
 * el gesto. Tras arrastrar no salta el clic, así que cada foto puede ser un botón o enlace.
 *
 * - `index` / `onIndexChange`: foto activa (opcional; manda quien lo usa).
 */
export function Carousel({
  items,
  renderItem,
  getKey = (_, i) => i,
  index,
  onIndexChange,
  loop = false,
  duration = 32,
  label,
  className = "",
  trackClassName = "",
  slideClassName = "basis-full",
  style,
  testId,
}) {
  const [viewportRef, embla] = useEmblaCarousel({
    loop,
    duration,
    containScroll: loop ? false : "trimSnaps",
    startIndex: index || 0,
    skipSnaps: false,
  });
  const callbacks = useRef({});
  callbacks.current = { onIndexChange };

  useEffect(() => {
    if (!embla) return undefined;
    const onSelect = () => callbacks.current.onIndexChange?.(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  // Cambio desde fuera (rayas, miniaturas, teclado…).
  useEffect(() => {
    if (!embla || index === undefined) return;
    const from = embla.selectedScrollSnap();
    if (from === index) return;
    const n = embla.scrollSnapList().length;
    const gap = Math.abs(index - from);
    const near = gap === 1 || (loop && gap === n - 1);
    // A una foto lejana se va directo: deslizar por todas las de en medio marea.
    const jump = !near || reducedMotion();
    if (loop && near && gap === n - 1 && n > 2) {
      if (index === 0) embla.scrollNext(jump);
      else embla.scrollPrev(jump);
    } else embla.scrollTo(index, jump);
  }, [embla, index, loop]);

  return (
    <div
      ref={viewportRef}
      data-testid={testId}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      style={style}
      className={`select-none overflow-hidden ${items.length > 1 ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
    >
      <div className={`flex touch-pan-y touch-pinch-zoom ${trackClassName}`}>
        {items.map((item, i) => (
          <div key={getKey(item, i)} className={`relative min-w-0 shrink-0 grow-0 ${slideClassName}`}>
            {renderItem(item, i)}
          </div>
        ))}
      </div>
    </div>
  );
}
