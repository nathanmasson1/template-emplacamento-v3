import type { APIContext } from 'astro';
import { getSitemapSiteUrl, getSitemapUrls, renderSitemapUrlset } from '../lib/sitemap';

export async function GET(context: APIContext) {
  const siteUrl = getSitemapSiteUrl(context.site, context.url);
  const urls = await getSitemapUrls(siteUrl);

  return new Response(renderSitemapUrlset(urls), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
