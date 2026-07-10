import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save, Sparkles, Wand2 } from 'lucide-react';
import { githubApi } from '../../lib/adminApi';
import { triggerToast } from './CmsToaster';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';

type PageType = 'home' | 'sobre' | 'contato' | 'onde-atendemos' | 'servicos' | 'legal';

type FormState = {
    siteName: string;
    niche: string;
    email: string;
    address: string;
    services: string;
    neighborhoods: string;
    serviceItems: string;
};

const initialForm: FormState = {
    siteName: '',
    niche: '',
    email: '',
    address: '',
    services: '',
    neighborhoods: '',
    serviceItems: '',
};

const pageOptions: Record<PageType, { label: string; dataPath: string; adminPath: string; publicPath: string }> = {
    home: {
        label: 'Home',
        dataPath: 'src/data/home.json',
        adminPath: '/admin/home',
        publicPath: '/',
    },
    sobre: {
        label: 'Sobre',
        dataPath: 'src/data/sobre.json',
        adminPath: '/admin/sobre',
        publicPath: '/sobre',
    },
    contato: {
        label: 'Contato',
        dataPath: 'src/data/contato.json',
        adminPath: '/admin/contato',
        publicPath: '/contato',
    },
    'onde-atendemos': {
        label: 'Onde Atendemos',
        dataPath: 'src/data/ondeAtendemos.json',
        adminPath: '/admin/onde-atendemos',
        publicPath: '/onde-atendemos',
    },
    servicos: {
        label: 'Servicos',
        dataPath: 'src/data/servicos.json',
        adminPath: '/admin/servicos',
        publicPath: '/servicos',
    },
    legal: {
        label: 'Legal',
        dataPath: 'src/data/privacy.json',
        adminPath: '/admin/legal',
        publicPath: '/privacidade',
    },
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20';
const labelClass = 'mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500';

export default function SiteAiRewritePlugin() {
    const [pageType, setPageType] = useState<PageType>('home');
    const [form, setForm] = useState<FormState>(initialForm);
    const [fileSha, setFileSha] = useState('');
    const [pluginsSha, setPluginsSha] = useState('');
    const [pluginsConfig, setPluginsConfig] = useState<any>(null);
    const [neighborhoodPagesSha, setNeighborhoodPagesSha] = useState('');
    const [neighborhoodPagesData, setNeighborhoodPagesData] = useState<any>({ pages: {} });
    const [legalShas, setLegalShas] = useState({ privacy: '', terms: '' });
    const [currentContent, setCurrentContent] = useState<any>(null);
    const [generatedContent, setGeneratedContent] = useState<any>(null);
    const [loadingContent, setLoadingContent] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const selectedPage = pageOptions[pageType];

    useEffect(() => {
        let mounted = true;
        setLoadingContent(true);
        setError('');
        setGeneratedContent(null);

        if (pageType === 'legal') {
            setPluginsConfig(null);
            setPluginsSha('');
            setNeighborhoodPagesSha('');
            setNeighborhoodPagesData({ pages: {} });
            Promise.all([
                githubApi('read', 'src/data/privacy.json'),
                githubApi('read', 'src/data/terms.json'),
            ])
                .then(([privacyData, termsData]) => {
                    if (!mounted) return;
                    setCurrentContent({
                        privacy: JSON.parse(privacyData?.content || '{}'),
                        terms: JSON.parse(termsData?.content || '{}'),
                    });
                    setFileSha('');
                    setLegalShas({
                        privacy: privacyData?.sha || '',
                        terms: termsData?.sha || '',
                    });
                })
                .catch((err) => {
                    if (mounted) setError(err.message);
                })
                .finally(() => {
                    if (mounted) setLoadingContent(false);
                });

            return () => {
                mounted = false;
            };
        }

        if (pageType === 'onde-atendemos') {
            Promise.all([
                githubApi('read', selectedPage.dataPath),
                githubApi('read', 'src/data/pluginsConfig.json'),
                githubApi('read', 'src/data/neighborhoodPages.json').catch(() => ({ content: '{"pages":{}}', sha: '' })),
            ])
                .then(([pageData, pluginsData, neighborhoodPagesData]) => {
                    if (!mounted) return;
                    setCurrentContent(JSON.parse(pageData?.content || '{}'));
                    setFileSha(pageData?.sha || '');
                    setPluginsConfig(JSON.parse(pluginsData?.content || '{}'));
                    setPluginsSha(pluginsData?.sha || '');
                    setNeighborhoodPagesSha(neighborhoodPagesData?.sha || '');
                    setNeighborhoodPagesData(JSON.parse(neighborhoodPagesData?.content || '{"pages":{}}'));
                    setLegalShas({ privacy: '', terms: '' });
                })
                .catch((err) => {
                    if (mounted) setError(err.message);
                })
                .finally(() => {
                    if (mounted) setLoadingContent(false);
                });

            return () => {
                mounted = false;
            };
        }

        setPluginsConfig(null);
        setPluginsSha('');
        setNeighborhoodPagesSha('');
        setNeighborhoodPagesData({ pages: {} });
        githubApi('read', selectedPage.dataPath)
            .then((data) => {
                if (!mounted) return;
                setCurrentContent(JSON.parse(data?.content || '{}'));
                setFileSha(data?.sha || '');
                setLegalShas({ privacy: '', terms: '' });
            })
            .catch((err) => {
                if (mounted) setError(err.message);
            })
            .finally(() => {
                if (mounted) setLoadingContent(false);
            });

        return () => {
            mounted = false;
        };
    }, [selectedPage.dataPath, pageType]);

    const update = (key: keyof FormState, value: string) => {
        setForm(prev => ({ ...prev, [key]: value }));
    };

    const generate = async () => {
        if (!currentContent) return;
        setGenerating(true);
        setError('');
        setGeneratedContent(null);
        triggerToast(`Gerando textos da pagina ${selectedPage.label} com IA...`, 'progress', 25);

        try {
            const response = await fetch('/api/admin/plugins/site-rewriter', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pageType,
                    ...form,
                    currentContent,
                    currentNeighborhoodConfig: pageType === 'onde-atendemos' ? pluginsConfig?.neighborhoodPages : undefined,
                    currentNeighborhoodPages: pageType === 'onde-atendemos' ? neighborhoodPagesData : undefined,
                }),
            });
            const payload = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(payload.error || `Erro ${response.status} ao gerar textos`);

            setGeneratedContent(payload.content);
            triggerToast('Textos gerados. Revise e aplique na pagina.', 'success', 80);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setGenerating(false);
        }
    };

    const applyContent = async () => {
        if (!generatedContent) return;
        setSaving(true);
        setError('');
        triggerToast(`Aplicando textos em ${selectedPage.label}...`, 'progress', 35);

        try {
            if (pageType === 'legal') {
                const [privacyResult, termsResult] = await Promise.all([
                    githubApi('write', 'src/data/privacy.json', {
                        content: JSON.stringify(generatedContent.privacy || {}, null, 2),
                        sha: legalShas.privacy || undefined,
                        message: 'CMS: Reescreve Politica de Privacidade com IA',
                    }),
                    githubApi('write', 'src/data/terms.json', {
                        content: JSON.stringify(generatedContent.terms || {}, null, 2),
                        sha: legalShas.terms || undefined,
                        message: 'CMS: Reescreve Termos de Uso com IA',
                    }),
                ]);

                setCurrentContent(generatedContent);
                setLegalShas({
                    privacy: privacyResult?.sha || '',
                    terms: termsResult?.sha || '',
                });
                setGeneratedContent(null);
                triggerToast('Politica de Privacidade e Termos atualizados!', 'success', 100);
                return;
            }

            if (pageType === 'onde-atendemos') {
                const { neighborhoodPages, neighborhoodPageOverrides, ...pageContent } = generatedContent || {};
                const nextPluginsConfig = {
                    ...(pluginsConfig || {}),
                    neighborhoodPages: {
                        ...((pluginsConfig || {}).neighborhoodPages || {}),
                        ...(neighborhoodPages || {}),
                    },
                };
                const nextNeighborhoodPagesData = neighborhoodPageOverrides || neighborhoodPagesData || { pages: {} };

                const writeOperations = [
                    githubApi('write', selectedPage.dataPath, {
                        content: JSON.stringify(pageContent, null, 2),
                        sha: fileSha || undefined,
                        message: `CMS: Reescreve ${selectedPage.label} com IA`,
                    }),
                    githubApi('write', 'src/data/pluginsConfig.json', {
                        content: JSON.stringify(nextPluginsConfig, null, 4),
                        sha: pluginsSha || undefined,
                        message: 'CMS: Atualiza modelos de bairros com IA',
                    }),
                    neighborhoodPageOverrides
                        ? githubApi('write', 'src/data/neighborhoodPages.json', {
                            content: JSON.stringify(nextNeighborhoodPagesData, null, 4),
                            sha: neighborhoodPagesSha || undefined,
                            message: 'CMS: Atualiza paginas individuais de bairros com IA',
                        })
                        : Promise.resolve(null),
                ];

                const [pageResult, pluginsResult, neighborhoodPagesResult] = await Promise.all(writeOperations);

                setCurrentContent(pageContent);
                setFileSha(pageResult?.sha || '');
                setPluginsConfig(nextPluginsConfig);
                setPluginsSha(pluginsResult?.sha || '');
                if (neighborhoodPageOverrides) {
                    setNeighborhoodPagesData(nextNeighborhoodPagesData);
                    setNeighborhoodPagesSha(neighborhoodPagesResult?.sha || '');
                }
                setGeneratedContent(null);
                triggerToast(`${selectedPage.label}, modelos e paginas de bairros atualizados!`, 'success', 100);
                return;
            }

            const res = await githubApi('write', selectedPage.dataPath, {
                content: JSON.stringify(generatedContent, null, 2),
                sha: fileSha || undefined,
                message: `CMS: Reescreve ${selectedPage.label} com IA`,
            });
            setCurrentContent(generatedContent);
            setFileSha(res?.sha || '');
            setGeneratedContent(null);
            triggerToast(`${selectedPage.label} atualizada com os textos gerados!`, 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    const canGenerate = Boolean(
        form.siteName.trim()
        && form.niche.trim()
        && form.services.trim()
        && currentContent
        && (pageType !== 'onde-atendemos' || pluginsConfig)
        && (pageType !== 'onde-atendemos' || form.neighborhoods.trim())
        && (pageType !== 'servicos' || form.serviceItems.trim())
        && !generating
    );

    const updateGeneratedValue = (path: Array<string | number>, value: any) => {
        setGeneratedContent((previous: any) => {
            const next = JSON.parse(JSON.stringify(previous || {}));
            let target = next;
            for (let i = 0; i < path.length - 1; i++) {
                target = target[path[i]];
            }
            target[path[path.length - 1]] = value;
            return next;
        });
    };

    return (
        <section className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
            <div className="border-b border-violet-100 bg-violet-50/70 p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="max-w-2xl">
                        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-700 shadow-sm">
                            <Sparkles className="h-3.5 w-3.5" />
                            Configuracao do plugin
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">Reescrever paginas com IA</h2>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                            Escolha Home, Sobre, Contato, Onde Atendemos, Servicos ou Legal, preencha os dados do novo site e gere textos usando a OpenAI API Key configurada em Admin &gt; Configuracoes. Telefone, WhatsApp e links de WhatsApp continuam vindo da configuracao global.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <a href={selectedPage.adminPath} className="rounded-xl border border-violet-200 bg-white px-4 py-3 text-sm font-bold text-violet-700 hover:bg-violet-50">
                            Abrir editor {selectedPage.label}
                        </a>
                        <a href={selectedPage.publicPath} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">
                            Ver pagina
                        </a>
                    </div>
                </div>
            </div>

            <div className="border-b border-slate-100 p-6">
                <label className={labelClass}>Pagina que sera gerada</label>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    {(['home', 'sobre', 'contato', 'onde-atendemos', 'servicos', 'legal'] as PageType[]).map((value) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setPageType(value)}
                            className={`rounded-lg px-4 py-2 text-sm font-bold transition-all ${pageType === value ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                            {pageOptions[value].label}
                        </button>
                    ))}
                </div>
                {loadingContent && (
                    <span className="ml-3 inline-flex items-center gap-2 text-sm font-bold text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Carregando {selectedPage.label}
                    </span>
                )}
            </div>

            <div className="grid gap-5 p-6 lg:grid-cols-2">
                <Field label="Nome do site" value={form.siteName} onChange={value => update('siteName', value)} placeholder="Ex: Dental Rainha" />
                <Field label="Nicho" value={form.niche} onChange={value => update('niche', value)} placeholder="Ex: clinica odontologica" />
                <GlobalWhatsappPreview className="lg:col-span-2" title="Telefone e WhatsApp usados nas paginas geradas" />
                <Field label="Email" value={form.email} onChange={value => update('email', value)} placeholder="Ex: contato@seudominio.com.br" />
                <div className="lg:col-span-2">
                    <Field label="Endereco/regiao" value={form.address} onChange={value => update('address', value)} placeholder="Ex: Ribeirao Preto - SP" />
                </div>
                {pageType === 'onde-atendemos' && (
                    <div className="lg:col-span-2">
                        <label className={labelClass}>Bairros atendidos</label>
                        <textarea
                            className={`${inputClass} min-h-[150px] resize-y`}
                            value={form.neighborhoods}
                            onChange={event => update('neighborhoods', event.target.value)}
                            placeholder={'Ex:\nCentro\nVila Nova\nJardim America'}
                        />
                        <p className="mt-2 text-xs font-medium text-slate-500">Cole um bairro novo por linha. Ao aplicar, bairros já cadastrados serão mantidos e os novos serão acrescentados sem duplicar.</p>
                    </div>
                )}
                {pageType === 'servicos' && (
                    <div className="lg:col-span-2">
                        <label className={labelClass}>Servicos que serao criados</label>
                        <textarea
                            className={`${inputClass} min-h-[150px] resize-y`}
                            value={form.serviceItems}
                            onChange={event => update('serviceItems', event.target.value)}
                            placeholder={'Ex:\nGuincho leve\nGuincho pesado\nGuincho para motos'}
                        />
                        <p className="mt-2 text-xs font-medium text-slate-500">Cole um servico novo por linha. Ao aplicar, serviços já cadastrados serão mantidos e os novos serão acrescentados sem duplicar.</p>
                    </div>
                )}
                <div className="lg:col-span-2">
                    <label className={labelClass}>Servicos</label>
                    <textarea
                        className={`${inputClass} min-h-[120px] resize-y`}
                        value={form.services}
                        onChange={event => update('services', event.target.value)}
                        placeholder="Ex: implantes dentarios, clareamento, aparelho ortodontico, limpeza, lentes de contato dental"
                    />
                </div>
            </div>

            {error && (
                <div className="mx-6 mb-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            {generatedContent && (
                <div className="mx-6 mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="mb-4 flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            <div>
                                <h3 className="font-bold text-emerald-900">Textos gerados e prontos para aplicar</h3>
                            <p className="text-sm text-emerald-700">Revise e edite todos os campos antes de substituir o conteudo de Admin &gt; {selectedPage.label}.</p>
                            </div>
                        </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-4">
                        <GeneratedContentEditor value={generatedContent} path={[]} onChange={updateGeneratedValue} />
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-slate-500">
                    Imagens, URLs e estrutura da pagina sao preservadas. O plugin nao altera telefone, WhatsApp nem links de WhatsApp; esses dados ficam travados em Admin &gt; Configuracoes.
                </p>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={generate}
                        disabled={!canGenerate}
                        className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-violet-600/20 hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                        {generating ? 'Gerando...' : `Gerar ${selectedPage.label}`}
                    </button>
                    <button
                        type="button"
                        onClick={applyContent}
                        disabled={!generatedContent || saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        {saving ? 'Aplicando...' : `Aplicar em ${selectedPage.label}`}
                    </button>
                </div>
            </div>
        </section>
    );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <input className={inputClass} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder || ''} />
        </div>
    );
}

function GeneratedContentEditor({ value, path, onChange }: { value: any; path: Array<string | number>; onChange: (path: Array<string | number>, value: any) => void }) {
    if (Array.isArray(value)) {
        return (
            <div className="space-y-4">
                {value.map((item, index) => (
                    <div key={index} className="border-l-2 border-emerald-100 pl-4">
                        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-700">{pathToLabel([...path, index])}</div>
                        <GeneratedContentEditor value={item} path={[...path, index]} onChange={onChange} />
                    </div>
                ))}
            </div>
        );
    }

    if (value && typeof value === 'object') {
        return (
            <div className="space-y-5">
                {Object.entries(value).map(([key, child]) => (
                    <div key={key} className={path.length ? 'border-l-2 border-slate-100 pl-4' : ''}>
                        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{pathToLabel([...path, key])}</div>
                        <GeneratedContentEditor value={child} path={[...path, key]} onChange={onChange} />
                    </div>
                ))}
            </div>
        );
    }

    if (typeof value === 'boolean') {
        return (
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={value} onChange={event => onChange(path, event.target.checked)} />
                {value ? 'Ativo' : 'Inativo'}
            </label>
        );
    }

    if (typeof value === 'number') {
        return (
            <input
                type="number"
                className={inputClass}
                value={value}
                onChange={event => onChange(path, Number(event.target.value))}
            />
        );
    }

    const stringValue = value == null ? '' : String(value);
    const multiline = stringValue.length > 90 || stringValue.includes('\n');

    if (multiline) {
        return (
            <textarea
                className={`${inputClass} min-h-[96px] resize-y`}
                value={stringValue}
                onChange={event => onChange(path, event.target.value)}
            />
        );
    }

    return (
        <input className={inputClass} value={stringValue} onChange={event => onChange(path, event.target.value)} />
    );
}

function pathToLabel(path: Array<string | number>) {
    if (!path.length) return 'Conteudo gerado';

    return path
        .map((part) => typeof part === 'number' ? `[${part + 1}]` : part.replace(/([A-Z])/g, ' $1'))
        .join(' > ');
}
