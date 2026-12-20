import { useState } from "react";
import { Link } from "react-router-dom";
import { optimizeCloudinaryUrl } from "../lib/cloudinary";
import { NEWS_MAX_DEFAULT, getNews, getNewsStyle, isImageNews, toLimit } from "../lib/news";
import { T, tr } from "../lib/i18n";
import { ExpandableText } from "./ExpandableText";

/** Al artículo en otra pestaña o, si es de la propia web, a la ficha del proyecto. */
const NewsLink = ({ href, ...props }) =>
  href.startsWith("/") ? <Link to={href} {...props} /> : <a href={href} target="_blank" rel="noopener noreferrer" {...props} />;

const Photo = ({ item, ratio = "aspect-[16/9]" }) => {
  if (!item.image) return null;
  const frame = (
    <div className={`${ratio} overflow-hidden rounded-[0.375rem] bg-neutral-950 md:rounded-[0.5rem]`}>
      <img
        src={optimizeCloudinaryUrl(item.image, { width: 1400, quality: "good" })}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover brightness-[0.85] transition-[filter] duration-700 group-hover:brightness-100"
      />
    </div>
  );
  return item.href ? <NewsLink href={item.href} tabIndex={-1} aria-hidden="true" className="block">{frame}</NewsLink> : frame;
};

const Title = ({ item, className }) => (
  <h3 className={`text-pretty font-display font-light leading-[1.22] tracking-[-0.025em] text-neutral-200 transition-colors duration-300 group-hover:text-white ${className}`}>
    {item.href ? (
      <NewsLink href={item.href} className="outline-none focus-visible:underline focus-visible:underline-offset-4">
        {item.title}
        <span aria-hidden="true" className="whitespace-nowrap text-[0.7em] text-neutral-600 transition-colors duration-300 group-hover:text-white">&nbsp;{item.href.startsWith("/") ? "→" : "↗"}</span>
      </NewsLink>
    ) : item.title}
  </h3>
);

const Meta = ({ item, className = "" }) => {
  const text = [item.source, item.kind, item.year].filter(Boolean).join(" · ");
  return text ? <p className={`text-[11px] uppercase tracking-[0.18em] text-neutral-500 ${className}`}>{text}</p> : null;
};

const Text = ({ item, opts, className = "mt-4" }) => (
  <ExpandableText text={item.text} lines={opts.lines} lang={opts.lang} className={`max-w-[58ch] text-[15px] font-light text-neutral-400 ${className}`} />
);

/** Editorial: solo tipografía. Año, titular y, a la derecha, de dónde viene. */
const Rows = ({ news, opts }) => (
  <ul>
    {news.map((item, i) => (
      <li key={i} className="group grid grid-cols-1 gap-x-8 gap-y-2 border-t border-white/10 py-6 md:grid-cols-[3.5rem_minmax(0,1fr)_11rem] md:items-baseline md:py-7">
        <p className="hidden text-[13px] tabular-nums text-neutral-500 md:block">{item.year}</p>
        <div>
          <Title item={item} className="max-w-[34ch] text-[1.3rem] md:text-[1.5rem]" />
          <Text item={item} opts={opts} className="mt-3" />
        </div>
        <p className="text-[13px] leading-relaxed text-neutral-500 md:text-right">
          {item.source || item.kind}
          {item.year && <span className="md:hidden">{item.source || item.kind ? " · " : ""}{item.year}</span>}
        </p>
      </li>
    ))}
  </ul>
);

const Featured = ({ news: [first, ...rest], opts }) => (
  <>
    <article className="group">
      <Photo item={first} ratio="aspect-[16/10] md:aspect-[2.2/1]" />
      <div className={`grid grid-cols-1 gap-x-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] ${first.image ? "mt-6 md:mt-8" : ""}`}>
        <div>
          <Meta item={first} />
          <Title item={first} className="mt-3 max-w-[26ch] text-[1.6rem] md:text-[2.1rem]" />
        </div>
        <Text item={first} opts={opts} className="mt-4 md:mt-6" />
      </div>
    </article>
    {rest.length > 0 && <div className="mt-12 md:mt-16"><Rows news={rest} opts={opts} /></div>}
  </>
);

const Grid = ({ news, opts }) => (
  <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16">
    {news.map((item, i) => (
      <li key={i} className={`group ${item.image ? "" : "border-t border-white/10 pt-5"}`}>
        <Photo item={item} ratio="aspect-[3/2]" />
        <Meta item={item} className={item.image ? "mt-5" : ""} />
        <Title item={item} className="mt-3 text-[1.25rem]" />
        <Text item={item} opts={opts} className="mt-3" />
      </li>
    ))}
  </ul>
);

