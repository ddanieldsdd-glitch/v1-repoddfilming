/**
 * Serverless function que gestiona el Open Graph para todos los proyectos.
 *
 * Flujo (mismo HTML para usuarios y crawlers, para no cachear una página
 * distinta según el User-Agent):
 *  - Rewrite en vercel.json envía /project/:slug, /about, etc. aquí
 *  - Se parte del index.html del SPA (copiado al build como api/_spa.html)
 *  - Se inyectan meta OG, JSON-LD y el bloque indexable (#seo-static-content)
 *  - React lo retira al arrancar. El HTML mínimo solo se usa si no hay shell del SPA
 */

const fs = require('fs');
const path = require('path');
const { getMergedContent, getPublishedProjects } = require('./_content');
const {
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
} = require('./_pageSeo');
const {
  isVideoUrl,
  parseVideoUrl,
  resolveProjectVideo,
  buildProjectVideoJsonLd,
  FALLBACK_UPLOAD_DATE,
  toIsoDuration,
  getVideoMeta,
} = require('./_videoSeo');

const OG_LOGO   = 'https://res.cloudinary.com/dsphxo7mx/image/upload/c_scale,w_700/q_auto,f_jpg/e_negate/c_pad,b_rgb:000000,w_1200,h_630,g_center/v1777731841/DD_BLANCO_l8xqal.png';

function buildOgLogoUrl(logoUrl) {
  if (!logoUrl || !logoUrl.includes('cloudinary.com')) return OG_LOGO;
  if (logoUrl.includes('w_1200,h_630')) return logoUrl;
  const asset = logoUrl.split('/upload/').pop();
  if (!asset) return OG_LOGO;
  return `https://res.cloudinary.com/dsphxo7mx/image/upload/c_scale,w_700/q_auto,f_jpg/e_negate/c_pad,b_rgb:000000,w_1200,h_630,g_center/${asset}`;
}

// ─── Base HTML (React SPA) cache ──────────────────────────────────────────────
// El shell se copia a api/_spa.html en el build. Pedir /index.html a producción
// falla: cleanUrls lo redirige (308) y el fetch interno a la propia web suele
// caer al HTML mínimo de crawlers.

let _baseHtml = null;
let _baseHtmlFetchedAt = 0;
const BASE_HTML_TTL = 20 * 60 * 1000; // 20 minutos

function isSpaShell(html) {
  return typeof html === 'string'
    && html.includes('id="root"')
    && html.includes('static/js');
}

function readSpaFromDisk() {
  const candidates = [
    path.join(__dirname, '_spa.html'),
    path.join(process.cwd(), 'api', '_spa.html'),
    path.join(process.cwd(), 'build', 'index.html'),
    path.join(__dirname, '..', 'build', 'index.html'),
  ];
  for (const file of candidates) {
    try {
      const html = fs.readFileSync(file, 'utf8');
      if (isSpaShell(html)) return html;
    } catch {
      // siguiente candidato
    }
  }
  return null;
}

async function fetchSpaHtml(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'og-injector/1.0' },
      redirect: 'follow',
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    const html = await r.text();
    return isSpaShell(html) ? html : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getBaseHtml() {
  const now = Date.now();
  if (_baseHtml && now - _baseHtmlFetchedAt < BASE_HTML_TTL) return _baseHtml;

  const fromDisk = readSpaFromDisk();
  if (fromDisk) {
    _baseHtml = fromDisk;
    _baseHtmlFetchedAt = now;
    return _baseHtml;
  }

  const urls = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}/` : null,
    `${BASE_URL}/`,
  ].filter(Boolean);

  for (const url of urls) {
    const html = await fetchSpaHtml(url);
    if (html) {
      _baseHtml = html;
      _baseHtmlFetchedAt = now;
      return _baseHtml;
    }
  }

  return _baseHtml;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Inserta transformaciones de Cloudinary en una URL de imagen para obtener
 * un recuadro de 1200×630 px óptimo para Open Graph.
 *
 * mode = 'pad'  → cartel de cine (portrait): añade franjas negras laterales.
 *                  Ideal para mantener la composición del cartel intacta.
 * mode = 'fill' → cover horizontal (landscape): recorte inteligente.
 */
function toOGImage(url, mode = 'pad') {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  // Evitar doble transformación
  if (url.includes('w_1200')) return url;
  const t = mode === 'fill'
    ? 'w_1200,h_630,c_fill,g_auto,q_auto,f_jpg'
    : 'w_1200,h_630,c_pad,b_rgb:000000,q_auto,f_jpg';
  return url.replace('/upload/', `/upload/${t}/`);
}

function buildVideoMetaTags(embedUrl) {
  if (!embedUrl) return '';
  return `
  <meta property="og:video" content="${embedUrl}" />
  <meta property="og:video:secure_url" content="${embedUrl}" />
  <meta property="og:video:type" content="text/html" />
  <meta property="og:video:width" content="1920" />
  <meta property="og:video:height" content="1080" />`;
}

/** iframe estático en HTML inicial: Google lo necesita para indexar la página como watch page. */
function buildVideoEmbedHtml(embedUrl, title) {
  if (!embedUrl) return '';
  return `<main id="video-watch-page" style="margin:0;padding:0;background:#000">
  <iframe src="${embedUrl}" title="${title}" width="960" height="540" style="width:100%;max-width:100%;aspect-ratio:16/9;border:0;display:block;min-height:360px" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>
