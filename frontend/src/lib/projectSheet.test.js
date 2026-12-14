import { getProjectCredits, getTechnicalNotes, parseEmulsion } from "./projectSheet";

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
