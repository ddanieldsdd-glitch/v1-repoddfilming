import { isVimeoUrl } from "../../../lib/vimeoMeta";

const needsRatio = (project) =>
  isVimeoUrl(project.preview_url) &&
  !(typeof project.preview_video_ratio === "number" && project.preview_video_ratio > 0);


export const filterProjects = (projects, { query = "", status = "all", category = "all", homeOnly = false, ratioOnly = false, sort = "position" } = {}) => {
  const q = query.trim().toLowerCase();
  let list = (projects || []).map((project, index) => ({ project, index }));
  if (status === "published") list = list.filter(({ project }) => project.published !== false);
  if (status === "draft") list = list.filter(({ project }) => project.published === false);
  if (category !== "all") list = list.filter(({ project }) => project.category === category);
  if (homeOnly) list = list.filter(({ project }) => project.home_featured !== false);
  if (ratioOnly) list = list.filter(({ project }) => needsRatio(project));
  if (q) {
    list = list.filter(({ project }) =>
      [project.title, project.slug, project.director, project.category, String(project.year)]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  if (sort === "title") list = [...list].sort((a, b) => String(a.project.title).localeCompare(b.project.title));
  if (sort === "year") list = [...list].sort((a, b) => Number(b.project.year) - Number(a.project.year));
  return list;
};

export const canReorderProjects = ({ query = "", homeOnly = false, ratioOnly = false, sort = "position" } = {}) =>
  sort === "position" && !String(query || "").trim() && !homeOnly && !ratioOnly;

/** Lleva un elemento de una posición visible a otra; los que no se ven no se mueven de su hueco. */
export const moveInSubsequence = (projects, visibleIds, from, to) => {
  if (from < 0 || to < 0 || from >= visibleIds.length || to >= visibleIds.length) return (projects || []).map((p) => p.id);
  const next = [...visibleIds];
  const [id] = next.splice(from, 1);
  next.splice(to, 0, id);
  const visible = new Set(visibleIds);
  return (projects || []).map((project) => (visible.has(project.id) ? next.shift() : project.id));
};
