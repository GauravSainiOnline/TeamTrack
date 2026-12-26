import { Task } from '../models/Task.js';
import { ActivityLog } from '../models/ActivityLog.js';

export async function buildProjectSummary(project) {
  await project.populate('members.userId', 'name email');

  const [tasks, activities] = await Promise.all([
    Task.find({ projectId: project._id }).select('status assigneeId dueDate isBlocked'),
    ActivityLog.find({ projectId: project._id }).select('actorId'),
  ]);

  const now = new Date();
  const soonCutoff = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const counts = {
    total: tasks.length,
    todo: 0,
    in_progress: 0,
    review: 0,
    done: 0,
    blocked: 0,
    overdue: 0,
    dueSoon: 0,
  };

  const memberMap = new Map();
  for (const member of project.members) {
    const user = member.userId;
    if (!user) continue;
    memberMap.set(user._id.toString(), {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: member.role,
      assigned: 0,
      completed: 0,
      overdue: 0,
      blocked: 0,
      activityCount: 0,
    });
  }

  for (const task of tasks) {
    if (counts[task.status] !== undefined) {
      counts[task.status] += 1;
    }

    const isDone = task.status === 'done';
    const isOverdue = !isDone && task.dueDate && new Date(task.dueDate) < now;
    const isDueSoon =
      !isDone &&
      task.dueDate &&
      new Date(task.dueDate) >= now &&
      new Date(task.dueDate) <= soonCutoff;

    if (task.isBlocked && !isDone) counts.blocked += 1;
    if (isOverdue) counts.overdue += 1;
    if (isDueSoon) counts.dueSoon += 1;

    if (task.assigneeId) {
      const stats = memberMap.get(task.assigneeId.toString());
      if (stats) {
        stats.assigned += 1;
        if (isDone) stats.completed += 1;
        if (isOverdue) stats.overdue += 1;
        if (task.isBlocked && !isDone) stats.blocked += 1;
      }
    }
  }

  for (const log of activities) {
    if (!log.actorId) continue;
    const stats = memberMap.get(log.actorId.toString());
    if (stats) {
      stats.activityCount += 1;
    }
  }

  const completionPercent =
    counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100);

  return {
    counts,
    completionPercent,
    members: Array.from(memberMap.values()),
  };
}
