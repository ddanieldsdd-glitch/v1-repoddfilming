const isPlainObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** Igualdad por contenido: ignora el orden de las claves y trata undefined como ausente. */
export function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => sameValue(item, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => sameValue(a[k], b[k]));
  }
  return false;
}

/**
 * Pone lo que llega del servidor (`next`) debajo de lo que se está editando:
 * los campos tocados desde `base` se conservan y el resto se actualiza.
 * Las listas van enteras: si se han tocado, gana la versión en edición.
 */
export function rebaseDraft(base, draft, next) {
  if (sameValue(draft, base)) return next;
  if (!isPlainObject(draft) || !isPlainObject(next)) return draft;
  const from = isPlainObject(base) ? base : {};
  const out = {};
  new Set([...Object.keys(next), ...Object.keys(draft)]).forEach((k) => {
    const value = rebaseDraft(from[k], draft[k], next[k]);
    if (value !== undefined) out[k] = value;
  });
  return out;
}
