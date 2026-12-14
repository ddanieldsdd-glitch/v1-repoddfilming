import { tr } from "./i18n";

/**
 * Créditos y notas técnicas de un proyecto.
 *
 * project.credits   = [{ role, name, label?: { es, en } }]   (label solo con role "other")
 * project.technical = { camera, lenses, aspect_ratio, medium, gauge, recording, log, iso, emulsions: [] }
 *
 * Proyectos antiguos sin estos campos siguen funcionando: los créditos salen de
 * director / production_company y la cámara del campo «format» (Captura).
 */

export const CREDIT_ROLES = [
  { id: "director", es: "Dirección", en: "Director" },
  { id: "producer", es: "Producción", en: "Producer" },
  { id: "production_company", es: "Productora", en: "Production company" },
  { id: "dop", es: "Dirección de fotografía", en: "Cinematographer" },
  { id: "first_ac", es: "1er ayte. de cámara", en: "1st AC" },
  { id: "second_ac", es: "2º ayte. de cámara", en: "2nd AC" },
  { id: "gaffer", es: "Jefe de eléctricos", en: "Gaffer" },
  { id: "key_grip", es: "Maquinista", en: "Key grip" },
  { id: "art", es: "Dirección de arte", en: "Production design" },
  { id: "editor", es: "Montaje", en: "Editor" },
  { id: "colorist", es: "Color", en: "Colorist" },
  { id: "sound", es: "Sonido", en: "Sound" },
  { id: "location", es: "Localización", en: "Location" },
  { id: "other", es: "Otro", en: "Other" },
];

export const MEDIUMS = [
  { id: "digital", es: "Digital", en: "Digital" },
  { id: "film", es: "Fotoquímico", en: "Film" },
  { id: "mixed", es: "Digital y fotoquímico", en: "Digital & film" },
];

export const GAUGES = ["Super 8", "16 mm", "Super 16", "35 mm", "65 mm"];

const T_SHEET = {
  credits: { es: "Créditos", en: "Credits" },
  technical: { es: "Notas técnicas", en: "Technical notes" },
  camera: { es: "Cámara", en: "Camera" },
  lenses: { es: "Ópticas", en: "Lenses" },
  ratio: { es: "Relación de aspecto", en: "Aspect ratio" },
  medium: { es: "Soporte", en: "Medium" },
  recording: { es: "Grabación", en: "Recording" },
  iso: { es: "Sensibilidad base", en: "Base sensitivity" },
  capture: { es: "Captura", en: "Capture" },
  emulsion: { es: "Emulsión", en: "Film stock" },
};

export const sheetLabel = (key, lang) => tr(T_SHEET[key], lang);

const clean = (v) => String(v ?? "").trim();

export const emptyCredit = () => ({ role: "first_ac", name: "" });

export function creditRoleLabel(credit, lang = "es") {
  if (credit?.role === "other") return tr(credit.label, lang).trim() || tr(CREDIT_ROLES[CREDIT_ROLES.length - 1], lang);
  const role = CREDIT_ROLES.find((r) => r.id === credit?.role);
  return role ? role[lang] || role.es : "";
}

/**
 * Créditos agrupados por función, en el orden de la lista del admin:
 * [{ label, names: ["…", "…"] }]. Dirección y productora salen de los campos básicos.
 */
export function getProjectCredits(project, lang = "es") {
  const own = (Array.isArray(project?.credits) ? project.credits : []).filter((c) => clean(c?.name));
  // Dirección y productora vienen de «Básico» salvo que los créditos ya las incluyan.
  const base = [
    clean(project?.director) && !own.some((c) => c.role === "director") && { role: "director", name: project.director },
    clean(project?.production_company) &&
      !own.some((c) => c.role === "production_company") && { role: "production_company", name: project.production_company },
  ].filter(Boolean);
  const list = [...base, ...own];

  const groups = [];
  list.forEach((credit) => {
    const label = creditRoleLabel(credit, lang);
    if (!label) return;
    const existing = groups.find((g) => g.label === label);
    if (existing) existing.names.push(clean(credit.name));
    else groups.push({ label, names: [clean(credit.name)] });
  });
  return groups;
}

/** Fabricante de una emulsión, para darle el color de su caja. */
export function emulsionBrand(name) {
  const n = clean(name).toLowerCase();
  if (/fuji|eterna|velvia|provia|superia/.test(n)) return "fuji";
  if (/ilford|orwo|foma|hp5|fp4|delta|un54|n74/.test(n)) return "mono";
  return "kodak";
}

