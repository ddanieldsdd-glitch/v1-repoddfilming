import { useState } from "react";
import { BRANDS, getProjectBrands } from "../../../lib/projectSheet";
import { ImageUrlField } from "./ImageUrlField";
import { PLATFORMS, detectPlatform } from "../../../lib/watchLinks";
import { btnCls, hintCls } from "../styles";

/** Marcas que ya aparecen en la cámara, ópticas o emulsión de algún proyecto. */
function usedBrandIds(projects = []) {
  const ids = new Set();
  projects.forEach((p) => {
    getProjectBrands(p).forEach((b) => ids.add(b.id));
    [p?.watch_link, p?.external_link].forEach((href) => {
      const platform = href && detectPlatform(href);
      if (platform) ids.add(platform.id);
    });
  });
  return ids;
}

/**
 * Logos de marcas de cámara, ópticas y película. Se suben una vez; la web los pone
 * sola bajo las notas técnicas de cada proyecto cuando reconoce la marca.
 */
export const BrandLogosField = ({ items = [], projects = [], onChange }) => {
  const [showAll, setShowAll] = useState(false);
  const list = Array.isArray(items) ? items : [];
  const logoOf = (id) => list.find((b) => b?.brand === id)?.logo || "";
  const setLogo = (id, logo) => {
    const rest = list.filter((b) => b?.brand !== id);
    onChange(logo ? [...rest, { brand: id, logo }] : rest);
  };

  const used = usedBrandIds(projects);
  const ALL = [...BRANDS, ...PLATFORMS];
  const shown = ALL.filter((b) => showAll || used.has(b.id) || logoOf(b.id));

  return (
    <div className="md:col-span-2 space-y-3" data-testid="admin-brand-logos">
      <p className={hintCls}>
        Sube el logo oficial de cada marca, mejor PNG transparente o SVG. Si la cámara, las ópticas o la emulsión de un proyecto nombran la marca
        («ARRI Alexa Mini», «Cooke S4/i», «Kodak Vision3 500T»…), su logo sale en blanco bajo las notas técnicas. Los de plataformas (IMDb, Filmin, Vimeo…) salen en los enlaces.
        La web quita los márgenes y los fondos lisos ella sola.
      </p>
      {shown.length === 0 && (
        <p className={hintCls}>Aún no hay marcas reconocidas en los proyectos.</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {shown.map((b) => (
          <div key={b.id} className="rounded-lg border border-white/10 p-4">
            <ImageUrlField
              label={`${b.name}${used.has(b.id) ? " · en uso" : ""}`}
              value={logoOf(b.id)}
              onChange={(url) => setLogo(b.id, url)}
              assetType="site"
              previewFit="contain"
              previewBg="bg-neutral-600"
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        className={btnCls}
        onClick={() => setShowAll((v) => !v)}
      >
        {showAll ? "Ver solo las que están en uso" : `Ver todas las marcas y plataformas (${ALL.length})`}
      </button>
    </div>
  );
};
