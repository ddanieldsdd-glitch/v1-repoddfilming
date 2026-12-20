/**
 * POST /api/link-preview (reescrito aquí en vercel.json): miniatura de una web
 * externa para los enlaces de prensa/festivales de un proyecto. Solo admin.
 * Con `article: true` devuelve además titular, medio y año (prensa de «Sobre mí»).
 *
 * La antigua subida por servidor (deprecada en favor de /api/upload-sign)
 * sigue respondiendo 410 si se llama sin action.
 */
const { requireAdmin } = require('./_auth');
const applyCors = require('./_cors');
const { resolveUploadFolder } = require('./_uploadPaths');
const { createArticlePreview, createLinkPreview } = require('./_linkPreview');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).end('Method Not Allowed');
  }

  const isLinkPreview = req.query?.action === 'link-preview';
  if (!(await requireAdmin(req, res, { requireJson: isLinkPreview }))) return;

  if (!isLinkPreview) {
    return res.status(410).json({
      ok: false,
      message: 'Usa la subida directa (upload-sign). Actualiza la página.',
    });
  }

  try {
    const { url, projectSlug, article } = req.body || {};
    if (article) {
      const info = await createArticlePreview({ url, folder: resolveUploadFolder({ assetType: 'site' }) });
      return res.status(200).json({ ok: true, ...info });
    }
    const folder = resolveUploadFolder({ projectSlug, assetType: 'links' });
    const image = await createLinkPreview({ url, folder });
    return res.status(200).json({ ok: true, image });
  } catch (err) {
    if (!err.expose) console.error('[link-preview]', err?.message || err);
    return res.status(err.status || 500).json({
      ok: false,
      message: err.expose || err.code === 'INVALID_SLUG' ? err.message : 'No se pudo obtener la imagen',
    });
  }
};
