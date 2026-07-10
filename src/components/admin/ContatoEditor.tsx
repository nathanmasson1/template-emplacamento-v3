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
} from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { uploadFileToDirectory } from '../../lib/adminUploads';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';

type Method = { title: string; text: string; value: string; href: string; note: string };
type ContatoConfig = {
    seo: { title: string; description: string; image: string };
    hero: { label: string; title: string; subtitle: string; image: string; imageAlt: string };
    content: { paragraphs: string[] };
    methods: Method[];
    imageBlock: {
        image: string;
        imageAlt: string;
        caption: string;
        googleMapsUrl: string;
        googleMapsButtonText: string;
        googleMapsButtonUrl: string;
    };
    cta: { label: string; title: string; text: string; buttonText: string; buttonHref: string; status: string };
};

const inputClass = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm";
const labelClass = "block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5";

const fallbackConfig: ContatoConfig = {
    seo: { title: 'Contato', description: '', image: '/images/caminhao-de-cacambas.jpg' },
    hero: { label: 'Contato', title: 'Entre em contato', subtitle: '', image: '/images/caminhao-de-cacambas.jpg', imageAlt: '' },
    content: { paragraphs: [] },
    methods: [],
    imageBlock: {
        image: '',
        imageAlt: '',
        caption: '',
        googleMapsUrl: '',
        googleMapsButtonText: 'Ver no Google Maps',
        googleMapsButtonUrl: '',
    },
    cta: { label: 'Central de atendimento', title: '', text: '', buttonText: 'Solicite Ja', buttonHref: '', status: 'Online' },
};

