import content from "../data/content.json";
import { getAlternates, getPageSeo } from "./seo";
import { localizedPath, splitLocale } from "./locale";

// _content arrastra la base de datos; aquí solo hace falta el filtro de publicados.
jest.mock("../../api/_content", () => ({
  getPublishedProjects: (c) => (c.projects || []).filter((p) => p.published !== false),
}));

const server = require("../../api/_pageSeo");

const slug = content.projects.find((p) => p.published !== false).slug;
const PAGES = ["/", "/work", "/about", "/contact", "/work/fiction"];

describe("language from the address", () => {
  test("splits and rebuilds the prefix", () => {
    expect(splitLocale("/en")).toEqual({ lang: "en", path: "/" });
    expect(splitLocale("/en/work")).toEqual({ lang: "en", path: "/work" });
    expect(splitLocale("/english")).toEqual({ lang: "es", path: "/english" });
    expect(localizedPath("/", "en")).toBe("/en");
    expect(localizedPath("/work", "es")).toBe("/work");
    ["/", "/en", "/en/about", "/enero"].forEach((p) => expect(server.splitLocale(p)).toEqual(splitLocale(p)));
  });
});

describe.each(["es", "en"])("SEO in %s", (lang) => {
  test.each(PAGES)("server and browser agree on %s", (path) => {
    const fromServer = server.getPageSeoData(path, content, lang);
    const fromClient = getPageSeo(path, content, lang);
    expect(fromServer.title).toBe(server.esc(fromClient.title));
    expect(fromServer.description).toBe(server.esc(fromClient.description));
    expect(fromServer.url).toBe(fromClient.canonical);
    expect(fromServer.url).toBe(getAlternates(path)[lang]);
  });

  test("project and showreel agree too", () => {
    const project = content.projects.find((p) => p.slug === slug);
    expect(getPageSeo(`/project/${slug}`, content, lang)).toMatchObject(server.getProjectMeta(project, content, lang));
    expect(getPageSeo("/showreel", content, lang)).toMatchObject(server.getShowreelMeta(content, lang));
  });
});

test("the home page names the job and the cities", () => {
  expect(getPageSeo("/", content, "en").title).toBe("Dani Díaz — Cinematographer (DOP) in Seville & Barcelona");
  expect(getPageSeo("/", content, "es").title).toBe("Dani Díaz — Director de Fotografía en Sevilla y Barcelona");
});
