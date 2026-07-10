import React, { useEffect, useState } from 'react';
import {
    AlertCircle,
    ChevronDown,
    ChevronUp,
    Image as ImageIcon,
    Loader2,
    Megaphone,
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

type BlockItem = { name: string; description: string };
type SobreConfig = {
    seo: { title: string; description: string; image: string };
    hero: { label: string; title: string; subtitle: string; image: string; imageAlt: string };
    intro: { paragraphs: string[]; closingText: string; closingLinkText: string; closingLinkHref: string };
    blocks: { title: string; image: string; imageAlt: string; items: BlockItem[] };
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

const inputClass = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm";
const labelClass = "block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5";

const fallbackConfig: SobreConfig = {
    seo: { title: 'Sobre', description: '', image: '/images/caminhao-de-cacambas.jpg' },
    hero: { label: 'Sobre a empresa', title: 'Sobre a Cacamba Caxias do Sul', subtitle: '', image: '/images/caminhao-de-cacambas.jpg', imageAlt: '' },
    intro: { paragraphs: [], closingText: '', closingLinkText: '', closingLinkHref: '' },
    blocks: { title: 'Como trabalhamos', image: '/images/esquadrias-instalacao.png', imageAlt: 'Foto da empresa', items: [] },
    disk: { iconText: '24h', label: 'Disk Entulho', title: '', text: '', buttonText: 'Fale Conosco', buttonHref: '', phone: '' },
    contact: {
        image: '',
        imageAlt: '',
        label: 'Entre em contato',
        title: '',
        paragraphs: [],
        emailLabel: 'Email',
        emailText: '',
        email: '',
        emailNote: '',
        phoneLabel: 'Telefone',
        phone: '',
    },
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

export default function SobreEditor() {
    const [config, setConfig] = useState<SobreConfig | null>(null);
    const [fileSha, setFileSha] = useState('');
    const [pendingUploads, setPendingUploads] = useState<Record<string, File>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        githubApi('read', 'src/data/sobre.json')
            .then(data => {
                const parsed = JSON.parse(data?.content || '{}');
                setConfig({
                    ...fallbackConfig,
                    ...parsed,
                    seo: { ...fallbackConfig.seo, ...(parsed.seo || {}) },
                    hero: { ...fallbackConfig.hero, ...(parsed.hero || {}) },
                    intro: { ...fallbackConfig.intro, ...(parsed.intro || {}) },
                    blocks: { ...fallbackConfig.blocks, ...(parsed.blocks || {}), items: parsed.blocks?.items || [] },
                    disk: { ...fallbackConfig.disk, ...(parsed.disk || {}) },
                    contact: { ...fallbackConfig.contact, ...(parsed.contact || {}) },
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
        const ghPath = await uploadFileToDirectory(file, 'public/images', usedNames, 'CMS: Upload imagem sobre', 'jpg');
        return ghPath.replace('public', '');
    };

    const save = async () => {
        if (!config) return;
        setSaving(true);
        setError('');
        triggerToast('Salvando pagina Sobre...', 'progress', 20);

        try {
            const nextConfig: SobreConfig = JSON.parse(JSON.stringify(config));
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

            const data = await githubApi('write', 'src/data/sobre.json', {
                content: JSON.stringify(nextConfig, null, 2),
                sha: fileSha || undefined,
                message: 'CMS: Update sobre.json',
            });

            setConfig(nextConfig);
            setFileSha(data.sha);
            setPendingUploads({});
            triggerToast('Pagina Sobre atualizada!', 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex items-center justify-center p-20"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>;
    if (!config) return <div className="p-8 text-red-600">Erro ao carregar sobre.json</div>;

    return (
        <div className="space-y-6 pb-32">
            <div className="sticky top-0 z-40 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 p-5 px-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Editor da Pagina Sobre</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Edite textos, blocos, CTAs e imagens da pagina /sobre</p>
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
                        <input className={inputClass} value={config.hero.image || ''} onChange={e => set('hero.image', e.target.value)} placeholder="/images/caminhao-de-cacambas.jpg" />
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

            <SectionCard title="Texto inicial" icon={<Megaphone className="h-5 w-5 text-blue-500" />}>
                <div className="space-y-4">
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <label className={labelClass}>Paragrafos</label>
                            <button onClick={() => addItem('intro.paragraphs', '')} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                                <Plus className="h-3 w-3" /> Adicionar
                            </button>
                        </div>
                        <div className="space-y-2">
                            {(config.intro.paragraphs || []).map((paragraph, i) => (
                                <div key={i} className="flex gap-2">
                                    <textarea
                                        className={inputClass}
                                        rows={3}
                                        value={paragraph}
                                        onChange={e => {
                                            const items = [...config.intro.paragraphs];
                                            items[i] = e.target.value;
                                            set('intro.paragraphs', items);
                                        }}
                                    />
                                    <button onClick={() => removeItem('intro.paragraphs', i)} className="rounded-lg px-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className={labelClass}>Texto final</label>
                            <input className={inputClass} value={config.intro.closingText || ''} onChange={e => set('intro.closingText', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Texto do link</label>
                            <input className={inputClass} value={config.intro.closingLinkText || ''} onChange={e => set('intro.closingLinkText', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Link</label>
                            <input className={inputClass} value={config.intro.closingLinkHref || ''} onChange={e => set('intro.closingLinkHref', e.target.value)} />
                        </div>
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Blocos de conteudo" icon={<Megaphone className="h-5 w-5 text-emerald-500" />} defaultOpen>
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>Titulo da secao</label>
                        <input className={inputClass} value={config.blocks.title || ''} onChange={e => set('blocks.title', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Foto da empresa (URL)</label>
                            <input className={inputClass} value={config.blocks.image || ''} onChange={e => set('blocks.image', e.target.value)} placeholder="/images/esquadrias-instalacao.png" />
                        </div>
                        <div>
                            <label className={labelClass}>Texto alternativo da foto</label>
                            <input className={inputClass} value={config.blocks.imageAlt || ''} onChange={e => set('blocks.imageAlt', e.target.value)} />
                        </div>
                    </div>
                    <ImageUploadField
                        label="Upload da foto da empresa"
                        value={config.blocks.image || ''}
                        pending={pendingUploads['blocks.image']}
                        onSelect={file => handleImageSelect('blocks.image', file)}
                        onClear={() => clearImage('blocks.image')}
                    />
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500">Cada item vira um bloco na pagina publica.</p>
                        <button onClick={() => addItem('blocks.items', { name: 'Novo bloco', description: '' })} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                            <Plus className="h-3 w-3" /> Adicionar bloco
                        </button>
                    </div>
                    <div className="space-y-3">
                        {(config.blocks.items || []).map((item, i) => (
                            <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-500">Bloco #{i + 1}</span>
                                    <button onClick={() => removeItem('blocks.items', i)} className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 className="h-3 w-3" /></button>
                                </div>
                                <input
                                    className={inputClass}
                                    placeholder="Titulo do bloco"
                                    value={item.name || ''}
                                    onChange={e => {
                                        const items = [...config.blocks.items];
                                        items[i] = { ...items[i], name: e.target.value };
                                        set('blocks.items', items);
                                    }}
                                />
                                <textarea
                                    className={inputClass}
                                    rows={2}
                                    placeholder="Descricao"
                                    value={item.description || ''}
                                    onChange={e => {
                                        const items = [...config.blocks.items];
                                        items[i] = { ...items[i], description: e.target.value };
                                        set('blocks.items', items);
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Disk Entulho" icon={<Megaphone className="h-5 w-5 text-rose-500" />}>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className={labelClass}>Texto do icone</label>
                        <input className={inputClass} value={config.disk.iconText || ''} onChange={e => set('disk.iconText', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Etiqueta</label>
                        <input className={inputClass} value={config.disk.label || ''} onChange={e => set('disk.label', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Titulo</label>
                        <input className={inputClass} value={config.disk.title || ''} onChange={e => set('disk.title', e.target.value)} />
                    </div>
                    <div className="col-span-2">
                        <label className={labelClass}>Texto</label>
                        <textarea className={inputClass} rows={2} value={config.disk.text || ''} onChange={e => set('disk.text', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>Texto do botao</label>
                        <input className={inputClass} value={config.disk.buttonText || ''} onChange={e => set('disk.buttonText', e.target.value)} />
                    </div>
                    <GlobalWhatsappPreview className="col-span-2" title="Contato do botao usado no site" />
                </div>
            </SectionCard>

            <SectionCard title="Contato" icon={<ImageIcon className="h-5 w-5 text-purple-500" />}>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Etiqueta</label>
                            <input className={inputClass} value={config.contact.label || ''} onChange={e => set('contact.label', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Texto alternativo da imagem</label>
                            <input className={inputClass} value={config.contact.imageAlt || ''} onChange={e => set('contact.imageAlt', e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Titulo</label>
                        <input className={inputClass} value={config.contact.title || ''} onChange={e => set('contact.title', e.target.value)} />
                    </div>
                    <div>
                        <label className={labelClass}>URL da imagem</label>
                        <input className={inputClass} value={config.contact.image || ''} onChange={e => set('contact.image', e.target.value)} />
                    </div>
                    <ImageUploadField
                        label="Upload da imagem de contato"
                        value={config.contact.image || ''}
                        pending={pendingUploads['contact.image']}
                        onSelect={file => handleImageSelect('contact.image', file)}
                        onClear={() => clearImage('contact.image')}
                    />
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <label className={labelClass}>Paragrafos</label>
                            <button onClick={() => addItem('contact.paragraphs', '')} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                                <Plus className="h-3 w-3" /> Adicionar
                            </button>
                        </div>
                        <div className="space-y-2">
                            {(config.contact.paragraphs || []).map((paragraph, i) => (
                                <div key={i} className="flex gap-2">
                                    <textarea
                                        className={inputClass}
                                        rows={2}
                                        value={paragraph}
                                        onChange={e => {
                                            const items = [...config.contact.paragraphs];
                                            items[i] = e.target.value;
                                            set('contact.paragraphs', items);
                                        }}
                                    />
                                    <button onClick={() => removeItem('contact.paragraphs', i)} className="rounded-lg px-2 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                        <div>
                            <label className={labelClass}>Label email</label>
                            <input className={inputClass} value={config.contact.emailLabel || ''} onChange={e => set('contact.emailLabel', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Email</label>
                            <input className={inputClass} value={config.contact.email || ''} onChange={e => set('contact.email', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Texto email</label>
                            <input className={inputClass} value={config.contact.emailText || ''} onChange={e => set('contact.emailText', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Nota email</label>
                            <input className={inputClass} value={config.contact.emailNote || ''} onChange={e => set('contact.emailNote', e.target.value)} />
                        </div>
                        <div>
                            <label className={labelClass}>Label telefone</label>
                            <input className={inputClass} value={config.contact.phoneLabel || ''} onChange={e => set('contact.phoneLabel', e.target.value)} />
                        </div>
                        <GlobalWhatsappPreview className="col-span-2" title="Telefone usado no bloco de contato" />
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
