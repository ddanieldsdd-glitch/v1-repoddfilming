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
const defaultContent = require('../src/data/content.json');
const { getMergedContent, getPublishedProjects } = require('./_content');
const { getPageSeoData, buildStaticBodyHtml, buildStaticPageJsonLd } = require('./_pageSeo');
const {
  isVideoUrl,
  parseVideoUrl,
  resolveProjectVideo,
  buildProjectVideoJsonLd,
  FALLBACK_UPLOAD_DATE,
  toIsoDuration,
  getVideoMeta,
} = require('./_videoSeo');

const BASE_URL = 'https://ddanidiaz.com';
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

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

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
async function buildProjectJsonLd(project, pageUrl) {
  const meta = await getVideoMeta(resolveProjectVideo(project));
  return buildProjectVideoJsonLd(project, pageUrl, undefined, meta);
}

async function buildShowreelJsonLd(content, pageUrl) {
  const video = parseVideoUrl(content.site?.showreel_url);
  const title = 'Showreel — Dani Díaz';
  const description =
    content.site?.meta_description?.es
    || defaultContent.site?.meta_description?.es
    || 'Showreel de Dani Díaz, Director de Fotografía.';
  const thumb = video?.defaultThumbnail || buildOgLogoUrl(content.site?.logo_white);
  const videoNodeId = video ? `${pageUrl}#video` : undefined;

  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: title,
      description,
      inLanguage: ['es', 'en'],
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
      '@id': `${pageUrl}#video`,
      name: title,
      description,
      thumbnailUrl: thumb,
      uploadDate: meta?.upload_date || FALLBACK_UPLOAD_DATE,
      duration: toIsoDuration(meta?.duration),
      contentUrl: video.contentUrl,
      embedUrl: video.embedUrl,
      url: pageUrl,
      isPartOf: { '@id': `${pageUrl}#webpage` },
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, (_, v) => v === undefined ? undefined : v, 2);
}

function buildShowreelOG(content) {
  const video = parseVideoUrl(content.site?.showreel_url);
  const title = esc('Showreel — Dani Díaz');
  const description = esc(
    content.site?.meta_description?.es
    || defaultContent.site?.meta_description?.es
    || 'Showreel de Dani Díaz, Director de Fotografía.',
  );
  const image = video?.defaultThumbnail || buildOgLogoUrl(content.site?.logo_white);
  const url = `${BASE_URL}/showreel`;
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
function buildOGData(project) {
  const title       = esc(`${project.title} — Dani Díaz`);
  const description = esc(
    project.synopsis?.es || project.synopsis?.en || 'Proyecto cinematográfico de Dani Díaz, Director de Fotografía.'
  );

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

  const url = `${BASE_URL}/project/${project.slug}`;
  const video = resolveProjectVideo(project);

  return {
    title,
    description,
    image,
    url,
    ogType: video ? 'video.other' : 'article',
    imageAlt: esc(`${project.title} — Dani Díaz`),
    embedUrl: video?.embedUrl || null,
  };
}

/** HTML estático para crawlers: OG tags + contenido rastreable + iframe de vídeo si aplica. */
function buildBotHTML(
  { title, description, image, url, ogType = 'article', imageAlt = title, embedUrl = null, bodyHtml = '' },
  jsonLd = '',
) {
  const favicon = `${BASE_URL}/favicon-light-32.png`;
  const mainContent = bodyHtml || buildVideoEmbedHtml(embedUrl, title);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#000000" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${url}" />
  <link rel="icon" type="image/png" sizes="32x32" href="${favicon}" />
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="Dani Díaz — Director de Fotografía" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${imageAlt}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="es_ES" />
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

function injectOGTags(html, { title, description, image, url, ogType = 'article', imageAlt = title, embedUrl = null }, jsonLd = '', { bodyHtml = '', extraHead = '' } = {}) {
  let out = html;

  // Reemplazar <title>
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);

  // Eliminar meta tags OG/Twitter/description y canonical existentes
  out = out.replace(/<meta\s+(?:property="(?:og|twitter):[^"]*"|name="(?:twitter|description)[^"]*")[^>]*\/?>\s*/gi, '');
  out = out.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');

  // Eliminar JSON-LD existente del home para inyectar el del proyecto
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');

  // Inyectar antes de </head>
  const tags = `
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${url}" />
  <meta name="description" content="${description}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="Dani Díaz — Director de Fotografía" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${imageAlt}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="es_ES" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@ddani_00" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="twitter:image:alt" content="${imageAlt}" />${buildVideoMetaTags(embedUrl)}
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}${extraHead}`;

  out = out.replace('</head>', `${tags}\n</head>`);
  if (bodyHtml && out.includes('<div id="root">')) {
    out = out.replace('<div id="root">', `${bodyHtml}\n<div id="root">`);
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
  return html.replace('<html lang="es"', `<html lang="es" data-intro="${style}" data-intro-at="${at}"`);
}

async function serveSeoPage(req, res, { ogData, jsonLd, pathname, content }) {
  const bodyHtml = buildStaticBodyHtml(pathname, content);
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
  const pathname = parsed.pathname;

  // fetchSpaHtml pide "/" a la propia web: no volver a entrar en bucle.
  if (req.headers['user-agent'] === 'og-injector/1.0') {
    return res.status(404).end();
  }

  const content = await getMergedContent();

  if (pathname === '/showreel') {
    const ogData = buildShowreelOG(content);
    const jsonLd = await buildShowreelJsonLd(content, `${BASE_URL}/showreel`);
    return serveSeoPage(req, res, { ogData, jsonLd, pathname, content });
  }

  const staticSeo = getPageSeoData(pathname, content);
  if (staticSeo) {
    const jsonLd = buildStaticPageJsonLd(pathname, content);
    return serveSeoPage(req, res, { ogData: staticSeo, jsonLd, pathname, content });
  }

  const projectMatch = pathname.match(/^\/project\/([^/?#]+)/);
  if (!projectMatch) {
    return serveSpaShell(res, pathname);
  }

  const slug = decodeURIComponent(projectMatch[1]);
  const project = getPublishedProjects(content).find((p) => p.slug === slug);

  // Proyecto no encontrado → devolver el SPA para que React muestre su 404
  if (!project) {
    return serveSpaShell(res, pathname);
  }

  const ogData = buildOGData(project);
  const jsonLd = await buildProjectJsonLd(project, `${BASE_URL}/project/${project.slug}`);
  return serveSeoPage(req, res, { ogData, jsonLd, pathname, content });
};
