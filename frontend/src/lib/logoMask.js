/**
 * Convierte un logo subido en una versión blanca recortada que se lee sobre negro.
 *  - Con fondo transparente: silueta blanca.
 *  - Placa de color con letras dentro (IMDb, Saturno): placa blanca con las letras caladas.
 *  - Rectángulo con fondo liso (JPG, PNG sin transparencia): se quita el fondo.
 */
const PLATE_FILL = 0.8;

const dist = (data, i, c) =>
  Math.hypot(data[i] - c[0], data[i + 1] - c[1], data[i + 2] - c[2]);

function boundsOf(alphaAt, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (alphaAt(y * w + x) > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Color más repetido entre los píxeles opacos. */
function dominantColor(data, n) {
  const bins = new Map();
  for (let p = 0; p < n; p += 1) {
    const i = p * 4;
    if (data[i + 3] > 200) {
      const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
      const bin = bins.get(key) || [0, 0, 0, 0];
      bin[0] += data[i];
      bin[1] += data[i + 1];
      bin[2] += data[i + 2];
      bin[3] += 1;
      bins.set(key, bin);
    }
  }
  let best = null;
  bins.forEach((b) => {
    if (!best || b[3] > best[3]) best = b;
  });
  return best ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : [0, 0, 0];
}

/** `data` RGBA de w×h → { data, box, kind } con los píxeles en blanco, o null si está vacío. */
export function whitenLogo(data, w, h) {
  const n = w * h;
  const box = boundsOf((p) => data[p * 4 + 3], w, h);
  if (!box) return null;

  let opaque = 0;
  for (let y = box.y; y < box.y + box.h; y += 1) {
    for (let x = box.x; x < box.x + box.w; x += 1) {
      if (data[(y * w + x) * 4 + 3] > 128) opaque += 1;
    }
  }

  const out = new Uint8ClampedArray(n * 4).fill(255);
  let kind = "glyph";
  let ink = null;

  if (opaque / (box.w * box.h) > PLATE_FILL) {
    const bg = dominantColor(data, n);
    let far = 0;
    let marked = 0;
    for (let p = 0; p < n; p += 1) {
      const i = p * 4;
      if (data[i + 3] > 200) {
        const d = dist(data, i, bg);
        if (d > far) far = d;
        if (d > 90) marked += 1;
      }
    }
    if (marked / opaque > 0.01) {
      const span = Math.max(far * 0.75, 1);
      ink = (i) => Math.min(dist(data, i, bg) / span, 1);
      const corner = (x, y) => data[(y * w + x) * 4 + 3] < 128;
      const rounded =
        [
          corner(box.x, box.y),
          corner(box.x + box.w - 1, box.y),
          corner(box.x, box.y + box.h - 1),
          corner(box.x + box.w - 1, box.y + box.h - 1),
        ].filter(Boolean).length >= 3;
      kind = rounded ? "badge" : "plate";
    }
  }

  for (let p = 0; p < n; p += 1) {
    const i = p * 4;
    const a = data[i + 3];
    if (kind === "badge") out[i + 3] = a * (1 - ink(i));
    else if (kind === "plate") out[i + 3] = a * ink(i);
    else out[i + 3] = a;
  }

  return { data: out, box: boundsOf((p) => out[p * 4 + 3], w, h) || box, kind };
}