</main>`;
}

function injectVideoEmbed(html, embedUrl, title) {
  if (!embedUrl) return html;
  const embed = buildVideoEmbedHtml(embedUrl, title);
  if (html.includes('<div id="root">')) {
    return html.replace('<div id="root">', `${embed}\n<div id="root">`);
  }
  return html.replace('</body>', `${embed}\n</body>`);
}

/**
 * Genera el bloque JSON-LD (VideoObject + WebPage) para una página de proyecto.
 * Aplica automáticamente a cualquier proyecto con preview_url o cover de vídeo.
 */
async function buildProjectJsonLd(project, url, lang) {
  const meta = await getVideoMeta(resolveProjectVideo(project));
  return buildProjectVideoJsonLd(project, url, undefined, meta, lang);
}

async function buildShowreelJsonLd(content, url, lang) {
  const video = parseVideoUrl(content.site?.showreel_url);
  const { title, description } = getShowreelMeta(content, lang);
  const thumb = video?.defaultThumbnail || buildOgLogoUrl(content.site?.logo_white);
  const videoNodeId = video ? `${url}#video` : undefined;

  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: lang,
      author: { '@id': 'https://ddanidiaz.com/#person' },
      mainEntity: videoNodeId ? { '@id': videoNodeId } : undefined,
    },
  ];

  if (video) {
    // Fecha real de subida y duración desde Vimeo (cacheado 24 h); si falla,
    // fecha fija para que uploadDate (obligatorio para Google) nunca falte.
    const meta = await getVideoMeta(video);
    graph.push({
      '@type': 'VideoObject',
      '@id': `${url}#video`,
      name: title,
      description,
      thumbnailUrl: thumb,
      uploadDate: meta?.upload_date || FALLBACK_UPLOAD_DATE,
      duration: toIsoDuration(meta?.duration),
      contentUrl: video.contentUrl,
      embedUrl: video.embedUrl,
      url,
      isPartOf: { '@id': `${url}#webpage` },
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, (_, v) => v === undefined ? undefined : v, 2);
}

function buildShowreelOG(content, lang) {
  const video = parseVideoUrl(content.site?.showreel_url);
  const meta = getShowreelMeta(content, lang);
  const title = esc(meta.title);
  const description = esc(meta.description);
  const image = video?.defaultThumbnail || buildOgLogoUrl(content.site?.logo_white);
  const url = pageUrl('/showreel', lang);
  return {
    title,
    description,
    image,
    url,
    ogType: video ? 'video.other' : 'website',
    imageAlt: title,
    embedUrl: video?.embedUrl || null,
  };
}

/**
 * Construye los datos OG de un proyecto.
 * Prioridad de imagen: cover (si no es vídeo) → poster (cartel) → logo blanco.
 */
function buildOGData(project, content, lang) {
  const meta = getProjectMeta(project, content, lang);
  const title = esc(meta.title);
  const description = esc(meta.description);

  let image = OG_LOGO;
  const cover = project.cover && String(project.cover).trim();
  if (cover && !isVideoUrl(cover)) {
    image = toOGImage(cover, 'fill');
  } else {
    const poster = project.poster && String(project.poster).trim();
    if (poster) {
      image = toOGImage(poster, 'pad');
    }
  }

  const url = pageUrl(`/project/${project.slug}`, lang);
  const video = resolveProjectVideo(project);

  return {
    title,
    description,
    image,
    url,
    ogType: video ? 'video.other' : 'article',
    imageAlt: title,
    embedUrl: video?.embedUrl || null,
  };
}

/** HTML estático para crawlers: OG tags + contenido rastreable + iframe de vídeo si aplica. */
function buildBotHTML(
  { title, description, image, url, ogType = 'article', imageAlt = title, embedUrl = null, bodyHtml = '', locale },
  jsonLd = '',
) {
  const favicon = `${BASE_URL}/favicon-light-32.png`;
  const mainContent = bodyHtml || buildVideoEmbedHtml(embedUrl, title);
  return `<!DOCTYPE html>
<html lang="${locale.lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#000000" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${url}" />
  ${locale.alternates}
  <link rel="icon" type="image/png" sizes="32x32" href="${favicon}" />
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
  <script type="application/ld+json">${locale.person}</script>
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="${locale.siteName}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${imageAlt}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="${locale.lang === 'en' ? 'en_US' : 'es_ES'}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@ddani_00" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="twitter:image:alt" content="${imageAlt}" />${buildVideoMetaTags(embedUrl)}
</head>
<body style="background:#000000;">
  ${mainContent}
  <noscript>Necesitas habilitar JavaScript para ver esta web.</noscript>
  <div id="root"></div>
</body>
</html>`;
}

/**
 * Inyecta meta tags OG de proyecto en el HTML real del SPA.
 * Elimina los meta tags genéricos del home y añade los del proyecto.
 */
function showreelPrefetchHead(content) {
  const raw = content?.site?.showreel_url || '';
  const match = String(raw).match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (!match) return '';
  // El póster es lo primero que se pinta en el hero: que empiece a bajar con el HTML.
  const poster = `https://vumbnail.com/${match[1]}.jpg`;
  return `
  <link rel="preload" href="${poster}" as="image" fetchpriority="high" />
  <link rel="preconnect" href="https://player.vimeo.com" />
  <link rel="preconnect" href="https://i.vimeocdn.com" />
  <link rel="preconnect" href="https://f.vimeocdn.com" />`;
}

function injectOGTags(html, { title, description, image, url, ogType = 'article', imageAlt = title, embedUrl = null, locale }, jsonLd = '', { bodyHtml = '', extraHead = '' } = {}) {
  // Reemplazos con función: los textos del admin pueden llevar "$&".
  let out = html.replace(/<html lang="\w+"/, () => `<html lang="${locale.lang}"`);

  // Reemplazar <title>
  out = out.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);

  // Eliminar meta tags OG/Twitter/description y canonical existentes
  out = out.replace(/<meta\s+(?:property="(?:og|twitter):[^"]*"|name="(?:twitter|description)[^"]*")[^>]*\/?>\s*/gi, '');
  out = out.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');

  // Eliminar JSON-LD existente del home para inyectar el del proyecto
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');

  // Inyectar antes de </head>
  const tags = `
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${url}" />
  ${locale.alternates}
  <meta name="description" content="${description}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="${locale.siteName}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${imageAlt}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="${locale.lang === 'en' ? 'en_US' : 'es_ES'}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@ddani_00" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="twitter:image:alt" content="${imageAlt}" />${buildVideoMetaTags(embedUrl)}
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
  <script type="application/ld+json">${locale.person}</script>${extraHead}`;

  out = out.replace('</head>', () => `${tags}\n</head>`);
  if (bodyHtml && out.includes('<div id="root">')) {
    out = out.replace('<div id="root">', () => `${bodyHtml}\n<div id="root">`);
  } else if (!bodyHtml) {
    out = injectVideoEmbed(out, embedUrl, title);
  }
  return out;
}

