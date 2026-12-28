import { useState } from 'react';
import { Check, Copy, Link2, RefreshCw, X } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function ShareModal({ project, onUpdated, onClose }) {
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const shareUrl = project.shareToken
    ? `${window.location.origin}/share/${project.shareToken}`
    : '';

  async function updateShare(payload) {
    setError('');
    setSaving(true);
    try {
      const data = await apiRequest(`/api/projects/${project._id}/share`, {
        method: 'PATCH',
        body: payload,
      });
      onUpdated({
        ...project,
        shareEnabled: data.shareEnabled,
        shareToken: data.shareToken,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Link2 className="w-5 h-5 text-indigo-600" />
            Professor Share Link
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-500 mb-4">
          Anyone with this link can view progress, blockers, and member contributions without logging in.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 mb-4 cursor-pointer">
          <span className="text-sm font-medium text-slate-800">Enable public read-only link</span>
          <input
            type="checkbox"
            checked={Boolean(project.shareEnabled)}
            disabled={saving}
            onChange={(e) => updateShare({ enabled: e.target.checked })}
            className="w-4 h-4 accent-indigo-600"
          />
        </label>

        {project.shareEnabled && shareUrl && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700"
              />
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3 py-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              onClick={() => updateShare({ enabled: true, regenerate: true })}
              disabled={saving}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate link (disables old URL)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
