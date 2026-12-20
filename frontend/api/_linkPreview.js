/**
 * Miniatura de una web externa (prensa, festival…) para los enlaces de un proyecto.
 *
 * Lee la página, toma su imagen de vista previa (og:image / twitter:image) y la
 * copia a Cloudinary: así la web pública solo sirve imágenes de nuestro CDN
 * (CSP intacta) y la miniatura no se rompe si la otra web cambia.
 */
const crypto = require('crypto');
const dns = require('dns').promises;
const net = require('net');
const { CLOUDINARY_CLOUD_NAME, signParams } = require('./_cloudinaryUpload');

const FETCH_TIMEOUT_MS = 6000;
const MAX_HTML_BYTES = 1_500_000;

function fail(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  return err;
}

/** IPs privadas, loopback, link-local… (evita usar el servidor para sondear redes internas). */
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith('::ffff:')) return isPrivateIp(v6.slice(7));
  return v6 === '::1' || v6 === '::' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80');
}

async function assertPublicUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    throw fail('URL no válida');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw fail('La URL debe empezar por https://');
  if (url.username || url.password) throw fail('URL no válida');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw fail('URL no permitida');
  const addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => []);
  if (!addresses.length) throw fail('No se encuentra esa web');
  if (addresses.some((a) => isPrivateIp(a.address))) throw fail('URL no permitida');
  return url;
}

/** Descarga el HTML siguiendo redirecciones a mano para validar cada salto. */
async function fetchHtml(startUrl) {
  let url = startUrl;
  for (let hop = 0; hop < 4; hop += 1) {
    await assertPublicUrl(url.href);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(url.href, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LinkPreviewBot/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
    } catch {
      throw fail('No se pudo abrir esa web', 502);
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = new URL(res.headers.get('location'), url);
      continue;
    }
    if (!res.ok) throw fail(`La web respondió ${res.status}`, 502);
    if (!/html/i.test(res.headers.get('content-type') || '')) throw fail('Esa URL no es una página web', 422);
    const reader = res.body.getReader();
    const chunks = [];
    let size = 0;
    while (size < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    reader.cancel().catch(() => {});
    return { html: Buffer.concat(chunks).toString('utf8'), finalUrl: url };
  }
  throw fail('Demasiadas redirecciones', 502);
}

function decodeEntities(str) {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (m, hex, n) => {
      const code = parseInt(n, hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    });
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? '') : '';
}

/** Titular, medio y año de un artículo, para la sección de prensa. Lo que falte queda vacío. */
function findArticleInfo(html, baseUrl) {
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const meta = (...keys) => {
    for (const key of keys) {
      const tag = metas.find((t) => (attr(t, 'property') || attr(t, 'name')).toLowerCase() === key);
      const content = tag && attr(tag, 'content').replace(/\s+/g, ' ').trim();
      if (content) return content;
    }
    return '';
  };
  const titleTag = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '';
  return {
    title: (meta('og:title', 'twitter:title') || decodeEntities(titleTag).replace(/\s+/g, ' ').trim()).slice(0, 200),
    source: (meta('og:site_name') || new URL(baseUrl).hostname.replace(/^www\./, '')).slice(0, 80),
    year: (meta('article:published_time', 'date').match(/\b(?:19|20)\d{2}\b/) || [''])[0],
  };
}

/** og:image → twitter:image → apple-touch-icon, resuelta como URL absoluta. */
function findPreviewImage(html, baseUrl) {
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const wanted = ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'];
  for (const key of wanted) {
    const tag = metas.find((t) => (attr(t, 'property') || attr(t, 'name')).toLowerCase() === key);
    const content = tag && attr(tag, 'content');
    if (content) {
      try {
        return new URL(content, baseUrl).href;
      } catch {
        // siguiente candidato
      }
    }
  }
  const icon = (html.match(/<link\b[^>]*rel\s*=\s*["']apple-touch-icon[^>]*>/i) || [])[0];
  const href = icon && attr(icon, 'href');
  if (href) {
    try {
      return new URL(href, baseUrl).href;
    } catch {
      return null;
    }
  }
  return null;
}

const THUMB = 'c_fill,g_auto,w_640,h_360,q_auto:good,f_jpg';
const ARTICLE = 'c_limit,w_1600,h_1600,q_auto:good,f_jpg';

/** Sube la imagen remota a Cloudinary (firma de servidor). */
async function copyToCloudinary(imageUrl, folder, transformation = THUMB) {
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiKey || !apiSecret) throw fail('Cloudinary no está configurado en el servidor', 500);

  await assertPublicUrl(imageUrl);
  const timestamp = Math.round(Date.now() / 1000);
  const params = {
    allowed_formats: 'jpg,jpeg,png,webp,avif,gif',
    folder,
    public_id: crypto.createHash('sha1').update(imageUrl).digest('hex').slice(0, 16),
    timestamp,
    transformation,
  };
  const body = new URLSearchParams({ ...params, file: imageUrl, api_key: apiKey, signature: signParams(params, apiSecret) });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw fail(data?.error?.message ? `Cloudinary: ${data.error.message}` : 'No se pudo guardar la imagen', 502);
  }
  return data.secure_url;
}

/** URL de la web → URL de Cloudinary con su miniatura. */
async function createLinkPreview({ url, folder }) {
  const start = await assertPublicUrl(url);
  const { html, finalUrl } = await fetchHtml(start);
  const image = findPreviewImage(html, finalUrl);
  if (!image) throw fail('Esa web no tiene imagen de vista previa. Sube una a mano.', 404);
  return copyToCloudinary(image, folder);
}

/** URL de un artículo → { title, source, year, image }. Sin foto (o si no se puede copiar), image = ''. */
async function createArticlePreview({ url, folder }) {
  const start = await assertPublicUrl(url);
  const { html, finalUrl } = await fetchHtml(start);
  const remote = findPreviewImage(html, finalUrl);
  const image = remote ? await copyToCloudinary(remote, folder, ARTICLE).catch(() => '') : '';
  return { ...findArticleInfo(html, finalUrl), image };
}

module.exports = { createArticlePreview, createLinkPreview, findArticleInfo, findPreviewImage, isPrivateIp };
