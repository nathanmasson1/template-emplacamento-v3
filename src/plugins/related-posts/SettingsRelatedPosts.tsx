import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Save } from 'lucide-react';
import { githubApi } from '../../lib/adminApi';
import { triggerToast } from '../../components/admin/CmsToaster';

const CONFIG_PATH = 'src/data/pluginsConfig.json';

export default function SettingsRelatedPosts() {
  const [enabled, setEnabled] = useState(false);
  const [count, setCount] = useState(3);
  const [fullConfig, setFullConfig] = useState<any>(null);
  const [fileSha, setFileSha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    githubApi('read', CONFIG_PATH)
      .then(data => {
        const config = JSON.parse(data.content || '{}');
        const relatedPosts = config.relatedPosts || {};
        setFullConfig(config);
        setFileSha(data.sha || '');
        setEnabled(relatedPosts.enabled !== false);
        setCount(Math.max(1, Math.min(12, Number(relatedPosts.count) || 3)));
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    triggerToast('Salvando Related Posts...', 'progress', 30);
    try {
      const updated = {
        ...fullConfig,
        relatedPosts: { enabled, count },
      };
      const result = await githubApi('write', CONFIG_PATH, {
        content: JSON.stringify(updated, null, 4),
        sha: fileSha || undefined,
        message: 'CMS: Update Related Posts settings',
      });
      setFullConfig(updated);
      setFileSha(result.sha || fileSha);
      triggerToast('Related Posts configurado!', 'success', 100);
    } catch (err: any) {
      setError(err.message);
      triggerToast(`Erro: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-20 text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
    </div>
  );

  if (error && !fullConfig) return (
    <div className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
      <AlertCircle className="h-5 w-5 shrink-0" />
      <p>{error}</p>
    </div>
  );

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h3 className="font-bold text-slate-800">Ativar posts relacionados</h3>
            <p className="mt-1 text-sm text-slate-500">Exibe artigos da mesma categoria ao final de cada post.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Ativar posts relacionados"
            onClick={() => setEnabled(value => !value)}
            className={`relative h-7 w-14 shrink-0 rounded-full transition-colors ${enabled ? 'bg-violet-600' : 'bg-slate-200'}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? 'left-8' : 'left-1'}`} />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label htmlFor="related-posts-count" className="mb-2 block text-sm font-bold uppercase tracking-wider text-slate-500">
          Quantidade de posts
        </label>
        <input
          id="related-posts-count"
          type="number"
          min={1}
          max={12}
          value={count}
          onChange={event => setCount(Math.max(1, Math.min(12, Number(event.target.value) || 1)))}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
        />
        <p className="mt-2 text-xs text-slate-500">Escolha entre 1 e 12 artigos relacionados.</p>
      </div>

      {error && (
        <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
        </div>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-violet-700 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Salvando...' : 'Salvar configuração'}
      </button>
    </div>
  );
}
