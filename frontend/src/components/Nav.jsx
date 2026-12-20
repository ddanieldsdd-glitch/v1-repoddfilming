import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useContent, useLang } from "../lib/useContent";
import { T, tr } from "../lib/i18n";
import { localizedPath } from "../lib/locale";
import { LogoMark } from "./LogoMark";
import { showreelInNav } from "../lib/crop";

export const Nav = () => {
  const content = useContent();
  const [lang, setLang] = useLang();
  const location = useLocation();
  // Enlaces de verdad, para que Google llegue a las dos versiones; al pulsar no se recarga.
  const langLink = (to) => ({
    href: localizedPath(location.pathname, to),
    hrefLang: to,
    "aria-current": lang === to ? "true" : undefined,
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      setLang(to);
    },
  });

  const [overHero, setOverHero] = useState(true);
  const navRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const hasHero =
        location.pathname === "/" ||
        location.pathname === "/showreel" ||
        location.pathname.startsWith("/project/");
      const homeHero = location.pathname === "/" && document.getElementById("showreel");
      // Proyecto: el vídeo es más bajo que la pantalla (sobre todo en móvil). En cuanto
      // la cabecera lo deja atrás, se oscurece para no quedar encima del texto.
      const projectHero = location.pathname.startsWith("/project/") && document.querySelector("[data-hero]");
      if (projectHero) {
        const navHeight = navRef.current?.offsetHeight || 64;
        setOverHero(y + navHeight < projectHero.getBoundingClientRect().bottom + y);
        return;
      }
      const heroBoundary = homeHero
        ? homeHero.offsetTop + homeHero.offsetHeight
        : window.innerHeight;
      setOverHero(hasHero && y < heroBoundary - 80);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);

  if (location.pathname.startsWith("/admin")) return null;

  const navShowreel =
    showreelInNav(content.site?.showreel_placement) && content.site?.showreel_url;

  // El nav es siempre visible. Transparente sobre el hero, glass al hacer scroll.
  const isTransparent = overHero && !open;
  const isHidden      = isFullscreen;

  const linkClass = ({ isActive }) =>
    `relative text-[11px] font-medium tracking-[0.16em] uppercase transition-colors duration-300 px-3 py-2 after:absolute after:left-3 after:right-3 after:bottom-1 after:h-px after:bg-white after:origin-left after:transition-transform after:duration-300 ${
      isActive
        ? "text-white after:scale-x-100"
        : "text-white/55 hover:text-white after:scale-x-0"
    }`;

  return (
    <header
      ref={navRef}
      data-testid="site-nav"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isHidden
          ? "opacity-0 pointer-events-none"
          : isTransparent
            ? "bg-transparent backdrop-blur-none"
            : "bg-black/60 backdrop-blur-3xl"
      }`}
    >
      <div className="px-3.5 sm:px-5 md:px-9 lg:px-12 py-3 md:py-4 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" data-testid="nav-logo" className="flex items-center gap-2 leading-none shrink-0">
          <LogoMark className="h-7 w-7 md:h-10 md:w-10 text-white" />
          <span className="flex flex-col">
            <span className="font-display font-medium text-[15px] md:text-[17px] tracking-[-0.01em] text-white">
              {content.site.name}
            </span>
            <span className="text-[8px] md:text-[9px] font-medium tracking-[0.22em] uppercase mt-1 text-white/50">
              {tr(content.site.title, lang)}
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/work" className={linkClass} data-testid="nav-work">
            {tr(T.nav.work, lang)}
          </NavLink>
          {navShowreel && (
            <NavLink to="/showreel" className={linkClass} data-testid="nav-showreel">
              {tr(T.nav.showreel, lang)}
            </NavLink>
          )}
          <NavLink to="/about" className={linkClass} data-testid="nav-about">
            {tr(T.nav.about, lang)}
          </NavLink>
          <NavLink to="/contact" className={linkClass} data-testid="nav-contact">
            {tr(T.nav.contact, lang)}
          </NavLink>

          {/* Idioma — texto discreto */}
          <div className="ml-3 pl-4 border-l border-white/15 flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] uppercase">
            <a
              data-testid="lang-es"
              {...langLink("es")}
              className={`py-1 transition-colors duration-300 ${
                lang === "es" ? "text-white" : "text-white/40 hover:text-white"
              }`}
            >
              ES
            </a>
            <span className="text-white/25" aria-hidden="true">/</span>
            <a
              data-testid="lang-en"
              {...langLink("en")}
              className={`py-1 transition-colors duration-300 ${
                lang === "en" ? "text-white" : "text-white/40 hover:text-white"
              }`}
            >
              EN
            </a>
          </div>
        </nav>

        {/* Hamburguesa móvil */}
        <button
          data-testid="nav-mobile-toggle"
          className="md:hidden flex flex-col gap-[5px] p-2 rounded-full hover:bg-white/8 transition"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          <span className={`block w-5 h-px transition-all bg-white ${open ? "translate-y-[6px] rotate-45" : ""}`} />
          <span className={`block w-5 h-px transition-all bg-white ${open ? "opacity-0" : "opacity-100"}`} />
          <span className={`block w-5 h-px transition-all bg-white ${open ? "-translate-y-[6px] -rotate-45" : ""}`} />
        </button>
      </div>

      {/* Menú móvil — glass panel */}
      {open && (
        <div
          className="md:hidden mx-2 mb-2 rounded-2xl bg-black/70 backdrop-blur-2xl border border-white/10 overflow-hidden"
          data-testid="nav-mobile-menu"
        >
          <div className="px-5 py-6 flex flex-col gap-1">
            <NavLink
              to="/work"
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-xl text-[12px] font-medium tracking-[0.16em] uppercase transition-all ${
                  isActive ? "text-white bg-white/10" : "text-white/65 hover:text-white hover:bg-white/8"
                }`
              }
            >
              {tr(T.nav.work, lang)}
            </NavLink>
            {navShowreel && (
              <NavLink
                to="/showreel"
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-xl text-[12px] font-medium tracking-[0.16em] uppercase transition-all ${
                    isActive ? "text-white bg-white/10" : "text-white/65 hover:text-white hover:bg-white/8"
                  }`
                }
              >
                {tr(T.nav.showreel, lang)}
              </NavLink>
            )}
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-xl text-[12px] font-medium tracking-[0.16em] uppercase transition-all ${
                  isActive ? "text-white bg-white/10" : "text-white/65 hover:text-white hover:bg-white/8"
                }`
              }
            >
              {tr(T.nav.about, lang)}
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-xl text-[12px] font-medium tracking-[0.16em] uppercase transition-all ${
                  isActive ? "text-white bg-white/10" : "text-white/65 hover:text-white hover:bg-white/8"
                }`
              }
            >
              {tr(T.nav.contact, lang)}
            </NavLink>

            <div className="mt-3 pt-4 border-t border-white/8 flex items-center gap-2">
              <a
                {...langLink("es")}
                className={`flex-1 py-2 rounded-xl text-center text-[11px] font-medium tracking-[0.16em] uppercase transition-all ${
                  lang === "es" ? "bg-white/12 text-white" : "text-white/60 hover:bg-white/6 hover:text-white"
                }`}
              >
                ES
              </a>
              <a
                {...langLink("en")}
                className={`flex-1 py-2 rounded-xl text-center text-[11px] font-medium tracking-[0.16em] uppercase transition-all ${
                  lang === "en" ? "bg-white/12 text-white" : "text-white/60 hover:bg-white/6 hover:text-white"
                }`}
              >
                EN
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
