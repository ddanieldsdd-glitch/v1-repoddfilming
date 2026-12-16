import { rebaseDraft, sameValue } from "./rebaseDraft";

describe("rebaseDraft", () => {
  test("keeps what was typed while the save was in flight", () => {
    const sent = { site: { collaborators: [{ name: "Sat" }], name: "Dani" } };
    const typed = { site: { collaborators: [{ name: "Saturno Films" }], name: "Dani" } };
    const server = { site: { collaborators: [{ name: "Sat" }], name: "Dani", home_max: 9 } };
    expect(rebaseDraft(sent, typed, server)).toEqual({
      site: { collaborators: [{ name: "Saturno Films" }], name: "Dani", home_max: 9 },
    });
  });
  test("adopts the server version when nothing was touched", () => {
    const server = { a: 2 };
    expect(rebaseDraft({ a: 1 }, { a: 1 }, server)).toBe(server);
  });
  test("a deliberately emptied field stays empty; the version stamp is renewed", () => {
    expect(rebaseDraft({ t: "x", updated_at: 1 }, { t: "", updated_at: 1 }, { t: "x", updated_at: 2 })).toEqual({ t: "", updated_at: 2 });
  });
  test("sameValue ignores key order and undefined", () => {
    expect(sameValue({ a: 1, b: [{ c: undefined }] }, { b: [{}], a: 1 })).toBe(true);
    expect(sameValue({ a: "" }, {})).toBe(false);
  });
});
