import { getProjectCredits, splitProjectCredits, getMobileCredits, getTechnicalNotes, parseEmulsion, emulsionsForGauge, detectBrand, withEssentialCredits, getBrandLogos, getProjectBrands } from "./projectSheet";

describe("getProjectCredits", () => {
  it("starts with director and company from the basic fields and groups shared roles", () => {
    const project = {
      director: "Álvaro León",
      production_company: "Saturno Films",
      credits: [
        { role: "producer", name: "Ana" },
        { role: "producer", name: "Luis" },
        { role: "first_ac", name: "Marta" },
        { role: "other", label: { es: "Vestuario", en: "Costume" }, name: "Eva" },
        { role: "editor", name: "  " },
      ],
    };
    expect(getProjectCredits(project, "es")).toEqual([
      { label: "Dirección", names: ["Álvaro León"] },
      { label: "Productora", names: ["Saturno Films"] },
      { label: "Producción", names: ["Ana", "Luis"] },
      { label: "1er ayte. de cámara", names: ["Marta"] },
      { label: "Vestuario", names: ["Eva"] },
    ]);
    expect(getProjectCredits(project, "en")[4]).toEqual({ label: "Costume", names: ["Eva"] });
  });

  it("does not repeat the director when the credits list already has one", () => {
    const groups = getProjectCredits({ director: "A", credits: [{ role: "director", name: "B" }] }, "es");
    expect(groups).toEqual([{ label: "Dirección", names: ["B"] }]);
  });
});

describe("getTechnicalNotes", () => {
  it("shows film gauge and emulsions only for film projects", () => {
    const notes = getTechnicalNotes(
      { technical: { camera: "ARRIFLEX 435", medium: "film", gauge: "35 mm", aspect_ratio: "1.85:1", emulsions: ["Kodak Vision3 500T 5219", ""] } },
      "es",
    );
    expect(notes.rows.filter((r) => r.value).map((r) => r.value)).toEqual(["ARRIFLEX 435", "1.85:1", "Fotoquímico · 35 mm"]);
    expect(notes.rows.at(-1)).toEqual({
      label: "Emulsión",
      lines: [{ text: "Kodak Vision3 500T", code: "5219", tone: "kodak" }],
    });
    expect(notes.emulsions).toHaveLength(1);
    const digital = getTechnicalNotes({ technical: { medium: "digital", gauge: "35 mm", emulsions: ["x"] } }, "es");
    expect(digital.emulsions).toEqual([]);
    expect(digital.rows).toEqual([{ label: "Soporte", value: "Digital" }]);
  });

  it("splits digital recording into text, colour curve and base ISO", () => {
    const rec = (technical) => getTechnicalNotes({ technical }, "es").rows.find((r) => r.label === "Grabación").lines;
    expect(rec({ medium: "digital", recording: "ARRIRAW 4.5K", log: "LogC4", iso: "800" })).toEqual([
      { text: "ARRIRAW 4.5K", code: "LogC4", tone: "digital" },
      { text: "Sensibilidad base", code: "800 ISO", tone: "digital" },
    ]);
    expect(rec({ medium: "digital", recording: "4K XAVC S-I · S-Log3" })).toEqual([
      { text: "4K XAVC S-I", code: "S-Log3", tone: "digital" },
    ]);
    expect(getTechnicalNotes({ technical: { medium: "film", recording: "x" } }, "es").rows).toEqual([
      { label: "Soporte", value: "Fotoquímico" },
    ]);
  });

  it("falls back to the old capture field", () => {
    expect(getTechnicalNotes({ format: "Sony FX6 & Canon FD" }, "es").rows).toEqual([
      { label: "Captura", value: "Sony FX6 & Canon FD" },
    ]);
  });
});

describe("parseEmulsion", () => {
  it("splits stock, speed and code and detects the maker", () => {
    expect(parseEmulsion("Kodak Vision3 500T 5219")).toMatchObject({ stock: "Vision3 500T", code: "5219", speed: "500T", brand: "kodak" });
    expect(parseEmulsion("Fujifilm Eterna Vivid 500").brand).toBe("fuji");
    expect(parseEmulsion("ORWO UN54").brand).toBe("mono");
  });
});

