import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Link2, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Navbar from '../components/Navbar.jsx';
import KanbanColumn from '../components/KanbanColumn.jsx';
import CreateTaskModal from '../components/CreateTaskModal.jsx';
import TaskDrawer from '../components/TaskDrawer.jsx';
import MembersPanel from '../components/MembersPanel.jsx';
import ActivityPanel from '../components/ActivityPanel.jsx';
import AnalyticsPanel from '../components/AnalyticsPanel.jsx';
import ShareModal from '../components/ShareModal.jsx';

const COLUMNS = [
  { status: 'todo', title: 'To Do' },
  { status: 'in_progress', title: 'In Progress' },
  { status: 'review', title: 'Review' },
  { status: 'done', title: 'Done' },
];

export default function ProjectPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [role, setRole] = useState('member');
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('board');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [onlyBlocked, setOnlyBlocked] = useState(false);

  const [draggedTask, setDraggedTask] = useState(null);
  const [createStatus, setCreateStatus] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showShare, setShowShare] = useState(false);

  const isOwner = role === 'owner';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest(`/api/projects/${projectId}`),
      apiRequest(`/api/projects/${projectId}/tasks`),
    ])
      .then(([projectRes, tasksRes]) => {
        setProject(projectRes.project);
        setRole(projectRes.role);
        setTasks(tasksRes.tasks);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [projectId]);

  function handleDragStart(e, task) {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  }

  async function handleDropTask(targetStatus) {
    if (!draggedTask || draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    const columnTasks = tasks.filter((t) => t.status === targetStatus);
    const nextPosition =
      columnTasks.length > 0
        ? Math.max(...columnTasks.map((t) => t.position || 0)) + 1000
        : 1000;

    const moving = draggedTask;
    setDraggedTask(null);

    // Update UI immediately so dragging feels smooth
    setTasks((prev) =>
      prev.map((t) =>
        t._id === moving._id ? { ...t, status: targetStatus, position: nextPosition } : t
      )
    );

    try {
      const data = await apiRequest(`/api/projects/${projectId}/tasks/${moving._id}/move`, {
        method: 'PATCH',
        body: { status: targetStatus, position: nextPosition },
      });
      setTasks((prev) => prev.map((t) => (t._id === moving._id ? data.task : t)));
    } catch (err) {
      setError(err.message);
      setTasks((prev) => prev.map((t) => (t._id === moving._id ? moving : t)));
    }
  }

  async function handleDeleteProject() {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await apiRequest(`/api/projects/${projectId}`, { method: 'DELETE' });
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredTasks = tasks.filter((task) => {
    if (filterAssignee && task.assigneeId?._id !== filterAssignee) return false;
    if (filterPriority && task.priority !== filterPriority) return false;
    if (onlyBlocked && (!task.isBlocked || task.status === 'done')) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <p className="max-w-6xl mx-auto px-4 py-8 text-sm text-slate-500">Loading project...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <p className="text-sm text-red-600 mb-3">{error || 'Project not found'}</p>
          <Link to="/" className="text-sm text-indigo-600 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const canDeleteTask =
    selectedTask &&
    (isOwner || selectedTask.createdBy?._id === user?._id);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-6">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mb-3">
          <ArrowLeft className="w-3.5 h-3.5" />
          All projects
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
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

          <div className="flex items-center gap-2">
            {isOwner && (
              <>
                <button
                  onClick={() => setShowShare(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium px-3 py-2 cursor-pointer"
                >
                  <Link2 className="w-4 h-4" />
                  Share
                </button>
                <button
                  onClick={handleDeleteProject}
                  title="Delete project"
                  className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:text-red-600 text-slate-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              onClick={() => setCreateStatus('todo')}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-3.5 py-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New task
            </button>
          </div>
        </div>

        <div className="flex items-center gap-6 border-b border-slate-200 mb-6 overflow-x-auto">
          {[
            { id: 'board', label: 'Board' },
            { id: 'analytics', label: 'Contributions' },
            { id: 'members', label: 'Members' },
            { id: 'activity', label: 'Activity' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition cursor-pointer shrink-0 ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'board' && (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <select
                value={filterAssignee}
                onChange={(e) => setFilterAssignee(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All members</option>
                {project.members.map((m) => (
                  <option key={m.userId._id} value={m.userId._id}>
                    {m.userId.name}
                  </option>
                ))}
              </select>

              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <label className="flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyBlocked}
                  onChange={(e) => setOnlyBlocked(e.target.checked)}
                  className="accent-red-600"
                />
                Blocked only
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {COLUMNS.map((col) => (
                <KanbanColumn
                  key={col.status}
                  status={col.status}
                  title={col.title}
                  tasks={filteredTasks.filter((t) => t.status === col.status)}
                  onSelectTask={setSelectedTask}
                  onDragStart={handleDragStart}
                  onDropTask={handleDropTask}
                  onAddTask={setCreateStatus}
                />
              ))}
            </div>
          </>
        )}

        {activeTab === 'analytics' && <AnalyticsPanel projectId={projectId} />}

        {activeTab === 'members' && (
          <MembersPanel project={project} isOwner={isOwner} onUpdated={setProject} />
        )}

        {activeTab === 'activity' && <ActivityPanel projectId={projectId} />}
      </main>

      {createStatus && (
        <CreateTaskModal
          projectId={projectId}
          members={project.members}
          initialStatus={createStatus}
          onClose={() => setCreateStatus(null)}
          onCreated={(task) => setTasks((prev) => [...prev, task])}
        />
      )}

      {selectedTask && (
        <TaskDrawer
          projectId={projectId}
          task={selectedTask}
          members={project.members}
          canDelete={canDeleteTask}
          onClose={() => setSelectedTask(null)}
          onUpdated={(updated) =>
            setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)))
          }
          onDeleted={(deletedId) =>
            setTasks((prev) => prev.filter((t) => t._id !== deletedId))
          }
        />
      )}

      {showShare && (
        <ShareModal
          project={project}
          onUpdated={setProject}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
