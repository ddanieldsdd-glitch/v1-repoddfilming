import { getContactPhotos, getContactStill } from "./contactStill";

const still = "https://res.cloudinary.com/a/still.jpg";
const about = "https://res.cloudinary.com/a/about.jpg";
const projects = [
  { slug: "a", title: "A", stills: [still, `${still}?2`] },
  { slug: "b", title: "B", stills: [about] },
  { slug: "c", title: "C", published: false, stills: [`${still}?3`] },
];

describe("getContactStill", () => {
  test("uses the chosen photo, then the legacy list, then the first project", () => {
    expect(getContactStill({ contact_image: about }, projects)).toEqual({ url: about, projectTitle: "B", projectSlug: "b" });
    expect(getContactStill({ contact_images: [`${still}?2`] }, projects).projectSlug).toBe("a");
    expect(getContactStill({}, projects).url).toBe(still);
    expect(getContactStill({})).toBeNull();
  });
  test("with several photos each visit gets the next one", () => {
    const site = { contact_image: still, contact_images: [still, about] };
    expect(getContactPhotos(site)).toEqual([still, about]);
    expect([0, 1, 2].map((v) => getContactStill(site, projects, v).url)).toEqual([still, about, still]);
  });
  test("never falls back to an About photo", () => {
    expect(getContactStill({ about_image: about }, [{ stills: [about, still] }]).url).toBe(still);
  });
});
