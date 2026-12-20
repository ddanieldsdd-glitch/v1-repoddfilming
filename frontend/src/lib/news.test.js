import { emptyNews, getNews, getNewsStyle, newsFromProjectLink, toLimit } from "./news";
import { getProjectLinks } from "./projectLinks";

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

describe("news linked to a project", () => {
  const project = { slug: "origami", title: "Origami", links: [{ type: "festival", label: "Fugaz", url: "https://www.fugaz.com/a/" }] };

  test("appear on the project page, once per page", () => {
    const news = [
      { ...item, project_slug: "origami" },
      { ...item, url: "https://fugaz.com/a", project_slug: "origami" },
      { ...item, url: "https://b.com", project_slug: "otro" },
      { ...item, url: "", project_slug: "origami" },
    ];
    const links = getProjectLinks(project, { news });
    expect(links.map((l) => l.href)).toEqual(["https://www.fugaz.com/a/", "https://a.com/1"]);
    expect(links[1]).toMatchObject({ type: "festival", label: "A" });
    expect(getProjectLinks(project)).toHaveLength(1);
  });

  test("without their own link, open the project if it is published", () => {
    const news = [{ ...item, url: "", project_slug: "origami" }];
    expect(getNews({ news }, "es", [project])[0].href).toBe("/project/origami");
    expect(getNews({ news }, "es", [{ ...project, published: false }])[0].href).toBeFalsy();
  });

  test("can be created from a project link", () => {
    expect(newsFromProjectLink(project, project.links[0])).toMatchObject({ project_slug: "origami", kind: "festival", title: { es: "Origami · Fugaz" } });
  });
});
