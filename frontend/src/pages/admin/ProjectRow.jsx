import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, EyeOff, Trash2 } from "lucide-react";
import { isVimeoUrl } from "../../lib/vimeoMeta";
import { getVimeoPosterUrl } from "../../lib/vimeo";
import { optimizeCloudinaryUrl } from "../../lib/cloudinary";
import { categoryLabel } from "./lib/adminLabels";
import { iconBtnCls } from "./styles";

export const needsRatio = (project) =>
  isVimeoUrl(project.preview_url) &&
  !(typeof project.preview_video_ratio === "number" && project.preview_video_ratio > 0);

export const ProjectRow = ({ project, handle, saving, onDelete, onTogglePublished }) => {
  const hidden = project.published === false;
  const coverIsImage = project.cover && !isVimeoUrl(project.cover);
  const thumb =
    (coverIsImage ? project.cover : null) ||
    project.poster ||
    getVimeoPosterUrl(project.preview_url || project.cover);
  const name = project.title || "Sin título";

  return (
    <div data-testid={`admin-row-${project.slug}`} className="flex items-center gap-1 py-2 pl-1 pr-2 transition-colors hover:bg-white/[0.04] sm:gap-2 sm:pr-3">
      {handle}
      <Link
        to={`/admin/projects/${project.id}`}
        data-testid={`admin-edit-${project.slug}`}
        className={`flex min-w-0 flex-1 items-center gap-4 rounded py-1 ${hidden ? "opacity-55" : ""}`}
      >
        <span className="aspect-video w-20 shrink-0 overflow-hidden rounded bg-neutral-900 sm:w-24">
          {thumb && <img src={optimizeCloudinaryUrl(thumb, { width: 240 })} alt="" draggable={false} className="h-full w-full object-cover" />}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] text-white">{name}</span>
          <span className="mt-0.5 block truncate text-[13px] text-neutral-400">
            {[hidden && "Oculto", categoryLabel(project.category), project.year, project.director].filter(Boolean).join(" · ")}
          </span>
        </span>
      </Link>
      <button
        type="button"
        className={iconBtnCls}
        disabled={saving}
        onClick={onTogglePublished}
        aria-pressed={!hidden}
        data-testid={`admin-publish-${project.slug}`}
        aria-label={hidden ? `Mostrar ${name} en la web` : `Ocultar ${name} de la web`}
        title={hidden ? "Oculto. Pulsa para mostrarlo en la web" : "Visible en la web. Pulsa para ocultarlo"}
      >
        {hidden ? <EyeOff className="h-4 w-4 text-amber-300" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
      {project.slug && (
        <Link
          to={`/project/${project.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`admin-preview-${project.slug}`}
          className={`${iconBtnCls} !hidden sm:!inline-flex`}
          aria-label={`Ver la ficha de ${name}`}
          title="Ver la ficha"
        >
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
      <button
        type="button"
        data-testid={`admin-delete-${project.slug}`}
        disabled={saving}
        onClick={() => onDelete(project)}
        className={`${iconBtnCls} hover:!text-red-300`}
        aria-label={`Eliminar ${name}`}
        title="Eliminar"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
