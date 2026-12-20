import { X } from "lucide-react";
import { iconBtnCls } from "../styles";

export const RemoveButton = ({ label, onClick, className = "" }) => (
  <button type="button" onClick={onClick} aria-label={label} title={label} className={`${iconBtnCls} hover:!text-red-300 ${className}`}>
    <X className="h-4 w-4" aria-hidden="true" />
  </button>
);
