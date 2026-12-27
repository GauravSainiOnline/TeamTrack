import { useEffect, useState } from 'react';
import { AlertTriangle, MessageSquare, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function TaskDrawer({
  projectId,
  task,
  members,
  canDelete,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId?._id || '');
  const [dueDate, setDueDate] = useState(task.dueDate ? task.dueDate.slice(0, 10) : '');
  const [isBlocked, setIsBlocked] = useState(Boolean(task.isBlocked));
  const [blockedReason, setBlockedReason] = useState(task.blockedReason || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(true);

  useEffect(() => {
    setLoadingComments(true);
    apiRequest(`/api/projects/${projectId}/tasks/${task._id}/comments`)
      .then((data) => setComments(data.comments))
      .catch(() => setComments([]))
      .finally(() => setLoadingComments(false));
  }, [projectId, task._id]);

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      let updated = task;

      if (status !== task.status) {
        const moved = await apiRequest(
          `/api/projects/${projectId}/tasks/${task._id}/move`,
          { method: 'PATCH', body: { status, position: task.position } }
        );
        updated = moved.task;
      }

      const data = await apiRequest(`/api/projects/${projectId}/tasks/${task._id}`, {
        method: 'PATCH',
        body: {
          title,
          description,
          priority,
          assigneeId: assigneeId || null,
          dueDate: dueDate || null,
          isBlocked,
          blockedReason: isBlocked ? blockedReason : '',
        },
      });
      updated = data.task;
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this task?')) return;
    try {
      await apiRequest(`/api/projects/${projectId}/tasks/${task._id}`, {
        method: 'DELETE',
      });
      onDeleted(task._id);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      const data = await apiRequest(`/api/projects/${projectId}/tasks/${task._id}/comments`, {
        method: 'POST',
        body: { body: commentText },
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-end z-50">
      <div className="w-full max-w-md bg-white h-full overflow-y-auto shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Task Details</h2>
          <div className="flex items-center gap-2">
            {canDelete && (
              <button
                onClick={handleDelete}
                title="Delete task"
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 border-b border-slate-200">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Assignee</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId._id} value={m.userId._id}>
                    {m.userId.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 bg-slate-50 space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isBlocked}
                onChange={(e) => setIsBlocked(e.target.checked)}
                className="rounded border-slate-300"
              />
              <AlertTriangle className="w-4 h-4 text-red-500" />
              Mark as blocked
            </label>
            {isBlocked && (
              <input
                type="text"
                value={blockedReason}
                onChange={(e) => setBlockedReason(e.target.value)}
                placeholder="What is blocking this task?"
                className="w-full rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm"
              />
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>

        <div className="p-5 flex-1 flex flex-col">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 mb-3">
            <MessageSquare className="w-4 h-4" />
            Comments ({comments.length})
          </h3>

          <div className="space-y-3 mb-4 flex-1">
            {loadingComments ? (
              <p className="text-xs text-slate-400">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-slate-400">No comments yet.</p>
            ) : (
              comments.map((c) => (
                <div key={c._id} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-700">{c.authorId?.name || 'Member'}</span>
                    <span>{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{c.body}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-sm rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium cursor-pointer"
            >
              Post
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
