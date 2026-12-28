import { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';

export default function AnalyticsPanel({ projectId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/projects/${projectId}/analytics`)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (loading) return <p className="text-sm text-slate-500">Loading contribution stats...</p>;
  if (!data) return <p className="text-sm text-red-600">Could not load analytics.</p>;

  const { counts, completionPercent, members } = data;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-slate-900">Overall Progress</h2>
          <span className="text-sm font-semibold text-indigo-600">{completionPercent}%</span>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Total Tasks</p>
            <p className="text-xl font-semibold text-slate-900">{counts.total}</p>
          </div>
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
            <p className="text-xs text-emerald-700">Completed</p>
            <p className="text-xl font-semibold text-emerald-800">{counts.done}</p>
          </div>
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
            <p className="text-xs text-amber-700">Overdue</p>
            <p className="text-xl font-semibold text-amber-800">{counts.overdue}</p>
          </div>
          <div className="rounded-lg bg-red-50 border border-red-200 p-3">
            <p className="text-xs text-red-700">Blocked</p>
            <p className="text-xl font-semibold text-red-800">{counts.blocked}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
        <h2 className="font-semibold text-slate-900 mb-4">Contribution Breakdown</h2>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <th className="py-2 pr-4">Member</th>
              <th className="py-2 px-3">Assigned</th>
              <th className="py-2 px-3">Completed</th>
              <th className="py-2 px-3">Overdue</th>
              <th className="py-2 px-3">Blocked</th>
              <th className="py-2 pl-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.userId}>
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{m.role}</p>
                </td>
                <td className="py-3 px-3">{m.assigned}</td>
                <td className="py-3 px-3 text-emerald-700 font-medium">{m.completed}</td>
                <td className="py-3 px-3 text-amber-700">{m.overdue}</td>
                <td className="py-3 px-3 text-red-600">{m.blocked}</td>
                <td className="py-3 pl-3 text-slate-600">{m.activityCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
