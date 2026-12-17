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

/**
 * Puestos que trae cada proyecto por defecto (vacíos). Dirección y productora
 * vienen de «Básico». Los que se queden sin nombre no salen en la web.
 */
export const ESSENTIAL_CREDIT_ROLES = ["producer", "first_ac", "editor", "colorist", "location"];

/** Créditos con los puestos esenciales que falten añadidos al final (sin nombre). */
export function withEssentialCredits(credits) {
  const list = Array.isArray(credits) ? credits : [];
  const missing = ESSENTIAL_CREDIT_ROLES.filter((role) => !list.some((c) => c?.role === role));
  return [...list, ...missing.map((role) => ({ role, name: "" }))];
}

/**
 * Emulsiones de cine que se fabrican en cada formato, con su código.
 * 35/65 mm usan la serie 52xx; 16 mm, Super 16 y Super 8 la 72xx.
 */
const KODAK_STOCKS = [
  { name: "Vision3 50D", c35: "5203", c16: "7203", s8: true },
  { name: "Vision3 250D", c35: "5207", c16: "7207" },
  { name: "Vision3 200T", c35: "5213", c16: "7213", s8: true },
  { name: "Vision3 500T", c35: "5219", c16: "7219", s8: true },
  { name: "Double-X 5222", c35: "5222", c16: "7222", label: "Eastman Double-X" },
  { name: "Tri-X", c16: "7266", s8: true },
  { name: "Ektachrome 100D", c35: "5294", c16: "7294", s8: true },
];

export function emulsionsForGauge(gauge) {
  const g = clean(gauge);
  const is35 = g === "35 mm" || g === "65 mm";
  const is16 = g === "16 mm" || g === "Super 16";
  const isS8 = g === "Super 8";
  return KODAK_STOCKS.filter((s) => (is35 && s.c35) || (is16 && s.c16) || (isS8 && s.s8)).map((s) => {
    const code = is35 ? s.c35 : s.c16;
    const base = s.label || `Kodak ${s.name}`;
    return `${base.replace(/\s*\d{4}$/, "")} ${code}`;
  });
}

/**
 * Marcas de cámara y ópticas que la web reconoce en el texto para poner su logo
 * (el logo se sube una vez en el admin). El orden importa: lo más específico antes.
 */
export const BRANDS = [
  { id: "arri", name: "ARRI", kind: "camera", match: /\b(arri|arriflex|alexa|amira)\b/i },
  { id: "sony", name: "Sony", kind: "camera", match: /\b(sony|venice|burano|fx[369]|fx30|a7[a-z0-9]*)\b/i },
  { id: "red", name: "RED", kind: "camera", match: /\b(red|komodo|raptor|monstro|helium|dragon)\b/ },
  { id: "blackmagic", name: "Blackmagic", kind: "camera", match: /\b(blackmagic|bmpcc|ursa|pocket cinema)\b/i },
  { id: "panavision", name: "Panavision", kind: "both", match: /\b(panavision|panaflex|primo)\b/i },
  { id: "aaton", name: "Aaton", kind: "camera", match: /\baaton\b/i },
  { id: "bolex", name: "Bolex", kind: "camera", match: /\bbolex\b/i },
  { id: "canon", name: "Canon", kind: "both", match: /\b(canon|c70|c300|c500|eos)\b/i },
  { id: "panasonic", name: "Panasonic", kind: "camera", match: /\b(panasonic|lumix|varicam|gh[5-7])\b/i },
  { id: "cooke", name: "Cooke", kind: "lens", match: /\bcooke\b/i },
  { id: "zeiss", name: "ZEISS", kind: "lens", match: /\b(zeiss|supreme prime|ultra prime|master prime|super speed)\b/i },
  { id: "leica", name: "Leica", kind: "lens", match: /\b(leica|summilux|summicron)\b/i },
  { id: "angenieux", name: "Angénieux", kind: "lens", match: /\bang[eé]nieux\b/i },
  { id: "atlas", name: "Atlas", kind: "lens", match: /\batlas\b/i },
  { id: "sigma", name: "Sigma", kind: "lens", match: /\bsigma\b/i },
  { id: "dzofilm", name: "DZOFilm", kind: "lens", match: /\bdzo(film)?\b/i },
  { id: "laowa", name: "Laowa", kind: "lens", match: /\blaowa\b/i },
  { id: "kowa", name: "Kowa", kind: "lens", match: /\bkowa\b/i },
  { id: "lomo", name: "LOMO", kind: "lens", match: /\blomo\b/i },
  { id: "blazar", name: "Blazar", kind: "lens", match: /\bblazar\b/i },
  { id: "schneider", name: "Schneider-Kreuznach", kind: "lens", match: /\b(schneider|xenon|cine-xenar)\b/i },
  { id: "kodak", name: "Kodak", kind: "film", match: /\b(kodak|vision3|ektachrome|tri-x|double-x)\b/i },
  { id: "fuji", name: "Fujifilm", kind: "film", match: /\b(fuji|fujifilm|eterna)\b/i },
  { id: "orwo", name: "ORWO", kind: "film", match: /\borwo\b/i },
  { id: "ilford", name: "Ilford", kind: "film", match: /\bilford\b/i },
];

