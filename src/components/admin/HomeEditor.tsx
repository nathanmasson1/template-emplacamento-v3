import React, { useEffect, useState } from 'react';
import {
    AlertCircle,
    ChevronDown,
    ChevronUp,
    HelpCircle,
    Image as ImageIcon,
    Loader2,
    Megaphone,
    Newspaper,
    Plus,
    Save,
    Search,
    Star,
    Trash2,
    Upload,
    Wrench,
} from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { GlobalWhatsappPreview } from './GlobalWhatsappPreview';
import { uploadFileToDirectory } from '../../lib/adminUploads';

type TextItem = { title: string; text: string; icon?: string };
type FaqItem = { question: string; answer: string };
type ReviewItem = { name: string; role: string; photo: string; rating: number; reviewUrl: string; text: string };

type HomeConfig = {
    seo: { title: string; description: string; image: string };
    contactInfo: { whatsappMessage: string; city: string; region: string };
    hero: {
        label: string;
        title: string;
        subtitle: string;
        image: string;
        imageAlt: string;
        buttonText: string;
        whatsappMessage: string;
        badges: TextItem[];
    };
    services: { label: string; title: string; subtitle: string; buttonText: string; moreButtonText: string };
    ctaTop: { iconText: string; label: string; title: string; text: string; buttonText: string };
    about: {
        label: string;
        title: string;
        image: string;
        imageAlt: string;
        experienceTitle: string;
        experienceText: string;
        paragraphs: string[];
        bullets: string[];
        buttonText: string;
    };
    mercosulChanges: {
        label: string;
        title: string;
        image: string;
        imageAlt: string;
        paragraphs: string[];
    };
    mandatoryPlates: {
        label: string;
        title: string;
        image: string;
        imageAlt: string;
        items: TextItem[];
    };
    benefits: {
        items: TextItem[];
    };
    reviews: {
        label: string;
        title: string;
        subtitle: string;
        ratingTitle: string;
        aggregateRating: number;
        reviewCount: number;
        reviewCountPrefix: string;
        reviewCountSuffix: string;
        platformName: string;
        platformUrl: string;
        items: ReviewItem[];
    };
    delivery: {
        label: string;
        title: string;
        highlight: string;
        text: string;
        image: string;
        imageAlt: string;
        callout: string;
        buttonText: string;
        items: string[];
    };
    blog: {
        label: string;
        title: string;
        subtitle: string;
        buttonText: string;
        buttonHref: string;
        emptyTitle: string;
        emptyText: string;
    };
    faq: { label: string; title: string; subtitle: string; items: FaqItem[] };
    ctaBottom: { iconText: string; label: string; title: string; text: string; buttonText: string };
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500';
const labelClass = 'mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-slate-400';

const fallbackConfig: HomeConfig = {
    seo: {
        title: 'Esquadrias de Aluminio em Ribeirao Preto',
        description: 'Esquadrias de aluminio sob medida em Ribeirao Preto: portas, janelas, fachadas, portoes e guarda-corpos. Solicite seu orcamento.',
        image: '/images/esquadrias-hero.png',
    },
    contactInfo: {
        whatsappMessage: 'Ola! Gostaria de solicitar um orcamento para esquadrias de aluminio.',
        city: 'Ribeirao Preto',
        region: 'SP',
    },
    hero: {
        label: 'Projetos sob medida em Ribeirao Preto e regiao',
        title: 'Esquadrias de aluminio para transformar seu projeto',
        subtitle: 'Portas, janelas, fachadas, portoes e solucoes especiais com acabamento preciso, alta durabilidade e instalacao profissional.',
        image: '/images/esquadrias-hero.png',
        imageAlt: 'Ambiente moderno com esquadrias de aluminio',
        buttonText: 'Solicitar orcamento',
        whatsappMessage: 'Ola! Gostaria de solicitar um orcamento para esquadrias de aluminio.',
        badges: [
            { title: 'Sob medida', text: 'Projeto para cada vao' },
            { title: 'Alto padrao', text: 'Perfis e acabamentos premium' },
            { title: 'Instalacao', text: 'Equipe especializada' },
        ],
    },
    services: {
        label: 'Nossas solucoes',
        title: 'Servicos e produtos',
        subtitle: 'Esquadrias que unem estetica, desempenho e durabilidade para obras residenciais e comerciais.',
        buttonText: 'Saiba mais',
        moreButtonText: 'Ver Mais Servicos',
    },
    ctaTop: {
        iconText: 'RP',
        label: 'Esquadrias Aluminio RP',
        title: 'Seu projeto merece um acabamento impecavel.',
        text: 'Envie suas medidas ou seu projeto e receba uma avaliacao.',
        buttonText: 'Pedir orcamento',
    },
    about: {
        label: 'Quem somos',
        title: 'Precisao em cada detalhe, confianca em cada entrega',
        image: '/images/esquadrias-instalacao.png',
        imageAlt: 'Profissional instalando esquadria de aluminio',
        experienceTitle: 'Qualidade',
        experienceText: 'do projeto a instalacao',
        paragraphs: [
            'A Esquadrias Aluminio RP desenvolve solucoes sob medida para residencias, comercios e empreendimentos em Ribeirao Preto e regiao.',
            'Aliamos materia-prima de qualidade, fabricacao cuidadosa e instalacao tecnica para entregar esquadrias bonitas, funcionais e duraveis.',
        ],
        bullets: [
            'Atendimento consultivo e orcamento personalizado',
            'Linhas de aluminio para diferentes padroes de obra',
            'Compromisso com prazos e acabamento',
        ],
        buttonText: 'Conhecer nossas solucoes',
    },
    mercosulChanges: {
        label: 'Principais mudancas',
        title: 'Quais sao as alteracoes no padrao Mercosul?',
        image: '/images/padrao-mercosul-placa.webp',
        imageAlt: 'Diagrama com itens de seguranca da placa Mercosul',
        paragraphs: [
            'A principal diferenca da placa Mercosul em relacao ao modelo cinza e a inclusao de itens de seguranca, como QR Code, hot stamp e elementos de identificacao que ajudam na rastreabilidade e dificultam clonagem e falsificacao.',
            'Alem disso, o novo padrao amplia as combinacoes disponiveis, melhora a padronizacao visual e facilita a identificacao de veiculos em todo o territorio nacional.',
        ],
    },
    mandatoryPlates: {
        label: 'Emplacamento obrigatorio',
        title: 'Quem deve emplacar?',
        image: '/images/modelos-e-cores-de-placas-mercosul.webp',
        imageAlt: 'Modelos e cores de placas Mercosul para diferentes categorias de veiculos',
        items: [
            { title: 'Veiculos novos', text: 'todos os veiculos novos devem ser emplacados com o padrao Mercosul desde o primeiro registro.' },
            { title: 'Placas danificadas, perdidas ou furtadas', text: 'em situacoes de placa danificada, perdida ou furtada, e necessario realizar a troca pelo novo modelo Mercosul.' },
            { title: 'Troca de municipio', text: 'ao trocar de municipio, o proprietario precisa fazer a substituicao pela nova placa, quando essa troca for necessaria.' },
            { title: 'Troca de categoria', text: 'quando houver mudanca de categoria do veiculo, e necessario fazer a troca para a placa Mercosul.' },
            { title: 'Troca voluntaria', text: 'proprietarios tambem podem optar pelo emplacamento de forma voluntaria, buscando melhorias esteticas, seguranca adicional ou prevencao.' },
        ],
    },
    benefits: {
        items: [
            { icon: 'quality', title: 'Qualidade', text: 'Placas de qualidade e durabilidade com pelicula 3M reconhecida mundialmente.' },
            { icon: 'price', title: 'Preco Justo', text: 'Preco justo e alta qualidade no produto e servico oferecidos.' },
            { icon: 'payment', title: 'Pagamento Facilitado', text: 'Pagamento em dinheiro, cartao de debito, cartao credito e PIX.' },
            { icon: 'speed', title: 'Agilidade', text: 'Estampagem imediata apos confirmacao de pagamento para emissao do CRLV no prazo adequado.' },
            { icon: 'location', title: 'Otima Localizacao', text: 'Facil acesso para carros e caminhoes. Estamos na Av. Jorge Tibirica, 721.' },
        ],
    },
    reviews: {
        label: 'Avaliações',
        title: 'O que nossos clientes dizem',
        subtitle: 'Depoimentos de clientes que confiaram na Esquadrias Aluminio RP para portas, janelas e soluções sob medida.',
        ratingTitle: 'EXCELENTE',
        aggregateRating: 5,
        reviewCount: 6,
        reviewCountPrefix: 'Com base em',
        reviewCountSuffix: 'avaliações',
        platformName: 'Google',
        platformUrl: '',
        items: [
            { name: 'Mariana Costa', role: 'Reforma residencial', photo: '/images/backlinks-avatar-1.svg', rating: 5, reviewUrl: '', text: 'Atendimento muito claro desde o primeiro contato. A equipe explicou as opções, mediu tudo com cuidado e entregou as janelas com um acabamento excelente.' },
            { name: 'Roberto Almeida', role: 'Obra comercial', photo: '/images/backlinks-avatar-2.svg', rating: 5, reviewUrl: '', text: 'As portas de alumínio ficaram firmes, bonitas e bem alinhadas. Gostei bastante da pontualidade e da organização na instalação.' },
            { name: 'Fernanda Lima', role: 'Casa sob medida', photo: '/images/backlinks-avatar-3.svg', rating: 5, reviewUrl: '', text: 'Recebi orientação sobre linha, vidro e acabamento antes de fechar. O resultado deixou a fachada mais moderna e valorizou o projeto.' },
            { name: 'Carlos Henrique', role: 'Projeto em Ribeirão Preto', photo: '/images/backlinks-avatar-4.svg', rating: 5, reviewUrl: '', text: 'Equipe atenciosa, preço justo e instalação bem feita. As esquadrias melhoraram muito a iluminação e a ventilação dos ambientes.' },
            { name: 'Juliana Martins', role: 'Apartamento reformado', photo: '/images/backlinks-team-items-3-image-1778777763475-cris-gripp-formula-seo.jpg', rating: 5, reviewUrl: '', text: 'O atendimento pelo WhatsApp foi rápido e o prazo combinado foi cumprido. As janelas chegaram com ótimo acabamento.' },
            { name: 'Paulo Sergio', role: 'Portões e portas', photo: '/images/backlinks-team-items-0-image-1778795858311-nathan-masson.jpg', rating: 5, reviewUrl: '', text: 'Contratei portão e portas de alumínio. Ficou tudo com visual limpo, resistente e bem instalado.' },
            { name: 'Aline Pereira', role: 'Fachada comercial', photo: '/images/backlinks-avatar-1.svg', rating: 5, reviewUrl: '', text: 'A fachada ficou exatamente como eu esperava. A equipe ajudou a escolher o melhor perfil e manteve a obra organizada.' },
            { name: 'Eduardo Rocha', role: 'Janelas linha Suprema', photo: '/images/backlinks-avatar-2.svg', rating: 5, reviewUrl: '', text: 'As janelas ficaram silenciosas e com boa vedação. Recomendo para quem quer esquadrias bem acabadas e atendimento profissional.' },
        ],
    },
    delivery: {
        label: 'Emplacamento delivery',
        title: 'Emplacamos seu veiculo',
        highlight: 'na hora!',
        text: 'Esta sem tempo de vir ate a nossa loja? A Placas RP facilita o atendimento e orienta a entrega da sua placa com agilidade e seguranca.',
        image: '/images/emplacamento-delivery-motoboy-ia.png',
        imageAlt: 'Motoboy entregando placa veicular em Ribeirao Preto',
        callout: 'Entre em contato conosco agora e emplacamos seu veiculo!',
        buttonText: 'Quero emplacar meu veiculo agora!',
        items: [
            'Atendimento em Ribeirao Preto e regiao',
            'Servico rapido, seguro e sem burocracia',
            'Carro, moto, utilitarios, segunda via e troca para Mercosul',
            'Orientacao clara para cada tipo de emplacamento',
        ],
    },
    blog: {
        label: 'Blog',
        title: 'Novidades e dicas',
        subtitle: 'Acompanhe os ultimos conteudos publicados no blog.',
        buttonText: 'Ver todas as novidades',
        buttonHref: 'https://cacambasemribeiraopreto.com.br/blog',
        emptyTitle: 'Nenhuma novidade publicada ainda',
        emptyText: 'Quando houver posts publicados, eles aparecerao aqui automaticamente.',
    },
    faq: {
        label: 'Perguntas frequentes',
        title: 'Duvidas comuns sobre esquadrias de aluminio',
        subtitle: 'Informacoes rapidas para ajudar voce a planejar seu projeto.',
        items: [
            { question: 'Quais sao as vantagens das esquadrias de aluminio?', answer: 'O aluminio e resistente, nao enferruja, exige pouca manutencao e permite diversos acabamentos e formatos.' },
            { question: 'Voces produzem esquadrias sob medida?', answer: 'Sim. Cada peca e projetada conforme as medidas, necessidades tecnicas e estilo do seu ambiente.' },
            { question: 'Quais linhas de aluminio voces trabalham?', answer: 'Trabalhamos com linhas residenciais e de alto padrao, incluindo Suprema e Gold, conforme a necessidade do projeto.' },
            { question: 'Como solicitar um orcamento?', answer: 'Envie as medidas, fotos ou o projeto pelo WhatsApp. Nossa equipe analisara as informacoes e retornara com a melhor solucao.' },
        ],
    },
    ctaBottom: {
        iconText: 'RP',
        label: 'Atendimento em Ribeirao Preto e regiao',
        title: 'Vamos tirar seu projeto do papel?',
        text: 'Fale agora com a nossa equipe pelo WhatsApp.',
        buttonText: 'Fale conosco',
    },
};

function mergeConfig(parsed: any): HomeConfig {
    return {
        ...fallbackConfig,
        ...parsed,
        seo: { ...fallbackConfig.seo, ...(parsed.seo || {}) },
        contactInfo: { ...fallbackConfig.contactInfo, ...(parsed.contactInfo || {}) },
        hero: {
            ...fallbackConfig.hero,
            ...(parsed.hero || {}),
            badges: Array.isArray(parsed.hero?.badges) ? parsed.hero.badges : fallbackConfig.hero.badges,
        },
        services: { ...fallbackConfig.services, ...(parsed.services || {}) },
        ctaTop: { ...fallbackConfig.ctaTop, ...(parsed.ctaTop || parsed.disk || {}) },
        about: {
            ...fallbackConfig.about,
            ...(parsed.about || {}),
            paragraphs: parsed.about?.paragraphs?.length ? parsed.about.paragraphs : fallbackConfig.about.paragraphs,
            bullets: parsed.about?.bullets?.length ? parsed.about.bullets : fallbackConfig.about.bullets,
        },
        mercosulChanges: {
            ...fallbackConfig.mercosulChanges,
            ...(parsed.mercosulChanges || {}),
            paragraphs: parsed.mercosulChanges?.paragraphs?.length ? parsed.mercosulChanges.paragraphs : fallbackConfig.mercosulChanges.paragraphs,
        },
        mandatoryPlates: {
            ...fallbackConfig.mandatoryPlates,
            ...(parsed.mandatoryPlates || {}),
            items: parsed.mandatoryPlates?.items?.length ? parsed.mandatoryPlates.items : fallbackConfig.mandatoryPlates.items,
        },
        benefits: {
            ...fallbackConfig.benefits,
            ...(parsed.benefits || {}),
            items: parsed.benefits?.items?.length ? parsed.benefits.items : fallbackConfig.benefits.items,
        },
        reviews: {
            ...fallbackConfig.reviews,
            ...(parsed.reviews || {}),
            items: parsed.reviews?.items?.length ? parsed.reviews.items : fallbackConfig.reviews.items,
        },
        delivery: {
            ...fallbackConfig.delivery,
            ...(parsed.delivery || {}),
            items: parsed.delivery?.items?.length ? parsed.delivery.items : fallbackConfig.delivery.items,
        },
        blog: { ...fallbackConfig.blog, ...(parsed.blog || {}) },
        faq: {
            ...fallbackConfig.faq,
            ...(parsed.faq || {}),
            items: parsed.faq?.items?.length ? parsed.faq.items : fallbackConfig.faq.items,
        },
        ctaBottom: { ...fallbackConfig.ctaBottom, ...(parsed.ctaBottom || parsed.contact || {}) },
    };
}

export default function HomeEditor() {
    const [config, setConfig] = useState<HomeConfig | null>(null);
    const [fileSha, setFileSha] = useState('');
    const [pendingUploads, setPendingUploads] = useState<Record<string, File>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        githubApi('read', 'src/data/home.json')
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
        setPendingUploads(prev => {
            const next = { ...prev };
            Object.keys(next).forEach(key => {
                if (key.startsWith(`${path}.${index}.`)) delete next[key];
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
        const ghPath = await uploadFileToDirectory(file, 'public/images', usedNames, 'CMS: Upload imagem home', 'jpg');
        return ghPath.replace('public', '');
    };

    const save = async () => {
        if (!config) return;
        setSaving(true);
        setError('');
        triggerToast('Salvando home...', 'progress', 20);
        try {
            const nextConfig: HomeConfig = JSON.parse(JSON.stringify(config));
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

            const data = await githubApi('write', 'src/data/home.json', {
                content: JSON.stringify(nextConfig, null, 2),
                sha: fileSha || undefined,
                message: 'CMS: Atualizando Home',
            });
            setConfig(nextConfig);
            setFileSha(data.sha || '');
            setPendingUploads({});
            triggerToast('Home atualizada com sucesso!', 'success', 100);
        } catch (err: any) {
            setError(err.message);
            triggerToast(`Erro: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-20">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            </div>
        );
    }

    if (!config) return <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-bold text-red-700">Erro ao carregar home.json</div>;

    return (
        <div className="max-w-6xl space-y-6 pb-32">
            <div className="sticky top-0 z-40 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Editor da Home</h2>
                    <p className="mt-1 text-sm text-slate-500">Edite os textos e imagens exibidos em /.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <a href="/" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Ver home</a>
                    <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        {saving ? 'Salvando...' : 'Salvar alteracoes'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />{error}
                </div>
            )}

            <SectionCard title="SEO" icon={<Search className="h-5 w-5 text-indigo-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Titulo SEO" value={config.seo.title} onChange={v => set('seo.title', v)} />
                    <Field label="Imagem de compartilhamento (URL)" value={config.seo.image} onChange={v => set('seo.image', v)} />
                    <div className="lg:col-span-2">
                        <TextArea label="Descricao SEO" value={config.seo.description} onChange={v => set('seo.description', v)} />
                    </div>
                    <Field label="Cidade" value={config.contactInfo.city} onChange={v => set('contactInfo.city', v)} />
                    <Field label="Estado" value={config.contactInfo.region} onChange={v => set('contactInfo.region', v)} />
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem de compartilhamento nas redes sociais" value={config.seo.image} pending={pendingUploads['seo.image']} onSelect={file => handleImageSelect('seo.image', file)} onClear={() => clearImage('seo.image')} />
                    </div>
                </div>
            </SectionCard>

            <SectionCard title="Hero" icon={<ImageIcon className="h-5 w-5 text-amber-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.hero.label} onChange={v => set('hero.label', v)} />
                    <Field label="Texto do botao" value={config.hero.buttonText} onChange={v => set('hero.buttonText', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.hero.title} onChange={v => set('hero.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.hero.subtitle} onChange={v => set('hero.subtitle', v)} />
                    </div>
                    <Field label="Imagem do hero (URL)" value={config.hero.image} onChange={v => set('hero.image', v)} />
                    <Field label="Alt da imagem" value={config.hero.imageAlt} onChange={v => set('hero.imageAlt', v)} />
                    <GlobalWhatsappPreview className="lg:col-span-2" />
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem do hero" value={config.hero.image} pending={pendingUploads['hero.image']} onSelect={file => handleImageSelect('hero.image', file)} onClear={() => clearImage('hero.image')} />
                    </div>
                </div>

                <EditableTextItems
                    title="Selos do hero"
                    items={config.hero.badges}
                    onAdd={() => addItem('hero.badges', { title: 'Novo selo', text: 'Descricao do selo' })}
                    onChange={(items) => set('hero.badges', items)}
                    onRemove={(index) => removeItem('hero.badges', index)}
                />
            </SectionCard>

            <SectionCard title="Servicos da home" icon={<Wrench className="h-5 w-5 text-blue-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.services.label} onChange={v => set('services.label', v)} />
                    <Field label="Texto dos cards" value={config.services.buttonText} onChange={v => set('services.buttonText', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.services.title} onChange={v => set('services.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.services.subtitle} onChange={v => set('services.subtitle', v)} />
                    </div>
                    <Field label="Botao para pagina de servicos" value={config.services.moreButtonText} onChange={v => set('services.moreButtonText', v)} />
                </div>
                <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm font-medium text-blue-800">
                    Os cards exibidos aqui sao escolhidos em Admin &gt; Servicos, usando o botao "Fixar na home".
                </p>
            </SectionCard>

            <CtaSection title="CTA superior" values={config.ctaTop} path="ctaTop" set={set} />

            <SectionCard title="Quem somos" icon={<Megaphone className="h-5 w-5 text-emerald-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.about.label} onChange={v => set('about.label', v)} />
                    <Field label="Texto do botao" value={config.about.buttonText} onChange={v => set('about.buttonText', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.about.title} onChange={v => set('about.title', v)} />
                    </div>
                    <Field label="Imagem (URL)" value={config.about.image} onChange={v => set('about.image', v)} />
                    <Field label="Alt da imagem" value={config.about.imageAlt} onChange={v => set('about.imageAlt', v)} />
                    <Field label="Titulo do selo da imagem" value={config.about.experienceTitle} onChange={v => set('about.experienceTitle', v)} />
                    <Field label="Texto do selo da imagem" value={config.about.experienceText} onChange={v => set('about.experienceText', v)} />
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem" value={config.about.image} pending={pendingUploads['about.image']} onSelect={file => handleImageSelect('about.image', file)} onClear={() => clearImage('about.image')} />
                    </div>
                </div>

                <EditableStringList
                    title="Paragrafos"
                    items={config.about.paragraphs}
                    multiline
                    onAdd={() => addItem('about.paragraphs', 'Novo paragrafo.')}
                    onChange={(items) => set('about.paragraphs', items)}
                    onRemove={(index) => removeItem('about.paragraphs', index)}
                />
                <EditableStringList
                    title="Marcadores"
                    items={config.about.bullets}
                    onAdd={() => addItem('about.bullets', 'Novo marcador')}
                    onChange={(items) => set('about.bullets', items)}
                    onRemove={(index) => removeItem('about.bullets', index)}
                />
            </SectionCard>

            <SectionCard title="Padrão Mercosul" icon={<ImageIcon className="h-5 w-5 text-blue-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.mercosulChanges.label} onChange={v => set('mercosulChanges.label', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.mercosulChanges.title} onChange={v => set('mercosulChanges.title', v)} />
                    </div>
                    <Field label="Imagem (URL)" value={config.mercosulChanges.image} onChange={v => set('mercosulChanges.image', v)} />
                    <Field label="Alt da imagem" value={config.mercosulChanges.imageAlt} onChange={v => set('mercosulChanges.imageAlt', v)} />
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem da placa" value={config.mercosulChanges.image} pending={pendingUploads['mercosulChanges.image']} onSelect={file => handleImageSelect('mercosulChanges.image', file)} onClear={() => clearImage('mercosulChanges.image')} />
                    </div>
                </div>

                <EditableStringList
                    title="Paragrafos"
                    items={config.mercosulChanges.paragraphs}
                    multiline
                    onAdd={() => addItem('mercosulChanges.paragraphs', 'Novo paragrafo.')}
                    onChange={(items) => set('mercosulChanges.paragraphs', items)}
                    onRemove={(index) => removeItem('mercosulChanges.paragraphs', index)}
                />
            </SectionCard>

            <SectionCard title="Quem deve emplacar" icon={<Wrench className="h-5 w-5 text-indigo-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.mandatoryPlates.label} onChange={v => set('mandatoryPlates.label', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.mandatoryPlates.title} onChange={v => set('mandatoryPlates.title', v)} />
                    </div>
                    <Field label="Imagem (URL)" value={config.mandatoryPlates.image} onChange={v => set('mandatoryPlates.image', v)} />
                    <Field label="Alt da imagem" value={config.mandatoryPlates.imageAlt} onChange={v => set('mandatoryPlates.imageAlt', v)} />
                    <div className="lg:col-span-2">
                        <ImageUploadField label="Upload da imagem dos modelos de placa" value={config.mandatoryPlates.image} pending={pendingUploads['mandatoryPlates.image']} onSelect={file => handleImageSelect('mandatoryPlates.image', file)} onClear={() => clearImage('mandatoryPlates.image')} />
                    </div>
                </div>

                <EditableTextItems
                    title="Itens da lista"
                    items={config.mandatoryPlates.items}
                    onAdd={() => addItem('mandatoryPlates.items', { title: 'Novo item', text: 'Descricao do item.' })}
                    onChange={(items) => set('mandatoryPlates.items', items)}
                    onRemove={(index) => removeItem('mandatoryPlates.items', index)}
                />
            </SectionCard>

            <SectionCard title="Faixa de benefícios" icon={<Star className="h-5 w-5 text-emerald-500" />} defaultOpen>
                <EditableBenefitList
                    items={config.benefits.items}
                    onAdd={() => addItem('benefits.items', { icon: 'quality', title: 'Novo benefício', text: 'Texto do benefício.' })}
                    onChange={(items) => set('benefits.items', items)}
                    onRemove={(index) => removeItem('benefits.items', index)}
                />
            </SectionCard>

            <SectionCard title="Avaliações" icon={<Star className="h-5 w-5 text-amber-500" />} defaultOpen>
                <label className="mb-5 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                    <div>
                        <span className="block text-sm font-bold text-slate-800">Exibir avaliações na home</span>
                        <span className="mt-1 block text-xs font-medium text-slate-500">Quando desativado, a seção não aparece na página inicial.</span>
                    </div>
                    <input
                        type="checkbox"
                        checked={config.reviews.enabled !== false}
                        onChange={e => set('reviews.enabled', e.target.checked)}
                        className="h-5 w-5 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
                    />
                </label>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.reviews.label} onChange={v => set('reviews.label', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.reviews.title} onChange={v => set('reviews.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.reviews.subtitle} onChange={v => set('reviews.subtitle', v)} />
                    </div>
                </div>

                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                    <h4 className="mb-4 text-sm font-bold text-slate-800">Resumo das avaliacoes</h4>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <Field label="Texto de destaque" value={config.reviews.ratingTitle} onChange={v => set('reviews.ratingTitle', v)} />
                        <Field label="Nota de 0 a 5" value={String(config.reviews.aggregateRating)} onChange={v => set('reviews.aggregateRating', Math.max(0, Math.min(5, Number(v) || 0)))} />
                        <Field label="Texto antes da quantidade" value={config.reviews.reviewCountPrefix} onChange={v => set('reviews.reviewCountPrefix', v)} />
                        <Field label="Quantidade de avaliacoes" value={String(config.reviews.reviewCount)} onChange={v => set('reviews.reviewCount', Math.max(0, Number(v) || 0))} />
                        <Field label="Texto depois da quantidade" value={config.reviews.reviewCountSuffix} onChange={v => set('reviews.reviewCountSuffix', v)} />
                        <Field label="Nome da plataforma" value={config.reviews.platformName} onChange={v => set('reviews.platformName', v)} />
                        <div className="lg:col-span-2">
                            <Field label="Link da plataforma" value={config.reviews.platformUrl} onChange={v => set('reviews.platformUrl', v)} />
                        </div>
                    </div>
                </div>

                <EditableReviewList
                    items={config.reviews.items}
                    pendingUploads={pendingUploads}
                    onAdd={() => addItem('reviews.items', { name: 'Novo cliente', role: 'Cliente verificado', photo: '/images/backlinks-avatar-1.svg', rating: 5, reviewUrl: '', text: 'Escreva aqui o depoimento do cliente.' })}
                    onChange={(items) => set('reviews.items', items)}
                    onRemove={(index) => removeItem('reviews.items', index)}
                    onImageSelect={(index, file) => handleImageSelect(`reviews.items.${index}.photo`, file)}
                    onImageClear={(index) => clearImage(`reviews.items.${index}.photo`)}
                />
            </SectionCard>

            <SectionCard title="Emplacamento delivery" icon={<ImageIcon className="h-5 w-5 text-emerald-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.delivery.label} onChange={v => set('delivery.label', v)} />
                    <Field label="Texto do botao" value={config.delivery.buttonText} onChange={v => set('delivery.buttonText', v)} />
                    <div>
                        <Field label="Titulo" value={config.delivery.title} onChange={v => set('delivery.title', v)} />
                    </div>
                    <div>
                        <Field label="Destaque azul" value={config.delivery.highlight} onChange={v => set('delivery.highlight', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Texto principal" value={config.delivery.text} onChange={v => set('delivery.text', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Chamada antes do botao" value={config.delivery.callout} onChange={v => set('delivery.callout', v)} rows={2} />
                    </div>
                    <Field label="Imagem (URL)" value={config.delivery.image} onChange={v => set('delivery.image', v)} />
                    <Field label="Alt da imagem" value={config.delivery.imageAlt} onChange={v => set('delivery.imageAlt', v)} />
                    <div className="lg:col-span-2">
                        <ImageUploadField
                            label="Upload da imagem do delivery"
                            value={config.delivery.image}
                            pending={pendingUploads['delivery.image']}
                            onSelect={file => handleImageSelect('delivery.image', file)}
                            onClear={() => clearImage('delivery.image')}
                        />
                    </div>
                </div>

                <EditableStringList
                    title="Marcadores da lista"
                    items={config.delivery.items}
                    onAdd={() => addItem('delivery.items', 'Novo marcador')}
                    onChange={(items) => set('delivery.items', items)}
                    onRemove={(index) => removeItem('delivery.items', index)}
                />
            </SectionCard>

            <SectionCard title="Blog" icon={<Newspaper className="h-5 w-5 text-sky-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.blog.label} onChange={v => set('blog.label', v)} />
                    <Field label="Texto do botao" value={config.blog.buttonText} onChange={v => set('blog.buttonText', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.blog.title} onChange={v => set('blog.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.blog.subtitle} onChange={v => set('blog.subtitle', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <Field label="Link do botao" value={config.blog.buttonHref} onChange={v => set('blog.buttonHref', v)} />
                    </div>
                    <Field label="Titulo quando nao houver posts" value={config.blog.emptyTitle} onChange={v => set('blog.emptyTitle', v)} />
                    <Field label="Texto quando nao houver posts" value={config.blog.emptyText} onChange={v => set('blog.emptyText', v)} />
                </div>
                <p className="mt-4 rounded-xl bg-sky-50 p-4 text-sm font-medium text-sky-800">
                    A home exibe automaticamente os 3 posts publicados mais recentes. Os artigos continuam sendo gerenciados em Admin &gt; Artigos.
                </p>
            </SectionCard>

            <SectionCard title="FAQ" icon={<HelpCircle className="h-5 w-5 text-purple-500" />} defaultOpen>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field label="Etiqueta" value={config.faq.label} onChange={v => set('faq.label', v)} />
                    <div className="lg:col-span-2">
                        <Field label="Titulo" value={config.faq.title} onChange={v => set('faq.title', v)} />
                    </div>
                    <div className="lg:col-span-2">
                        <TextArea label="Subtitulo" value={config.faq.subtitle} onChange={v => set('faq.subtitle', v)} />
                    </div>
                </div>

                <EditableFaqList
                    items={config.faq.items}
                    onAdd={() => addItem('faq.items', { question: 'Nova pergunta', answer: 'Nova resposta.' })}
                    onChange={(items) => set('faq.items', items)}
                    onRemove={(index) => removeItem('faq.items', index)}
                />
            </SectionCard>

            <CtaSection title="CTA inferior" values={config.ctaBottom} path="ctaBottom" set={set} />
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

function Field({ label, value, onChange, placeholder = '' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <input className={inputClass} value={value || ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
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

function CtaSection({ title, values, path, set }: { title: string; values: HomeConfig['ctaTop']; path: 'ctaTop' | 'ctaBottom'; set: (path: string, value: any) => void }) {
    return (
        <SectionCard title={title} icon={<Megaphone className="h-5 w-5 text-blue-500" />}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Field label="Texto do simbolo" value={values.iconText} onChange={v => set(`${path}.iconText`, v)} />
                <Field label="Texto do botao" value={values.buttonText} onChange={v => set(`${path}.buttonText`, v)} />
                <Field label="Etiqueta" value={values.label} onChange={v => set(`${path}.label`, v)} />
                <div className="lg:col-span-2">
                    <Field label="Titulo" value={values.title} onChange={v => set(`${path}.title`, v)} />
                </div>
                <div className="lg:col-span-2">
                    <TextArea label="Texto" value={values.text} onChange={v => set(`${path}.text`, v)} />
                </div>
            </div>
        </SectionCard>
    );
}

function EditableStringList({ title, items, onAdd, onChange, onRemove, multiline = false }: {
    title: string;
    items: string[];
    onAdd: () => void;
    onChange: (items: string[]) => void;
    onRemove: (index: number) => void;
    multiline?: boolean;
}) {
    return (
        <div className="mt-6 space-y-3">
            <ListHeader title={title} onAdd={onAdd} />
            {items.map((item, index) => (
                <div key={`${title}-${index}`} className="flex gap-3">
                    {multiline ? (
                        <textarea className={`${inputClass} resize-y`} rows={2} value={item || ''} onChange={e => {
                            const next = [...items];
                            next[index] = e.target.value;
                            onChange(next);
                        }} />
                    ) : (
                        <input className={inputClass} value={item || ''} onChange={e => {
                            const next = [...items];
                            next[index] = e.target.value;
                            onChange(next);
                        }} />
                    )}
                    <RemoveButton onClick={() => onRemove(index)} />
                </div>
            ))}
        </div>
    );
}

function EditableTextItems({ title, items, onAdd, onChange, onRemove }: {
    title: string;
    items: TextItem[];
    onAdd: () => void;
    onChange: (items: TextItem[]) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <div className="mt-6 space-y-3">
            <ListHeader title={title} onAdd={onAdd} />
            {items.map((item, index) => (
                <div key={`${title}-${index}`} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 lg:grid-cols-[1fr_1.4fr_auto]">
                    <Field label="Titulo" value={item.title} onChange={v => {
                        const next = [...items];
                        next[index] = { ...next[index], title: v };
                        onChange(next);
                    }} />
                    <Field label="Texto" value={item.text} onChange={v => {
                        const next = [...items];
                        next[index] = { ...next[index], text: v };
                        onChange(next);
                    }} />
                    <RemoveButton onClick={() => onRemove(index)} />
                </div>
            ))}
        </div>
    );
}

function EditableBenefitList({ items, onAdd, onChange, onRemove }: {
    items: TextItem[];
    onAdd: () => void;
    onChange: (items: TextItem[]) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <div className="space-y-3">
            <p className="rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                Icones disponiveis: quality, price, payment, speed e location.
            </p>
            <ListHeader title="Beneficios" onAdd={onAdd} />
            {items.map((item, index) => (
                <div key={`benefit-${index}`} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 lg:grid-cols-[.75fr_1fr_1.5fr_auto]">
                    <Field label="Icone" value={item.icon || 'quality'} onChange={v => {
                        const next = [...items];
                        next[index] = { ...next[index], icon: v };
                        onChange(next);
                    }} />
                    <Field label="Titulo" value={item.title} onChange={v => {
                        const next = [...items];
                        next[index] = { ...next[index], title: v };
                        onChange(next);
                    }} />
                    <Field label="Texto" value={item.text} onChange={v => {
                        const next = [...items];
                        next[index] = { ...next[index], text: v };
                        onChange(next);
                    }} />
                    <RemoveButton onClick={() => onRemove(index)} />
                </div>
            ))}
        </div>
    );
}

function EditableReviewList({ items, pendingUploads, onAdd, onChange, onRemove, onImageSelect, onImageClear }: {
    items: ReviewItem[];
    pendingUploads: Record<string, File>;
    onAdd: () => void;
    onChange: (items: ReviewItem[]) => void;
    onRemove: (index: number) => void;
    onImageSelect: (index: number, file: File) => void;
    onImageClear: (index: number) => void;
}) {
    const updateItem = (index: number, patch: Partial<ReviewItem>) => {
        const next = [...items];
        next[index] = { ...next[index], ...patch };
        onChange(next);
    };

    return (
        <div className="mt-6 space-y-3">
            <ListHeader title="Depoimentos" onAdd={onAdd} />
            {items.map((item, index) => {
                const photoPath = `reviews.items.${index}.photo`;
                return (
                    <div key={`review-${index}`} className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-4 lg:grid-cols-[220px_1fr_auto]">
                        <ImageUploadField
                            label="Foto do cliente"
                            value={item.photo}
                            pending={pendingUploads[photoPath]}
                            onSelect={file => onImageSelect(index, file)}
                            onClear={() => onImageClear(index)}
                        />
                        <div className="grid gap-3">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <Field label="Nome" value={item.name} onChange={v => updateItem(index, { name: v })} />
                                <Field label="Subtitulo" value={item.role} onChange={v => updateItem(index, { role: v })} />
                            </div>
                            <Field
                                label="Nota (1 a 5)"
                                value={String(item.rating || 5)}
                                onChange={v => {
                                    const rating = Math.max(1, Math.min(5, Number(v) || 5));
                                    updateItem(index, { rating });
                                }}
                            />
                            <Field label="Link da avaliação no Google" value={item.reviewUrl || ''} onChange={v => updateItem(index, { reviewUrl: v })} placeholder="https://g.co/kgs/..." />
                            <TextArea label="Texto da avaliação" value={item.text} onChange={v => updateItem(index, { text: v })} rows={4} />
                        </div>
                        <RemoveButton onClick={() => onRemove(index)} />
                    </div>
                );
            })}
        </div>
    );
}

function EditableFaqList({ items, onAdd, onChange, onRemove }: {
    items: FaqItem[];
    onAdd: () => void;
    onChange: (items: FaqItem[]) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <div className="mt-6 space-y-3">
            <ListHeader title="Perguntas" onAdd={onAdd} />
            {items.map((item, index) => (
                <div key={`faq-${index}`} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 lg:grid-cols-[1fr_auto]">
                    <div className="grid gap-3">
                        <Field label="Pergunta" value={item.question} onChange={v => {
                            const next = [...items];
                            next[index] = { ...next[index], question: v };
                            onChange(next);
                        }} />
                        <TextArea label="Resposta" value={item.answer} onChange={v => {
                            const next = [...items];
                            next[index] = { ...next[index], answer: v };
                            onChange(next);
                        }} />
                    </div>
                    <RemoveButton onClick={() => onRemove(index)} />
                </div>
            ))}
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
