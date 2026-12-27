import { useState } from 'react';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard.jsx';

export default function KanbanColumn({
  status,
  title,
  tasks,
  onSelectTask,
  onDragStart,
  onDropTask,
  onAddTask,
}) {
  const [isOver, setIsOver] = useState(false);

  function handleDragOver(e) {
    e.preventDefault();
    setIsOver(true);
  }

  function handleDragLeave() {
    setIsOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsOver(false);
    onDropTask(status);
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col rounded-xl p-3 min-h-[26rem] border transition ${
        isOver ? 'bg-indigo-50 border-indigo-300' : 'bg-slate-100 border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <span className="text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-full px-2 py-0.5">
            {tasks.length}
          </span>
        </div>

        <button
          onClick={() => onAddTask(status)}
          title="Add task"
          className="text-slate-500 hover:text-indigo-600 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2.5 flex-1">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            onClick={onSelectTask}
            onDragStart={onDragStart}
          />
        ))}
        {tasks.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-300 rounded-lg">
            Drop tasks here
          </p>
        )}
      </div>
    </div>
  );
}
