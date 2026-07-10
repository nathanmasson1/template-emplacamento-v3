import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, Loader2, Save, Trash2 } from 'lucide-react';
import { githubApi } from '../../lib/adminApi';
import { triggerToast } from '../../components/admin/CmsToaster';
import type { NeighborhoodPageItem, NeighborhoodPageOverrides, NeighborhoodPagesConfig } from '../../lib/neighborhoodPages';

const CONFIG_PATH = 'src/data/pluginsConfig.json';
const PAGES_PATH = 'src/data/neighborhoodPages.json';

const fallbackConfig: NeighborhoodPagesConfig = {
  enabled: true,
  linkOnHome: true,
  basePath: '/bairros',
  titleTemplate: 'Caçamba no bairro {bairro} em {cidade} - {estado}',
  descriptionTemplate: 'Locação de caçamba no bairro {bairro}, em {cidade} - {estado}, para obras, reformas, limpeza de terrenos e retirada de entulho.',
  introTemplate: 'Precisa de caçamba no bairro {bairro}? Atendemos {cidade} - {estado} com orientação para escolha da caçamba, entrega combinada e retirada programada conforme disponibilidade.',
  ctaTitle: 'Solicite uma caçamba no bairro {bairro}',
  ctaText: 'Chame no WhatsApp, informe o endereço no bairro {bairro}, tipo de resíduo e melhor data para atendimento.',
  ctaButtonText: 'Pedir orçamento pelo WhatsApp',
  availabilityText: 'O atendimento depende da disponibilidade por endereco, tipo de projeto e agenda de instalacao. Para confirmar a melhor opcao, envie uma mensagem com o bairro, medidas aproximadas e prazo desejado.',
  infoPanelText: 'Fabricacao e instalacao combinadas conforme disponibilidade da equipe.',
  serviceSectionLabel: 'Serviços disponíveis',
  serviceSectionText: 'Veja os serviços disponíveis para atendimento no bairro {bairro}.',
  heroButtonText: 'Fale Conosco',
  heroButtonHref: '',
};

type PagesData = {
  pages: Record<string, NeighborhoodPageOverrides>;
};

interface Props {
  pages: NeighborhoodPageItem[];
}

