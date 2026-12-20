import { MediaUrlList } from "../MediaUrlList";

export const UrlListField = ({
  label,
  hint,
  urls,
  onChange,
  projectSlug,
  assetType,
  onUploadStart,
  previewFit,
  previewBg,
}) => (
  <MediaUrlList
    label={label}
    hint={hint}
    items={urls || []}
    onChange={onChange}
    projectSlug={projectSlug}
    assetType={assetType}
    onUploadStart={onUploadStart}
    previewFit={previewFit}
    previewBg={previewBg}
  />
);
