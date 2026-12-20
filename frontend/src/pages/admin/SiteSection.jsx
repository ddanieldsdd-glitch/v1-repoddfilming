import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ImageUrlField } from "./fields/ImageUrlField";
import { Field } from "./fields/Field";
import { I18nField, ValidatedField, inputCls, textareaCls } from "./ValidatedField";
import { AdminGroup, AdminSection, AdminSubTabs, AdminTabPanel, AdminTabs } from "./AdminSection";
import { adminButtonCls } from "./AdminButton";
import { AboutGalleryField } from "./fields/AboutGalleryField";
import { CollaboratorsField } from "./fields/CollaboratorsField";
import { SiteLinkStyleField } from "./fields/SiteLinkStyleField";
import { NewsField } from "./fields/NewsField";
import { StillPickerField } from "./fields/StillPickerField";
import { BrandLogosField } from "./fields/BrandLogosField";
import { LimitField, LINE_OPTIONS } from "./fields/LimitField";
import { StyleCards } from "./fields/StyleCards";
import { INTRO_STYLES, getIntroStyle } from "../../lib/intro";
import { NEWS_MAX_DEFAULT, NEWS_STYLES, getNewsStyle, isImageNews, toLimit } from "../../lib/news";
import { getContactPhotos } from "../../lib/contactStill";
import { getAboutGalleryItems } from "../../lib/aboutGallery";
import { SaveStatus } from "./SaveStatus";
import { useAdminContent } from "./hooks/useAdminContent";
import { useSectionDraft } from "./hooks/useSectionDraft";
import { validateSite } from "./lib/projectValidation";

const TABS = [
  { id: "identity", label: "Identidad", page: "/" },
  { id: "about", label: "Sobre mí", page: "/about" },
  { id: "contact", label: "Contacto", page: "/contact" },
  { id: "companies", label: "Productoras", page: "/" },
  { id: "logos", label: "Enlaces y logos", page: "/work" },
  { id: "seo", label: "Buscadores", page: "/" },
];
/** Apartados de «Sobre mí», en el orden en que salen en la web. */
const ABOUT_TABS = [
  { id: "text", label: "Texto" },
  { id: "photos", label: "Fotos" },
  { id: "news", label: "Noticias" },
  { id: "news-style", label: "Formato de News" },
];
const tabOfError = (key) => (key.startsWith("news") ? "about" : key.startsWith("collaborators") ? "companies" : key.startsWith("brand_logos") ? "logos" : "contact");
const SOCIAL = { instagram: "Instagram", vimeo: "Vimeo", linkedin: "LinkedIn", imdb: "IMDb" };