// El navegador siempre revalida (tras un deploy el HTML apunta a JS nuevo);
// la CDN de Vercel lo cachea y se purga en cada despliegue.
const HTML_CACHE_CONTROL = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

/**
 * Shell del SPA para rutas sin SEO propio. /admin → 200; cualquier otra
 * (URL inexistente, proyecto o categoría desconocidos) → 404 + noindex y sin
 * el canonical a "/" del index.html, que Google leía como duplicado del home.
 */
async function serveSpaShell(res, pathname = '') {
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const baseHtml = await getBaseHtml();
  if (!baseHtml) return res.redirect(302, '/');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (isAdmin) {
    res.setHeader('Cache-Control', HTML_CACHE_CONTROL);
    return res.status(200).send(baseHtml);
  }
  const html = baseHtml
    .replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '')
    .replace(/<meta\s+name="robots"[^>]*\/?>\s*/gi, '')
    .replace('</head>', '  <meta name="robots" content="noindex" />\n</head>');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', HTML_CACHE_CONTROL);
  return res.status(404).send(html);
}

/** Pantalla de carga elegida en el admin: index.html la lee antes de que arranque la web. */
function withIntroStyle(html, content) {
  const style = ['logo', 'curtain', 'none'].includes(content?.site?.intro_style) ? content.site.intro_style : 'logo';
  const date = new Date(content?.site_updated_at || content?.updated_at || 0);
  const at = Number.isNaN(date.getTime()) ? '' : date.toISOString();
  return html.replace(/<html lang="\w+"/, (tag) => `${tag} data-intro="${style}" data-intro-at="${at}"`);
}

