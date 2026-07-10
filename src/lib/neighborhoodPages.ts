import { readData } from './readData';

type AreaItem = {
  name?: string;
  description?: string;
};

type HomeConfig = {
  contactInfo?: {
    city?: string;
    region?: string;
  };
  areas?: {
    neighborhoods?: string[];
  };
};

type OndeAtendemosConfig = {
  areas?: {
    items?: AreaItem[];
  };
};

export type NeighborhoodPagesConfig = {
  enabled: boolean;
  linkOnHome: boolean;
  city?: string;
  region?: string;
  basePath: string;
  titleTemplate: string;
  descriptionTemplate: string;
  introTemplate: string;
  ctaTitle: string;
  ctaText: string;
  ctaButtonText: string;
  availabilityText: string;
  infoPanelText: string;
  serviceSectionLabel: string;
  serviceSectionText: string;
  heroButtonText: string;
  heroButtonHref: string;
};

export type NeighborhoodPageItem = {
  name: string;
  slug: string;
  url: string;
  description: string;
};

export type NeighborhoodPageOverrides = {
  title?: string;
  description?: string;
  mainContent?: string;
  contentTitle?: string;
  intro?: string;
  bodyText?: string;
  ctaTitle?: string;
  ctaText?: string;
  ctaButtonText?: string;
  availabilityText?: string;
  infoPanelTitle?: string;
  infoPanelLocation?: string;
  infoPanelText?: string;
  serviceSectionLabel?: string;
  serviceSectionText?: string;
  heroButtonText?: string;
  heroButtonHref?: string;
};

export type NeighborhoodPageContent = Required<NeighborhoodPageOverrides>;

type NeighborhoodPagesData = {
  pages?: Record<string, NeighborhoodPageOverrides>;
};

const DEFAULT_CONFIG: NeighborhoodPagesConfig = {
  enabled: true,
  linkOnHome: false,
  city: '',
  region: '',
  basePath: '/bairros',
  titleTemplate: 'Placas veiculares em {bairro}, {cidade} - {estado}',
  descriptionTemplate: 'Atendimento para placas veiculares padrão Mercosul em {bairro}, {cidade} - {estado}.',
  introTemplate: 'Precisa de placa veicular em {bairro}? Atendemos {cidade} - {estado} com orientação para placas padrão Mercosul.',
  ctaTitle: 'Solicite atendimento em {bairro}',
  ctaText: 'Chame no WhatsApp, informe o bairro {bairro}, tipo do veículo e serviço desejado.',
  ctaButtonText: 'Falar no WhatsApp',
  availabilityText: 'O atendimento depende da disponibilidade por endereco, tipo de projeto e agenda de instalacao. Para confirmar a melhor opcao, envie uma mensagem com o bairro, medidas aproximadas e prazo desejado.',
  infoPanelText: 'Atendimento para placas veiculares conforme disponibilidade da equipe.',
  serviceSectionLabel: 'Serviços disponíveis',
  serviceSectionText: 'Veja os serviços disponíveis para atendimento no bairro {bairro}.',
  heroButtonText: 'Fale Conosco',
  heroButtonHref: '',
};

function cleanText(value: unknown) {
  return String(value || '').trim();
}

