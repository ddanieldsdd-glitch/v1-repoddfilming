import { ArrowUpRight, Link2 } from "lucide-react";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";

const WHITE = "[filter:grayscale(1)_brightness(0)_invert(1)]";

/**
 * Píldora de enlace externo. `visual` viene de resolveLinkVisual (lib/linkStyles).
 * Sin `href` ni `onClick` se pinta como muestra (vista previa del admin).
 */
export const LinkPill = ({ href, onClick, visual, label, prefix, ariaLabel, Icon = Link2, arrow = true, testId }) => {
  const { image, logo, name, hasMark, hideLabel, icon } = visual;
  const slotWidth = hideLabel ? "pl-4 pr-1" : hasMark ? "w-[5.25rem]" : "w-12";
  const Tag = href ? "a" : onClick ? "button" : "span";
  const tagProps = href
    ? { href, target: "_blank", rel: "noopener noreferrer" }
    : onClick
      ? { type: "button", onClick }
      : {};

  return (
    <Tag
      {...tagProps}
      aria-label={ariaLabel}
      title={href ? ariaLabel : undefined}
      data-testid={testId}
      className="group inline-flex h-9 max-w-full items-center overflow-hidden rounded-full border border-white/15 hover:border-white/40 transition-colors duration-300 outline-none focus-visible:ring-1 focus-visible:ring-white/50"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {(image || hasMark || icon) && (
        <span className={`relative flex h-full shrink-0 items-center justify-center overflow-hidden ${slotWidth} ${hideLabel ? "" : "bg-white/[0.07]"}`}>
          {image && (
            <img
              src={optimizeCloudinaryUrl(image, { width: 240, quality: "good" })}
              alt=""
              loading="lazy"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover grayscale transition duration-500 group-hover:grayscale-0 group-hover:scale-105 ${hasMark ? "brightness-[0.6]" : ""}`}
            />
          )}
          {logo && (
            <img
              src={optimizeCloudinaryUrl(logo, { width: 200 })}
              alt=""
              loading="lazy"
              decoding="async"
              className={`relative h-4 w-auto max-w-[3.75rem] object-contain ${WHITE}`}
            />
          )}
          {name && (
            <span className={`relative max-w-full truncate ${hideLabel ? "" : "px-2.5"} text-[11px] font-medium leading-none text-white`}>{name}</span>
          )}
          {icon && <Icon className="h-3.5 w-3.5 text-white/45 transition-colors group-hover:text-white" strokeWidth={1.5} />}
        </span>
      )}
      {!hideLabel && prefix && (
        <span className="pl-3.5 -mr-2 text-[10px] tracking-[0.22em] uppercase text-white/35 whitespace-nowrap">{prefix}</span>
      )}
      {!hideLabel && (
        <span className={`min-w-0 truncate pl-3.5 text-[11px] tracking-[0.2em] uppercase text-white/75 transition-colors duration-200 group-hover:text-white ${arrow ? "" : "pr-4"}`}>
          {label}
        </span>
      )}
      {arrow && (
        <ArrowUpRight
          className="ml-2.5 mr-3.5 h-3 w-3 shrink-0 text-white/45 transition duration-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={1.5}
        />
      )}
    </Tag>
  );
};
