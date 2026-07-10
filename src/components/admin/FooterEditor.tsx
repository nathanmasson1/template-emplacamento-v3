import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Columns, FileText, Image as ImageIcon, Loader2, MapPin, Plus, Save, Share2, Trash2 } from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';

type Social = { label: string; href: string; icon: string };
type FooterLink = { href: string; label: string };
type Column = { heading: string; links: FooterLink[] };
type FooterConfig = {
    logo: string;
    logoAlt: string;
    about: string;
    social: Social[];
    columns: Column[];
    nap: { heading: string; name: string; address: string; phones: string[]; whatsapp: string; whatsappMessage: string; email: string };
    copyright: string;
    disclaimer: string;
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500';
const labelClass = 'mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-slate-400';

const fallbackConfig: FooterConfig = {
    logo: '/uploads/serralheria-em-sumare-footer-logo.svg',
    logoAlt: 'Serralheria em Sumaré',
    about: 'Esquadrias de aluminio sob medida, com qualidade, precisao e acabamento para valorizar seu projeto.',
    social: [],
    columns: [
        {
            heading: 'Servicos',
            links: [
                { href: '/servicos', label: 'Portas e janelas' },
                { href: '/servicos', label: 'Linha Gold e Suprema' },
                { href: '/servicos', label: 'Fachadas e pele de vidro' },
                { href: '/servicos', label: 'Portoes de aluminio' },
                { href: '/servicos', label: 'Guarda-corpos' },
            ],
        },
        {
            heading: 'Acesse',
            links: [
                { href: '/', label: 'Inicio' },
                { href: '/#quem-somos', label: 'Quem somos' },
                { href: '/blog', label: 'Blog' },
                { href: '/contato', label: 'Contato' },
                { href: '/privacidade', label: 'Privacidade' },
            ],
        },
    ],
    nap: {
        heading: 'Contato',
        name: 'Esquadrias Aluminio RP',
        address: 'Av. Cel. Saudade Junqueira, 144 - Campos Elisios, Ribeirao Preto - SP, 14085-000',
        phones: ['(16) 9999-9999'],
        whatsapp: '(16) 99999-9999',
        whatsappMessage: '',
        email: 'contato@esquadriasaluminiorp.com.br',
    },
    copyright: '© {year} Esquadrias Aluminio RP. Todos os direitos reservados.',
    disclaimer: '',
};

function mergeConfig(parsed: any): FooterConfig {
    return {
        ...fallbackConfig,
        ...parsed,
        social: parsed.social || fallbackConfig.social,
        columns: parsed.columns?.length ? parsed.columns : fallbackConfig.columns,
        nap: { ...fallbackConfig.nap, ...(parsed.nap || {}) },
    };
}

export default function FooterEditor() {
    const [config, setConfig] = useState<FooterConfig | null>(null);
    const [fileSha, setFileSha] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        githubApi('read', 'src/data/footer.json')
            .then(data => {
                setConfig(mergeConfig(JSON.parse(data?.content || '{}')));
                setFileSha(data.sha || '');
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

    const save = async () => {
        if (!config) return;
        setSaving(true);
        setError('');
        triggerToast('Salvando rodape...', 'progress', 20);
        try {
            const data = await githubApi('write', 'src/data/footer.json', {
                content: JSON.stringify(config, null, 2),
                sha: fileSha || undefined,
                message: 'CMS: Atualizando footer.json',
            });
            setFileSha(data.sha || '');
            triggerToast('Rodape atualizado!', 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex items-center justify-center p-20"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>;
    if (!config) return <div className="p-8 text-red-600">Erro ao carregar footer.json</div>;

    return (
        <div className="max-w-6xl space-y-6 pb-32">
            <div className="sticky top-0 z-40 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Editor do Rodape</h2>
                    <p className="mt-1 text-sm text-slate-500">Edite textos, links, redes sociais e NAP do footer.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <a href="/" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Ver site</a>
                    <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        {saving ? 'Salvando...' : 'Salvar alteracoes'}
                    </button>
                </div>
            </div>

            {error && <div className="rounded-xl bg-red-100 p-4 font-bold text-red-700"><AlertCircle className="mr-2 inline h-4 w-4" />{error}</div>}

            <SectionCard title="Identidade e texto" icon={<ImageIcon className="h-5 w-5 text-blue-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Logo branco (URL)" value={config.logo} onChange={v => set('logo', v)} />
                    <Field label="Alt do logo" value={config.logoAlt} onChange={v => set('logoAlt', v)} />
                    <div className="lg:col-span-2">
                        <TextArea label="Texto abaixo do logo" value={config.about} onChange={v => set('about', v)} rows={4} />
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Redes sociais" icon={<Share2 className="h-5 w-5 text-pink-500" />}>
                <div className="space-y-3">
                    <ListHeader title="Redes cadastradas" onAdd={() => addItem('social', { label: 'Instagram', href: '', icon: '' })} />
                    {(config.social || []).map((item, index) => (
                        <div key={index} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 lg:grid-cols-[1fr_1.4fr_auto]">
                            <Field label="Nome" value={item.label} onChange={v => {
                                const next = [...config.social];
                                next[index] = { ...next[index], label: v };
                                set('social', next);
                            }} />
                            <Field label="URL" value={item.href} onChange={v => {
                                const next = [...config.social];
                                next[index] = { ...next[index], href: v };
                                set('social', next);
                            }} />
                            <RemoveButton onClick={() => removeItem('social', index)} />
                            <div className="lg:col-span-3">
                                <TextArea label="SVG do icone (opcional)" value={item.icon} onChange={v => {
                                    const next = [...config.social];
                                    next[index] = { ...next[index], icon: v };
                                    set('social', next);
                                }} rows={3} />
                            </div>
                        </div>
                    ))}
                </div>
            </SectionCard>

            <SectionCard title="Colunas de links" icon={<Columns className="h-5 w-5 text-emerald-500" />} defaultOpen>
                <div className="space-y-4">
                    <ListHeader title="Colunas" onAdd={() => addItem('columns', { heading: 'Nova coluna', links: [] })} />
                    {(config.columns || []).map((column, columnIndex) => (
                        <div key={columnIndex} className="space-y-4 rounded-xl border border-slate-200 p-4">
                            <div className="grid grid-cols-[1fr_auto] gap-3">
                                <Field label="Titulo da coluna" value={column.heading} onChange={v => {
                                    const next = [...config.columns];
                                    next[columnIndex] = { ...next[columnIndex], heading: v };
                                    set('columns', next);
                                }} />
                                <RemoveButton onClick={() => removeItem('columns', columnIndex)} />
                            </div>
                            <div className="space-y-3 border-l-2 border-slate-100 pl-4">
                                <ListHeader title="Links" onAdd={() => {
                                    const next = [...config.columns];
                                    next[columnIndex] = { ...next[columnIndex], links: [...(next[columnIndex].links || []), { href: '/', label: 'Novo link' }] };
                                    set('columns', next);
                                }} />
                                {(column.links || []).map((link, linkIndex) => (
                                    <div key={linkIndex} className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1fr_auto]">
                                        <Field label="Texto" value={link.label} onChange={v => {
                                            const next = [...config.columns];
                                            next[columnIndex] = { ...next[columnIndex], links: [...next[columnIndex].links] };
                                            next[columnIndex].links[linkIndex] = { ...next[columnIndex].links[linkIndex], label: v };
                                            set('columns', next);
                                        }} />
                                        <Field label="URL" value={link.href} onChange={v => {
                                            const next = [...config.columns];
                                            next[columnIndex] = { ...next[columnIndex], links: [...next[columnIndex].links] };
                                            next[columnIndex].links[linkIndex] = { ...next[columnIndex].links[linkIndex], href: v };
                                            set('columns', next);
                                        }} />
                                        <RemoveButton onClick={() => {
                                            const next = [...config.columns];
                                            next[columnIndex] = { ...next[columnIndex], links: next[columnIndex].links.filter((_, i) => i !== linkIndex) };
                                            set('columns', next);
                                        }} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </SectionCard>

            <SectionCard title="NAP / Contato" icon={<MapPin className="h-5 w-5 text-violet-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Titulo da coluna" value={config.nap.heading} onChange={v => set('nap.heading', v)} />
                    <Field label="Nome / Empresa" value={config.nap.name} onChange={v => set('nap.name', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Endereco" value={config.nap.address} onChange={v => set('nap.address', v)} />
                    </div>
                    <Field label="E-mail" value={config.nap.email} onChange={v => set('nap.email', v)} />
                    <GlobalWhatsappPreview className="lg:col-span-2" title="Telefone e WhatsApp do rodape usados no site" />
                </div>
            </SectionCard>

            <SectionCard title="Rodape inferior" icon={<FileText className="h-5 w-5 text-slate-500" />}>
                <div className="space-y-4">
                    <Field label="Copyright (use {year})" value={config.copyright} onChange={v => set('copyright', v)} />
                    <TextArea label="Disclaimer opcional" value={config.disclaimer} onChange={v => set('disclaimer', v)} />
                </div>
            </SectionCard>
        </div>
    );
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

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <input className={inputClass} value={value || ''} onChange={e => onChange(e.target.value)} />
        </div>
    );
}

function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (value: string) => void; rows?: number }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <textarea className={`${inputClass} resize-y`} rows={rows} value={value || ''} onChange={e => onChange(e.target.value)} />
        </div>
    );
}

function ListHeader({ title, onAdd }: { title: string; onAdd: () => void }) {
    return (
        <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-700">{title}</h4>
            <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">
                <Plus className="h-3 w-3" />Adicionar
            </button>
        </div>
    );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="self-end rounded-xl border border-red-200 px-3 py-3 text-red-500 hover:bg-red-50" aria-label="Remover">
            <Trash2 className="h-4 w-4" />
        </button>
    );
}