export function slugifyNeighborhood(value: string) {
  return cleanText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeNeighborhoodBasePath(basePath = DEFAULT_CONFIG.basePath) {
  const cleaned = cleanText(basePath).replace(/^\/+|\/+$/g, '');
  const hasTemplateParts = /[{}]/.test(cleaned) || /%7b|%7d/i.test(cleaned);
  const safePath = hasTemplateParts ? 'bairros' : cleaned;
  return `/${safePath || 'bairros'}`;
}

function ensureTitleTemplateHasLocation(template: string) {
  const cleaned = cleanText(template);
  const baseTemplate = cleaned || DEFAULT_CONFIG.titleTemplate;

  if (baseTemplate.includes('{cidade}') || baseTemplate.includes('{estado}')) {
    return baseTemplate;
  }

  const parts = baseTemplate.split(/\s+-\s+/);
  if (parts.length > 1) {
    return `${parts[0]}, {cidade} - {estado} - ${parts.slice(1).join(' - ')}`;
  }

  return `${baseTemplate}, {cidade} - {estado}`;
}

function ensureRenderedTitleHasLocation(title: string, city: string, region: string) {
  const cleaned = cleanText(title);
  const cleanCity = cleanText(city);
  const cleanRegion = cleanText(region);

  if (!cleaned || cleaned.includes(cleanCity) || cleaned.includes(cleanRegion)) {
    return cleaned;
  }

  const location = [cleanCity, cleanRegion].filter(Boolean).join(' - ');
  if (!location) return cleaned;

  const parts = cleaned.split(/\s+-\s+/);
  if (parts.length > 1) {
    return `${parts[0]}, ${location} - ${parts.slice(1).join(' - ')}`;
  }

  return `${cleaned}, ${location}`;
}

export function getNeighborhoodPagesConfig(): NeighborhoodPagesConfig {
  const pluginsConfig = readData<any>('pluginsConfig.json', {});
  const config = pluginsConfig?.neighborhoodPages || {};

  return {
    ...DEFAULT_CONFIG,
    ...config,
    enabled: config.enabled !== false,
    linkOnHome: config.linkOnHome === true,
    basePath: normalizeNeighborhoodBasePath(config.basePath || DEFAULT_CONFIG.basePath),
    titleTemplate: ensureTitleTemplateHasLocation(config.titleTemplate || DEFAULT_CONFIG.titleTemplate),
  };
}

export function formatNeighborhoodTemplate(
  template: string,
  neighborhood: string,
  city = 'Ribeirão Preto',
  region = 'SP',
  siteName = 'Placas RP',
) {
  return cleanText(template)
    .replaceAll('{bairro}', neighborhood)
    .replaceAll('{cidade}', city)
    .replaceAll('{estado}', region)
    .replaceAll('{site}', siteName);
}

export function getNeighborhoodPages(): NeighborhoodPageItem[] {
  const config = getNeighborhoodPagesConfig();
  const home = readData<HomeConfig>('home.json', {});
  const ondeAtendemos = readData<OndeAtendemosConfig>('ondeAtendemos.json', {});
  const city = config.city || home.contactInfo?.city || 'Ribeirão Preto';
  const region = config.region || home.contactInfo?.region || 'SP';
  const basePath = normalizeNeighborhoodBasePath(config.basePath);
  const itemsByName = new Map<string, NeighborhoodPageItem>();
  const slugs = new Map<string, number>();

  const addNeighborhood = (name: string, description?: string) => {
    const cleanName = cleanText(name);
    if (!cleanName) return;

    const key = cleanName.toLocaleLowerCase('pt-BR');
    if (itemsByName.has(key)) {
      const existing = itemsByName.get(key);
      if (existing && description) existing.description = description;
      return;
    }

    const baseSlug = slugifyNeighborhood(cleanName);
    if (!baseSlug) return;

    const count = slugs.get(baseSlug) || 0;
    slugs.set(baseSlug, count + 1);
    const slug = count > 0 ? `${baseSlug}-${count + 1}` : baseSlug;

    itemsByName.set(key, {
      name: cleanName,
      slug,
      url: `${basePath}/${slug}`,
      description: cleanText(description) || formatNeighborhoodTemplate(config.descriptionTemplate, cleanName, city, region),
    });
  };

  const areaItems = Array.isArray(ondeAtendemos.areas?.items) ? ondeAtendemos.areas.items : [];
  const homeNeighborhoods = Array.isArray(home.areas?.neighborhoods) ? home.areas.neighborhoods : [];

  areaItems.forEach((item) => addNeighborhood(item.name || '', item.description));
  homeNeighborhoods.forEach((name) => addNeighborhood(name));

  return Array.from(itemsByName.values());
}

export function getNeighborhoodPageOverrides(slug: string): NeighborhoodPageOverrides {
  const data = readData<NeighborhoodPagesData>('neighborhoodPages.json', { pages: {} });
  return data.pages?.[slug] || {};
}

export function getNeighborhoodPageContent(
  neighborhood: NeighborhoodPageItem,
  config = getNeighborhoodPagesConfig(),
  city = 'Ribeirão Preto',
  region = 'SP',
  siteName = 'Placas RP',
): NeighborhoodPageContent {
  const overrides = getNeighborhoodPageOverrides(neighborhood.slug);

  return {
    title: ensureRenderedTitleHasLocation(
      cleanText(overrides.title) || formatNeighborhoodTemplate(config.titleTemplate, neighborhood.name, city, region, siteName),
      city,
      region,
    ),
    description: cleanText(overrides.description) || formatNeighborhoodTemplate(config.descriptionTemplate, neighborhood.name, city, region, siteName),
    mainContent: cleanText(overrides.mainContent),
    contentTitle: cleanText(overrides.contentTitle),
    intro: cleanText(overrides.intro) || formatNeighborhoodTemplate(config.introTemplate, neighborhood.name, city, region, siteName),
    bodyText: cleanText(overrides.bodyText) || neighborhood.description,
    ctaTitle: cleanText(overrides.ctaTitle) || formatNeighborhoodTemplate(config.ctaTitle, neighborhood.name, city, region, siteName),
    ctaText: cleanText(overrides.ctaText) || formatNeighborhoodTemplate(config.ctaText, neighborhood.name, city, region, siteName),
    ctaButtonText: cleanText(overrides.ctaButtonText) || config.ctaButtonText,
    availabilityText: cleanText(overrides.availabilityText) || formatNeighborhoodTemplate(config.availabilityText, neighborhood.name, city, region, siteName),
    infoPanelTitle: cleanText(overrides.infoPanelTitle) || neighborhood.name,
    infoPanelLocation: cleanText(overrides.infoPanelLocation) || [city, region].filter(Boolean).join(' - '),
    infoPanelText: cleanText(overrides.infoPanelText) || formatNeighborhoodTemplate(config.infoPanelText, neighborhood.name, city, region, siteName),
    serviceSectionLabel: cleanText(overrides.serviceSectionLabel) || formatNeighborhoodTemplate(config.serviceSectionLabel, neighborhood.name, city, region, siteName),
    serviceSectionText: cleanText(overrides.serviceSectionText) || formatNeighborhoodTemplate(config.serviceSectionText, neighborhood.name, city, region, siteName),
    heroButtonText: cleanText(overrides.heroButtonText) || formatNeighborhoodTemplate(config.heroButtonText, neighborhood.name, city, region, siteName),
    heroButtonHref: cleanText(overrides.heroButtonHref) || formatNeighborhoodTemplate(config.heroButtonHref, neighborhood.name, city, region, siteName),
  };
}

export function getNeighborhoodUrl(name: string) {
  const page = getNeighborhoodPages().find((item) => item.name.toLocaleLowerCase('pt-BR') === cleanText(name).toLocaleLowerCase('pt-BR'));
  return page?.url || '';
}
