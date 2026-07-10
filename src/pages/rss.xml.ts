import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getConfiguredSiteUrl } from '../lib/siteUrl';
import { readData } from '../lib/readData';

export async function GET(context: APIContext) {
  const siteConfig = readData<any>('siteConfig.json', {});
  const siteUrl = getConfiguredSiteUrl(context.site);

  return rss({
    title: siteConfig.name || 'Caçamba Caxias do Sul',
    description: siteConfig.description || siteConfig.seo?.description || '',
    site: siteUrl,
    items: [],
    customData: '<language>pt-br</language>',
  });
}