async function serveSeoPage(req, res, { ogData, jsonLd, pathname, content, lang }) {
  const bodyHtml = buildStaticBodyHtml(pathname, content, '', lang);
  ogData.locale = {
    lang,
    alternates: buildAlternateLinks(pathname),
    siteName: esc(fill(lang, 'site_name', content)),
    person: buildPersonJsonLd(content, lang),
  };
  const extraHead = pathname === '/' ? showreelPrefetchHead(content) : '';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'index, follow');

  const baseHtml = await getBaseHtml();
  if (baseHtml) {
    res.setHeader('Cache-Control', HTML_CACHE_CONTROL);
    const html = injectOGTags(baseHtml, ogData, jsonLd, { bodyHtml, extraHead });
    return res.status(200).send(pathname === '/' ? withIntroStyle(html, content) : html);
  }

  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).send(buildBotHTML({ ...ogData, bodyHtml }, jsonLd));
}

// ─── Handler ──────────────────────────────────────────────────────────────────

module.exports = async (req, res) => {
  // Vercel preserva el path original en req.url cuando reescribe a una función
  const { URL: NodeURL } = require('url');
  const parsed = new NodeURL(req.url, 'http://localhost');
  const { lang, path: pathname } = splitLocale(parsed.pathname);

  // fetchSpaHtml pide "/" a la propia web: no volver a entrar en bucle.
  if (req.headers['user-agent'] === 'og-injector/1.0') {
    return res.status(404).end();
  }

  const content = await getMergedContent();

  if (pathname === '/showreel') {
    const ogData = buildShowreelOG(content, lang);
    const jsonLd = await buildShowreelJsonLd(content, pageUrl('/showreel', lang), lang);
    return serveSeoPage(req, res, { ogData, jsonLd, pathname, content, lang });
  }

  const staticSeo = getPageSeoData(pathname, content, lang);
  if (staticSeo) {
    const jsonLd = buildStaticPageJsonLd(pathname, content, lang);
    return serveSeoPage(req, res, { ogData: staticSeo, jsonLd, pathname, content, lang });
  }

  const projectMatch = pathname.match(/^\/project\/([^/?#]+)/);
  if (!projectMatch) {
    return serveSpaShell(res, parsed.pathname);
  }

  const slug = decodeURIComponent(projectMatch[1]);
  const project = getPublishedProjects(content).find((p) => p.slug === slug);

  // Proyecto no encontrado → devolver el SPA para que React muestre su 404
  if (!project) {
    return serveSpaShell(res, parsed.pathname);
  }

  const ogData = buildOGData(project, content, lang);
  const jsonLd = await buildProjectJsonLd(project, pageUrl(`/project/${project.slug}`, lang), lang);
  return serveSeoPage(req, res, { ogData, jsonLd, pathname, content, lang });
};