const PhotoRows = ({ news, opts }) => (
  <ul className="border-b border-white/10">
    {news.map((item, i) => (
      <li key={i} className="group grid grid-cols-1 gap-5 border-t border-white/10 py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-12 md:py-9 lg:gap-16">
        <Photo item={item} />
        <div className={item.image ? "" : "md:col-span-2"}>
          <Meta item={item} />
          <Title item={item} className="mt-3 max-w-[30ch] text-[1.375rem] md:mt-4 md:text-[1.75rem]" />
          <Text item={item} opts={opts} />
        </div>
      </li>
    ))}
  </ul>
);

/**
 * Mosaico editorial: parejas de la misma altura, ancha + estrecha y al revés. Si son impares,
 * la primera ocupa todo el ancho. Con `caption`, un pie de una línea; si no, solo la foto.
 */
const Mosaic = ({ news, caption }) => {
  const odd = news.length % 2;
  return (
    <ul className={`grid grid-cols-1 gap-x-3 md:grid-cols-12 md:gap-x-4 ${caption ? "gap-y-9 md:gap-y-12" : "gap-y-3 md:gap-y-4"}`}>
      {news.map((item, i) => {
        const full = odd && i === 0;
        const k = i - odd; // posición dentro de las parejas
        const wide = k % 4 === 0 || k % 4 === 3;
        const size = full ? "md:col-span-12" : wide ? "md:col-span-7" : "md:col-span-5";
        const frame = (
          <div className={`overflow-hidden bg-neutral-950 ${full ? "aspect-[3/2] md:aspect-[2.2/1]" : `aspect-[3/2] md:aspect-auto ${caption ? "md:h-[min(27vw,21rem)]" : "md:h-[min(30vw,24rem)]"}`}`}>
            <img
              src={optimizeCloudinaryUrl(item.image, { width: full ? 2000 : 1400, quality: "good" })}
              alt={caption ? "" : item.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[50%_35%] brightness-[0.88] transition-[filter,transform] duration-700 ease-out group-hover:scale-[1.015] group-hover:brightness-100 group-focus-visible:brightness-100"
            />
          </div>
        );
        const body = caption ? (
          <figure>
            {frame}
            <figcaption className="mt-3 flex items-baseline justify-between gap-6 text-[13px] leading-snug">
              <span className="text-pretty text-neutral-300 transition-colors duration-300 group-hover:text-white">{item.title}</span>
              <span className="shrink-0 tabular-nums text-neutral-500">{item.year || item.source}</span>
            </figcaption>
          </figure>
        ) : frame;
        const cls = "group block outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white";
        return (
          <li key={i} className={size}>
            {item.href ? <NewsLink href={item.href} className={cls}>{body}</NewsLink> : <div className="group">{body}</div>}
          </li>
        );
      })}
    </ul>
  );
};
const Captioned = (props) => <Mosaic {...props} caption />;

const LAYOUTS = { editorial: Rows, featured: Featured, grid: Grid, photos: PhotoRows, caption: Captioned, images: Mosaic };

/** Novedades de Dani y sus proyectos, en el formato elegido en el admin. */
export const NewsList = ({ site, projects, lang }) => {
  const [all, setAll] = useState(false);
  const style = getNewsStyle(site.news_style);
  const imagesOnly = isImageNews(style);
  const news = getNews(site, lang, projects).filter((item) => !imagesOnly || item.image);
  if (!news.length) return null;
  const Layout = LAYOUTS[style];
  const editorial = style === "editorial";
  const max = toLimit(site.news_max, NEWS_MAX_DEFAULT);
  const visible = all || !max ? news : news.slice(0, max);

  return (
    <section
      data-testid="about-news"
      data-style={style}
      className={`mx-auto mt-24 max-w-[76rem] md:mt-36 ${editorial ? "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,3.2fr)] md:gap-12" : ""}`}
    >
      <h2 className={editorial || imagesOnly ? `mb-6 text-[11px] uppercase tracking-[0.22em] text-neutral-500 ${editorial ? "md:mb-0 md:pt-8" : ""}` : "mb-8 font-display text-3xl font-light tracking-[-0.035em] text-white md:mb-10 md:text-4xl"}>
        {tr(T.about.news, lang)}
      </h2>
      <div>
        <Layout news={visible} opts={{ lang, lines: toLimit(site.news_lines) }} />
        {visible.length < news.length && (
          <button type="button" data-testid="about-news-more" onClick={() => setAll(true)} className="mt-8 border-b border-white/25 pb-1.5 text-[15px] text-neutral-200 transition-colors hover:border-white hover:text-white">
            {tr(T.about.moreNews, lang)}
          </button>
        )}
      </div>
    </section>
  );
};
