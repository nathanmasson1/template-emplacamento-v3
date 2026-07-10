import React, { useEffect, useState } from 'react';
import {
    AlertCircle,
    ChevronDown,
    ChevronUp,
    Image as ImageIcon,
    Loader2,
    Megaphone,
    Phone,
    Plus,
    Save,
    Search,
    Trash2,
    Upload,
    Wrench,
    Eye,
    EyeOff,
} from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';
import { uploadFileToDirectory } from '../../lib/adminUploads';
import { TinyMceEditor } from './RichTextEditor';

type ProcessStep = { title: string; text: string };
type FaqItem = { question: string; answer: string };
type ContentSection = { title: string; text: string };
type ServiceDetail = {
    heroTitle: string;
    heroSubtitle: string;
    heroImage: string;
    contentTitle: string;
    introParagraphs: string[];
    sections: ContentSection[];
    faqTitle: string;
    faqItems: FaqItem[];
    aboutTitle: string;
    aboutParagraphs: string[];
    aboutImage: string;
    benefits: string[];
    schemaJsonLd: string;
};
type ServiceItem = {
    id: string;
    slug: string;
    enabled: boolean;
    featuredOnHome: boolean;
    icon: string;
    title: string;
    text: string;
    image: string;
    imageAlt: string;
    detail: ServiceDetail;
};
type ServicosConfig = {
    seo: { title: string; description: string; image: string };
    schemaJsonLd: string;
    contactInfo: { phoneDisplay: string; phoneDigits: string; whatsappMessage: string; city: string; region: string; siteUrl: string };
    hero: { label: string; title: string; subtitle: string; image: string; imageAlt: string; primaryButtonText: string; secondaryButtonText: string };
    intro: { label: string; title: string; subtitle: string; image: string; imageAlt: string; paragraphs: string[] };
    services: { label: string; title: string; subtitle: string; buttonText: string; items: ServiceItem[] };
    process: { label: string; title: string; subtitle: string; steps: ProcessStep[] };
    cta: { iconText: string; label: string; title: string; text: string; buttonText: string };
    faq: { label: string; title: string; subtitle: string; items: FaqItem[] };
    contact: { label: string; title: string; text: string; cardLabel: string; buttonText: string };
};

const inputClass = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm';
const labelClass = 'block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5';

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

