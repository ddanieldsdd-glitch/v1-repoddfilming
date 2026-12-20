import { inputCls } from "../styles";
import { Field } from "./Field";

/** Cuánto se enseña de entrada: `options` = [[número, texto]]; 0 = todo. */
export const LimitField = ({ label, value, options, onChange, testId }) => (
  <Field label={label}>
    <select data-testid={testId} className={inputCls} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {options.map(([n, text]) => <option key={n} value={n}>{text}</option>)}
    </select>
  </Field>
);

export const LINE_OPTIONS = [[0, "Texto entero"], ...[2, 3, 4, 5, 6, 8, 10, 12].map((n) => [n, `${n} líneas y «Leer más»`])];
