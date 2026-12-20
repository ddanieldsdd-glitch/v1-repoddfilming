/**
 * Metadatos y HTML estático por ruta para crawlers (og.js).
 * Espejo server-side de src/lib/seo.js — CommonJS para las funciones Vercel.
 */

const defaultContent = require('../src/data/content.json');
const SEO = require('../src/data/seo.json');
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

/** Textos del HTML estático en cada idioma. */
const UI = {
  es: {
    home: 'Inicio', work: 'Obra', about: 'Sobre mí', contact: 'Contacto', allWork: 'Toda la obra', nav: 'Navegación principal', sections: 'Secciones',
    press: 'Prensa y festivales', type: 'Tipo', year: 'Año', director: 'Dirección', company: 'Productora', dop: 'Dirección de fotografía',
    camera: 'Cámara', lenses: 'Ópticas', ratio: 'Relación de aspecto', film: 'Película', emulsion: 'Emulsión', recording: 'Grabación', iso: 'ISO base', capture: 'Captura', team: 'Equipo',
    links: { press: 'Prensa', festival: 'Festival', other: 'Enlace' },
    roles: {
      director: 'Dirección', producer: 'Producción', production_company: 'Productora', dop: 'Dirección de fotografía',
      first_ac: '1er ayte. de cámara', second_ac: '2º ayte. de cámara', gaffer: 'Jefe de eléctricos', key_grip: 'Maquinista',
      art: 'Dirección de arte', editor: 'Montaje', colorist: 'Color', sound: 'Sonido', location: 'Localización',
    },
  },
  en: {
    home: 'Home', work: 'Work', about: 'About', contact: 'Contact', allWork: 'All work', nav: 'Main navigation', sections: 'Sections',
    press: 'Press & festivals', type: 'Type', year: 'Year', director: 'Director', company: 'Production company', dop: 'Cinematographer',
    camera: 'Camera', lenses: 'Lenses', ratio: 'Aspect ratio', film: 'Film', emulsion: 'Film stock', recording: 'Recording', iso: 'Base ISO', capture: 'Capture', team: 'Crew',
    links: { press: 'Press', festival: 'Festival', other: 'Link' },
    roles: {
      director: 'Director', producer: 'Producer', production_company: 'Production company', dop: 'Cinematographer',
      first_ac: '1st AC', second_ac: '2nd AC', gaffer: 'Gaffer', key_grip: 'Key grip',
      art: 'Art direction', editor: 'Editor', colorist: 'Colour', sound: 'Sound', location: 'Location',
    },
  },
};

/** "/en/about" → { lang: 'en', path: '/about' }. Igual que src/lib/locale.js. */
function splitLocale(pathname) {
  return /^\/en(\/|$)/.test(pathname)
    ? { lang: 'en', path: pathname.slice(3) || '/' }
    : { lang: 'es', path: pathname || '/' };
}
const localizedPath = (path, lang) => (lang === 'en' ? `/en${path === '/' ? '' : path}` : path);
const pageUrl = (path, lang = 'es') => `${BASE_URL}${localizedPath(path, lang)}`;

/** <link hreflang> que unen las dos versiones de una página. */
const buildAlternateLinks = (path) =>
  [['es', 'es'], ['en', 'en'], ['x-default', 'es']]
    .map(([code, lang]) => `<link rel="alternate" hreflang="${code}" href="${esc(pageUrl(path, lang))}" />`)
    .join('\n  ');

/** Rellena una plantilla de data/seo.json (las mismas que usa src/lib/seo.js). */
function fill(lang, key, content, vars = {}) {
  const values = {
    name: content?.site?.name || 'Dani Díaz',
    job: tr(content?.site?.title, lang).trim() || SEO[lang].job,
    ...vars,
  };
  return SEO[lang][key].replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
}

function toDescription(text, max = 300) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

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

