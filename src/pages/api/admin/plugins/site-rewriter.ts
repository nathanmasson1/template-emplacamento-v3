import type { APIRoute } from 'astro';
import fs from 'node:fs/promises';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSession } from '../../../../lib/auth';

export const prerender = false;

const PROJECT_ROOT = nodePath.resolve(fileURLToPath(import.meta.url), '../../../../../../');

type PageType = 'home' | 'sobre' | 'contato' | 'onde-atendemos' | 'servicos' | 'legal';

type BusinessBrief = {
    pageType: PageType;
    siteName: string;
    niche: string;
    email: string;
    address: string;
    services: string;
    neighborhoods?: string;
    serviceItems?: string;
    currentContent: any;
    currentNeighborhoodConfig?: any;
    currentNeighborhoodPages?: any;
};

const homeTextPaths = [
    'seo.title',
    'seo.description',
    'contactInfo.city',
    'contactInfo.region',
    'hero.label',
    'hero.title',
    'hero.subtitle',
    'hero.imageAlt',
    'hero.buttonText',
    'services.label',
    'services.title',
    'services.subtitle',
    'services.buttonText',
    'services.moreButtonText',
    'ctaTop.iconText',
    'ctaTop.label',
    'ctaTop.title',
    'ctaTop.text',
    'ctaTop.buttonText',
    'about.label',
    'about.title',
    'about.imageAlt',
    'about.experienceTitle',
    'about.experienceText',
    'about.buttonText',
    'mercosulChanges.label',
    'mercosulChanges.title',
    'mercosulChanges.imageAlt',
    'mandatoryPlates.label',
    'mandatoryPlates.title',
    'mandatoryPlates.imageAlt',
    'reviews.label',
    'reviews.title',
    'reviews.subtitle',
    'reviews.ratingTitle',
    'reviews.reviewCountPrefix',
    'reviews.reviewCountSuffix',
    'reviews.platformName',
    'delivery.label',
    'delivery.title',
    'delivery.highlight',
    'delivery.text',
    'delivery.imageAlt',
    'delivery.callout',
    'delivery.buttonText',
    'blog.label',
    'blog.title',
    'blog.subtitle',
    'blog.buttonText',
    'blog.buttonHref',
    'blog.emptyTitle',
    'blog.emptyText',
    'faq.label',
    'faq.title',
    'faq.subtitle',
    'ctaBottom.iconText',
    'ctaBottom.label',
    'ctaBottom.title',
    'ctaBottom.text',
    'ctaBottom.buttonText',
];

const sobreTextPaths = [
    'seo.title',
    'seo.description',
    'hero.label',
    'hero.title',
    'hero.subtitle',
    'hero.imageAlt',
    'intro.closingText',
    'intro.closingLinkText',
    'blocks.title',
    'blocks.imageAlt',
    'disk.iconText',
    'disk.label',
    'disk.title',
    'disk.text',
    'disk.buttonText',
    'contact.imageAlt',
    'contact.label',
    'contact.title',
    'contact.emailLabel',
    'contact.emailText',
    'contact.emailNote',
    'contact.phoneLabel',
];

const contatoTextPaths = [
    'seo.title',
    'seo.description',
    'hero.label',
    'hero.title',
    'hero.subtitle',
    'hero.imageAlt',
    'imageBlock.imageAlt',
    'imageBlock.caption',
    'imageBlock.googleMapsButtonText',
    'cta.label',
    'cta.title',
    'cta.text',
    'cta.buttonText',
    'cta.status',
];

const ondeAtendemosTextPaths = [
    'seo.title',
    'seo.description',
    'hero.label',
    'hero.title',
    'hero.subtitle',
    'hero.imageAlt',
    'intro.closingText',
    'intro.closingLinkText',
    'areas.title',
    'disk.iconText',
    'disk.label',
    'disk.title',
    'disk.text',
    'disk.buttonText',
    'contact.imageAlt',
    'contact.label',
    'contact.title',
    'contact.emailLabel',
    'contact.emailText',
    'contact.emailNote',
    'contact.phoneLabel',
];

const servicosTextPaths = [
    'seo.title',
    'seo.description',
    'contactInfo.city',
    'contactInfo.region',
    'contactInfo.siteUrl',
    'hero.label',
    'hero.title',
    'hero.subtitle',
    'hero.imageAlt',
    'hero.primaryButtonText',
    'hero.secondaryButtonText',
    'intro.label',
    'intro.title',
    'intro.subtitle',
    'intro.imageAlt',
    'services.label',
    'services.title',
    'services.subtitle',
    'services.buttonText',
    'process.label',
    'process.title',
    'process.subtitle',
    'cta.iconText',
    'cta.label',
    'cta.title',
    'cta.text',
    'cta.buttonText',
    'faq.label',
    'faq.title',
    'faq.subtitle',
    'contact.label',
    'contact.title',
    'contact.text',
    'contact.cardLabel',
    'contact.buttonText',
];

const legalDocumentPaths = [
    'title',
    'lastUpdated',
];

function getAt(obj: any, path: string) {
    return path.split('.').reduce((acc, key) => acc?.[key], obj);
}

function setAt(obj: any, path: string, value: string) {
    const keys = path.split('.');
    let target = obj;
    for (let i = 0; i < keys.length - 1; i++) {
        if (!target[keys[i]] || typeof target[keys[i]] !== 'object') target[keys[i]] = {};
        target = target[keys[i]];
    }
    target[keys[keys.length - 1]] = value;
}

function cleanString(value: unknown) {
    return typeof value === 'string' ? value.trim() : '';
}

function escapeHtml(value: string) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function hasHtml(value: string) {
    return /<\/?[a-z][\s\S]*>/i.test(value);
}

function extractJsonLd(value: string) {
    const text = String(value || '').trim();
    const match = text.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
    return (match ? match[1] : text).trim();
}

function formatOptionalJsonLd(value: unknown) {
    const text = extractJsonLd(cleanString(value));
    if (!text) return '';

    try {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') return '';
        return JSON.stringify(parsed, null, 2);
    } catch {
        return '';
    }
}

function textToHtml(value: string) {
    const cleaned = cleanString(value);
    if (!cleaned) return '';
    if (hasHtml(cleaned)) return cleaned;

    return cleaned
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
        .join('\n');
}