export default function SettingsNeighborhoodPages({ pages }: Props) {
  const [config, setConfig] = useState<NeighborhoodPagesConfig>(fallbackConfig);
  const [fullConfig, setFullConfig] = useState<any>(null);
  const [configFileSha, setConfigFileSha] = useState('');
  const [pagesData, setPagesData] = useState<PagesData>({ pages: {} });
  const [pagesFileSha, setPagesFileSha] = useState('');
  const [selectedSlug, setSelectedSlug] = useState(pages[0]?.slug || '');
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      githubApi('read', CONFIG_PATH),
      githubApi('read', PAGES_PATH).catch(() => ({ content: '{"pages":{}}', sha: '' })),
    ])
      .then(([configFile, pagesFile]) => {
        const parsedConfig = JSON.parse(configFile.content || '{}');
        const parsedPages = JSON.parse(pagesFile.content || '{"pages":{}}');

        setFullConfig(parsedConfig);
        setConfigFileSha(configFile.sha);
        setPagesFileSha(pagesFile.sha || '');
        setPagesData({ pages: parsedPages.pages || {} });
        setConfig({
          ...fallbackConfig,
          ...(parsedConfig.neighborhoodPages || {}),
          enabled: parsedConfig.neighborhoodPages?.enabled !== false,
          linkOnHome: parsedConfig.neighborhoodPages?.linkOnHome !== false,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedPage = useMemo(
    () => pages.find((page) => page.slug === selectedSlug) || pages[0],
    [pages, selectedSlug],
  );

  const currentPageData = selectedPage ? (pagesData.pages[selectedPage.slug] || {}) : {};

  const defaultTexts = useMemo(() => {
    if (!selectedPage) return null;
    const city = 'Caxias do Sul';
    const region = 'RS';
    const siteName = 'Caçamba Caxias do Sul';

    return {
      title: applyTemplate(config.titleTemplate, selectedPage.name, city, region, siteName),
      description: applyTemplate(config.descriptionTemplate, selectedPage.name, city, region, siteName),
      intro: applyTemplate(config.introTemplate, selectedPage.name, city, region, siteName),
      bodyText: selectedPage.description,
      ctaTitle: applyTemplate(config.ctaTitle, selectedPage.name, city, region, siteName),
      ctaText: applyTemplate(config.ctaText, selectedPage.name, city, region, siteName),
      ctaButtonText: config.ctaButtonText,
      availabilityText: applyTemplate(config.availabilityText, selectedPage.name, city, region, siteName),
      infoPanelTitle: selectedPage.name,
      infoPanelLocation: [city, region].filter(Boolean).join(' - '),
      infoPanelText: applyTemplate(config.infoPanelText, selectedPage.name, city, region, siteName),
      serviceSectionLabel: applyTemplate(config.serviceSectionLabel, selectedPage.name, city, region, siteName),
      serviceSectionText: applyTemplate(config.serviceSectionText, selectedPage.name, city, region, siteName),
      heroButtonText: applyTemplate(config.heroButtonText, selectedPage.name, city, region, siteName),
      heroButtonHref: applyTemplate(config.heroButtonHref, selectedPage.name, city, region, siteName),
    };
  }, [config, selectedPage]);

  const updateConfig = (key: keyof NeighborhoodPagesConfig, value: string | boolean) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const updatePageField = (key: keyof NeighborhoodPageOverrides, value: string) => {
    if (!selectedPage) return;
    setPagesData((current) => ({
      pages: {
        ...current.pages,
        [selectedPage.slug]: {
          ...(current.pages[selectedPage.slug] || {}),
          [key]: value,
        },
      },
    }));
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setError('');
    triggerToast('Salvando configuração do plugin...', 'progress', 30);

    try {
      const updated = {
        ...fullConfig,
        neighborhoodPages: {
          ...config,
          basePath: normalizeBasePath(config.basePath),
        },
      };

      const res = await githubApi('write', CONFIG_PATH, {
        content: JSON.stringify(updated, null, 4),
        sha: configFileSha,
        message: 'CMS: Update neighborhood pages settings',
      });

      setConfigFileSha(res.sha || configFileSha);
      setFullConfig(updated);
      setConfig(updated.neighborhoodPages);
      triggerToast('Configuração dos bairros salva!', 'success', 100);
    } catch (err: any) {
      setError(err.message);
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSavePage = async () => {
    if (!selectedPage) return;
    setSavingPage(true);
    setError('');
    triggerToast(`Salvando página de ${selectedPage.name}...`, 'progress', 30);

    try {
      const cleaned = cleanOverrides(pagesData.pages[selectedPage.slug] || {});
      const nextPages = { ...pagesData.pages };

      if (Object.keys(cleaned).length > 0) {
        nextPages[selectedPage.slug] = cleaned;
      } else {
        delete nextPages[selectedPage.slug];
      }

      const updated = { pages: nextPages };
      const res = await githubApi('write', PAGES_PATH, {
        content: JSON.stringify(updated, null, 4),
        ...(pagesFileSha ? { sha: pagesFileSha } : {}),
        message: `CMS: Update neighborhood page ${selectedPage.slug}`,
      });

      setPagesFileSha(res.sha || pagesFileSha);
      setPagesData(updated);
      triggerToast(`Página de ${selectedPage.name} salva!`, 'success', 100);
    } catch (err: any) {
      setError(err.message);
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setSavingPage(false);
    }
  };

  const handleClearPage = () => {
    if (!selectedPage) return;
    setPagesData((current) => {
      const nextPages = { ...current.pages };
      delete nextPages[selectedPage.slug];
      return { pages: nextPages };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400 bg-white rounded-3xl border border-slate-200">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-violet-500" />
        <p className="font-medium animate-pulse">Carregando configurações...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ToggleCard
          title="Gerar páginas individuais"
          description="Cria URLs públicas para cada bairro cadastrado."
          enabled={config.enabled}
          onClick={() => updateConfig('enabled', !config.enabled)}
        />
        <ToggleCard
          title="Linkar bairros na home"
          description="Transforma a lista de bairros da home em links."
          enabled={config.linkOnHome}
          onClick={() => updateConfig('linkOnHome', !config.linkOnHome)}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div>
          <h3 className="font-bold text-slate-800">Configurações globais</h3>
          <p className="text-sm text-slate-500 mt-0.5">Os modelos abaixo continuam servindo como padrão para bairros sem edição individual.</p>
        </div>

        <TextField label="Caminho base" value={config.basePath} onChange={(value) => updateConfig('basePath', value)} placeholder="/bairros" helper="Exemplo: /bairros/sao-pelegrino/" />
        <TextField label="Título padrão / H1" value={config.titleTemplate} onChange={(value) => updateConfig('titleTemplate', value)} />
        <TextArea label="Meta descrição padrão" value={config.descriptionTemplate} onChange={(value) => updateConfig('descriptionTemplate', value)} />
        <TextArea label="Introdução padrão" value={config.introTemplate} onChange={(value) => updateConfig('introTemplate', value)} rows={4} />
        <TextField label="Título padrão do CTA" value={config.ctaTitle} onChange={(value) => updateConfig('ctaTitle', value)} />
        <TextArea label="Texto padrão do CTA" value={config.ctaText} onChange={(value) => updateConfig('ctaText', value)} />
        <TextField label="Botão padrão do CTA" value={config.ctaButtonText} onChange={(value) => updateConfig('ctaButtonText', value)} />
        <TextArea label="Texto padrão de disponibilidade" value={config.availabilityText} onChange={(value) => updateConfig('availabilityText', value)} rows={4} />
        <TextArea label="Texto padrão do painel lateral" value={config.infoPanelText} onChange={(value) => updateConfig('infoPanelText', value)} rows={3} />
        <TextField label="Etiqueta padrão da seção de serviços" value={config.serviceSectionLabel} onChange={(value) => updateConfig('serviceSectionLabel', value)} />
        <TextArea label="Texto padrão da seção de serviços" value={config.serviceSectionText} onChange={(value) => updateConfig('serviceSectionText', value)} rows={3} />
        <TextField label="Texto padrão do botão do topo" value={config.heroButtonText} onChange={(value) => updateConfig('heroButtonText', value)} />
        <TextField label="Link padrão do botão do topo" value={config.heroButtonHref} onChange={(value) => updateConfig('heroButtonHref', value)} />

        <button
          onClick={handleSaveConfig}
          disabled={savingConfig}
          className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-sm shadow-violet-600/20"
        >
          {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {savingConfig ? 'Salvando...' : 'Salvar configurações globais'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 h-fit">
          <div className="mb-4">
            <h3 className="font-bold text-slate-800">Bairros</h3>
            <p className="text-sm text-slate-500 mt-0.5">{pages.length} páginas encontradas.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {pages.map((page) => {
              const edited = Boolean(pagesData.pages[page.slug] && Object.keys(cleanOverrides(pagesData.pages[page.slug])).length);
              return (
                <button
                  key={page.slug}
                  type="button"
                  onClick={() => setSelectedSlug(page.slug)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition-all ${selectedPage?.slug === page.slug ? 'border-violet-300 bg-violet-50 text-violet-800' : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
                >
                  <span className="block text-sm font-bold">{page.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{edited ? 'Editado individualmente' : page.url}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          {selectedPage && defaultTexts ? (
            <>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">Editar {selectedPage.name}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">Os campos já vêm preenchidos com o texto automático do bairro para você editar direto.</p>
                </div>
                <a className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50" href={selectedPage.url} target="_blank" rel="noopener noreferrer">
                  Ver página <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              <TextField label="Título / H1" value={currentPageData.title || defaultTexts.title} onChange={(value) => updatePageField('title', value)} />
              <TextArea label="Meta descrição / texto do hero" value={currentPageData.description || defaultTexts.description} onChange={(value) => updatePageField('description', value)} />
              <TextArea label="Introdução" value={currentPageData.intro || defaultTexts.intro} onChange={(value) => updatePageField('intro', value)} rows={4} />
              <TextArea label="Texto principal" value={currentPageData.bodyText || defaultTexts.bodyText} onChange={(value) => updatePageField('bodyText', value)} rows={4} />
              <TextField label="Título do CTA" value={currentPageData.ctaTitle || defaultTexts.ctaTitle} onChange={(value) => updatePageField('ctaTitle', value)} />
              <TextArea label="Texto do CTA" value={currentPageData.ctaText || defaultTexts.ctaText} onChange={(value) => updatePageField('ctaText', value)} />
              <TextField label="Texto do botão" value={currentPageData.ctaButtonText || defaultTexts.ctaButtonText} onChange={(value) => updatePageField('ctaButtonText', value)} />
              <TextArea label="Texto de disponibilidade" value={currentPageData.availabilityText || defaultTexts.availabilityText} onChange={(value) => updatePageField('availabilityText', value)} rows={4} />
              <TextField label="Título do painel lateral" value={currentPageData.infoPanelTitle || defaultTexts.infoPanelTitle} onChange={(value) => updatePageField('infoPanelTitle', value)} />
              <TextField label="Localização do painel lateral" value={currentPageData.infoPanelLocation || defaultTexts.infoPanelLocation} onChange={(value) => updatePageField('infoPanelLocation', value)} />
              <TextArea label="Texto do painel lateral" value={currentPageData.infoPanelText || defaultTexts.infoPanelText} onChange={(value) => updatePageField('infoPanelText', value)} rows={3} />
              <TextField label="Etiqueta da seção de serviços" value={currentPageData.serviceSectionLabel || defaultTexts.serviceSectionLabel} onChange={(value) => updatePageField('serviceSectionLabel', value)} />
              <TextArea label="Texto da seção de serviços" value={currentPageData.serviceSectionText || defaultTexts.serviceSectionText} onChange={(value) => updatePageField('serviceSectionText', value)} rows={3} />
              <TextField label="Texto do botão do topo" value={currentPageData.heroButtonText || defaultTexts.heroButtonText} onChange={(value) => updatePageField('heroButtonText', value)} />
              <TextField label="Link do botão do topo" value={currentPageData.heroButtonHref || defaultTexts.heroButtonHref} onChange={(value) => updatePageField('heroButtonHref', value)} />

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleSavePage}
                  disabled={savingPage}
                  className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-sm shadow-violet-600/20"
                >
                  {savingPage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {savingPage ? 'Salvando...' : 'Salvar esta página'}
                </button>
                <button
                  type="button"
                  onClick={handleClearPage}
                  className="border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-600 px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                  Limpar edição
                </button>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-slate-500">Cadastre bairros na home ou em Onde Atendemos para editar páginas individuais.</div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 border-l-4 border-red-500 text-sm font-medium rounded-r-xl flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}
        </div>
      )}
    </div>
  );
}

function ToggleCard({ title, description, enabled, onClick }: { title: string; description: string; enabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left flex items-center justify-between gap-4">
      <div>
        <h3 className="font-bold text-slate-800">{title}</h3>
        <p className="text-sm text-slate-500 mt-0.5">{description}</p>
      </div>
      <div className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${enabled ? 'bg-violet-600' : 'bg-slate-200'}`}>
        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'left-7' : 'left-1'}`} />
      </div>
    </button>
  );
}

function TextField({ label, value, onChange, placeholder = '', helper = '' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; helper?: string }) {
  const inputClass = 'w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all shadow-sm';
  const labelClass = 'block text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1';
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input className={inputClass} value={value || ''} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {helper && <p className="text-xs text-slate-400 mt-2">{helper}</p>}
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder = '', rows = 3 }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; rows?: number }) {
  const inputClass = 'w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all shadow-sm resize-y';
  const labelClass = 'block text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1';
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <textarea className={inputClass} rows={rows} value={value || ''} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function normalizeBasePath(basePath: string) {
  const cleaned = String(basePath || '').trim().replace(/^\/+|\/+$/g, '');
  return `/${cleaned || 'bairros'}`;
}

function applyTemplate(template: string, neighborhood: string, city: string, region: string, siteName: string) {
  return String(template || '')
    .replaceAll('{bairro}', neighborhood)
    .replaceAll('{cidade}', city)
    .replaceAll('{estado}', region)
    .replaceAll('{site}', siteName);
}

function cleanOverrides(overrides: NeighborhoodPageOverrides) {
  return Object.fromEntries(
    Object.entries(overrides)
      .map(([key, value]) => [key, String(value || '').trim()])
      .filter(([, value]) => value),
  ) as NeighborhoodPageOverrides;
}