describe("emulsion catalogue, brands and default roles", () => {
  it("offers the right stock codes for each gauge", () => {
    expect(emulsionsForGauge("35 mm")).toContain("Kodak Vision3 500T 5219");
    expect(emulsionsForGauge("Super 16")).toContain("Kodak Vision3 500T 7219");
    expect(emulsionsForGauge("Super 8")).toContain("Kodak Tri-X 7266");
    expect(emulsionsForGauge("Super 8")).not.toContain("Kodak Vision3 250D 7207");
    expect(emulsionsForGauge("")).toEqual([]);
  });

  it("recognises camera and lens brands", () => {
    expect(detectBrand("ARRI Alexa Mini LF", "camera").id).toBe("arri");
    expect(detectBrand("Sony FX6", "camera").id).toBe("sony");
    expect(detectBrand("Cooke Mini S4/i", "lens").id).toBe("cooke");
    expect(detectBrand("Cooke Mini S4/i", "camera")).toBeNull();
    expect(detectBrand("Red Sparrow camera", "camera")).toBeNull();
    const notes = getTechnicalNotes({ technical: { camera: "ARRIFLEX 435", lenses: "Zeiss Super Speed" } }, "es");
    expect(notes.rows.map((r) => r.brand)).toEqual(["arri", "zeiss"]);
  });

  it("keeps only https brand logos", () => {
    expect(getBrandLogos({ brand_logos: [{ brand: "arri", logo: "https://x/a.png" }, { brand: "sony", logo: "javascript:x" }] })).toEqual({
      arri: "https://x/a.png",
    });
  });

  it("adds the essential roles that are missing", () => {
    const list = withEssentialCredits([{ role: "editor", name: "Laia" }]);
    expect(list.map((c) => c.role)).toEqual(["editor", "producer", "first_ac", "colorist", "location"]);
  });
});

describe("getProjectBrands", () => {
  const ids = (p) => getProjectBrands(p).map((b) => b.id);
  it("lists camera, lenses and film stock in order", () => {
    expect(ids({ technical: { camera: "ARRIFLEX 435", lenses: "Cooke Mini S4", medium: "film", emulsions: ["Kodak Vision3 500T 5219"] } })).toEqual(["arri", "cooke", "kodak"]);
  });
  it("finds several brands and reads the old free text", () => {
    expect(ids({ technical: { camera: "Blackmagic Pyxis 6K", lenses: "DZOFilm Vespid Prime II - Blazar Remus" } })).toEqual(["blackmagic", "dzofilm", "blazar"]);
    expect(ids({ format: "A7IV & Sigma Art" })).toEqual(["sony", "sigma"]);
    expect(ids({})).toEqual([]);
  });
});

describe("splitProjectCredits", () => {
  const labels = (p) => {
    const { main, more } = splitProjectCredits(p, "es");
    return [main.map((c) => c.label), more.map((c) => c.label)];
  };
  it("keeps the key roles in view and folds the rest", () => {
    expect(labels({ director: "A", credits: [{ role: "first_ac", name: "B" }, { role: "editor", name: "C" }, { role: "gaffer", name: "D" }] }))
      .toEqual([["Dirección", "Montaje"], ["1er ayte. de cámara", "Jefe de eléctricos"]]);
  });
  it("follows the choice made in the admin", () => {
    expect(labels({ director: "A", credits: [{ role: "first_ac", name: "B", more: false }, { role: "editor", name: "C", more: true }] }))
      .toEqual([["Dirección", "1er ayte. de cámara"], ["Montaje"]]);
  });
  it("shows everything when nothing would be left in view", () => {
    expect(labels({ credits: [{ role: "gaffer", name: "D" }] })).toEqual([["Jefe de eléctricos"], []]);
  });
});

describe("getMobileCredits", () => {
  const labels = (p) => {
    const { main, more } = splitProjectCredits(p, "es");
    return getMobileCredits([...main, ...more]).map((g) => g.label);
  };

  it("deja dirección y producción", () => {
    const credits = [{ role: "dop", name: "C" }, { role: "producer", name: "D" }];
    expect(labels({ director: "A", production_company: "B", credits })).toEqual(["Dirección", "Producción"]);
  });

  it("usa la productora si no hay productor, y los dos primeros si no hay ninguno", () => {
    expect(labels({ director: "A", production_company: "B" })).toEqual(["Dirección", "Productora"]);
    expect(labels({ credits: [{ role: "dop", name: "C" }, { role: "editor", name: "D" }, { role: "sound", name: "E" }] })).toHaveLength(2);
  });
});
