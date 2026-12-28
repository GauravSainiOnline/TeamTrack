import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function ActivityPanel({ projectId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/projects/${projectId}/activity`)
      .then((data) => setActivities(data.activities))
      .catch(() => setActivities([]))
      .finally(() => setLoading(false));
  }, [projectId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-2xl">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 mb-4">
        <History className="w-4 h-4 text-slate-500" />
        Recent Activity
      </h2>

      {loading ? (
        <p className="text-sm text-slate-500">Loading activity...</p>
      ) : activities.length === 0 ? (
        <p className="text-sm text-slate-500">No activity recorded yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {activities.map((item) => (
            <li key={item._id} className="py-3 flex items-start justify-between gap-4">
              <p className="text-sm text-slate-700">{item.summary}</p>
              <span className="text-xs text-slate-400 shrink-0">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
