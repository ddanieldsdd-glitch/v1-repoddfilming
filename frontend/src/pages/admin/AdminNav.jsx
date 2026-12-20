import { NavLink } from "react-router-dom";
import { Clapperboard, History, LayoutGrid, UserRound } from "lucide-react";

const LINKS = [
  { to: "/admin/projects", label: "Proyectos", icon: Clapperboard },
  { to: "/admin/home", label: "Portada", icon: LayoutGrid },
  { to: "/admin/site", label: "Sitio", icon: UserRound },
  { to: "/admin/history", label: "Copias", icon: History },
];

/** Menú del admin: lateral en ordenador, barra inferior en el móvil. */
export const AdminNav = ({ mobile = false }) => (
  <nav className={mobile ? "grid grid-cols-4" : "space-y-1"} data-testid={mobile ? "admin-nav-mobile" : "admin-nav"} aria-label="Admin">
    {LINKS.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        className={({ isActive }) =>
          `${mobile ? "flex flex-col items-center gap-1 py-2.5 text-[11px]" : "flex items-center gap-3 rounded-md px-3 py-2.5 text-[14px]"} transition-colors ${
            isActive ? `text-white ${mobile ? "" : "bg-white/10"}` : "text-neutral-400 hover:text-white"
          }`
        }
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        {label}
      </NavLink>
    ))}
  </nav>
);
