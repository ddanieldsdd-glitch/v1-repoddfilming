import { LinkPill } from "../../../components/LinkPill";
import { LINK_STYLES, getLinkStyle, resolveLinkVisual, watchLinkLabel } from "../../../lib/linkStyles";
import { getBrandLogos } from "../../../lib/projectSheet";
import { PLATFORMS, getAutoLinkImages } from "../../../lib/watchLinks";
import { hintCls } from "../styles";

const IMDB = PLATFORMS.find((p) => p.id === "imdb");

/** Estilo general de las píldoras de enlace, elegido viendo cómo queda cada uno. */
export const SiteLinkStyleField = ({ site = {}, projects = [], onChange }) => {
  const current = getLinkStyle("", site.link_style).id;
  const sample = projects.find((p) => p?.stills?.length) || {};
  const image = getAutoLinkImages(sample).watch;
  const logo = getBrandLogos(site).imdb || "";

  return (
    <div className="space-y-3" data-testid="admin-site-link-style">
      <p className={hintCls}>
        Se aplica a todos los proyectos. En cada enlace puedes elegir otro aspecto, una imagen o un logo propios.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" role="radiogroup" aria-label="Aspecto de los enlaces externos">
        {LINK_STYLES.map((s) => {
          const visual = resolveLinkVisual({ style: s.id, image, logo, name: IMDB.name });
          const selected = s.id === current;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s.id)}
              className={`flex flex-col items-start gap-3 border p-3 text-left transition-colors ${selected ? "border-white/60" : "border-white/10 hover:border-white/30"}`}
            >
              <LinkPill visual={visual} label={watchLinkLabel({ role: "info", platform: IMDB }, visual.hasMark)} />
              <span className={`text-[13px] ${selected ? "text-white" : "text-neutral-500"}`}>{s.es}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