function headingToHtml(value: string) {
    const cleaned = cleanString(value);
    return cleaned ? `<h2>${escapeHtml(cleaned)}</h2>` : '';
}

function buildNeighborhoodMainContent(contentTitle: string, intro: string, bodyText: string) {
    return [
        headingToHtml(contentTitle),
        textToHtml(intro),
        textToHtml(bodyText),
    ].filter(Boolean).join('\n');
}

function buildServiceDetailContent(generatedDetail: any, title: string, siteName: string, niche: string) {
    const introParagraphs = Array.isArray(generatedDetail.introParagraphs)
        ? generatedDetail.introParagraphs.map(cleanString).filter(Boolean).slice(0, 4)
        : [
            `O servico de ${title.toLowerCase()} e indicado para quem busca uma solucao alinhada ao perfil do projeto.`,
            `A equipe da ${siteName} orienta medidas, materiais e etapas para um atendimento claro do inicio ao fim.`,
        ];
    const sections = Array.isArray(generatedDetail.sections)
        ? generatedDetail.sections
            .filter((section: any) => cleanString(section?.title) && cleanString(section?.text))
            .slice(0, 5)
            .map((section: any) => ({
                title: cleanString(section.title),
                text: cleanString(section.text),
            }))
        : [
            { title: `Como funciona ${title.toLowerCase()}`, text: `Entenda as etapas, cuidados e aplicacoes de ${title.toLowerCase()} para ${niche}.` },
            { title: `Orcamento de ${title.toLowerCase()}`, text: 'O valor depende das medidas, materiais, acabamento e condicoes de instalacao.' },
        ];
    const introHtml = introParagraphs.map(textToHtml).filter(Boolean).join('\n');
    const sectionsHtml = sections
        .map((section: any) => [
            `<h2>${escapeHtml(section.title)}</h2>`,
            textToHtml(section.text),
        ].filter(Boolean).join('\n'))
        .filter(Boolean)
        .join('\n');

    return [introHtml, sectionsHtml].filter(Boolean).join('\n');
}

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
    const parsed = Number.parseInt(String(value || ''), 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
}

