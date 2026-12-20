import { PORTRAIT_ASPECT, getAboutGallery, needsPortraitCrop, portraitCrop } from "./aboutGallery";
import { cropAspectRatio } from "./crop";

describe("encuadre vertical de «Sobre mí»", () => {
  it("pide encuadrar las horizontales y cuadradas, no las verticales", () => {
    expect(needsPortraitCrop(2800, 1575)).toBe(true);
    expect(needsPortraitCrop(1000, 1000)).toBe(true);
    expect(needsPortraitCrop(1865, 2800)).toBe(false);
    expect(needsPortraitCrop(1600, 2000)).toBe(false);
  });

  it("la ventana siempre es 2:3 y no se sale de la foto", () => {
    [[2800, 1575], [1651, 2476], [1000, 3000]].forEach(([w, h]) => {
      [1, 0.5].forEach((zoom) => {
        const c = portraitCrop(0.5, 0.5, zoom, w, h);
        expect(cropAspectRatio(c, w, h)).toBeCloseTo(PORTRAIT_ASPECT, 3);
        expect(c.x + c.w).toBeLessThanOrEqual(1.0001);
        expect(c.y + c.h).toBeLessThanOrEqual(1.0001);
      });
    });
  });

  it("pasa el encuadre guardado a la página, o null si no hay", () => {
    const crop = { x: 0.3, y: 0, w: 0.375, h: 1 };
    const gallery = getAboutGallery({ site: { about_gallery: [{ url: "https://a.com/1.jpg", crop }, { url: "https://a.com/2.jpg" }] } });
    expect(gallery.map((g) => g.crop)).toEqual([crop, null]);
  });
});
