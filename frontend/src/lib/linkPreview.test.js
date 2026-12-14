const { findPreviewImage, isPrivateIp } = require('../../api/_linkPreview');

describe('findPreviewImage', () => {
  const base = new URL('https://revista.com/articulo/1');

  it('prefers og:image and resolves relative URLs and entities', () => {
    const html = '<meta name="twitter:image" content="https://x.com/t.png"><meta content="/img/a&amp;b.jpg" property="og:image">';
    expect(findPreviewImage(html, base)).toBe('https://revista.com/img/a&b.jpg');
  });

  it('falls back to twitter:image, then apple-touch-icon', () => {
    expect(findPreviewImage("<meta name='twitter:image' content='t.png'>", base)).toBe('https://revista.com/articulo/t.png');
    expect(findPreviewImage('<link rel="apple-touch-icon" href="/icon.png">', base)).toBe('https://revista.com/icon.png');
  });

  it('returns null when the page has no preview image', () => {
    expect(findPreviewImage('<title>Sin imagen</title>', base)).toBeNull();
  });
});

describe('isPrivateIp', () => {
  it.each(['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.0.10', '169.254.169.254', '::1', 'fd00::1', '::ffff:10.0.0.1'])(
    'blocks %s',
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );
  it.each(['8.8.8.8', '151.101.1.69', '2606:4700::1111'])('allows %s', (ip) => expect(isPrivateIp(ip)).toBe(false));
});
