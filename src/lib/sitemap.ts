import { getCollection } from 'astro:content';
import { getConfiguredSiteUrl } from './siteUrl';
import { postUrl } from './blogRoutes';
import { authorUrl, getAuthorSlug, type AuthorProfile } from './authors';
import { getNeighborhoodPages, getNeighborhoodPagesConfig } from './neighborhoodPages';
import { isPostPublic } from './postVisibility';
import { readData } from './readData';

type SitemapUrl = {
  loc: string;
  lastmod?: Date;
  changefreq?: string;
  priority?: string;
};

type ServiceItem = {
  slug?: string;
  enabled?: boolean;
};

type ServicesData = {
  services?: {
    items?: ServiceItem[];
  };
};

const staticRoutes: SitemapUrl[] = [
  { loc: '/', changefreq: 'weekly', priority: '1.0' },
  { loc: '/servicos/', changefreq: 'monthly', priority: '0.8' },
  { loc: '/onde-atendemos/', changefreq: 'monthly', priority: '0.8' },
  { loc: '/sobre/', changefreq: 'monthly', priority: '0.7' },
  { loc: '/contato/', changefreq: 'monthly', priority: '0.7' },
  { loc: '/blog/', changefreq: 'weekly', priority: '0.8' },
  { loc: '/privacidade/', changefreq: 'yearly', priority: '0.3' },
  { loc: '/termos/', changefreq: 'yearly', priority: '0.3' },
];

export { getConfiguredSiteUrl };

export function getSitemapSiteUrl(fallback?: string | URL | null, requestUrl?: URL) {
  const requestOrigin = requestUrl?.origin || '';
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestOrigin)) {
    return requestOrigin.replace(/\/+$/, '');
  }

  return getConfiguredSiteUrl(fallback);
}

export function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDate(date: Date) {
  return date.toISOString().split('T')[0];
}

export async function getSitemapUrls(siteUrl: string): Promise<SitemapUrl[]> {
  const urls = staticRoutes.map((item) => ({
    ...item,
    loc: `${siteUrl}${item.loc}`,
  }));

  const posts = await getCollection('blog', ({ data }) => isPostPublic(data));
  urls.push(...posts.map((post) => ({
    loc: `${siteUrl}${postUrl(post.id)}/`,
    lastmod: post.data.updatedDate || post.data.pubDate,
    changefreq: 'monthly',
    priority: '0.7',
  })));

  const authorsData = readData<AuthorProfile[]>('authors.json', []);
  const authors = Array.isArray(authorsData) ? authorsData : [];
  urls.push(...authors
    .filter((author) => getAuthorSlug(author))
    .map((author) => ({
      loc: `${siteUrl}${authorUrl(author)}`,
      changefreq: 'monthly',
      priority: '0.5',
    })));

  const servicesData = readData<ServicesData>('servicos.json', {});
  const serviceItems = Array.isArray(servicesData.services?.items) ? servicesData.services.items : [];
  urls.push(...serviceItems
    .filter((service) => service.enabled !== false && service.slug)
    .map((service) => ({
      loc: `${siteUrl}/${String(service.slug).replace(/^\/+|\/+$/g, '')}/`,
      changefreq: 'monthly',
      priority: '0.8',
    })));

  const neighborhoodConfig = getNeighborhoodPagesConfig();
  if (neighborhoodConfig.enabled) {
    urls.push(...getNeighborhoodPages().map((page) => ({
      loc: `${siteUrl}${page.url}`,
      changefreq: 'monthly',
      priority: '0.7',
    })));
  }

  return Array.from(new Map(urls.map((url) => [url.loc, url])).values());
}

export function renderSitemapUrlset(urls: SitemapUrl[]) {
  const entries = urls.map((url) => {
    const lastmod = url.lastmod ? `\n    <lastmod>${formatDate(url.lastmod)}</lastmod>` : '';
    const changefreq = url.changefreq ? `\n    <changefreq>${url.changefreq}</changefreq>` : '';
    const priority = url.priority ? `\n    <priority>${url.priority}</priority>` : '';

    return `  <url>
    <loc>${escapeXml(url.loc)}</loc>${lastmod}${changefreq}${priority}
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`;
}
