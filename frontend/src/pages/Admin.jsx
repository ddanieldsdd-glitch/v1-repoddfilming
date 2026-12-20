import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { ArrowUpRight, LogOut } from "lucide-react";
import {
  fetchContent,
  isAdminAuthed,
  setAdminAuthed,
  logoutAdmin,
  verifyAdminSession,
} from "../lib/contentStore";
import { inputCls } from "./admin/styles";
import { AdminNav } from "./admin/AdminNav";
import { AdminContentProvider } from "./admin/hooks/useAdminContent";
import { ProjectList } from "./admin/ProjectList";
import { ProjectEditor } from "./admin/ProjectEditor";
import { HomeLayoutSection } from "./admin/HomeLayoutSection";
import { SiteSection } from "./admin/SiteSection";
import { AdminHistory } from "./admin/AdminHistory";

const SIDE_LINK = "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[14px] text-neutral-400 transition-colors hover:text-white";

function AdminChrome() {
  const location = useLocation();
  const signOut = async () => {
    await logoutAdmin();
    window.location.assign("/admin");
  };

  return (
    <div className="min-h-screen bg-black text-white lg:grid lg:grid-cols-[220px_minmax(0,1fr)]" data-testid="admin-panel">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/10 px-4 py-6 lg:flex">
        <p className="mb-8 px-3 text-[15px] text-white">Admin</p>
        <AdminNav />
        <div className="mt-auto space-y-1">
          <Link to="/" target="_blank" rel="noopener noreferrer" className={SIDE_LINK}>
            <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
            Ver la web
          </Link>
          <button type="button" data-testid="admin-logout" onClick={signOut} className={SIDE_LINK}>
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
            Salir
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-black px-5 md:px-10 lg:hidden">
        <p className="text-[15px]">Admin</p>
        <div className="flex items-center gap-5 text-[13px] text-neutral-400">
          <Link to="/" className="hover:text-white">Ver la web</Link>
          <button type="button" onClick={signOut} className="hover:text-white">Salir</button>
        </div>
      </header>

      <main className="min-w-0 px-5 pb-32 md:px-10 lg:pb-20" key={location.pathname}>
        <div className="mx-auto max-w-6xl">
          <Routes>
            <Route index element={<Navigate to="projects" replace />} />
            <Route path="projects" element={<ProjectList />} />
            <Route path="projects/new" element={<ProjectEditor />} />
            <Route path="projects/:id" element={<ProjectEditor />} />
            <Route path="home" element={<HomeLayoutSection />} />
            <Route path="site" element={<SiteSection />} />
            <Route path="history" element={<AdminHistory />} />
          </Routes>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black pb-[env(safe-area-inset-bottom)] lg:hidden">
        <AdminNav mobile />
      </div>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(isAdminAuthed());
  const [pwd, setPwd] = useState("");
  const [code, setCode] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [content, setContent] = useState(null);
  const [contentLoading, setContentLoading] = useState(false);

  useEffect(() => {
    if (!authed) return undefined;
    let cancelled = false;
    setContentLoading(true);
    (async () => {
      const valid = await verifyAdminSession();
      if (!valid) {
        await logoutAdmin();
        if (!cancelled) setAuthed(false);
        return;
      }
      try {
        const next = await fetchContent();
        if (!cancelled) setContent(next);
      } catch {
        toast.error("No se pudo cargar el contenido");
      } finally {
        if (!cancelled) setContentLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authed]);

  const tryLogin = async () => {
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password: pwd, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setAdminAuthed(true);
        setAuthed(true);
        setPwd("");
        setCode("");
      } else {
        setCode("");
        toast.error(data.message || "Credenciales inválidas");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setLoginLoading(false);
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-6">
        <div className="w-full max-w-sm" data-testid="admin-login">
          <Link to="/" className="text-[11px] tracking-[0.28em] uppercase text-neutral-400 mb-10 inline-block hover:text-white">← Volver</Link>
          <h1 className="text-3xl tracking-tight mb-8 font-light text-white">Admin</h1>
          <input type="password" data-testid="admin-password" value={pwd} onChange={(e) => setPwd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && tryLogin()} placeholder="Contraseña" className={inputCls} autoComplete="current-password" />
          <input
            type="text"
            data-testid="admin-totp"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            onKeyDown={(e) => e.key === "Enter" && tryLogin()}
            placeholder="Código de verificación (6 dígitos)"
            className={`${inputCls} mt-3 tracking-[0.3em]`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            aria-label="Código de verificación de tu app de autenticación"
          />
          <button data-testid="admin-login-btn" type="button" onClick={tryLogin} disabled={loginLoading} className="mt-4 w-full border border-white/30 px-5 py-3 text-[11px] tracking-[0.28em] uppercase text-white hover:bg-white hover:text-black transition disabled:opacity-50">
            {loginLoading ? "Entrando…" : "Entrar"}
          </button>
        </div>
      </div>
    );
  }

  if (contentLoading || !content) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-[11px] tracking-[0.28em] uppercase text-neutral-500">Cargando…</p>
      </div>
    );
  }

  return (
    <AdminContentProvider initialContent={content}>
      <AdminChrome />
    </AdminContentProvider>
  );
}
