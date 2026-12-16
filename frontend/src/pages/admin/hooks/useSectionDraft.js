import { useCallback, useEffect, useRef, useState } from "react";
import { rebaseDraft, sameValue } from "../lib/rebaseDraft";

export const isVersionConflict = (err) =>
  err?.name === "ContentConflictError" || err?.code === "VERSION_CONFLICT";

/**
 * Borrador con guardado automático. Lo que se escribe mientras se guarda (o mientras
 * sube una imagen) nunca se pierde: al llegar la respuesta se recoloca encima.
 */
export const useSectionDraft = ({ initial, onSave, debounceMs = 1800, isValid }) => {
  const [draft, setDraft] = useState(initial);
  const [base, setBase] = useState(initial);
  const [status, setStatus] = useState("idle");
  const [round, setRound] = useState(0);
  const sent = useRef(null); // borrador enviado, a la espera de respuesta
  const saving = useRef(false);
  const paused = useRef(false); // tras un fallo: "error" espera a la siguiente edición; "conflict", a recargar

  const valid = !isValid || isValid(draft);
  const isDirty = !sameValue(draft, base);
  const live = useRef({});
  live.current = { draft, base, onSave, valid, isDirty };

  // Llega contenido nuevo del servidor (por guardar aquí, o por recargar).
  useEffect(() => {
    const from = sent.current || live.current.base;
    if (from === initial) return;
    sent.current = null;
    paused.current = false;
    setDraft((current) => rebaseDraft(from, current, initial));
    setBase(initial);
  }, [initial]);

  const save = useCallback(async () => {
    if (saving.current) return; // al acabar, `round` vuelve a programarlo
    saving.current = true;
    sent.current = live.current.draft;
    setStatus("saving");
    try {
      await live.current.onSave(sent.current);
      setStatus("saved");
    } catch (err) {
      sent.current = null;
      paused.current = isVersionConflict(err) ? "conflict" : "error";
      setStatus(paused.current);
    } finally {
      saving.current = false;
      setRound((n) => n + 1);
    }
  }, []);

  const lastDraft = useRef(draft);
  useEffect(() => {
    if (lastDraft.current !== draft) {
      lastDraft.current = draft;
      if (paused.current === "error") paused.current = false;
    }
    if (!isDirty || paused.current || !valid) return undefined;
    const timer = window.setTimeout(save, debounceMs);
    return () => window.clearTimeout(timer);
  }, [draft, base, round, isDirty, valid, debounceMs, save]);

  // Al cambiar de sección se guarda lo pendiente en vez de descartarlo.
  useEffect(
    () => () => {
      const { draft: last, isDirty: dirty, valid: ok, onSave: persist } = live.current;
      if (!dirty || !ok || paused.current === "conflict") return;
      if (sent.current && sameValue(sent.current, last)) return;
      Promise.resolve(persist(last)).catch(() => {});
    },
    [],
  );

  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const pending = isDirty && !["saving", "conflict", "error"].includes(status);
  return { draft, setDraft, isDirty, status: pending ? (valid ? "dirty" : "invalid") : status };
};
