import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, BarChart3, FolderKanban, KanbanSquare, Link2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500 bg-slate-50">
        Loading...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <FolderKanban className="w-5 h-5 text-indigo-600" />
          <span>TeamTrack</span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5"
          >
            Log in
          </Link>
          <Link
            to="/register"
            className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
          >
            Get started
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-4xl mx-auto">
        <span className="inline-block text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-3 py-1 mb-5">
          Built for college team projects
        </span>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 mb-4">
          Track tasks, spot blockers, and prove who did the work.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mb-8">
          A simple project tracker for student teams with a Kanban board, per-member contribution
          stats, and a read-only share link for professors.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-6 py-3 rounded-lg"
          >
            <span>Start a project</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-sm font-medium px-6 py-3 rounded-lg"
          >
            Log in
          </Link>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 w-full text-left">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <KanbanSquare className="w-5 h-5 text-indigo-600 mb-2" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1">Kanban Board</h2>
            <p className="text-xs text-slate-500">
              Drag tasks across To Do, In Progress, Review, and Done with clear deadlines.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <BarChart3 className="w-5 h-5 text-indigo-600 mb-2" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1">Contribution Stats</h2>
            <p className="text-xs text-slate-500">
              See assigned, completed, overdue, and blocked tasks per teammate automatically.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <Link2 className="w-5 h-5 text-indigo-600 mb-2" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1">Professor Share Link</h2>
            <p className="text-xs text-slate-500">
              Share one read-only progress URL with faculty — no evaluator login required.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-400">
        TeamTrack — Student Team Project Tracker
      </footer>
    </div>
  );
}
