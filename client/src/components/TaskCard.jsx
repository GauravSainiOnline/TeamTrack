import { AlertTriangle, Calendar, User } from 'lucide-react';

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-amber-50 text-amber-700',
  high: 'bg-red-50 text-red-700',
};

export default function TaskCard({ task, onClick, onDragStart }) {
  const isDone = task.status === 'done';
  const isOverdue = !isDone && task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onClick={() => onClick(task)}
      className={`bg-white border rounded-lg p-3 shadow-sm cursor-pointer hover:border-indigo-300 transition ${
        task.isBlocked && !isDone ? 'border-red-300' : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
            PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
          }`}
        >
          {task.priority}
        </span>

        {task.isBlocked && !isDone && (
          <span className="flex items-center gap-1 text-xs font-medium text-red-600">
            <AlertTriangle className="w-3.5 h-3.5" />
            Blocked
          </span>
        )}
      </div>

      <h3 className="text-sm font-medium text-slate-900 mb-3">{task.title}</h3>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1 truncate">
          <User className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{task.assigneeId?.name || 'Unassigned'}</span>
        </span>

        {task.dueDate && (
          <span
            className={`flex items-center gap-1 shrink-0 ${
              isOverdue ? 'text-red-600 font-medium' : ''
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}