function getSiteDescription(content, lang = 'es') {
  return tr(content?.site?.meta_description, lang) || tr(defaultContent.site?.meta_description, lang);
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

function siteSections(lang) {
  const t = UI[lang];
  return [
    { name: t.work, url: pageUrl('/work', lang) },
    { name: 'Showreel', url: pageUrl('/showreel', lang) },
    { name: t.about, url: pageUrl('/about', lang) },
    { name: t.contact, url: pageUrl('/contact', lang) },
  ];
}

/** Ficha profesional: quién es, a qué se dedica, dónde y sus perfiles. Va en todas las páginas. */
function buildPersonJsonLd(content, lang = 'es') {
  const site = content?.site || {};
  const en = lang === 'en';
  const profiles = ['instagram', 'vimeo', 'linkedin', 'imdb']
    .map((k) => String(site.social?.[k] || '').trim())
    .filter((u) => /^https?:\/\//i.test(u));
  const graph = [
    {
      '@type': 'Person',
      '@id': `${BASE_URL}/#person`,
      name: site.name || 'Dani Díaz',
      alternateName: 'Dani Díaz Sánchez',
      jobTitle: en ? ['Cinematographer', 'Director of Photography', 'DOP'] : ['Director de Fotografía', 'DOP'],
      description: getSiteDescription(content, lang),
      image: 'https://res.cloudinary.com/dsphxo7mx/image/upload/v1777731173/7ae19329-a9ee-4ad6-85d3-b2b784c25d7f_bigjxi.jpg',
      url: `${BASE_URL}/`,
      email: site.social?.email || undefined,
      workLocation: [
        { '@type': 'City', name: en ? 'Seville' : 'Sevilla' },
        { '@type': 'City', name: 'Barcelona' },
      ],
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: 'ESCAC — Escola Superior de Cinema i Audiovisuals de Catalunya',
        url: 'https://www.escac.es',
      },
      award: 'Premio FUGAZ — Mejor Cortometraje Breve (Origami, 2024)',
      knowsAbout: en
        ? ['Cinematography', 'Fiction', 'Documentary', 'Music videos', 'Commercials', '16mm film', '35mm film']
        : ['Dirección de fotografía', 'Ficción', 'Documental', 'Videoclip', 'Publicidad', 'Cine en 16 mm', 'Cine en 35 mm'],
      sameAs: profiles.length ? profiles : undefined,
    },
    {
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
      name: fill(lang, 'site_name', content),
      url: `${BASE_URL}/`,
      inLanguage: ['es', 'en'],
      author: { '@id': `${BASE_URL}/#person` },
    },
  ];
  return safeJson({ '@context': 'https://schema.org', '@graph': graph });
}

/** Los textos vienen del admin: un "</script>" dentro no debe cerrar la etiqueta. */
const safeJson = (data) => JSON.stringify(data, null, 2).replace(/</g, '\\u003c');

function buildStaticPageJsonLd(pathname, content, lang = 'es') {
  const meta = getPageMeta(pathname, content, lang);
  if (!meta) return '';
  const graph = [
    {
      '@type': pathname === '/about' ? 'ProfilePage' : 'WebPage',
      '@id': `${meta.url}#webpage`,
      url: meta.url,
      name: meta.title,
      description: meta.description,
      inLanguage: lang,
      author: { '@id': `${BASE_URL}/#person` },
      isPartOf: { '@id': `${BASE_URL}/#website` },
      mainEntity: pathname === '/about' ? { '@id': `${BASE_URL}/#person` } : undefined,
    },
  ];

  if (pathname === '/') {
    const list = (type, items) => items.map((item, i) => ({ '@type': type, position: i + 1, name: item.name, url: item.url }));
    graph.push({
      '@type': 'ItemList',
      '@id': `${meta.url}#navigation`,
      name: UI[lang].sections,
      itemListElement: list('SiteNavigationElement', siteSections(lang)),
    });
    graph.push({
      '@type': 'ItemList',
      '@id': `${meta.url}#projects`,
      name: UI[lang].work,
      itemListElement: list('ListItem', getPublishedProjects(content).map((p) => ({ name: p.title, url: pageUrl(`/project/${p.slug}`, lang) }))),
    });
  }

  return safeJson({ '@context': 'https://schema.org', '@graph': graph });
}

/** Metadatos sin escapar (JSON-LD, etc.). `pathname` va sin el prefijo de idioma. */
function getPageMeta(pathname, content, lang = 'es') {
  const f = (key, vars) => fill(lang, key, content, vars);
  const page = (title, description) => ({
    title,
    description,
    url: pageUrl(pathname, lang),
    image: getHomeShareImage(content),
    ogType: 'website',
    imageAlt: f('logo_alt'),
  });

  if (pathname === '/') return page(f('home'), getSiteDescription(content, lang));
  if (pathname === '/about') return page(f('about'), toDescription(tr(content?.site?.about_short, lang)) || getSiteDescription(content, lang));
  if (pathname === '/contact') return page(f('contact'), f('contact_desc'));
  if (pathname === '/work') return page(f('work'), f('work_desc'));

  const catMatch = pathname.match(/^\/work\/([^/]+)$/);
  if (catMatch) {
    const published = getPublishedProjects(content);
    const cat = getActiveCategories(published).find((c) => c.id === catMatch[1]);
    // Categoría inexistente o vacía → sin SEO propio (og.js responde 404).
    if (!cat) return null;
    const list = published.filter((p) => p.category === cat.id).map((p) => p.title).join(', ');
    return page(f('category', { category: cat[lang] }), f('category_desc', { category: cat[lang], list }));
  }

  return null;
}

/** Título y descripción de un proyecto, sin escapar. */
function getProjectMeta(project, content, lang = 'es') {
  const type = tr(project.type, lang).trim();
  return {
    title: fill(lang, type ? 'project' : 'project_untyped', content, { title: project.title, type }),
    description: toDescription(tr(project.synopsis, lang)) || fill(lang, 'project_desc', content, { title: project.title }),
  };
}

/** Título y descripción del showreel, sin escapar. */
const getShowreelMeta = (content, lang = 'es') => ({
  title: fill(lang, 'showreel', content),
  description: fill(lang, 'showreel_desc', content),
});

/** Datos OG escapados listos para inyectar en HTML. */
function getPageSeoData(pathname, content, lang = 'es') {
  const meta = getPageMeta(pathname, content, lang);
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

/** Menú y enlace a la misma página en el otro idioma. */
function buildSiteNavHtml(pathname, lang) {
  const t = UI[lang];
  const link = (path, label) => `<a href="${pageUrl(path, lang)}">${label}</a>`;
  const other = lang === 'en' ? 'es' : 'en';
  return `<nav aria-label="${t.nav}" style="margin-top:2rem;font-size:14px;line-height:2">
  ${[link('/', t.home), link('/work', t.work), link('/showreel', 'Showreel'), link('/about', t.about), link('/contact', t.contact)].join(' ·\n  ')} ·
  <a href="${esc(pageUrl(pathname, other))}" hreflang="${other}" lang="${other}">${other === 'en' ? 'English' : 'Español'}</a>
</nav>`;
}

/** iframe del vídeo principal: lo primero que ve Google en una página de visualización. */
function buildWatchIframe(embedUrl, title) {
  if (!embedUrl) return '';
  return `<iframe src="${esc(embedUrl)}" title="${esc(title)}" width="960" height="540" style="width:100%;max-width:100%;aspect-ratio:16/9;border:0;display:block;min-height:360px;margin:1rem 0 1.5rem" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
}

const creditRole = (c, lang) => (c?.role === 'other' && tr(c.label, lang)) || UI[lang].roles[c?.role] || UI[lang].team;

/** Prensa y festivales del proyecto: enlaces externos rastreables. */
function buildProjectLinksHtml(project, site, lang) {
  const own = Array.isArray(project?.links) ? project.links : [];
  // Noticias de «Sobre mí» vinculadas a este proyecto (igual que getProjectLinks en la web).
  const key = (url) => String(url || '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
  const seen = new Set(own.map((l) => key(l?.url)));
  const linked = (Array.isArray(site?.news) ? site.news : [])
    .filter((n) => n?.project_slug && n.project_slug === project?.slug && tr(n.title) && !seen.has(key(n.url)))
    .map((n) => ({ type: ['award', 'festival'].includes(n.kind) ? 'festival' : 'press', label: n.source || tr(n.title, lang), url: n.url }));
  const links = [...own, ...linked].filter(
    (l) => String(l?.label || '').trim() && /^https?:\/\//i.test(String(l?.url || '').trim()),
  );
  if (!links.length) return '';
  const items = links
    .map(
      (l) =>
        `<li>${esc(UI[lang].links[l.type] || UI[lang].links.other)}: <a href="${esc(l.url.trim())}" rel="noopener" style="color:#fff">${esc(l.label.trim())}</a></li>`,
    )
    .join('');
  return `<h2>${esc(UI[lang].press)}</h2>\n  <ul>${items}</ul>`;
}

function buildStaticBodyHtml(pathname, content, embedHtml = '', lang = 'es') {
  const name = content?.site?.name || 'Dani Díaz';
  const nav = buildSiteNavHtml(pathname, lang);
  const t = UI[lang];
  const f = (key, vars) => esc(fill(lang, key, content, vars));

  if (pathname === '/') {
    const projects = getPublishedProjects(content)
      .map(
        (p) =>
          `<li><a href="${pageUrl(`/project/${esc(p.slug)}`, lang)}">${esc(p.title)}</a></li>`,
      )
      .join('\n');
    return `<main id="seo-static-content">
  <h1>${f('home')}</h1>
  <p>${esc(getSiteDescription(content, lang))}</p>
  ${nav}
  <h2>${t.work}</h2>
  <ul>${projects}</ul>
</main>`;
  }

  if (pathname === '/about') {
    const paragraphs = String(tr(content.site?.about_short || defaultContent.site.about_short, lang))
      .split('\n')
      .filter(Boolean)
      .map((p) => `<p>${esc(p)}</p>`)
      .join('\n');
    const news = (content.site?.news || defaultContent.site.news || [])
      .filter((n) => tr(n?.title))
      .map((n) => {
        const title = /^https?:\/\//i.test(n.url || '')
          ? `<a href="${esc(n.url)}" rel="noopener" style="color:#fff">${esc(tr(n.title, lang))}</a>`
          : esc(tr(n.title, lang));
        return `<li>${title}${n.source ? ` — ${esc(n.source)}` : ''}${tr(n.text) ? `<p>${esc(tr(n.text, lang))}</p>` : ''}</li>`;
      })
      .join('');
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${f('about')}</h1>
  ${paragraphs}
  ${news ? `<h2>News</h2>\n  <ul>${news}</ul>` : ''}
  ${nav}
</main>`;
  }

  if (pathname === '/contact') {
    const email = content.site?.social?.email || 'ddfilming@gmail.com';
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${f('contact')}</h1>
  <p>${f('contact_desc')}</p>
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
    const cat = catMatch && getActiveCategories(published).find((c) => c.id === catMatch[1]);
    const list = filtered.map((p) => p.title).join(', ');
    const heading = cat ? f('category', { category: cat[lang] }) : f('work');
    const intro = cat ? f('category_desc', { category: cat[lang], list }) : f('work_desc');
    const items = filtered
      .map(
        (p) =>
          `<li><a href="${pageUrl(`/project/${esc(p.slug)}`, lang)}" style="color:#fff">${esc(p.title)}</a></li>`,
      )
      .join('\n');
    // Enlaces entre /work y cada categoría: cada página tiene su propio sitio en la estructura.
    const catLinks = getActiveCategories(published)
      .filter((c) => c.id !== catMatch?.[1])
      .map((c) => `<a href="${pageUrl(`/work/${c.id}`, lang)}" style="color:#fff">${esc(c[lang])}</a>`)
      .join(' · ');
    return `<main id="seo-static-content" style="max-width:720px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${heading}</h1>
  <p>${intro}</p>
  <ul>${items}</ul>
  ${catLinks ? `<p>${catMatch ? `<a href="${pageUrl('/work', lang)}" style="color:#fff">${t.allWork}</a> · ` : ''}${catLinks}</p>` : ''}
  ${nav}
</main>`;
  }

  const projectMatch = pathname.match(/^\/project\/([^/?#]+)/);
  if (projectMatch) {
    const project = getPublishedProjects(content).find((p) => p.slug === projectMatch[1]);
    if (!project) return '';
    const synopsis = tr(project.synopsis, lang);
    const video = resolveProjectVideo(project);
    const videoBlock = video ? buildWatchIframe(video.embedUrl, project.title) : embedHtml;
    const tech = project.technical || {};
    const usesFilm = tech.medium === 'film' || tech.medium === 'mixed';
    const emulsions = usesFilm ? (tech.emulsions || []).map((e) => String(e || '').trim()).filter(Boolean) : [];
    const facts = [
      project.type && `${t.type}: ${esc(tr(project.type, lang).trim())}`,
      project.year && `${t.year}: ${esc(project.year)}`,
      project.director && `${t.director}: ${esc(project.director)}`,
      project.production_company && `${t.company}: ${esc(project.production_company)}`,
      `${t.dop}: ${esc(name)}`,
      ...(Array.isArray(project.credits) ? project.credits : [])
        .filter((c) => String(c?.name || '').trim())
        .map((c) => `${esc(creditRole(c, lang))}: ${esc(c.name.trim())}`),
      tech.camera && `${t.camera}: ${esc(tech.camera)}`,
      tech.lenses && `${t.lenses}: ${esc(tech.lenses)}`,
      tech.aspect_ratio && `${t.ratio}: ${esc(tech.aspect_ratio)}`,
      usesFilm && tech.gauge && `${t.film}: ${esc(tech.gauge)}`,
      emulsions.length && `${t.emulsion}: ${esc(emulsions.join(', '))}`,
      tech.medium !== 'film' && (tech.recording || tech.log) &&
        `${t.recording}: ${esc([tech.recording, tech.log].map((x) => String(x || '').trim()).filter(Boolean).join(' · '))}`,
      tech.medium !== 'film' && tech.iso && `${t.iso}: ${esc(tech.iso)}`,
      !tech.camera && project.format && `${t.capture}: ${esc(tr(project.format, lang))}`,
    ].filter(Boolean);
    return `<main id="seo-static-content" style="max-width:960px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${esc(getProjectMeta(project, content, lang).title)}</h1>
  ${videoBlock}
  <p>${esc(synopsis)}</p>
  <ul>${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
  ${buildProjectLinksHtml(project, content?.site, lang)}
  ${nav}
</main>`;
  }

  if (pathname === '/showreel') {
    return `<main id="seo-static-content" style="max-width:960px;margin:2rem auto;padding:0 1.5rem;color:#fff;font-family:system-ui,sans-serif">
  <h1>${f('showreel')}</h1>
  ${buildWatchIframe(parseVideoUrl(content?.site?.showreel_url)?.embedUrl, `Showreel — ${name}`) || embedHtml}
  <p>${esc(getSiteDescription(content, lang))}</p>
  ${nav}
</main>`;
  }

  return '';
}

module.exports = {
  BASE_URL,
  esc,
  splitLocale,
  pageUrl,
  fill,
  buildAlternateLinks,
  buildPersonJsonLd,
  getPageSeoData,
  getProjectMeta,
  getShowreelMeta,
  buildStaticBodyHtml,
  buildStaticPageJsonLd,
  getPublishedProjects,
};
