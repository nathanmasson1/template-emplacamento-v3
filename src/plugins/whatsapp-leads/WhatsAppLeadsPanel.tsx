import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Download, Loader2, MessageCircle, Save, Search, Trash2, Users } from 'lucide-react';
import { githubApi } from '../../lib/adminApi';
import { triggerToast } from '../../components/admin/CmsToaster';

const CONFIG_PATH = 'src/data/pluginsConfig.json';

type Lead = {
  id: string;
  phone: string;
  phoneDigits: string;
  capturedAt: string;
  pageUrl?: string;
  pageTitle?: string;
  sourceText?: string;
  targetUrl?: string;
};

type ClickEvent = {
  id: string;
  eventType: string;
  clickedAt: string;
  phone?: string;
  phoneDigits?: string;
  pageUrl?: string;
  pageTitle?: string;
  sourceText?: string;
  targetUrl?: string;
};

type PluginConfig = {
  enabled: boolean;
  title: string;
  fieldTitle: string;
  buttonText: string;
  logo: string;
};

const fallbackConfig: PluginConfig = {
  enabled: true,
  title: 'Olá! Fale agora pelo WhatsApp',
  fieldTitle: 'Insira seu telefone',
  buttonText: 'Iniciar conversa',
  logo: '',
};

export default function WhatsAppLeadsPanel() {
  const [config, setConfig] = useState<PluginConfig>(fallbackConfig);
  const [fullConfig, setFullConfig] = useState<any>({});
  const [configSha, setConfigSha] = useState('');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [clicks, setClicks] = useState<ClickEvent[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      githubApi('read', CONFIG_PATH).catch(() => ({ content: '{}', sha: '' })),
      fetch('/api/admin/plugins/whatsapp-leads/leads').then(r => r.json()),
    ])
      .then(([configFile, leadsData]) => {
        const parsed = JSON.parse(configFile.content || '{}');
        setFullConfig(parsed);
        setConfigSha(configFile.sha || '');
        setConfig({
          ...fallbackConfig,
          ...(parsed.whatsappLeads || {}),
          enabled: parsed.whatsappLeads?.enabled !== false,
        });

        if (leadsData?.error) throw new Error(leadsData.error);
        setLeads(Array.isArray(leadsData.leads) ? leadsData.leads : []);
        setClicks(Array.isArray(leadsData.clicks) ? leadsData.clicks : []);
      })
      .catch(err => setError(err.message || 'Erro ao carregar plugin.'))
      .finally(() => setLoading(false));
  }, []);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      [lead.phone, lead.phoneDigits, lead.pageTitle, lead.pageUrl, lead.sourceText]
        .some(value => String(value || '').toLowerCase().includes(q))
    );
  }, [leads, search]);

  const trackedClicks = useMemo(() => {
    const submitEvents = clicks.filter(click => click.eventType === 'modal_submit_click');

    return clicks
      .filter(click => click.eventType !== 'modal_submit_click')
      .map((click) => {
        if (hasValidPhoneDigits(click.phoneDigits || click.phone)) return click;

        const clickTime = Date.parse(click.clickedAt || '');
        const matchingSubmit = submitEvents.find((submit) => {
          const submitTime = Date.parse(submit.clickedAt || '');
          return hasValidPhoneDigits(submit.phoneDigits || submit.phone)
            && submit.targetUrl === click.targetUrl
            && submit.pageUrl === click.pageUrl
            && Number.isFinite(clickTime)
            && Number.isFinite(submitTime)
            && submitTime >= clickTime
            && submitTime - clickTime <= 30 * 60 * 1000;
        });

        return matchingSubmit
          ? { ...click, phone: matchingSubmit.phone || click.phone, phoneDigits: matchingSubmit.phoneDigits || click.phoneDigits }
          : click;
      });
  }, [clicks]);

  function update<K extends keyof PluginConfig>(key: K, value: PluginConfig[K]) {
    setConfig(prev => ({ ...prev, [key]: value }));
  }

  async function saveConfig() {
    setSaving(true);
    setError('');
    triggerToast('Salvando plugin de WhatsApp...', 'progress', 30);

    try {
      const nextConfig = {
        ...fullConfig,
        whatsappLeads: config,
      };

      const result = await githubApi('write', CONFIG_PATH, {
        content: JSON.stringify(nextConfig, null, 4),
        sha: configSha || undefined,
        message: 'CMS: Update WhatsApp lead modal settings',
      });

      setFullConfig(nextConfig);
      setConfigSha(result.sha || configSha);
      triggerToast('Plugin de WhatsApp salvo!', 'success', 100);
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar.');
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const header = 'Tipo,Telefone,Data e hora,Pagina,Botao,Link do WhatsApp';
    const rows = trackedClicks.map(click => [
      csvCell(clickEventLabel(click.eventType)),
      csvCell(click.phone || click.phoneDigits || 'Não preenchido'),
      csvCell(formatDateTime(click.clickedAt)),
      csvCell(click.pageTitle || click.pageUrl || ''),
      csvCell(click.sourceText || ''),
      csvCell(click.targetUrl || ''),
    ].join(','));

    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whatsapp_clicks_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function clearRecords() {
    if (!window.confirm('Limpar todos os cliques e telefones salvos? Esta ação não pode ser desfeita.')) return;

    setClearing(true);
    setError('');
    triggerToast('Limpando registros do WhatsApp...', 'progress', 30);

    try {
      const response = await fetch('/api/admin/plugins/whatsapp-leads/leads', { method: 'DELETE' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.error) throw new Error(payload.error || 'Erro ao limpar registros.');

      setLeads([]);
      setClicks([]);
      triggerToast('Registros limpos!', 'success', 100);
    } catch (err: any) {
      setError(err.message || 'Erro ao limpar registros.');
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setClearing(false);
    }
  }

  const emptyClickCount = trackedClicks.filter(click => !hasValidPhoneDigits(click.phoneDigits || click.phone)).length;
  const inputClass = 'w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all shadow-sm';
  const labelClass = 'block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400 bg-white rounded-3xl border border-slate-200">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-violet-500" />
        <p className="font-medium animate-pulse">Carregando plugin...</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.25fr)]">
      <section className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <button
            type="button"
            onClick={() => update('enabled', !config.enabled)}
            className="flex w-full items-center justify-between gap-4 text-left"
          >
            <div>
              <h2 className="font-bold text-slate-800">Modal antes do WhatsApp</h2>
              <p className="text-sm text-slate-500 mt-1">
                {config.enabled
                  ? 'Ativo: links de atendimento abrem o modal, contam cliques e salvam telefones preenchidos.'
                  : 'Desativado: os links vão direto para o WhatsApp.'}
              </p>
            </div>
            <span className={`relative h-7 w-14 rounded-full transition-colors ${config.enabled ? 'bg-violet-600' : 'bg-slate-300'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${config.enabled ? 'left-8' : 'left-1'}`} />
            </span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">Textos do modal</h2>
              <p className="text-xs text-slate-500">Personalize o convite exibido antes do WhatsApp.</p>
            </div>
          </div>

          <div>
            <label className={labelClass}>Título</label>
            <input className={inputClass} value={config.title} onChange={event => update('title', event.target.value)} />
          </div>

          <div>
            <label className={labelClass}>Texto acima do campo</label>
            <input className={inputClass} value={config.fieldTitle} onChange={event => update('fieldTitle', event.target.value)} />
          </div>

          <div>
            <label className={labelClass}>Texto do botão</label>
            <input className={inputClass} value={config.buttonText} onChange={event => update('buttonText', event.target.value)} />
          </div>

          <div>
            <label className={labelClass}>Logo do modal</label>
            <input className={inputClass} value={config.logo} onChange={event => update('logo', event.target.value)} placeholder="/uploads/placas-rp-logo.svg" />
            <p className="mt-2 text-xs text-slate-400">Deixe vazio para usar a logo principal do site.</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-700 border-l-4 border-red-500 text-sm font-medium rounded-r-xl flex gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}
          </div>
        )}

        <button
          onClick={saveConfig}
          disabled={saving}
          className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-sm shadow-violet-600/20"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Salvando...' : 'Salvar plugin'}
        </button>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">Cliques e telefones</h2>
              <p className="text-xs text-slate-500">Histórico com data, hora, página e status do telefone.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={trackedClicks.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              Exportar cliques
            </button>
            <button
              type="button"
              onClick={clearRecords}
              disabled={clearing || (clicks.length === 0 && leads.length === 0)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-50 border border-red-100 rounded-xl text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors shadow-sm"
            >
              {clearing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {clearing ? 'Limpando...' : 'Limpar registros'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-6 border-b border-slate-100 sm:grid-cols-3">
          <MetricCard label="Cliques registrados" value={trackedClicks.length} tone="violet" />
          <MetricCard label="Telefones capturados" value={leads.length} tone="emerald" />
          <MetricCard label="Sem telefone" value={emptyClickCount} tone="amber" />
        </div>

        <div className="p-6 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Buscar por telefone, página ou botão..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
            />
          </div>
        </div>

        <div className="p-6">
          <h3 className="font-bold text-slate-800 mb-3">Telefones capturados</h3>
          {filteredLeads.length === 0 ? (
            <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              <p className="text-sm font-medium">{leads.length === 0 ? 'Nenhum telefone capturado ainda.' : 'Nenhum telefone encontrado para sua busca.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Telefone</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Data e hora</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Página</th>
                    <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Botão</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead, index) => (
                    <tr key={lead.id || `${lead.phoneDigits}-${lead.capturedAt}`} className={`border-b border-slate-50 hover:bg-slate-50/60 transition-colors ${index === filteredLeads.length - 1 ? 'border-0' : ''}`}>
                      <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">{lead.phone || lead.phoneDigits}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(lead.capturedAt)}</td>
                      <td className="px-4 py-3 text-slate-600 min-w-[220px]">
                        <span className="block font-medium text-slate-700">{lead.pageTitle || 'Página do site'}</span>
                        {lead.pageUrl && <span className="block max-w-[280px] truncate text-xs text-slate-400">{lead.pageUrl}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{lead.sourceText || 'WhatsApp'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value, tone }: { label: string; value: number; tone: 'violet' | 'emerald' | 'amber' }) {
  const toneClass = {
    violet: 'bg-violet-50 text-violet-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
  }[tone];

  return (
    <div className={`rounded-2xl p-4 ${toneClass}`}>
      <strong className="block text-2xl font-black leading-none">{value}</strong>
      <span className="mt-1 block text-xs font-bold uppercase tracking-wider">{label}</span>
    </div>
  );
}

function clickEventLabel(eventType: string) {
  if (eventType === 'modal_submit_click') return 'Iniciar conversa';
  if (eventType === 'whatsapp_button_click') return 'Botão WhatsApp';
  return eventType || 'Clique';
}

function formatDateTime(value: string) {
  if (!value) return '';
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function hasValidPhoneDigits(value?: string) {
  let digits = String(value || '').replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  return digits.length >= 10 && digits.length <= 11;
}

function csvCell(value: string) {
  return `"${String(value || '').replace(/"/g, '""')}"`;
}
