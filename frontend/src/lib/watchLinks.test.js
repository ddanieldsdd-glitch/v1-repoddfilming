import { detectPlatform, getWatchLinks, getAutoLinkImages } from "./watchLinks";
import { resolveLinkVisual, watchLinkLabel } from "./linkStyles";
import { getContactImages } from "./contactImages";

describe("detectPlatform", () => {
  test("recognises IMDb, Filmin, Vimeo and YouTube by host", () => {
    expect(detectPlatform("https://www.imdb.com/es-es/title/tt38190250/").id).toBe("imdb");
    expect(detectPlatform("https://www.filmin.es/pelicula/x").id).toBe("filmin");
    expect(detectPlatform("https://vimeo.com/123").id).toBe("vimeo");
    expect(detectPlatform("https://youtu.be/abc").id).toBe("youtube");
    expect(detectPlatform("https://www.mapaderumores.org/")).toBeNull();
    expect(detectPlatform("not a url")).toBeNull();
  });
  test("does not match look-alike hosts", () => {
    expect(detectPlatform("https://imdb.com.evil.net/x")).toBeNull();
    expect(detectPlatform("https://notvimeo.com/x")).toBeNull();
  });
});

describe("getWatchLinks", () => {
  test("IMDb external link becomes an info row", () => {
    const links = getWatchLinks({ external_link: "https://www.imdb.com/title/tt1/" });
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ role: "info", platform: { id: "imdb" } });
  });
  test("watch link comes first, then IMDb", () => {
    const links = getWatchLinks({ watch_link: "https://www.filmin.es/pelicula/x", external_link: "https://www.imdb.com/title/tt1/" });
    expect(links.map((l) => l.role)).toEqual(["watch", "info"]);
    expect(links[0].platform.id).toBe("filmin");
  });
  test("a streaming URL in external_link is treated as the watch link", () => {
    const links = getWatchLinks({ external_link: "https://vimeo.com/123" });
    expect(links).toEqual([expect.objectContaining({ role: "watch", platform: expect.objectContaining({ id: "vimeo" }) })]);
  });
  test("unknown site is a project-site row; unsafe links are dropped", () => {
    expect(getWatchLinks({ external_link: "https://www.mapaderumores.org/" })[0].role).toBe("site");
    expect(getWatchLinks({ external_link: "javascript:alert(1)", watch_link: "ftp://x" })).toEqual([]);
  });
});

describe("getContactImages", () => {
  const about = "https://res.cloudinary.com/a/about.jpg";
  const still = "https://res.cloudinary.com/a/still.jpg";
  test("never falls back to the About photo", () => {
    const imgs = getContactImages({ about_image: about }, [{ published: true, stills: [about, still] }]);
    expect(imgs).toEqual([still]);
  });
  test("uses the chosen contact photos first, then the legacy single one", () => {
    expect(getContactImages({ contact_images: [still, about], contact_image: about })).toEqual([still, about]);
    expect(getContactImages({ contact_image: still })).toEqual([still]);
    expect(getContactImages({})).toEqual([]);
  });
});

describe("link appearance", () => {
  const img = "https://res.cloudinary.com/a/i.jpg";
  const logo = "https://res.cloudinary.com/a/l.png";
  test("defaults to logo over image; link style beats the site style", () => {
    expect(resolveLinkVisual({ image: img, logo })).toMatchObject({ style: "logo_image", image: img, logo, hasMark: true });
    expect(resolveLinkVisual({ siteStyle: "text", image: img, logo })).toMatchObject({ image: "", logo: "", icon: false });
    expect(resolveLinkVisual({ style: "image", siteStyle: "text", image: img, logo })).toMatchObject({ image: img, logo: "" });
    expect(resolveLinkVisual({ style: "nope", siteStyle: "nope" }).style).toBe("logo_image");
  });
  test("the platform name stands in for a missing logo; otherwise an icon", () => {
    expect(resolveLinkVisual({ style: "logo", name: "Filmin" })).toMatchObject({ name: "Filmin", hasMark: true, icon: false });
    expect(resolveLinkVisual({ style: "logo_only" })).toMatchObject({ hideLabel: false, icon: true });
    expect(resolveLinkVisual({ style: "logo_only", logo })).toMatchObject({ hideLabel: true });
  });
  test("label names the platform only when the mark does not", () => {
    const link = { role: "watch", platform: { name: "Filmin" } };
    expect(watchLinkLabel(link, true)).toBe("Ver proyecto");
    expect(watchLinkLabel(link, false)).toBe("Ver en Filmin");
  });
  test("automatic images differ per link and own image wins", () => {
    const p = { stills: [img, logo], watch_link: "https://vimeo.com/1", external_link: "https://imdb.com/title/tt1", link_display: { external: { image: "https://x.com/own.jpg", style: "image" } } };
    expect(getAutoLinkImages(p)).toEqual({ watch: img, external: logo });
    expect(getWatchLinks(p).map((l) => l.image)).toEqual([img, "https://x.com/own.jpg"]);
  });
});
