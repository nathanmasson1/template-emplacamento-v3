import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  Save,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { uploadFileToDirectory } from '../../lib/adminUploads';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';
import { TinyMceEditor } from './RichTextEditor';

type AreaItem = { name: string; description: string };
type OndeAtendemosConfig = {
  seo: { title: string; description: string; image: string };
  hero: { label: string; title: string; subtitle: string; image: string; imageAlt: string };
  intro: { paragraphs: string[]; closingText: string; closingLinkText: string; closingLinkHref: string };
  areas: { title: string; items: AreaItem[] };
  disk: { iconText: string; label: string; title: string; text: string; buttonText: string; buttonHref: string; phone: string };
  contact: {
    image: string;
    imageAlt: string;
    label: string;
    title: string;
    paragraphs: string[];
    emailLabel: string;
    emailText: string;
    email: string;
    emailNote: string;
    phoneLabel: string;
    phone: string;
  };
};

type NeighborhoodPagesConfig = {
  enabled: boolean;
  linkOnHome?: boolean;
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
  city?: string;
  region?: string;
};

type NeighborhoodPageOverrides = {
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

type PagesData = { pages: Record<string, NeighborhoodPageOverrides> };

const ONDE_PATH = 'src/data/ondeAtendemos.json';
const PLUGINS_PATH = 'src/data/pluginsConfig.json';
const PAGES_PATH = 'src/data/neighborhoodPages.json';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-sm outline-none transition-all focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20';
const labelClass = 'mb-2 ml-1 block text-[10px] font-black uppercase tracking-widest text-slate-400';

function editorId(...parts: Array<string | number>) {
  return parts.join('-').replace(/[^a-zA-Z0-9_-]/g, '-');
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

function richTextValue(value: string) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (hasHtml(text)) return text;

  return text
    .split(/\n\s*\n/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function richHeadingValue(value: string) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (hasHtml(text)) return text;
  return `<h2>${escapeHtml(text).replace(/\n/g, '<br>')}</h2>`;
}

function composeNeighborhoodMainContent(contentTitle: string, intro: string, bodyText: string) {
  return [
    richHeadingValue(contentTitle),
    richTextValue(intro),
    richTextValue(bodyText),
  ].filter(Boolean).join('\n');
}

const fallbackOnde: OndeAtendemosConfig = {
  seo: {
    title: 'Onde Atendemos | Esquadrias Aluminio RP',
    description: 'Veja os bairros atendidos para projetos de esquadrias em aluminio em Ribeirao Preto - SP.',
    image: '/images/esquadrias-hero.jpg',
  },
  hero: {
    label: 'Onde atendemos',
    title: 'Esquadrias em aluminio em Ribeirao Preto',
    subtitle: 'Atendemos bairros de Ribeirao Preto com portas, janelas, portoes, corrimaos e esquadrias sob medida.',
    image: '/images/esquadrias-hero.jpg',
    imageAlt: 'Esquadrias em aluminio em Ribeirao Preto',
  },
  intro: {
    paragraphs: [
      'A Esquadrias Aluminio RP atende projetos residenciais e comerciais em Ribeirao Preto com fabricacao e instalacao sob medida.',
      'Nossa equipe orienta a escolha de perfis, vidros e acabamentos para valorizar o seu ambiente com seguranca e durabilidade.',
    ],
    closingText: 'Entre em contato agora e solicite um orcamento para o seu bairro.',
    closingLinkText: 'Entre em contato',
    closingLinkHref: '#contato',
  },
  areas: { title: 'Bairros atendidos', items: [] },
  disk: {
    iconText: 'RP',
    label: 'Atendimento',
    title: 'Solicite seu orcamento.',
    text: 'Chame no WhatsApp, informe seu bairro e receba orientacao para esquadrias em aluminio sob medida.',
    buttonText: 'Fale Conosco',
    buttonHref: 'https://wa.me/5516999999999?text=Ola!%20Quero%20um%20orcamento%20de%20esquadrias%20em%20aluminio.',
    phone: '(16) 99999-9999',
  },
  contact: {
    image: '/images/esquadrias-hero.jpg',
    imageAlt: 'Contato para esquadrias em aluminio em Ribeirao Preto',
    label: 'Entre em contato',
    title: 'Quer saber mais sobre nossos servicos de esquadrias em aluminio?',
    paragraphs: [
      'Fale com a nossa equipe para tirar duvidas, enviar medidas e solicitar uma avaliacao do seu projeto.',
      'Atendemos por WhatsApp, telefone e email.',
    ],
    emailLabel: 'Email',
    emailText: 'Fale com a nossa equipe atraves do nosso email.',
    email: 'contato@esquadriasaluminiorp.com.br',
    emailNote: 'Responderemos o mais rapido possivel.',
    phoneLabel: 'Telefone',
    phone: '(16) 9999-9999',
  },
};

const fallbackNeighborhoodConfig: NeighborhoodPagesConfig = {
  enabled: true,
  basePath: '/bairros',
  titleTemplate: 'Esquadrias em aluminio no bairro {bairro} em {cidade} - {estado}',
  descriptionTemplate: 'Projetos de esquadrias em aluminio no bairro {bairro}, em {cidade} - {estado}, com fabricacao sob medida e instalacao profissional.',
  introTemplate: 'Precisa de esquadrias em aluminio no bairro {bairro}? Atendemos {cidade} - {estado} com portas, janelas, portoes, corrimaos e solucoes sob medida.',
  ctaTitle: 'Solicite esquadrias em aluminio no bairro {bairro}',
  ctaText: 'Chame no WhatsApp, informe o bairro {bairro}, medidas aproximadas e o tipo de esquadria que voce precisa.',
  ctaButtonText: 'Pedir orcamento pelo WhatsApp',
  availabilityText: 'O atendimento depende da disponibilidade por endereco, tipo de projeto e agenda de instalacao. Para confirmar a melhor opcao, envie uma mensagem com o bairro, medidas aproximadas e prazo desejado.',
  infoPanelText: 'Fabricacao e instalacao combinadas conforme disponibilidade da equipe.',
  serviceSectionLabel: 'Serviços disponíveis',
  serviceSectionText: 'Veja os serviços disponíveis para atendimento no bairro {bairro}.',
  heroButtonText: 'Fale Conosco',
  heroButtonHref: '',
};

export default function OndeAtendemosEditor() {
  const [config, setConfig] = useState<OndeAtendemosConfig | null>(null);
  const [neighborhoodConfig, setNeighborhoodConfig] = useState<NeighborhoodPagesConfig>(fallbackNeighborhoodConfig);
  const [fullPluginsConfig, setFullPluginsConfig] = useState<any>({});
  const [pagesData, setPagesData] = useState<PagesData>({ pages: {} });
  const [ondeSha, setOndeSha] = useState('');
  const [pluginsSha, setPluginsSha] = useState('');
  const [pagesSha, setPagesSha] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedView, setSelectedView] = useState<'page' | 'area'>('page');
  const [pendingUploads, setPendingUploads] = useState<Record<string, File>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pageSectionRef = useRef<HTMLDivElement | null>(null);
  const selectedAreaSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    Promise.all([
      githubApi('read', ONDE_PATH),
      githubApi('read', PLUGINS_PATH),
      githubApi('read', PAGES_PATH).catch(() => ({ content: '{"pages":{}}', sha: '' })),
    ])
      .then(([ondeFile, pluginsFile, pagesFile]) => {
        const parsedOnde = JSON.parse(ondeFile?.content || '{}');
        const parsedPlugins = JSON.parse(pluginsFile?.content || '{}');
        const parsedPages = JSON.parse(pagesFile?.content || '{"pages":{}}');

        setConfig(mergeOndeConfig(parsedOnde));
        setFullPluginsConfig(parsedPlugins);
        const nextNeighborhoodConfig = {
          ...fallbackNeighborhoodConfig,
          ...(parsedPlugins.neighborhoodPages || {}),
          enabled: parsedPlugins.neighborhoodPages?.enabled !== false,
          basePath: normalizeBasePath(parsedPlugins.neighborhoodPages?.basePath || fallbackNeighborhoodConfig.basePath),
          titleTemplate: ensureTitleTemplateHasLocation(parsedPlugins.neighborhoodPages?.titleTemplate || fallbackNeighborhoodConfig.titleTemplate),
        };

        setNeighborhoodConfig(nextNeighborhoodConfig);
        setPagesData({ pages: parsedPages.pages || {} });
        setOndeSha(ondeFile.sha || '');
        setPluginsSha(pluginsFile.sha || '');
        setPagesSha(pagesFile.sha || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedArea = config?.areas.items?.[selectedIndex];
  const selectedSlug = selectedArea ? slugify(selectedArea.name) : '';
  const selectedPageData = selectedSlug ? pagesData.pages[selectedSlug] || {} : {};
  const selectedPageUrl = selectedSlug ? `${normalizeBasePath(neighborhoodConfig.basePath)}/${selectedSlug}` : '';
  const defaultPageTexts = useMemo(() => {
    if (!selectedArea) return null;
    const templateCity = neighborhoodConfig.city || 'Cidade';
    const templateRegion = neighborhoodConfig.region || 'UF';
    const templateSiteName = config?.hero.title || 'Site';
    const localServiceLabel = getLocalServiceLabel(config?.hero.title, templateSiteName);

    return {
      title: applyTemplate(neighborhoodConfig.titleTemplate, selectedArea.name, templateCity, templateRegion, templateSiteName),
      description: applyTemplate(neighborhoodConfig.descriptionTemplate, selectedArea.name, templateCity, templateRegion, templateSiteName),
      contentTitle: `${localServiceLabel} no bairro ${selectedArea.name}`,
      intro: applyTemplate(neighborhoodConfig.introTemplate, selectedArea.name, templateCity, templateRegion, templateSiteName),
      bodyText: selectedArea.description || '',
      ctaTitle: applyTemplate(neighborhoodConfig.ctaTitle, selectedArea.name, templateCity, templateRegion, templateSiteName),
      ctaText: applyTemplate(neighborhoodConfig.ctaText, selectedArea.name, templateCity, templateRegion, templateSiteName),
      ctaButtonText: neighborhoodConfig.ctaButtonText,
      availabilityText: applyTemplate(neighborhoodConfig.availabilityText, selectedArea.name, templateCity, templateRegion, templateSiteName),
      infoPanelTitle: selectedArea.name,
      infoPanelLocation: [templateCity, templateRegion].filter(Boolean).join(' - '),
      infoPanelText: applyTemplate(neighborhoodConfig.infoPanelText, selectedArea.name, templateCity, templateRegion, templateSiteName),
      serviceSectionLabel: applyTemplate(neighborhoodConfig.serviceSectionLabel, selectedArea.name, templateCity, templateRegion, templateSiteName),
      serviceSectionText: applyTemplate(neighborhoodConfig.serviceSectionText, selectedArea.name, templateCity, templateRegion, templateSiteName),
      heroButtonText: applyTemplate(neighborhoodConfig.heroButtonText, selectedArea.name, templateCity, templateRegion, templateSiteName),
      heroButtonHref: applyTemplate(neighborhoodConfig.heroButtonHref, selectedArea.name, templateCity, templateRegion, templateSiteName),
    };
  }, [selectedArea, neighborhoodConfig, config?.hero.title]);

  const selectArea = (index: number) => {
    setSelectedView('area');
    setSelectedIndex(index);
    window.requestAnimationFrame(() => {
      selectedAreaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const selectPageEditor = () => {
    setSelectedView('page');
    window.requestAnimationFrame(() => {
      pageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const set = (path: string, value: any) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const clone = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj: any = clone;
      for (let i = 0; i < keys.length - 1; i += 1) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return clone;
    });
  };

  const setArea = (index: number, patch: Partial<AreaItem>) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const clone = JSON.parse(JSON.stringify(prev));
      clone.areas.items[index] = { ...clone.areas.items[index], ...patch };
      return clone;
    });
  };

  const addArea = () => {
    setConfig((prev) => {
      if (!prev) return prev;
      const clone = JSON.parse(JSON.stringify(prev));
      clone.areas.items = [...(clone.areas.items || []), { name: 'Novo bairro', description: '' }];
      setSelectedIndex(clone.areas.items.length - 1);
      setSelectedView('area');
      return clone;
    });
  };

  const removeArea = (index: number) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const clone = JSON.parse(JSON.stringify(prev));
      const item = clone.areas.items[index];
      clone.areas.items = clone.areas.items.filter((_: AreaItem, itemIndex: number) => itemIndex !== index);
      if (item?.name) {
        setPagesData((current) => {
          const next = { ...current.pages };
          delete next[slugify(item.name)];
          return { pages: next };
        });
      }
      setSelectedIndex(Math.max(0, index - 1));
      return clone;
    });
  };

  const setNeighborhoodField = (key: keyof NeighborhoodPagesConfig, value: string | boolean) => {
    setNeighborhoodConfig((current) => ({ ...current, [key]: value }));
  };

  const setSelectedPageField = (key: keyof NeighborhoodPageOverrides, value: string) => {
    if (!selectedSlug) return;
    setPagesData((current) => ({
      pages: {
        ...current.pages,
        [selectedSlug]: {
          ...(current.pages[selectedSlug] || {}),
          [key]: value,
        },
      },
    }));
  };

  const setSelectedPageMainContent = (value: string) => {
    if (!selectedSlug) return;
    setPagesData((current) => ({
      pages: {
        ...current.pages,
        [selectedSlug]: {
          ...(current.pages[selectedSlug] || {}),
          mainContent: value,
          contentTitle: '',
          intro: '',
          bodyText: '',
        },
      },
    }));
  };

  const clearSelectedPage = () => {
    if (!selectedSlug) return;
    setPagesData((current) => {
      const next = { ...current.pages };
      delete next[selectedSlug];
      return { pages: next };
    });
  };

  const addTextItem = (path: 'intro.paragraphs' | 'contact.paragraphs') => {
    const current = path === 'intro.paragraphs' ? config?.intro.paragraphs || [] : config?.contact.paragraphs || [];
    set(path, [...current, '']);
  };

  const updateTextItem = (path: 'intro.paragraphs' | 'contact.paragraphs', index: number, value: string) => {
    const current = path === 'intro.paragraphs' ? [...(config?.intro.paragraphs || [])] : [...(config?.contact.paragraphs || [])];
    current[index] = value;
    set(path, current);
  };

  const removeTextItem = (path: 'intro.paragraphs' | 'contact.paragraphs', index: number) => {
    const current = path === 'intro.paragraphs' ? [...(config?.intro.paragraphs || [])] : [...(config?.contact.paragraphs || [])];
    set(path, current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleImageSelect = (fieldPath: string, file: File) => {
    setPendingUploads((prev) => ({ ...prev, [fieldPath]: file }));
  };

  const clearImage = (fieldPath: string) => {
    setPendingUploads((prev) => {
      const next = { ...prev };
      delete next[fieldPath];
      return next;
    });
    set(fieldPath, '');
  };

  const save = async () => {
    if (!config) return;
    setSaving(true);
    setError('');
    triggerToast('Salvando Onde Atendemos e bairros...', 'progress', 20);

    try {
      const nextOnde: OndeAtendemosConfig = JSON.parse(JSON.stringify(config));
      const uploads = Object.entries(pendingUploads);
      const usedUploadNames = new Set<string>();

      for (let i = 0; i < uploads.length; i += 1) {
        const [fieldPath, file] = uploads[i];
        triggerToast(`Enviando imagem ${i + 1}/${uploads.length}...`, 'progress', Math.min(80, 25 + i * 10));
        const imagePath = await uploadImage(file, usedUploadNames);
        const keys = fieldPath.split('.');
        let obj: any = nextOnde;
        for (let j = 0; j < keys.length - 1; j += 1) obj = obj[keys[j]];
        obj[keys[keys.length - 1]] = imagePath;
      }

      const cleanPages = cleanPagesData(pagesData, nextOnde);
      const nextPlugins = {
        ...fullPluginsConfig,
        neighborhoodPages: {
          ...neighborhoodConfig,
          enabled: neighborhoodConfig.enabled !== false,
          basePath: normalizeBasePath(neighborhoodConfig.basePath),
          titleTemplate: ensureTitleTemplateHasLocation(neighborhoodConfig.titleTemplate),
        },
      };
      delete nextPlugins.neighborhoodPages.linkOnHome;

      const ondeResult = await githubApi('write', ONDE_PATH, {
        content: JSON.stringify(nextOnde, null, 2),
        sha: ondeSha || undefined,
        message: 'CMS: Update onde atendemos',
      });
      const pluginsResult = await githubApi('write', PLUGINS_PATH, {
        content: JSON.stringify(nextPlugins, null, 4),
        sha: pluginsSha || undefined,
        message: 'CMS: Update neighborhood settings',
      });
      const pagesResult = await githubApi('write', PAGES_PATH, {
        content: JSON.stringify(cleanPages, null, 4),
        ...(pagesSha ? { sha: pagesSha } : {}),
        message: 'CMS: Update neighborhood pages',
      });

      setConfig(nextOnde);
      setFullPluginsConfig(nextPlugins);
      setNeighborhoodConfig(nextPlugins.neighborhoodPages);
      setPagesData(cleanPages);
      setOndeSha(ondeResult.sha || ondeSha);
      setPluginsSha(pluginsResult.sha || pluginsSha);
      setPagesSha(pagesResult.sha || pagesSha);
      setPendingUploads({});
      triggerToast('Onde Atendemos e bairros salvos!', 'success', 100);
    } catch (err: any) {
      setError(err.message);
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedMainContent = defaultPageTexts
    ? selectedPageData.mainContent || composeNeighborhoodMainContent(
      selectedPageData.contentTitle || defaultPageTexts.contentTitle,
      selectedPageData.intro || defaultPageTexts.intro,
      selectedPageData.bodyText || defaultPageTexts.bodyText,
    )
    : '';

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-20">
        <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    );
  }

  if (!config) return <div className="rounded-xl bg-red-50 p-6 text-red-700">Erro ao carregar ondeAtendemos.json</div>;

  return (
    <div className="space-y-6 pb-32">
      <div className="sticky top-0 z-40 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-xl shadow-slate-200/50 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900">Onde Atendemos + Bairros SEO</h2>
          <p className="mt-0.5 text-xs text-slate-500">Edite a pagina /onde-atendemos, os bairros atendidos e as paginas individuais no mesmo lugar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/onde-atendemos" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Ver pagina <ExternalLink className="h-4 w-4" />
          </a>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:bg-violet-700 disabled:bg-slate-300">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Salvando...' : 'Salvar tudo'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
          <AlertCircle className="mr-2 inline h-4 w-4" />
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:sticky xl:top-28">
          <button
            type="button"
            onClick={selectPageEditor}
            className={`mb-5 flex w-full items-center gap-3 rounded-xl border px-4 py-4 text-left transition-all ${selectedView === 'page' ? 'border-violet-300 bg-violet-50 text-violet-800' : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span>
              <strong className="block text-sm font-black">Editar Página</strong>
              <small className="mt-1 block text-[11px] text-slate-500">Configurações, hero e textos gerais</small>
            </span>
          </button>

          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-slate-900">Bairros</h3>
              <p className="text-xs text-slate-500">{config.areas.items.length} cadastrados</p>
            </div>
            <button type="button" onClick={addArea} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700">
              <Plus className="h-3 w-3" /> Novo
            </button>
          </div>

          <div className="space-y-2">
            {config.areas.items.map((item, index) => {
              const slug = slugify(item.name);
              const edited = Boolean(pagesData.pages[slug] && Object.keys(cleanOverrides(pagesData.pages[slug])).length);
              return (
                <button
                  key={`${item.name}-${index}`}
                  type="button"
                  onClick={() => selectArea(index)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition-all ${selectedIndex === index ? 'border-violet-300 bg-violet-50 text-violet-800' : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
                >
                  <span className="block text-sm font-black">{item.name || 'Bairro sem nome'}</span>
                  <span className="mt-1 block truncate text-[11px] text-slate-500">{edited ? 'Pagina individual editada' : `${normalizeBasePath(neighborhoodConfig.basePath)}/${slug || 'slug'}`}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="space-y-6">
          {selectedView === 'page' && (
          <div ref={pageSectionRef} className="space-y-6 scroll-mt-28">
          <Section title="Configuracoes da pagina" icon={<Settings className="h-5 w-5 text-violet-600" />}>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Titulo SEO" value={config.seo.title} onChange={(value) => set('seo.title', value)} />
              <TextField label="Imagem SEO" value={config.seo.image} onChange={(value) => set('seo.image', value)} />
              <TextArea label="Meta descricao" value={config.seo.description} onChange={(value) => set('seo.description', value)} rows={3} className="md:col-span-2" />
              <ImageUploadField label="Upload da imagem SEO" value={config.seo.image} pending={pendingUploads['seo.image']} onSelect={(file) => handleImageSelect('seo.image', file)} onClear={() => clearImage('seo.image')} />
            </div>
          </Section>

          <Section title="Hero da pagina" icon={<ImageIcon className="h-5 w-5 text-blue-600" />}>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Etiqueta" value={config.hero.label} onChange={(value) => set('hero.label', value)} />
              <TextField label="Alt da imagem" value={config.hero.imageAlt} onChange={(value) => set('hero.imageAlt', value)} />
              <TextField label="Titulo" value={config.hero.title} onChange={(value) => set('hero.title', value)} className="md:col-span-2" />
              <TextArea label="Subtitulo" value={config.hero.subtitle} onChange={(value) => set('hero.subtitle', value)} rows={3} className="md:col-span-2" />
              <TextField label="URL da imagem" value={config.hero.image} onChange={(value) => set('hero.image', value)} className="md:col-span-2" />
              <ImageUploadField label="Upload da imagem do hero" value={config.hero.image} pending={pendingUploads['hero.image']} onSelect={(file) => handleImageSelect('hero.image', file)} onClear={() => clearImage('hero.image')} />
            </div>
          </Section>

          <Section title="Texto inicial" icon={<FileText className="h-5 w-5 text-emerald-600" />}>
            <Repeater
              label="Paragrafos"
              items={config.intro.paragraphs}
              onAdd={() => addTextItem('intro.paragraphs')}
              onChange={(index, value) => updateTextItem('intro.paragraphs', index, value)}
              onRemove={(index) => removeTextItem('intro.paragraphs', index)}
            />
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <TextField label="Texto final" value={config.intro.closingText} onChange={(value) => set('intro.closingText', value)} />
              <TextField label="Texto do link" value={config.intro.closingLinkText} onChange={(value) => set('intro.closingLinkText', value)} />
              <TextField label="Link" value={config.intro.closingLinkHref} onChange={(value) => set('intro.closingLinkHref', value)} />
            </div>
          </Section>
          </div>
          )}

          {selectedView === 'area' && (
          <div ref={selectedAreaSectionRef} className="scroll-mt-28">
          <Section title={selectedArea ? `Bairro selecionado: ${selectedArea.name}` : 'Bairro selecionado'} icon={<MapPin className="h-5 w-5 text-rose-600" />}>
            {selectedArea ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm font-bold text-violet-800">
                  Editando textos individuais de {selectedArea.name}. Depois de alterar, clique em "Salvar tudo" no topo.
                </div>
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-end">
                  <div className="grid flex-1 gap-4 md:grid-cols-2">
                    <TextField label="Nome do bairro" value={selectedArea.name} onChange={(value) => setArea(selectedIndex, { name: value })} />
                    <TextField label="Slug gerado" value={selectedSlug} onChange={() => undefined} disabled />
                    <TextArea label="Descricao no card da pagina /onde-atendemos" value={selectedArea.description} onChange={(value) => setArea(selectedIndex, { description: value })} rows={3} className="md:col-span-2" />
                  </div>
                  <button type="button" onClick={() => removeArea(selectedIndex)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" /> Excluir
                  </button>
                </div>

                {defaultPageTexts && (
                  <div className="space-y-4 rounded-2xl border border-violet-100 bg-violet-50/50 p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h4 className="font-black text-slate-900">Pagina individual do bairro</h4>
                        <p className="text-xs text-slate-500">Campos em branco usam os modelos globais automaticamente.</p>
                      </div>
                      {selectedPageUrl && (
                        <a href={selectedPageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-violet-700 shadow-sm hover:bg-violet-100">
                          Ver pagina individual <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>

                    <TextField label="Titulo / H1" value={selectedPageData.title || defaultPageTexts.title} onChange={(value) => setSelectedPageField('title', value)} />
                    <TextArea label="Meta descricao / texto do hero" value={selectedPageData.description || defaultPageTexts.description} onChange={(value) => setSelectedPageField('description', value)} rows={3} />
                    <RichTextField
                      id={editorId('neighborhood', selectedSlug, 'main-content')}
                      label="Conteudo de atendimento"
                      value={selectedMainContent}
                      onChange={setSelectedPageMainContent}
                      height={560}
                      placeholder="Escreva o conteudo principal da pagina..."
                    />
                    <TextField label="Titulo do CTA" value={selectedPageData.ctaTitle || defaultPageTexts.ctaTitle} onChange={(value) => setSelectedPageField('ctaTitle', value)} />
                    <TextArea label="Texto do CTA" value={selectedPageData.ctaText || defaultPageTexts.ctaText} onChange={(value) => setSelectedPageField('ctaText', value)} rows={3} />
                    <TextField label="Texto do botao" value={selectedPageData.ctaButtonText || defaultPageTexts.ctaButtonText} onChange={(value) => setSelectedPageField('ctaButtonText', value)} />
                    <TextArea label="Texto de disponibilidade" value={selectedPageData.availabilityText || defaultPageTexts.availabilityText} onChange={(value) => setSelectedPageField('availabilityText', value)} rows={4} />
                    <TextField label="Titulo do painel lateral" value={selectedPageData.infoPanelTitle || defaultPageTexts.infoPanelTitle} onChange={(value) => setSelectedPageField('infoPanelTitle', value)} />
                    <TextField label="Localizacao do painel lateral" value={selectedPageData.infoPanelLocation || defaultPageTexts.infoPanelLocation} onChange={(value) => setSelectedPageField('infoPanelLocation', value)} />
                    <TextArea label="Texto do painel lateral" value={selectedPageData.infoPanelText || defaultPageTexts.infoPanelText} onChange={(value) => setSelectedPageField('infoPanelText', value)} rows={3} />
                    <TextField label="Etiqueta da secao de servicos" value={selectedPageData.serviceSectionLabel || defaultPageTexts.serviceSectionLabel} onChange={(value) => setSelectedPageField('serviceSectionLabel', value)} />
                    <TextArea label="Texto da secao de servicos" value={selectedPageData.serviceSectionText || defaultPageTexts.serviceSectionText} onChange={(value) => setSelectedPageField('serviceSectionText', value)} rows={3} />
                    <TextField label="Texto do botao do topo" value={selectedPageData.heroButtonText || defaultPageTexts.heroButtonText} onChange={(value) => setSelectedPageField('heroButtonText', value)} />
                    <GlobalWhatsappPreview className="md:col-span-2" title="Link do botao do topo usado no site" />
                    <button type="button" onClick={clearSelectedPage} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">
                      <Trash2 className="h-4 w-4" /> Limpar edicao individual
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">Cadastre um bairro para editar os textos individuais.</div>
            )}
          </Section>
          </div>
          )}

          {selectedView === 'page' && (
          <>
          <Section title="Modelos das paginas de bairro" icon={<Search className="h-5 w-5 text-amber-600" />}>
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <button type="button" onClick={() => setNeighborhoodField('enabled', !neighborhoodConfig.enabled)} className="flex w-full items-center justify-between gap-4 text-left">
                <div>
                  <strong className="block text-sm text-slate-900">Gerar paginas individuais</strong>
                  <span className="text-xs text-slate-500">Cria URLs publicas para cada bairro cadastrado.</span>
                </div>
                <span className={`relative h-6 w-12 rounded-full transition-colors ${neighborhoodConfig.enabled ? 'bg-violet-600' : 'bg-slate-300'}`}>
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${neighborhoodConfig.enabled ? 'left-7' : 'left-1'}`} />
                </span>
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Caminho base" value={neighborhoodConfig.basePath} onChange={(value) => setNeighborhoodField('basePath', value)} />
              <TextField label="Texto do botao padrao" value={neighborhoodConfig.ctaButtonText} onChange={(value) => setNeighborhoodField('ctaButtonText', value)} />
              <TextField label="Cidade padrao" value={neighborhoodConfig.city || ''} onChange={(value) => setNeighborhoodField('city', value)} />
              <TextField label="Estado padrao" value={neighborhoodConfig.region || ''} onChange={(value) => setNeighborhoodField('region', value)} />
              <TextField label="Titulo padrao / H1" value={neighborhoodConfig.titleTemplate} onChange={(value) => setNeighborhoodField('titleTemplate', value)} className="md:col-span-2" />
              <TextArea label="Meta descricao padrao" value={neighborhoodConfig.descriptionTemplate} onChange={(value) => setNeighborhoodField('descriptionTemplate', value)} rows={3} className="md:col-span-2" />
              <TextArea label="Introducao padrao" value={neighborhoodConfig.introTemplate} onChange={(value) => setNeighborhoodField('introTemplate', value)} rows={3} className="md:col-span-2" />
              <TextField label="Titulo padrao do CTA" value={neighborhoodConfig.ctaTitle} onChange={(value) => setNeighborhoodField('ctaTitle', value)} className="md:col-span-2" />
              <TextArea label="Texto padrao do CTA" value={neighborhoodConfig.ctaText} onChange={(value) => setNeighborhoodField('ctaText', value)} rows={3} className="md:col-span-2" />
              <TextArea label="Texto padrao de disponibilidade" value={neighborhoodConfig.availabilityText} onChange={(value) => setNeighborhoodField('availabilityText', value)} rows={4} className="md:col-span-2" />
              <TextArea label="Texto padrao do painel lateral" value={neighborhoodConfig.infoPanelText} onChange={(value) => setNeighborhoodField('infoPanelText', value)} rows={3} className="md:col-span-2" />
              <TextField label="Etiqueta padrao da secao de servicos" value={neighborhoodConfig.serviceSectionLabel} onChange={(value) => setNeighborhoodField('serviceSectionLabel', value)} className="md:col-span-2" />
              <TextArea label="Texto padrao da secao de servicos" value={neighborhoodConfig.serviceSectionText} onChange={(value) => setNeighborhoodField('serviceSectionText', value)} rows={3} className="md:col-span-2" />
              <TextField label="Texto padrao do botao do topo" value={neighborhoodConfig.heroButtonText} onChange={(value) => setNeighborhoodField('heroButtonText', value)} />
              <GlobalWhatsappPreview className="md:col-span-2" title="Link padrao do botao do topo usado no site" />
            </div>
          </Section>

          <Section title="CTA e contato da pagina" icon={<Megaphone className="h-5 w-5 text-fuchsia-600" />}>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Texto do icone" value={config.disk.iconText} onChange={(value) => set('disk.iconText', value)} />
              <TextField label="Etiqueta" value={config.disk.label} onChange={(value) => set('disk.label', value)} />
              <TextField label="Titulo" value={config.disk.title} onChange={(value) => set('disk.title', value)} />
              <TextArea label="Texto" value={config.disk.text} onChange={(value) => set('disk.text', value)} rows={3} className="md:col-span-2" />
              <TextField label="Texto do botao" value={config.disk.buttonText} onChange={(value) => set('disk.buttonText', value)} />
              <GlobalWhatsappPreview className="md:col-span-2" title="Contato do botao usado no site" />
            </div>
          </Section>

          <Section title="Bloco de contato" icon={<ImageIcon className="h-5 w-5 text-cyan-600" />}>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Etiqueta" value={config.contact.label} onChange={(value) => set('contact.label', value)} />
              <TextField label="Alt da imagem" value={config.contact.imageAlt} onChange={(value) => set('contact.imageAlt', value)} />
              <TextField label="Titulo" value={config.contact.title} onChange={(value) => set('contact.title', value)} className="md:col-span-2" />
              <TextField label="URL da imagem" value={config.contact.image} onChange={(value) => set('contact.image', value)} className="md:col-span-2" />
              <ImageUploadField label="Upload da imagem de contato" value={config.contact.image} pending={pendingUploads['contact.image']} onSelect={(file) => handleImageSelect('contact.image', file)} onClear={() => clearImage('contact.image')} />
            </div>
            <div className="mt-4">
              <Repeater
                label="Paragrafos"
                items={config.contact.paragraphs}
                onAdd={() => addTextItem('contact.paragraphs')}
                onChange={(index, value) => updateTextItem('contact.paragraphs', index, value)}
                onRemove={(index) => removeTextItem('contact.paragraphs', index)}
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextField label="Label email" value={config.contact.emailLabel} onChange={(value) => set('contact.emailLabel', value)} />
              <TextField label="Email" value={config.contact.email} onChange={(value) => set('contact.email', value)} />
              <TextField label="Texto email" value={config.contact.emailText} onChange={(value) => set('contact.emailText', value)} />
              <TextField label="Nota email" value={config.contact.emailNote} onChange={(value) => set('contact.emailNote', value)} />
              <TextField label="Label telefone" value={config.contact.phoneLabel} onChange={(value) => set('contact.phoneLabel', value)} />
              <GlobalWhatsappPreview className="md:col-span-2" title="Telefone usado no bloco de contato" />
            </div>
          </Section>
          </>
          )}
        </main>
      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        {icon}
        <h3 className="font-black text-slate-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function TextField({ label, value, onChange, className = '', disabled = false }: { label: string; value: string; onChange: (value: string) => void; className?: string; disabled?: boolean }) {
  return (
    <div className={className}>
      <label className={labelClass}>{label}</label>
      <input className={`${inputClass} ${disabled ? 'bg-slate-100 text-slate-500' : ''}`} value={value || ''} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 3, className = '' }: { label: string; value: string; onChange: (value: string) => void; rows?: number; className?: string }) {
  return (
    <div className={className}>
      <label className={labelClass}>{label}</label>
      <textarea className={`${inputClass} resize-y`} rows={rows} value={value || ''} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function RichTextField({
  id,
  label,
  value,
  onChange,
  height = 320,
  placeholder = 'Escreva o conteudo...',
  className = '',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  height?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className={labelClass}>{label}</label>
      <TinyMceEditor
        key={id}
        id={id}
        value={value || ''}
        onChange={onChange}
        height={height}
        placeholder={placeholder}
      />
    </div>
  );
}

function Repeater({ label, items, onAdd, onChange, onRemove }: { label: string; items: string[]; onAdd: () => void; onChange: (index: number, value: string) => void; onRemove: (index: number) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className={labelClass}>{label}</label>
        <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-800">
          <Plus className="h-3 w-3" /> Adicionar
        </button>
      </div>
      <div className="space-y-2">
        {(items || []).map((item, index) => (
          <div key={index} className="flex gap-2">
            <textarea className={`${inputClass} resize-y`} rows={3} value={item || ''} onChange={(event) => onChange(index, event.target.value)} />
            <button type="button" onClick={() => onRemove(index)} className="rounded-lg px-2 text-red-500 hover:bg-red-50">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImageUploadField({ label, value, pending, onSelect, onClear }: { label: string; value: string; pending?: File; onSelect: (file: File) => void; onClear: () => void }) {
  const preview = pending ? URL.createObjectURL(pending) : value;

  return (
    <div>
      <label className={labelClass}>{label}</label>
      <label className="group relative flex min-h-[170px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-violet-300 hover:bg-violet-50/40">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onSelect(file);
          }}
        />
        {preview ? (
          <>
            <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity group-hover:opacity-50" />
            <div className="relative z-10 rounded-xl bg-white/90 px-4 py-3 text-center shadow-sm">
              <Upload className="mx-auto h-5 w-5 text-slate-700" />
              <span className="mt-1 block text-xs font-bold text-slate-900">Trocar imagem</span>
            </div>
          </>
        ) : (
          <div className="text-center text-slate-500">
            <ImageIcon className="mx-auto mb-2 h-7 w-7" />
            <span className="text-xs font-bold">Enviar imagem</span>
          </div>
        )}
      </label>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[10px] text-slate-400" title={pending ? `Upload pendente: ${pending.name}` : value || 'Nenhuma imagem selecionada'}>
          {pending ? `Upload pendente: ${pending.name}` : value || 'Nenhuma imagem selecionada'}
        </span>
        {(value || pending) && (
          <button type="button" onClick={onClear} className="text-[10px] font-black uppercase tracking-wider text-red-500 hover:text-red-600">
            Remover
          </button>
        )}
      </div>
    </div>
  );
}

function mergeOndeConfig(parsed: any): OndeAtendemosConfig {
  return {
    ...fallbackOnde,
    ...parsed,
    seo: { ...fallbackOnde.seo, ...(parsed.seo || {}) },
    hero: { ...fallbackOnde.hero, ...(parsed.hero || {}) },
    intro: { ...fallbackOnde.intro, ...(parsed.intro || {}), paragraphs: parsed.intro?.paragraphs || fallbackOnde.intro.paragraphs },
    areas: { ...fallbackOnde.areas, ...(parsed.areas || {}), items: parsed.areas?.items || [] },
    disk: { ...fallbackOnde.disk, ...(parsed.disk || {}) },
    contact: { ...fallbackOnde.contact, ...(parsed.contact || {}), paragraphs: parsed.contact?.paragraphs || fallbackOnde.contact.paragraphs },
  };
}

async function uploadImage(file: File, usedNames: Set<string>) {
  const ghPath = await uploadFileToDirectory(file, 'public/images', usedNames, 'CMS: Upload imagem onde atendemos', 'jpg');
  return ghPath.replace('public', '');
}

function slugify(value: string) {
  return String(value || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeBasePath(basePath: string) {
  const cleaned = String(basePath || '').trim().replace(/^\/+|\/+$/g, '');
  const hasTemplateParts = /[{}]/.test(cleaned) || /%7b|%7d/i.test(cleaned);
  const safePath = hasTemplateParts ? 'bairros' : cleaned;
  return `/${safePath || 'bairros'}`;
}

function ensureTitleTemplateHasLocation(template: string) {
  const cleaned = String(template || '').trim() || fallbackNeighborhoodConfig.titleTemplate;

  if (cleaned.includes('{cidade}') || cleaned.includes('{estado}')) {
    return cleaned;
  }

  const parts = cleaned.split(/\s+-\s+/);
  if (parts.length > 1) {
    return `${parts[0]}, {cidade} - {estado} - ${parts.slice(1).join(' - ')}`;
  }

  return `${cleaned}, {cidade} - {estado}`;
}

function compactText(value: any) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function getLocalServiceLabel(...values: any[]) {
  for (const value of values) {
    const label = compactText(value)
      .replace(/\s+em\s+.+$/i, '')
      .replace(/\s+no\s+bairro\s+.+$/i, '')
      .replace(/\s+na\s+regiao\s+.+$/i, '')
      .replace(/\s+-\s+.+$/i, '')
      .replace(/\s*\|\s*.+$/i, '')
      .trim();

    if (label) return label;
  }

  return 'Atendimento';
}

function applyTemplate(template: string, neighborhood: string, city = 'Cidade', region = 'UF', siteName = 'Site') {
  return String(template || '')
    .replaceAll('{bairro}', neighborhood)
    .replaceAll('{cidade}', city)
    .replaceAll('{estado}', region)
    .replaceAll('{site}', siteName);
}

function cleanOverrides(overrides: NeighborhoodPageOverrides = {}) {
  return Object.fromEntries(
    Object.entries(overrides)
      .map(([key, value]) => [key, String(value || '').trim()])
      .filter(([, value]) => value),
  ) as NeighborhoodPageOverrides;
}

function cleanPagesData(pagesData: PagesData, ondeConfig: OndeAtendemosConfig): PagesData {
  const allowedSlugs = new Set((ondeConfig.areas.items || []).map((item) => slugify(item.name)).filter(Boolean));
  const pages = Object.fromEntries(
    Object.entries(pagesData.pages || [])
      .filter(([slug]) => allowedSlugs.has(slug))
      .map(([slug, overrides]) => [slug, cleanOverrides(overrides)])
      .filter(([, overrides]) => Object.keys(overrides as NeighborhoodPageOverrides).length > 0),
  );
  return { pages };
}