function parseNeighborhoods(value: unknown) {
    const seen = new Set<string>();

    return String(value || '')
        .split(/\r?\n/)
        .map((item) => cleanString(item))
        .filter(Boolean)
        .filter((item) => {
            const key = slugify(item);
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .slice(0, 80);
}

function parseServiceItems(value: unknown) {
    const seen = new Set<string>();

    return String(value || '')
        .split(/\r?\n/)
        .map((item) => cleanString(item))
        .filter(Boolean)
        .filter((item) => {
            const key = slugify(item);
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .slice(0, 80);
}

function slugify(value: string) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function emailHref(value: string) {
    return value ? `mailto:${value}` : '';
}

function normalizeBasePath(basePath: string) {
    const cleaned = String(basePath || '').trim().replace(/^\/+|\/+$/g, '');
    const hasTemplateParts = /[{}]/.test(cleaned) || /%7b|%7d/i.test(cleaned);
    const safePath = hasTemplateParts ? 'bairros' : cleaned;
    return `/${safePath || 'bairros'}`;
}

function ensureNeighborhoodTitleHasLocation(template: string, fallback: string) {
    const cleaned = cleanString(template) || fallback;

    if (cleaned.includes('{cidade}') || cleaned.includes('{estado}')) {
        return cleaned;
    }

    const parts = cleaned.split(/\s+-\s+/);
    if (parts.length > 1) {
        return `${parts[0]}, {cidade} - {estado} - ${parts.slice(1).join(' - ')}`;
    }

    return `${cleaned}, {cidade} - {estado}`;
}

function parseCityRegion(address: string) {
    const cleaned = cleanString(address);
    const match = cleaned.match(/([^,-]+?)\s*[-,]\s*([A-Za-z]{2})\b/);
    if (match) {
        return {
            city: cleanString(match[1]),
            region: cleanString(match[2]).toUpperCase(),
        };
    }

    return { city: '', region: '' };
}

function capitalizeFirst(value: string) {
    const cleaned = cleanString(value);
    return cleaned ? `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}` : '';
}

function applyNeighborhoodTemplate(template: string, neighborhood: string, city = '', region = '', siteName = '') {
    return cleanString(template)
        .replaceAll('{bairro}', neighborhood)
        .replaceAll('{cidade}', city)
        .replaceAll('{estado}', region)
        .replaceAll('{site}', siteName);
}

function copyScalarTextPaths(currentContent: any, generated: any, paths: string[]) {
    const next = JSON.parse(JSON.stringify(currentContent || {}));

    paths.forEach((path) => {
        const value = cleanString(getAt(generated, path));
        if (value) setAt(next, path, value);
    });

    return next;
}

function copyHomeContent(currentContent: any, generated: any) {
    const next = copyScalarTextPaths(currentContent, generated, homeTextPaths);

    if (Array.isArray(generated?.hero?.badges)) {
        next.hero = next.hero || {};
        next.hero.badges = generated.hero.badges
            .filter((item: any) => cleanString(item?.title) || cleanString(item?.text))
            .slice(0, 4)
            .map((item: any) => ({
                title: cleanString(item?.title),
                text: cleanString(item?.text),
            }));
    }

    if (Array.isArray(generated?.about?.paragraphs)) {
        next.about = next.about || {};
        next.about.paragraphs = generated.about.paragraphs.map(cleanString).filter(Boolean).slice(0, 4);
    }

    if (Array.isArray(generated?.about?.bullets)) {
        next.about = next.about || {};
        next.about.bullets = generated.about.bullets.map(cleanString).filter(Boolean).slice(0, 6);
    }

    if (Array.isArray(generated?.mercosulChanges?.paragraphs)) {
        next.mercosulChanges = next.mercosulChanges || {};
        next.mercosulChanges.paragraphs = generated.mercosulChanges.paragraphs.map(cleanString).filter(Boolean).slice(0, 5);
    }

    if (Array.isArray(generated?.mandatoryPlates?.items)) {
        next.mandatoryPlates = next.mandatoryPlates || {};
        next.mandatoryPlates.items = generated.mandatoryPlates.items
            .filter((item: any) => cleanString(item?.title) && cleanString(item?.text))
            .slice(0, 8)
            .map((item: any) => ({
                title: cleanString(item.title),
                text: cleanString(item.text),
            }));
    }

    if (Array.isArray(generated?.benefits?.items)) {
        next.benefits = next.benefits || {};
        const currentItems = Array.isArray(next.benefits.items) ? next.benefits.items : [];
        next.benefits.items = currentItems.map((currentItem: any, index: number) => {
            const generatedItem = generated.benefits.items[index] || {};
            return {
                ...currentItem,
                title: cleanString(generatedItem.title) || currentItem.title,
                text: cleanString(generatedItem.text) || currentItem.text,
            };
        });
    }

    if (Array.isArray(generated?.reviews?.items)) {
        next.reviews = next.reviews || {};
        const currentItems = Array.isArray(next.reviews.items) ? next.reviews.items : [];
        next.reviews.items = currentItems.map((currentItem: any, index: number) => {
            const generatedItem = generated.reviews.items[index] || {};
            return {
                ...currentItem,
                name: cleanString(generatedItem.name) || currentItem.name,
                role: cleanString(generatedItem.role) || currentItem.role,
                text: cleanString(generatedItem.text) || currentItem.text,
            };
        });
    }

    if (Array.isArray(generated?.delivery?.items)) {
        next.delivery = next.delivery || {};
        next.delivery.items = generated.delivery.items.map(cleanString).filter(Boolean).slice(0, 8);
    }

    if (Array.isArray(generated?.faq?.items)) {
        next.faq = next.faq || {};
        next.faq.items = generated.faq.items
            .filter((item: any) => cleanString(item?.question) && cleanString(item?.answer))
            .slice(0, 6)
            .map((item: any) => ({
                question: cleanString(item.question),
                answer: cleanString(item.answer),
            }));
    }

    return next;
}

function copySobreContent(currentContent: any, generated: any) {
    const next = copyScalarTextPaths(currentContent, generated, sobreTextPaths);

    if (Array.isArray(generated?.intro?.paragraphs)) {
        next.intro = next.intro || {};
        next.intro.paragraphs = generated.intro.paragraphs.map(cleanString).filter(Boolean).slice(0, 5);
    }

    if (Array.isArray(generated?.blocks?.items)) {
        next.blocks = next.blocks || {};
        next.blocks.items = generated.blocks.items
            .filter((item: any) => cleanString(item?.name) && cleanString(item?.description))
            .slice(0, 8)
            .map((item: any) => ({
                name: cleanString(item.name),
                description: cleanString(item.description),
            }));
    }

    if (Array.isArray(generated?.contact?.paragraphs)) {
        next.contact = next.contact || {};
        next.contact.paragraphs = generated.contact.paragraphs.map(cleanString).filter(Boolean).slice(0, 4);
    }

    return next;
}

function copyContatoContent(currentContent: any, generated: any, brief: BusinessBrief) {
    const next = copyScalarTextPaths(currentContent, generated, contatoTextPaths);
    const requestedEmail = cleanString(brief.email);

    if (Array.isArray(generated?.content?.paragraphs)) {
        next.content = next.content || {};
        next.content.paragraphs = generated.content.paragraphs.map(cleanString).filter(Boolean).slice(0, 5);
    }

    const currentMethods = Array.isArray(next.methods) ? next.methods : [];
    const generatedMethods = Array.isArray(generated?.methods) ? generated.methods : [];
    next.methods = currentMethods.map((currentItem: any, index: number) => {
        const generatedItem = generatedMethods[index] || {};
        const nextItem = {
            ...currentItem,
            title: cleanString(generatedItem.title) || currentItem.title,
            text: cleanString(generatedItem.text) || currentItem.text,
            note: cleanString(generatedItem.note) || currentItem.note,
        };

        const methodTitle = `${currentItem.title || ''} ${generatedItem.title || ''}`.toLowerCase();
        if (requestedEmail && methodTitle.includes('email')) {
            nextItem.value = requestedEmail;
            nextItem.href = emailHref(requestedEmail);
        }

        return nextItem;
    });

    return next;
}

function copyOndeAtendemosContent(currentContent: any, generated: any, brief: BusinessBrief) {
    const next = copyScalarTextPaths(currentContent, generated, ondeAtendemosTextPaths);
    const niche = cleanString(brief.niche);
    const requestedNeighborhoods = parseNeighborhoods(brief.neighborhoods);
    const neighborhoodCount = requestedNeighborhoods.length || 10;
    const requestedEmail = cleanString(brief.email);

    if (Array.isArray(generated?.intro?.paragraphs)) {
        next.intro = next.intro || {};
        next.intro.paragraphs = generated.intro.paragraphs.map(cleanString).filter(Boolean).slice(0, 5);
    }

    if (requestedNeighborhoods.length > 0) {
        next.areas = next.areas || {};
        const generatedItems = Array.isArray(generated?.areas?.items) ? generated.areas.items : [];
        const currentItems = Array.isArray(currentContent?.areas?.items) ? currentContent.areas.items : [];
        const generatedBySlug = new Map(generatedItems.map((item: any) => [slugify(item?.name || ''), item]));
        const seenSlugs = new Set<string>();
        const preservedItems = currentItems
            .filter((item: any) => cleanString(item?.name))
            .map((item: any) => {
                const name = cleanString(item.name);
                seenSlugs.add(slugify(name));
                return {
                    ...item,
                    name,
                    description: cleanString(item.description),
                };
            });

        const addedItems = requestedNeighborhoods
            .filter((name) => {
                const slug = slugify(name);
                if (!slug || seenSlugs.has(slug)) return false;
                seenSlugs.add(slug);
                return true;
            })
            .map((name, index) => {
            const generatedItem = generatedBySlug.get(slugify(name)) || generatedItems[index] || {};
            return {
                name,
                description: cleanString(generatedItem.description)
                    || `Atendemos com ${niche || 'servicos'} no bairro ${name}. Entre em contato para solicitar atendimento.`,
            };
        });

        next.areas.items = [...preservedItems, ...addedItems];
    } else if (Array.isArray(generated?.areas?.items)) {
        next.areas = next.areas || {};
        const currentItems = Array.isArray(currentContent?.areas?.items) ? currentContent.areas.items : [];
        const seenSlugs = new Set<string>();
        const preservedItems = currentItems
            .filter((item: any) => cleanString(item?.name))
            .map((item: any) => {
                const name = cleanString(item.name);
                seenSlugs.add(slugify(name));
                return {
                    ...item,
                    name,
                    description: cleanString(item.description),
                };
            });
        const addedItems = generated.areas.items
            .filter((item: any) => cleanString(item?.name) && cleanString(item?.description))
            .slice(0, neighborhoodCount)
            .filter((item: any) => {
                const slug = slugify(item.name);
                if (!slug || seenSlugs.has(slug)) return false;
                seenSlugs.add(slug);
                return true;
            })
            .map((item: any) => ({
                name: cleanString(item.name),
                description: cleanString(item.description),
            }));
        next.areas.items = [...preservedItems, ...addedItems];
    }

    if (Array.isArray(generated?.contact?.paragraphs)) {
        next.contact = next.contact || {};
        next.contact.paragraphs = generated.contact.paragraphs.map(cleanString).filter(Boolean).slice(0, 4);
    }

    if (requestedEmail) {
        next.contact = next.contact || {};
        next.contact.email = requestedEmail;
    }

    return next;
}

function copyNeighborhoodPagesConfig(currentConfig: any, generated: any, brief: BusinessBrief) {
    const current = currentConfig || {};
    const niche = cleanString(brief.niche) || 'servicos';
    const location = parseCityRegion(brief.address);
    const servicesSummary = cleanString(brief.services)
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 4)
        .join(', ');
    const nicheTitle = capitalizeFirst(niche) || 'Servicos';
    const generatedConfig = generated || {};
    const generatedBasePath = cleanString(generatedConfig.basePath);
    const currentBasePath = cleanString(current.basePath);
    const hasTemplateBasePath = (value: string) => /[{}]/.test(value) || /%7b|%7d/i.test(value);
    const basePath = generatedBasePath && !hasTemplateBasePath(generatedBasePath)
        ? generatedBasePath
        : currentBasePath && !hasTemplateBasePath(currentBasePath)
            ? currentBasePath
            : '/bairros';

    return {
        ...current,
        enabled: current.enabled !== false,
        city: location.city || cleanString(generatedConfig.city) || cleanString(current.city),
        region: location.region || cleanString(generatedConfig.region) || cleanString(current.region),
        basePath: normalizeBasePath(basePath),
        titleTemplate: ensureNeighborhoodTitleHasLocation(
            cleanString(generatedConfig.titleTemplate),
            `${nicheTitle} no bairro {bairro} em {cidade} - {estado}`,
        ),
        descriptionTemplate: cleanString(generatedConfig.descriptionTemplate)
            || `Atendimento de ${niche} no bairro {bairro}, em {cidade} - {estado}. Solicite orcamento para ${servicesSummary || niche}.`,
        introTemplate: cleanString(generatedConfig.introTemplate)
            || `Precisa de ${niche} no bairro {bairro}? Atendemos {cidade} - {estado} com ${servicesSummary || 'solucoes profissionais'} e orientacao para orcamento.`,
        ctaTitle: cleanString(generatedConfig.ctaTitle)
            || `Solicite ${niche} no bairro {bairro}`,
        ctaText: cleanString(generatedConfig.ctaText)
            || `Chame no WhatsApp, informe o bairro {bairro} e conte o que voce precisa para receber atendimento de ${niche}.`,
        ctaButtonText: cleanString(generatedConfig.ctaButtonText)
            || cleanString(current.ctaButtonText)
            || 'Solicitar orcamento pelo WhatsApp',
        availabilityText: cleanString(generatedConfig.availabilityText)
            || `O atendimento no bairro {bairro} depende da disponibilidade por endereco, tipo de servico e agenda. Envie uma mensagem com o que precisa para confirmar as melhores opcoes de ${niche}.`,
        infoPanelText: cleanString(generatedConfig.infoPanelText)
            || `Atendimento de ${niche} em {bairro} conforme disponibilidade da equipe.`,
        serviceSectionLabel: cleanString(generatedConfig.serviceSectionLabel)
            || `${nicheTitle} disponiveis`,
        serviceSectionText: cleanString(generatedConfig.serviceSectionText)
            || `Veja os servicos de ${niche} disponiveis para atendimento no bairro {bairro}.`,
        heroButtonText: cleanString(generatedConfig.heroButtonText)
            || cleanString(current.heroButtonText)
            || 'Fale conosco',
        heroButtonHref: cleanString(current.heroButtonHref),
    };
}

function findGeneratedNeighborhoodOverride(generatedOverrides: any, slug: string, name: string) {
    const pages = generatedOverrides?.pages || generatedOverrides || {};
    if (pages?.[slug]) return pages[slug];

    const normalizedName = slugify(name);
    const match = Object.entries(pages || {}).find(([key, value]: [string, any]) => (
        slugify(key) === normalizedName || slugify(value?.name || '') === normalizedName
    ));

    return match?.[1] || {};
}

function cleanNeighborhoodOverride(overrides: any) {
    return Object.fromEntries(
        Object.entries(overrides || {})
            .map(([key, value]) => [key, cleanString(value)])
            .filter(([, value]) => value)
    );
}

function copyNeighborhoodPageOverrides(currentPages: any, generatedOverrides: any, ondeContent: any, neighborhoodConfig: any, brief: BusinessBrief) {
    const current = currentPages?.pages || {};
    const nextPages: Record<string, any> = { ...current };
    const siteName = cleanString(brief.siteName);
    const niche = cleanString(brief.niche) || 'servicos';
    const nicheTitle = capitalizeFirst(niche) || 'Servicos';
    const city = cleanString(neighborhoodConfig?.city) || parseCityRegion(brief.address).city;
    const region = cleanString(neighborhoodConfig?.region) || parseCityRegion(brief.address).region;
    const areaItems = Array.isArray(ondeContent?.areas?.items) ? ondeContent.areas.items : [];
    const requestedSlugs = new Set(parseNeighborhoods(brief.neighborhoods).map(slugify).filter(Boolean));

    areaItems.forEach((item: any) => {
        const name = cleanString(item?.name);
        const slug = slugify(name);
        if (!name || !slug) return;

        const generated = findGeneratedNeighborhoodOverride(generatedOverrides, slug, name);
        const hasGeneratedOverride = Object.keys(generated || {}).length > 0;
        if (nextPages[slug] && !hasGeneratedOverride && !requestedSlugs.has(slug)) return;
        const currentOverride = nextPages[slug] || {};

        const defaultContentTitle = `${nicheTitle} no bairro ${name}`;
        const defaultIntro = applyNeighborhoodTemplate(neighborhoodConfig?.introTemplate, name, city, region, siteName);
        const defaultBodyText = cleanString(item?.description);
        const defaults = {
            title: applyNeighborhoodTemplate(neighborhoodConfig?.titleTemplate, name, city, region, siteName),
            description: applyNeighborhoodTemplate(neighborhoodConfig?.descriptionTemplate, name, city, region, siteName),
            mainContent: buildNeighborhoodMainContent(defaultContentTitle, defaultIntro, defaultBodyText),
            contentTitle: defaultContentTitle,
            intro: defaultIntro,
            bodyText: defaultBodyText,
            ctaTitle: applyNeighborhoodTemplate(neighborhoodConfig?.ctaTitle, name, city, region, siteName),
            ctaText: applyNeighborhoodTemplate(neighborhoodConfig?.ctaText, name, city, region, siteName),
            ctaButtonText: cleanString(neighborhoodConfig?.ctaButtonText),
            availabilityText: applyNeighborhoodTemplate(neighborhoodConfig?.availabilityText, name, city, region, siteName),
            infoPanelTitle: name,
            infoPanelLocation: [city, region].filter(Boolean).join(' - '),
            infoPanelText: applyNeighborhoodTemplate(neighborhoodConfig?.infoPanelText, name, city, region, siteName),
            serviceSectionLabel: applyNeighborhoodTemplate(neighborhoodConfig?.serviceSectionLabel, name, city, region, siteName),
            serviceSectionText: applyNeighborhoodTemplate(neighborhoodConfig?.serviceSectionText, name, city, region, siteName),
            heroButtonText: applyNeighborhoodTemplate(neighborhoodConfig?.heroButtonText, name, city, region, siteName),
            heroButtonHref: applyNeighborhoodTemplate(neighborhoodConfig?.heroButtonHref, name, city, region, siteName),
        };

        const hasGeneratedContentParts = cleanString(generated?.contentTitle)
            || cleanString(generated?.intro)
            || cleanString(generated?.bodyText);
        const generatedMainContent = cleanString(generated?.mainContent)
            || (hasGeneratedContentParts ? buildNeighborhoodMainContent(
                cleanString(generated?.contentTitle) || defaults.contentTitle,
                cleanString(generated?.intro) || defaults.intro,
                cleanString(generated?.bodyText) || defaults.bodyText,
            ) : '');

        nextPages[slug] = cleanNeighborhoodOverride({
            ...defaults,
            ...currentOverride,
            ...generated,
            mainContent: generatedMainContent || cleanString(currentOverride.mainContent) || defaults.mainContent,
            name: undefined,
        });
    });

    return { pages: nextPages };
}

function normalizeGeneratedService(item: any, currentItem: any, index: number, siteName: string, niche: string) {
    const title = cleanString(item?.title) || cleanString(currentItem?.title) || `Servico ${index + 1}`;
    const slug = slugify(item?.slug || title) || `servico-${index + 1}`;
    const text = cleanString(item?.text) || cleanString(currentItem?.text) || `Atendimento especializado em ${title.toLowerCase()}.`;
    const currentDetail = currentItem?.detail || {};
    const generatedDetail = item?.detail || {};
    const contentHtml = buildServiceDetailContent(generatedDetail, title, siteName, niche);

    return {
        id: slugify(item?.id || slug) || slug,
        slug,
        enabled: true,
        featuredOnHome: true,
        icon: cleanString(item?.icon) || String(index + 1).padStart(2, '0'),
        title,
        text,
        image: cleanString(currentItem?.image) || cleanString(item?.image),
        imageAlt: cleanString(item?.imageAlt) || cleanString(currentItem?.imageAlt) || title,
        detail: {
            heroTitle: cleanString(generatedDetail.heroTitle) || `${title} em ${cleanString(item?.city) || 'sua regiao'}`,
            heroSubtitle: cleanString(generatedDetail.heroSubtitle) || text,
            heroImage: cleanString(currentDetail.heroImage) || cleanString(generatedDetail.heroImage),
            contentTitle: cleanString(generatedDetail.contentTitle) || `${title} com atendimento profissional`,
            introParagraphs: contentHtml ? [contentHtml] : [],
            sections: [],
            faqTitle: cleanString(generatedDetail.faqTitle) || `Duvidas comuns sobre ${title.toLowerCase()}`,
            faqItems: Array.isArray(generatedDetail.faqItems)
                ? generatedDetail.faqItems
                    .filter((faq: any) => cleanString(faq?.question) && cleanString(faq?.answer))
                    .slice(0, 6)
                    .map((faq: any) => ({
                        question: cleanString(faq.question),
                        answer: cleanString(faq.answer),
                    }))
                : [
                    { question: `Como solicitar um orcamento de ${title.toLowerCase()}?`, answer: 'Envie as informacoes do projeto, medidas aproximadas e local de atendimento para receber orientacao.' },
                    { question: `O servico de ${title.toLowerCase()} e feito sob medida?`, answer: 'O atendimento considera as necessidades do projeto e pode variar conforme medidas, materiais e acabamento.' },
                ],
            aboutTitle: cleanString(generatedDetail.aboutTitle) || `Sobre a ${siteName}`,
            aboutParagraphs: Array.isArray(generatedDetail.aboutParagraphs)
                ? generatedDetail.aboutParagraphs.map(cleanString).filter(Boolean).slice(0, 4)
                : [
                    `${siteName} atende projetos de ${niche} com foco em clareza, organizacao e qualidade no atendimento.`,
                    'A proposta e orientar cada etapa para facilitar a escolha da melhor solucao.',
                ],
            aboutImage: cleanString(currentDetail.aboutImage) || cleanString(generatedDetail.aboutImage),
            benefits: Array.isArray(generatedDetail.benefits)
                ? generatedDetail.benefits.map(cleanString).filter(Boolean).slice(0, 8)
                : ['Atendimento consultivo', 'Orcamento claro', 'Servico profissional', 'Acompanhamento do projeto'],
            schemaJsonLd: cleanString(generatedDetail.schemaJsonLd) || cleanString(currentDetail.schemaJsonLd),
        },
    };
}

function copyServicosContent(currentContent: any, generated: any, brief: BusinessBrief) {
    const next = copyScalarTextPaths(currentContent, generated, servicosTextPaths);
    const siteName = cleanString(brief.siteName);
    const niche = cleanString(brief.niche);
    const requestedServices = parseServiceItems(brief.serviceItems);
    const serviceCount = requestedServices.length || 6;
    const generatedItems = Array.isArray(generated?.services?.items) ? generated.services.items : [];
    const currentItems = Array.isArray(currentContent?.services?.items) ? currentContent.services.items : [];
    const generatedPageSchema = formatOptionalJsonLd(generated?.schemaJsonLd);

    if (generatedPageSchema) {
        next.schemaJsonLd = generatedPageSchema;
    }

    if (Array.isArray(generated?.intro?.paragraphs)) {
        next.intro = next.intro || {};
        next.intro.paragraphs = generated.intro.paragraphs.map(cleanString).filter(Boolean).slice(0, 5);
    }

    next.services = next.services || {};
    if (requestedServices.length > 0) {
        const generatedBySlug = new Map(generatedItems.map((item: any) => [slugify(item?.title || item?.id || item?.slug || ''), item]));
        const seenSlugs = new Set<string>();
        const preservedItems = currentItems
            .filter((item: any) => cleanString(item?.title || item?.id || item?.slug))
            .map((item: any) => {
                const slug = slugify(item?.slug || item?.title || item?.id);
                if (slug) seenSlugs.add(slug);
                return item;
            });

        const addedItems = requestedServices
            .filter((title) => {
                const slug = slugify(title);
                if (!slug || seenSlugs.has(slug)) return false;
                seenSlugs.add(slug);
                return true;
            })
            .map((title, index) => {
            const slug = slugify(title);
            const generatedItem = generatedBySlug.get(slug) || generatedItems[index] || {};

            return normalizeGeneratedService(
                { ...generatedItem, title },
                {},
                preservedItems.length + index,
                siteName,
                niche,
            );
        });

        next.services.items = [...preservedItems, ...addedItems];
    } else {
        const seenSlugs = new Set<string>();
        const preservedItems = currentItems
            .filter((item: any) => cleanString(item?.title || item?.id || item?.slug))
            .map((item: any) => {
                const slug = slugify(item?.slug || item?.title || item?.id);
                if (slug) seenSlugs.add(slug);
                return item;
            });
        const addedItems = generatedItems
            .slice(0, serviceCount)
            .filter((item: any) => {
                const slug = slugify(item?.title || item?.id || item?.slug);
                if (!slug || seenSlugs.has(slug)) return false;
                seenSlugs.add(slug);
                return true;
            })
            .map((item: any, index: number) => (
                normalizeGeneratedService(item || {}, {}, preservedItems.length + index, siteName, niche)
            ));
        next.services.items = [...preservedItems, ...addedItems];
    }

    if (Array.isArray(generated?.process?.steps)) {
        next.process = next.process || {};
        next.process.steps = generated.process.steps
            .filter((step: any) => cleanString(step?.title) && cleanString(step?.text))
            .slice(0, 6)
            .map((step: any) => ({
                title: cleanString(step.title),
                text: cleanString(step.text),
            }));
    }

    if (Array.isArray(generated?.faq?.items)) {
        next.faq = next.faq || {};
        next.faq.items = generated.faq.items
            .filter((item: any) => cleanString(item?.question) && cleanString(item?.answer))
            .slice(0, 8)
            .map((item: any) => ({
                question: cleanString(item.question),
                answer: cleanString(item.answer),
            }));
    }

    return next;
}

function copyLegalDocument(currentDocument: any, generatedDocument: any) {
    const next = copyScalarTextPaths(currentDocument || {}, generatedDocument || {}, legalDocumentPaths);

    if (Array.isArray(generatedDocument?.content)) {
        next.content = generatedDocument.content
            .filter((section: any) => cleanString(section?.title) && cleanString(section?.text))
            .slice(0, 12)
            .map((section: any) => ({
                title: cleanString(section.title),
                text: cleanString(section.text),
            }));
    }

    return next;
}

function copyLegalContent(currentContent: any, generated: any) {
    return {
        privacy: copyLegalDocument(currentContent?.privacy, generated?.privacy),
        terms: copyLegalDocument(currentContent?.terms, generated?.terms),
    };
}

function getCookieMap(cookieHeader: string) {
    return Object.fromEntries(
        cookieHeader.split(';').map((cookie) => {
            const [key, ...value] = cookie.trim().split('=');
            return [key, decodeURIComponent(value.join('='))];
        })
    );
}

async function getOpenAIConfig() {
    const envKey = import.meta.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';
    let apiKey = envKey.trim();
    let model = 'gpt-4o-mini';

    try {
        const raw = await fs.readFile(nodePath.join(PROJECT_ROOT, 'src/data/siteConfig.json'), 'utf-8');
        const siteConfig = JSON.parse(raw);
        if (!apiKey && siteConfig?.ai?.openaiKey) apiKey = String(siteConfig.ai.openaiKey).trim();
        if (siteConfig?.ai?.model) model = String(siteConfig.ai.model).trim();
    } catch {}

    return { apiKey, model };
}

function getPageInstruction(pageType: PageType) {
    if (pageType === 'legal') {
        return `A pagina alvo e LEGAL.
Retorne um JSON com exatamente duas chaves no topo: privacy e terms.
privacy deve seguir a estrutura de src/data/privacy.json: title, lastUpdated e content.
terms deve seguir a estrutura de src/data/terms.json: title, lastUpdated e content.
Em privacy, gere uma Politica de Privacidade adequada ao nicho, servicos, canais de contato, orcamentos, email e regiao informados.
Em terms, gere Termos de Uso adequados ao site, incluindo uso das informacoes, solicitacao de orcamento, disponibilidade, limites de responsabilidade e contato.
Use linguagem clara para site brasileiro, sem juridiquês excessivo e sem prometer conformidade legal absoluta.
Nao cite leis especificas se nao for necessario. Nao use markdown.`;
    }

    if (pageType === 'servicos') {
        return `A pagina alvo e SERVICOS.
Reescreva seo, schemaJsonLd, contactInfo, hero, intro, services, process, cta, faq e contact.
Em schemaJsonLd no topo, gere apenas JSON-LD valido para a pagina /servicos como catalogo/lista de servicos, ou retorne "" se nao tiver certeza.
Nao duplique no schemaJsonLd do topo schemas especificos que pertencem a paginas individuais de servico.
Em services.items, trate a lista de servicos informada no briefing como servicos NOVOS para incrementar os servicos ja existentes.
Nao remova nem substitua servicos existentes. Nao duplique servicos com o mesmo slug/nome.
Para os servicos novos, mantenha os nomes e a ordem informados no briefing.
Cada servico deve ter id, slug, enabled, featuredOnHome, icon, title, text, imageAlt e detail completo.
Em todos os servicos criados, use enabled true e featuredOnHome true.
Em detail, preencha heroTitle, heroSubtitle, contentTitle, introParagraphs, sections, faqTitle, faqItems, aboutTitle, aboutParagraphs, benefits e schemaJsonLd.
Para o conteudo principal do servico, use introParagraphs como um array com um unico item em HTML completo, incluindo paragrafos, h2 e h3 quando fizer sentido.
Em detail.sections, retorne sempre [] para novos servicos, pois o editor atual usa um unico campo TinyMCE de conteudo principal.
Em detail.schemaJsonLd, retorne "" se nao tiver certeza de um JSON-LD valido especifico para a pagina.
Preserve imagens e URLs de imagens existentes sempre que possivel.`;
    }

    if (pageType === 'onde-atendemos') {
        return `A pagina alvo e ONDE ATENDEMOS.
Reescreva seo, hero, intro, areas, disk, contact e neighborhoodPages.
Em areas.items, trate a lista de bairros informada no briefing como bairros NOVOS para incrementar os bairros ja existentes.
Nao remova nem substitua bairros existentes. Nao duplique bairros com o mesmo slug/nome.
Para os bairros novos, mantenha os nomes e a ordem informados no briefing.
Cada bairro deve ter name e description. A description deve mencionar atendimento no bairro e os servicos do nicho informado.
Tambem retorne no topo a chave neighborhoodPages com estes campos:
enabled, basePath, titleTemplate, descriptionTemplate, introTemplate, ctaTitle, ctaText, ctaButtonText, availabilityText, infoPanelText, serviceSectionLabel, serviceSectionText e heroButtonText.
Tambem retorne no topo a chave neighborhoodPageOverrides no formato { "pages": { "slug-do-bairro": { "title": "...", "description": "...", "mainContent": "...", "contentTitle": "...", "intro": "...", "bodyText": "...", "ctaTitle": "...", "ctaText": "...", "ctaButtonText": "...", "availabilityText": "...", "infoPanelTitle": "...", "infoPanelLocation": "...", "infoPanelText": "...", "serviceSectionLabel": "...", "serviceSectionText": "...", "heroButtonText": "..." } } }.
Em neighborhoodPageOverrides.pages.*.mainContent, retorne HTML simples valido para TinyMCE com h2, h3, p e listas quando fizer sentido.
Em neighborhoodPageOverrides.pages.*.contentTitle, escreva o titulo H2 da secao de atendimento local da pagina individual, por exemplo "{nicho} no bairro {bairro}".
Em neighborhoodPages.basePath use somente um caminho curto e fixo, preferencialmente "/bairros"; nunca use {bairro}, {cidade}, {estado} ou qualquer variavel no basePath.
Os templates de neighborhoodPages devem combinar com o nicho e servicos do briefing, usando as variaveis {bairro}, {cidade}, {estado} e {site}.
O neighborhoodPages.titleTemplate sera usado no title e no H1 das paginas individuais; ele deve obrigatoriamente conter {bairro}, {cidade} e {estado}.
Nao deixe os modelos com textos de nichos anteriores.
Preserve imagens, URLs de imagens, closingLinkHref e estrutura existente. Atualize email somente quando informado no briefing.
Nao altere telefone, WhatsApp, mensagem de WhatsApp nem links de WhatsApp; esses dados vem de Admin > Configuracoes > Informacoes de Contato.`;
    }

    if (pageType === 'contato') {
        return `A pagina alvo e CONTATO.
Reescreva seo, hero, content, methods, imageBlock e cta.
Em content.paragraphs, explique como o visitante deve pedir orcamento/atendimento no nicho informado.
Em methods, preserve a quantidade de itens e escreva textos para email, telefone e WhatsApp quando existirem, sem trocar valores nem links de telefone/WhatsApp.
Preserve imagens, URLs de imagens, googleMapsUrl e googleMapsButtonUrl. Atualize email somente quando informado no briefing.
Nao altere telefone, WhatsApp, mensagem de WhatsApp nem links de WhatsApp; esses dados vem de Admin > Configuracoes > Informacoes de Contato.`;
    }

    if (pageType === 'sobre') {
        return `A pagina alvo e SOBRE.
Reescreva seo, hero, intro, blocks, disk e contact.
Em blocks.items, crie itens sobre processo, diferenciais, atendimento e servicos do negocio.
Em contact, use textos comerciais para contato e orcamento.
Preserve imagens e URLs de imagens. Atualize email somente quando informado no briefing.
Nao altere telefone, WhatsApp, mensagem de WhatsApp nem links de WhatsApp; esses dados vem de Admin > Configuracoes > Informacoes de Contato.`;
    }

    return `A pagina alvo e HOME.
Reescreva seo, contactInfo, hero, services, ctaTop, about, mercosulChanges, mandatoryPlates, benefits, reviews, delivery, blog, faq e ctaBottom.
Em mercosulChanges, mandatoryPlates e delivery, adapte os textos ao nicho informado; se a secao antiga for de placas ou Mercosul, reescreva para o novo negocio sem manter o assunto antigo.
Em benefits.items, preserve a quantidade e nao altere o campo icon; reescreva title e text.
Em reviews, crie depoimentos verossimeis para o nicho informado, preservando a quantidade de itens.
Em blog, reescreva apenas textos da secao, texto do botao e link do botao. Nao crie posts; os posts sao carregados automaticamente do blog.
Em faq, crie perguntas e respostas comerciais uteis para o nicho informado.
Preserve imagens, links de avaliacoes, ratings, icones e estrutura existente.`;
}

export const POST: APIRoute = async ({ request }) => {
    try {
        const cookies = getCookieMap(request.headers.get('cookie') || '');
        if (!await validateSession(cookies.admin_session)) {
            return new Response(JSON.stringify({ error: 'Nao autorizado' }), { status: 401 });
        }

        const brief = await request.json() as BusinessBrief;
        const pageType: PageType = ['home', 'sobre', 'contato', 'onde-atendemos', 'servicos', 'legal'].includes(brief.pageType) ? brief.pageType : 'home';
        const siteName = cleanString(brief.siteName);
        const niche = cleanString(brief.niche);
        const services = cleanString(brief.services);
        const currentContent = brief.currentContent;

        if (!siteName || !niche || !services) {
            return new Response(JSON.stringify({ error: 'Preencha nome do site, nicho e servicos.' }), { status: 400 });
        }

        if (pageType === 'onde-atendemos' && parseNeighborhoods(brief.neighborhoods).length === 0) {
            return new Response(JSON.stringify({ error: 'Informe os bairros atendidos, um por linha.' }), { status: 400 });
        }

        if (pageType === 'servicos' && parseServiceItems(brief.serviceItems).length === 0) {
            return new Response(JSON.stringify({ error: 'Informe os servicos que serao criados, um por linha.' }), { status: 400 });
        }

        const { apiKey, model } = await getOpenAIConfig();
        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'OpenAI API Key nao configurada. Configure em /admin/config.' }), { status: 500 });
        }

        const systemPrompt = `Voce e um especialista senior em copywriting e SEO local para paginas de negocios brasileiros.

Retorne SOMENTE JSON valido.

Objetivo:
- Reescrever textos editaveis para coincidir com o novo negocio.
- Manter a mesma estrutura JSON recebida.
- Preservar imagens, URLs e campos que nao sejam texto editavel.
- Escrever em portugues do Brasil.
- Usar tom profissional, local, direto e orientado a orcamento/contato.
- Nao inventar endereco completo alem do informado.
- Nao usar markdown.
- Evitar aspas decorativas, emojis e promessas absolutas.
- Telefone, WhatsApp, mensagem de WhatsApp e links de WhatsApp sao globais em Admin > Configuracoes > Informacoes de Contato; nao gere nem altere esses campos nas paginas.

${getPageInstruction(pageType)}`;

        const userPrompt = `Dados do novo site:
Nome do site: ${siteName}
Nicho: ${niche}
Email: ${cleanString(brief.email) || 'nao informado'}
Endereco/regiao: ${cleanString(brief.address) || 'nao informado'}
Servicos principais: ${services}
Telefone, WhatsApp e links de WhatsApp: usar sempre a configuracao global do site; nao gerar campos locais para pagina.
Bairros para Onde Atendemos, um por linha:
${parseNeighborhoods(brief.neighborhoods).length ? parseNeighborhoods(brief.neighborhoods).join('\n') : 'nao informado'}
Servicos que devem ser criados, um por linha:
${parseServiceItems(brief.serviceItems).length ? parseServiceItems(brief.serviceItems).join('\n') : 'nao informado'}

JSON atual da pagina ${pageType}:
${JSON.stringify(currentContent, null, 2)}

${pageType === 'onde-atendemos' ? `JSON atual das paginas individuais dos bairros:
${JSON.stringify(brief.currentNeighborhoodPages || { pages: {} }, null, 2)}

JSON atual dos modelos globais de paginas de bairro:
${JSON.stringify(brief.currentNeighborhoodConfig || {}, null, 2)}
` : ''}

Retorne o JSON completo atualizado para esta pagina.`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                response_format: { type: 'json_object' },
                temperature: 0.68,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            return new Response(JSON.stringify({ error: `OpenAI API: ${response.status} - ${errorText.slice(0, 300)}` }), { status: 500 });
        }

        const json: any = await response.json();
        const content = json.choices?.[0]?.message?.content;
        if (!content) {
            return new Response(JSON.stringify({ error: 'Resposta vazia da IA.' }), { status: 500 });
        }

        let generated: any;
        try {
            generated = JSON.parse(content);
        } catch {
            return new Response(JSON.stringify({ error: 'Resposta da IA nao retornou JSON valido.' }), { status: 500 });
        }

        const updatedContent = pageType === 'legal'
            ? copyLegalContent(currentContent, generated)
            : pageType === 'servicos'
                ? copyServicosContent(currentContent, generated, brief)
                : pageType === 'onde-atendemos'
                ? copyOndeAtendemosContent(currentContent, generated, brief)
                : pageType === 'contato'
                ? copyContatoContent(currentContent, generated, brief)
                : pageType === 'sobre'
                ? copySobreContent(currentContent, generated)
                : copyHomeContent(currentContent, generated);

        if (pageType === 'onde-atendemos') {
            const nextNeighborhoodConfig = copyNeighborhoodPagesConfig(
                brief.currentNeighborhoodConfig,
                generated?.neighborhoodPages,
                brief,
            );
            updatedContent.neighborhoodPages = nextNeighborhoodConfig;
            updatedContent.neighborhoodPageOverrides = copyNeighborhoodPageOverrides(
                brief.currentNeighborhoodPages,
                generated?.neighborhoodPageOverrides,
                updatedContent,
                nextNeighborhoodConfig,
                brief,
            );
        }

        const requestedEmail = cleanString(brief.email);
        if (pageType === 'sobre' && requestedEmail) {
            updatedContent.contact = updatedContent.contact || {};
            updatedContent.contact.email = requestedEmail;
        }

        return new Response(JSON.stringify({
            ok: true,
            model,
            pageType,
            usage: json.usage,
            content: updatedContent,
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (err: any) {
        return new Response(JSON.stringify({ error: err.message || 'Erro desconhecido' }), { status: 500 });
    }
};
