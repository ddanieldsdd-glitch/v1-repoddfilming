/**
 * Metadatos y HTML estático por ruta para crawlers (og.js).
 * Espejo server-side de src/lib/seo.js — CommonJS para las funciones Vercel.
 */

const defaultContent = require('../src/data/content.json');
const { getPublishedProjects } = require('./_content');
const { resolveProjectVideo, parseVideoUrl } = require('./_videoSeo');

const BASE_URL = 'https://ddanidiaz.com';
const OG_LOGO =
  'https://res.cloudinary.com/dsphxo7mx/image/upload/c_scale,w_700/q_auto,f_jpg/e_negate/c_pad,b_rgb:000000,w_1200,h_630,g_center/v1777731841/DD_BLANCO_l8xqal.png';

const CATEGORIES = [
  { id: 'fiction', es: 'Ficción', en: 'Fiction' },
  { id: 'documentary', es: 'Documental', en: 'Documentary' },
  { id: 'commercial', es: 'Publicidad', en: 'Commercials' },
  { id: 'music-video', es: 'Videoclips', en: 'Music Videos' },
];

const T = {
  work: { title: { es: 'Obra seleccionada', en: 'Selected work' } },
  about: { title: { es: 'Sobre mí', en: 'About' } },
  contact: {
    title: { es: 'Contacto', en: 'Contact' },
    intro: {
      es: 'Para nuevos proyectos, colaboraciones o referencias técnicas.',
      en: 'For new projects, collaborations or technical references.',
    },
  },
  hero: { showreel: { es: 'Showreel', en: 'Showreel' } },
};

