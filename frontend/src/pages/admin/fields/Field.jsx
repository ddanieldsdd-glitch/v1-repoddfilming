import { inputCls, textareaCls } from "../styles";

export const Field = ({ label, as: Tag = "label", children }) => (
  <Tag className="block min-w-0">
    <span className="mb-2 block text-[13px] text-neutral-300">{label}</span>
    {children}
  </Tag>
);

export { inputCls, textareaCls };
