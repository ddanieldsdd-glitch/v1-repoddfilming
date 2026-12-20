const { findArticleInfo, findPreviewImage, isPrivateIp } = require('../../api/_linkPreview');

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

describe('findArticleInfo', () => {
  const base = new URL('https://www.revista.com/articulo/1');

  it('reads headline, outlet and year, decoding entities', () => {
    const html =
      '<meta property="og:title" content=" &#8216;Origami&#8217;, mejor  corto"><meta property="og:site_name" content="Los Fugaz"><meta property="article:published_time" content="2025-09-23T13:39:32+01:00">';
    expect(findArticleInfo(html, base)).toEqual({ title: '‘Origami’, mejor corto', source: 'Los Fugaz', year: '2025' });
  });

  it('falls back to the page title and the host name', () => {
    expect(findArticleInfo('<title>Hola &amp; adiós</title>', base)).toEqual({ title: 'Hola & adiós', source: 'revista.com', year: '' });
  });
});

describe('isPrivateIp', () => {
  it.each(['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.0.10', '169.254.169.254', '::1', 'fd00::1', '::ffff:10.0.0.1'])(
    'blocks %s',
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );
  it.each(['8.8.8.8', '151.101.1.69', '2606:4700::1111'])('allows %s', (ip) => expect(isPrivateIp(ip)).toBe(false));
});