function tr(obj, lang = 'es') {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.es || obj.en || '';
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isVideoUrl(url) {
  return /vimeo\.com|youtube\.com|youtu\.be/i.test(String(url || ''));
}

function buildOgLogoUrl(logoUrl) {
  if (!logoUrl || !logoUrl.includes('cloudinary.com')) return OG_LOGO;
  if (logoUrl.includes('w_1200,h_630')) return logoUrl;
  const asset = logoUrl.split('/upload/').pop();
  if (!asset) return OG_LOGO;
  return `https://res.cloudinary.com/dsphxo7mx/image/upload/c_scale,w_700/q_auto,f_jpg/e_negate/c_pad,b_rgb:000000,w_1200,h_630,g_center/${asset}`;
}

function toOGImage(url, mode = 'pad') {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  if (url.includes('w_1200')) return url;
  const t =
    mode === 'fill'
      ? 'w_1200,h_630,c_fill,g_auto,q_auto,f_jpg'
      : 'w_1200,h_630,c_pad,b_rgb:000000,q_auto,f_jpg';
  return url.replace('/upload/', `/upload/${t}/`);
}

function getActiveCategories(projects = []) {
  return CATEGORIES.filter((c) =>
    projects.some((p) => p.category === c.id && p.published !== false),
  );
}

function getSiteDescription(content) {
  return (
    content?.site?.meta_description?.es
    || defaultContent.site?.meta_description?.es
    || ''
  );
}

function getSiteTitle(content) {
  const name = content?.site?.name || 'Dani Díaz';
  const title = content?.site?.title?.es || defaultContent.site?.title?.es || 'Director de Fotografía';
  return `${name} — ${title}`;
}

function getHomeShareImage(content) {
  const logo = content?.site?.logo_white;
  if (logo?.includes('cloudinary')) return buildOgLogoUrl(logo);
  return OG_LOGO;
}

function getProjectShareImage(project) {
  if (!project) return OG_LOGO;
  const cover = project.cover && String(project.cover).trim();
  if (cover && !isVideoUrl(cover)) return toOGImage(cover, 'fill');
  const poster = project.poster && String(project.poster).trim();
  if (poster) return toOGImage(poster, 'pad');
  return OG_LOGO;
}

function siteSections() {
  return [
    { name: 'Obra', url: `${BASE_URL}/work` },
    { name: 'Showreel', url: `${BASE_URL}/showreel` },
    { name: 'Sobre mí', url: `${BASE_URL}/about` },
    { name: 'Contacto', url: `${BASE_URL}/contact` },
  ];
}

function buildStaticPageJsonLd(pathname, content) {
  const meta = getPageMeta(pathname, content);
  if (!meta) return '';
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${meta.url}#webpage`,
      url: meta.url,
      name: meta.title,
      description: meta.description,
      inLanguage: 'es',
      author: { '@id': 'https://ddanidiaz.com/#person' },
      isPartOf: { '@id': 'https://ddanidiaz.com/#website' },
    },
  ];

  if (pathname === '/') {
    const sections = siteSections();
    const projects = getPublishedProjects(content).map((p) => ({
      name: p.title,
      url: `${BASE_URL}/project/${p.slug}`,
    }));
    graph.push({
      '@type': 'ItemList',
      '@id': `${BASE_URL}/#navigation`,
      name: 'Secciones',
      itemListElement: sections.map((item, index) => ({
        '@type': 'SiteNavigationElement',
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    });
    graph.push({
      '@type': 'ItemList',
      '@id': `${BASE_URL}/#projects`,
      name: 'Obra',
      itemListElement: projects.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

/** Metadatos sin escapar (JSON-LD, etc.). */
function getPageMeta(pathname, content) {
  const name = content?.site?.name || 'Dani Díaz';
  const siteDesc = getSiteDescription(content);

  if (pathname === '/') {
    return {
      title: getSiteTitle(content),
      description: siteDesc,
      url: `${BASE_URL}/`,
      image: getHomeShareImage(content),
      ogType: 'website',
      imageAlt: 'Logotipo DD de Dani Díaz, Director de Fotografía',
    };
  }

  if (pathname === '/about') {
    return {
      title: `Sobre mí — ${name}`,
      description: siteDesc,
      url: `${BASE_URL}/about`,
      image: getHomeShareImage(content),
      ogType: 'website',
      imageAlt: 'Logotipo DD de Dani Díaz, Director de Fotografía',
    };
  }

  if (pathname === '/contact') {
    return {
      title: `Contacto — ${name}`,
      description: tr(T.contact.intro),
      url: `${BASE_URL}/contact`,
      image: getHomeShareImage(content),
      ogType: 'website',
      imageAlt: 'Logotipo DD de Dani Díaz, Director de Fotografía',
    };
  }

  if (pathname === '/work') {
    return {
      title: `Obra — ${name}`,
      description: `Obra seleccionada de ${name}, Director de Fotografía. Ficción, documental, publicidad y videoclips.`,
      url: `${BASE_URL}/work`,
      image: getHomeShareImage(content),
      ogType: 'website',
      imageAlt: 'Logotipo DD de Dani Díaz, Director de Fotografía',
    };
  }

  const catMatch = pathname.match(/^\/work\/([^/]+)$/);
  if (catMatch) {
    const published = getPublishedProjects(content);
    const cat = getActiveCategories(published).find((c) => c.id === catMatch[1]);
    // Categoría inexistente o vacía → sin SEO propio (og.js responde 404).
    if (!cat) return null;
    const titles = published.filter((p) => p.category === cat.id).map((p) => p.title);
    return {
      title: `${cat.es} — ${name}`,
      description: `${cat.es} con dirección de fotografía de ${name}: ${titles.join(', ')}.`,
      url: `${BASE_URL}/work/${cat.id}`,
      image: getHomeShareImage(content),
      ogType: 'website',
      imageAlt: 'Logotipo DD de Dani Díaz, Director de Fotografía',
    };
  }

  return null;
}

/** Datos OG escapados listos para inyectar en HTML. */
function getPageSeoData(pathname, content) {
  const meta = getPageMeta(pathname, content);
  if (!meta) return null;
  return {
    title: esc(meta.title),
    description: esc(meta.description),
    image: meta.image,
    url: meta.url,
    ogType: meta.ogType,
    imageAlt: esc(meta.imageAlt),
    embedUrl: null,
  };
}

function buildSiteNavHtml() {
  return `<nav aria-label="Navegación principal" style="margin-top:2rem;font-size:14px;line-height:2">
  <a href="${BASE_URL}/">Inicio</a> ·
  <a href="${BASE_URL}/work">Obra</a> ·
  <a href="${BASE_URL}/showreel">Showreel</a> ·
  <a href="${BASE_URL}/about">Sobre mí</a> ·
  <a href="${BASE_URL}/contact">Contacto</a>
</nav>`;
}

/** iframe del vídeo principal: lo primero que ve Google en una página de visualización. */
function buildWatchIframe(embedUrl, title) {
  if (!embedUrl) return '';
  return `<iframe src="${esc(embedUrl)}" title="${esc(title)}" width="960" height="540" style="width:100%;max-width:100%;aspect-ratio:16/9;border:0;display:block;min-height:360px;margin:1rem 0 1.5rem" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
}

const CREDIT_ROLE_ES = {
  director: 'Dirección', producer: 'Producción', production_company: 'Productora', dop: 'Dirección de fotografía',
  first_ac: '1er ayte. de cámara', second_ac: '2º ayte. de cámara', gaffer: 'Jefe de eléctricos', key_grip: 'Maquinista',
  art: 'Dirección de arte', editor: 'Montaje', colorist: 'Color', sound: 'Sonido', location: 'Localización',
};
const creditRoleEs = (c) => (c?.role === 'other' ? tr(c.label) || 'Equipo' : CREDIT_ROLE_ES[c?.role] || 'Equipo');

const LINK_TYPE_ES = { press: 'Prensa', festival: 'Festival', other: 'Enlace' };

/** Prensa y festivales del proyecto: enlaces externos rastreables. */
function buildProjectLinksHtml(project, site) {
  const own = Array.isArray(project?.links) ? project.links : [];
  // Noticias de «Sobre mí» vinculadas a este proyecto (igual que getProjectLinks en la web).
  const key = (url) => String(url || '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
  const seen = new Set(own.map((l) => key(l?.url)));
  const linked = (Array.isArray(site?.news) ? site.news : [])
    .filter((n) => n?.project_slug && n.project_slug === project?.slug && tr(n.title) && !seen.has(key(n.url)))
    .map((n) => ({ type: ['award', 'festival'].includes(n.kind) ? 'festival' : 'press', label: n.source || tr(n.title), url: n.url }));
  const links = [...own, ...linked].filter(
    (l) => String(l?.label || '').trim() && /^https?:\/\//i.test(String(l?.url || '').trim()),
  );
  if (!links.length) return '';
  const items = links
    .map(
      (l) =>
        `<li>${esc(LINK_TYPE_ES[l.type] || LINK_TYPE_ES.other)}: <a href="${esc(l.url.trim())}" rel="noopener" style="color:#fff">${esc(l.label.trim())}</a></li>`,
    )
    .join('');
  return `<h2>Prensa y festivales</h2>\n  <ul>${items}</ul>`;
}

function buildStaticBodyHtml(pathname, content, embedHtml = '') {
  const name = content?.site?.name || 'Dani Díaz';
  const nav = buildSiteNavHtml();

  if (pathname === '/') {
    const projects = getPublishedProjects(content)
      .map(
        (p) =>
          `<li><a href="${BASE_URL}/project/${esc(p.slug)}">${esc(p.title)}</a></li>`,
      )
      .join('\n');
    return `<main id="seo-static-content">
  <h1>${esc(getSiteTitle(content))}</h1>
  <p>${esc(getSiteDescription(content))}</p>
  ${nav}
  <h2>Obra</h2>
  <ul>${projects}</ul>
</main>`;
  }

  if (pathname === '/about') {
    const paragraphs = String(tr(content.site?.about_short || defaultContent.site.about_short))
      .split('\n')
      .filter(Boolean)
      .map((p) => `<p>${esc(p)}</p>`)
      .join('\n');
    const news = (content.site?.news || defaultContent.site.news || [])
      .filter((n) => tr(n?.title))
      .map((n) => {
        const title = /^https?:\/\//i.test(n.url || '')
          ? `<a href="${esc(n.url)}" rel="noopener" style="color:#fff">${esc(tr(n.title))}</a>`
          : esc(tr(n.title));
        return `<li>${title}${n.source ? ` — ${esc(n.source)}` : ''}${tr(n.text) ? `<p>${esc(tr(n.text))}</p>` : ''}</li>`;
      })
      .join('');
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${esc(tr(T.about.title))} — ${esc(name)}</h1>
  ${paragraphs}
  ${news ? `<h2>News</h2>\n  <ul>${news}</ul>` : ''}
  ${nav}
</main>`;
  }

  if (pathname === '/contact') {
    const email = content.site?.social?.email || 'ddfilming@gmail.com';
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${esc(tr(T.contact.title))} — ${esc(name)}</h1>
  <p>${esc(tr(T.contact.intro))}</p>
  <p><a href="mailto:${esc(email)}" style="color:#fff">${esc(email)}</a></p>
  ${nav}
</main>`;
  }

  if (pathname === '/work' || pathname.startsWith('/work/')) {
    const catMatch = pathname.match(/^\/work\/([^/]+)/);
    const published = getPublishedProjects(content);
    const filtered = catMatch
      ? published.filter((p) => p.category === catMatch[1])
      : published;
    const heading = catMatch
      ? getActiveCategories(published).find((c) => c.id === catMatch[1])?.es || tr(T.work.title)
      : tr(T.work.title);
    const items = filtered
      .map(
        (p) =>
          `<li><a href="${BASE_URL}/project/${esc(p.slug)}" style="color:#fff">${esc(p.title)}</a></li>`,
      )
      .join('\n');
    const intro = catMatch
      ? `${esc(heading)} con dirección de fotografía de ${esc(name)}.`
      : `Proyectos de ${esc(name)}, Director de Fotografía.`;
    // Enlaces entre /work y cada categoría: cada página tiene su propio sitio en la estructura.
    const catLinks = getActiveCategories(published)
      .filter((c) => c.id !== catMatch?.[1])
      .map((c) => `<a href="${BASE_URL}/work/${c.id}" style="color:#fff">${esc(c.es)}</a>`)
      .join(' · ');
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${esc(heading)} — ${esc(name)}</h1>
  <p>${intro}</p>
  <ul>${items}</ul>
  ${catLinks ? `<p>${catMatch ? `<a href="${BASE_URL}/work" style="color:#fff">Toda la obra</a> · ` : ''}${catLinks}</p>` : ''}
  ${nav}
</main>`;
  }

  const projectMatch = pathname.match(/^\/project\/([^/?#]+)/);
  if (projectMatch) {
    const project = getPublishedProjects(content).find((p) => p.slug === projectMatch[1]);
    if (!project) return '';
    const synopsis = project.synopsis?.es || project.synopsis?.en || '';
    const video = resolveProjectVideo(project);
    const videoBlock = video ? buildWatchIframe(video.embedUrl, project.title) : embedHtml;
    const t = project.technical || {};
    const usesFilm = t.medium === 'film' || t.medium === 'mixed';
    const emulsions = usesFilm ? (t.emulsions || []).map((e) => String(e || '').trim()).filter(Boolean) : [];
    const facts = [
      project.type && `Tipo: ${esc(tr(project.type))}`,
      project.year && `Año: ${esc(project.year)}`,
      project.director && `Dirección: ${esc(project.director)}`,
      project.production_company && `Productora: ${esc(project.production_company)}`,
      `Dirección de fotografía: ${esc(name)}`,
      ...(Array.isArray(project.credits) ? project.credits : [])
        .filter((c) => String(c?.name || '').trim())
        .map((c) => `${esc(creditRoleEs(c))}: ${esc(c.name.trim())}`),
      t.camera && `Cámara: ${esc(t.camera)}`,
      t.lenses && `Ópticas: ${esc(t.lenses)}`,
      t.aspect_ratio && `Relación de aspecto: ${esc(t.aspect_ratio)}`,
      usesFilm && t.gauge && `Película: ${esc(t.gauge)}`,
      emulsions.length && `Emulsión: ${esc(emulsions.join(', '))}`,
      t.medium !== 'film' && (t.recording || t.log) &&
        `Grabación: ${esc([t.recording, t.log].map((x) => String(x || '').trim()).filter(Boolean).join(' · '))}`,
      t.medium !== 'film' && t.iso && `ISO base: ${esc(t.iso)}`,
      !t.camera && project.format && `Captura: ${esc(tr(project.format))}`,
    ].filter(Boolean);
    return `<main id="seo-static-content" style="max-width:960px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${esc(project.title)} — ${esc(name)}</h1>
  ${videoBlock}
  <p>${esc(synopsis)}</p>
  <ul>${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
  ${buildProjectLinksHtml(project, content?.site)}
  ${nav}
</main>`;
  }

  if (pathname === '/showreel') {
    return `<main id="seo-static-content" style="max-width:960px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>Showreel — ${esc(name)}</h1>
  ${buildWatchIframe(parseVideoUrl(content?.site?.showreel_url)?.embedUrl, `Showreel — ${name}`) || embedHtml}
  <p>${esc(getSiteDescription(content))}</p>
  ${nav}
</main>`;
  }

  return '';
}

module.exports = {
  BASE_URL,
  getPageSeoData,
  buildStaticBodyHtml,
  buildStaticPageJsonLd,
  getPublishedProjects,
};