/**
 * Todas las marcas de un proyecto, sin repetir y en orden: cámara, ópticas y emulsión.
 * Los proyectos antiguos solo tienen el texto libre de `format`.
 */
export function getProjectBrands(project = {}) {
  const t = project.technical || {};
  const gear = [clean(t.camera), clean(t.lenses)].filter(Boolean).join(" · ") || clean(project.format);
  const film = t.medium === "digital" ? "" : (Array.isArray(t.emulsions) ? t.emulsions : []).map(clean).join(" · ");
  const order = { camera: 0, both: 0, lens: 1 };
  return [
    ...BRANDS.filter((b) => b.kind !== "film" && b.match.test(gear)).sort((a, b) => order[a.kind] - order[b.kind]),
    ...BRANDS.filter((b) => b.kind === "film" && b.match.test(film)),
  ];
}

/** Marca reconocida en un texto de cámara u ópticas, o null. */
export function detectBrand(text, kind) {
  const t = clean(text);
  if (!t) return null;
  return BRANDS.find((b) => (b.kind === kind || b.kind === "both") && b.match.test(t)) || null;
}

/** Logos subidos en el admin: { arri: url, cooke: url, … } */
export function getBrandLogos(site = {}) {
  const out = {};
  (Array.isArray(site.brand_logos) ? site.brand_logos : []).forEach((b) => {
    const url = clean(b?.logo);
    if (b?.brand && /^https?:\/\//i.test(url)) out[b.brand] = url;
  });
  return out;
}

export function creditRoleLabel(credit, lang = "es") {
  if (credit?.role === "other") return tr(credit.label, lang).trim() || tr(CREDIT_ROLES[CREDIT_ROLES.length - 1], lang);
  const role = CREDIT_ROLES.find((r) => r.id === credit?.role);
  return role ? role[lang] || role.es : "";
}

/** Funciones que se ven de entrada en el móvil si en el admin no se elige otra cosa. */
const KEY_ROLES = ["director", "production_company", "producer", "dop", "editor", "colorist"];

/** ¿Va este crédito dentro de «Ver más» en el móvil? Manda `credit.more`; si no está, la función. */
export const isCreditFolded = (credit) =>
  typeof credit?.more === "boolean" ? credit.more : !KEY_ROLES.includes(credit?.role);

/**
 * Créditos agrupados por función, en el orden de la lista del admin:
 * [{ label, names: ["…", "…"] }]. Dirección y productora salen de los campos básicos.
 */
export function getProjectCredits(project, lang = "es") {
  return groupCredits(project, lang).map(({ label, names }) => ({ label, names }));
}

/**
 * Los mismos créditos repartidos: { main, more }. Conservan el orden del admin dentro
 * de cada parte; una función con varias personas se ve si alguna de ellas está a la vista.
 */
export function splitProjectCredits(project, lang = "es") {
  const groups = groupCredits(project, lang);
  const main = groups.filter((g) => !g.folded);
  const more = groups.filter((g) => g.folded);
  return main.length ? { main, more } : { main: more, more: [] };
}

/**
 * Créditos que se ven de entrada en el móvil: dirección y producción (o la productora
 * si no hay productor). Si el proyecto no tiene ninguno, los dos primeros.
 */
export function getMobileCredits(groups) {
  const byRole = (role) => groups.find((g) => g.role === role);
  const key = [byRole("director"), byRole("producer") || byRole("production_company")].filter(Boolean);
  return key.length ? key : groups.slice(0, 2);
}

function groupCredits(project, lang) {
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
    if (existing) {
      existing.names.push(clean(credit.name));
      existing.folded = existing.folded && isCreditFolded(credit);
    } else groups.push({ label, role: credit.role, names: [clean(credit.name)], folded: isCreditFolded(credit) });
  });
  return groups;
}

/** Fabricante de una emulsión, para darle el color de su caja. */
export function emulsionBrand(name) {
  const n = clean(name).toLowerCase();
  if (/fuji|eterna|velvia|provia|superia/.test(n)) return "fuji";
  if (/ilford|orwo|foma|hp5|fp4|delta|un54|n74|double-x|tri-x|5222|7222|7266/.test(n)) return "mono";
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

function brandRow(label, text, kind) {
  const brand = detectBrand(text, kind);
  return brand ? { label, value: clean(text), brand: brand.id, brandName: brand.name } : { label, value: clean(text) };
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
    clean(t.camera) && brandRow(sheetLabel("camera", lang), t.camera, "camera"),
    clean(t.lenses) && brandRow(sheetLabel("lenses", lang), t.lenses, "lens"),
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
