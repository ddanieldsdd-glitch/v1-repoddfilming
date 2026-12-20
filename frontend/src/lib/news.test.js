import { emptyNews, getNews, getNewsStyle, toLimit } from "./news";

const item = { url: "https://a.com/1", title: { es: "Hola", en: "" }, source: "A", kind: "award", year: 2025, image: "javascript:x" };

test("needs a headline; the link is optional and never unsafe", () => {
  const news = getNews({ news: [emptyNews(), { ...item, url: "javascript:alert(1)" }, item] });
  expect(news).toHaveLength(2);
  expect(news[0].href).toBeFalsy();
  expect(getNews({})).toEqual([]);
});

test("falls back to the Spanish headline and translates the kind", () => {
  const [en] = getNews({ news: [item] }, "en");
  expect(en).toMatchObject({ title: "Hola", text: "", kind: "Award", year: "2025" });
  expect(en.image).toBeFalsy();
});

test("limits: 0 means everything, anything odd uses the default", () => {
  expect([toLimit(0, 3), toLimit("5", 3), toLimit(undefined, 3), toLimit("", 3), toLimit(-2, 3), toLimit(null, 3)]).toEqual([0, 5, 3, 3, 3, 3]);
});

test("unknown format falls back to editorial", () => {
  expect([getNewsStyle("grid"), getNewsStyle(undefined), getNewsStyle("x")]).toEqual(["grid", "editorial", "editorial"]);
});
