import { forwardRef } from "react";

export const ADMIN_BUTTON = {
  base: "inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-[13px] transition-colors disabled:opacity-40",
  primary: "border-white bg-white text-black hover:bg-neutral-200",
  secondary: "border-white/25 text-white hover:border-white/60",
  danger: "border-red-400/50 text-red-300 hover:bg-red-400 hover:text-black",
  ghost: "border-transparent text-neutral-400 hover:text-white",
};

export const adminButtonCls = (variant = "secondary") =>
  `${ADMIN_BUTTON.base} ${ADMIN_BUTTON[variant] || ADMIN_BUTTON.secondary}`;

export const AdminButton = forwardRef(function AdminButton(
  { variant = "secondary", children, className = "", ...props },
  ref,
) {
  return (
    <button ref={ref} type="button" className={`${adminButtonCls(variant)} ${className}`} {...props}>
      {children}
    </button>
  );
});