function SectionCard({ title, icon, children, defaultOpen = false }: { title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                    {icon}
                    <h3 className="text-base font-bold text-slate-800">{title}</h3>
                </div>
                {open ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
            </button>
            {open && <div className="px-6 pb-6 border-t border-slate-100 pt-4">{children}</div>}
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
                <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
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
                <span className="min-w-0 truncate text-[10px] text-slate-400" title={pending ? `Upload pendente: ${pending.name}` : (value || 'Nenhuma imagem selecionada')}>
                    {pending ? `Upload pendente: ${pending.name}` : (value || 'Nenhuma imagem selecionada')}
                </span>
                {(value || pending) && (
                    <button onClick={onClear} className="text-[10px] font-bold uppercase tracking-wider text-red-500 hover:text-red-600">
                        Remover
                    </button>
                )}
            </div>
        </div>
    );
}

export default function ContatoEditor() {
    const [config, setConfig] = useState<ContatoConfig | null>(null);
    const [fileSha, setFileSha] = useState('');
    const [pendingUploads, setPendingUploads] = useState<Record<string, File>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        githubApi('read', 'src/data/contato.json')
            .then(data => {
                const parsed = JSON.parse(data?.content || '{}');
                setConfig({
                    ...fallbackConfig,
                    ...parsed,
                    seo: { ...fallbackConfig.seo, ...(parsed.seo || {}) },
                    hero: { ...fallbackConfig.hero, ...(parsed.hero || {}) },
                    content: { ...fallbackConfig.content, ...(parsed.content || {}) },
                    methods: parsed.methods || [],
                    imageBlock: { ...fallbackConfig.imageBlock, ...(parsed.imageBlock || {}) },
                    cta: { ...fallbackConfig.cta, ...(parsed.cta || {}) },
                });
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
        const ghPath = await uploadFileToDirectory(file, 'public/images', usedNames, 'CMS: Upload imagem contato', 'jpg');
        return ghPath.replace('public', '');
    };

    const save = async () => {
        if (!config) return;
        setSaving(true);
        setError('');
        triggerToast('Salvando pagina Contato...', 'progress', 20);

        try {
            const nextConfig: ContatoConfig = JSON.parse(JSON.stringify(config));
            const uploads = Object.entries(pendingUploads);
            const usedUploadNames = new Set<string>();

            for (let i = 0; i < uploads.length; i++) {
                const [fieldPath, file] = uploads[i];
                triggerToast(`Enviando imagem ${i + 1}/${uploads.length}...`, 'progress', Math.min(80, 20 + i * 12));
                const imagePath = await uploadImage(file, usedUploadNames);
                const keys = fieldPath.split('.');
                let obj: any = nextConfig;
                for (let j = 0; j < keys.length - 1; j++) obj = obj[keys[j]];
                obj[keys[keys.length - 1]] = imagePath;
            }

            const data = await githubApi('write', 'src/data/contato.json', {
                content: JSON.stringify(nextConfig, null, 2),
                sha: fileSha || undefined,
                message: 'CMS: Update contato.json',
            });

            setConfig(nextConfig);
            setFileSha(data.sha);
            setPendingUploads({});
            triggerToast('Pagina Contato atualizada!', 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex items-center justify-center p-20"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>;
    if (!config) return <div className="p-8 text-red-600">Erro ao carregar contato.json</div>;

    return (
        <div className="space-y-6 pb-32">
            <div className="sticky top-0 z-40 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 p-5 px-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Editor da Pagina Contato</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Edite textos, cards de contato, CTA e imagens da pagina /contato</p>
                </div>
                <button onClick={save} disabled={saving} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 disabled:bg-slate-300">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
                </button>
            </div>

            {error && <div className="rounded-xl bg-red-100 p-4 font-bold text-red-700"><AlertCircle className="mr-2 inline h-4 w-4" />{error}</div>}

            <SectionCard title="Hero" icon={<ImageIcon className="h-5 w-5 text-amber-500" />} defaultOpen>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Etiqueta</label>
                            <input className={inputClass} value={config.hero.label || ''} onChange={e => set('hero.label', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Texto alternativo da imagem</label>
                            <input className={inputClass} value={config.hero.imageAlt || ''} onChange={e => set('hero.imageAlt', e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Titulo</label>
                        <input className={inputClass} value={config.hero.title || ''} onChange={e => set('hero.title', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Subtitulo</label>
                        <textarea className={inputClass} rows={3} value={config.hero.subtitle || ''} onChange={e => set('hero.subtitle', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>URL da imagem</label>
                        <input className={inputClass} value={config.hero.image || ''} onChange={e => set('hero.image', e.target.value)} />
                    </div>
                    <ImageUploadField
                        label="Upload da imagem do hero"
                        value={config.hero.image || ''}
                        pending={pendingUploads['hero.image']}
                        onSelect={file => handleImageSelect('hero.image', file)}
                        onClear={() => clearImage('hero.image')}
                    />
                </div>
            </SectionCard>

            <SectionCard title="Textos principais" icon={<Megaphone className="h-5 w-5 text-blue-500" />}>
                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <label className={labelClass}>Paragrafos</label>
                        <button onClick={() => addItem('content.paragraphs', '')} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                            <Plus className="h-3 w-3" /> Adicionar
                        </button>
                    </div>
                    <div className="space-y-2">
                        {(config.content.paragraphs || []).map((paragraph, i) => (
                            <div key={i} className="flex gap-2">
                                <textarea
                                    className={inputClass}
                                    rows={3}
                                    value={paragraph}
                                    onChange={e => {
                                        const items = [...config.content.paragraphs];
                                        items[i] = e.target.value;
                                        set('content.paragraphs', items);
                                    }}
                                />
                                <button onClick={() => removeItem('content.paragraphs', i)} className="rounded-lg px-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        ))}
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Cards de contato" icon={<Phone className="h-5 w-5 text-emerald-500" />}>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500">Email, telefone, WhatsApp ou outros meios de contato.</p>
                        <button onClick={() => addItem('methods', { title: 'Novo contato', text: '', value: '', href: '', note: '' })} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                            <Plus className="h-3 w-3" /> Adicionar card
                        </button>
                    </div>
                    <div className="space-y-3">
                        {(config.methods || []).map((method, i) => {
                            const isPhoneMethod = /telefone/i.test(String(method.title || method.href || ''));
                            return (
                                <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-500">Card #{i + 1}</span>
                                        <button onClick={() => removeItem('methods', i)} className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 className="h-3 w-3" /></button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <input className={inputClass} placeholder="Titulo" value={method.title || ''} onChange={e => {
                                            const items = [...config.methods]; items[i] = { ...items[i], title: e.target.value }; set('methods', items);
                                        }} />
                                        {!isPhoneMethod && (
                                            <input className={inputClass} placeholder="Valor exibido" value={method.value || ''} onChange={e => {
                                                const items = [...config.methods]; items[i] = { ...items[i], value: e.target.value }; set('methods', items);
                                            }} />
                                        )}
                                    </div>
                                    {isPhoneMethod && <GlobalWhatsappPreview title="Telefone usado neste card" />}
                                    <textarea className={inputClass} rows={2} placeholder="Texto" value={method.text || ''} onChange={e => {
                                        const items = [...config.methods]; items[i] = { ...items[i], text: e.target.value }; set('methods', items);
                                    }} />
                                    <div className="grid grid-cols-2 gap-2">
                                        {!isPhoneMethod && (
                                            <input className={inputClass} placeholder="Link (mailto:, tel: ou https://)" value={method.href || ''} onChange={e => {
                                                const items = [...config.methods]; items[i] = { ...items[i], href: e.target.value }; set('methods', items);
                                            }} />
                                        )}
                                        <input className={inputClass} placeholder="Nota" value={method.note || ''} onChange={e => {
                                            const items = [...config.methods]; items[i] = { ...items[i], note: e.target.value }; set('methods', items);
                                        }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Imagem lateral" icon={<ImageIcon className="h-5 w-5 text-purple-500" />} defaultOpen>
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>URL da imagem</label>
                        <input className={inputClass} value={config.imageBlock.image || ''} onChange={e => set('imageBlock.image', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Texto alternativo</label>
                            <input className={inputClass} value={config.imageBlock.imageAlt || ''} onChange={e => set('imageBlock.imageAlt', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Legenda</label>
                            <input className={inputClass} value={config.imageBlock.caption || ''} onChange={e => set('imageBlock.caption', e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Link do mapa incorporado</label>
                        <input className={inputClass} value={config.imageBlock.googleMapsUrl || ''} onChange={e => set('imageBlock.googleMapsUrl', e.target.value)} placeholder="https://maps.app.goo.gl/..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Nome do botao do Google Maps</label>
                            <input className={inputClass} value={config.imageBlock.googleMapsButtonText || ''} onChange={e => set('imageBlock.googleMapsButtonText', e.target.value)} placeholder="Ver no Google Maps" />
                        </div>
                        <div>
                            <label className={labelClass}>Link do botao do Google Maps</label>
                            <input className={inputClass} value={config.imageBlock.googleMapsButtonUrl || ''} onChange={e => set('imageBlock.googleMapsButtonUrl', e.target.value)} placeholder="https://maps.app.goo.gl/..." />
                        </div>
                    </div>
                    <ImageUploadField
                        label="Upload da imagem lateral"
                        value={config.imageBlock.image || ''}
                        pending={pendingUploads['imageBlock.image']}
                        onSelect={file => handleImageSelect('imageBlock.image', file)}
                        onClear={() => clearImage('imageBlock.image')}
                    />
                </div>
            </SectionCard>

            <SectionCard title="Central de atendimento" icon={<Megaphone className="h-5 w-5 text-rose-500" />}>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Etiqueta</label>
                            <input className={inputClass} value={config.cta.label || ''} onChange={e => set('cta.label', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Status</label>
                            <input className={inputClass} value={config.cta.status || ''} onChange={e => set('cta.status', e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Titulo</label>
                        <input className={inputClass} value={config.cta.title || ''} onChange={e => set('cta.title', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Texto</label>
                        <textarea className={inputClass} rows={3} value={config.cta.text || ''} onChange={e => set('cta.text', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Texto do botao</label>
                            <input className={inputClass} value={config.cta.buttonText || ''} onChange={e => set('cta.buttonText', e.target.value)} />
                        </div>
                        <GlobalWhatsappPreview className="col-span-2" title="Contato do botao usado no site" />
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="SEO" icon={<Search className="h-5 w-5 text-slate-500" />}>
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>Titulo SEO</label>
                        <input className={inputClass} value={config.seo.title || ''} onChange={e => set('seo.title', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Meta descricao</label>
                        <textarea className={inputClass} rows={3} value={config.seo.description || ''} onChange={e => set('seo.description', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>URL da imagem Open Graph</label>
                        <input className={inputClass} value={config.seo.image || ''} onChange={e => set('seo.image', e.target.value)} />
                    </div>
                    <ImageUploadField
                        label="Upload da imagem SEO"
                        value={config.seo.image || ''}
                        pending={pendingUploads['seo.image']}
                        onSelect={file => handleImageSelect('seo.image', file)}
                        onClear={() => clearImage('seo.image')}
                    />
                </div>
            </SectionCard>
        </div>
    );
}