/**
 * Datos de una emulsión para la tarjeta: nombre comercial y código de stock
 * (p. ej. "Kodak Vision3 500T 5219" → stock "Vision3 500T", code "5219").
 */
export function parseEmulsion(name) {
  const raw = clean(name);
  const code = (raw.match(/\b(5\d{3}|7\d{3})\b/) || [])[1] || "";
  const stock = raw
    .replace(/\bkodak\b|\bfujifilm\b|\bfuji\b|\bilford\b/gi, "")
    .replace(code, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s·—-]+|[\s·—-]+$/g, "")
    .trim();
  const speed = (stock.match(/\b(\d{2,4})\s?([TD])\b/i) || []).slice(1).join("").toUpperCase();
  return { raw, stock: stock || raw, code, speed, brand: emulsionBrand(raw) };
}

/**
 * Grabación digital en líneas «texto + código»: formato con su curva de color
 * (p. ej. «ARRIRAW 4.5K» + «LOGC4») y, si la hay, la sensibilidad base.
 * Sin curva propia, «4K XAVC S-I · S-Log3» separa el último tramo como código.
 */
export function getDigitalLines(t = {}, lang = "es") {
  let text = clean(t.recording);
  let code = clean(t.log);
  if (!code && text.includes("·")) {
    const parts = text.split("·").map((x) => x.trim()).filter(Boolean);
    if (parts.length > 1) {
      code = parts.pop();
      text = parts.join(" · ");
    }
  }
  const iso = clean(t.iso).replace(/\s*iso\s*/i, "");
  return [
    (text || code) && { text: text || code, code: text ? code : "", tone: "digital" },
    iso && { text: sheetLabel("iso", lang), code: `${iso} ISO`, tone: "digital" },
  ].filter(Boolean);
}

/** Emulsión en «texto + código»: «Kodak Vision3 500T» + «5219», con el color del fabricante. */
function emulsionLine(e) {
  const text = e.raw.replace(e.code, "").replace(/\s{2,}/g, " ").replace(/[\s·—-]+$/, "").trim();
  return { text: text || e.raw, code: e.code, tone: e.brand };
}

/**
 * Notas técnicas listas para pintar. Cada fila tiene `value` (texto) o `lines`
 * (emulsiones / grabación digital, con el código resaltado en color).
 */
export function getTechnicalNotes(project, lang = "es") {
  const t = project?.technical || {};
  const medium = MEDIUMS.find((m) => m.id === t.medium);
  const usesFilm = t.medium === "film" || t.medium === "mixed";
  const usesDigital = t.medium !== "film";
  const support = [medium && (medium[lang] || medium.es), usesFilm && clean(t.gauge)].filter(Boolean).join(" · ");

  const emulsions = usesFilm
    ? (Array.isArray(t.emulsions) ? t.emulsions : []).map(clean).filter(Boolean).map(parseEmulsion)
    : [];
  const digital = usesDigital ? getDigitalLines(t, lang) : [];

  const rows = [
    clean(t.camera) && { label: sheetLabel("camera", lang), value: clean(t.camera) },
    clean(t.lenses) && { label: sheetLabel("lenses", lang), value: clean(t.lenses) },
    clean(t.aspect_ratio) && { label: sheetLabel("ratio", lang), value: clean(t.aspect_ratio) },
    support && { label: sheetLabel("medium", lang), value: support },
    emulsions.length > 0 && { label: sheetLabel("emulsion", lang), lines: emulsions.map(emulsionLine) },
    digital.length > 0 && { label: sheetLabel("recording", lang), lines: digital },
  ].filter(Boolean);

  // Proyectos antiguos: solo tenían «Captura» (p. ej. "ARRIFLEX 435 · Cooke mini S4").
  if (!rows.length && clean(project?.format)) {
    rows.push({ label: sheetLabel("capture", lang), value: clean(project.format) });
  }

  return { rows, emulsions, gauge: usesFilm ? clean(t.gauge) : "" };
}

/** ¿Tiene el proyecto ficha técnica propia (no solo el campo antiguo «Captura»)? */
export function hasOwnTechnicalNotes(project) {
  const t = project?.technical || {};
  return ["camera", "lenses", "aspect_ratio", "medium", "recording", "log", "iso"].some((k) => clean(t[k]));
}