export const SiteSection = () => {
  const { content, saveSite, saveStates, reload } = useAdminContent();
  const initial = useMemo(() => ({ site: content.site, about: content.about }), [content.about, content.site]);
  const { draft, setDraft, status } = useSectionDraft({
    initial,
    debounceMs: 1800,
    onSave: (next) => saveSite({ site: next.site, about: next.about }),
    isValid: (next) => Object.keys(validateSite(next.site)).length === 0,
  });
  const errors = validateSite(draft.site);
  const updSite = (patch) => setDraft((d) => ({ ...d, site: { ...d.site, ...patch } }));
  const updI18n = (path, lang, v) => {
    setDraft((d) => ({ ...d, site: { ...d.site, [path]: { ...(d.site[path] || {}), [lang]: v } } }));
  };
  const updSocial = (k, v) =>
    setDraft((d) => ({ ...d, site: { ...d.site, social: { ...d.site.social, [k]: v } } }));

  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get("tab")) || TABS[0];
  const alerts = new Set(Object.keys(errors).map(tabOfError));
  const part = (ABOUT_TABS.find((t) => t.id === params.get("part")) || ABOUT_TABS[0]).id;
  const aboutPhotos = getAboutGalleryItems(draft.site);
  const news = draft.site.news || [];
  const partCounts = { photos: aboutPhotos.length, news: news.length };
  const contactPhotos = getContactPhotos(draft.site);

  return (
    <AdminSection
      title="Sitio"
      actions={
        <>
          <SaveStatus saveState={status === "idle" || status === "saved" ? saveStates.site : status} onReload={reload} />
          <Link to={tab.page} target="_blank" rel="noopener noreferrer" className={adminButtonCls("secondary")}>
            Ver página
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      }
      tabs={
        <AdminTabs
          active={tab.id}
          onChange={(id) => { setParams({ tab: id }, { replace: true }); window.scrollTo({ top: 0, behavior: "instant" }); }}
          tabs={TABS.map((t) => ({ ...t, alert: alerts.has(t.id) }))}
        />
      }
    >
      <AdminTabPanel id="identity" active={tab.id}>
        <AdminGroup>
          <Field label="Nombre">
            <input className={inputCls} value={draft.site.name || ""} onChange={(e) => updSite({ name: e.target.value })} />
          </Field>
          <ImageUrlField label="Logo blanco" value={draft.site.logo_white || ""} onChange={(url) => updSite({ logo_white: url })} assetType="site" previewFit="contain" />
          <I18nField label="Título" es={draft.site.title?.es} en={draft.site.title?.en} onChangeEs={(v) => updI18n("title", "es", v)} onChangeEn={(v) => updI18n("title", "en", v)} />
          <I18nField label="Ubicación" es={draft.site.location?.es} en={draft.site.location?.en} onChangeEs={(v) => updI18n("location", "es", v)} onChangeEn={(v) => updI18n("location", "en", v)} />
        </AdminGroup>
        <AdminGroup title="Pantalla de carga del inicio" hint="Lo que se ve al abrir la web mientras carga el reel. Tu cambio puede tardar hasta una hora en llegar a quien entra por primera vez.">
          <StyleCards testId="admin-intro-style" label="Pantalla de carga" options={INTRO_STYLES} value={getIntroStyle(draft.site.intro_style)} onChange={(intro_style) => updSite({ intro_style })} tryUrl={(id) => `/?intro=${id}`} />
        </AdminGroup>
      </AdminTabPanel>

      <AdminTabPanel id="about" active={tab.id}>
        <AdminSubTabs
          label="Apartados de Sobre mí"
          active={part}
          onChange={(id) => { setParams({ tab: "about", part: id }, { replace: true }); window.scrollTo({ top: 0, behavior: "instant" }); }}
          tabs={ABOUT_TABS.map((t) => ({ ...t, count: partCounts[t.id], alert: t.id === "news" && alerts.has("about") }))}
        />
        <AdminTabPanel id="text" active={part}>
          <AdminGroup>
            <I18nField multiline label="Sobre ti" es={draft.site.about_short?.es} en={draft.site.about_short?.en} onChangeEs={(v) => updI18n("about_short", "es", v)} onChangeEn={(v) => updI18n("about_short", "en", v)} />
            <LimitField testId="admin-about-lines" label="Cuánto texto se ve" value={toLimit(draft.site.about_lines)} options={LINE_OPTIONS} onChange={(about_lines) => updSite({ about_lines })} />
          </AdminGroup>
        </AdminTabPanel>
        <AdminTabPanel id="photos" active={part}>
          <AdminGroup>
            <AboutGalleryField
              items={aboutPhotos}
              projects={content.projects || []}
              onChange={(next) =>
                // about_image = primera foto, para que la foto única antigua siga en sincronía.
                updSite({ about_gallery: next, about_image: next.find((g) => g.url)?.url || "" })
              }
            />
          </AdminGroup>
        </AdminTabPanel>
        <AdminTabPanel id="news" active={part}>
          <AdminGroup>
            <NewsField items={news} projects={content.projects || []} onChange={(next) => updSite({ news: next })} errors={errors} />
          </AdminGroup>
        </AdminTabPanel>
        <AdminTabPanel id="news-style" active={part}>
          <AdminGroup>
            <StyleCards testId="admin-news-style" label="Formato de News" options={NEWS_STYLES} value={getNewsStyle(draft.site.news_style)} onChange={(news_style) => updSite({ news_style })} />
            <LimitField testId="admin-news-max" label="Cuántas noticias se ven" value={toLimit(draft.site.news_max, NEWS_MAX_DEFAULT)} options={[[0, "Todas"], ...[1, 2, 3, 4, 5, 6, 8, 10].map((n) => [n, `${n} y «Ver más»`])]} onChange={(news_max) => updSite({ news_max })} />
            {!isImageNews(draft.site.news_style) && <LimitField testId="admin-news-lines" label="Cuánto texto se ve en cada una" value={toLimit(draft.site.news_lines)} options={LINE_OPTIONS} onChange={(news_lines) => updSite({ news_lines })} />}
          </AdminGroup>
        </AdminTabPanel>
      </AdminTabPanel>

      <AdminTabPanel id="contact" active={tab.id}>
        <AdminGroup title="Textos y fotos">
          <I18nField label="Cita" es={draft.site.tagline?.es} en={draft.site.tagline?.en} onChangeEs={(v) => updI18n("tagline", "es", v)} onChangeEn={(v) => updI18n("tagline", "en", v)} />
          <I18nField label="Texto sobre el email" es={draft.site.contact_invite?.es} en={draft.site.contact_invite?.en} onChangeEs={(v) => updI18n("contact_invite", "es", v)} onChangeEn={(v) => updI18n("contact_invite", "en", v)} />
          <StillPickerField
            hint={`Panorámicas: se recortan por arriba y por abajo. Con varias, cada visita abre con la siguiente.${contactPhotos.length ? "" : " Ahora no hay ninguna: la web usa la foto de Portada del primer proyecto."}`}
            urls={contactPhotos}
            projects={content.projects || []}
            onChange={(urls) => updSite({ contact_image: urls[0] || "", contact_images: urls })}
          />
        </AdminGroup>
        <AdminGroup title="Datos">
          <ValidatedField label="Email" error={errors.email}>
            <input className={inputCls} value={draft.site.social?.email || ""} onChange={(e) => updSocial("email", e.target.value)} />
          </ValidatedField>
          <ValidatedField label="Teléfono" error={errors.phone}>
            <input className={inputCls} value={draft.site.social?.phone || ""} onChange={(e) => updSocial("phone", e.target.value)} />
          </ValidatedField>
          {Object.entries(SOCIAL).map(([key, label]) => (
            <Field key={key} label={label}>
              <input className={inputCls} placeholder="https://…" value={draft.site.social?.[key] || ""} onChange={(e) => updSocial(key, e.target.value)} />
            </Field>
          ))}
        </AdminGroup>
      </AdminTabPanel>

      <AdminTabPanel id="companies" active={tab.id}>
        <CollaboratorsField items={draft.site.collaborators || []} onChange={(next) => updSite({ collaborators: next })} errors={errors} />
      </AdminTabPanel>

      <AdminTabPanel id="logos" active={tab.id}>
        <div>
          <h2 className="mb-2 text-[15px] text-white">Aspecto de los enlaces externos</h2>
          <SiteLinkStyleField site={draft.site} projects={content.projects || []} onChange={(link_style) => updSite({ link_style })} />
        </div>
        <div>
          <h2 className="mb-2 text-[15px] text-white">Logos de cámaras, ópticas, película y plataformas</h2>
          <BrandLogosField items={draft.site.brand_logos || []} projects={content.projects || []} onChange={(next) => updSite({ brand_logos: next })} />
        </div>
      </AdminTabPanel>

      <AdminTabPanel id="seo" active={tab.id}>
        <AdminGroup title="Descripción en buscadores" hint="El texto que Google enseña bajo el nombre de la web. Mejor por debajo de 160 caracteres.">
          <ValidatedField label="Español" counter={(draft.site.meta_description?.es || "").length}>
            <textarea className={textareaCls} value={draft.site.meta_description?.es || ""} onChange={(e) => updI18n("meta_description", "es", e.target.value)} />
          </ValidatedField>
          <ValidatedField label="Inglés" counter={(draft.site.meta_description?.en || "").length}>
            <textarea className={textareaCls} value={draft.site.meta_description?.en || ""} onChange={(e) => updI18n("meta_description", "en", e.target.value)} />
          </ValidatedField>
        </AdminGroup>
      </AdminTabPanel>
    </AdminSection>
  );
};
