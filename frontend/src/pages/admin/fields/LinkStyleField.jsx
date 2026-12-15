import { LinkPill } from "../../../components/LinkPill";
import { LINK_STYLES, getLinkStyle, resolveLinkVisual } from "../../../lib/linkStyles";
import { useAdminContent } from "../hooks/useAdminContent";
import { Field } from "./Field";
import { ImageUrlField } from "./ImageUrlField";
import { inputCls } from "../styles";

/**
 * Aspecto de un enlace: estilo, imagen y logo propios, con vista previa.
 * `value` = { style, image, logo }; vacío = el estilo general de la web.
 */
export const LinkStyleField = ({
  value = {},
  onChange,
  autoImage = "",
  autoLogo = "",
  name = "",
  labelFor,
  prefix,
  projectSlug,
  onUploadStart,
}) => {
  const { content } = useAdminContent();
  const siteStyle = content.site?.link_style;
  const general = getLinkStyle("", siteStyle);
  const style = getLinkStyle(value.style, siteStyle);
  const visual = resolveLinkVisual({
    style: value.style,
    siteStyle,
    image: value.image || autoImage,
    logo: value.logo || autoLogo,
    name,
  });
  const set = (patch) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-3" data-testid="admin-link-style">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
        <Field label="Aspecto del enlace">
          <select className={inputCls} value={value.style || ""} onChange={(e) => set({ style: e.target.value })}>
            <option value="">El general de la web ({general.es})</option>
            {LINK_STYLES.map((s) => (
              <option key={s.id} value={s.id}>{s.es}</option>
            ))}
          </select>
        </Field>
        <div className="flex min-h-[2.5rem] items-center">
          <LinkPill visual={visual} label={labelFor(visual.hasMark)} prefix={prefix} />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {style.image && (
          <ImageUrlField
            label={autoImage ? "Imagen propia (vacío: un fotograma del proyecto)" : "Imagen"}
            value={value.image || ""}
            onChange={(image) => set({ image })}
            projectSlug={projectSlug}
            assetType="links"
            onUploadStart={onUploadStart}
          />
        )}
        {style.logo && (
          <ImageUrlField
            label={autoLogo ? "Logo propio (vacío: el subido en Sitio)" : "Logo (PNG transparente o SVG)"}
            value={value.logo || ""}
            onChange={(logo) => set({ logo })}
            projectSlug={projectSlug}
            assetType="links"
            onUploadStart={onUploadStart}
            previewFit="contain"
          />
        )}
      </div>
    </div>
  );
};
