import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { readData } from '../lib/readData';
import { getConfiguredSiteUrl, buildSiteUrl } from '../lib/siteUrl';
import { isPostPublic } from '../lib/postVisibility';
import { getNeighborhoodPages, getNeighborhoodPagesConfig } from '../lib/neighborhoodPages';

function cleanText(value: unknown) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function markdownLink(label: string, href: string) {
  const safeLabel = cleanText(label).replace(/[[\]]/g, '');
  return `- [${safeLabel}](${href})`;
}

export async function GET(context: APIContext) {
  const site = readData<any>('siteConfig.json', {});
  const home = readData<any>('home.json', {});
  const servicosPage = readData<any>('servicos.json', {});
  const ondeAtendemos = readData<any>('ondeAtendemos.json', {});
  const siteUrl = getConfiguredSiteUrl(context.site);
  const siteName = cleanText(site.name) || 'Placas RP';
  const description =
    cleanText(site.description) ||
    cleanText(home.seo?.description) ||
    'Site institucional sobre emplacamento Mercosul e placas veiculares em Ribeirão Preto.';

  const services = Array.isArray(servicosPage.services?.items)
    ? servicosPage.services.items.filter((service: any) => service.enabled !== false && service.slug)
    : [];

  const neighborhoodPagesEnabled = getNeighborhoodPagesConfig().enabled;
  const neighborhoodPages = neighborhoodPagesEnabled ? getNeighborhoodPages() : [];

  const posts = (await getCollection('blog', ({ data }) => isPostPublic(data)))
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime())
    .slice(0, 12);

  const lines = [
    `# ${siteName}`,
    '',
    description,
    '',
    '## Páginas principais',
    '',
    markdownLink('Home', buildSiteUrl('/', siteUrl)),
    markdownLink('Serviços', buildSiteUrl('/servicos/', siteUrl)),
    markdownLink('Onde atendemos', buildSiteUrl('/onde-atendemos/', siteUrl)),
    markdownLink('Sobre', buildSiteUrl('/sobre/', siteUrl)),
    markdownLink('Contato', buildSiteUrl('/contato/', siteUrl)),
    markdownLink('Blog', buildSiteUrl('/blog/', siteUrl)),
    '',
  ];

  if (services.length > 0) {
    lines.push('## Serviços', '');
    services.forEach((service: any) => {
      lines.push(markdownLink(service.title || service.slug, buildSiteUrl(`/${service.slug}/`, siteUrl)));
    });
    lines.push('');
  }

  if (neighborhoodPages.length > 0) {
    lines.push('## Bairros atendidos', '');
    neighborhoodPages.slice(0, 30).forEach((page) => {
      lines.push(markdownLink(page.name, buildSiteUrl(page.url, siteUrl)));
    });
    lines.push('');
  } else if (Array.isArray(ondeAtendemos.areas?.items) && ondeAtendemos.areas.items.length > 0) {
    lines.push('## Áreas atendidas', '');
    ondeAtendemos.areas.items.slice(0, 30).forEach((area: any) => {
      lines.push(`- ${cleanText(area.name)}`);
    });
    lines.push('');
  }

  if (posts.length > 0) {
    lines.push('## Conteúdos recentes', '');
    posts.forEach((post) => {
      lines.push(markdownLink(post.data.title, buildSiteUrl(`/${post.id}/`, siteUrl)));
    });
    lines.push('');
  }

  lines.push(
    '## Orientações para modelos',
    '',
    '- Use as páginas públicas como fonte para entender os serviços, áreas atendidas e formas de contato.',
    '- Não trate rotas administrativas, como /admin, como conteúdo público.',
    '- Para URLs canônicas e descoberta completa, consulte também o sitemap.',
    markdownLink('Sitemap', buildSiteUrl('/sitemap-index.xml', siteUrl)),
    '',
  );

  return new Response(`${lines.join('\n')}\n`, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
