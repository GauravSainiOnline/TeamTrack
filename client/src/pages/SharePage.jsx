import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Calendar, FolderKanban } from 'lucide-react';
import { apiRequest } from '../api.js';

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

export default function SharePage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/share/${token}`)
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Loading shared report...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-sm text-center">
          <h1 className="text-lg font-semibold text-slate-900 mb-1">Link unavailable</h1>
          <p className="text-sm text-slate-500">
            {error || 'This share link has been disabled or does not exist.'}
          </p>
        </div>
      </div>
    );
  }

  const { project, summary, tasks, activities } = data;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 mb-2">
            <FolderKanban className="w-4 h-4" />
            <span>TeamTrack • Read-Only Project Report</span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold text-slate-900">{project.title}</h1>
                {project.courseCode && (
                  <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                    {project.courseCode}
                  </span>
                )}
              </div>
              {project.description && (
                <p className="text-sm text-slate-500 mt-1">{project.description}</p>
              )}
            </div>

            {project.dueDate && (
              <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
                <Calendar className="w-4 h-4" />
                Due {new Date(project.dueDate).toLocaleDateString()}
              </span>
            )}
          </div>

          <div className="mt-5">
            <div className="flex justify-between text-sm mb-1.5">
              <span className="text-slate-600 font-medium">Completion</span>
              <span className="text-indigo-600 font-semibold">{summary.completionPercent}%</span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600"
                style={{ width: `${summary.completionPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs text-slate-500">Total Tasks</p>
              <p className="text-xl font-semibold text-slate-900">{summary.counts.total}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-xs text-emerald-700">Done</p>
              <p className="text-xl font-semibold text-emerald-800">{summary.counts.done}</p>
            </div>
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
              <p className="text-xs text-amber-700">Overdue</p>
              <p className="text-xl font-semibold text-amber-800">{summary.counts.overdue}</p>
            </div>
            <div className="rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-xs text-red-700">Blocked</p>
              <p className="text-xl font-semibold text-red-800">{summary.counts.blocked}</p>
            </div>
          </div>
        </header>

        <section className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
          <h2 className="font-semibold text-slate-900 mb-4">Member Contributions</h2>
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
              {summary.members.map((m) => (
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
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
          <h2 className="font-semibold text-slate-900 mb-4">Tasks Overview ({tasks.length})</h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks created yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-4">Task</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Assignee</th>
                  <th className="py-2 px-3">Due</th>
                  <th className="py-2 pl-3">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{task.title}</td>
                    <td className="py-3 px-3 text-slate-600">{STATUS_LABELS[task.status]}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {task.assigneeId?.name || 'Unassigned'}
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 pl-3">
                      {task.isBlocked && task.status !== 'done' && (
                        <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {task.blockedReason || 'Blocked'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Recent Activity</h2>
          {activities.length === 0 ? (
            <p className="text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activities.map((item) => (
                <li key={item._id} className="py-2.5 flex items-start justify-between gap-4">
                  <p className="text-sm text-slate-700">{item.summary}</p>
                  <span className="text-xs text-slate-400 shrink-0">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
