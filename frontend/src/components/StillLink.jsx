import { Link } from "react-router-dom";

/** Enlaza a la ficha del proyecto si el fotograma es de uno. */
export const StillLink = ({ still, className, style, children }) =>
  still.projectSlug ? (
    <Link to={`/project/${still.projectSlug}`} className={`group block outline-none ${className}`} style={style}>{children}</Link>
  ) : (
    <div className={className} style={style}>{children}</div>
  );
