import React, { useEffect, useState } from 'react';
import { buildWhatsappHref, normalizeBrazilWhatsappNumber } from '../../lib/whatsapp';
import { githubApi } from '../../lib/adminApi';

type SiteConfig = {
    phone?: string;
    contact?: {
        phone?: string;
        whatsapp?: string;
        whatsappMessage?: string;
    };
};

type GlobalWhatsappPreviewProps = {
    className?: string;
    title?: string;
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700 outline-none';
const labelClass = 'mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-slate-400';

export function GlobalWhatsappPreview({ className = '', title = 'Telefone e WhatsApp globais usados no site' }: GlobalWhatsappPreviewProps) {
    const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        githubApi('read', 'src/data/siteConfig.json')
            .then(data => {
                if (!active) return;
                setSiteConfig(JSON.parse(data?.content || '{}'));
            })
            .catch(err => {
                if (!active) return;
                setError(err.message || 'Erro ao carregar siteConfig.json');
            });

        return () => {
            active = false;
        };
    }, []);

    const contact = siteConfig?.contact || {};
    const phone = contact.phone || siteConfig?.phone || '';
    const phoneHref = phone ? `tel:${String(phone).replace(/\D/g, '')}` : '';
    const whatsappNumber = normalizeBrazilWhatsappNumber(contact.whatsapp || contact.phone || siteConfig?.phone || '');
    const message = contact.whatsappMessage || '';
    const whatsappHref = buildWhatsappHref({ phone, whatsapp: contact.whatsapp, whatsappMessage: message });

    return (
        <div className={`rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 ${className}`}>
            <div className="mb-4">
                <p className="text-sm font-bold text-emerald-900">{title}</p>
                <p className="mt-1 text-xs font-medium text-emerald-800">
                    Telefone, WhatsApp e mensagem sao editaveis em Admin &gt; Configuracoes &gt; Informacoes de Contato. Estes campos estao travados aqui para evitar divergencia.
                </p>
                {error && <p className="mt-2 text-xs font-bold text-red-600">{error}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <ReadOnlyField label="Telefone exibido" value={siteConfig ? phone : 'Carregando...'} />
                <ReadOnlyField label="Link telefonico gerado" value={siteConfig ? phoneHref : 'Carregando...'} />
                <ReadOnlyField label="Numero WhatsApp com DDI" value={siteConfig ? whatsappNumber : 'Carregando...'} />
                <div className="lg:col-span-2">
                    <ReadOnlyTextarea label="Mensagem do WhatsApp" value={siteConfig ? message : 'Carregando...'} />
                </div>
                <div className="lg:col-span-2">
                    <ReadOnlyField label="Link do WhatsApp gerado" value={siteConfig ? whatsappHref : 'Carregando...'} />
                </div>
            </div>
        </div>
    );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <input className={inputClass} value={value || ''} readOnly />
        </div>
    );
}

function ReadOnlyTextarea({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <textarea className={`${inputClass} min-h-[86px] resize-y`} value={value || ''} readOnly />
        </div>
    );
}
