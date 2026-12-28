import { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function MembersPanel({ project, isOwner, onUpdated }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setLoading(true);

    try {
      const data = await apiRequest(`/api/projects/${project._id}/members`, {
        method: 'POST',
        body: { email },
      });
      onUpdated(data.project);
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(userId) {
    if (!window.confirm('Remove this member from the project?')) return;
    setError('');

    try {
      const data = await apiRequest(`/api/projects/${project._id}/members/${userId}`, {
        method: 'DELETE',
      });
      onUpdated(data.project);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-2xl">
      <h2 className="font-semibold text-slate-900 mb-4">
        Team Members ({project.members.length})
      </h2>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {isOwner && (
        <form onSubmit={handleAdd} className="flex gap-2 mb-5">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@college.edu"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Adding...' : 'Add'}</span>
          </button>
        </form>
      )}

      <ul className="divide-y divide-slate-100">
        {project.members.map((member) => {
          const user = member.userId;
          return (
            <li key={user._id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                  {member.role}
                </span>

                {isOwner && member.role !== 'owner' && (
                  <button
                    onClick={() => handleRemove(user._id)}
                    title="Remove member"
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
