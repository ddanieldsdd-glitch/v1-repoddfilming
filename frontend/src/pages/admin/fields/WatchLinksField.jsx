import { getBrandLogos } from "../../../lib/projectSheet";
import { watchLinkLabel } from "../../../lib/linkStyles";
import { detectPlatform, externalRole, getAutoLinkImages } from "../../../lib/watchLinks";
import { useAdminContent } from "../hooks/useAdminContent";
import { hintCls, inputCls } from "../styles";
import { ValidatedField } from "../ValidatedField";
import { LinkStyleField } from "./LinkStyleField";

const SLOTS = [
  { id: "watch", field: "watch_link", label: "Ver el proyecto (Filmin, Vimeo, YouTube, Movistar+…)", placeholder: "https://www.filmin.es/pelicula/…" },
  { id: "external", field: "external_link", label: "Ficha (IMDb, Letterboxd…) o web del proyecto", placeholder: "https://www.imdb.com/title/…" },
];

/** Enlace de visionado y de ficha, cada uno con su aspecto. */
export const WatchLinksField = ({ value, onChange, errors = {}, projectSlug, onUploadStart }) => {
  const { content } = useAdminContent();
  const logos = getBrandLogos(content.site);
  const auto = getAutoLinkImages(value);

  return (
    <div className="space-y-4">
      <p className={hintCls}>
        La web reconoce la plataforma por la dirección y usa su logo (se sube una vez en Sitio, «Enlaces y logos»). El aspecto general también se elige allí; aquí puedes cambiarlo solo para este proyecto.
      </p>
      {SLOTS.map(({ id, field, label, placeholder }) => {
        const href = String(value[field] || "").trim();
        const platform = detectPlatform(href);
        const role = id === "watch" ? "watch" : externalRole(href, value.watch_link);
        return (
          <div key={id} className="rounded-lg border border-white/10 p-4 space-y-3">
            <ValidatedField label={label} error={errors[field]}>
              <input className={inputCls} placeholder={placeholder} value={value[field] || ""} onChange={(e) => onChange({ [field]: e.target.value.trim() })} />
            </ValidatedField>
            {href && (
              <LinkStyleField
                value={value.link_display?.[id] || {}}
                onChange={(next) => onChange({ link_display: { ...(value.link_display || {}), [id]: next } })}
                autoImage={auto[id]}
                autoLogo={(platform && logos[platform.id]) || ""}
                name={platform?.name || ""}
                labelFor={(hasMark) => watchLinkLabel({ role, platform }, hasMark)}
                projectSlug={projectSlug}
                onUploadStart={onUploadStart}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
