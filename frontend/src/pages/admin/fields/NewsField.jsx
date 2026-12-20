import { useRef, useState } from "react";
import { toast } from "sonner";
import { NEWS_KINDS, emptyNews } from "../../../lib/news";
import { Sortable, moveItem } from "../Sortable";
import { btnCls, hintCls, inputCls, textareaCls } from "../styles";
import { Field } from "./Field";
import { ImageUrlField } from "./ImageUrlField";
import { RemoveButton } from "./RemoveButton";

async function fetchArticle(url) {
  const res = await fetch("/api/link-preview", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, article: true }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

/** Novedades de Dani o sus proyectos. Si hay enlace, rellena lo demás. */
export const NewsField = ({ items = [], onChange, errors = {} }) => {
  const list = Array.isArray(items) ? items : [];
  const [loading, setLoading] = useState(null);
  // La consulta tarda: al volver se aplica sobre la lista de ese momento.
  const latest = useRef({ list, onChange });
  latest.current = { list, onChange };
  const set = (i, patch) => onChange(list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));

  const fill = async (i) => {
    const url = String(list[i]?.url || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("Primero pega el enlace del artículo");
      return;
    }
    setLoading(url);
    try {
      const info = await fetchArticle(url);
      // Lo que ya esté escrito se respeta.
      latest.current.onChange(
        latest.current.list.map((item) =>
          item.url === url
            ? {
                ...item,
                title: { ...item.title, es: item.title?.es || info.title || "" },
                source: item.source || info.source || "",
                year: item.year || info.year || "",
                image: item.image || info.image || "",
              }
            : item,
        ),
      );
      if (info.image) toast.success("Datos rellenados. Repásalos.");
      else toast.info("Datos rellenados, sin foto: esa web no la deja coger. Súbela a mano.");
    } catch (err) {
      toast.error(err.message || "No se pudo leer esa web. Rellénalo a mano.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-3 md:col-span-2" data-testid="admin-news">
      <p className={hintCls}>
        Premios, estrenos, rodajes, artículos… Salen debajo de tu texto, en este orden. Solo hace falta el titular; el enlace, el texto y la foto son opcionales.
      </p>
      <Sortable
        items={list}
        onMove={(from, to) => onChange(moveItem(list, from, to))}
        className="space-y-4"
        itemClassName="rounded-lg border border-white/10 bg-[#0a0a0a] p-4"
        renderItem={(item, i, handle) => (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {handle}
              <span className="min-w-0 truncate text-[14px] text-white">{item.title?.es || "Noticia nueva"}</span>
              <RemoveButton label="Quitar noticia" className="ml-auto" onClick={() => onChange(list.filter((_, idx) => idx !== i))} />
            </div>
            <div>
              <Field label="Enlace (opcional)" as="div">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input aria-label="Enlace" className={inputCls} placeholder="https://…" value={item.url || ""} onChange={(e) => set(i, { url: e.target.value.trim() })} />
                  <button type="button" className={`${btnCls} shrink-0 justify-center`} onClick={() => fill(i)} disabled={loading !== null}>
                    {loading && loading === item.url ? "Leyendo…" : "Rellenar desde el enlace"}
                  </button>
                </div>
              </Field>
              {errors[`news.${i}.url`] && <p className="mt-1 text-[13px] text-amber-400">{errors[`news.${i}.url`]}</p>}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Field label="Titular (español)">
                  <input className={inputCls} value={item.title?.es || ""} onChange={(e) => set(i, { title: { ...item.title, es: e.target.value } })} />
                </Field>
                {errors[`news.${i}.title`] && <p className="mt-1 text-[13px] text-amber-400">{errors[`news.${i}.title`]}</p>}
              </div>
              <Field label="Titular (inglés)">
                <input className={inputCls} placeholder="Vacío: sale el español" value={item.title?.en || ""} onChange={(e) => set(i, { title: { ...item.title, en: e.target.value } })} />
              </Field>
              <Field label="Texto (español, opcional)">
                <textarea className={textareaCls} value={item.text?.es || ""} onChange={(e) => set(i, { text: { ...item.text, es: e.target.value } })} />
              </Field>
              <Field label="Texto (inglés)">
                <textarea className={textareaCls} placeholder="Vacío: sale el español" value={item.text?.en || ""} onChange={(e) => set(i, { text: { ...item.text, en: e.target.value } })} />
              </Field>
              <Field label="Medio o lugar">
                <input className={inputCls} placeholder="p. ej. Fotogramas" value={item.source || ""} onChange={(e) => set(i, { source: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Tipo">
                  <select className={inputCls} value={item.kind || "news"} onChange={(e) => set(i, { kind: e.target.value })}>
                    {NEWS_KINDS.map((k) => <option key={k.id} value={k.id}>{k.es}</option>)}
                  </select>
                </Field>
                <Field label="Año">
                  <input className={inputCls} inputMode="numeric" value={item.year || ""} onChange={(e) => set(i, { year: e.target.value })} />
                </Field>
              </div>
            </div>
            <ImageUrlField label="Foto" value={item.image || ""} onChange={(image) => set(i, { image })} assetType="site" />
          </div>
        )}
      />
      <button type="button" data-testid="admin-add-news" className={btnCls} onClick={() => onChange([emptyNews(), ...list])}>
        + Añadir noticia
      </button>
    </div>
  );
};