function plainTextToHtml(value: string) {
    return String(value || '')
        .split(/\n\s*\n/)
        .map(part => part.trim())
        .filter(Boolean)
        .map(part => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
        .join('');
}

function richTextValue(value: string) {
    const text = String(value || '').trim();
    if (!text) return '';
    return hasHtml(text) ? text : plainTextToHtml(text);
}

function richTextFromParagraphs(items: string[]) {
    return (items || []).map(richTextValue).join('');
}

function richTextFromSections(items: ContentSection[]) {
    return (items || [])
        .map(section => {
            const title = String(section?.title || '').trim();
            const heading = title ? `<h2>${escapeHtml(title)}</h2>` : '';
            return `${heading}${richTextValue(section?.text || '')}`;
        })
        .join('');
}

function unifiedDetailContent(detail: ServiceDetail) {
    return `${richTextFromParagraphs(detail.introParagraphs)}${richTextFromSections(detail.sections)}`;
}

function extractJsonLd(value: string) {
    const text = String(value || '').trim();
    const match = text.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
    return (match ? match[1] : text).trim();
}

function parseJsonLd(value: string) {
    const text = extractJsonLd(value);
    if (!text) return null;
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') throw new Error('O schema precisa ser um objeto ou array JSON.');
    return parsed;
}

function formatJsonLd(value: string) {
    const parsed = parseJsonLd(value);
    return parsed ? JSON.stringify(parsed, null, 2) : '';
}

function jsonLdError(value: string) {
    if (!String(value || '').trim()) return '';
    try {
        parseJsonLd(value);
        return '';
    } catch (err: any) {
        return err?.message || 'JSON invalido.';
    }
}

function editorId(...parts: Array<string | number>) {
    return parts.join('-').replace(/[^a-zA-Z0-9_-]/g, '-');
}

function slugify(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function serviceDetailDefaults(item: Partial<ServiceItem>): ServiceDetail {
    const title = item.title || 'Novo servico';
    return {
        heroTitle: item.detail?.heroTitle || `${title} em Ribeirao Preto`,
        heroSubtitle: item.detail?.heroSubtitle || item.text || '',
        heroImage: item.detail?.heroImage || item.image || '',
        contentTitle: item.detail?.contentTitle || `${title} com qualidade e agilidade`,
        introParagraphs: item.detail?.introParagraphs || [
            `Descreva a experiencia, as aplicacoes e os diferenciais de ${title.toLowerCase()}.`,
            'Explique os materiais utilizados, o processo de fabricacao e a instalacao.',
        ],
        sections: item.detail?.sections || [
            { title: `O que e ${title.toLowerCase()}`, text: 'Adicione aqui o conteudo desta secao.' },
            { title: `Quanto custa ${title.toLowerCase()}`, text: 'Explique os fatores que influenciam o orcamento.' },
        ],
        faqTitle: item.detail?.faqTitle || `Duvidas comuns sobre ${title.toLowerCase()}`,
        faqItems: item.detail?.faqItems || [
            { question: 'Como funciona o processo de instalacao?', answer: 'Descreva o processo de medicao, fabricacao e instalacao.' },
            { question: 'Como solicitar um orcamento?', answer: 'Informe como o cliente deve enviar medidas, fotos ou projeto.' },
        ],
        aboutTitle: item.detail?.aboutTitle || 'Quem somos',
        aboutParagraphs: item.detail?.aboutParagraphs || [
            'Apresente a empresa, sua experiencia e forma de trabalho.',
            'Destaque qualidade, atendimento e compromisso com o projeto.',
        ],
        aboutImage: item.detail?.aboutImage || '/images/esquadrias-instalacao.png',
        benefits: item.detail?.benefits || ['Projetos sob medida', 'Instalacao profissional', 'Garantia de qualidade', 'Equipe especializada'],
        schemaJsonLd: item.detail?.schemaJsonLd || '',
    };
}

const fallbackConfig: ServicosConfig = {
    seo: { title: 'Servicos de Esquadrias de Aluminio em Ribeirao Preto', description: '', image: '/images/esquadrias-fachada.png' },
    schemaJsonLd: '',
    contactInfo: { phoneDisplay: '(16) 99999-9999', phoneDigits: '5516999999999', whatsappMessage: 'Ola! Gostaria de solicitar um orcamento para esquadrias de aluminio.', city: 'Ribeirao Preto', region: 'SP', siteUrl: 'https://esquadriasaluminiorp.com.br' },
    hero: { label: '', title: 'Servicos', subtitle: '', image: '/images/esquadrias-hero.png', imageAlt: '', primaryButtonText: 'Solicitar orcamento', secondaryButtonText: '(16) 99999-9999' },
    intro: { label: 'O que fazemos', title: '', subtitle: '', image: '/images/esquadrias-instalacao.png', imageAlt: '', paragraphs: [] },
    services: { label: 'Servicos', title: '', subtitle: '', buttonText: 'Saiba mais', items: [] },
    process: { label: 'Como funciona', title: '', subtitle: '', steps: [] },
    cta: { iconText: '24h', label: 'Atendimento rapido', title: '', text: '', buttonText: 'Chamar no WhatsApp' },
    faq: { label: 'Perguntas frequentes', title: '', subtitle: '', items: [] },
    contact: { label: 'Orcamento', title: '', text: '', cardLabel: 'Fale agora', buttonText: 'Receber orcamento' },
};

function mergeConfig(parsed: any): ServicosConfig {
    return {
        ...fallbackConfig,
        ...parsed,
        seo: { ...fallbackConfig.seo, ...(parsed.seo || {}) },
        schemaJsonLd: parsed.schemaJsonLd || '',
        contactInfo: { ...fallbackConfig.contactInfo, ...(parsed.contactInfo || {}) },
        hero: { ...fallbackConfig.hero, ...(parsed.hero || {}) },
        intro: { ...fallbackConfig.intro, ...(parsed.intro || {}), paragraphs: parsed.intro?.paragraphs || [] },
        services: {
            ...fallbackConfig.services,
            ...(parsed.services || {}),
            items: (parsed.services?.items || []).map((item: Partial<ServiceItem>, index: number) => ({
                id: item.id || `servico-${Date.now()}-${index}`,
                slug: item.slug || slugify(item.title || `servico-${index + 1}`),
                enabled: item.enabled !== false,
                featuredOnHome: item.featuredOnHome === true,
                icon: item.icon || String(index + 1).padStart(2, '0'),
                title: item.title || 'Novo servico',
                text: item.text || '',
                image: item.image || '',
                imageAlt: item.imageAlt || '',
                detail: serviceDetailDefaults(item),
            })),
        },
        process: { ...fallbackConfig.process, ...(parsed.process || {}), steps: parsed.process?.steps || [] },
        cta: { ...fallbackConfig.cta, ...(parsed.cta || {}) },
        faq: { ...fallbackConfig.faq, ...(parsed.faq || {}), items: parsed.faq?.items || [] },
        contact: { ...fallbackConfig.contact, ...(parsed.contact || {}) },
    };
}

function SectionCard({ title, icon, children, defaultOpen = false }: { title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between p-6 text-left transition-colors hover:bg-slate-50">
                <div className="flex items-center gap-3">
                    {icon}
                    <h3 className="text-base font-bold text-slate-800">{title}</h3>
                </div>
                {open ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
            </button>
            {open && <div className="border-t border-slate-100 px-6 pb-6 pt-4">{children}</div>}
        </div>
    );
}

function TextInput({ label, value, onChange, placeholder = '' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <input className={inputClass} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
        </div>
    );
}

function TextArea({ label, value, onChange, rows = 3, placeholder = '' }: { label: string; value: string; onChange: (value: string) => void; rows?: number; placeholder?: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <textarea className={`${inputClass} resize-y`} rows={rows} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
        </div>
    );
}

function SchemaJsonLdEditor({
    value,
    onChange,
    title = 'Schema JSON-LD da pagina',
    emptyText = 'Sem schema personalizado para esta pagina.',
    validText = 'Schema valido. Sera publicado nesta pagina individual.',
}: {
    value: string;
    onChange: (value: string) => void;
    title?: string;
    emptyText?: string;
    validText?: string;
}) {
    const error = jsonLdError(value);

    const handleFormat = () => {
        try {
            onChange(formatJsonLd(value));
            triggerToast('Schema JSON-LD formatado.', 'success', 100);
        } catch (err: any) {
            triggerToast(`Schema invalido: ${err.message}`, 'error');
        }
    };

    const handleBlur = () => {
        if (!String(value || '').trim()) return;
        try {
            onChange(formatJsonLd(value));
        } catch {
            // Mantem o conteudo colado para o usuario corrigir sem perder nada.
        }
    };

    return (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h6 className="text-sm font-bold text-slate-700">{title}</h6>
                    <p className="mt-1 text-xs text-slate-500">Cole JSON puro ou o bloco completo com script application/ld+json.</p>
                </div>
                <button type="button" onClick={handleFormat} className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
                    Formatar JSON
                </button>
            </div>
            <textarea
                className={`${inputClass} min-h-[260px] resize-y font-mono text-xs leading-relaxed`}
                value={value || ''}
                onBlur={handleBlur}
                onChange={e => onChange(e.target.value)}
                spellCheck={false}
                placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "Service",\n  "name": "Nome do servico"\n}`}
            />
            {error ? (
                <div className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    JSON invalido: {error}
                </div>
            ) : value?.trim() ? (
                <p className="mt-2 text-xs font-bold text-emerald-600">{validText}</p>
            ) : (
                <p className="mt-2 text-xs text-slate-400">{emptyText}</p>
            )}
        </div>
    );
}

function ImageUploadField({ label, value, pending, onSelect, onClear }: {
    label: string;
    value: string;
    pending?: File;
    onSelect: (file: File) => void;
    onClear: () => void;
}) {
    const preview = pending ? URL.createObjectURL(pending) : value;
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <label className="group relative flex min-h-[170px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40">
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onSelect(file);
                }} />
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
                <span className="min-w-0 truncate text-[10px] text-slate-400" title={pending ? `Upload pendente: ${pending.name}` : (value || 'Nenhuma imagem selecionada')}>
                    {pending ? `Upload pendente: ${pending.name}` : (value || 'Nenhuma imagem selecionada')}
                </span>
                {(value || pending) && <button type="button" onClick={onClear} className="text-[10px] font-bold uppercase tracking-wider text-red-500 hover:text-red-600">Remover</button>}
            </div>
        </div>
    );
}

function EditableTextList({
    title,
    items,
    onAdd,
    onChange,
    onRemove,
    compact = false,
}: {
    title: string;
    items: string[];
    onAdd: () => void;
    onChange: (index: number, value: string) => void;
    onRemove: (index: number) => void;
    compact?: boolean;
}) {
    return (
        <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
                <h6 className="text-sm font-bold text-slate-700">{title}</h6>
                <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">
                    <Plus className="h-3 w-3" />Adicionar
                </button>
            </div>
            {items.map((item, index) => (
                <div key={`${title}-${index}`} className="flex gap-3">
                    {compact ? (
                        <input className={inputClass} value={item} onChange={e => onChange(index, e.target.value)} />
                    ) : (
                        <textarea className={`${inputClass} resize-y`} rows={2} value={item} onChange={e => onChange(index, e.target.value)} />
                    )}
                    <button type="button" onClick={() => onRemove(index)} className="rounded-xl border border-red-200 px-3 text-red-500 hover:bg-red-50" aria-label={`Remover item de ${title}`}>
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}

export default function ServicosEditor() {
    const [config, setConfig] = useState<ServicosConfig | null>(null);
    const [fileSha, setFileSha] = useState('');
    const [pendingUploads, setPendingUploads] = useState<Record<string, File>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [selectedServiceId, setSelectedServiceId] = useState('');
    const [serviceSearch, setServiceSearch] = useState('');

    useEffect(() => {
        githubApi('read', 'src/data/servicos.json')
            .then(data => {
                const nextConfig = mergeConfig(JSON.parse(data?.content || '{}'));
                setConfig(nextConfig);
                setSelectedServiceId(nextConfig.services.items[0]?.id || '');
                setFileSha(data.sha);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    const set = (path: string, value: any) => {
        setConfig(prev => {
            if (!prev) return prev;
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let obj: any = clone;
            for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
            obj[keys[keys.length - 1]] = value;
            return clone;
        });
    };

    const addItem = (path: string, item: any) => {
        setConfig(prev => {
            if (!prev) return prev;
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let obj: any = clone;
            for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
            obj[keys[keys.length - 1]] = [...(obj[keys[keys.length - 1]] || []), item];
            return clone;
        });
    };

    const removeItem = (path: string, index: number) => {
        setConfig(prev => {
            if (!prev) return prev;
            const clone = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let obj: any = clone;
            for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
            obj[keys[keys.length - 1]] = (obj[keys[keys.length - 1]] || []).filter((_: any, i: number) => i !== index);
            return clone;
        });
        setPendingUploads(prev => {
            const next = { ...prev };
            Object.keys(next).forEach(key => {
                if (key.startsWith(`${path}.${index}.`)) delete next[key];
            });
            return next;
        });
    };

    const setServiceDetailContent = (serviceIndex: number, value: string) => {
        setConfig(prev => {
            if (!prev) return prev;
            const clone = JSON.parse(JSON.stringify(prev));
            const detail = clone.services.items[serviceIndex]?.detail;
            if (detail) {
                detail.introParagraphs = [value];
                detail.sections = [];
            }
            return clone;
        });
    };

    const addService = () => {
        const nextNumber = String((config?.services.items.length || 0) + 1).padStart(2, '0');
        const newService: ServiceItem = {
            id: `servico-${Date.now()}`,
            slug: `novo-servico-${Date.now()}`,
            enabled: true,
            featuredOnHome: false,
            icon: nextNumber,
            title: 'Novo servico',
            text: 'Descreva o servico.',
            image: '',
            imageAlt: '',
            detail: serviceDetailDefaults({ title: 'Novo servico' }),
        };
        addItem('services.items', newService);
        setSelectedServiceId(newService.id);
        setServiceSearch('');
    };

    const removeService = (index: number) => {
        const serviceTitle = config?.services.items[index]?.title || `Servico ${index + 1}`;
        if (!window.confirm(`Excluir "${serviceTitle}"? Esta acao sera aplicada ao salvar as alteracoes.`)) return;
        const remainingServices = config?.services.items.filter((_, itemIndex) => itemIndex !== index) || [];
        if (config?.services.items[index]?.id === selectedServiceId) {
            setSelectedServiceId(remainingServices[Math.min(index, remainingServices.length - 1)]?.id || '');
        }
        removeItem('services.items', index);
        setPendingUploads(prev => {
            const next: Record<string, File> = {};
            Object.entries(prev).forEach(([key, file]) => {
                const match = key.match(/^services\.items\.(\d+)\.(.+)$/);
                if (!match) {
                    next[key] = file;
                    return;
                }
                const itemIndex = Number(match[1]);
                if (itemIndex < index) next[key] = file;
                if (itemIndex > index) next[`services.items.${itemIndex - 1}.${match[2]}`] = file;
            });
            return next;
        });
    };

    const handleImageSelect = (fieldPath: string, file: File) => {
        setPendingUploads(prev => ({ ...prev, [fieldPath]: file }));
    };

    const clearImage = (fieldPath: string) => {
        setPendingUploads(prev => {
            const next = { ...prev };
            delete next[fieldPath];
            return next;
        });
        set(fieldPath, '');
    };

    const uploadImage = async (file: File, usedNames: Set<string>) => {
        const ghPath = await uploadFileToDirectory(file, 'public/images', usedNames, 'CMS: Upload imagem servicos', 'jpg');
        return ghPath.replace('public', '');
    };

    const save = async () => {
        if (!config) return;
        setSaving(true);
        setError('');
        triggerToast('Salvando pagina de servicos...', 'progress', 20);
        try {
            const nextConfig: ServicosConfig = JSON.parse(JSON.stringify(config));
            const uploads = Object.entries(pendingUploads);
            const usedUploadNames = new Set<string>();
            for (let i = 0; i < uploads.length; i++) {
                const [fieldPath, file] = uploads[i];
                triggerToast(`Enviando imagem ${i + 1}/${uploads.length}...`, 'progress', Math.min(80, 20 + i * 12));
                const imagePath = await uploadImage(file, usedUploadNames);
                const keys = fieldPath.split('.');
                let obj: any = nextConfig;
                for (let k = 0; k < keys.length - 1; k++) obj = obj[keys[k]];
                obj[keys[keys.length - 1]] = imagePath;
            }

            const pageSchema = nextConfig.schemaJsonLd || '';
            if (String(pageSchema).trim()) {
                try {
                    nextConfig.schemaJsonLd = formatJsonLd(pageSchema);
                } catch (err: any) {
                    throw new Error(`Schema JSON-LD invalido na pagina /servicos: ${err.message}`);
                }
            }

            nextConfig.services.items.forEach((service, serviceIndex) => {
                const rawSchema = service.detail?.schemaJsonLd || '';
                if (!String(rawSchema).trim()) return;
                try {
                    service.detail.schemaJsonLd = formatJsonLd(rawSchema);
                } catch (err: any) {
                    throw new Error(`Schema JSON-LD invalido em "${service.title || `Servico ${serviceIndex + 1}`}": ${err.message}`);
                }
            });

            const res = await githubApi('write', 'src/data/servicos.json', {
                content: JSON.stringify(nextConfig, null, 2),
                sha: fileSha || undefined,
                message: 'CMS: Atualizando pagina Servicos',
            });
            if (res.sha) setFileSha(res.sha);
            setConfig(nextConfig);
            setPendingUploads({});
            triggerToast('Pagina de servicos salva com sucesso!', 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-20 text-slate-400">
                <Loader2 className="mb-4 h-8 w-8 animate-spin text-indigo-500" />
                <p className="font-medium">Carregando pagina de servicos...</p>
            </div>
        );
    }

    if (!config) {
        return <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-bold text-red-700">Nao foi possivel carregar a pagina.</div>;
    }

    const normalizedSearch = serviceSearch.trim().toLocaleLowerCase('pt-BR');
    const filteredServices = config.services.items.filter(item =>
        !normalizedSearch
        || item.title.toLocaleLowerCase('pt-BR').includes(normalizedSearch)
        || item.slug.toLocaleLowerCase('pt-BR').includes(normalizedSearch)
    );
    const selectedServiceIndex = config.services.items.findIndex(item => item.id === selectedServiceId);

    return (
        <div className="max-w-6xl space-y-6 pb-32">
            <div className="sticky top-0 z-40 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Pagina Servicos</h1>
                    <p className="mt-1 text-sm text-slate-500">Cadastre, edite, ative, desative e exclua os servicos exibidos na pagina publica.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <a href="/servicos" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Ver pagina</a>
                    <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        {saving ? 'Salvando...' : 'Salvar alteracoes'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            <SectionCard title="SEO" icon={<Search className="h-5 w-5 text-indigo-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <TextInput label="Titulo SEO" value={config.seo.title} onChange={v => set('seo.title', v)} />
                    <TextInput label="Imagem SEO (URL)" value={config.seo.image} onChange={v => set('seo.image', v)} />
                    <div className="lg:col-span-2">
                        <TextArea label="Descricao SEO" value={config.seo.description} onChange={v => set('seo.description', v)} rows={3} />
                    </div>
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem SEO" value={config.seo.image || ''} pending={pendingUploads['seo.image']} onSelect={file => handleImageSelect('seo.image', file)} onClear={() => clearImage('seo.image')} />
                    </div>
                </div>
                <SchemaJsonLdEditor
                    value={config.schemaJsonLd || ''}
                    onChange={value => set('schemaJsonLd', value)}
                    title="Schema JSON-LD da pagina /servicos"
                    validText="Schema valido. Sera publicado na pagina /servicos."
                    emptyText="Sem schema personalizado. A pagina /servicos usara o schema automatico."
                />
            </SectionCard>

            <SectionCard title="Contato e WhatsApp" icon={<Phone className="h-5 w-5 text-emerald-500" />}>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <GlobalWhatsappPreview className="lg:col-span-2" />
                    <TextInput label="Cidade" value={config.contactInfo.city} onChange={v => set('contactInfo.city', v)} />
                    <TextInput label="Estado" value={config.contactInfo.region} onChange={v => set('contactInfo.region', v)} />
                    <TextInput label="URL do site" value={config.contactInfo.siteUrl} onChange={v => set('contactInfo.siteUrl', v)} />
                </div>
            </SectionCard>

            <SectionCard title="Cards de servicos" icon={<Wrench className="h-5 w-5 text-orange-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <TextInput label="Titulo da faixa azul" value={config.hero.title} onChange={v => set('hero.title', v)} />
                    <TextInput label="Etiqueta" value={config.services.label} onChange={v => set('services.label', v)} />
                    <TextInput label="Texto do botao dos cards" value={config.services.buttonText} onChange={v => set('services.buttonText', v)} />
                    <div className="lg:col-span-2">
                        <TextInput label="Titulo" value={config.services.title} onChange={v => set('services.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.services.subtitle} onChange={v => set('services.subtitle', v)} />
                    </div>
                </div>

                <div className="mt-6 grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
                    <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 lg:sticky lg:top-32">
                        <div className="border-b border-slate-200 bg-white p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-800">Seus servicos</h4>
                                    <p className="mt-0.5 text-xs text-slate-500">{config.services.items.length} cadastrado{config.services.items.length === 1 ? '' : 's'}</p>
                                </div>
                                <button type="button" onClick={addService} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700" aria-label="Cadastrar servico" title="Cadastrar servico">
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="relative mt-3">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                                    value={serviceSearch}
                                    onChange={event => setServiceSearch(event.target.value)}
                                    placeholder="Buscar servico..."
                                />
                            </div>
                        </div>
                        <nav className="max-h-[520px] space-y-1 overflow-y-auto p-2" aria-label="Lista de servicos">
                            {filteredServices.map((service) => {
                                const serviceIndex = config.services.items.findIndex(item => item.id === service.id);
                                const selected = service.id === selectedServiceId;
                                return (
                                    <button
                                        key={service.id}
                                        type="button"
                                        onClick={() => setSelectedServiceId(service.id)}
                                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${selected ? 'border-indigo-200 bg-white shadow-sm ring-2 ring-indigo-100' : 'border-transparent hover:border-slate-200 hover:bg-white'}`}
                                    >
                                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-black ${service.enabled ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-200 text-slate-500'}`}>
                                            {service.icon || String(serviceIndex + 1).padStart(2, '0')}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <strong className="block truncate text-xs text-slate-800">{service.title}</strong>
                                            <small className={`mt-1 block text-[10px] font-bold uppercase tracking-wider ${service.enabled ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                {service.enabled ? 'Ativo' : 'Inativo'}
                                            </small>
                                        </span>
                                        <ChevronDown className={`h-4 w-4 shrink-0 -rotate-90 ${selected ? 'text-indigo-600' : 'text-slate-300'}`} />
                                    </button>
                                );
                            })}
                            {filteredServices.length === 0 && (
                                <div className="px-3 py-8 text-center text-xs text-slate-500">Nenhum servico encontrado.</div>
                            )}
                        </nav>
                        <div className="border-t border-slate-200 bg-white p-3">
                            <button type="button" onClick={addService} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">
                                <Plus className="h-3.5 w-3.5" />Cadastrar novo servico
                            </button>
                        </div>
                    </aside>

                    <div className="min-w-0">
                    {selectedServiceIndex >= 0 ? config.services.items
                        .map((item, index) => ({ item, index }))
                        .filter(({ item }) => item.id === selectedServiceId)
                        .map(({ item, index }) => (
                        <div key={item.id} className={`rounded-2xl border p-4 ${item.enabled ? 'border-slate-200 bg-slate-50' : 'border-amber-200 bg-amber-50/60'}`}>
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <strong className="text-sm text-slate-700">Servico {index + 1}</strong>
                                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${item.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                        {item.enabled ? 'Ativo' : 'Inativo'}
                                    </span>
                                    {item.featuredOnHome && (
                                        <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                                            Home
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <a href={`/${item.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50">
                                        Ver pagina individual
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => set(`services.items.${index}.featuredOnHome`, !item.featuredOnHome)}
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${item.featuredOnHome ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                                        aria-label={item.featuredOnHome ? `Remover ${item.title} da home` : `Fixar ${item.title} na home`}
                                    >
                                        {item.featuredOnHome ? 'Fixado na home' : 'Fixar na home'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => set(`services.items.${index}.enabled`, !item.enabled)}
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${item.enabled ? 'border-amber-200 bg-white text-amber-700 hover:bg-amber-50' : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'}`}
                                        aria-label={item.enabled ? `Desativar ${item.title}` : `Ativar ${item.title}`}
                                    >
                                        {item.enabled ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        {item.enabled ? 'Desativar' : 'Ativar'}
                                    </button>
                                    <button type="button" onClick={() => removeService(index)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50" aria-label={`Excluir ${item.title}`}>
                                        <Trash2 className="h-4 w-4" />Excluir
                                    </button>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <TextInput label="Numero/Icone" value={item.icon} onChange={v => set(`services.items.${index}.icon`, v)} />
                                <TextInput label="Titulo" value={item.title} onChange={v => set(`services.items.${index}.title`, v)} />
                                <TextInput label="Slug da pagina individual" value={item.slug} onChange={v => set(`services.items.${index}.slug`, slugify(v))} />
                                <div className="lg:col-span-2">
                                    <TextArea label="Texto" value={item.text} onChange={v => set(`services.items.${index}.text`, v)} />
                                </div>
                                <TextInput label="Imagem (URL)" value={item.image || ''} onChange={v => set(`services.items.${index}.image`, v)} />
                                <TextInput label="Alt da imagem" value={item.imageAlt || ''} onChange={v => set(`services.items.${index}.imageAlt`, v)} />
                                <div className="lg:col-span-2">
                                    <ImageUploadField label="Upload da imagem do servico" value={item.image || ''} pending={pendingUploads[`services.items.${index}.image`]} onSelect={file => handleImageSelect(`services.items.${index}.image`, file)} onClear={() => clearImage(`services.items.${index}.image`)} />
                                </div>
                            </div>

                            <div className="mt-6 rounded-2xl border border-indigo-100 bg-white p-5">
                                <div className="mb-5">
                                    <h5 className="font-bold text-indigo-900">Pagina individual: /{item.slug}</h5>
                                    <p className="mt-1 text-xs text-slate-500">Edite o hero, conteudo, FAQ, imagem institucional e diferenciais deste servico.</p>
                                </div>

                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <div className="lg:col-span-2">
                                        <TextInput label="Titulo do hero" value={item.detail.heroTitle} onChange={v => set(`services.items.${index}.detail.heroTitle`, v)} />
                                    </div>
                                    <div className="lg:col-span-2">
                                        <TextArea label="Subtitulo do hero" value={item.detail.heroSubtitle} onChange={v => set(`services.items.${index}.detail.heroSubtitle`, v)} rows={2} />
                                    </div>
                                    <TextInput label="Imagem do hero (URL)" value={item.detail.heroImage} onChange={v => set(`services.items.${index}.detail.heroImage`, v)} />
                                    <ImageUploadField label="Upload da imagem do hero" value={item.detail.heroImage} pending={pendingUploads[`services.items.${index}.detail.heroImage`]} onSelect={file => handleImageSelect(`services.items.${index}.detail.heroImage`, file)} onClear={() => clearImage(`services.items.${index}.detail.heroImage`)} />
                                    <div className="lg:col-span-2">
                                        <TextInput label="Titulo principal do conteudo" value={item.detail.contentTitle} onChange={v => set(`services.items.${index}.detail.contentTitle`, v)} />
                                    </div>
                                </div>

                                <div className="mt-6 space-y-3">
                                    <h6 className="text-sm font-bold text-slate-700">Conteudo principal</h6>
                                    <TinyMceEditor
                                        key={`${item.id}-content-editor`}
                                        id={editorId('service', item.id, 'content')}
                                        value={unifiedDetailContent(item.detail)}
                                        onChange={value => setServiceDetailContent(index, value)}
                                        height={560}
                                        placeholder="Escreva o conteudo principal da pagina..."
                                    />
                                </div>

                                <SchemaJsonLdEditor
                                    value={item.detail.schemaJsonLd || ''}
                                    onChange={value => set(`services.items.${index}.detail.schemaJsonLd`, value)}
                                />

                                <div className="mt-6">
                                    <TextInput label="Titulo do FAQ" value={item.detail.faqTitle} onChange={v => set(`services.items.${index}.detail.faqTitle`, v)} />
                                </div>
                                <div className="mt-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h6 className="text-sm font-bold text-slate-700">Perguntas da pagina</h6>
                                        <button type="button" onClick={() => addItem(`services.items.${index}.detail.faqItems`, { question: 'Nova pergunta', answer: 'Nova resposta.' })} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"><Plus className="h-3 w-3" />Adicionar pergunta</button>
                                    </div>
                                    {item.detail.faqItems.map((faqItem, faqIndex) => (
                                        <div key={`${item.id}-faq-${faqIndex}`} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 lg:grid-cols-[1fr_auto]">
                                            <div className="grid gap-3">
                                                <TextInput label="Pergunta" value={faqItem.question} onChange={v => set(`services.items.${index}.detail.faqItems.${faqIndex}.question`, v)} />
                                                <TextArea label="Resposta" value={faqItem.answer} onChange={v => set(`services.items.${index}.detail.faqItems.${faqIndex}.answer`, v)} rows={2} />
                                            </div>
                                            <button type="button" onClick={() => removeItem(`services.items.${index}.detail.faqItems`, faqIndex)} className="rounded-xl border border-red-200 px-3 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <div className="lg:col-span-2">
                                        <TextInput label="Titulo da secao institucional" value={item.detail.aboutTitle} onChange={v => set(`services.items.${index}.detail.aboutTitle`, v)} />
                                    </div>
                                    <TextInput label="Imagem institucional (URL)" value={item.detail.aboutImage} onChange={v => set(`services.items.${index}.detail.aboutImage`, v)} />
                                    <ImageUploadField label="Upload da imagem institucional" value={item.detail.aboutImage} pending={pendingUploads[`services.items.${index}.detail.aboutImage`]} onSelect={file => handleImageSelect(`services.items.${index}.detail.aboutImage`, file)} onClear={() => clearImage(`services.items.${index}.detail.aboutImage`)} />
                                </div>

                                <EditableTextList
                                    title="Paragrafos institucionais"
                                    items={item.detail.aboutParagraphs}
                                    onAdd={() => addItem(`services.items.${index}.detail.aboutParagraphs`, 'Novo paragrafo.')}
                                    onChange={(itemIndex, value) => set(`services.items.${index}.detail.aboutParagraphs.${itemIndex}`, value)}
                                    onRemove={itemIndex => removeItem(`services.items.${index}.detail.aboutParagraphs`, itemIndex)}
                                />
                                <EditableTextList
                                    title="Diferenciais"
                                    items={item.detail.benefits}
                                    onAdd={() => addItem(`services.items.${index}.detail.benefits`, 'Novo diferencial')}
                                    onChange={(itemIndex, value) => set(`services.items.${index}.detail.benefits.${itemIndex}`, value)}
                                    onRemove={itemIndex => removeItem(`services.items.${index}.detail.benefits`, itemIndex)}
                                    compact
                                />
                            </div>
                        </div>
                    )) : (
                        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                            <Wrench className="mb-3 h-8 w-8 text-slate-300" />
                            <h4 className="font-bold text-slate-700">Selecione um servico</h4>
                            <p className="mt-1 max-w-sm text-sm text-slate-500">Escolha um item no menu ao lado ou cadastre um novo servico para iniciar a edicao.</p>
                            <button type="button" onClick={addService} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
                                <Plus className="h-4 w-4" />Cadastrar servico
                            </button>
                        </div>
                    )}
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="CTA" icon={<Megaphone className="h-5 w-5 text-amber-500" />}>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <TextInput label="Texto do icone" value={config.cta.iconText} onChange={v => set('cta.iconText', v)} />
                    <TextInput label="Etiqueta" value={config.cta.label} onChange={v => set('cta.label', v)} />
                    <div className="lg:col-span-2">
                        <TextInput label="Titulo" value={config.cta.title} onChange={v => set('cta.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Texto" value={config.cta.text} onChange={v => set('cta.text', v)} />
                    </div>
                    <TextInput label="Texto do botao" value={config.cta.buttonText} onChange={v => set('cta.buttonText', v)} />
                </div>
            </SectionCard>
        </div>
    );
}
