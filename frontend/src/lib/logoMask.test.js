import { whitenLogo } from "./logoMask";

/** Dibuja un logo de w×h a partir de una función (x, y) → [r, g, b, a]. */
const draw = (w, h, at) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) data.set(at(x, y), (y * w + x) * 4);
  return data;
};
const alpha = (r, w, x, y) => r.data[(y * w + x) * 4 + 3];
const letter = (x, y) => x >= 16 && x < 24 && y >= 8 && y < 16;

describe("whitenLogo", () => {
  test("transparent logo becomes a trimmed white silhouette", () => {
    const r = whitenLogo(draw(40, 24, (x, y) => (letter(x, y) ? [255, 190, 0, 255] : [0, 0, 0, 0])), 40, 24);
    expect(r.box).toEqual({ x: 16, y: 8, w: 8, h: 8 });
    expect(alpha(r, 40, 18, 10)).toBe(255);
  });
  test("coloured badge with rounded corners keeps the plate and cuts the letters out", () => {
    const corner = (x, y) => (x < 2 || x > 37) && (y < 2 || y > 21);
    const r = whitenLogo(draw(40, 24, (x, y) => (corner(x, y) ? [0, 0, 0, 0] : letter(x, y) ? [0, 0, 0, 255] : [245, 198, 0, 255])), 40, 24);
    expect(r.kind).toBe("badge");
    expect(alpha(r, 40, 5, 12)).toBe(255);
    expect(alpha(r, 40, 18, 10)).toBe(0);
  });
  test("flat rectangular background is removed", () => {
    const r = whitenLogo(draw(40, 24, (x, y) => (letter(x, y) ? [255, 255, 255, 255] : [0, 0, 0, 255])), 40, 24);
    expect(r.kind).toBe("plate");
    expect(r.box).toEqual({ x: 16, y: 8, w: 8, h: 8 });
  });
  test("empty image gives null", () => {
    expect(whitenLogo(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });
});
